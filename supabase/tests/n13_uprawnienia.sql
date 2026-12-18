-- Uprawnienia N13 (issue #143, T42; ADR-034 pkt 1, 3, 4, 5, 6; karty W-73 i W-78).
--
--   - public.archiwizuj_rekord: zarząd (admin, ceo) archiwizuje i przywraca rekordy czterech tabel,
--     pozostałe role dostają 42501 „Brak uprawnień do tej operacji.”, tabela spoza listy 22023, brak
--     zmiany P0002; zmienia tylko kolumny archiwum (W-73/K3, K4);
--   - zapis kolumn archiwum delivery_points wprost: 0 wierszy albo błąd dla ról bez zarządu, także
--     administrator bez polityki UPDATE (stan sprzed N13, ADR-034 pkt 1);
--   - kierownik punktu: ruch tylko z udziałem swojego punktu, przypisanie bez roli pos_leader nie daje
--     zapisu w punkcie (polityki i RPC; W-78/K1, K2);
--   - magazyn nie zmienia zamówień B2B (W-78/K3); każda tożsamość (8 ról i konto bez roli) z wynikiem.
--
-- Metody jak w rls_logistyka_b2b.sql: pg_temp.proba ('ok:N' albo 'blad:SQLSTATE:komunikat'),
-- pg_temp.po (zapis jako tożsamość, potem odczyt właściciela), pg_temp.wartosc (wynik zapytania jako
-- tożsamość); _bez_roli usuwa role konta z user_roles na czas próby. Wszystko wycofane.
--
-- Tożsamości (seed): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05,
-- driver …06 (punkty trasy 92…01, 92…05, 92…08), pos_leader …07 (lider „Punkt Testowy Rynek” b…02),
-- b2b_client …08, bez_roli …09; fikstura: drugi kierowca 7e57…13c1.
begin;

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 7e570000-…-0000000013xx, adresy @example.test.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-0000000013c1', 'authenticated', 'authenticated',
        'n13-kierowca@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Kierowca N13"}', now(), now());
insert into public.user_roles (user_id, role) values ('7e570000-0000-4000-8000-0000000013c1', 'driver');

