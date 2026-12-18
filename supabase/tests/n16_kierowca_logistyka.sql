-- N16 (issue #223, T66): kierowca z uprawnieniami logistyka. ADR-040 pkt 1–5 i 7; karta W-86 (K2 część
-- bazy, K3 część matrycy, K4, K5). Nazwy asercji mają kryterium karty albo punkt ADR.
--
-- Metody (wzór n16_dostawa_odbiorcy.sql):
--   - pg_temp.wykonaj: wywołanie jako tożsamość, wynik 'ok' albo 'blad:SQLSTATE:komunikat'; skutki
--     udanego wywołania zostają do końca transakcji testu;
--   - pg_temp.skutek: to samo wywołanie w podtransakcji wycofanej po pomiarze; wynik 'zmiana' albo
--     'bez zmian' (nowe wiersze tabel operacji albo zmienione stany, ilości i rezerwacje);
--   - pg_temp.ile: liczba wierszy widocznych dla tożsamości (SELECT przez RLS).
--
-- Tożsamości (seed): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05 (Auto
-- Testowe 2, b0…06), driver …06 = kierowca A (Auto Testowe 1, b0…05), pos_leader …07 (Rynek b0…02),
-- b2b_client …08 (Kawiarnia b0…04). Fikstury: kierowca B 66…990 (rola driver, auto 66…980), klient obcy
-- 66…991 (rola b2b_client, punkt 66…981). Dane zapotrzebowań, raportów i inwentaryzacji dotyczą Punktu
-- Testowego Park (b0…03, bez kierownika), więc pos_leader …07 i b2b_client …08 nie widzą ich z polityk
-- własności.
--
-- Negatywne „magazyn” (W-86/K5 „warehouse (poza lista_kierowcow)”): tylko tam, gdzie magazyn nie ma
-- dostępu z polityk sprzed N16. Magazyn czyta zamówienia B2B i ich pozycje (polityki „Warehouse can view
-- orders/order items”), wszystkie przystanki i ich pozycje („Admins can view all deliveries”, „Read
-- delivery items”) i zakłada zlecenia („Warehouse/Admin can create transfers”) od Lovable; zwrot na
-- mroźnię zapisują produkcja i magazyn polityką „Operational roles can insert moves” (N3). Te komórki
-- sprawdza rls_macierz.sql; tu zostają bez zmian.
begin;
select plan(47);

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 16660000-…-000000000NNN, smak z prefiksem n16k-.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', '16660000-0000-4000-8000-000000000990', 'authenticated', 'authenticated',
   'n16k-kierowca-b@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fikstura N16 kierowca B"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '16660000-0000-4000-8000-000000000991', 'authenticated', 'authenticated',
   'n16k-klient-obcy@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fikstura N16 klient"}', now(), now());
insert into public.user_roles (user_id, role) values
  ('16660000-0000-4000-8000-000000000990', 'driver'),
  ('16660000-0000-4000-8000-000000000991', 'b2b_client');
insert into public.pos_locations (id, name, address, type, leader_id) values
  ('16660000-0000-4000-8000-000000000980', 'Fikstura N16 auto B', 'Baza aut', 'truck', '16660000-0000-4000-8000-000000000990'),
  ('16660000-0000-4000-8000-000000000981', 'Fikstura N16 klient obcy', 'ul. Obca 1', 'b2b', '16660000-0000-4000-8000-000000000991');

insert into public.flavors (id, slug, name) values
  ('16660000-0000-4000-8000-000000000900', 'n16k-smak', 'Smak N16 kierowca');

-- Partie: 911 (10 szt. w mroźni), 912 (4 szt. na aucie kierowcy A), 913 (1 szt. na aucie kierowcy B,
-- pozycja jego przystanku).
insert into public.production_batches (id, batch_number, flavor_id, quantity, production_date)
select ('16660000-0000-4000-8000-000000000' || n)::uuid, 'N16K-0' || n, '16660000-0000-4000-8000-000000000900', 10,
       now() - interval '3 days'
from unnest(array['911', '912', '913']) n;
insert into public.inventory_moves (batch_id, to_location, quantity, type, batch_type, created_by) values
  ('16660000-0000-4000-8000-000000000911', '4e26573c-b007-4136-aea4-c2ba110dcda2', 10, 'production', 'full', 'a0000000-0000-4000-8000-000000000003'),
  ('16660000-0000-4000-8000-000000000912', '4e26573c-b007-4136-aea4-c2ba110dcda2', 4, 'production', 'full', 'a0000000-0000-4000-8000-000000000003'),
  ('16660000-0000-4000-8000-000000000913', '4e26573c-b007-4136-aea4-c2ba110dcda2', 1, 'production', 'full', 'a0000000-0000-4000-8000-000000000003');
insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, batch_type, created_by, notes) values
  ('16660000-0000-4000-8000-000000000912', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 4, 'transfer', 'full', 'a0000000-0000-4000-8000-000000000004', 'Wydanie N16K'),
  ('16660000-0000-4000-8000-000000000913', '4e26573c-b007-4136-aea4-c2ba110dcda2', '16660000-0000-4000-8000-000000000980', 1, 'transfer', 'full', 'a0000000-0000-4000-8000-000000000004', 'Wydanie N16K');

-- Zamówienia B2B klienta obcego: O1 złożone (przyjęcie, spakowanie i załadunek przez kierowcę A), O2 złożone
-- (odczyty i sondy zapisu) z rezerwacją.
insert into public.b2b_orders (id, client_id, status, notes) values
  ('16660000-0000-4000-8000-000000000931', '16660000-0000-4000-8000-000000000991', 'submitted', 'N16K'),
  ('16660000-0000-4000-8000-000000000932', '16660000-0000-4000-8000-000000000991', 'submitted', 'N16K');
insert into public.b2b_order_items (order_id, flavor_id, quantity, price) values
  ('16660000-0000-4000-8000-000000000931', '16660000-0000-4000-8000-000000000900', 2, 0),
  ('16660000-0000-4000-8000-000000000932', '16660000-0000-4000-8000-000000000900', 1, 0);
insert into public.b2b_reservations (id, order_id, flavor_id, quantity) values
  ('16660000-0000-4000-8000-000000000935', '16660000-0000-4000-8000-000000000932', '16660000-0000-4000-8000-000000000900', 1);

-- Zapotrzebowania Parku (założone przez administratora): R1 przyjęte (kompletacja i załadunek przez
-- kierowcę A), R2 przyjęte (przypisanie trasy przez kierowcę A), R3 złożone (odczyty i sondy zapisu).
insert into public.pos_requests (id, location_id, created_by, status, notes) values
  ('16660000-0000-4000-8000-000000000941', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'accepted', 'N16K'),
  ('16660000-0000-4000-8000-000000000942', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'accepted', 'N16K'),
  ('16660000-0000-4000-8000-000000000943', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'submitted', 'N16K');
insert into public.pos_request_items (request_id, flavor_id, quantity) values
  ('16660000-0000-4000-8000-000000000943', '16660000-0000-4000-8000-000000000900', 1);
insert into public.pos_request_shortage_items (request_id, shortage_type, reference_key, quantity) values
  ('16660000-0000-4000-8000-000000000943', 'dry', 'n16k', 1);

