-- RPC submit_pos_inventory_v2 (issue #10, T3; karta F-21; ADR-003 pkt 2).
--
-- Wersja 6-argumentowa (z _empty_containers), którą wywołuje aplikacja (src/hooks/usePOSInventory.ts).
-- Sprawdza zalogowanie i is_pos_leader_for_location albo is_admin_or_ceo. Wywołanie: anon,
-- zalogowany bez roli, kierownik punktu (właściwa rola) dla swojego i cudzego punktu.
-- F-21/K3: Given ten sam client_request_id wysłany dwa razy, Then powstaje jedna inwentaryzacja.
-- B-121 (docs/07-realizacja/T-10.md) naprawione w N9 (ADR-027, W-46): test zostaje jako regresja.
-- N9 (W-46/K1, K2, K3, K5): ilość pozycji z shortage_qty, braki 0 pomijane, dzień polski przy
-- anulowaniu dzisiejszego zapotrzebowania (para wierszy wokół północy Europe/Warsaw, ADR-027 pkt 6).
-- N13 (issue #150, T51; W-77/K5): krok contract usuwa submit_pos_inventory i pięcioargumentowe
-- submit_pos_inventory_v2; zostaje tylko wersja 6-argumentowa. Wywołanie z 5 argumentami (bez
-- _empty_containers) trafia w nią przez DEFAULT 0, a przed migracją było niejednoznaczne (42725).
begin;

create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
    when 'bez_roli' then 'a0000000-0000-4000-8000-000000000009'
  end)::uuid
$$;

create function pg_temp.wartosc(_kto text, _sql text) returns text language plpgsql as $$
declare
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    if _kto = 'anon' then
      perform set_config('request.jwt.claims', '{"role":"anon"}', true);
      perform set_config('role', 'anon', true);
    else
      perform set_config('request.jwt.claims',
        json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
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

-- Inwentaryzacja punktu: Śmietanka 5 kuwet w szafie (zgodnie ze stanem Rynku), bez braków.
-- flavor_id jest literałem wyliczonym przed zmianą roli (anon nie widzi flavors).
create function pg_temp.inwentaryzacja(_punkt uuid, _zadanie uuid) returns text language sql as $$
  select format(
    $q$select public.submit_pos_inventory_v2(%L::uuid,
      jsonb_build_array(jsonb_build_object('flavor_id', %L::uuid,
        'display_top_grams', 0, 'display_bottom_grams', 0, 'freezer_units', 5)),
      '[]'::jsonb, '[]'::jsonb, %L::uuid, 0)::text$q$,
    _punkt, (select id from public.flavors where slug = 'smietanka'), _zadanie)
$$;

-- N9: inwentaryzacja Rynku jako kierownik punktu z podanymi brakami (bez smaków), potem powrót do
-- właściciela testu. Wynik: jsonb funkcji.
create function pg_temp.braki(_shortages jsonb) returns jsonb language plpgsql as $$
declare
  _w jsonb;
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', 'a0000000-0000-4000-8000-000000000007', 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  _w := public.submit_pos_inventory_v2('b0000000-0000-4000-8000-000000000002', '[]'::jsonb, '[]'::jsonb,
    _shortages, gen_random_uuid(), 0);
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  return _w;
end
$$;

-- N9: otwarte (submitted) zapotrzebowania Rynku założone w tej transakcji (created_at = now()).
create function pg_temp.nowe_otwarte() returns int language sql as $$
  select count(*)::int from public.pos_requests r
  where r.location_id = 'b0000000-0000-4000-8000-000000000002'
    and r.status = 'submitted' and r.created_at = now()
$$;

-- N9: ilości pozycji o danym reference_key w zapotrzebowaniach Rynku założonych w tej transakcji.
create function pg_temp.ilosci(_klucz text) returns int[] language sql as $$
  select coalesce(array_agg(si.quantity order by si.quantity), '{}'::int[])
  from public.pos_request_shortage_items si
  join public.pos_requests r on r.id = si.request_id
  where r.location_id = 'b0000000-0000-4000-8000-000000000002'
    and r.created_at = now() and si.reference_key = _klucz
$$;

-- N9: północ dzisiejszego dnia polskiego (ADR-027 pkt 6), niezależna od strefy sesji.
create function pg_temp.polnoc() returns timestamptz language sql stable as $$
  select (((now() at time zone 'Europe/Warsaw')::date)::timestamp at time zone 'Europe/Warsaw')
$$;

-- N9: otwarte zapotrzebowania Rynku z dzisiejszego dnia polskiego; true = założone w tej transakcji.
create function pg_temp.otwarte_dzis() returns boolean[] language sql as $$
  select coalesce(array_agg(r.created_at = now()), '{}'::boolean[])
  from public.pos_requests r
  where r.location_id = 'b0000000-0000-4000-8000-000000000002'
    and r.status in ('submitted', 'accepted')
    and r.created_at >= pg_temp.polnoc() and r.created_at < pg_temp.polnoc() + interval '1 day'
$$;

select plan(25);

-- W-77/K5: w public istnieje tylko submit_pos_inventory_v2 z 6 argumentami.
select set_eq(
  $$select p.proname::text, pg_get_function_identity_arguments(p.oid)
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'submit\_pos\_inventory%'$$,
  $$values ('submit_pos_inventory_v2',
            '_location_id uuid, _items jsonb, _dry_items jsonb, _shortages jsonb, _client_request_id uuid, _empty_containers integer')$$,
  'W-77/K5: tylko submit_pos_inventory_v2 z 6 argumentami (bez submit_pos_inventory i wersji 5-argumentowej)'
);
select is(
  pg_temp.wartosc('pos_leader', format(
    $q$select (public.submit_pos_inventory_v2(%L::uuid, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, gen_random_uuid())) ->> 'idempotent'$q$,
    'b0000000-0000-4000-8000-000000000002')),
  'ok:false',
  'W-77/K5: wywołanie z 5 argumentami trafia w wersję 6-argumentową (_empty_containers DEFAULT 0)'
);

select ok(
  pg_temp.wartosc('anon', pg_temp.inwentaryzacja('b0000000-0000-4000-8000-000000000002', gen_random_uuid()))
    in ('blad:P0001:Not authenticated', 'blad:42501:permission denied for function submit_pos_inventory_v2'),
  'submit_pos_inventory_v2: anon nie zapisuje inwentaryzacji (Not authenticated albo brak EXECUTE)'
);
select is(
  pg_temp.wartosc('bez_roli', pg_temp.inwentaryzacja('b0000000-0000-4000-8000-000000000002', gen_random_uuid())),
  'blad:P0001:Not authorized for this location',
  'submit_pos_inventory_v2: zalogowany bez roli nie zapisuje inwentaryzacji punktu'
);
select ok(
  pg_temp.wartosc('pos_leader', pg_temp.inwentaryzacja('b0000000-0000-4000-8000-000000000002', gen_random_uuid())) like 'ok:{%"idempotent": false%',
  'submit_pos_inventory_v2: kierownik punktu zapisuje inwentaryzację swojego punktu (F-21)'
);
select is(
  pg_temp.wartosc('pos_leader', pg_temp.inwentaryzacja('b0000000-0000-4000-8000-000000000003', gen_random_uuid())),
  'blad:P0001:Not authorized for this location',
  'submit_pos_inventory_v2: kierownik punktu nie zapisuje inwentaryzacji punktu, którego nie prowadzi'
);

-- F-21/K3: dwa wysłania z tym samym client_request_id jako kierownik punktu Rynek.
select set_config('request.jwt.claims',
  json_build_object('sub', 'a0000000-0000-4000-8000-000000000007', 'role', 'authenticated')::text, true);
set local role authenticated;

select is(
  public.submit_pos_inventory_v2('b0000000-0000-4000-8000-000000000002',
    jsonb_build_array(jsonb_build_object('flavor_id', (select id from public.flavors where slug = 'smietanka'),
      'display_top_grams', 0, 'display_bottom_grams', 0, 'freezer_units', 5)),
    '[]'::jsonb, '[]'::jsonb, '7e570000-0000-4000-8000-0000000000f3'::uuid, 0) ->> 'idempotent',
  'false',
  'F-21/K3: pierwsze wysłanie z client_request_id zapisuje nową inwentaryzację'
);
select is(
  public.submit_pos_inventory_v2('b0000000-0000-4000-8000-000000000002',
    jsonb_build_array(jsonb_build_object('flavor_id', (select id from public.flavors where slug = 'smietanka'),
      'display_top_grams', 0, 'display_bottom_grams', 0, 'freezer_units', 5)),
    '[]'::jsonb, '[]'::jsonb, '7e570000-0000-4000-8000-0000000000f3'::uuid, 0) ->> 'idempotent',
  'true',
  'F-21/K3: drugie wysłanie z tym samym client_request_id zwraca istniejącą inwentaryzację'
);

-- B-121: zapotrzebowanie z braku klasyka czekoladowego (2 szt.), jak wysyła formularz F-21.
select lives_ok(
  $q$select public.submit_pos_inventory_v2('b0000000-0000-4000-8000-000000000002', '[]'::jsonb, '[]'::jsonb,
    '[{"shortage_type": "classic", "reference_key": "chocolate", "optimal_qty": 4, "current_qty": 2, "shortage_qty": 2}]'::jsonb,
    '7e570000-0000-4000-8000-0000000000f4'::uuid, 0)$q$,
  'F-21: inwentaryzacja z brakiem zapisuje się'
);

reset role;
select set_config('request.jwt.claims', '', true);

select is(
  (select count(*)::int from public.pos_inventories where client_request_id = '7e570000-0000-4000-8000-0000000000f3'),
  1,
  'F-21/K3: Given ten sam client_request_id wysłany dwa razy, Then powstaje jedna inwentaryzacja'
);
select is(
  (select count(*)::int from public.pos_requests r
   join public.pos_inventories i on i.location_id = r.location_id
   where i.client_request_id = '7e570000-0000-4000-8000-0000000000f4'
     and r.status = 'submitted' and r.created_at >= i.created_at),
  1,
  'F-21: brak w inwentaryzacji tworzy zapotrzebowanie submitted dla logistyki'
);
select is(
  (select si.quantity from public.pos_request_shortage_items si
   join public.pos_requests r on r.id = si.request_id
   join public.pos_inventories i on i.location_id = r.location_id
   where i.client_request_id = '7e570000-0000-4000-8000-0000000000f4'
     and r.status = 'submitted' and r.created_at >= i.created_at and si.reference_key = 'chocolate'),
  2,
  'B-121: pozycja zapotrzebowania ma ilość równą shortage_qty z inwentaryzacji'
);

-- W-46/K2: ilość wyłącznie z shortage_qty; pole quantity z ekranu pomijane (Z7).
do $$ begin perform pg_temp.braki(
  '[{"shortage_type": "classic", "reference_key": "n9-k2-oba", "optimal_qty": 4, "current_qty": 2, "shortage_qty": 2, "quantity": 5}]'::jsonb);
end $$;
select is(
  pg_temp.ilosci('n9-k2-oba'),
  array[2],
  'W-46/K2: shortage_qty 2 i quantity 5 → pozycja zapotrzebowania z ilością 2'
);

select is(
  pg_temp.braki(
    '[{"shortage_type": "classic", "reference_key": "n9-k2-quantity", "optimal_qty": 4, "current_qty": 1, "quantity": 3}]'::jsonb)
    ->> 'has_shortages',
  'false',
  'W-46/K2: jedyna pozycja z quantity 3 bez shortage_qty → has_shortages fałszywe'
);
select is(pg_temp.nowe_otwarte(), 0,
  'W-46/K2: pozycja bez shortage_qty nie zakłada zapotrzebowania');
select is(pg_temp.ilosci('n9-k2-quantity'), '{}'::int[],
  'W-46/K2: pozycja bez shortage_qty nie trafia do pozycji zapotrzebowania');

-- W-46/K3: braki 0 i 4 → jedna pozycja z ilością 4; bez braków → bez zapotrzebowania.
do $$ begin perform pg_temp.braki(
  '[{"shortage_type": "category", "reference_key": "n9-k3-zero", "optimal_qty": 3, "current_qty": 3, "shortage_qty": 0},
    {"shortage_type": "category", "reference_key": "n9-k3-cztery", "optimal_qty": 6, "current_qty": 2, "shortage_qty": 4}]'::jsonb);
end $$;
select is(
  (select array_agg(si.reference_key || ':' || si.quantity order by si.reference_key)
   from public.pos_request_shortage_items si
   join public.pos_requests r on r.id = si.request_id
   where r.location_id = 'b0000000-0000-4000-8000-000000000002'
     and r.status = 'submitted' and r.created_at = now()),
  array['n9-k3-cztery:4'],
  'W-46/K3: braki 0 i 4 → jedna pozycja zapotrzebowania z ilością 4'
);

select is(pg_temp.braki('[]'::jsonb) ->> 'has_shortages', 'false',
  'W-46/K3: inwentaryzacja bez braków → has_shortages fałszywe');
select is(pg_temp.nowe_otwarte(), 0,
  'W-46/K3: inwentaryzacja bez braków nie zakłada zapotrzebowania');

-- W-46/K5 (ADR-027 pkt 6): para zapotrzebowań wokół północy dnia polskiego, wstawiona jako właściciel
-- testu. Nowa inwentaryzacja z brakiem anuluje tylko „dziś 00:30”, „wczoraj 23:30” zostaje.
insert into public.pos_requests (id, location_id, created_by, status, notes, created_at) values
  ('7e570000-0000-4000-8000-0000000009a1', 'b0000000-0000-4000-8000-000000000002',
   'a0000000-0000-4000-8000-000000000007', 'submitted', 'N9: wczoraj 23:30', pg_temp.polnoc() - interval '30 minutes'),
  ('7e570000-0000-4000-8000-0000000009a2', 'b0000000-0000-4000-8000-000000000002',
   'a0000000-0000-4000-8000-000000000007', 'submitted', 'N9: dziś 00:30', pg_temp.polnoc() + interval '30 minutes');
do $$ begin perform pg_temp.braki(
  '[{"shortage_type": "classic", "reference_key": "n9-k5", "optimal_qty": 4, "current_qty": 3, "shortage_qty": 1}]'::jsonb);
end $$;
select is(
  (select status from public.pos_requests where id = '7e570000-0000-4000-8000-0000000009a2'),
  'cancelled',
  'W-46/K5: zapotrzebowanie z dziś 00:30 czasu polskiego anulowane'
);
select is(
  (select status from public.pos_requests where id = '7e570000-0000-4000-8000-0000000009a1'),
  'submitted',
  'W-46/K5: zapotrzebowanie z wczoraj 23:30 czasu polskiego bez zmian'
);
select is(pg_temp.otwarte_dzis(), array[true],
  'W-46/K5: otwarte dzisiejsze (dzień polski) zapotrzebowanie punktu jest jedno, nowe');

-- W-46/K5: to samo przy strefie sesji America/New_York (wynik nie zależy od strefy sesji).
set local timezone to 'America/New_York';
insert into public.pos_requests (id, location_id, created_by, status, notes, created_at) values
  ('7e570000-0000-4000-8000-0000000009b1', 'b0000000-0000-4000-8000-000000000002',
   'a0000000-0000-4000-8000-000000000007', 'submitted', 'N9: wczoraj 23:30 (NY)', pg_temp.polnoc() - interval '30 minutes'),
  ('7e570000-0000-4000-8000-0000000009b2', 'b0000000-0000-4000-8000-000000000002',
   'a0000000-0000-4000-8000-000000000007', 'submitted', 'N9: dziś 00:30 (NY)', pg_temp.polnoc() + interval '30 minutes');
do $$ begin perform pg_temp.braki(
  '[{"shortage_type": "classic", "reference_key": "n9-k5-ny", "optimal_qty": 4, "current_qty": 3, "shortage_qty": 1}]'::jsonb);
end $$;
select is(
  (select status from public.pos_requests where id = '7e570000-0000-4000-8000-0000000009b2'),
  'cancelled',
  'W-46/K5: strefa sesji America/New_York: zapotrzebowanie z dziś 00:30 czasu polskiego anulowane'
);
select is(
  (select status from public.pos_requests where id = '7e570000-0000-4000-8000-0000000009b1'),
  'submitted',
  'W-46/K5: strefa sesji America/New_York: zapotrzebowanie z wczoraj 23:30 czasu polskiego bez zmian'
);
select is(pg_temp.otwarte_dzis(), array[true],
  'W-46/K5: strefa sesji America/New_York: otwarte dzisiejsze zapotrzebowanie punktu jest jedno, nowe');

select * from finish();
rollback;
