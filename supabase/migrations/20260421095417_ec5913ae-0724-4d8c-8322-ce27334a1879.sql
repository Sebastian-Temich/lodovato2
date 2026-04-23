-- 1. Schema: nowe kolumny w pos_inventory_items
ALTER TABLE public.pos_inventory_items
  ADD COLUMN IF NOT EXISTS display_top_grams numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS display_bottom_grams numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS freezer_units integer NOT NULL DEFAULT 0;

-- section staje się opcjonalne (NULL = nowy model v2)
ALTER TABLE public.pos_inventory_items
  ALTER COLUMN section DROP NOT NULL,
  ALTER COLUMN section DROP DEFAULT;

-- Unikalność smaku w jednej inwentaryzacji (tylko nowy model)
CREATE UNIQUE INDEX IF NOT EXISTS pos_inv_items_unique_flavor_v2
  ON public.pos_inventory_items(inventory_id, flavor_id)
  WHERE section IS NULL;

-- Brak wartości ujemnych
ALTER TABLE public.pos_inventory_items
  DROP CONSTRAINT IF EXISTS pos_inv_items_nonneg;
ALTER TABLE public.pos_inventory_items
  ADD CONSTRAINT pos_inv_items_nonneg
  CHECK (display_top_grams >= 0 AND display_bottom_grams >= 0 AND freezer_units >= 0);

