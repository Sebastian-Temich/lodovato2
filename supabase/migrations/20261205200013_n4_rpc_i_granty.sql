-- N4 (issue #49): RPC SECURITY DEFINER z kontrolą wywołującego i granty bez anon.
-- ADR-013 (granty i polityki to authenticated), ADR-014 (kontrola w treści trzech RPC),
-- ADR-015 (jedna migracja zgodna wstecz, kolejność a-b-c, niestosowana w chmurze).
--
-- Zgodność wstecz: bez nowych tabel, kolumn i funkcji; nazwy, operacje i wyrażenia USING/WITH CHECK
-- polityk oraz sygnatury i typy wyników funkcji bez zmian. Zawężenie dotyczy tylko anon (żaden ekran
-- nie czyta jako anon) i wywołań RPC przez role, których ekrany ich nie wołają. Idempotentna.

-- ---------------------------------------------------------------------------------------------
-- (a) ADR-013 pkt 3: 29 polityk {public} → to authenticated, bez USING i WITH CHECK (wyrażenia bez
-- zmian). Najpierw polityki, żeby po (c) żadna polityka dostępna dla anon nie wołała funkcji ról.
-- ---------------------------------------------------------------------------------------------
alter policy "Admins delete allocations" on public.b2b_allocations to authenticated;
alter policy "Admins manage allocations" on public.b2b_allocations to authenticated;
alter policy "Admins update allocations" on public.b2b_allocations to authenticated;
alter policy "Clients read own allocations" on public.b2b_allocations to authenticated;

alter policy "Admins manage order items" on public.b2b_order_items to authenticated;
alter policy "Warehouse can view order items" on public.b2b_order_items to authenticated;

alter policy "Admins delete orders" on public.b2b_orders to authenticated;
alter policy "Admins manage all orders" on public.b2b_orders to authenticated;
alter policy "Admins view all orders" on public.b2b_orders to authenticated;
alter policy "Clients create orders" on public.b2b_orders to authenticated;
alter policy "Clients view own orders" on public.b2b_orders to authenticated;
alter policy "Warehouse can view orders" on public.b2b_orders to authenticated;

alter policy "Admins can view all deliveries" on public.delivery_points to authenticated;
alter policy "Drivers can update own deliveries" on public.delivery_points to authenticated;
alter policy "Drivers can view own deliveries" on public.delivery_points to authenticated;

alter policy "Only admins can delete moves" on public.inventory_moves to authenticated;

alter policy "Admins delete point employees" on public.point_employees to authenticated;
alter policy "Admins manage point employees" on public.point_employees to authenticated;
alter policy "Admins update point employees" on public.point_employees to authenticated;

alter policy "Admins view all reports" on public.pos_daily_reports to authenticated;
alter policy "POS leader manages own reports" on public.pos_daily_reports to authenticated;

alter policy "Admins view all shortage reports" on public.pos_shortage_reports to authenticated;
alter policy "POS leader manages shortage reports" on public.pos_shortage_reports to authenticated;

alter policy "Admins can manage all profiles" on public.profiles to authenticated;
alter policy "Admins can view all profiles" on public.profiles to authenticated;
alter policy "Users can update own profile" on public.profiles to authenticated;
alter policy "Users can view own profile" on public.profiles to authenticated;

alter policy "Admins can manage all roles" on public.user_roles to authenticated;
alter policy "Users can view own role" on public.user_roles to authenticated;

-- ---------------------------------------------------------------------------------------------
-- (b) ADR-014: trzy RPC z kontrolą wywołującego i aktualnej roli na początku treści, pusty
-- search_path i pełne nazwy. Sygnatury, wartości domyślne, typy wyników i zmienność bez zmian.
-- Odmowa: P0001 'Not authenticated' (pusty auth.uid(), także service_role) albo
-- 'NOT_AUTHORIZED:Brak uprawnień' (bez parametrów wywołania w komunikacie).
-- ---------------------------------------------------------------------------------------------

-- W-16: załadunek tylko logistics, driver, admin, ceo; created_by = wywołujący (_created_by pomijany).
create or replace function public.safe_dispatch_move(
  _batch_id uuid,
  _from_location uuid,
  _to_location uuid,
  _quantity integer,
  _type text,
  _batch_type text default 'full'::text,
  _notes text default null::text,
  _created_by uuid default null::uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  _uid uuid := (select auth.uid());
  _available integer;
  _move_id uuid;
begin
  if _uid is null then
    raise exception 'Not authenticated';
  end if;
  if not (public.has_role(_uid, 'logistics'::public.app_role)
          or public.has_role(_uid, 'driver'::public.app_role)
          or public.is_admin_or_ceo(_uid)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień';
  end if;

  -- Serialize concurrent dispatches of the same batch
  perform 1 from public.production_batches where id = _batch_id for update;

  -- Step 1: lock relevant ledger rows (no aggregate allowed with FOR UPDATE)
  -- Step 2: aggregate available qty separately
  with locked as (
    select id, quantity, from_location, to_location
    from public.inventory_moves
    where batch_id = _batch_id
      and (to_location = _from_location or from_location = _from_location)
    for update
  )
  select coalesce(sum(
    case
      when to_location = _from_location then quantity
      when from_location = _from_location then -quantity
      else 0
    end
  ), 0)
  into _available
  from locked;

  if _available < _quantity then
    raise exception 'Insufficient stock: available=%, requested=%', _available, _quantity;
  end if;

  insert into public.inventory_moves (
    batch_id, from_location, to_location, quantity, type, batch_type, notes, created_by
  ) values (
    _batch_id, _from_location, _to_location, _quantity, _type::public.inventory_move_type, _batch_type, _notes, _uid
  )
  returning id into _move_id;

  return _move_id;
end;
$function$;

-- W-17: PIN pracownika tylko kierownik tego punktu z aktualną rolą pos_leader albo zarząd; crypt
-- z extensions (B-120). Wynik jak dotąd: employee_id i employee_name albo NULL.
create or replace function public.verify_employee_pin(_location_id uuid, _pin text)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  _uid uuid := (select auth.uid());
  _employee record;
begin
  if _uid is null then
    raise exception 'Not authenticated';
  end if;
  if not ((public.has_role(_uid, 'pos_leader'::public.app_role)
           and public.is_pos_leader_for_location(_uid, _location_id))
          or public.is_admin_or_ceo(_uid)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień';
  end if;

  select id, name into _employee
  from public.point_employees
  where location_id = _location_id
    and is_active = true
    and pin_hash = extensions.crypt(_pin, pin_hash);

  if _employee is null then
    return null;
  end if;

  return json_build_object('employee_id', _employee.id, 'employee_name', _employee.name);
end;
$function$;

-- W-18: braki punktu tylko kierownik tego punktu z aktualną rolą pos_leader albo zarząd. plpgsql,
-- żeby odmowa poprzedzała zapytanie; zapytanie bez zmian (return query), #variable_conflict
-- use_column rozstrzyga nazwy jak kolumny zapytania (jak w wersji language sql).
create or replace function public.get_pos_live_shortages(_location_id uuid)
returns table (
  shortage_type text,
  reference_key text,
  optimal_qty integer,
  current_qty integer,
  shortage_qty integer,
  inventory_date timestamptz,
  basis text
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
#variable_conflict use_column
declare
  _uid uuid := (select auth.uid());
begin
  if _uid is null then
    raise exception 'Not authenticated';
  end if;
  if not ((public.has_role(_uid, 'pos_leader'::public.app_role)
           and public.is_pos_leader_for_location(_uid, _location_id))
          or public.is_admin_or_ceo(_uid)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień';
  end if;

  return query
WITH latest_inv AS (
  SELECT pi.id, pi.created_at
  FROM public.pos_inventories pi
  WHERE pi.location_id = _location_id
  ORDER BY pi.created_at DESC
  LIMIT 1
),
live_stock AS (
  SELECT
    cs.flavor_id,
    COALESCE(SUM(cs.current_qty), 0)::integer AS freezer_units
  FROM public.current_stock cs
  WHERE cs.location_id = _location_id
    AND COALESCE(cs.current_qty, 0) > 0
  GROUP BY cs.flavor_id
),
display_stock AS (
  SELECT
    pii.flavor_id,
    CASE
      WHEN (COALESCE(pii.display_top_grams, 0) + COALESCE(pii.display_bottom_grams, 0)) > 0 THEN 1
      ELSE 0
    END AS has_display
  FROM public.pos_inventory_items pii
  JOIN latest_inv li ON li.id = pii.inventory_id
),
classics_current AS (
  SELECT
    ic.classic_type::text AS reference_key,
    COALESCE(SUM(ls.freezer_units), 0)::integer AS current_qty
  FROM public.ice_classics ic
  LEFT JOIN live_stock ls ON ls.flavor_id = ic.flavor_id
  GROUP BY ic.classic_type
),
classics_shortages AS (
  SELECT
    'classic'::text AS shortage_type,
    pol.classic_type::text AS reference_key,
    pol.optimal_qty::integer AS optimal_qty,
    COALESCE(cc.current_qty, 0)::integer AS current_qty,
    GREATEST(pol.optimal_qty - COALESCE(cc.current_qty, 0), 0)::integer AS shortage_qty
  FROM public.pos_classic_optimal_levels pol
  LEFT JOIN classics_current cc ON cc.reference_key = pol.classic_type::text
  WHERE pol.pos_id = _location_id
),
category_current AS (
  SELECT
    f.category AS reference_key,
    COALESCE(SUM(ls.freezer_units), 0)::integer
    + COALESCE(SUM(COALESCE(ds.has_display, 0)), 0)::integer AS current_qty
  FROM public.flavors f
  LEFT JOIN live_stock ls ON ls.flavor_id = f.id
  LEFT JOIN display_stock ds ON ds.flavor_id = f.id
  GROUP BY f.category
),
category_shortages AS (
  SELECT
    'category'::text AS shortage_type,
    poi.category::text AS reference_key,
    poi.optimal_qty::integer AS optimal_qty,
    COALESCE(cc.current_qty, 0)::integer AS current_qty,
    GREATEST(poi.optimal_qty - COALESCE(cc.current_qty, 0), 0)::integer AS shortage_qty
  FROM public.pos_ice_optimal_levels poi
  LEFT JOIN category_current cc ON cc.reference_key = poi.category
  WHERE poi.pos_id = _location_id
),
latest_dry_report AS (
  SELECT dsr.id
  FROM public.dry_stock_reports dsr
  WHERE dsr.location_id = _location_id
  ORDER BY dsr.created_at DESC
  LIMIT 1
),
dry_current AS (
  SELECT
    pdi.dry_product_id::text AS reference_key,
    COALESCE(pdi.quantity, 0)::integer AS current_qty
  FROM public.pos_inventory_dry_items pdi
  JOIN latest_inv li ON li.id = pdi.inventory_id
),
dry_report_current AS (
  SELECT
    dsri.product_id::text AS reference_key,
    COALESCE(dsri.current_qty, 0)::integer AS current_qty
  FROM public.dry_stock_report_items dsri
  JOIN latest_dry_report ldr ON ldr.id = dsri.report_id
),
dry_shortages AS (
  SELECT
    'dry'::text AS shortage_type,
    pdol.dry_product_id::text AS reference_key,
    pdol.optimal_qty::integer AS optimal_qty,
    COALESCE(dc.current_qty, drc.current_qty, 0)::integer AS current_qty,
    GREATEST(pdol.optimal_qty - COALESCE(dc.current_qty, drc.current_qty, 0), 0)::integer AS shortage_qty
  FROM public.pos_dry_optimal_levels pdol
  LEFT JOIN dry_current dc ON dc.reference_key = pdol.dry_product_id::text
  LEFT JOIN dry_report_current drc ON drc.reference_key = pdol.dry_product_id::text
  WHERE pdol.pos_id = _location_id
),
all_shortages AS (
  SELECT * FROM classics_shortages
  UNION ALL
  SELECT * FROM category_shortages
  UNION ALL
  SELECT * FROM dry_shortages
)
SELECT
  s.shortage_type,
  s.reference_key,
  s.optimal_qty,
  s.current_qty,
  s.shortage_qty,
  li.created_at AS inventory_date,
  CASE
    WHEN s.shortage_type = 'dry' THEN 'current_operational_stock_with_dry_report_fallback'
    ELSE 'current_operational_stock'
  END AS basis
FROM all_shortages s
LEFT JOIN latest_inv li ON true
WHERE s.shortage_qty > 0
ORDER BY s.shortage_type, s.reference_key;
end;
$function$;

-- ---------------------------------------------------------------------------------------------
-- (c) ADR-013 pkt 1: EXECUTE 19 funkcji SECURITY DEFINER w public bez PUBLIC i anon, jawnie dla
-- authenticated i service_role (pełne sygnatury; dwie wersje submit_pos_inventory_v2 osobno).
-- get_b2b_availability: tylko granty, treść bez zmian. Funkcje SECURITY INVOKER bez zmian.
-- ---------------------------------------------------------------------------------------------
revoke execute on function public.adjust_freezer_inventory_bulk(jsonb, text, boolean) from public, anon;
revoke execute on function public.adjust_freezer_stock(uuid, text, text, integer, text, boolean) from public, anon;
revoke execute on function public.check_negative_stock() from public, anon;
revoke execute on function public.deactivate_reservations_on_order_status() from public, anon;
revoke execute on function public.get_b2b_availability() from public, anon;
revoke execute on function public.get_pos_live_shortages(uuid) from public, anon;
revoke execute on function public.guard_archive_columns() from public, anon;
revoke execute on function public.handle_new_user() from public, anon;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.is_admin_or_ceo(uuid) from public, anon;
revoke execute on function public.is_b2b_client_for_location(uuid, uuid) from public, anon;
revoke execute on function public.is_pos_leader_for_location(uuid, uuid) from public, anon;
revoke execute on function public.safe_dispatch_move(uuid, uuid, uuid, integer, text, text, text, uuid) from public, anon;
revoke execute on function public.submit_b2b_order(jsonb, text, date, uuid) from public, anon;
revoke execute on function public.submit_pos_inventory(uuid, jsonb, jsonb, jsonb, uuid) from public, anon;
revoke execute on function public.submit_pos_inventory_v2(uuid, jsonb, jsonb, jsonb, uuid) from public, anon;
revoke execute on function public.submit_pos_inventory_v2(uuid, jsonb, jsonb, jsonb, uuid, integer) from public, anon;
revoke execute on function public.validate_production_move_to_warehouse() from public, anon;
revoke execute on function public.verify_employee_pin(uuid, text) from public, anon;

grant execute on function public.adjust_freezer_inventory_bulk(jsonb, text, boolean) to authenticated, service_role;
grant execute on function public.adjust_freezer_stock(uuid, text, text, integer, text, boolean) to authenticated, service_role;
grant execute on function public.check_negative_stock() to authenticated, service_role;
grant execute on function public.deactivate_reservations_on_order_status() to authenticated, service_role;
grant execute on function public.get_b2b_availability() to authenticated, service_role;
grant execute on function public.get_pos_live_shortages(uuid) to authenticated, service_role;
grant execute on function public.guard_archive_columns() to authenticated, service_role;
grant execute on function public.handle_new_user() to authenticated, service_role;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_admin_or_ceo(uuid) to authenticated, service_role;
grant execute on function public.is_b2b_client_for_location(uuid, uuid) to authenticated, service_role;
grant execute on function public.is_pos_leader_for_location(uuid, uuid) to authenticated, service_role;
grant execute on function public.safe_dispatch_move(uuid, uuid, uuid, integer, text, text, text, uuid) to authenticated, service_role;
grant execute on function public.submit_b2b_order(jsonb, text, date, uuid) to authenticated, service_role;
grant execute on function public.submit_pos_inventory(uuid, jsonb, jsonb, jsonb, uuid) to authenticated, service_role;
grant execute on function public.submit_pos_inventory_v2(uuid, jsonb, jsonb, jsonb, uuid) to authenticated, service_role;
grant execute on function public.submit_pos_inventory_v2(uuid, jsonb, jsonb, jsonb, uuid, integer) to authenticated, service_role;
grant execute on function public.validate_production_move_to_warehouse() to authenticated, service_role;
grant execute on function public.verify_employee_pin(uuid, text) to authenticated, service_role;