-- Rekordy aktywne (…13X1) i zarchiwizowane (…13X2) czterech tabel archiwizacji. Punkt trasy D1 należy
-- do drugiego kierowcy („cudza trasa” dla …06, W-73 R1).
insert into public.delivery_points (id, driver_id, location_id, name, address) values
  ('7e570000-0000-4000-8000-0000000013d1', '7e570000-0000-4000-8000-0000000013c1', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N13', 'ul. Testowa 2, 00-001 Testowo');
insert into public.delivery_points (id, driver_id, location_id, name, address, archived_at, archived_by, archive_reason) values
  ('7e570000-0000-4000-8000-0000000013d2', '7e570000-0000-4000-8000-0000000013c1', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N13', 'ul. Testowa 2, 00-001 Testowo', now(), 'a0000000-0000-4000-8000-000000000001', 'Fikstura N13');
insert into public.b2b_orders (id, client_id, status, notes) values
  ('7e570000-0000-4000-8000-0000000013e1', 'a0000000-0000-4000-8000-000000000008', 'submitted', 'Fikstura N13');
insert into public.b2b_orders (id, client_id, status, notes, archived_at, archived_by, archive_reason) values
  ('7e570000-0000-4000-8000-0000000013e2', 'a0000000-0000-4000-8000-000000000008', 'submitted', 'Fikstura N13', now(), 'a0000000-0000-4000-8000-000000000001', 'Fikstura N13');
insert into public.pos_requests (id, location_id, created_by, status) values
  ('7e570000-0000-4000-8000-0000000013a1', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'submitted');
insert into public.pos_requests (id, location_id, created_by, status, archived_at, archived_by, archive_reason) values
  ('7e570000-0000-4000-8000-0000000013a2', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'submitted', now(), 'a0000000-0000-4000-8000-000000000001', 'Fikstura N13');
insert into public.transfer_orders (id, recipient_type, recipient_name, created_by) values
  ('7e570000-0000-4000-8000-0000000013b1', 'pos', 'Fikstura N13', 'a0000000-0000-4000-8000-000000000004');
insert into public.transfer_orders (id, recipient_type, recipient_name, created_by, archived_at, archived_by, archive_reason) values
  ('7e570000-0000-4000-8000-0000000013b2', 'pos', 'Fikstura N13', 'a0000000-0000-4000-8000-000000000004', now(), 'a0000000-0000-4000-8000-000000000001', 'Fikstura N13');

-- Drugi punkt kierownika …07 (W-78, przypadek brzegowy „przypisany do dwóch punktów”).
insert into public.pos_locations (id, name, address, type, leader_id) values
  ('7e570000-0000-4000-8000-0000000013f1', 'Punkt N13', 'ul. Testowa 13, 00-001 Testowo', 'pos', 'a0000000-0000-4000-8000-000000000007');

-- Partia z towarem w Rynku (b…02, punkt …07) i w Parku (b…03, bez kierownika): wydania z tych punktów
-- nie kończą się na kontroli stanu, więc odmowa pochodzi z RLS.
insert into public.flavors (id, slug, name) values ('7e570000-0000-4000-8000-0000000013f2', 'n13-smak', 'Smak N13');
insert into public.production_batches (id, batch_number, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-0000000013f3', 'LOD-N13-0001', '7e570000-0000-4000-8000-0000000013f2', 20);
insert into public.inventory_moves (batch_id, to_location, quantity, type, created_by) values
  ('7e570000-0000-4000-8000-0000000013f3', 'b0000000-0000-4000-8000-000000000002', 10, 'delivery', 'a0000000-0000-4000-8000-000000000001'),
  ('7e570000-0000-4000-8000-0000000013f3', 'b0000000-0000-4000-8000-000000000003', 10, 'delivery', 'a0000000-0000-4000-8000-000000000001');

-- ---------------------------------------------------------------------------------------------
-- Pomocnicze
-- ---------------------------------------------------------------------------------------------
create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'admin' then 'a0000000-0000-4000-8000-000000000001'
    when 'ceo' then 'a0000000-0000-4000-8000-000000000002'
    when 'production_manager' then 'a0000000-0000-4000-8000-000000000003'
    when 'warehouse' then 'a0000000-0000-4000-8000-000000000004'
    when 'logistics' then 'a0000000-0000-4000-8000-000000000005'
    when 'driver' then 'a0000000-0000-4000-8000-000000000006'
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
    when 'b2b_client' then 'a0000000-0000-4000-8000-000000000008'
    when 'bez_roli' then 'a0000000-0000-4000-8000-000000000009'
  end)::uuid
$$;

create function pg_temp.jako(_kto text) returns void language plpgsql as $$
begin
  if _kto = 'anon' then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    perform set_config('role', 'anon', true);
  else
    perform set_config('request.jwt.claims',
      json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
  end if;
end
$$;

-- Wynik: 'ok:N' (N wierszy) albo 'blad:SQLSTATE:komunikat'. Zmiany zawsze wycofane.
create function pg_temp.proba(_kto text, _sql text, _bez_roli boolean default false) returns text
language plpgsql as $$
declare
  _n bigint;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    if _bez_roli then
      delete from public.user_roles where user_id = pg_temp.uid(_kto);
    end if;
    perform pg_temp.jako(_kto);
    execute _sql;
    get diagnostics _n = row_count;
    raise exception using errcode = 'PT001', message = 'proba-koniec', detail = _n::text;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return 'ok:' || _szczegoly;
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Wartość pierwszej kolumny zapytania jako tożsamość ('ok:wartość' albo 'blad:SQLSTATE:komunikat').
create function pg_temp.wartosc(_kto text, _sql text, _bez_roli boolean default false) returns text
language plpgsql as $$
declare
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    if _bez_roli then
      delete from public.user_roles where user_id = pg_temp.uid(_kto);
    end if;
    perform pg_temp.jako(_kto);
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

-- Zapis jako tożsamość (błąd połknięty), potem _odczyt jako właściciel w tej samej podtransakcji.
create function pg_temp.po(_kto text, _sql text, _odczyt text, _bez_roli boolean default false) returns text
language plpgsql as $$
declare
  _rola text := current_user;
  _w text;
  _stan text;
  _szczegoly text;
begin
  begin
    if _bez_roli then
      delete from public.user_roles where user_id = pg_temp.uid(_kto);
    end if;
    begin
      perform pg_temp.jako(_kto);
      execute _sql;
    exception when others then
      null;
    end;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    execute _odczyt into _w;
    raise exception using errcode = 'PT001', message = 'po-koniec', detail = coalesce(_w, '<null>');
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return _szczegoly;
    end if;
    return 'blad:' || _stan;
  end;
end
$$;

-- Stan archiwum wiersza (odczyt właściciela): 'tak|archived_by|archive_reason' albo 'nie|-|-'.
create function pg_temp.archiwum(_tabela text, _id uuid) returns text language plpgsql as $$
declare
  _w text;
begin
  execute format(
    $q$select concat_ws('|', case when archived_at is null then 'nie' else 'tak' end,
                        coalesce(archived_by::text, '-'), coalesce(archive_reason, '-'))
       from public.%I where id = $1$q$, _tabela)
    into _w using _id;
  return _w;
end
$$;

-- Wiersz bez kolumn archiwum i updated_at (md5 to_jsonb; odczyt właściciela): W-73 R3.
create function pg_temp.reszta(_tabela text, _id uuid) returns text language plpgsql as $$
declare
  _w text;
begin
  execute format(
    $q$select md5((to_jsonb(t) - 'archived_at' - 'archived_by' - 'archive_reason' - 'updated_at')::text)
       from public.%I t where id = $1$q$, _tabela)
    into _w using _id;
  return _w;
end
$$;

-- Wiersz zamówienia (odczyt właściciela): stan, uwagi, termin, klient, archiwum.
create function pg_temp.zamowienie(_id uuid) returns text language sql as $$
  select concat_ws('|', status, coalesce(notes, '-'), coalesce(delivery_date::text, '-'), client_id::text,
                   coalesce(archived_at::text, '-'))
  from public.b2b_orders where id = _id
$$;

-- Wywołanie RPC archiwizacji jako tekst zapytania.
create function pg_temp.rpc(_tabela text, _id text, _archiwizuj text, _powod text default 'Powód N13') returns text
language sql immutable as $$
  select format('select public.archiwizuj_rekord(%s, %s, %s, %s)',
    coalesce(quote_literal(_tabela), 'null'), coalesce(quote_literal(_id) || '::uuid', 'null'),
    coalesce(_archiwizuj, 'null'), coalesce(quote_literal(_powod), 'null'))
$$;

-- Ruch magazynowy jako tekst zapytania (created_by = auth.uid()).
create function pg_temp.ruch(_z text, _do text) returns text language sql immutable as $$
  select format($q$insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, created_by) values ('7e570000-0000-4000-8000-0000000013f3', %s, %s, 1, 'correction', auth.uid())$q$,
    coalesce(quote_literal(_z) || '::uuid', 'null'), coalesce(quote_literal(_do) || '::uuid', 'null'))
$$;

-- ---------------------------------------------------------------------------------------------
-- Przypadki: 'proba' (matches na pg_temp.proba), 'wartosc' (matches na pg_temp.wartosc), 'po' (is na
-- odczycie właściciela po zapisie).
-- ---------------------------------------------------------------------------------------------
create temp table przypadki (
  lp serial, opis text, rodzaj text, kto text, zapytanie text, odczyt text,
  bez_roli boolean default false, oczekiwane text
);

-- Skróty: D1/D2 punkt trasy, O1/O2 zamówienie B2B, R1/R2 zapotrzebowanie, T1/T2 zlecenie (1 aktywny,
-- 2 zarchiwizowany); RYNEK, PARK, DWORZEC punkty seeda, P2 drugi punkt kierownika.
create function pg_temp.z(_sql text) returns text language sql immutable as $$
  select replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(_sql,
    'D1', '7e570000-0000-4000-8000-0000000013d1'),
    'D2', '7e570000-0000-4000-8000-0000000013d2'),
    'O1', '7e570000-0000-4000-8000-0000000013e1'),
    'O2', '7e570000-0000-4000-8000-0000000013e2'),
    'R1', '7e570000-0000-4000-8000-0000000013a1'),
    'R2', '7e570000-0000-4000-8000-0000000013a2'),
    'T1', '7e570000-0000-4000-8000-0000000013b1'),
    'T2', '7e570000-0000-4000-8000-0000000013b2'),
    'RYNEK', 'b0000000-0000-4000-8000-000000000002'),
    'PARK', 'b0000000-0000-4000-8000-000000000003'),
    'DWORZEC', 'b0000000-0000-4000-8000-000000000007')