-- 2. Realtime dla inwentaryzacji POS
ALTER TABLE public.pos_inventories REPLICA IDENTITY FULL;
ALTER TABLE public.pos_inventory_items REPLICA IDENTITY FULL;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.pos_inventories;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.pos_inventory_items;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. RPC v2 — atomowy zapis nowego modelu
CREATE OR REPLACE FUNCTION public.submit_pos_inventory_v2(
  _location_id uuid,
  _items jsonb,
  _dry_items jsonb,
  _shortages jsonb,
  _client_request_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _user_id uuid := auth.uid();
  _inventory_id uuid;
  _existing_id uuid;
  _has_shortages boolean := false;
  _request_id uuid;
  _flavor record;
  _current_qty integer;
  _diff integer;
  _dup_flavor_name text;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  IF NOT (public.is_pos_leader_for_location(_user_id, _location_id) OR public.is_admin_or_ceo(_user_id)) THEN
    RAISE EXCEPTION 'Not authorized for this location';
  END IF;

  -- Idempotency
  IF _client_request_id IS NOT NULL THEN
    SELECT id INTO _existing_id FROM pos_inventories WHERE client_request_id = _client_request_id;
    IF _existing_id IS NOT NULL THEN
      RETURN jsonb_build_object('inventory_id', _existing_id, 'has_shortages', false, 'idempotent', true);
    END IF;
  END IF;

  -- Walidacja duplikatów
  SELECT f.name INTO _dup_flavor_name
  FROM (
    SELECT (item->>'flavor_id')::uuid AS flavor_id, COUNT(*) AS c
    FROM jsonb_array_elements(COALESCE(_items, '[]'::jsonb)) item
    GROUP BY (item->>'flavor_id')::uuid
    HAVING COUNT(*) > 1
    LIMIT 1
  ) d
  JOIN flavors f ON f.id = d.flavor_id;

  IF _dup_flavor_name IS NOT NULL THEN
    RAISE EXCEPTION 'DUPLICATE_FLAVOR:%', _dup_flavor_name;
  END IF;

  -- Header
  INSERT INTO pos_inventories (location_id, created_by, client_request_id)
  VALUES (_location_id, _user_id, _client_request_id)
  RETURNING id INTO _inventory_id;

  -- Items (section = NULL → nowy model)
  IF jsonb_array_length(COALESCE(_items, '[]'::jsonb)) > 0 THEN
    INSERT INTO pos_inventory_items (
      inventory_id, flavor_id, section, quantity,
      display_top_grams, display_bottom_grams, freezer_units
    )
    SELECT
      _inventory_id,
      (item->>'flavor_id')::uuid,
      NULL,
      COALESCE((item->>'freezer_units')::integer, 0),
      COALESCE((item->>'display_top_grams')::numeric, 0),
      COALESCE((item->>'display_bottom_grams')::numeric, 0),
      COALESCE((item->>'freezer_units')::integer, 0)
    FROM jsonb_array_elements(_items) item;
  END IF;

  -- Dry items
  IF jsonb_array_length(COALESCE(_dry_items, '[]'::jsonb)) > 0 THEN
    INSERT INTO pos_inventory_dry_items (inventory_id, dry_product_id, quantity)
    SELECT _inventory_id, (item->>'dry_product_id')::uuid,
      COALESCE((item->>'quantity')::integer, 0)
    FROM jsonb_array_elements(_dry_items) item;
  END IF;

  -- Ledger sync per flavor (na podstawie freezer_units)
  FOR _flavor IN
    SELECT (item->>'flavor_id')::uuid AS flavor_id,
           COALESCE((item->>'freezer_units')::integer, 0) AS new_qty
    FROM jsonb_array_elements(COALESCE(_items, '[]'::jsonb)) item
  LOOP
    SELECT COALESCE(SUM(
      CASE WHEN m.to_location = _location_id THEN m.quantity
           WHEN m.from_location = _location_id THEN -m.quantity ELSE 0 END
    ), 0)::integer INTO _current_qty
    FROM inventory_moves m
    JOIN production_batches b ON b.id = m.batch_id
    WHERE b.flavor_id = _flavor.flavor_id
      AND (m.to_location = _location_id OR m.from_location = _location_id);

    _diff := _flavor.new_qty - _current_qty;

    IF _diff <> 0 THEN
      DECLARE
        _batch_id uuid;
      BEGIN
        IF _diff < 0 THEN
          SELECT b.id INTO _batch_id
          FROM production_batches b
          WHERE b.flavor_id = _flavor.flavor_id AND b.status = 'active'
            AND COALESCE((
              SELECT SUM(CASE WHEN m.to_location = _location_id THEN m.quantity
                              WHEN m.from_location = _location_id THEN -m.quantity ELSE 0 END)
              FROM inventory_moves m WHERE m.batch_id = b.id
            ), 0) > 0
          ORDER BY b.production_date ASC
          LIMIT 1;

          IF _batch_id IS NULL THEN
            SELECT b.id INTO _batch_id
            FROM production_batches b
            WHERE b.flavor_id = _flavor.flavor_id AND b.status = 'active'
            ORDER BY b.production_date DESC
            LIMIT 1;
          END IF;
        ELSE
          SELECT b.id INTO _batch_id
          FROM production_batches b
          WHERE b.flavor_id = _flavor.flavor_id AND b.status = 'active'
          ORDER BY b.production_date DESC
          LIMIT 1;
        END IF;

        IF _batch_id IS NOT NULL THEN
          INSERT INTO inventory_moves (
            batch_id, quantity, type, from_location, to_location, created_by, notes
          ) VALUES (
            _batch_id, ABS(_diff), 'correction'::inventory_move_type,
            CASE WHEN _diff < 0 THEN _location_id ELSE NULL END,
            CASE WHEN _diff > 0 THEN _location_id ELSE NULL END,
            _user_id,
            'POS inventory v2 sync (#' || _inventory_id::text || ')'
          );
        END IF;
      END;
    END IF;
  END LOOP;

  -- Shortages
  IF jsonb_array_length(COALESCE(_shortages, '[]'::jsonb)) > 0 THEN
    INSERT INTO pos_shortage_results (inventory_id, shortage_type, reference_key, optimal_qty, current_qty, shortage_qty)
    SELECT _inventory_id, s->>'shortage_type', s->>'reference_key',
      COALESCE((s->>'optimal_qty')::integer, 0),
      COALESCE((s->>'current_qty')::integer, 0),
      COALESCE((s->>'shortage_qty')::integer, 0)
    FROM jsonb_array_elements(_shortages) s;

    SELECT EXISTS (
      SELECT 1 FROM jsonb_array_elements(_shortages) s
      WHERE COALESCE((s->>'shortage_qty')::integer, 0) > 0
    ) INTO _has_shortages;
  END IF;

  UPDATE pos_requests SET status = 'cancelled'
  WHERE location_id = _location_id
    AND status IN ('submitted', 'accepted')
    AND created_at >= date_trunc('day', now())
    AND created_at < date_trunc('day', now()) + interval '1 day';

  IF _has_shortages THEN
    INSERT INTO pos_requests (location_id, created_by, notes, status)
    VALUES (_location_id, _user_id, 'Automatyczne zapotrzebowanie z inwentaryzacji', 'submitted')
    RETURNING id INTO _request_id;

    INSERT INTO pos_request_shortage_items (request_id, shortage_type, reference_key, quantity)
    SELECT _request_id, s->>'shortage_type', s->>'reference_key',
      COALESCE((s->>'shortage_qty')::integer, 0)
    FROM jsonb_array_elements(_shortages) s
    WHERE COALESCE((s->>'shortage_qty')::integer, 0) > 0;
  END IF;

  RETURN jsonb_build_object('inventory_id', _inventory_id, 'has_shortages', _has_shortages, 'idempotent', false);
END;
$function$;