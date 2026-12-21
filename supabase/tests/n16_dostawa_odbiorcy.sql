-- N16 (issue #220, T63): dostawę potwierdza odbiorca. ADR-039 pkt 1–6 i 8, ADR-040 pkt 4; karta W-85
-- (K1 część bazy, K3, K4, K5, K6 część bazy). Nazwy asercji mają kryterium karty albo punkt ADR.
--
-- Metody (wzór n7_dostawy.sql):
--   - pg_temp.wykonaj: wywołanie jako tożsamość, wynik 'ok' albo 'blad:SQLSTATE:komunikat'; skutki
--     udanego wywołania zostają do końca transakcji testu;
--   - pg_temp.skutek: to samo wywołanie w podtransakcji wycofanej po pomiarze; wynik, liczba nowych wierszy
--     tabel operacji i to, czy zmieniły się istniejące wiersze (przystanki, ruchy, zamówienia,
--     zapotrzebowania, tabela naprawy).
--
-- Tożsamości (seed): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05 (Auto
-- Testowe 2, b0…06), driver …06 (Auto Testowe 1, b0…05), pos_leader …07 (Rynek b0…02), b2b_client …08
-- (Kawiarnia b0…04, b2b_virtual), bez_roli …09; fikstury: klient_obcy 16…990 (własny punkt b2b 16…980),
-- kierowca_bez_auta 16…991 (rola driver, bez auta), klient bez punktu 16…992 (rola b2b_client, bez
-- lokalizacji; zamówienie O5 935).
begin;
-- N17 (issue #242, ADR-041 pkt 2, 5): seed daje kontu …02 rolę admin; test sprawdza zachowanie bazy dla
-- wartości ceo (zostaje do kontrakcji), więc w tej transakcji konto …02 ma ceo (zapis jako postgres).
update public.user_roles set role = 'ceo' where user_id = 'a0000000-0000-4000-8000-000000000002';
select plan(53);

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 16160000-…-0000000009NN, smak z prefiksem n16-.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', '16160000-0000-4000-8000-000000000990', 'authenticated', 'authenticated',
   'n16-klient-obcy@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fikstura N16 klient"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '16160000-0000-4000-8000-000000000991', 'authenticated', 'authenticated',
   'n16-kierowca-bez-auta@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fikstura N16 kierowca"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '16160000-0000-4000-8000-000000000992', 'authenticated', 'authenticated',
   'n16-klient-bez-punktu@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fikstura N16 klient bez punktu"}', now(), now());
insert into public.user_roles (user_id, role) values
  ('16160000-0000-4000-8000-000000000990', 'b2b_client'),
  ('16160000-0000-4000-8000-000000000991', 'driver'),
  ('16160000-0000-4000-8000-000000000992', 'b2b_client');
insert into public.pos_locations (id, name, address, type, leader_id) values
  ('16160000-0000-4000-8000-000000000980', 'Fikstura N16 klient obcy', 'ul. Obca 1', 'b2b', '16160000-0000-4000-8000-000000000990');

insert into public.flavors (id, slug, name) values
  ('16160000-0000-4000-8000-000000000900', 'n16-dostawa', 'Smak N16 dostawa');

-- Partie: 911 (4 szt. w mroźni: O1 3 szt. i O3 1 szt.), 912 (3 szt. na aucie logistyka: R1 2 szt.), 913 (O2:
-- stary załadunek 2 szt. z mroźni na auto logistyka, 3 szt. zostają w mroźni), 914 (2 szt. na aucie
-- kierowcy: przystanki sprzed N16 bez auta).
insert into public.production_batches (id, batch_number, flavor_id, quantity, production_date)
select ('16160000-0000-4000-8000-000000000' || n)::uuid, 'N16-0' || n, '16160000-0000-4000-8000-000000000900', 5,
       now() - interval '3 days'
from unnest(array['911', '912', '913', '914']) n;
insert into public.inventory_moves (batch_id, to_location, quantity, type, batch_type, created_by) values
  ('16160000-0000-4000-8000-000000000911', '4e26573c-b007-4136-aea4-c2ba110dcda2', 4, 'production', 'full', 'a0000000-0000-4000-8000-000000000003'),
  ('16160000-0000-4000-8000-000000000912', '4e26573c-b007-4136-aea4-c2ba110dcda2', 3, 'production', 'full', 'a0000000-0000-4000-8000-000000000003'),
  ('16160000-0000-4000-8000-000000000913', '4e26573c-b007-4136-aea4-c2ba110dcda2', 5, 'production', 'full', 'a0000000-0000-4000-8000-000000000003'),
  ('16160000-0000-4000-8000-000000000914', '4e26573c-b007-4136-aea4-c2ba110dcda2', 2, 'production', 'full', 'a0000000-0000-4000-8000-000000000003');
insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, batch_type, created_by, notes) values
  ('16160000-0000-4000-8000-000000000912', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000006', 3, 'dispatch', 'full', 'a0000000-0000-4000-8000-000000000005', 'Załadunek POS N16'),
  ('16160000-0000-4000-8000-000000000914', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 2, 'transfer', 'full', 'a0000000-0000-4000-8000-000000000004', 'Wydanie N16');

-- Zamówienia hurtowe: O1 spakowane (3 szt.), O2 w trasie bez przystanku (stary „Załaduj”, 2 szt.), O3
-- przyjęte (1 szt., ładuje kierowca), O4 w trasie z przystankiem logistyka (zwykły UPDATE).
insert into public.b2b_orders (id, client_id, status, notes) values
  ('16160000-0000-4000-8000-000000000931', 'a0000000-0000-4000-8000-000000000008', 'ready_for_dispatch', 'N16'),
  ('16160000-0000-4000-8000-000000000932', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'N16 bez przystanku'),
  ('16160000-0000-4000-8000-000000000933', 'a0000000-0000-4000-8000-000000000008', 'accepted', 'N16'),
  ('16160000-0000-4000-8000-000000000934', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'N16'),
  ('16160000-0000-4000-8000-000000000935', '16160000-0000-4000-8000-000000000992', 'ready_for_dispatch', 'N16 klient bez punktu');
insert into public.b2b_order_items (order_id, flavor_id, quantity, price) values
  ('16160000-0000-4000-8000-000000000935', '16160000-0000-4000-8000-000000000900', 1, 0),
  ('16160000-0000-4000-8000-000000000931', '16160000-0000-4000-8000-000000000900', 3, 0),
  ('16160000-0000-4000-8000-000000000932', '16160000-0000-4000-8000-000000000900', 2, 0),
  ('16160000-0000-4000-8000-000000000933', '16160000-0000-4000-8000-000000000900', 1, 0);
-- Stary załadunek O2: ruch dispatch z notatką z numerem zamówienia, bez zlecenia i przystanku.
insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, batch_type, created_by, notes)
select '16160000-0000-4000-8000-000000000913', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000006', 2,
       'dispatch', 'full', 'a0000000-0000-4000-8000-000000000005', 'Załadunek B2B ' || o.order_number