$$;

-- ---- W-73/K3: zapis kolumn archiwum delivery_points przez role spoza zarządu ----
-- Wprost: 0 wierszy (brak polityki albo wiersz poza polityką) albo błąd guard_archive_columns; wiersz
-- bez zmian. Przez RPC: 42501 z komunikatem karty; wiersz bez zmian.
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-73/K3: %s UPDATE kolumn archiwum punktu trasy %s wprost → 0 wierszy albo błąd', k.kto, k.trasa),
       'proba', k.kto,
       $q$update public.delivery_points set archived_at = now(), archived_by = auth.uid(), archive_reason = 'rls-n13' where id = 'D1'$q$,
       null, '^(ok:0|blad:(42501|P0001):.*)$'
from (values (1, 'driver', '(cudza trasa)'), (2, 'logistics', ''), (3, 'warehouse', ''), (4, 'pos_leader', '(dostawa do jego punktu)'),
             (5, 'b2b_client', ''), (6, 'production_manager', ''), (7, 'bez_roli', '')) as k(lp, kto, trasa)
order by k.lp;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-73/K3: %s UPDATE kolumn archiwum wprost, punkt trasy bez zmian', k), 'po', k,
       $q$update public.delivery_points set archived_at = now(), archived_by = auth.uid(), archive_reason = 'rls-n13' where id = 'D1'$q$,
       $q$select pg_temp.archiwum('delivery_points', 'D1')$q$, 'nie|-|-'
from unnest(array['driver', 'logistics', 'warehouse', 'pos_leader', 'b2b_client', 'production_manager', 'bez_roli']) k;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane) values
  ('W-73/K3: driver na własnej trasie (92…01) nie archiwizuje wprost (guard_archive_columns, P0001)', 'proba', 'driver',
   $q$update public.delivery_points set archived_at = now() where id = '92000000-0000-4000-8000-000000000001'$q$, null,
   '^blad:P0001:Only admin/CEO can modify archive fields$');
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-73/K3: %s archiwizuj_rekord(delivery_points) → 42501 „Brak uprawnień do tej operacji.”', k), 'wartosc', k,
       pg_temp.rpc('delivery_points', 'D1', 'true'), null, '^blad:42501:Brak uprawnień do tej operacji\.$'
from unnest(array['production_manager', 'warehouse', 'logistics', 'driver', 'pos_leader', 'b2b_client', 'bez_roli']) k;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-73/K3: %s archiwizuj_rekord(delivery_points), punkt trasy bez zmian', k), 'po', k,
       pg_temp.rpc('delivery_points', 'D1', 'true'), $q$select pg_temp.archiwum('delivery_points', 'D1')$q$, 'nie|-|-'
