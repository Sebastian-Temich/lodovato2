-- BUG-027: Allow b2b_virtual locations
CREATE OR REPLACE FUNCTION public.is_b2b_client_for_location(_user_id uuid, _location_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.pos_locations
    WHERE id = _location_id
      AND leader_id = _user_id
      AND type IN ('b2b', 'b2b_virtual')
  )
$$;

-- BUG-030: Operational roles (logistics/warehouse/driver) can read profiles of clients they serve
CREATE POLICY "Operational roles can view profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'logistics'::app_role)
  OR has_role(auth.uid(), 'warehouse'::app_role)
  OR has_role(auth.uid(), 'driver'::app_role)
);

-- BUG-031: Validate ripening (<24h) in B2B order submission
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
  _ripe_qty integer;
  _items_count integer := 0;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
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

    -- BUG-031: Calculate RIPE qty (batches >= 24h old, FULL only, in Mroźnia Centralna)
    SELECT COALESCE(SUM(
      CASE WHEN m.to_location = '4e26573c-b007-4136-aea4-c2ba110dcda2'::uuid AND m.batch_type = 'full' THEN m.quantity
           WHEN m.from_location = '4e26573c-b007-4136-aea4-c2ba110dcda2'::uuid AND m.batch_type = 'full' THEN -m.quantity
           ELSE 0 END
    ), 0)::integer INTO _ripe_qty
    FROM inventory_moves m
    JOIN production_batches b ON b.id = m.batch_id
    WHERE b.flavor_id = _item.flavor_id
      AND b.status = 'active'
      AND b.production_date <= now() - interval '24 hours';

    IF _ripe_qty IS NULL THEN _ripe_qty := 0; END IF;
    IF _ripe_qty < 0 THEN _ripe_qty := 0; END IF;

    _available := LEAST(COALESCE(_flavor.b2b_visible_qty, 0), _full_qty, _ripe_qty) - _reserved;

    IF _item.qty > _available THEN
      IF _ripe_qty < _full_qty AND _item.qty > (_ripe_qty - _reserved) THEN
        RAISE EXCEPTION 'RIPENING:%:Tylko % szt. dojrzałych (>=24h), zamówiono %', _flavor.name, GREATEST(_ripe_qty - _reserved, 0), _item.qty;
      ELSE
        RAISE EXCEPTION 'OVERBOOK:%:dostępne %, zamówiono %', _flavor.name, GREATEST(_available, 0), _item.qty;
      END IF;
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