-- Raport braków suchych i inwentaryzacja Parku.
insert into public.dry_stock_reports (id, location_id, created_by) values
  ('16660000-0000-4000-8000-000000000951', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001');
insert into public.dry_stock_report_items (report_id, product_id, current_qty, optimal_qty) values
  ('16660000-0000-4000-8000-000000000951', 'c0000000-0000-4000-8000-000000000001', 1, 2);
insert into public.pos_inventories (id, location_id, created_by) values
  ('16660000-0000-4000-8000-000000000961', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001');
insert into public.pos_inventory_items (inventory_id, flavor_id, quantity) values
  ('16660000-0000-4000-8000-000000000961', '16660000-0000-4000-8000-000000000900', 1);
insert into public.pos_inventory_dry_items (inventory_id, dry_product_id, quantity) values
  ('16660000-0000-4000-8000-000000000961', 'c0000000-0000-4000-8000-000000000001', 1);
insert into public.pos_shortage_results (inventory_id, shortage_type, reference_key) values
  ('16660000-0000-4000-8000-000000000961', 'dry', 'n16k');

-- Trasa kierowcy B: zlecenie logistyka i przystanek do Parku z pozycją.
insert into public.transfer_orders (id, recipient_type, recipient_id, recipient_name, created_by) values
  ('16660000-0000-4000-8000-000000000927', 'pos', 'b0000000-0000-4000-8000-000000000003', 'Fikstura N16K', 'a0000000-0000-4000-8000-000000000005');
insert into public.delivery_points (id, driver_id, truck_id, location_id, transfer_order_id, name, address, status, delivery_date) values
  ('16660000-0000-4000-8000-000000000907', '16660000-0000-4000-8000-000000000990', '16660000-0000-4000-8000-000000000980',
   'b0000000-0000-4000-8000-000000000003', '16660000-0000-4000-8000-000000000927', 'Fikstura N16K', 'ul. Testowa 3', 'pending', current_date);
insert into public.delivery_items (delivery_point_id, flavor_id, batch_id, quantity) values
  ('16660000-0000-4000-8000-000000000907', '16660000-0000-4000-8000-000000000900', '16660000-0000-4000-8000-000000000913', 1);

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
    when 'kierowca_b' then '16660000-0000-4000-8000-000000000990'
  end)::uuid
$$;

create function pg_temp.id(_nnn text) returns uuid language sql immutable as $$
  select ('16660000-0000-4000-8000-000000000' || _nnn)::uuid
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

-- Liczba wierszy zapytania widocznych dla tożsamości.
create function pg_temp.ile(_kto text, _sql text) returns int language plpgsql as $$
declare
  _rola text := current_user;
  _n int;
begin
  perform pg_temp.jako(_kto);
  execute format('select count(*)::int from (%s) q', _sql) into _n;
  perform set_config('role', _rola, true);
  perform set_config('request.jwt.claims', '', true);
  return _n;
end
$$;

-- Odcisk danych operacji panelu logistyki (czytany jako właściciel bazy).
create function pg_temp.odcisk() returns text language sql as $$
  select md5(
       coalesce((select string_agg(format('%s|%s', id, status), ',' order by id) from public.b2b_orders), '')
    || coalesce((select string_agg(format('%s|%s', id, status), ',' order by id) from public.pos_requests), '')
    || coalesce((select string_agg(format('%s|%s|%s', id, quantity, is_active), ',' order by id) from public.b2b_reservations), '')
    || (select count(*) from public.b2b_reservations)::text
    || (select count(*) from public.transfer_orders)::text
    || (select count(*) from public.transfer_order_items)::text
    || (select count(*) from public.delivery_points)::text
    || (select count(*) from public.delivery_items)::text
    || (select count(*) from public.inventory_moves)::text
    || (select count(*) from public.alerts)::text
    || (select count(*) from public.pos_request_items)::text)
$$;

-- Skutek wywołania, wycofany po pomiarze: 'zmiana' albo 'bez zmian'.
create function pg_temp.skutek(_kto text, _sql text) returns text language plpgsql as $$
declare
  _rola text := current_user;
  _odcisk text;
  _stan text;
  _szczegoly text;
begin
  begin
    _odcisk := pg_temp.odcisk();
    begin
      perform pg_temp.jako(_kto);
      execute _sql;
    exception when others then
      null;
    end;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    raise exception using errcode = 'PT001', message = 'skutek-koniec',
      detail = case when pg_temp.odcisk() = _odcisk then 'bez zmian' else 'zmiana' end;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _szczegoly = pg_exception_detail;
    if _stan <> 'PT001' then
      return 'blad-proby:' || _stan;
    end if;
  end;
  return _szczegoly;
end
$$;

-- Wynik dla listy tożsamości: 'kto: wynik'.
create function pg_temp.skutki(_kto text[], _sql text) returns text[] language sql as $$
  select array_agg(k || ': ' || pg_temp.skutek(k, _sql) order by n)
  from unnest(_kto) with ordinality as x(k, n)
$$;
create function pg_temp.ile_dla(_kto text[], _sql text) returns text[] language sql as $$
  select array_agg(k || ': ' || pg_temp.ile(k, _sql) order by n)
  from unnest(_kto) with ordinality as x(k, n)
$$;
create function pg_temp.kazdy(_kto text[], _wynik text) returns text[] language sql as $$
  select array_agg(k || ': ' || _wynik order by n)
  from unnest(_kto) with ordinality as x(k, n)
$$;

create function pg_temp.zam(_nnn text) returns text language sql as $$
  select status from public.b2b_orders where id = pg_temp.id(_nnn)
$$;
create function pg_temp.zap(_nnn text) returns text language sql as $$
  select status from public.pos_requests where id = pg_temp.id(_nnn)
$$;
create function pg_temp.stan(_partia text, _lokalizacja uuid) returns int language sql as $$
  select coalesce(sum(case when m.to_location = _lokalizacja then m.quantity else -m.quantity end), 0)::int
  from public.inventory_moves m
  where m.batch_id = pg_temp.id(_partia) and _lokalizacja in (m.to_location, m.from_location)
$$;

-- Role bez uprawnień logistyki (ADR-040 pkt 7) i ich podzbiór bez magazynu.
create function pg_temp.obce() returns text[] language sql immutable as $$
  select array['production_manager', 'warehouse', 'b2b_client', 'pos_leader']
$$;
create function pg_temp.obce_bez_magazynu() returns text[] language sql immutable as $$
  select array['production_manager', 'b2b_client', 'pos_leader']
$$;

-- ---------------------------------------------------------------------------------------------
-- ADR-040 pkt 1: funkcja roli
-- ---------------------------------------------------------------------------------------------
select is(
  (select format('%s|%s|%s|%s|%s|%s|%s|%s', p.provolatile, p.prosecdef, coalesce(p.proconfig::text, '-'),
            pg_get_function_result(p.oid),
            exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
                    where x.grantee = 0 and x.privilege_type = 'EXECUTE'),
            has_function_privilege('anon', p.oid, 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE'),
            has_function_privilege('service_role', p.oid, 'EXECUTE'))
   from pg_proc p where p.oid = 'private.ma_uprawnienia_logistyki(uuid)'::regprocedure),
  's|t|{"search_path=\"\""}|boolean|f|f|t|f',
  'ADR-040 pkt 1: ma_uprawnienia_logistyki STABLE, SECURITY DEFINER, pusty search_path, EXECUTE tylko authenticated'
);
select is(
  (select array_agg(k || ':' || private.ma_uprawnienia_logistyki(pg_temp.uid(k)) order by n)
   from unnest(array['admin', 'ceo', 'production_manager', 'warehouse', 'logistics', 'driver', 'pos_leader',
                     'b2b_client', 'bez_roli', 'kierowca_b']) with ordinality as x(k, n)),
  array['admin:false', 'ceo:false', 'production_manager:false', 'warehouse:false', 'logistics:true', 'driver:true',
        'pos_leader:false', 'b2b_client:false', 'bez_roli:false', 'kierowca_b:true'],
  'ADR-040 pkt 1, W-86 R5: uprawnienia logistyki mają tylko role logistics i driver (role osobne)'
);
select is(
  (select array_agg(format('%s|%s|%s', p.proname, p.prosecdef, pg_get_function_identity_arguments(p.oid)) order by p.proname)
   from pg_proc p where p.pronamespace = 'public'::regnamespace
     and p.proname in ('skompletuj_zapotrzebowanie', 'przypisz_trase', 'lista_kierowcow')),
  array['lista_kierowcow|t|',
        'przypisz_trase|f|_source text, _order_id uuid, _driver_id uuid, _truck_id uuid, _items jsonb, _recipient_name text, _lat double precision, _lng double precision, _delivery_date date',
        'skompletuj_zapotrzebowanie|f|_request_id uuid, _truck_id uuid, _items jsonb, _moves jsonb'],
  'ADR-040 pkt 4: funkcje z tą samą sygnaturą i trybem bezpieczeństwa (zgodność wstecz)'
);
select is(
  (select array_agg(format('%s|%s|%s', polname, polcmd, polroles::regrole[]::text) order by polname)
   from pg_policy where polrelid = 'public.delivery_items'::regclass and polname like '%(N16)'),
  array['Logistics view all delivery items (N16)|r|{authenticated}'],
  'ADR-040 pkt 3: nowa polityka SELECT delivery_items tylko dla authenticated'
);

-- ---------------------------------------------------------------------------------------------
-- W-86/K5: odczyt danych panelu logistyki (zamówienia, zapotrzebowania, raporty, trasy innego kierowcy)
-- ---------------------------------------------------------------------------------------------
create temp table odczyty (lp serial, tabela text, zapytanie text, magazyn int);
insert into odczyty (tabela, zapytanie, magazyn) values
  ('b2b_orders', $q$select 1 from public.b2b_orders where id = '16660000-0000-4000-8000-000000000932'$q$, 1),
  ('b2b_order_items', $q$select 1 from public.b2b_order_items where order_id = '16660000-0000-4000-8000-000000000932'$q$, 1),
  ('b2b_reservations', $q$select 1 from public.b2b_reservations where order_id = '16660000-0000-4000-8000-000000000932'$q$, 0),
  ('pos_requests', $q$select 1 from public.pos_requests where id = '16660000-0000-4000-8000-000000000943'$q$, 0),
  ('pos_request_items', $q$select 1 from public.pos_request_items where request_id = '16660000-0000-4000-8000-000000000943'$q$, 0),
  ('pos_request_shortage_items', $q$select 1 from public.pos_request_shortage_items where request_id = '16660000-0000-4000-8000-000000000943'$q$, 0),
  ('dry_stock_reports', $q$select 1 from public.dry_stock_reports where id = '16660000-0000-4000-8000-000000000951'$q$, 0),
  ('dry_stock_report_items', $q$select 1 from public.dry_stock_report_items where report_id = '16660000-0000-4000-8000-000000000951'$q$, 0),
  ('pos_inventories', $q$select 1 from public.pos_inventories where id = '16660000-0000-4000-8000-000000000961'$q$, 0),
  ('pos_inventory_items', $q$select 1 from public.pos_inventory_items where inventory_id = '16660000-0000-4000-8000-000000000961'$q$, 0),
  ('pos_inventory_dry_items', $q$select 1 from public.pos_inventory_dry_items where inventory_id = '16660000-0000-4000-8000-000000000961'$q$, 0),
  ('pos_shortage_results', $q$select 1 from public.pos_shortage_results where inventory_id = '16660000-0000-4000-8000-000000000961'$q$, 0),
  ('delivery_points', $q$select 1 from public.delivery_points where driver_id = '16660000-0000-4000-8000-000000000990'$q$, 1),
  ('delivery_items', $q$select 1 from public.delivery_items where delivery_point_id = '16660000-0000-4000-8000-000000000907'$q$, 1);

create function pg_temp.odczyt(_kto text) returns text[] language sql as $$
  select array_agg(o.tabela || ':' || pg_temp.ile(_kto, o.zapytanie) order by o.lp) from odczyty o
$$;
create function pg_temp.odczyt_oczekiwany(_n int, _magazyn boolean default false) returns text[] language sql as $$
  select array_agg(o.tabela || ':' || case when _magazyn then o.magazyn else _n end order by o.lp) from odczyty o
$$;

select is(pg_temp.odczyt('driver'), pg_temp.odczyt_oczekiwany(1),
  'W-86/K5, ADR-040 pkt 2–3: kierowca A czyta zamówienia B2B, rezerwacje, zapotrzebowania, raporty, inwentaryzacje oraz przystanki i pozycje trasy kierowcy B');
select is(pg_temp.odczyt('logistics'), pg_temp.odczyt_oczekiwany(1),
  'ADR-040 pkt 3: logistyk czyta te same dane, także pozycje przystanku kierowcy B (nowa polityka delivery_items)');
select is(pg_temp.odczyt('production_manager'), pg_temp.odczyt_oczekiwany(0),
  'W-86/K5: production_manager nie czyta danych panelu logistyki');
select is(pg_temp.odczyt('b2b_client'), pg_temp.odczyt_oczekiwany(0),
  'W-86/K5: b2b_client nie czyta cudzych zamówień ani danych panelu logistyki');
select is(pg_temp.odczyt('pos_leader'), pg_temp.odczyt_oczekiwany(0),
  'W-86/K5: pos_leader nie czyta danych cudzego punktu ani panelu logistyki');
select is(pg_temp.odczyt('warehouse'), pg_temp.odczyt_oczekiwany(0, true),
  'W-86/K5: magazyn nie czyta rezerwacji, zapotrzebowań, raportów ani inwentaryzacji (zamówienia i przystanki jak przed N16)');

-- ---------------------------------------------------------------------------------------------
-- W-86/K5: zapisy wprost (polityki N5 i Lovable z ADR-040 pkt 2); skutki wycofane
-- ---------------------------------------------------------------------------------------------
create temp table zapisy (lp serial, opis text, zapytanie text, magazyn text);
insert into zapisy (opis, zapytanie, magazyn) values
  ('przyjęcie zamówienia B2B (b2b_orders UPDATE)',
   $q$update public.b2b_orders set status = 'accepted' where id = '16660000-0000-4000-8000-000000000932'$q$, 'bez zmian'),
  ('rezerwacja B2B (b2b_reservations UPDATE)',
   $q$update public.b2b_reservations set quantity = quantity + 1 where id = '16660000-0000-4000-8000-000000000935'$q$, 'bez zmian'),
  ('rezerwacja B2B (b2b_reservations INSERT)',
   $q$insert into public.b2b_reservations (order_id, flavor_id, quantity) values ('16660000-0000-4000-8000-000000000932', '16660000-0000-4000-8000-000000000900', 1)$q$, 'bez zmian'),
  ('rezerwacja B2B (b2b_reservations DELETE)',
   $q$delete from public.b2b_reservations where id = '16660000-0000-4000-8000-000000000935'$q$, 'bez zmian'),
  ('przyjęcie zapotrzebowania (pos_requests UPDATE)',
   $q$update public.pos_requests set status = 'accepted' where id = '16660000-0000-4000-8000-000000000943'$q$, 'bez zmian'),
  ('pozycja zapotrzebowania (pos_request_items INSERT)',
   $q$insert into public.pos_request_items (request_id, flavor_id, quantity) values ('16660000-0000-4000-8000-000000000943', '16660000-0000-4000-8000-000000000900', 1)$q$, 'bez zmian'),
  ('alert dojrzewania (alerts INSERT)',
   $q$insert into public.alerts (type, message, location) values ('warning', 'n16k', 'Test')$q$, 'bez zmian'),
  ('zlecenie (transfer_orders INSERT)',
   $q$insert into public.transfer_orders (recipient_type, recipient_name, created_by) values ('pos', 'N16K', auth.uid())$q$, 'zmiana');

create function pg_temp.zapis(_kto text) returns text[] language sql as $$
  select array_agg(z.opis || ': ' || pg_temp.skutek(_kto, z.zapytanie) order by z.lp) from zapisy z
$$;
create function pg_temp.zapis_oczekiwany(_wynik text, _magazyn boolean default false) returns text[] language sql as $$
  select array_agg(z.opis || ': ' || case when _magazyn then z.magazyn else _wynik end order by z.lp) from zapisy z
$$;

select is(pg_temp.zapis('driver'), pg_temp.zapis_oczekiwany('zmiana'),
  'W-86/K2, K5, ADR-040 pkt 2: kierowca przyjmuje zamówienie i zapotrzebowanie, zmienia rezerwacje, dopisuje pozycje, alert i zlecenie');
select is(pg_temp.zapis('logistics'), pg_temp.zapis_oczekiwany('zmiana'),
  'ADR-040 pkt 2: logistyk wykonuje te same zapisy (bez zmian względem N5)');
select is(pg_temp.zapis('production_manager'), pg_temp.zapis_oczekiwany('bez zmian'),
  'W-86/K5: production_manager nie zapisuje danych panelu logistyki');
select is(pg_temp.zapis('b2b_client'), pg_temp.zapis_oczekiwany('bez zmian'),
  'W-86/K5: b2b_client nie zapisuje cudzych zamówień ani danych panelu logistyki');
select is(pg_temp.zapis('pos_leader'), pg_temp.zapis_oczekiwany('bez zmian'),
  'W-86/K5: pos_leader nie zapisuje cudzego zapotrzebowania ani danych panelu logistyki');
select is(pg_temp.zapis('warehouse'), pg_temp.zapis_oczekiwany('bez zmian', true),
  'W-86/K5: magazyn nie zmienia zamówień, rezerwacji, zapotrzebowań ani alertów (zlecenie jak przed N16)');

-- Straże: kierowca tylko do przodu i bez potwierdzenia dostawy (ADR-039 pkt 4, W-86 R4).
select is(array[
    pg_temp.skutek('driver', $q$update public.b2b_orders set status = 'cancelled' where id = '16660000-0000-4000-8000-000000000932'$q$),
    pg_temp.skutek('driver', $q$update public.b2b_orders set notes = 'zmiana' where id = '16660000-0000-4000-8000-000000000932'$q$),
    pg_temp.skutek('driver', $q$update public.pos_requests set status = 'delivered' where id = '16660000-0000-4000-8000-000000000943'$q$)],
  array_fill('bez zmian'::text, array[3]),
  'W-86 R4, ADR-040 pkt 2: straże zamówień B2B i zapotrzebowań odrzucają u kierowcy anulowanie, zmianę kolumn i delivered');
select is(pg_temp.wykonaj('driver', $q$update public.pos_requests set status = 'delivered' where id = '16660000-0000-4000-8000-000000000943'$q$),
  'blad:42501:Dostawę potwierdza odbiorca.',
  'W-86 R4: kierowca nie ustawia delivered zapotrzebowania („Dostawę potwierdza odbiorca.”)');

-- ---------------------------------------------------------------------------------------------
-- W-86/K2 (baza): kierowca na tablicy — przyjęcie, spakowanie, załadunek z kierowcą
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.wykonaj('driver', $q$update public.b2b_orders set status = 'accepted', updated_at = now() where id = '16660000-0000-4000-8000-000000000931'$q$),
  'ok', 'W-86/K2: kierowca przyjmuje zamówienie B2B (submitted → accepted)');