from unnest(array['production_manager', 'warehouse', 'logistics', 'driver', 'pos_leader', 'b2b_client', 'bez_roli']) k;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-73/K3: %s nie przywraca zarchiwizowanego punktu trasy przez archiwizuj_rekord (42501)', k), 'wartosc', k,
       pg_temp.rpc('delivery_points', 'D2', 'false', null), null, '^blad:42501:Brak uprawnień do tej operacji\.$'
from unnest(array['driver', 'logistics', 'warehouse', 'pos_leader', 'b2b_client']) k;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, bez_roli, oczekiwane) values
  ('W-73/K3: admin z rolą usuniętą nie archiwizuje przez archiwizuj_rekord (42501)', 'wartosc', 'admin',
   pg_temp.rpc('delivery_points', 'D1', 'true'), null, true, '^blad:42501:Brak uprawnień do tej operacji\.$'),
  ('W-73/K3: anon nie wywołuje archiwizuj_rekord (brak EXECUTE)', 'wartosc', 'anon',
   pg_temp.rpc('delivery_points', 'D1', 'true'), null, false, '^blad:42501:permission denied for function archiwizuj_rekord$');
-- Pozostałe tabele z listy: rola spoza zarządu dostaje 42501, rekord bez zmian.
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-73: %s archiwizuj_rekord(%s) → 42501, rekord bez zmian', t.kto, t.tabela), 'po', t.kto,
       pg_temp.rpc(t.tabela, t.id, 'true'), format('select pg_temp.archiwum(%L, %L)', t.tabela, t.id), 'nie|-|-'
from (values (1, 'logistics', 'b2b_orders', 'O1'), (2, 'b2b_client', 'b2b_orders', 'O1'),
             (3, 'pos_leader', 'pos_requests', 'R1'), (4, 'logistics', 'pos_requests', 'R1'),
             (5, 'warehouse', 'transfer_orders', 'T1')) as t(lp, kto, tabela, id)
order by t.lp;

-- ---- W-73/K2–K3 (część pgTAP): zarząd archiwizuje i przywraca przez RPC ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-73: %s archiwizuje %s przez archiwizuj_rekord (znacznik, kto, powód)', a.kto, a.tabela), 'po', a.kto,
       pg_temp.rpc(a.tabela, a.id, 'true', '  Powód N13  '), format('select pg_temp.archiwum(%L, %L)', a.tabela, a.id),
       'tak|' || pg_temp.uid(a.kto) || '|Powód N13'
from (values (1, 'admin', 'delivery_points', 'D1'), (2, 'ceo', 'delivery_points', 'D1'),
             (3, 'admin', 'b2b_orders', 'O1'), (4, 'ceo', 'pos_requests', 'R1'), (5, 'admin', 'transfer_orders', 'T1')) as a(lp, kto, tabela, id)
order by a.lp;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-73: %s przywraca %s przez archiwizuj_rekord (kolumny archiwum puste)', a.kto, a.tabela), 'po', a.kto,
       pg_temp.rpc(a.tabela, a.id, 'false', null), format('select pg_temp.archiwum(%L, %L)', a.tabela, a.id), 'nie|-|-'
from (values (1, 'ceo', 'delivery_points', 'D2'), (2, 'admin', 'delivery_points', 'D2'),
             (3, 'ceo', 'b2b_orders', 'O2'), (4, 'admin', 'pos_requests', 'R2'), (5, 'ceo', 'transfer_orders', 'T2')) as a(lp, kto, tabela, id)
order by a.lp;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane) values
  ('W-73/K2: ceo archiwizuje punkt trasy innego kierowcy: wynik funkcji ma id i stan archiwum', 'wartosc', 'ceo',
   'select (' || pg_temp.rpc('delivery_points', 'D1', 'true') || ')::jsonb - ''archived_at''', null,
   '^ok:\{"id": "7e570000-0000-4000-8000-0000000013d1", "tabela": "delivery_points", "zarchiwizowany": true\}$'),
  ('W-73/K2: ceo przywraca punkt trasy: wynik funkcji ma zarchiwizowany false i pusty archived_at', 'wartosc', 'ceo',
   'select (' || pg_temp.rpc('delivery_points', 'D2', 'false', null) || ')::text', null,
   '^ok:\{"id": "7e570000-0000-4000-8000-0000000013d2", "tabela": "delivery_points", "archived_at": null, "zarchiwizowany": false\}$'),
  -- R3: archiwizacja nie zmienia innych kolumn (stan, dostawa, kierowca, ilości).
  ('W-73/K4 (R3): archiwizuj_rekord admina zmienia w punkcie trasy tylko kolumny archiwum', 'po', 'admin',
   pg_temp.rpc('delivery_points', 'D1', 'true'), $q$select pg_temp.reszta('delivery_points', 'D1')$q$,
   pg_temp.reszta('delivery_points', '7e570000-0000-4000-8000-0000000013d1')),
  ('W-73/K4 (R3): archiwizuj_rekord ceo zmienia w zamówieniu B2B tylko kolumny archiwum', 'po', 'ceo',
   pg_temp.rpc('b2b_orders', 'O1', 'true'), $q$select pg_temp.reszta('b2b_orders', 'O1')$q$,
   pg_temp.reszta('b2b_orders', '7e570000-0000-4000-8000-0000000013e1'));

