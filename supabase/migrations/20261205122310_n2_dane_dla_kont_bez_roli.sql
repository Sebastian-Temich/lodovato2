-- N2 (issue #37): dane firmy, alerty i zamówienia hurtowe tylko dla kont z rolą, e-mail profilu tylko
-- od systemu. ADR-007 (funkcja „ma rolę”, polityki SELECT, alerty, INSERT b2b_orders, RPC B2B),
-- ADR-008 (grant kolumnowy profiles), ADR-009 (jedna migracja zgodna wstecz).
--
-- Zgodność wstecz: migracja tylko zawęża dostęp kont bez roli i ról bez potrzeby. Nie zmienia kolumn,
-- tabel, sygnatur funkcji ani nazw polityk; frontend wszystkich ról działa bez zmian. Ponowne
-- `supabase db reset` przechodzi (`if not exists`, `create or replace`, `alter policy`).
--
-- Cofnięcie: nowa migracja przywracająca poprzednie wyrażenia polityk (`using (true)`,
-- `with check (client_id = auth.uid())`), treść submit_b2b_order z 20260430113738 i
-- get_b2b_availability z 20260421205957 oraz `grant update on public.profiles to authenticated`.
-- Tej migracji nie edytuje się po scaleniu.

-- ---------------------------------------------------------------------------------------------
-- 1. Schemat private i private.has_any_role() (ADR-007 pkt 1)
-- ---------------------------------------------------------------------------------------------
-- Schemat private nie jest wystawiony przez Data API (config.toml bez [api] schemas: domyślnie
-- public i graphql_public),
-- więc funkcja nie trafia do /rest/v1/rpc ani do typów `gen types --schema public`.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Czy wołający ma jakąkolwiek rolę aplikacji. Bez argumentu: odpowiada tylko o sobie, nie zdradza ról
-- innych kont. SECURITY DEFINER czyta user_roles bez jej polityk (bez rekursji RLS).
create or replace function private.has_any_role()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid()));
$$;

revoke all on function private.has_any_role() from public, anon;
grant execute on function private.has_any_role() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2. Polityki SELECT 11 tabel z W-04 (ADR-007 pkt 2): zamiast `using (true)` tylko konto z rolą.
-- Nazwy i role polityk bez zmian; `(select …)` liczy funkcję raz na zapytanie (auth_rls_initplan).
-- ---------------------------------------------------------------------------------------------
alter policy "Authenticated can read dry products" on public.dry_products
  using ((select private.has_any_role()));
alter policy "Authenticated can read flavors" on public.flavors
  using ((select private.has_any_role()));
alter policy "Authenticated can read ice_classics" on public.ice_classics
  using ((select private.has_any_role()));
alter policy "Authenticated can read stocks" on public.location_stocks
  using ((select private.has_any_role()));
alter policy "Authenticated can read pos_classic_optimal_levels" on public.pos_classic_optimal_levels
  using ((select private.has_any_role()));
alter policy "Authenticated can read pos_dry_optimal_levels" on public.pos_dry_optimal_levels
  using ((select private.has_any_role()));
alter policy "Authenticated can read pos_ice_optimal_levels" on public.pos_ice_optimal_levels
  using ((select private.has_any_role()));
alter policy "Authenticated can read batches" on public.production_batches
  using ((select private.has_any_role()));
alter policy "Authenticated can read transfer items" on public.transfer_order_items
  using ((select private.has_any_role()));
alter policy "Authenticated can read transfers" on public.transfer_orders
  using ((select private.has_any_role()));
alter policy "Authenticated can read locations" on public.pos_locations
  using ((select private.has_any_role()));

-- ---------------------------------------------------------------------------------------------
-- 3. Alerty (ADR-007 pkt 3): odczyt tylko admin i ceo. Nazwa „Staff can read alerts” zostaje
-- (lista polityk bez zmian); „Staff” to dziś zarząd.
-- ---------------------------------------------------------------------------------------------
alter policy "Staff can read alerts" on public.alerts
  using ((select public.is_admin_or_ceo((select auth.uid()))));