from public.b2b_orders o where o.id = '16160000-0000-4000-8000-000000000932';

-- Zapotrzebowania Rynku: R1 skompletowane (2 szt. na aucie logistyka), R2 i R3 w trasie (przystanki
-- sprzed N16 bez auta).
insert into public.pos_requests (id, location_id, created_by, status, notes) values
  ('16160000-0000-4000-8000-000000000941', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'ready_for_dispatch', 'N16'),
  ('16160000-0000-4000-8000-000000000942', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route', 'N16'),
  ('16160000-0000-4000-8000-000000000943', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route', 'N16');
insert into public.pos_request_items (request_id, flavor_id, quantity) values
  ('16160000-0000-4000-8000-000000000941', '16160000-0000-4000-8000-000000000900', 2);

-- Przystanki z fikstury: 907 logistyk → Kawiarnia (O4, zwykły UPDATE logistyka), 908 bez kierowcy i auta
-- (R3: auto nie do ustalenia), 909 kierowca bez truck_id (R2: jedyne auto kierowcy).
insert into public.transfer_orders (id, recipient_type, recipient_id, recipient_name, created_by, order_id) values
  ('16160000-0000-4000-8000-000000000927', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Fikstura N16', 'a0000000-0000-4000-8000-000000000005', '16160000-0000-4000-8000-000000000934'),
  ('16160000-0000-4000-8000-000000000928', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N16', 'a0000000-0000-4000-8000-000000000005', '16160000-0000-4000-8000-000000000943'),
  ('16160000-0000-4000-8000-000000000929', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N16', 'a0000000-0000-4000-8000-000000000005', '16160000-0000-4000-8000-000000000942');
insert into public.delivery_points (id, driver_id, truck_id, location_id, transfer_order_id, name, address, status, delivery_date) values
  ('16160000-0000-4000-8000-000000000907', 'a0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '16160000-0000-4000-8000-000000000927', 'Fikstura N16', 'ul. Testowa 4', 'pending', current_date),
  ('16160000-0000-4000-8000-000000000908', null, null, 'b0000000-0000-4000-8000-000000000002', '16160000-0000-4000-8000-000000000928', 'Fikstura N16', 'ul. Testowa 2', 'pending', current_date),
  ('16160000-0000-4000-8000-000000000909', 'a0000000-0000-4000-8000-000000000006', null, 'b0000000-0000-4000-8000-000000000002', '16160000-0000-4000-8000-000000000929', 'Fikstura N16', 'ul. Testowa 2', 'pending', current_date);
insert into public.delivery_items (delivery_point_id, flavor_id, batch_id, quantity) values
  ('16160000-0000-4000-8000-000000000908', '16160000-0000-4000-8000-000000000900', '16160000-0000-4000-8000-000000000914', 1),
  ('16160000-0000-4000-8000-000000000909', '16160000-0000-4000-8000-000000000900', '16160000-0000-4000-8000-000000000914', 1);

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
    when 'klient_obcy' then '16160000-0000-4000-8000-000000000990'
    when 'kierowca_bez_auta' then '16160000-0000-4000-8000-000000000991'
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

create function pg_temp.wykonaj(_kto text, _sql text) returns text language plpgsql as $$
declare
  _rola text := current_user;
  _stan text;
  _komunikat text;
begin
  begin
    perform pg_temp.jako(_kto);
    execute _sql;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    return 'ok';
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

create function pg_temp.wiersze() returns bigint language sql as $$
  select (select count(*) from public.transfer_orders)
       + (select count(*) from public.transfer_order_items)
       + (select count(*) from public.inventory_moves)
       + (select count(*) from public.delivery_points)
       + (select count(*) from public.delivery_items)
$$;
create function pg_temp.odcisk() returns text language sql as $$
  select md5(coalesce((select string_agg(format('%s|%s|%s', id, status, updated_at), ',' order by id) from public.b2b_orders), '')
          || coalesce((select string_agg(format('%s|%s', id, status), ',' order by id) from public.pos_requests), '')
          || coalesce((select string_agg(format('%s|%s|%s|%s', id, quantity, from_location, to_location), ',' order by id)
                       from public.inventory_moves), '')
          || coalesce((select string_agg(format('%s|%s|%s|%s|%s', id, status, delivered_at,
                                                recipient_confirmed, recipient_confirmed_at), ',' order by id)
                       from public.delivery_points), '')
          || coalesce((select string_agg(format('%s|%s|%s', order_id, batch_id, quantity), ',' order by order_id, batch_id)
                       from private.zaladunki_bez_kierowcy), ''))
$$;

-- Skutek wywołania, wycofany po pomiarze: 'WYNIK | nowe wiersze: N | dane: bez zmian|zmienione'. Z
-- _komunikat wynik ma też treść błędu.
create function pg_temp.skutek(_kto text, _sql text, _komunikat boolean default false)
returns text language plpgsql as $$
declare
  _rola text := current_user;
  _przed bigint;
  _odcisk text;
  _w text;
  _stan text;
  _tekst text;
  _szczegoly text;
begin
  begin
    _przed := pg_temp.wiersze();
    _odcisk := pg_temp.odcisk();
    begin
      perform pg_temp.jako(_kto);
      execute _sql;
      _w := 'ok';
    exception when others then
      get stacked diagnostics _stan = returned_sqlstate, _tekst = message_text;
      _w := 'blad:' || _stan || case when _komunikat then ':' || _tekst else '' end;
    end;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    raise exception using errcode = 'PT001', message = 'skutek-koniec',
      detail = (pg_temp.wiersze() - _przed)::text || '|'
               || case when pg_temp.odcisk() = _odcisk then 'bez zmian' else 'zmienione' end;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _tekst = message_text, _szczegoly = pg_exception_detail;
    if _stan <> 'PT001' then
      return 'blad-proby:' || _stan || ':' || _tekst;
    end if;
  end;
  return _w || ' | nowe wiersze: ' || split_part(_szczegoly, '|', 1) || ' | dane: ' || split_part(_szczegoly, '|', 2);
end
$$;

-- Wywołania z literałami (bez odwołań do pg_temp w SQL wykonywanym jako authenticated).
create function pg_temp.id(_nnn text) returns uuid language sql immutable as $$
  select ('16160000-0000-4000-8000-000000000' || _nnn)::uuid
$$;
create function pg_temp.zaladuj(_typ text, _nnn text, _kierowca text) returns text language sql as $$
  select format('select public.zaladuj_z_kierowca(%L, %L::uuid, %L::uuid)', _typ, pg_temp.id(_nnn), pg_temp.uid(_kierowca))
$$;
create function pg_temp.potwierdz(_punkt uuid) returns text language sql as $$
  select format('select public.potwierdz_dostawe_odbiorcy(%L::uuid)', _punkt)
$$;
create function pg_temp.stara_dostawa(_punkt uuid) returns text language sql as $$
  select format($q$select public.potwierdz_dostawe(%L::uuid, 'delivered', null, '[]'::jsonb, null)$q$, _punkt)
$$;
create function pg_temp.odbior(_punkt uuid) returns text language sql as $$
  select format('select public.potwierdz_odbior(%L::uuid)', _punkt)
$$;

-- Odczyty właściciela bazy.
create function pg_temp.przystanek(_zamowienie text) returns uuid language sql as $$
  select d.id from public.delivery_points d
  join public.transfer_orders t on t.id = d.transfer_order_id
  where t.order_id = pg_temp.id(_zamowienie)
$$;
create function pg_temp.opis_przystanku(_punkt uuid) returns text language sql as $$
  select concat_ws('|', d.status, d.driver_id, d.truck_id, d.location_id,
                   (d.delivery_date = (now() at time zone 'Europe/Warsaw')::date)::text,
                   (d.delivered_at is not null)::text, d.recipient_confirmed::text, (d.recipient_confirmed_at is not null)::text)
  from public.delivery_points d where d.id = _punkt
$$;
create function pg_temp.pozycje(_punkt uuid) returns text[] language sql as $$
  select array_agg(format('%s|%s', right(i.batch_id::text, 3), i.quantity) order by i.batch_id)
  from public.delivery_items i where i.delivery_point_id = _punkt
$$;
create function pg_temp.ruchy(_partia text) returns text[] language sql as $$
  select array_agg(format('%s|%s|%s|%s', m.type, coalesce(m.from_location::text, '-'), coalesce(m.to_location::text, '-'), m.quantity)
                   order by m.type::text, m.quantity desc, m.from_location, m.to_location)
  from public.inventory_moves m where m.batch_id = pg_temp.id(_partia) and m.type <> 'production'
$$;
create function pg_temp.stan(_partia text, _lokalizacja uuid) returns int language sql as $$
  select coalesce(sum(case when m.to_location = _lokalizacja then m.quantity else -m.quantity end), 0)::int
  from public.inventory_moves m
  where m.batch_id = pg_temp.id(_partia) and _lokalizacja in (m.to_location, m.from_location)
$$;
create function pg_temp.zam(_nnn text) returns text language sql as $$
  select status from public.b2b_orders where id = pg_temp.id(_nnn)
$$;
create function pg_temp.zap(_nnn text) returns text language sql as $$
  select status from public.pos_requests where id = pg_temp.id(_nnn)
$$;

-- Lokalizacje.
create function pg_temp.l(_k text) returns uuid language sql immutable as $$
  select (case _k
    when 'MROZNIA' then '4e26573c-b007-4136-aea4-c2ba110dcda2'
    when 'A1' then 'b0000000-0000-4000-8000-000000000005'
    when 'A2' then 'b0000000-0000-4000-8000-000000000006'
    when 'RYNEK' then 'b0000000-0000-4000-8000-000000000002'
    when 'KAW' then 'b0000000-0000-4000-8000-000000000004'
  end)::uuid
$$;

-- Odmowy dla listy tożsamości: 'kto: wynik' na każdą (skutki wycofane).
create function pg_temp.odmowy(_kto text[], _sql text) returns text[] language sql as $$
  select array_agg(k || ': ' || pg_temp.skutek(k, _sql) order by n)
  from unnest(_kto) with ordinality as x(k, n)
$$;
create function pg_temp.oczekiwane(_kto text[]) returns text[] language sql as $$
  select array_agg(k || ': blad:42501 | nowe wiersze: 0 | dane: bez zmian' order by n)
  from unnest(_kto) with ordinality as x(k, n)
$$;

-- ---------------------------------------------------------------------------------------------
-- ADR-039 pkt 1, 2, 3, 5, 6: schemat, bezpieczeństwo funkcji i granty
-- ---------------------------------------------------------------------------------------------
select is(
  (select format('%s|%s|%s', data_type, is_nullable, (column_default is null)::text)
   from information_schema.columns
   where table_schema = 'public' and table_name = 'delivery_points' and column_name = 'truck_id'),
  'uuid|YES|true',
  'ADR-039 pkt 1: delivery_points.truck_id uuid NULL bez wartości domyślnej (expand)'
);
select is(
  (select format('%s|%s', confrelid::regclass, confdeltype)
   from pg_constraint where conrelid = 'public.delivery_points'::regclass and contype = 'f'
     and conkey = array[(select attnum from pg_attribute where attrelid = 'public.delivery_points'::regclass and attname = 'truck_id')]),
  'pos_locations|a',
  'ADR-039 pkt 1: truck_id to klucz obcy do pos_locations'
);
select ok(
  exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'delivery_points'
            and indexdef like '%(truck_id)%'),
  'sh-kat-baza pkt 7: indeks na kluczu obcym delivery_points.truck_id'
);
select is(
  (select array_agg(format('%s|%s|%s|%s|%s|%s|%s', p.proname, p.prosecdef, coalesce(p.proconfig::text, '-'),
            exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
                    where x.grantee = 0 and x.privilege_type = 'EXECUTE'),
            has_function_privilege('anon', p.oid, 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE'),
            has_function_privilege('service_role', p.oid, 'EXECUTE')) order by p.proname)
   from pg_proc p where p.pronamespace = 'public'::regnamespace
     and p.proname in ('zaladuj_z_kierowca', 'potwierdz_dostawe_odbiorcy', 'potwierdz_odbior')),
  array['potwierdz_dostawe_odbiorcy|t|{"search_path=\"\""}|f|f|t|f',
        'potwierdz_odbior|t|{"search_path=\"\""}|f|f|t|f',
        'zaladuj_z_kierowca|t|{"search_path=\"\""}|f|f|t|f'],
  'ADR-039: zaladuj_z_kierowca, potwierdz_dostawe_odbiorcy i potwierdz_odbior SECURITY DEFINER, pusty search_path, EXECUTE tylko authenticated'
);
select is(
  (select format('%s|%s|%s|%s', pg_get_function_result('public.zaladuj_z_kierowca(text, uuid, uuid)'::regprocedure),
                 pg_get_function_result('public.potwierdz_dostawe_odbiorcy(uuid)'::regprocedure),
                 pg_get_function_result('public.potwierdz_dostawe(uuid, text, uuid, jsonb, text)'::regprocedure),
                 pg_get_function_result('public.potwierdz_odbior(uuid)'::regprocedure))),
  'jsonb|jsonb|void|void',
  'ADR-039 pkt 2, 3, 5: nowe funkcje zwracają jsonb, stare sygnatury i typy wyniku bez zmian (zgodność wstecz)'
);
select is(
  (select format('%s|%s|%s|%s', c.relrowsecurity::text,
                 has_table_privilege('authenticated', c.oid, 'SELECT')::text,
                 has_table_privilege('anon', c.oid, 'SELECT')::text,
                 has_function_privilege('authenticated', 'private.napraw_zaladunki_bez_kierowcy()', 'EXECUTE')::text)
   from pg_class c where c.oid = 'private.zaladunki_bez_kierowcy'::regclass),
  'true|false|false|false',
  'ADR-039 pkt 6: tabela naprawy z RLS, bez dostępu authenticated i anon; funkcja naprawy tylko dla właściciela bazy'
);
select is(
  (select array_agg(t.tgname::text order by t.tgname)
   from pg_trigger t where t.tgrelid = 'public.delivery_points'::regclass and not t.tgisinternal and t.tgname like 'straz_%'),
  array['straz_n16_statusu_przystanku', 'straz_odbiorcy_dostawy', 'straz_potwierdzenia_odbioru'],
  'ADR-039 pkt 4: straż statusu przystanku odpala się przed strażami N3 i N6 (kolejność alfabetyczna)'
);

-- ---------------------------------------------------------------------------------------------
-- W-85/K1 (baza): „Załaduj” z kierowcą (odmowy przed pozytywnymi; skutki wycofane)
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.skutek('logistics', format('select public.zaladuj_z_kierowca(%L, %L::uuid, null)', 'b2b', pg_temp.id('931')), true),
  'blad:P0001:Wybierz kierowcę. | nowe wiersze: 0 | dane: bez zmian',
  'W-85/K1, ADR-039 pkt 2: „Załaduj” bez kierowcy → „Wybierz kierowcę.”, nic nie zapisane');
select is(pg_temp.skutek('logistics', pg_temp.zaladuj('b2b', '931', 'production_manager'), true),
  'blad:P0001:Wybierz kierowcę. | nowe wiersze: 0 | dane: bez zmian',
  'W-85/K1, ADR-039 pkt 2: konto bez roli kierowcy → „Wybierz kierowcę.”, nic nie zapisane');
select is(pg_temp.skutek('logistics', pg_temp.zaladuj('b2b', '931', 'kierowca_bez_auta'), true),
  'blad:P0001:Kierowca nie ma przypisanego auta. | nowe wiersze: 0 | dane: bez zmian',
  'W-85/K1, ADR-039 pkt 2: kierowca bez auta → „Kierowca nie ma przypisanego auta.”, nic nie zapisane');
select is(pg_temp.skutek('logistics', pg_temp.zaladuj('b2b', '935', 'driver'), true),
  'blad:P0001:Klient nie ma lokalizacji dostawy. | nowe wiersze: 0 | dane: bez zmian',
  'W-85 R9: klient B2B bez lokalizacji b2b/b2b_virtual → „Klient nie ma lokalizacji dostawy.”, bez przystanku nie do potwierdzenia, nic nie zapisane');
select is(pg_temp.odmowy(array['production_manager', 'warehouse', 'pos_leader', 'b2b_client', 'ceo', 'bez_roli'],
                         pg_temp.zaladuj('b2b', '931', 'driver')),
  pg_temp.oczekiwane(array['production_manager', 'warehouse', 'pos_leader', 'b2b_client', 'ceo', 'bez_roli']),
  'ADR-039 pkt 2: zaladuj_z_kierowca tylko dla logistics, driver i admin; pozostali → 42501 i nic nie zapisane');
select is(pg_temp.skutek('anon', pg_temp.zaladuj('b2b', '931', 'driver'), true),
  'blad:42501:permission denied for function zaladuj_z_kierowca | nowe wiersze: 0 | dane: bez zmian',
  'ADR-039: anon bez EXECUTE zaladuj_z_kierowca');
select is(pg_temp.skutek('logistics',
    format($q$select public.zaladuj_zamowienie_b2b(%L::uuid, %L::uuid, '[{"batch_id": "%s", "quantity": 3}]'::jsonb)$q$,
           pg_temp.id('931'), pg_temp.l('A2'), pg_temp.id('911')), true),
  'blad:P0001:Wybierz kierowcę przy załadunku. | nowe wiersze: 0 | dane: bez zmian',
  'W-85/K1, ADR-039 pkt 2: stare zaladuj_zamowienie_b2b odmawia „Wybierz kierowcę przy załadunku.”, nic nie zapisane');
select is(pg_temp.skutek('logistics', pg_temp.zaladuj('b2b', '934', 'driver'), true),
  'blad:P0001:Stan nie pozwala na zmianę | nowe wiersze: 0 | dane: bez zmian',
  'ADR-039 pkt 2: zamówienie już w trasie nie jest ładowane drugi raz');

-- Logistyk ładuje O1 z kierowcą …06: towar z mroźni wprost do auta kierowcy.
select is(pg_temp.wykonaj('logistics', pg_temp.zaladuj('b2b', '931', 'driver')), 'ok',
  'W-85/K1: logistyk ładuje zamówienie B2B z kierowcą przez zaladuj_z_kierowca');
select is(pg_temp.zam('931'), 'in_route', 'W-85/K1: zamówienie po załadunku w stanie in_route');
select is(pg_temp.opis_przystanku(pg_temp.przystanek('931')),
  concat_ws('|', 'pending', pg_temp.uid('driver'), pg_temp.l('A1'), pg_temp.l('KAW'), 'true', 'false', 'false', 'false'),
  'W-85/K1, ADR-039 pkt 2: przystanek pending z kierowcą, autem kierowcy, lokalizacją klienta i datą dnia polskiego');
select is(array[pg_temp.pozycje(pg_temp.przystanek('931'))::text, pg_temp.ruchy('911')::text],
  array[array['911|3']::text,
        array['dispatch|' || pg_temp.l('MROZNIA') || '|' || pg_temp.l('A1') || '|3']::text],
  'W-85/K1, ADR-039 pkt 2: pozycja dostawy 3 szt. partii 911 i jeden ruch dispatch mroźnia → auto kierowcy');
select is(pg_temp.skutek('logistics', pg_temp.zaladuj('b2b', '931', 'driver'), true),
  'blad:P0001:Stan nie pozwala na zmianę | nowe wiersze: 0 | dane: bez zmian',
  'W-85 (podwójne kliknięcie „Załaduj”): drugi załadunek tego samego zamówienia odrzucony, bez drugiego przystanku');

-- Kierowca ładuje O3 (ADR-040 pkt 4).
select is(pg_temp.wykonaj('driver', pg_temp.zaladuj('b2b', '933', 'driver')), 'ok',
  'ADR-040 pkt 4: kierowca woła zaladuj_z_kierowca');
select is(array[pg_temp.zam('933'), pg_temp.opis_przystanku(pg_temp.przystanek('933'))],
  array['in_route', concat_ws('|', 'pending', pg_temp.uid('driver'), pg_temp.l('A1'), pg_temp.l('KAW'), 'true', 'false', 'false', 'false')],
  'ADR-040 pkt 4: zamówienie załadowane przez kierowcę ma przystanek z jego autem');

-- Zapotrzebowanie punktu: towar z auta logistyka przechodzi do auta kierowcy.
select is(pg_temp.wykonaj('logistics', pg_temp.zaladuj('pos', '941', 'driver')), 'ok',
  'W-85/K1, ADR-039 pkt 2: logistyk ładuje zapotrzebowanie punktu z kierowcą');
select is(array[pg_temp.zap('941'), pg_temp.opis_przystanku(pg_temp.przystanek('941')),
                pg_temp.pozycje(pg_temp.przystanek('941'))::text, pg_temp.ruchy('912')::text],
  array['in_route',
        concat_ws('|', 'pending', pg_temp.uid('driver'), pg_temp.l('A1'), pg_temp.l('RYNEK'), 'true', 'false', 'false', 'false'),
        array['912|2']::text,
        array['dispatch|' || pg_temp.l('MROZNIA') || '|' || pg_temp.l('A2') || '|3',
              'transfer|' || pg_temp.l('A2') || '|' || pg_temp.l('A1') || '|2']::text],
  'W-85/K1, ADR-039 pkt 2: zapotrzebowanie in_route, przystanek z autem kierowcy, transfer 2 szt. auto logistyka → auto kierowcy');

-- ---------------------------------------------------------------------------------------------
-- W-85/K1 (baza), ADR-039 pkt 6: naprawa zamówień w trasie bez przystanku
-- ---------------------------------------------------------------------------------------------
select ok(private.napraw_zaladunki_bez_kierowcy() >= 1,
  'W-85 R9, ADR-039 pkt 6: funkcja naprawy obejmuje zamówienie w trasie bez przystanku');
select is(array[pg_temp.zam('932'), pg_temp.zam('934'),
                (select string_agg(format('%s|%s|%s', z.truck_id, right(z.batch_id::text, 3), z.quantity), ',')
                 from private.zaladunki_bez_kierowcy z where z.order_id = pg_temp.id('932'))],
  array['ready_for_dispatch', 'in_route', pg_temp.l('A2') || '|913|2'],
  'W-85 R9, Z2: zamówienie bez przystanku wraca do ready_for_dispatch z autem i partią w tabeli naprawy; zamówienie z przystankiem bez zmian');
select is(pg_temp.wykonaj('logistics', pg_temp.zaladuj('b2b', '932', 'driver')), 'ok',
  'W-85 R9: logistyk ładuje naprawione zamówienie z kierowcą');
select is(array[pg_temp.zam('932'), pg_temp.pozycje(pg_temp.przystanek('932'))::text, pg_temp.ruchy('913')::text,
                pg_temp.stan('913', pg_temp.l('MROZNIA'))::text,
                (select count(*)::text from private.zaladunki_bez_kierowcy z where z.order_id = pg_temp.id('932'))],
  array['in_route', array['913|2']::text,
        array['dispatch|' || pg_temp.l('MROZNIA') || '|' || pg_temp.l('A2') || '|2',
              'transfer|' || pg_temp.l('A2') || '|' || pg_temp.l('A1') || '|2']::text,
        '3', '0'],
  'W-85/K1, ADR-039 pkt 6: towar z auta z tabeli naprawy przechodzi do auta kierowcy, bez drugiego wydania z mroźni; wpis usunięty');

-- ---------------------------------------------------------------------------------------------
-- W-85/K5: przystanek pending; nikt poza odbiorcą nie potwierdza (skutki wycofane)
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.odmowy(array['driver', 'logistics', 'admin', 'ceo', 'production_manager', 'warehouse', 'pos_leader', 'klient_obcy', 'bez_roli'],
                         pg_temp.potwierdz(pg_temp.przystanek('931'))),
  pg_temp.oczekiwane(array['driver', 'logistics', 'admin', 'ceo', 'production_manager', 'warehouse', 'pos_leader', 'klient_obcy', 'bez_roli']),
  'W-85/K5, R5: potwierdz_dostawe_odbiorcy przystanku klienta B2B → 42501 dla każdej roli poza odbiorcą, nic się nie zmienia');
select is(pg_temp.odmowy(array['driver', 'logistics', 'admin', 'ceo', 'production_manager', 'warehouse', 'b2b_client', 'klient_obcy', 'bez_roli'],
                         pg_temp.potwierdz(pg_temp.przystanek('941'))),
  pg_temp.oczekiwane(array['driver', 'logistics', 'admin', 'ceo', 'production_manager', 'warehouse', 'b2b_client', 'klient_obcy', 'bez_roli']),
  'W-85/K5, R5: potwierdz_dostawe_odbiorcy przystanku punktu → 42501 dla każdej roli poza kierownikiem punktu, nic się nie zmienia');
select is(pg_temp.odmowy(array['driver', 'logistics', 'admin', 'ceo', 'production_manager', 'warehouse', 'pos_leader', 'b2b_client', 'klient_obcy', 'bez_roli'],
                         pg_temp.stara_dostawa(pg_temp.przystanek('931'))),
  pg_temp.oczekiwane(array['driver', 'logistics', 'admin', 'ceo', 'production_manager', 'warehouse', 'pos_leader', 'b2b_client', 'klient_obcy', 'bez_roli']),
  'W-85/K5, ADR-039 pkt 5: stare potwierdz_dostawe odmawia każdej roli, także odbiorcy; nic się nie zmienia');
select is(pg_temp.odmowy(array['driver', 'logistics', 'admin', 'ceo', 'production_manager', 'warehouse', 'pos_leader', 'klient_obcy', 'bez_roli'],
                         pg_temp.odbior(pg_temp.przystanek('931'))),
  pg_temp.oczekiwane(array['driver', 'logistics', 'admin', 'ceo', 'production_manager', 'warehouse', 'pos_leader', 'klient_obcy', 'bez_roli']),
  'W-85/K5, ADR-039 pkt 5: potwierdz_odbior przystanku klienta B2B → 42501 dla każdego konta poza odbiorcą (bez gałęzi zarządu)');
select is(pg_temp.odmowy(array['driver', 'logistics', 'admin', 'ceo', 'production_manager', 'warehouse', 'b2b_client', 'klient_obcy', 'bez_roli'],
                         pg_temp.odbior(pg_temp.przystanek('941'))),
  pg_temp.oczekiwane(array['driver', 'logistics', 'admin', 'ceo', 'production_manager', 'warehouse', 'b2b_client', 'klient_obcy', 'bez_roli']),
  'W-85/K5, ADR-039 pkt 5: potwierdz_odbior przystanku punktu → 42501 dla każdego konta poza kierownikiem punktu');
select is(pg_temp.skutek('driver', pg_temp.potwierdz(pg_temp.przystanek('931')), true),
  'blad:42501:Dostawę potwierdza odbiorca. | nowe wiersze: 0 | dane: bez zmian',
  'W-85 R5, ADR-039 pkt 3: komunikat odmowy „Dostawę potwierdza odbiorca.”');
select is(pg_temp.skutek('anon', pg_temp.potwierdz(pg_temp.przystanek('931')), true),
  'blad:42501:permission denied for function potwierdz_dostawe_odbiorcy | nowe wiersze: 0 | dane: bez zmian',
  'ADR-039: anon bez EXECUTE potwierdz_dostawe_odbiorcy');

-- Zwykły UPDATE (stara aplikacja, ręczny zapis): straż przystanku i straże statusów zamówień.
select is(array[
    pg_temp.skutek('driver', format($q$update public.delivery_points set status = 'delivered' where id = %L$q$, pg_temp.przystanek('931'))),
    pg_temp.skutek('driver', format($q$update public.delivery_points set status = 'partial', delivered_at = now() where id = %L$q$, pg_temp.przystanek('931'))),
    pg_temp.skutek('driver', format($q$update public.delivery_points set recipient_confirmed = true where id = %L$q$, pg_temp.przystanek('931'))),
    pg_temp.skutek('logistics', $q$update public.delivery_points set status = 'delivered' where id = '16160000-0000-4000-8000-000000000907'$q$),
    pg_temp.skutek('logistics', $q$update public.delivery_points set recipient_confirmed = true where id = '16160000-0000-4000-8000-000000000907'$q$)],
  array_fill('blad:42501 | nowe wiersze: 0 | dane: bez zmian'::text, array[5]),
  'W-85/K5, ADR-039 pkt 4: zwykły UPDATE stanu, daty dostawy i recipient_confirmed przystanku przez kierowcę i logistyka → odmowa straży');
select is(array[
    pg_temp.skutek('driver', format($q$update public.b2b_orders set status = 'delivered' where id = %L$q$, pg_temp.id('931'))),
    pg_temp.skutek('logistics', format($q$update public.b2b_orders set status = 'delivered' where id = %L$q$, pg_temp.id('934'))),
    pg_temp.skutek('logistics', format($q$update public.pos_requests set status = 'delivered' where id = %L$q$, pg_temp.id('941')))],
  array_fill('blad:42501 | nowe wiersze: 0 | dane: bez zmian'::text, array[3]),
  'W-85/K5, ADR-039 pkt 4: zwykły UPDATE stanu zamówienia B2B (kierowca, logistyk) i zapotrzebowania (logistyk) na delivered → odmowa straży');

-- ---------------------------------------------------------------------------------------------
-- W-85/K3: klient B2B potwierdza dostawę
-- ---------------------------------------------------------------------------------------------
select is(array[pg_temp.stan('911', pg_temp.l('A1')), pg_temp.stan('911', pg_temp.l('KAW'))], array[4, 0],
  'W-85/K3: przed potwierdzeniem na aucie kierowcy 4 szt. partii 911 (O1 i O3), u klienta 0');
select is(pg_temp.wykonaj('b2b_client', pg_temp.potwierdz(pg_temp.przystanek('931'))), 'ok',
  'W-85/K3: klient B2B lokalizacji potwierdza dostawę przez potwierdz_dostawe_odbiorcy');
select is(array[pg_temp.opis_przystanku(pg_temp.przystanek('931')), pg_temp.zam('931')],
  array[concat_ws('|', 'delivered', pg_temp.uid('driver'), pg_temp.l('A1'), pg_temp.l('KAW'), 'true', 'true', 'true', 'true'), 'delivered'],
  'W-85/K3, R4: przystanek delivered z recipient_confirmed i czasem, zamówienie B2B delivered');
select is(array[pg_temp.stan('911', pg_temp.l('A1')), pg_temp.stan('911', pg_temp.l('KAW'))], array[1, 3],
  'W-85/K3, R4: stan auta maleje o 3 szt., stan lokalizacji klienta rośnie o 3 szt. (pozycje dostawy)');
select is(pg_temp.ruchy('911'),
  array['delivery|' || pg_temp.l('A1') || '|' || pg_temp.l('KAW') || '|3',
        'dispatch|' || pg_temp.l('MROZNIA') || '|' || pg_temp.l('A1') || '|3',
        'dispatch|' || pg_temp.l('MROZNIA') || '|' || pg_temp.l('A1') || '|1'],
  'W-85/K3: jeden ruch delivery auto kierowcy → klient');

-- ---------------------------------------------------------------------------------------------
-- W-85/K6 (baza): drugie potwierdzenie
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.skutek('b2b_client', pg_temp.potwierdz(pg_temp.przystanek('931')), true),
  'blad:P0001:Ta dostawa jest już potwierdzona. | nowe wiersze: 0 | dane: bez zmian',
  'W-85/K6: drugie potwierdzenie → „Ta dostawa jest już potwierdzona.”, bez nowych ruchów');
select is(pg_temp.skutek('b2b_client', pg_temp.odbior(pg_temp.przystanek('931')), true),
  'blad:P0001:Odbiór już potwierdzony | nowe wiersze: 0 | dane: bez zmian',
  'W-85/K6: stare potwierdz_odbior na potwierdzonym przystanku → odmowa, bez nowych ruchów');
select is((select count(*)::int from public.inventory_moves m
           where m.type = 'delivery' and m.notes = 'Dostawa do ' || left(pg_temp.przystanek('931')::text, 8)),
  1,
  'W-85/K6: ruchy inventory_moves przystanku zmieniają się tylko raz');

-- ---------------------------------------------------------------------------------------------
-- W-85/K4: kierownik punktu potwierdza dostawę (zapotrzebowanie)
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.wykonaj('pos_leader', pg_temp.potwierdz(pg_temp.przystanek('941'))), 'ok',
  'W-85/K4: kierownik punktu (pos_leader) potwierdza dostawę');
select is(array[pg_temp.opis_przystanku(pg_temp.przystanek('941')), pg_temp.zap('941'),
                pg_temp.stan('912', pg_temp.l('A1'))::text, pg_temp.stan('912', pg_temp.l('RYNEK'))::text],
  array[concat_ws('|', 'delivered', pg_temp.uid('driver'), pg_temp.l('A1'), pg_temp.l('RYNEK'), 'true', 'true', 'true', 'true'),
        'delivered', '0', '2'],
  'W-85/K4, R4: przystanek delivered z potwierdzeniem, zapotrzebowanie delivered, auto 0 szt., punkt +2 szt.');
select is(pg_temp.skutek('pos_leader', pg_temp.potwierdz(pg_temp.przystanek('941')), true),
  'blad:P0001:Ta dostawa jest już potwierdzona. | nowe wiersze: 0 | dane: bez zmian',
  'W-85/K6: drugie potwierdzenie kierownika punktu → „Ta dostawa jest już potwierdzona.”');

-- ---------------------------------------------------------------------------------------------
-- ADR-039 pkt 3, 5: przystanki sprzed N16 (bez truck_id) i stara aplikacja odbiorcy
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.skutek('pos_leader', pg_temp.potwierdz(pg_temp.id('908')), true),
  'blad:P0001:Nie można ustalić auta dostawy. | nowe wiersze: 0 | dane: bez zmian',
  'ADR-039 pkt 3: przystanek bez truck_id i bez auta kierowcy → „Nie można ustalić auta dostawy.”, nic się nie zmienia');