-- ---- W-73/K4: administrator a tabela spoza listy i inne kolumny ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-73/K4: admin archiwizuj_rekord dla tabeli spoza listy (%s) → 22023', t), 'wartosc', 'admin',
       pg_temp.rpc(t, 'D1', 'true'), null, '^blad:22023:Nieobsługiwana tabela archiwizacji\.$'
from unnest(array['profiles', 'inventory_moves', 'user_roles', 'Delivery_points', 'public.delivery_points',
                  'delivery_points; delete from public.alerts']) t;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane) values
  ('W-73/K4: admin archiwizuj_rekord bez nazwy tabeli → 22023', 'wartosc', 'admin',
   pg_temp.rpc(null, 'D1', 'true'), null, '^blad:22023:Nieobsługiwana tabela archiwizacji\.$'),
  ('W-73/K4: warehouse archiwizuj_rekord dla tabeli spoza listy → 22023 (bez zapisu)', 'wartosc', 'warehouse',
   pg_temp.rpc('profiles', 'D1', 'true'), null, '^blad:22023:'),
  ('W-73/K4: admin UPDATE innej kolumny punktu trasy wprost (name) → 0 wierszy (bez ogólnego UPDATE)', 'proba', 'admin',
   $q$update public.delivery_points set name = 'rls-n13' where id = 'D1'$q$, null, '^ok:0$'),
  ('W-73/K4: admin UPDATE innej kolumny punktu trasy wprost, wiersz bez zmian', 'po', 'admin',
   $q$update public.delivery_points set name = 'rls-n13', status = 'delivered' where id = 'D1'$q$,
   $q$select name || '|' || status from public.delivery_points where id = 'D1'$q$, 'Fikstura N13|pending'),
  ('W-73/K4: ceo UPDATE kolumn archiwum punktu trasy wprost → 0 wierszy (polityki delivery_points bez zmian)', 'proba', 'ceo',
   $q$update public.delivery_points set archived_at = now() where id = 'D1'$q$, null, '^ok:0$'),
  -- R4, Z2: brak zmiany to błąd, nie sukces.
  ('W-73 R4: admin archiwizuje rekord już zarchiwizowany → P0002 z komunikatem karty', 'wartosc', 'admin',
   pg_temp.rpc('delivery_points', 'D2', 'true'), null,
   '^blad:P0002:Nie udało się zarchiwizować: rekord nie istnieje albo nie masz do niego uprawnień\.$'),
  ('W-73 R4: ceo przywraca rekord niezarchiwizowany → P0002', 'wartosc', 'ceo',
   pg_temp.rpc('transfer_orders', 'T1', 'false', null), null, '^blad:P0002:Nie udało się zarchiwizować'),
  ('W-73 R4: admin archiwizuje nieistniejący rekord → P0002', 'wartosc', 'admin',
   pg_temp.rpc('pos_requests', '7e570000-0000-4000-8000-0000000013ff', 'true'), null, '^blad:P0002:'),
  ('W-73 R4: admin archiwizuje bez identyfikatora → P0002', 'wartosc', 'admin',
   pg_temp.rpc('pos_requests', null, 'true'), null, '^blad:P0002:'),
  ('W-73 R4: admin archiwizuje rekord z innej tabeli niż jego id (zamówienie jako punkt trasy) → P0002', 'wartosc', 'admin',
   pg_temp.rpc('delivery_points', 'O1', 'true'), null, '^blad:P0002:'),
  -- Walidacja wejścia (jak ekran: powód min. 3 znaki; górna granica 1000 znaków).
  ('W-73: admin archiwizuje z powodem krótszym niż 3 znaki → 22023, rekord bez zmian', 'wartosc', 'admin',
   pg_temp.rpc('delivery_points', 'D1', 'true', '  ab  '), null, '^blad:22023:Powód archiwizacji musi mieć min\. 3 znaki$'),
  ('W-73: admin archiwizuje bez powodu → 22023', 'wartosc', 'admin',
   pg_temp.rpc('delivery_points', 'D1', 'true', null), null, '^blad:22023:'),
  ('W-73: admin archiwizuje z powodem dłuższym niż 1000 znaków → 22023', 'wartosc', 'admin',
   pg_temp.rpc('delivery_points', 'D1', 'true', repeat('x', 1001)), null, '^blad:22023:Powód archiwizacji może mieć najwyżej 1000 znaków$'),
  ('W-73: admin bez trybu archiwizacji (null) → 22023', 'wartosc', 'admin',
   pg_temp.rpc('delivery_points', 'D1', null), null, '^blad:22023:Brak trybu archiwizacji\.$'),
  ('W-73: po odmowie walidacji punkt trasy bez zmian', 'po', 'admin',
   pg_temp.rpc('delivery_points', 'D1', 'true', 'ab'), $q$select pg_temp.archiwum('delivery_points', 'D1')$q$, 'nie|-|-');