select is(pg_temp.wykonaj('driver', $q$update public.b2b_orders set status = 'ready_for_dispatch', updated_at = now() where id = '16660000-0000-4000-8000-000000000931'$q$),
  'ok', 'W-86/K2: kierowca oznacza zamówienie jako spakowane (accepted → ready_for_dispatch)');
select is(pg_temp.zam('931'), 'ready_for_dispatch', 'W-86/K2: zamówienie w kolumnie „Do załadunku”');
select is(pg_temp.wykonaj('driver', format('select public.zaladuj_z_kierowca(%L, %L::uuid, %L::uuid)', 'b2b', pg_temp.id('931'), pg_temp.uid('kierowca_b'))),
  'ok', 'W-86/K2, W-85: kierowca A ładuje zamówienie B2B z wyborem kierowcy B');
select is(array[pg_temp.zam('931'),
                (select d.driver_id::text || '|' || d.truck_id::text from public.delivery_points d
                 join public.transfer_orders t on t.id = d.transfer_order_id where t.order_id = pg_temp.id('931')),
                pg_temp.stan('911', '16660000-0000-4000-8000-000000000980'::uuid)::text],
  array['in_route', pg_temp.uid('kierowca_b')::text || '|16660000-0000-4000-8000-000000000980', '2'],
  'W-86/K2: zamówienie „W trasie”, przystanek kierowcy B z jego autem, 2 szt. z mroźni na aucie B');

