-- Stan katalogu bazy (issue #10, T3; ADR-003 pkt 2): polityki RLS, funkcje SECURITY DEFINER z
-- search_path i granty EXECUTE dla PUBLIC i anon w schemacie public.
--
-- Test utrwala stan po migracjach z repo. Każda zmiana polityki (nazwa, operacja, role, treść
-- USING/WITH CHECK), funkcji (definicja, SECURITY DEFINER, proconfig) albo grantów czerwieni go:
-- zmiana musi przyjść razem z aktualizacją tego pliku i testów macierzy (rls_*.sql, rpc_*.sql).
-- Sumy md5 liczone z pg_policies i pg_get_functiondef po `shctl db reset` (2026-12-04).
-- Granty EXECUTE dla PUBLIC i anon na funkcjach SECURITY DEFINER to luki B-111, B-115..B-118
-- (docs/07-realizacja/T-10.md); tu są zapisane jako stan obecny, oczekiwane zachowanie opisują
-- todo w rpc_*.sql.
--
-- N2 (issue #37, ADR-007): listy polityk, funkcji public i grantów bez zmian; sumy md5 rozdzielone na
-- obiekty spoza N2 (wartość jak przed migracją) i 13 polityk oraz 2 funkcje zmienione w N2.
--
-- N3 (issue #43, ADR-012 pkt 3): lista polityk traci dokładnie „Clients create order items” i
-- „Clients create reservations”; lista funkcji public i granty bez zmian poza SECURITY DEFINER i
-- search_path check_negative_stock; sumy „reszty” liczone bez obiektów N2 i N3 mają tę samą wartość
-- przed migracją N3 i po niej; obiekty N3 (3 polityki, check_negative_stock, 2 funkcje private i 2
-- triggery) mają osobne sumy z komentarzem „N3, ADR-010/ADR-011”.
begin;
select plan(18);

-- RLS włączone na wszystkich 33 tabelach public.
select is(
  (select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'),
  33,
  'schemat public ma 33 tabele'
);
select is(
  (select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity),
  0,
  'każda tabela public ma włączone RLS'
);
select set_eq(
  $$select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'v'
      and not coalesce(c.reloptions::text[] && '{security_invoker=true,security_invoker=on}'::text[], false)$$,
  array[]::text[],
  'każdy widok public ma security_invoker'
);

-- Lista polityk (tabela, nazwa, operacja, role).
select set_eq(
  $$select tablename::text, policyname::text, cmd::text, roles::text from pg_policies where schemaname = 'public'$$,
  $$values
    ('alerts', 'Admins can delete alerts', 'DELETE', '{authenticated}'),
    ('alerts', 'Admins can manage alerts', 'INSERT', '{authenticated}'),
    ('alerts', 'Admins can update alerts', 'UPDATE', '{authenticated}'),
    ('alerts', 'Staff can read alerts', 'SELECT', '{authenticated}'),
    ('b2b_allocations', 'Admins delete allocations', 'DELETE', '{public}'),
    ('b2b_allocations', 'Admins manage allocations', 'INSERT', '{public}'),
    ('b2b_allocations', 'Admins update allocations', 'UPDATE', '{public}'),
    ('b2b_allocations', 'Clients read own allocations', 'SELECT', '{public}'),
    ('b2b_order_items', 'Admins manage order items', 'ALL', '{public}'),
    ('b2b_order_items', 'Clients view own order items', 'SELECT', '{authenticated}'),
    ('b2b_order_items', 'Warehouse can view order items', 'SELECT', '{public}'),
    ('b2b_orders', 'Admins delete orders', 'DELETE', '{public}'),
    ('b2b_orders', 'Admins manage all orders', 'UPDATE', '{public}'),
    ('b2b_orders', 'Admins view all orders', 'SELECT', '{public}'),
    ('b2b_orders', 'Clients create orders', 'INSERT', '{public}'),
    ('b2b_orders', 'Clients update submitted orders', 'UPDATE', '{authenticated}'),
    ('b2b_orders', 'Clients view own orders', 'SELECT', '{public}'),
    ('b2b_orders', 'Warehouse can update order status', 'UPDATE', '{authenticated}'),
    ('b2b_orders', 'Warehouse can view orders', 'SELECT', '{public}'),
    ('b2b_reservations', 'Admins manage reservations', 'ALL', '{authenticated}'),
    ('b2b_reservations', 'Clients update own reservations', 'UPDATE', '{authenticated}'),
    ('b2b_reservations', 'Clients view own reservations', 'SELECT', '{authenticated}'),
    ('delivery_items', 'Admin/Warehouse can manage delivery items', 'INSERT', '{authenticated}'),
    ('delivery_items', 'Admins can delete delivery items', 'DELETE', '{authenticated}'),
    ('delivery_items', 'POS/B2B can read delivery items', 'SELECT', '{authenticated}'),
    ('delivery_items', 'Read delivery items', 'SELECT', '{authenticated}'),
    ('delivery_points', 'Admins can delete deliveries', 'DELETE', '{authenticated}'),
    ('delivery_points', 'Admins can view all deliveries', 'SELECT', '{public}'),
    ('delivery_points', 'Admins/Warehouse can manage deliveries', 'INSERT', '{authenticated}'),
    ('delivery_points', 'B2B client can confirm delivery receipt', 'UPDATE', '{authenticated}'),
    ('delivery_points', 'B2B client can view location deliveries', 'SELECT', '{authenticated}'),
    ('delivery_points', 'Drivers can update own deliveries', 'UPDATE', '{public}'),
    ('delivery_points', 'Drivers can view own deliveries', 'SELECT', '{public}'),
    ('delivery_points', 'POS leader can confirm delivery receipt', 'UPDATE', '{authenticated}'),
    ('delivery_points', 'POS leader can view location deliveries', 'SELECT', '{authenticated}'),
    ('dry_products', 'Admin can manage dry products', 'ALL', '{authenticated}'),
    ('dry_products', 'Authenticated can read dry products', 'SELECT', '{authenticated}'),
    ('dry_stock_report_items', 'Admin/CEO/Logistics can view all dry report items', 'SELECT', '{authenticated}'),
    ('dry_stock_report_items', 'POS leader can create dry report items', 'INSERT', '{authenticated}'),
    ('dry_stock_report_items', 'POS leader can view own dry report items', 'SELECT', '{authenticated}'),
    ('dry_stock_reports', 'Admin/CEO/Logistics can view all dry reports', 'SELECT', '{authenticated}'),
    ('dry_stock_reports', 'POS leader can create dry reports', 'INSERT', '{authenticated}'),
    ('dry_stock_reports', 'POS leader can view own dry reports', 'SELECT', '{authenticated}'),
    ('flavors', 'Admins can delete flavors', 'DELETE', '{authenticated}'),
    ('flavors', 'Admins can manage flavors', 'INSERT', '{authenticated}'),
    ('flavors', 'Admins can update flavors', 'UPDATE', '{authenticated}'),
    ('flavors', 'Authenticated can read flavors', 'SELECT', '{authenticated}'),
    ('flavors', 'Production can add flavors', 'INSERT', '{authenticated}'),
    ('ice_classics', 'Admin can manage ice_classics', 'ALL', '{authenticated}'),
    ('ice_classics', 'Authenticated can read ice_classics', 'SELECT', '{authenticated}'),
    ('inventory_moves', 'Only admins can delete moves', 'DELETE', '{public}'),
    ('inventory_moves', 'Operational roles can insert moves', 'INSERT', '{authenticated}'),
    ('inventory_moves', 'Operational roles can read moves', 'SELECT', '{authenticated}'),
    ('inventory_moves', 'Production can update own production moves', 'UPDATE', '{authenticated}'),
    ('location_stocks', 'Admins can delete stocks', 'DELETE', '{authenticated}'),
    ('location_stocks', 'Authenticated can read stocks', 'SELECT', '{authenticated}'),
    ('location_stocks', 'Warehouse/Admin can manage stocks', 'INSERT', '{authenticated}'),
    ('location_stocks', 'Warehouse/Admin can update stocks', 'UPDATE', '{authenticated}'),
    ('point_employees', 'Admins and POS leaders can read point employees', 'SELECT', '{authenticated}'),
    ('point_employees', 'Admins delete point employees', 'DELETE', '{public}'),
    ('point_employees', 'Admins manage point employees', 'INSERT', '{public}'),
    ('point_employees', 'Admins update point employees', 'UPDATE', '{public}'),
    ('pos_classic_optimal_levels', 'Admin can manage pos_classic_optimal_levels', 'ALL', '{authenticated}'),
    ('pos_classic_optimal_levels', 'Authenticated can read pos_classic_optimal_levels', 'SELECT', '{authenticated}'),
    ('pos_daily_reports', 'Admins view all reports', 'SELECT', '{public}'),
    ('pos_daily_reports', 'POS leader manages own reports', 'ALL', '{public}'),
    ('pos_dry_optimal_levels', 'Admin can manage pos_dry_optimal_levels', 'ALL', '{authenticated}'),
    ('pos_dry_optimal_levels', 'Authenticated can read pos_dry_optimal_levels', 'SELECT', '{authenticated}'),
    ('pos_ice_optimal_levels', 'Admin can manage pos_ice_optimal_levels', 'ALL', '{authenticated}'),
    ('pos_ice_optimal_levels', 'Authenticated can read pos_ice_optimal_levels', 'SELECT', '{authenticated}'),
    ('pos_inventories', 'Admin/Logistics can view all inventories', 'SELECT', '{authenticated}'),
    ('pos_inventories', 'POS leader can create inventories', 'INSERT', '{authenticated}'),
    ('pos_inventories', 'POS leader can view own inventories', 'SELECT', '{authenticated}'),
    ('pos_inventory_dry_items', 'Admin/Logistics can view all dry inventory items', 'SELECT', '{authenticated}'),
    ('pos_inventory_dry_items', 'POS leader can create dry inventory items', 'INSERT', '{authenticated}'),
    ('pos_inventory_dry_items', 'POS leader can view own dry inventory items', 'SELECT', '{authenticated}'),
    ('pos_inventory_items', 'Admin/Logistics can view all inventory items', 'SELECT', '{authenticated}'),
    ('pos_inventory_items', 'POS leader can create inventory items', 'INSERT', '{authenticated}'),
    ('pos_inventory_items', 'POS leader can view own inventory items', 'SELECT', '{authenticated}'),
    ('pos_locations', 'Admins can delete locations', 'DELETE', '{authenticated}'),
    ('pos_locations', 'Admins can manage locations', 'INSERT', '{authenticated}'),
    ('pos_locations', 'Admins can update locations', 'UPDATE', '{authenticated}'),
    ('pos_locations', 'Authenticated can read locations', 'SELECT', '{authenticated}'),
    ('pos_request_items', 'Admin/CEO/Logistics can view all request items', 'SELECT', '{authenticated}'),
    ('pos_request_items', 'Logistics can create request items', 'INSERT', '{authenticated}'),
    ('pos_request_items', 'POS leader can create request items', 'INSERT', '{authenticated}'),
    ('pos_request_items', 'POS leader can view own request items', 'SELECT', '{authenticated}'),
    ('pos_request_shortage_items', 'Admin/Logistics can view all request shortage items', 'SELECT', '{authenticated}'),
    ('pos_request_shortage_items', 'POS leader can create request shortage items', 'INSERT', '{authenticated}'),
    ('pos_request_shortage_items', 'POS leader can view own request shortage items', 'SELECT', '{authenticated}'),
    ('pos_requests', 'Admin/CEO/Logistics can update requests', 'UPDATE', '{authenticated}'),
    ('pos_requests', 'Admin/CEO/Logistics can view all requests', 'SELECT', '{authenticated}'),
    ('pos_requests', 'POS leader can create own requests', 'INSERT', '{authenticated}'),
    ('pos_requests', 'POS leader can view own location requests', 'SELECT', '{authenticated}'),
    ('pos_shortage_reports', 'Admins view all shortage reports', 'SELECT', '{public}'),
    ('pos_shortage_reports', 'POS leader manages shortage reports', 'ALL', '{public}'),
    ('pos_shortage_results', 'Admin/Logistics can view all shortage results', 'SELECT', '{authenticated}'),
    ('pos_shortage_results', 'POS leader can create shortage results', 'INSERT', '{authenticated}'),
    ('pos_shortage_results', 'POS leader can view own shortage results', 'SELECT', '{authenticated}'),
    ('production_batches', 'Admins can delete batches', 'DELETE', '{authenticated}'),
    ('production_batches', 'Authenticated can read batches', 'SELECT', '{authenticated}'),
    ('production_batches', 'Production/Admin can create batches', 'INSERT', '{authenticated}'),
    ('production_batches', 'Production/Warehouse/Admin can update batches', 'UPDATE', '{authenticated}'),
    ('profiles', 'Admins can manage all profiles', 'ALL', '{public}'),
    ('profiles', 'Admins can view all profiles', 'SELECT', '{public}'),
    ('profiles', 'Operational roles can view profiles', 'SELECT', '{authenticated}'),
    ('profiles', 'Users can update own profile', 'UPDATE', '{public}'),
    ('profiles', 'Users can view own profile', 'SELECT', '{public}'),
    ('transfer_order_items', 'Admins can delete transfer items', 'DELETE', '{authenticated}'),
    ('transfer_order_items', 'Authenticated can read transfer items', 'SELECT', '{authenticated}'),
    ('transfer_order_items', 'Warehouse/Admin can create transfer items', 'INSERT', '{authenticated}'),
    ('transfer_orders', 'Admins can delete transfers', 'DELETE', '{authenticated}'),
    ('transfer_orders', 'Authenticated can read transfers', 'SELECT', '{authenticated}'),
    ('transfer_orders', 'Warehouse/Admin can create transfers', 'INSERT', '{authenticated}'),
    ('transfer_orders', 'Warehouse/Admin can update transfers', 'UPDATE', '{authenticated}'),
    ('user_roles', 'Admins can manage all roles', 'ALL', '{public}'),
    ('user_roles', 'Users can view own role', 'SELECT', '{public}')$$,
  'pg_policies: lista polityk public (tabela, nazwa, operacja, role); N3 usuwa tylko „Clients create order items” i „Clients create reservations”'
);

-- Polityki zmienione w N2 (issue #37, ADR-007 pkt 2–4): `alter policy` z tą samą nazwą i rolą.
create temp table polityki_n2 (tablename text, policyname text);
insert into polityki_n2 values
  ('alerts', 'Staff can read alerts'),
  ('b2b_orders', 'Clients create orders'),
  ('dry_products', 'Authenticated can read dry products'),
  ('flavors', 'Authenticated can read flavors'),
  ('ice_classics', 'Authenticated can read ice_classics'),
  ('location_stocks', 'Authenticated can read stocks'),
  ('pos_classic_optimal_levels', 'Authenticated can read pos_classic_optimal_levels'),
  ('pos_dry_optimal_levels', 'Authenticated can read pos_dry_optimal_levels'),
  ('pos_ice_optimal_levels', 'Authenticated can read pos_ice_optimal_levels'),
  ('pos_locations', 'Authenticated can read locations'),
  ('production_batches', 'Authenticated can read batches'),
  ('transfer_order_items', 'Authenticated can read transfer items'),
  ('transfer_orders', 'Authenticated can read transfers');

-- Polityki N3 (issue #43, ADR-010): trzy zmienione `alter policy` (ta sama nazwa i rola) i dwie
-- usunięte (`drop policy`; ich brak sprawdza lista polityk wyżej).
create temp table polityki_n3 (tablename text, policyname text, usunieta boolean);
insert into polityki_n3 values
  ('inventory_moves', 'Operational roles can insert moves', false),
  ('pos_daily_reports', 'POS leader manages own reports', false),
  ('pos_shortage_reports', 'POS leader manages shortage reports', false),
  ('b2b_order_items', 'Clients create order items', true),
  ('b2b_reservations', 'Clients create reservations', true);

-- Treść polityk: suma md5 z USING i WITH CHECK polityk w kolejności (tabela, nazwa), bez polityk N2 i
-- N3. Wartość taka sama na origin/main (przed migracją N3) i po niej: pozostałe polityki bez zmian.
-- (Do N2 suma bez polityk N2: 5dc5b8fe1e3b08844426953e74fc5e99; N3 wyłącza też swoje 5 nazw.)
select is(
  (select md5(string_agg(format('%s|%s|%s|%s|%s|%s', tablename, policyname, cmd, roles::text,
            coalesce(qual, '-'), coalesce(with_check, '-')), E'\n' order by tablename, policyname))
   from pg_policies p where schemaname = 'public'
     and not exists (select 1 from polityki_n2 n where n.tablename = p.tablename and n.policyname = p.policyname)
     and not exists (select 1 from polityki_n3 n where n.tablename = p.tablename and n.policyname = p.policyname)),
  'd89f76d49fcfa3cbb9b0faf739242c7e',
  'pg_policies: treść USING i WITH CHECK polityk public spoza N2 i N3 bez zmian (md5)'
);

-- N3, ADR-010/ADR-011: nowa treść 3 polityk zmienionych w N3 (md5 z operacji, ról, USING i WITH CHECK).
select set_eq(
  $$select p.tablename::text, p.policyname::text, md5(format('%s|%s|%s|%s', cmd, roles::text,
        coalesce(qual, '-'), coalesce(with_check, '-')))
    from pg_policies p join polityki_n3 n on n.tablename = p.tablename and n.policyname = p.policyname
    where p.schemaname = 'public'$$,
  $$values
    -- N3, ADR-010/ADR-011 pkt 1: INSERT ruchów bez b2b_client.
    ('inventory_moves', 'Operational roles can insert moves', '1f8c6415b08076ec12aa2043642b6bf6'),
    -- N3, ADR-010/ADR-011 pkt 5: zapis raportów punktu tylko kierownik punktu z rolą albo zarząd.
    ('pos_daily_reports', 'POS leader manages own reports', '7d79256056d52ecec66b9e5e237aa109'),
    ('pos_shortage_reports', 'POS leader manages shortage reports', '7d79256056d52ecec66b9e5e237aa109')$$,
  'pg_policies: treść 3 polityk zmienionych w N3 (ADR-010/ADR-011, md5)'
);

-- N2, ADR-007: nowa treść 13 polityk (md5 z operacji, ról, USING i WITH CHECK każdej polityki).
select set_eq(
  $$select p.tablename::text, p.policyname::text, md5(format('%s|%s|%s|%s', cmd, roles::text,
        coalesce(qual, '-'), coalesce(with_check, '-')))
    from pg_policies p join polityki_n2 n on n.tablename = p.tablename and n.policyname = p.policyname
    where p.schemaname = 'public'$$,
  $$values
    -- N2, ADR-007 pkt 3: odczyt alertów tylko admin i ceo.
    ('alerts', 'Staff can read alerts', '4c99f70bd3ce889056beaba557542e6d'),
    -- N2, ADR-007 pkt 4: INSERT zamówienia tylko b2b_client, admin i ceo.
    ('b2b_orders', 'Clients create orders', '098e8cbb63c9374e4da6e1136fef1ef6'),
    -- N2, ADR-007 pkt 2: odczyt 11 tabel z W-04 tylko konto z rolą ((select private.has_any_role())).
    ('dry_products', 'Authenticated can read dry products', '9b6ccd9698389090314fdfeef1e00161'),
    ('flavors', 'Authenticated can read flavors', '9b6ccd9698389090314fdfeef1e00161'),
    ('ice_classics', 'Authenticated can read ice_classics', '9b6ccd9698389090314fdfeef1e00161'),
    ('location_stocks', 'Authenticated can read stocks', '9b6ccd9698389090314fdfeef1e00161'),
    ('pos_classic_optimal_levels', 'Authenticated can read pos_classic_optimal_levels', '9b6ccd9698389090314fdfeef1e00161'),
    ('pos_dry_optimal_levels', 'Authenticated can read pos_dry_optimal_levels', '9b6ccd9698389090314fdfeef1e00161'),
    ('pos_ice_optimal_levels', 'Authenticated can read pos_ice_optimal_levels', '9b6ccd9698389090314fdfeef1e00161'),
    ('pos_locations', 'Authenticated can read locations', '9b6ccd9698389090314fdfeef1e00161'),
    ('production_batches', 'Authenticated can read batches', '9b6ccd9698389090314fdfeef1e00161'),
    ('transfer_order_items', 'Authenticated can read transfer items', '9b6ccd9698389090314fdfeef1e00161'),
    ('transfer_orders', 'Authenticated can read transfers', '9b6ccd9698389090314fdfeef1e00161')$$,
  'pg_policies: treść 13 polityk zmienionych w N2 (ADR-007, md5)'
);

-- Funkcje public: SECURITY DEFINER (prosecdef) i proconfig (search_path).
select set_eq(
  $$select p.proname::text, pg_get_function_identity_arguments(p.oid), p.prosecdef, coalesce(p.proconfig::text, '-')
    from pg_proc p where p.pronamespace = 'public'::regnamespace$$,
  $$values
    ('adjust_freezer_inventory_bulk', '_items jsonb, _reason text, _force boolean', true, '{search_path=public}'),
    ('adjust_freezer_stock', '_flavor_id uuid, _batch_type text, _mode text, _value integer, _reason text, _force boolean', true, '{search_path=public}'),
    -- N3, ADR-011 pkt 1: SECURITY DEFINER z pustym search_path (B-119).
    ('check_negative_stock', '', true, '{"search_path=\"\""}'),
    ('deactivate_reservations_on_order_status', '', true, '{search_path=public}'),
    ('get_b2b_availability', '', true, '{search_path=public}'),
    ('get_pos_live_shortages', '_location_id uuid', true, '{search_path=public}'),
    ('guard_archive_columns', '', true, '{search_path=public}'),
    ('handle_new_user', '', true, '{search_path=public}'),
    ('has_role', '_user_id uuid, _role app_role', true, '{search_path=public}'),
    ('is_admin_or_ceo', '_user_id uuid', true, '{search_path=public}'),
    ('is_b2b_client_for_location', '_user_id uuid, _location_id uuid', true, '{search_path=public}'),
    ('is_pos_leader_for_location', '_user_id uuid, _location_id uuid', true, '{search_path=public}'),
    ('safe_dispatch_move', '_batch_id uuid, _from_location uuid, _to_location uuid, _quantity integer, _type text, _batch_type text, _notes text, _created_by uuid', true, '{search_path=public}'),
    ('submit_b2b_order', '_items jsonb, _notes text, _delivery_date date, _client_request_id uuid', true, '{search_path=public}'),
    ('submit_pos_inventory', '_location_id uuid, _ice_items jsonb, _dry_items jsonb, _shortages jsonb, _client_request_id uuid', true, '{search_path=public}'),
    ('submit_pos_inventory_v2', '_location_id uuid, _items jsonb, _dry_items jsonb, _shortages jsonb, _client_request_id uuid', true, '{search_path=public}'),
    ('submit_pos_inventory_v2', '_location_id uuid, _items jsonb, _dry_items jsonb, _shortages jsonb, _client_request_id uuid, _empty_containers integer', true, '{search_path=public}'),
    ('to_date_immutable', 'ts timestamp with time zone', false, '{search_path=public}'),
    ('update_updated_at_column', '', false, '{search_path=public}'),
    ('validate_production_move_to_warehouse', '', true, '{search_path=public}'),
    ('verify_employee_pin', '_location_id uuid, _pin text', true, '{search_path=public}')$$,
  'pg_proc: funkcje public, SECURITY DEFINER i search_path (N3: tylko check_negative_stock)'
);

-- Treść funkcji: suma md5 z pg_get_functiondef w kolejności (nazwa, argumenty), bez dwóch funkcji
-- zmienionych w N2 i check_negative_stock (N3). Wartość taka sama na origin/main (przed migracją N3)
-- i po niej. (Do N2 suma bez funkcji N2: 9b4d51d8e2f9931d2a161994b74b0618.)
select is(
  (select md5(string_agg(pg_get_functiondef(p.oid), E'\n' order by p.proname, pg_get_function_identity_arguments(p.oid)))
   from pg_proc p where p.pronamespace = 'public'::regnamespace
     and p.proname not in ('submit_b2b_order', 'get_b2b_availability', 'check_negative_stock')),
  'ac73f772b7267ebfd5f77cccf5de1309',
  'pg_proc: definicje funkcji public spoza N2 i N3 bez zmian (md5)'
);

-- N3, ADR-011: nowa treść check_negative_stock (md5 pg_get_functiondef).
select is(
  (select md5(pg_get_functiondef('public.check_negative_stock()'::regprocedure))),
  '947905d2af0e29000da471ba4390b386',
  'pg_proc: definicja check_negative_stock po N3 (ADR-011, md5)'
);

-- N2, ADR-007 pkt 5 i 6: nowa treść submit_b2b_order i get_b2b_availability (md5 pg_get_functiondef).
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('submit_b2b_order', 'get_b2b_availability')$$,
  $$values
    -- N2, ADR-007 pkt 5: kontrola roli zaraz po „Not authenticated”.
    ('submit_b2b_order', '895da2e9b5844ebe81a2cc244355fa06'),
    -- N2, ADR-007 pkt 6: pusty wynik dla zalogowanego bez roli.
    ('get_b2b_availability', 'bc5502a91bbd6be76abe30e094249955')$$,
  'pg_proc: definicje submit_b2b_order i get_b2b_availability po N2 (ADR-007, md5)'
);

-- N2, ADR-007 pkt 1: private.has_any_role() poza API, SECURITY DEFINER z pustym search_path,
-- wykonywalna tylko przez authenticated (bez PUBLIC i anon).
-- N3, ADR-010 pkt 3–4: dwie funkcje strażników (SECURITY INVOKER, search_path pusty).
select set_eq(
  $$select p.proname::text, pg_get_function_identity_arguments(p.oid), p.prosecdef, coalesce(p.proconfig::text, '-')
    from pg_proc p where p.pronamespace = 'private'::regnamespace$$,
  $$values ('has_any_role', '', true, '{"search_path=\"\""}'),
           ('straz_odbiorcy_dostawy', '', false, '{"search_path=\"\""}'),
           ('straz_rezerwacji_klienta', '', false, '{"search_path=\"\""}')$$,
  'pg_proc: schemat private ma has_any_role() (N2) i dwie funkcje strażników N3 (search_path pusty)'
);
select is(
  (select array[
     has_function_privilege('anon', 'private.straz_rezerwacji_klienta()', 'EXECUTE'),
     has_function_privilege('anon', 'private.straz_odbiorcy_dostawy()', 'EXECUTE'),
     exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
             where p.pronamespace = 'private'::regnamespace and p.proname like 'straz_%'
               and a.grantee = 0 and a.privilege_type = 'EXECUTE'),
     has_function_privilege('authenticated', 'private.straz_rezerwacji_klienta()', 'EXECUTE'),
     has_function_privilege('authenticated', 'private.straz_odbiorcy_dostawy()', 'EXECUTE')]),
  array[false, false, false, true, true],
  'N3, ADR-010: funkcje strażników wykonywalne tylko przez authenticated (bez PUBLIC i anon)'
);

-- N3, ADR-010/ADR-011: treść funkcji strażników (md5 pg_get_functiondef) i definicje dwóch nowych
-- triggerów BEFORE UPDATE (md5 pg_get_triggerdef).
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'private'::regnamespace and p.proname like 'straz_%'$$,
  $$values
    ('straz_odbiorcy_dostawy', '89e3b4a700b0b7ac31ff7b17acb8cfc6'),
    ('straz_rezerwacji_klienta', '027a74be83e6e3c97d912db7afbe97ec')$$,
  'pg_proc: definicje funkcji strażników N3 (ADR-010, md5)'
);
select set_eq(
  $$select c.relname::text, t.tgname::text, md5(pg_get_triggerdef(t.oid))
    from pg_trigger t join pg_class c on c.oid = t.tgrelid
    where c.relnamespace = 'public'::regnamespace and not t.tgisinternal and t.tgname like 'straz_%'$$,
  $$values
    ('b2b_reservations', 'straz_rezerwacji_klienta', '47dc73352853f2513d8ac9e4d4475033'),
    ('delivery_points', 'straz_odbiorcy_dostawy', '44f58c85b7f4f748323f7c92a2303265')$$,
  'pg_trigger: dwa nowe triggery strażników N3 na tabelach public (ADR-010, md5)'
);
select is(
  (select array[
     has_function_privilege('anon', 'private.has_any_role()', 'EXECUTE'),
     exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
             where p.oid = 'private.has_any_role()'::regprocedure and a.grantee = 0 and a.privilege_type = 'EXECUTE'),
     has_function_privilege('authenticated', 'private.has_any_role()', 'EXECUTE'),
     has_schema_privilege('anon', 'private', 'USAGE'),
     has_schema_privilege('authenticated', 'private', 'USAGE')]),
  array[false, false, true, false, true],
  'private.has_any_role(): EXECUTE i USAGE schematu tylko authenticated (bez PUBLIC i anon)'
);

-- Granty EXECUTE: dziś każda funkcja public jest wykonywalna przez PUBLIC i anon (bez REVOKE).
select set_eq(
  $$select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
    from pg_proc p where p.pronamespace = 'public'::regnamespace
      and exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                  where a.grantee = 0 and a.privilege_type = 'EXECUTE')$$,
  $$select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
    from pg_proc p where p.pronamespace = 'public'::regnamespace$$,
  'EXECUTE dla PUBLIC: wszystkie 21 funkcji public (stan obecny, luki B-111, B-115..B-118)'
);
select set_eq(
  $$select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
    from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'EXECUTE')$$,
  $$values
    ('adjust_freezer_inventory_bulk(_items jsonb, _reason text, _force boolean)'),
    ('adjust_freezer_stock(_flavor_id uuid, _batch_type text, _mode text, _value integer, _reason text, _force boolean)'),
    ('check_negative_stock()'),
    ('deactivate_reservations_on_order_status()'),
    ('get_b2b_availability()'),
    ('get_pos_live_shortages(_location_id uuid)'),
    ('guard_archive_columns()'),
    ('handle_new_user()'),
    ('has_role(_user_id uuid, _role app_role)'),
    ('is_admin_or_ceo(_user_id uuid)'),
    ('is_b2b_client_for_location(_user_id uuid, _location_id uuid)'),
    ('is_pos_leader_for_location(_user_id uuid, _location_id uuid)'),
    ('safe_dispatch_move(_batch_id uuid, _from_location uuid, _to_location uuid, _quantity integer, _type text, _batch_type text, _notes text, _created_by uuid)'),
    ('submit_b2b_order(_items jsonb, _notes text, _delivery_date date, _client_request_id uuid)'),
    ('submit_pos_inventory(_location_id uuid, _ice_items jsonb, _dry_items jsonb, _shortages jsonb, _client_request_id uuid)'),
    ('submit_pos_inventory_v2(_location_id uuid, _items jsonb, _dry_items jsonb, _shortages jsonb, _client_request_id uuid)'),
    ('submit_pos_inventory_v2(_location_id uuid, _items jsonb, _dry_items jsonb, _shortages jsonb, _client_request_id uuid, _empty_containers integer)'),
    ('to_date_immutable(ts timestamp with time zone)'),
    ('update_updated_at_column()'),
    ('validate_production_move_to_warehouse()'),
    ('verify_employee_pin(_location_id uuid, _pin text)')$$,
  'EXECUTE dla anon: lista funkcji public bez zmian'
);

select * from finish();
rollback;