-- ---- W-78/K1: kierownik punktu zapisuje ruchy tylko z udziałem swojego punktu ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane) values
  ('W-78/K1: pos_leader ruch między dwoma innymi punktami (Park → Dworzec) → 42501', 'proba', 'pos_leader',
   pg_temp.ruch('PARK', 'DWORZEC'), null, '^blad:42501:'),
  ('W-78/K1: pos_leader przyjęcie do cudzego punktu (→ Park) → 42501', 'proba', 'pos_leader',
   pg_temp.ruch(null, 'PARK'), null, '^blad:42501:'),
  ('W-78/K1: pos_leader wydanie z cudzego punktu (Park →) → 42501', 'proba', 'pos_leader',
   pg_temp.ruch('PARK', null), null, '^blad:42501:'),
  ('W-78/K1: pos_leader ruch bez lokalizacji → 42501', 'proba', 'pos_leader',
   pg_temp.ruch(null, null), null, '^blad:42501:'),
  ('W-78/K1: po odmowie ruch między cudzymi punktami nie powstaje', 'po', 'pos_leader',
   pg_temp.ruch('PARK', 'DWORZEC'),
   $q$select count(*)::text from public.inventory_moves where from_location = 'PARK' and to_location = 'DWORZEC'$q$, '0'),
  ('W-78/K1: pos_leader korekta + we własnym punkcie (→ Rynek)', 'proba', 'pos_leader',
   pg_temp.ruch(null, 'RYNEK'), null, '^ok:1$'),
  ('W-78/K1: pos_leader sprzedaż z własnego punktu (Rynek →)', 'proba', 'pos_leader',
   pg_temp.ruch('RYNEK', null), null, '^ok:1$'),
  ('W-78/K1 (Z2): pos_leader ruch z własnego punktu do innego (Rynek → Park)', 'proba', 'pos_leader',
   pg_temp.ruch('RYNEK', 'PARK'), null, '^ok:1$'),
  ('W-78/K1 (Z2): pos_leader przyjęcie z innego punktu do własnego (Park → Rynek)', 'proba', 'pos_leader',
   pg_temp.ruch('PARK', 'RYNEK'), null, '^ok:1$'),
  ('W-78/K1: kierownik przypisany do dwóch punktów zapisuje ruch w drugim punkcie', 'proba', 'pos_leader',
   pg_temp.ruch(null, '7e570000-0000-4000-8000-0000000013f1'), null, '^ok:1$');
-- Ruch do cudzego punktu (→ Park) dla każdej tożsamości: pozostałe role jak w N3.
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-78/K1: %s INSERT ruchu → Park %s', r.kto, case when r.tak then 'jak dziś (zapis)' else '→ 42501' end),
       'proba', r.kto, pg_temp.ruch(null, 'PARK'), null, case when r.tak then '^ok:1$' else '^blad:42501:' end
from (values (1, 'admin', true), (2, 'ceo', true), (3, 'production_manager', true), (4, 'warehouse', true),
             (5, 'logistics', true), (6, 'driver', true), (7, 'pos_leader', false), (8, 'b2b_client', false),
             (9, 'bez_roli', false)) as r(lp, kto, tak)
order by r.lp;