-- Zapotrzebowanie punktu: kompletacja na auto kierowcy A, potem załadunek z kierowcą B.
select is(pg_temp.wykonaj('driver',
    format($q$select public.skompletuj_zapotrzebowanie(%L::uuid, %L::uuid, '[{"flavor_id": "%s", "quantity": 2}]'::jsonb, '[{"batch_id": "%s", "quantity": 2}]'::jsonb)$q$,
           pg_temp.id('941'), 'b0000000-0000-4000-8000-000000000005', pg_temp.id('900'), pg_temp.id('911'))),
  'ok', 'W-86/K2, ADR-040 pkt 4: kierowca kompletuje zapotrzebowanie punktu na swoje auto');
select is(array[pg_temp.zap('941'), pg_temp.stan('911', 'b0000000-0000-4000-8000-000000000005'::uuid)::text,
                (select sum(quantity)::text from public.pos_request_items where request_id = pg_temp.id('941'))],
  array['ready_for_dispatch', '2', '2'],
  'W-86/K2: zapotrzebowanie „Do załadunku”, pozycje zapisane, 2 szt. z mroźni na aucie kierowcy A');
select is(pg_temp.wykonaj('driver', format('select public.zaladuj_z_kierowca(%L, %L::uuid, %L::uuid)', 'pos', pg_temp.id('941'), pg_temp.uid('kierowca_b'))),
  'ok', 'W-86/K2: kierowca A ładuje zapotrzebowanie punktu z wyborem kierowcy B');
