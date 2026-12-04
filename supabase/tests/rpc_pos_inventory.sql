-- RPC submit_pos_inventory_v2 (issue #10, T3; karta F-21; ADR-003 pkt 2).
--
-- Wersja 6-argumentowa (z _empty_containers), którą wywołuje aplikacja (src/hooks/usePOSInventory.ts).
-- Sprawdza zalogowanie i is_pos_leader_for_location albo is_admin_or_ceo. Wywołanie: anon,
-- zalogowany bez roli, kierownik punktu (właściwa rola) dla swojego i cudzego punktu.
-- F-21/K3: Given ten sam client_request_id wysłany dwa razy, Then powstaje jedna inwentaryzacja.
-- Luka jako todo z B-121 (docs/07-realizacja/T-10.md).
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

select plan(10);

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
select todo('B-121', 1);
select is(
  (select si.quantity from public.pos_request_shortage_items si
   join public.pos_requests r on r.id = si.request_id
   join public.pos_inventories i on i.location_id = r.location_id
   where i.client_request_id = '7e570000-0000-4000-8000-0000000000f4'
     and r.status = 'submitted' and r.created_at >= i.created_at and si.reference_key = 'chocolate'),
  2,
  'B-121: pozycja zapotrzebowania ma ilość równą shortage_qty z inwentaryzacji'
);

select * from finish();
rollback;