select is(pg_temp.wykonaj('pos_leader', pg_temp.odbior(pg_temp.id('909'))), 'ok',
  'ADR-039 pkt 5: stare potwierdz_odbior odbiorcy na przystanku pending wywołuje potwierdzenie dostawy');
select is(array[pg_temp.opis_przystanku(pg_temp.id('909')), pg_temp.zap('942'),
                pg_temp.stan('914', pg_temp.l('A1'))::text, pg_temp.stan('914', pg_temp.l('RYNEK'))::text],
  array[concat_ws('|', 'delivered', pg_temp.uid('driver'), null, pg_temp.l('RYNEK'), 'true', 'true', 'true', 'true'),
        'delivered', '1', '1'],
  'ADR-039 pkt 3: przystanek bez truck_id → towar z jedynego auta kierowcy; zapotrzebowanie delivered');

-- Seed bez zmian (ADR-039 pkt 6 na danych seeda): żadne zamówienie in_route bez przystanku poza fiksturą.
select is(
  (select count(*)::int from public.b2b_orders o
   where o.status = 'in_route' and o.id::text not like '16160000-%'
     and not exists (select 1 from public.transfer_orders t join public.delivery_points d on d.transfer_order_id = t.id
                     where t.order_id = o.id)),
  0,
  'W-85 R9: po migracji żadne zamówienie B2B nie jest w trasie bez przystanku');

-- Komunikaty bez identyfikatorów i danych osobowych (ADR-014).
select is(pg_temp.skutek('pos_leader', pg_temp.potwierdz(pg_temp.przystanek('933')), true),
  'blad:42501:Dostawę potwierdza odbiorca. | nowe wiersze: 0 | dane: bez zmian',
  'ADR-014: odmowa odbiorcy innej lokalizacji z komunikatem bez parametrów');

select * from finish();
rollback;
