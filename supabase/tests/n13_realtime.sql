-- Publikacja realtime N13 (issue #148, T47; ADR-033 pkt 1; karta W-71, kryteria K1 i K3).
--
--   - W-71/K1: publikacja supabase_realtime zawiera tabele źródłowe z „Zakresu widoków” karty W-71
--     (tabela po tabeli), tabele dopisane w ADR-033 pkt 1 (pos_request_items, pos_locations) i tabele
--     obecne przed N13 (flavors, pos_inventory_items); ponowne dopisanie (blok z migracji
--     20261209180100_n13_publikacja_realtime.sql) niczego nie zmienia; nowe tabele mają domyślną
--     tożsamość replikacji (bez REPLICA IDENTITY FULL, ADR-033 pkt 1);
--   - W-71/K3: Realtime (Postgres Changes) wysyła zmianę tylko subskrybentowi, którego polityka SELECT
--     obejmuje wiersz, więc test sprawdza polityki SELECT tabel z publikacji: klient B2B A nie widzi
--     wierszy klienta B w b2b_orders, b2b_order_items, delivery_points, delivery_items i pos_requests.
--     Kontrola: te same wiersze widzi administrator (fikstura istnieje i jest widoczna dla roli z
--     dostępem), a klient A widzi swoje odpowiedniki tam, gdzie jego polityka je obejmuje.
--
-- Metoda jak w n13_uprawnienia.sql: pg_temp.wartosc zwraca wynik zapytania jako tożsamość
-- ('ok:wartość' albo 'blad:SQLSTATE:komunikat'); rola wraca po każdej próbie. Wszystko wycofane.
--
-- Tożsamości (seed): admin …01, driver …06, b2b_client …08 = klient A (lider punktu b2b_virtual b…04);
-- fikstura: klient B 7e57…1401 z punktem 7e57…1402.
begin;
select plan(38);

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 7e570000-…-00000000014xx, adresy @example.test.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000001401', 'authenticated', 'authenticated',
        'n13-klient-b@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Klient B N13"}', now(), now());
insert into public.user_roles (user_id, role) values ('7e570000-0000-4000-8000-000000001401', 'b2b_client');

insert into public.pos_locations (id, name, address, type, leader_id) values
  ('7e570000-0000-4000-8000-000000001402', 'Fikstura N13 klient B', 'ul. Testowa 14, 00-001 Testowo', 'b2b', '7e570000-0000-4000-8000-000000001401');

insert into public.flavors (id, slug, name) values ('7e570000-0000-4000-8000-000000001403', 'n13-realtime-smak', 'Smak N13 realtime');

-- Zamówienia, pozycje, zlecenia wydania, punkty trasy, pozycje dostawy i zapotrzebowania: …141x klienta
-- A (…08, punkt b…04), …142x klienta B (…1401, punkt …1402).
insert into public.b2b_orders (id, client_id, status, notes) values
  ('7e570000-0000-4000-8000-000000001411', 'a0000000-0000-4000-8000-000000000008', 'submitted', 'Fikstura N13 klient A'),
  ('7e570000-0000-4000-8000-000000001421', '7e570000-0000-4000-8000-000000001401', 'submitted', 'Fikstura N13 klient B');
insert into public.b2b_order_items (id, order_id, flavor_id, quantity, price) values
  ('7e570000-0000-4000-8000-000000001412', '7e570000-0000-4000-8000-000000001411', '7e570000-0000-4000-8000-000000001403', 1, 0),
  ('7e570000-0000-4000-8000-000000001422', '7e570000-0000-4000-8000-000000001421', '7e570000-0000-4000-8000-000000001403', 1, 0);
