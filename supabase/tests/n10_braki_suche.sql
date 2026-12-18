-- Widok public.braki_suche_najnowsze (issue #91, T22, N10; ADR-028 pkt 5, 6, 9; karta W-53/K3, K5 w
-- części bazy; scenariusz O-6). Braki z najnowszego raportu magazynu suchego każdego punktu (naprawa
-- B-321 po stronie bazy: ekran nie musi pobierać historii raportów).
--
-- Widok ma security_invoker, więc każda rola widzi tyle, ile z tabel raportów (RLS): admin, ceo i
-- logistics wszystkie punkty, pos_leader tylko własny punkt, b2b_client, driver i konto bez roli nic;
-- anon nie ma SELECT (42501); authenticated bez INSERT, UPDATE i DELETE.
--
-- Fikstury tylko w tej transakcji (prefiks UUID 10b00000-…-0000000004NN): punkt A (lider: pos_leader
-- …07) z najnowszym raportem z dwoma brakami i starszym z jednym, punkt B ze starszym raportem z brakiem
-- i nowszym bez braków, punkt C z dwoma raportami o tym samym created_at (remis → większe id).
begin;
select plan(14);

insert into public.pos_locations (id, name, address, type, leader_id) values
  ('10b00000-0000-4000-8000-000000000401', 'N10 Punkt A', 'ul. Testowa 10, 00-001 Testowo', 'pos', 'a0000000-0000-4000-8000-000000000007'),
  ('10b00000-0000-4000-8000-000000000402', 'N10 Punkt B', 'ul. Testowa 11, 00-001 Testowo', 'pos', null),
  ('10b00000-0000-4000-8000-000000000403', 'N10 Punkt C', 'ul. Testowa 12, 00-001 Testowo', 'pos', null);

insert into public.dry_stock_reports (id, location_id, created_by, created_at) values
  -- A: starszy (1 brak) i najnowszy (2 braki, 1 pozycja bez braku).
  ('10b00000-0000-4000-8000-000000000411', '10b00000-0000-4000-8000-000000000401', 'a0000000-0000-4000-8000-000000000007', now() - interval '3 days'),
  ('10b00000-0000-4000-8000-000000000412', '10b00000-0000-4000-8000-000000000401', 'a0000000-0000-4000-8000-000000000007', now() - interval '2 hours'),
  -- B: starszy z brakiem, nowszy bez braku.
  ('10b00000-0000-4000-8000-000000000421', '10b00000-0000-4000-8000-000000000402', 'a0000000-0000-4000-8000-000000000007', now() - interval '5 days'),
  ('10b00000-0000-4000-8000-000000000422', '10b00000-0000-4000-8000-000000000402', 'a0000000-0000-4000-8000-000000000007', now() - interval '1 day'),
  -- C: remis created_at; wygrywa większe id (…432).
  ('10b00000-0000-4000-8000-000000000431', '10b00000-0000-4000-8000-000000000403', 'a0000000-0000-4000-8000-000000000007', '2026-12-01 10:00:00+01'),
  ('10b00000-0000-4000-8000-000000000432', '10b00000-0000-4000-8000-000000000403', 'a0000000-0000-4000-8000-000000000007', '2026-12-01 10:00:00+01');

insert into public.dry_stock_report_items (report_id, product_id, current_qty, optimal_qty, shortage_qty) values
  ('10b00000-0000-4000-8000-000000000411', 'c0000000-0000-4000-8000-000000000001', 1, 10, 9),
  ('10b00000-0000-4000-8000-000000000412', 'c0000000-0000-4000-8000-000000000001', 4, 10, 6),
  ('10b00000-0000-4000-8000-000000000412', 'c0000000-0000-4000-8000-000000000002', 15, 20, 5),
  ('10b00000-0000-4000-8000-000000000412', 'c0000000-0000-4000-8000-000000000003', 9, 5, 0),
  ('10b00000-0000-4000-8000-000000000421', 'c0000000-0000-4000-8000-000000000001', 2, 10, 8),
  ('10b00000-0000-4000-8000-000000000422', 'c0000000-0000-4000-8000-000000000001', 12, 10, 0),
  ('10b00000-0000-4000-8000-000000000431', 'c0000000-0000-4000-8000-000000000001', 3, 10, 7),
  ('10b00000-0000-4000-8000-000000000432', 'c0000000-0000-4000-8000-000000000002', 10, 20, 10);

-- Wynik zapytania jako tożsamość (uid z seeda albo 'anon'), w podtransakcji wycofanej po pomiarze:
-- 'ok:wynik' albo 'blad:SQLSTATE:komunikat' (wzór pg_temp.wartosc z rpc_b2b.sql).
create function pg_temp.jako(_kto text, _sql text) returns text language plpgsql as $$
declare
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    if _kto = 'anon' then
      perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
      perform set_config('role', 'anon', true);
    else
      perform set_config('request.jwt.claims', json_build_object('sub', _kto, 'role', 'authenticated')::text, true);
      perform set_config('role', 'authenticated', true);
    end if;
    execute _sql into _w;
    raise exception using errcode = 'PT001', message = 'proba-koniec', detail = coalesce(_w, '<null>');
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return 'ok:' || _szczegoly;
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Cały widok jako tekst (kolejność stała), do porównania tożsamości z właścicielem bazy (bez RLS).
create function pg_temp.caly_widok() returns text language sql immutable as $$
  select $q$select coalesce(string_agg(format('%s|%s|%s|%s|%s|%s|%s', location_id, location_name, report_id, product_id,
    product_name, current_qty, shortage_qty), ';' order by location_id, product_id), '') from public.braki_suche_najnowsze$q$