-- ---------------------------------------------------------------------------------------------
-- 4. INSERT b2b_orders (ADR-007 pkt 4): tylko b2b_client, admin i ceo, nadal jako client_id = uid.
-- Funkcje z public, bo polityka jest `to public` (anon nie ma usage na private).
-- ---------------------------------------------------------------------------------------------
alter policy "Clients create orders" on public.b2b_orders
  with check (
    client_id = (select auth.uid())
    and (
      (select public.has_role((select auth.uid()), 'b2b_client'))
      or (select public.is_admin_or_ceo((select auth.uid())))
    )
  );

-- ---------------------------------------------------------------------------------------------
-- 5. submit_b2b_order (ADR-007 pkt 5): treść z 20260430113738 bez zmian poza kontrolą roli zaraz po
-- „Not authenticated”, przed idempotencją i każdym odczytem lub zapisem. Sygnatura, SECURITY
-- DEFINER, search_path i granty bez zmian (create or replace zachowuje granty).
-- ---------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_b2b_order(_items jsonb, _notes text DEFAULT NULL::text, _delivery_date date DEFAULT NULL::date, _client_request_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _user_id uuid := auth.uid();
  _existing_id uuid;
  _order_id uuid;
  _item record;
  _flavor record;
  _reserved integer;
  _available integer;
  _full_qty integer;
  _items_count integer := 0;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- N2, ADR-007 pkt 5: zamówienie hurtowe tylko klient hurtowy albo zarząd.
  IF NOT (public.has_role(_user_id, 'b2b_client') OR public.is_admin_or_ceo(_user_id)) THEN
    RAISE EXCEPTION 'NOT_AUTHORIZED:Brak uprawnień do składania zamówień hurtowych';
  END IF;

  IF _items IS NULL OR jsonb_array_length(_items) = 0 THEN
    RAISE EXCEPTION 'EMPTY_CART:Koszyk jest pusty';
  END IF;

  IF _client_request_id IS NOT NULL THEN
    SELECT id INTO _existing_id FROM b2b_orders WHERE client_request_id = _client_request_id;
    IF _existing_id IS NOT NULL THEN
      RETURN jsonb_build_object('order_id', _existing_id, 'idempotent', true);
    END IF;
  END IF;

  FOR _item IN
    SELECT (i->>'flavor_id')::uuid AS flavor_id,
           SUM(COALESCE((i->>'quantity')::integer, 0))::integer AS qty
    FROM jsonb_array_elements(_items) i
    GROUP BY (i->>'flavor_id')::uuid
  LOOP
    IF _item.qty <= 0 THEN
      CONTINUE;
    END IF;

    SELECT id, name, is_active, is_b2b_available, b2b_visible_qty
      INTO _flavor
    FROM flavors
    WHERE id = _item.flavor_id
    FOR UPDATE;

    IF _flavor.id IS NULL THEN
      RAISE EXCEPTION 'NOT_FOUND:Smak nie istnieje';
    END IF;
    IF NOT _flavor.is_active THEN
      RAISE EXCEPTION 'INACTIVE:%:Smak nieaktywny', _flavor.name;
    END IF;
    IF NOT _flavor.is_b2b_available THEN
      RAISE EXCEPTION 'NOT_B2B:%:Smak niedostępny w B2B', _flavor.name;
    END IF;

    WITH locked_reservations AS (
      SELECT id, quantity
      FROM b2b_reservations
      WHERE flavor_id = _item.flavor_id AND is_active = true
      FOR UPDATE
    )
    SELECT COALESCE(SUM(quantity), 0)::integer
    INTO _reserved
    FROM locked_reservations;

    SELECT COALESCE(total_full_qty, 0)::integer INTO _full_qty
    FROM freezer_summary
    WHERE flavor_id = _item.flavor_id;
    IF _full_qty IS NULL THEN _full_qty := 0; END IF;

    -- Ripening (<18h) is INFORMATIONAL ONLY — never blocks B2B orders.
    -- Availability = min(visible cap, freezer FULL stock) - active reservations.
    _available := LEAST(COALESCE(_flavor.b2b_visible_qty, 0), _full_qty) - _reserved;

    IF _item.qty > _available THEN
      RAISE EXCEPTION 'OVERBOOK:%:dostępne %, zamówiono %', _flavor.name, GREATEST(_available, 0), _item.qty;
    END IF;
  END LOOP;

  INSERT INTO b2b_orders (client_id, status, notes, delivery_date, client_request_id)
  VALUES (_user_id, 'submitted', _notes, _delivery_date, _client_request_id)
  RETURNING id INTO _order_id;

  FOR _item IN
    SELECT (i->>'flavor_id')::uuid AS flavor_id,
           SUM(COALESCE((i->>'quantity')::integer, 0))::integer AS qty
    FROM jsonb_array_elements(_items) i
    GROUP BY (i->>'flavor_id')::uuid
  LOOP
    IF _item.qty <= 0 THEN CONTINUE; END IF;

    INSERT INTO b2b_order_items (order_id, flavor_id, quantity, price)
    SELECT _order_id, _item.flavor_id, _item.qty, COALESCE(price, 0)
    FROM flavors WHERE id = _item.flavor_id;

    INSERT INTO b2b_reservations (order_id, flavor_id, quantity, is_active)
    VALUES (_order_id, _item.flavor_id, _item.qty, true);

    _items_count := _items_count + 1;
  END LOOP;

  RETURN jsonb_build_object('order_id', _order_id, 'items_count', _items_count, 'idempotent', false);
END;
$function$;

-- ---------------------------------------------------------------------------------------------
-- 6. get_b2b_availability (ADR-007 pkt 6): treść z 20260421205957 i jeden nowy warunek w WHERE.
-- Sesja authenticated bez roli dostaje pusty wynik; anon (B-117, zlecenie N4) i service_role
-- (fikstury e2e F-07, F-10) bez zmian. Sygnatura, language sql, SECURITY DEFINER, search_path i
-- granty bez zmian.
-- ---------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_b2b_availability()
RETURNS TABLE (
  flavor_id uuid,
  freezer_qty bigint,
  visible_qty integer,
  reserved_qty bigint,
  available_qty bigint
)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT
    f.id,
    COALESCE(fs.total_full_qty, 0)::bigint                       AS freezer_qty,
    f.b2b_visible_qty,
    COALESCE(r.reserved, 0)::bigint                              AS reserved_qty,
    GREATEST(0, LEAST(f.b2b_visible_qty, COALESCE(fs.total_full_qty, 0))
                - COALESCE(r.reserved, 0))::bigint               AS available_qty
  FROM flavors f
  LEFT JOIN freezer_summary fs ON fs.flavor_id = f.id
  LEFT JOIN (
    SELECT flavor_id, SUM(quantity) AS reserved
    FROM b2b_reservations
    WHERE is_active = true
    GROUP BY flavor_id
  ) r ON r.flavor_id = f.id
  WHERE f.is_active = true AND f.is_b2b_available = true
    -- N2, ADR-007 pkt 6: zalogowany bez roli dostaje pusty wynik.
    AND (coalesce((select auth.role()), '') <> 'authenticated' OR (select private.has_any_role()));
$$;

-- ---------------------------------------------------------------------------------------------
-- 7. profiles: e-mail zmienia tylko system (ADR-008 pkt 1). Zalogowani zmieniają wyłącznie name;
-- RLS dalej decyduje, który wiersz. handle_new_user() (właściciel funkcji) i service_role
-- (admin-users, fikstury) zapisują email jak dziś. Uwaga: nowa kolumna profiles nie będzie
-- zmienialna przez authenticated bez osobnego `grant update (kolumna)`.
-- ---------------------------------------------------------------------------------------------
revoke update on public.profiles from authenticated, anon;
grant update (name) on public.profiles to authenticated;