select is(pg_temp.zap('941'), 'in_route', 'W-86/K2: zapotrzebowanie „W trasie”');

-- ---------------------------------------------------------------------------------------------
-- W-86/K5: przypisanie trasy, lista kierowców, zwrot i wydanie z mroźni
-- ---------------------------------------------------------------------------------------------
create function pg_temp.przypisz() returns text language sql as $$
  select format($q$select public.przypisz_trase('pos', %L::uuid, %L::uuid, %L::uuid, '[{"flavor_id": "%s", "quantity": 1}]'::jsonb, 'Fikstura N16K', null, null, current_date)$q$,
                pg_temp.id('942'), pg_temp.uid('kierowca_b'), 'b0000000-0000-4000-8000-000000000005', pg_temp.id('900'))
$$;
select is(pg_temp.skutki(pg_temp.obce(), pg_temp.przypisz()), pg_temp.kazdy(pg_temp.obce(), 'bez zmian'),
  'W-86/K5: przypisz_trase odmawia production_manager, warehouse, b2b_client i pos_leader, nic nie zapisane');
select is(pg_temp.wykonaj('logistics', pg_temp.przypisz()), 'blad:42501:NOT_AUTHORIZED:Brak przypisanego pojazdu',
  'ADR-040 pkt 4: przypisz_trase wydaje tylko z auta wołającego (logistyk nie przypisuje z auta kierowcy A)');