$$;
create function pg_temp.caly_widok_wlasciciela() returns text language plpgsql as $$
declare _w text;
begin
  execute pg_temp.caly_widok() into _w;
  return 'ok:' || _w;
end
$$;

-- W-53/K3: najnowszy raport każdego punktu, tylko pozycje z brakiem.
select is(
  (select string_agg(format('%s|%s|%s', report_id, product_id, shortage_qty), ';' order by product_id)
   from public.braki_suche_najnowsze
   where location_id in ('10b00000-0000-4000-8000-000000000401', '10b00000-0000-4000-8000-000000000402')),
  '10b00000-0000-4000-8000-000000000412|c0000000-0000-4000-8000-000000000001|6;'
    || '10b00000-0000-4000-8000-000000000412|c0000000-0000-4000-8000-000000000002|5',
  'W-53/K3: punkty A i B dają dokładnie dwa wiersze, oba z najnowszego raportu punktu A (B: najnowszy bez braków)'
);
select is(
  (select string_agg(report_id::text, ';') from public.braki_suche_najnowsze
   where location_id = '10b00000-0000-4000-8000-000000000403'),
  '10b00000-0000-4000-8000-000000000432',
  'W-53/K3: remis created_at rozstrzyga większe id raportu'
);
select is(
  (select location_name from public.braki_suche_najnowsze where location_id = '10b00000-0000-4000-8000-000000000401' limit 1),
  'N10 Punkt A',
  'W-53/K3: wiersz ma nazwę punktu'
);

-- Uprawnienia (ADR-028 pkt 6): admin, ceo i logistics widzą cały widok jak właściciel bazy.
select ok(pg_temp.caly_widok_wlasciciela() like '%10b00000-0000-4000-8000-000000000432%',
  'punkt odniesienia: właściciel bazy widzi punkty testowe w widoku');
select is(pg_temp.jako('a0000000-0000-4000-8000-000000000001', pg_temp.caly_widok()), pg_temp.caly_widok_wlasciciela(),
  'W-53/K5: admin widzi braki wszystkich punktów');
select is(pg_temp.jako('a0000000-0000-4000-8000-000000000002', pg_temp.caly_widok()), pg_temp.caly_widok_wlasciciela(),
  'W-53/K5: ceo widzi braki wszystkich punktów');
-- Uzupełnienie z review etapu 06-zadania (plan, „Bezpieczeństwo”; ADR-028 pkt 5): logistics jak w RLS tabel raportów.
select is(pg_temp.jako('a0000000-0000-4000-8000-000000000005', pg_temp.caly_widok()), pg_temp.caly_widok_wlasciciela(),
  'W-53/K5: logistics widzi braki wszystkich punktów');

-- pos_leader (…07): tylko własny punkt.
select is(
  pg_temp.jako('a0000000-0000-4000-8000-000000000007',
    $q$select string_agg(distinct location_id::text, ';') from public.braki_suche_najnowsze
       where location_id in ('10b00000-0000-4000-8000-000000000401', '10b00000-0000-4000-8000-000000000402',
                             '10b00000-0000-4000-8000-000000000403')$q$),
  'ok:10b00000-0000-4000-8000-000000000401',
  'W-53/K5: pos_leader widzi braki własnego punktu A, nie punktów B i C'
);
select is(
  pg_temp.jako('a0000000-0000-4000-8000-000000000007',
    $q$select count(*)::text from public.braki_suche_najnowsze v
       where not exists (select 1 from public.pos_locations l where l.id = v.location_id and l.leader_id = auth.uid())$q$),
  'ok:0',
  'W-53/K5: pos_leader nie widzi żadnego cudzego punktu'
);

-- Role bez odczytu raportów: pusty wynik.
select is(pg_temp.jako('a0000000-0000-4000-8000-000000000008', $q$select count(*)::text from public.braki_suche_najnowsze$q$),
  'ok:0', 'W-53/K5: b2b_client nie widzi braków (0 wierszy)');
-- N16 (issue #223, ADR-040 pkt 2, W-86 R1): kierowca czyta raporty braków jak logistyk (do N16: 0 wierszy).
select is(pg_temp.jako('a0000000-0000-4000-8000-000000000006', pg_temp.caly_widok()), pg_temp.caly_widok_wlasciciela(),
  'W-86 R1 (N16): driver widzi braki wszystkich punktów jak logistics');
select is(pg_temp.jako('a0000000-0000-4000-8000-000000000009', $q$select count(*)::text from public.braki_suche_najnowsze$q$),
  'ok:0', 'W-53/K5: konto bez roli nie widzi braków (0 wierszy)');
select ok(pg_temp.jako('anon', $q$select count(*)::text from public.braki_suche_najnowsze$q$) like 'blad:42501:%',
  'W-53/K5: anon bez SELECT na widoku (42501)');

-- Widok tylko do odczytu i bez danych autora.
select is(
  array[has_table_privilege('authenticated', 'public.braki_suche_najnowsze', 'SELECT'),
        has_table_privilege('authenticated', 'public.braki_suche_najnowsze', 'INSERT'),
        has_table_privilege('authenticated', 'public.braki_suche_najnowsze', 'UPDATE'),
        has_table_privilege('authenticated', 'public.braki_suche_najnowsze', 'DELETE'),
        exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'braki_suche_najnowsze' and column_name = 'created_by')],
  array[true, false, false, false, false],
  'W-53/K5: authenticated ma SELECT bez INSERT, UPDATE i DELETE; widok bez kolumny created_by'
);

select * from finish();
rollback;
