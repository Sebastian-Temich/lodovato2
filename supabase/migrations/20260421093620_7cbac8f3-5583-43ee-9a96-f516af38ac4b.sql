
-- 1. Idempotency column for B2B orders
ALTER TABLE public.b2b_orders
  ADD COLUMN IF NOT EXISTS client_request_id uuid;

CREATE UNIQUE INDEX IF NOT EXISTS b2b_orders_client_request_id_key
  ON public.b2b_orders (client_request_id)
  WHERE client_request_id IS NOT NULL;

-- 2. Cleanup legacy active reservations
UPDATE public.b2b_reservations r
SET is_active = false
WHERE r.is_active = true
  AND EXISTS (
    SELECT 1 FROM public.b2b_orders o
    WHERE o.id = r.order_id
      AND o.status IN ('delivered','partial','rejected','cancelled','in_route')
  );

-- 3. Ensure status-driven reservation deactivation trigger exists
DROP TRIGGER IF EXISTS trg_deactivate_reservations ON public.b2b_orders;
CREATE TRIGGER trg_deactivate_reservations
  AFTER UPDATE OF status ON public.b2b_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.deactivate_reservations_on_order_status();

-- 4. Atomic submit RPC
CREATE OR REPLACE FUNCTION public.submit_b2b_order(
  _items jsonb,
  _notes text DEFAULT NULL,
  _delivery_date date DEFAULT NULL,
  _client_request_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  IF _items IS NULL OR jsonb_array_length(_items) = 0 THEN
    RAISE EXCEPTION 'EMPTY_CART:Koszyk jest pusty';
  END IF;

  -- Idempotency check
  IF _client_request_id IS NOT NULL THEN
    SELECT id INTO _existing_id FROM b2b_orders WHERE client_request_id = _client_request_id;
    IF _existing_id IS NOT NULL THEN
      RETURN jsonb_build_object('order_id', _existing_id, 'idempotent', true);
    END IF;
  END IF;

  -- Lock and validate per flavor
  FOR _item IN
    SELECT (i->>'flavor_id')::uuid AS flavor_id,
           SUM(COALESCE((i->>'quantity')::integer, 0))::integer AS qty
    FROM jsonb_array_elements(_items) i
    GROUP BY (i->>'flavor_id')::uuid
  LOOP
    IF _item.qty <= 0 THEN
      CONTINUE;
    END IF;

    -- Lock flavor row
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

    -- Compute reserved (with row locks to prevent race)
    SELECT COALESCE(SUM(quantity), 0)::integer INTO _reserved
    FROM b2b_reservations
    WHERE flavor_id = _item.flavor_id AND is_active = true
    FOR UPDATE;

    -- FULL stock from freezer_summary
    SELECT COALESCE(total_full_qty, 0)::integer INTO _full_qty
    FROM freezer_summary
    WHERE flavor_id = _item.flavor_id;
    IF _full_qty IS NULL THEN _full_qty := 0; END IF;

    _available := LEAST(COALESCE(_flavor.b2b_visible_qty, 0), _full_qty) - _reserved;

    IF _item.qty > _available THEN
      RAISE EXCEPTION 'OVERBOOK:%:dostępne %, zamówiono %', _flavor.name, GREATEST(_available, 0), _item.qty;
    END IF;
  END LOOP;

  -- Create order
  INSERT INTO b2b_orders (client_id, status, notes, delivery_date, client_request_id)
  VALUES (_user_id, 'submitted', _notes, _delivery_date, _client_request_id)
  RETURNING id INTO _order_id;

  -- Insert items with current price + reservations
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
$$;

-- 5. Realtime publication (idempotent)
DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.b2b_reservations; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.b2b_orders; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.flavors; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

ALTER TABLE public.b2b_reservations REPLICA IDENTITY FULL;
ALTER TABLE public.b2b_orders REPLICA IDENTITY FULL;
ALTER TABLE public.flavors REPLICA IDENTITY FULL;