select is(pg_temp.wykonaj('driver', pg_temp.przypisz()), 'ok',
  'W-86/K5, ADR-040 pkt 4: kierowca A przypisuje trasę ze swojego auta kierowcy B');
select is(array[pg_temp.zap('942'),
                (select count(*)::text from public.delivery_points d join public.transfer_orders t on t.id = d.transfer_order_id
                 where t.order_id = pg_temp.id('942') and d.driver_id = pg_temp.uid('kierowca_b')
                   and t.created_by = pg_temp.uid('driver'))],
  array['in_route', '1'],
  'W-86/K5: zapotrzebowanie w trasie, przystanek kierowcy B w zleceniu kierowcy A');

select is(pg_temp.ile('driver', $q$select 1 from public.lista_kierowcow() where user_id = '16660000-0000-4000-8000-000000000990'$q$), 1,
  'W-86/K5, ADR-040 pkt 4: kierowca widzi listę kierowców (z kierowcą B)');
select is(pg_temp.ile('warehouse', $q$select 1 from public.lista_kierowcow() where user_id = '16660000-0000-4000-8000-000000000990'$q$), 1,
  'ADR-040 pkt 4: magazyn dalej widzi listę kierowców');
select is(
  (select array_agg(k || ': ' || pg_temp.wykonaj(k, 'select * from public.lista_kierowcow()') order by n)
   from unnest(pg_temp.obce_bez_magazynu()) with ordinality as x(k, n)),
  pg_temp.kazdy(pg_temp.obce_bez_magazynu(), 'blad:42501:NOT_AUTHORIZED:Brak uprawnień'),
  'W-86/K5: lista_kierowcow odmawia production_manager, b2b_client i pos_leader');

create function pg_temp.zwrot() returns text language sql as $$
  select format($q$insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, notes, created_by) values (%L, 'b0000000-0000-4000-8000-000000000005', '4e26573c-b007-4136-aea4-c2ba110dcda2', 1, 'return', 'N16K zwrot', auth.uid())$q$,
                pg_temp.id('912'))
$$;
select is(pg_temp.skutki(array['b2b_client', 'pos_leader'], pg_temp.zwrot()), pg_temp.kazdy(array['b2b_client', 'pos_leader'], 'bez zmian'),
  'W-86/K5: zwrot z auta na mroźnię odmówiony b2b_client i pos_leader');
select is(pg_temp.wykonaj('driver', pg_temp.zwrot()), 'ok', 'W-86/K5: kierowca przyjmuje zwrot z auta na mroźnię');

