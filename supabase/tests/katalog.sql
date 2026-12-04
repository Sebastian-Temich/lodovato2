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
begin;
select plan(9);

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
    ('b2b_order_items', 'Clients create order items', 'INSERT', '{authenticated}'),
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
    ('b2b_reservations', 'Clients create reservations', 'INSERT', '{authenticated}'),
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
  'pg_policies: lista polityk public (tabela, nazwa, operacja, role) bez zmian'
);

-- Treść polityk: suma md5 z USING i WITH CHECK wszystkich polityk w kolejności (tabela, nazwa).
select is(
  (select md5(string_agg(format('%s|%s|%s|%s|%s|%s', tablename, policyname, cmd, roles::text,
            coalesce(qual, '-'), coalesce(with_check, '-')), E'\n' order by tablename, policyname))
   from pg_policies where schemaname = 'public'),
  'eae87f9b8c9e588e7bd0853df528aff4',
  'pg_policies: treść USING i WITH CHECK polityk public bez zmian (md5)'
);

-- Funkcje public: SECURITY DEFINER (prosecdef) i proconfig (search_path).
select set_eq(
  $$select p.proname::text, pg_get_function_identity_arguments(p.oid), p.prosecdef, coalesce(p.proconfig::text, '-')
    from pg_proc p where p.pronamespace = 'public'::regnamespace$$,
  $$values
    ('adjust_freezer_inventory_bulk', '_items jsonb, _reason text, _force boolean', true, '{search_path=public}'),
    ('adjust_freezer_stock', '_flavor_id uuid, _batch_type text, _mode text, _value integer, _reason text, _force boolean', true, '{search_path=public}'),
    ('check_negative_stock', '', false, '-'),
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
  'pg_proc: funkcje public, SECURITY DEFINER i search_path bez zmian'
);

-- Treść funkcji: suma md5 z pg_get_functiondef w kolejności (nazwa, argumenty).
select is(
  (select md5(string_agg(pg_get_functiondef(p.oid), E'\n' order by p.proname, pg_get_function_identity_arguments(p.oid)))
   from pg_proc p where p.pronamespace = 'public'::regnamespace),
  'c7f03b611227c4c1f2fd7ade9d5dbf3e',
  'pg_proc: definicje funkcji public bez zmian (md5)'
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