-- ---- W-78/K2: przypisanie do punktu bez roli pos_leader (rola …07 usunięta na czas próby) ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, bez_roli, oczekiwane) values
  ('W-78/K2: przypisany do Rynku bez roli pos_leader nie zapisuje ruchu w Rynku (42501)', 'proba', 'pos_leader',
   pg_temp.ruch(null, 'RYNEK'), null, true, '^blad:42501:'),
  ('W-78/K2: przypisany do Rynku bez roli pos_leader nie zakłada inwentaryzacji (42501)', 'proba', 'pos_leader',
   $q$insert into public.pos_inventories (location_id, created_by) values ('RYNEK', auth.uid())$q$, null, true, '^blad:42501:'),
  ('W-78/K2: przypisany do Rynku bez roli pos_leader nie zapisuje inwentaryzacji przez submit_pos_inventory_v2', 'wartosc', 'pos_leader',
   $q$select public.submit_pos_inventory_v2('RYNEK', '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, gen_random_uuid(), 0)::text$q$,
   null, true, '^blad:P0001:Not authorized for this location$'),
  ('W-78/K2: przypisany do Rynku bez roli pos_leader nie zakłada zapotrzebowania (42501)', 'proba', 'pos_leader',
   $q$insert into public.pos_requests (location_id, created_by) values ('RYNEK', auth.uid())$q$, null, true, '^blad:42501:'),
  ('W-78/K2: przypisany do Rynku bez roli pos_leader nie zapisuje raportu magazynu suchego (42501)', 'proba', 'pos_leader',
   $q$insert into public.dry_stock_reports (location_id, created_by) values ('RYNEK', auth.uid())$q$, null, true, '^blad:42501:'),
  ('W-78/K2: przypisany do Rynku bez roli pos_leader nie widzi pracowników punktu', 'wartosc', 'pos_leader',
   $q$select count(*)::text from public.point_employees where location_id = 'RYNEK'$q$, null, true, '^ok:0$'),
  ('W-78/K2: przypisany do Rynku bez roli pos_leader nie potwierdza odbioru dostawy do punktu (0 wierszy)', 'proba', 'pos_leader',
   $q$update public.delivery_points set recipient_confirmed = true where id = 'D1'$q$, null, true, '^ok:0$'),
  -- Te same zapisy z aktualną rolą (pozytywne).
  ('W-78/K2: pos_leader z rolą zakłada inwentaryzację Rynku', 'proba', 'pos_leader',
   $q$insert into public.pos_inventories (location_id, created_by) values ('RYNEK', auth.uid())$q$, null, false, '^ok:1$'),
  ('W-78/K2: pos_leader z rolą zapisuje inwentaryzację Rynku przez submit_pos_inventory_v2', 'wartosc', 'pos_leader',
   $q$select public.submit_pos_inventory_v2('RYNEK', '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, gen_random_uuid(), 0)::text$q$,
   null, false, '^ok:\{.*"idempotent": false'),
  ('W-78/K2: pos_leader z rolą zakłada zapotrzebowanie Rynku', 'proba', 'pos_leader',
   $q$insert into public.pos_requests (location_id, created_by) values ('RYNEK', auth.uid())$q$, null, false, '^ok:1$'),
  ('W-78/K2: pos_leader z rolą zapisuje raport magazynu suchego Rynku', 'proba', 'pos_leader',
   $q$insert into public.dry_stock_reports (location_id, created_by) values ('RYNEK', auth.uid())$q$, null, false, '^ok:1$'),
  ('W-78/K2: pos_leader z rolą widzi pracowników swojego punktu', 'wartosc', 'pos_leader',
   $q$select (count(*) > 0)::text from public.point_employees where location_id = 'RYNEK'$q$, null, false, '^ok:true$'),
  ('W-78/K2: pos_leader z rolą nie zakłada inwentaryzacji cudzego punktu (Park, 42501)', 'proba', 'pos_leader',
   $q$insert into public.pos_inventories (location_id, created_by) values ('PARK', auth.uid())$q$, null, false, '^blad:42501:');

-- ---- W-78/K3: magazyn nie zmienia zamówień B2B (8 ról i konto bez roli) ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-78/K3: warehouse UPDATE %s zamówienia B2B → 0 wierszy', c.opis), 'proba', 'warehouse', c.zapytanie, null, '^ok:0$'
from (values
  (1, 'stanu', $q$update public.b2b_orders set status = 'accepted', updated_at = now() where id = 'O1'$q$),
  (2, 'anulowania', $q$update public.b2b_orders set status = 'cancelled' where id = 'O1'$q$),
  (3, 'uwag', $q$update public.b2b_orders set notes = 'rls-n13' where id = 'O1'$q$),
  (4, 'terminu', $q$update public.b2b_orders set delivery_date = current_date + 30 where id = 'O1'$q$),
  (5, 'klienta', $q$update public.b2b_orders set client_id = 'a0000000-0000-4000-8000-000000000009' where id = 'O1'$q$),
  (6, 'archiwum', $q$update public.b2b_orders set archived_at = now() where id = 'O1'$q$),
  (7, 'tego samego stanu (wszystkich wierszy)', $q$update public.b2b_orders set status = status$q$)
) as c(lp, opis, zapytanie)
order by c.lp;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane) values
  ('W-78/K3: warehouse, zmiana stanu i uwag, zamówienie bez zmian', 'po', 'warehouse',
   $q$update public.b2b_orders set status = 'cancelled', notes = 'rls-n13' where id = 'O1'$q$,
   $q$select pg_temp.zamowienie('O1')$q$, pg_temp.zamowienie('7e570000-0000-4000-8000-0000000013e1')),
  ('W-78/K3: warehouse widzi zamówienia B2B jak dziś (SELECT zostaje)', 'wartosc', 'warehouse',
   $q$select count(*)::text from public.b2b_orders$q$, null, '^ok:' || (select count(*) from public.b2b_orders) || '$');
-- Zmiana uwag złożonego zamówienia O1 dla każdej tożsamości: zarząd zapisuje; logistyka i klient
-- dochodzą do strażnika (42501); pozostali bez polityki UPDATE dla O1 (0 wierszy). N16 (issue #223,
-- ADR-040 pkt 2): kierowca ma politykę UPDATE logistyki, więc jak logistyk dochodzi do strażnika (do N16:
-- 0 wierszy); zamówienie bez zmian w obu przypadkach.
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select format('W-78/K3: %s UPDATE uwag zamówienia B2B → %s', r.kto, r.opis), 'proba', r.kto,
       $q$update public.b2b_orders set notes = 'rls-n13' where id = 'O1'$q$, null, r.wynik
from (values (1, 'admin', 'zapis (jak dziś)', '^ok:1$'), (2, 'ceo', 'zapis (jak dziś)', '^ok:1$'),
             (3, 'production_manager', '0 wierszy', '^ok:0$'), (4, 'warehouse', '0 wierszy', '^ok:0$'),
             (5, 'logistics', 'strażnik 42501', '^blad:42501:Brak uprawnień do zmiany zamówienia'),
             (6, 'driver', 'strażnik 42501 (N16)', '^blad:42501:Brak uprawnień do zmiany zamówienia'),
             (7, 'pos_leader', '0 wierszy', '^ok:0$'),
             (8, 'b2b_client', 'strażnik 42501', '^blad:42501:Brak uprawnień do zmiany zamówienia'),
             (9, 'bez_roli', '0 wierszy', '^ok:0$')) as r(lp, kto, opis, wynik)
order by r.lp;

-- Podstawienie skrótów identyfikatorów w treści zapytań i odczytów.
update przypadki set zapytanie = pg_temp.z(zapytanie), odczyt = pg_temp.z(odczyt);

create function pg_temp.sprawdz() returns setof text language plpgsql as $$
declare
  p record;
begin
  for p in select * from przypadki order by lp loop
    if p.rodzaj = 'proba' then
      return next matches(pg_temp.proba(p.kto, p.zapytanie, p.bez_roli), p.oczekiwane, p.opis);
    elsif p.rodzaj = 'wartosc' then
      return next matches(pg_temp.wartosc(p.kto, p.zapytanie, p.bez_roli), p.oczekiwane, p.opis);
    else
      return next is(pg_temp.po(p.kto, p.zapytanie, p.odczyt, p.bez_roli), p.oczekiwane, p.opis);
    end if;
  end loop;
end
$$;

select plan(7 + (select count(*)::int from przypadki));

select is(
  (select count(*)::int from przypadki where rodzaj not in ('proba', 'wartosc', 'po') or oczekiwane is null),
  0,
  'każdy przypadek ma znany rodzaj i oczekiwany wynik'
);

-- ADR-034 pkt 1: funkcja archiwizacji SECURITY DEFINER z pustym search_path, EXECUTE tylko authenticated.
select is(
  (select format('%s|%s|%s|%s|%s|%s', p.prosecdef, coalesce(p.proconfig::text, '-'),
            exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                    where a.grantee = 0 and a.privilege_type = 'EXECUTE'),
            has_function_privilege('anon', p.oid, 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE'),
            has_function_privilege('service_role', p.oid, 'EXECUTE'))
   from pg_proc p where p.oid = 'public.archiwizuj_rekord(text, uuid, boolean, text)'::regprocedure),
  't|{"search_path=\"\""}|f|f|t|f',
  'ADR-034 pkt 1: archiwizuj_rekord SECURITY DEFINER, search_path pusty, EXECUTE tylko dla authenticated'
);

-- ADR-034 pkt 3: is_pos_leader_for_location z tą samą sygnaturą i grantami, warunkiem roli i pustym
-- search_path.
select is(
  (select format('%s|%s|%s|%s|%s|%s', pg_get_function_identity_arguments(p.oid), p.prosecdef, p.provolatile,
            coalesce(p.proconfig::text, '-'), has_function_privilege('anon', p.oid, 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE'))
   from pg_proc p where p.oid = 'public.is_pos_leader_for_location(uuid, uuid)'::regprocedure),
  '_user_id uuid, _location_id uuid|t|s|{"search_path=\"\""}|f|t',
  'ADR-034 pkt 3: is_pos_leader_for_location(uuid, uuid) bez zmiany sygnatury, STABLE, SECURITY DEFINER, granty N4'
);
select is(
  array[public.is_pos_leader_for_location('a0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002'),
        public.is_pos_leader_for_location('a0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000003'),
        public.is_pos_leader_for_location('a0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000004')],
  array[true, false, false],
  'W-78 R2: is_pos_leader_for_location prawda tylko dla kierownika z rolą w jego punkcie sprzedaży'
);

-- W-78/K2: ta sama funkcja po odebraniu roli (przypisanie zostaje) daje fałsz.
create function pg_temp.bez_roli_kierownika() returns boolean language plpgsql as $$
declare
  _w text;
begin
  begin
    delete from public.user_roles where user_id = 'a0000000-0000-4000-8000-000000000007';
    _w := public.is_pos_leader_for_location('a0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002')::text;
    raise exception using errcode = 'PT001', message = 'koniec', detail = _w;
  exception when sqlstate 'PT001' then
    get stacked diagnostics _w = pg_exception_detail;
    return _w::boolean;
  end;
end
$$;
select is(
  pg_temp.bez_roli_kierownika(),
  false,
  'W-78/K2: przypisany do punktu bez roli pos_leader nie jest kierownikiem punktu (is_pos_leader_for_location)'
);

-- ADR-034 pkt 5: b2b_orders nie ma polityki UPDATE dla magazynu; SELECT magazynu zostaje.
select set_eq(
  $$select policyname::text from pg_policies
    where schemaname = 'public' and tablename = 'b2b_orders' and cmd in ('UPDATE', 'ALL')
      and (coalesce(qual, '') like '%warehouse%' or coalesce(with_check, '') like '%warehouse%')$$,
  array[]::text[],
  'ADR-034 pkt 5: żadna polityka UPDATE b2b_orders nie wymienia warehouse'
);
select ok(
  not (pg_get_functiondef('private.straz_zamowien_b2b()'::regprocedure) like '%warehouse%'),
  'ADR-034 pkt 5: strażnik private.straz_zamowien_b2b() bez wyjątku dla warehouse'
);

select * from pg_temp.sprawdz();

select * from finish();
rollback;