create function pg_temp.wydanie() returns text language sql as $$
  select format($q$select public.safe_dispatch_move(%L::uuid, '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 1, 'dispatch', 'full', 'N16K wydanie', null)$q$,
                pg_temp.id('911'))
$$;
select is(pg_temp.skutki(pg_temp.obce(), pg_temp.wydanie()), pg_temp.kazdy(pg_temp.obce(), 'bez zmian'),
  'W-86/K5: wydanie z mroźni odmówione production_manager, warehouse, b2b_client i pos_leader');
select is(pg_temp.wykonaj('driver', pg_temp.wydanie()), 'ok', 'W-86/K5: kierowca wydaje towar z mroźni na swoje auto');

-- Kompletacja: odmowy (skutki wycofane).
select is(pg_temp.skutki(pg_temp.obce(),
    format($q$select public.skompletuj_zapotrzebowanie(%L::uuid, %L::uuid, '[{"flavor_id": "%s", "quantity": 1}]'::jsonb, '[{"batch_id": "%s", "quantity": 1}]'::jsonb)$q$,
           pg_temp.id('943'), 'b0000000-0000-4000-8000-000000000005', pg_temp.id('900'), pg_temp.id('911'))),
  pg_temp.kazdy(pg_temp.obce(), 'bez zmian'),
  'W-86/K5: skompletuj_zapotrzebowanie odmawia production_manager, warehouse, b2b_client i pos_leader');

-- ---------------------------------------------------------------------------------------------
-- W-86/K3, K4, ADR-040 pkt 5: matryca widoków
-- ---------------------------------------------------------------------------------------------
select is(
  (select array_agg(u.widok || ':' || u.dozwolony order by u.widok) from public.uprawnienia_widokow u
   where u.rola = 'driver' and u.widok like 'logistyka.%'),
  (select array_agg(u.widok || ':true' order by u.widok) from public.uprawnienia_widokow u
   where u.rola = 'logistics' and u.widok like 'logistyka.%'),
  'W-86/K4, R1: po migracji kierowca ma dozwolone wszystkie pary panelu logistyki, które ma logistyk'
);
select is(
  (select array_agg(format('%s:%s:%s', x.rola, x.pary, x.dozwolone) order by x.rola::text)
   from (select u.rola, count(*) as pary, count(*) filter (where u.dozwolony) as dozwolone
         from public.uprawnienia_widokow u group by u.rola) x),
  array['b2b_client:4:4', 'ceo:43:43', 'driver:6:6', 'logistics:6:6', 'pos_leader:7:7', 'production_manager:4:4', 'warehouse:4:4'],
  'W-86/K4: pary innych ról bez zmian (74 pary matrycy N12 i N14)'
);

-- Funkcja migracji na stanie z wyłączoną parą kierowcy (W-86 Z5) i wyłączoną parą logistyka.
update public.uprawnienia_widokow set dozwolony = false where widok = 'logistyka.kompletacja' and rola in ('driver', 'logistics');
update public.uprawnienia_widokow set dozwolony = false where widok = 'logistyka.trasy' and rola = 'ceo';
select is(private.n16_wlacz_widoki_kierowcy(), 1,
  'ADR-040 pkt 5, W-86 Z5: migracja włącza kierowcy jedną wyłączoną parę panelu logistyki');
select is(
  (select array_agg(format('%s|%s|%s', u.widok, u.rola, u.dozwolony) order by u.widok, u.rola::text)
   from public.uprawnienia_widokow u where (u.widok = 'logistyka.kompletacja') or (u.widok = 'logistyka.trasy' and u.rola = 'ceo')),
  array['logistyka.kompletacja|ceo|t', 'logistyka.kompletacja|driver|t', 'logistyka.kompletacja|logistics|f',
        'logistyka.trasy|ceo|f'],
  'ADR-040 pkt 5: zmienia tylko pary kierowcy; pary logistyka i prezesa bez zmian'
);
select is(
  (select array_agg(format('%s|%s|%s|%s|%s', coalesce(h.kto::text, 'migracja'), h.widok, h.rola, h.stara, h.nowa))
   from public.uprawnienia_widokow_historia h where h.rola = 'driver'),
  array['migracja|logistyka.kompletacja|driver|f|t'],
  'ADR-040 pkt 5, W-69 R6: zmiana migracji ma wpis w historii (autor: migracja)'
);

-- K3: administrator wyłącza kierowcy „Kompletację” funkcją zapisu; para logistyka (tu włączona z
-- powrotem jako właściciel bazy) bez zmian.
update public.uprawnienia_widokow set dozwolony = true where widok = 'logistyka.kompletacja' and rola = 'logistics';
update public.uprawnienia_widokow set dozwolony = true where widok = 'logistyka.trasy' and rola = 'ceo';
select is(
  pg_temp.wykonaj('admin', format($q$select public.zapisz_uprawnienia_widokow('[{"widok": "logistyka.kompletacja", "rola": "driver", "dozwolony": false}]'::jsonb, %s)$q$,
                                  (select coalesce(max(id), 0) from public.uprawnienia_widokow_historia))),
  'ok', 'W-86/K3, R3: administrator wyłącza kierowcy „Kompletację” funkcją zapisz_uprawnienia_widokow');
select is(
  (select array_agg(format('%s|%s', u.rola, u.dozwolony) order by u.rola::text)
   from public.uprawnienia_widokow u where u.widok = 'logistyka.kompletacja'),
  array['ceo|t', 'driver|f', 'logistics|t'],
  'W-86/K3: para kierowcy wyłączona, a para logistyka nie');
select is(pg_temp.ile('driver', $q$select 1 from public.uprawnienia_widokow where widok like 'logistyka.%' and dozwolony$q$), 5,
  'W-86/K3: kierowca czyta 5 dozwolonych widoków panelu logistyki (bez „Kompletacji”)');

select * from finish();
rollback;