insert into public.transfer_orders (id, recipient_type, recipient_id, recipient_name, created_by, order_id) values
  ('7e570000-0000-4000-8000-000000001413', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Fikstura N13 klient A', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000001411'),
  ('7e570000-0000-4000-8000-000000001423', 'b2b', '7e570000-0000-4000-8000-000000001402', 'Fikstura N13 klient B', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000001421');
insert into public.delivery_points (id, driver_id, location_id, transfer_order_id, name, address) values
  ('7e570000-0000-4000-8000-000000001414', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000001413', 'Fikstura N13 klient A', 'ul. Testowa 4, 00-001 Testowo'),
  ('7e570000-0000-4000-8000-000000001424', 'a0000000-0000-4000-8000-000000000006', '7e570000-0000-4000-8000-000000001402', '7e570000-0000-4000-8000-000000001423', 'Fikstura N13 klient B', 'ul. Testowa 14, 00-001 Testowo');
insert into public.delivery_items (id, delivery_point_id, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-000000001415', '7e570000-0000-4000-8000-000000001414', '7e570000-0000-4000-8000-000000001403', 1),
  ('7e570000-0000-4000-8000-000000001425', '7e570000-0000-4000-8000-000000001424', '7e570000-0000-4000-8000-000000001403', 1);
insert into public.pos_requests (id, location_id, created_by, status) values
  ('7e570000-0000-4000-8000-000000001416', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000008', 'submitted'),
  ('7e570000-0000-4000-8000-000000001426', '7e570000-0000-4000-8000-000000001402', '7e570000-0000-4000-8000-000000001401', 'submitted');

-- ---------------------------------------------------------------------------------------------
-- Pomocnicze
-- ---------------------------------------------------------------------------------------------
create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'admin' then 'a0000000-0000-4000-8000-000000000001'
    when 'klient_a' then 'a0000000-0000-4000-8000-000000000008'
    when 'klient_b' then '7e570000-0000-4000-8000-000000001401'
  end)::uuid
$$;

-- Wartość pierwszej kolumny zapytania jako tożsamość ('ok:wartość' albo 'blad:SQLSTATE:komunikat').
-- Wyjątek kończący podtransakcję przywraca rolę i claims.
create function pg_temp.wartosc(_kto text, _sql text) returns text
language plpgsql as $$
declare
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    perform set_config('request.jwt.claims',
      json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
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

-- Liczba widocznych wierszy tabeli o danym id jako tożsamość.
create function pg_temp.widzi(_kto text, _tabela text, _id text) returns text language sql as $$
  select pg_temp.wartosc(_kto, format('select count(*)::text from public.%I where id = %L', _tabela, _id))
$$;

create function pg_temp.w_publikacji(_tabela text) returns boolean language sql stable as $$
  select exists (
    select 1 from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = _tabela
  )
$$;

-- ---------------------------------------------------------------------------------------------
-- W-71/K1: skład publikacji, tabela po tabeli
-- ---------------------------------------------------------------------------------------------
-- Partia, ruch mroźni i stan punktu po dostawie.
select ok(pg_temp.w_publikacji('production_batches'), 'W-71/K1: production_batches w supabase_realtime');
select ok(pg_temp.w_publikacji('inventory_moves'), 'W-71/K1: inventory_moves w supabase_realtime');
-- Zamówienie B2B.
select ok(pg_temp.w_publikacji('b2b_orders'), 'W-71/K1: b2b_orders w supabase_realtime (przed N13, zostaje)');
select ok(pg_temp.w_publikacji('b2b_order_items'), 'W-71/K1: b2b_order_items w supabase_realtime');
select ok(pg_temp.w_publikacji('b2b_reservations'), 'W-71/K1: b2b_reservations w supabase_realtime (przed N13, zostaje)');
-- Zapotrzebowanie punktu.
select ok(pg_temp.w_publikacji('pos_requests'), 'W-71/K1: pos_requests w supabase_realtime');
select ok(pg_temp.w_publikacji('pos_inventories'), 'W-71/K1: pos_inventories w supabase_realtime (przed N13, zostaje)');
-- Trasa i dostawa.
select ok(pg_temp.w_publikacji('delivery_points'), 'W-71/K1: delivery_points w supabase_realtime');
select ok(pg_temp.w_publikacji('delivery_items'), 'W-71/K1: delivery_items w supabase_realtime');
select ok(pg_temp.w_publikacji('transfer_orders'), 'W-71/K1: transfer_orders w supabase_realtime');
-- ADR-033 pkt 1 poza tabelą karty i tabele publikacji sprzed N13.
select ok(pg_temp.w_publikacji('pos_request_items'), 'ADR-033 pkt 1: pos_request_items w supabase_realtime');
select ok(pg_temp.w_publikacji('pos_locations'), 'ADR-033 pkt 1: pos_locations w supabase_realtime');
select ok(pg_temp.w_publikacji('flavors'), 'ADR-033: flavors w supabase_realtime (przed N13, zostaje)');
select ok(pg_temp.w_publikacji('pos_inventory_items'), 'ADR-033: pos_inventory_items w supabase_realtime (przed N13, zostaje)');

select is(
  (select array_agg(tablename::text order by tablename) from pg_catalog.pg_publication_tables
   where pubname = 'supabase_realtime' and schemaname = 'public'),
  array['b2b_order_items', 'b2b_orders', 'b2b_reservations', 'delivery_items', 'delivery_points', 'flavors',
        'inventory_moves', 'pos_inventories', 'pos_inventory_items', 'pos_locations', 'pos_request_items',
        'pos_requests', 'production_batches', 'transfer_orders'],
  'ADR-033 pkt 1: publikacja supabase_realtime ma dokładnie 14 tabel public (5 sprzed N13 i 9 z N13)'
);

-- Idempotencja: blok z migracji uruchomiony drugi raz nie zgłasza błędu i nie zmienia publikacji
-- (skład porównany ze stanem sprzed ponownego uruchomienia, nie ze stałą).
create temp table publikacja_przed on commit drop as
  select array_agg(tablename::text order by tablename) as tabele
  from pg_catalog.pg_publication_tables where pubname = 'supabase_realtime';
select lives_ok(
  $q$
  do $do$
  declare
    _tabela text;
  begin
    foreach _tabela in array array[
      'production_batches', 'inventory_moves', 'pos_requests', 'pos_request_items', 'b2b_order_items',
      'delivery_points', 'delivery_items', 'transfer_orders', 'pos_locations'
    ] loop
      if not exists (
        select 1 from pg_catalog.pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = _tabela
      ) then
        execute format('alter publication supabase_realtime add table public.%I', _tabela);
      end if;
    end loop;
  end
  $do$
  $q$,
  'migracja N13 uruchomiona ponownie przechodzi bez błędu (idempotentna)'
);
select is(
  (select array_agg(tablename::text order by tablename) from pg_catalog.pg_publication_tables
   where pubname = 'supabase_realtime'),
  (select tabele from publikacja_przed),
  'po ponownym uruchomieniu skład publikacji bez zmian'
);

-- Bez REPLICA IDENTITY FULL (ADR-033 pkt 1; poza zakresem #148): nowe tabele mają tożsamość domyślną.
select is(
  (select array_agg(relname::text order by relname) from pg_class
   where relnamespace = 'public'::regnamespace and relreplident <> 'd'
     and relname in ('production_batches', 'inventory_moves', 'pos_requests', 'pos_request_items',
                     'b2b_order_items', 'delivery_points', 'delivery_items', 'transfer_orders', 'pos_locations')),
  null,
  'ADR-033 pkt 1: tabele dopisane w N13 mają domyślną tożsamość replikacji (bez FULL)'
);

-- ---------------------------------------------------------------------------------------------
-- W-71/K3: polityki SELECT tabel z publikacji, klient B2B A wobec zmian klienta B
-- ---------------------------------------------------------------------------------------------
-- b2b_orders
select is(pg_temp.widzi('klient_a', 'b2b_orders', '7e570000-0000-4000-8000-000000001421'), 'ok:0',
  'W-71/K3: klient B2B A nie widzi zamówienia klienta B (b2b_orders)');
select is(pg_temp.widzi('klient_b', 'b2b_orders', '7e570000-0000-4000-8000-000000001421'), 'ok:1',
  'W-71/K3 kontrola: klient B widzi swoje zamówienie (b2b_orders)');
select is(pg_temp.widzi('klient_a', 'b2b_orders', '7e570000-0000-4000-8000-000000001411'), 'ok:1',
  'W-71/K3 kontrola: klient A widzi swoje zamówienie (b2b_orders)');
select is(pg_temp.widzi('klient_b', 'b2b_orders', '7e570000-0000-4000-8000-000000001411'), 'ok:0',
  'W-71/K3: klient B2B B nie widzi zamówienia klienta A (b2b_orders)');

-- b2b_order_items
select is(pg_temp.widzi('klient_a', 'b2b_order_items', '7e570000-0000-4000-8000-000000001422'), 'ok:0',
  'W-71/K3: klient B2B A nie widzi pozycji zamówienia klienta B (b2b_order_items)');
select is(pg_temp.widzi('klient_b', 'b2b_order_items', '7e570000-0000-4000-8000-000000001422'), 'ok:1',
  'W-71/K3 kontrola: klient B widzi pozycję swojego zamówienia (b2b_order_items)');
select is(pg_temp.widzi('klient_a', 'b2b_order_items', '7e570000-0000-4000-8000-000000001412'), 'ok:1',
  'W-71/K3 kontrola: klient A widzi pozycję swojego zamówienia (b2b_order_items)');

-- delivery_points
select is(pg_temp.widzi('klient_a', 'delivery_points', '7e570000-0000-4000-8000-000000001424'), 'ok:0',
  'W-71/K3: klient B2B A nie widzi punktu trasy do klienta B (delivery_points)');
select is(pg_temp.widzi('admin', 'delivery_points', '7e570000-0000-4000-8000-000000001424'), 'ok:1',
  'W-71/K3 kontrola: administrator widzi punkt trasy do klienta B (delivery_points)');
select is(pg_temp.widzi('klient_b', 'delivery_points', '7e570000-0000-4000-8000-000000001424'), 'ok:1',
  'W-71/K3 kontrola: klient B widzi punkt trasy do swojego punktu (delivery_points)');
select is(pg_temp.widzi('klient_a', 'delivery_points', '7e570000-0000-4000-8000-000000001414'), 'ok:1',
  'W-71/K3 kontrola: klient A widzi punkt trasy do swojego punktu (delivery_points)');

-- delivery_items
select is(pg_temp.widzi('klient_a', 'delivery_items', '7e570000-0000-4000-8000-000000001425'), 'ok:0',
  'W-71/K3: klient B2B A nie widzi pozycji dostawy do klienta B (delivery_items)');
select is(pg_temp.widzi('admin', 'delivery_items', '7e570000-0000-4000-8000-000000001425'), 'ok:1',
  'W-71/K3 kontrola: administrator widzi pozycję dostawy do klienta B (delivery_items)');
select is(pg_temp.widzi('klient_b', 'delivery_items', '7e570000-0000-4000-8000-000000001425'), 'ok:1',
  'W-71/K3 kontrola: klient B widzi pozycję dostawy do swojego punktu (delivery_items)');
select is(pg_temp.widzi('klient_a', 'delivery_items', '7e570000-0000-4000-8000-000000001415'), 'ok:1',
  'W-71/K3 kontrola: klient A widzi pozycję dostawy do swojego punktu (delivery_items)');

-- pos_requests
select is(pg_temp.widzi('klient_a', 'pos_requests', '7e570000-0000-4000-8000-000000001426'), 'ok:0',
  'W-71/K3: klient B2B A nie widzi zapotrzebowania punktu klienta B (pos_requests)');
select is(pg_temp.widzi('admin', 'pos_requests', '7e570000-0000-4000-8000-000000001426'), 'ok:1',
  'W-71/K3 kontrola: administrator widzi zapotrzebowanie punktu klienta B (pos_requests)');
select is(pg_temp.widzi('klient_b', 'pos_requests', '7e570000-0000-4000-8000-000000001416'), 'ok:0',
  'W-71/K3: klient B2B B nie widzi zapotrzebowania punktu klienta A (pos_requests)');

-- Zmiana u klienta B po zapisie (zdarzenie UPDATE): A nadal nie widzi wiersza w nowym stanie.
update public.b2b_orders set notes = 'Fikstura N13 klient B po zmianie' where id = '7e570000-0000-4000-8000-000000001421';
update public.delivery_points set status = 'delivered', delivered_at = now() where id = '7e570000-0000-4000-8000-000000001424';
select is(
  pg_temp.wartosc('klient_a', $q$select count(*)::text from public.b2b_orders where notes = 'Fikstura N13 klient B po zmianie'$q$),
  'ok:0',
  'W-71/K3: po zmianie zamówienia klienta B klient A nadal go nie widzi (b2b_orders)'
);
select is(
  pg_temp.wartosc('klient_a', $q$select count(*)::text from public.delivery_points where id = '7e570000-0000-4000-8000-000000001424' and status = 'delivered'$q$),
  'ok:0',
  'W-71/K3: po dostawie do klienta B klient A nadal nie widzi punktu trasy (delivery_points)'
);

select * from finish();
rollback;
