-- 1. View: location_effective_stock
CREATE OR REPLACE VIEW public.location_effective_stock
WITH (security_invoker = on) AS
WITH latest_pos_inv AS (
  SELECT DISTINCT ON (location_id)
    id, location_id
  FROM public.pos_inventories
  ORDER BY location_id, created_at DESC
),
pos_stock AS (
  SELECT
    lpi.location_id,
    pii.flavor_id,
    SUM(pii.quantity)::numeric AS current_qty
  FROM latest_pos_inv lpi
  JOIN public.pos_inventory_items pii ON pii.inventory_id = lpi.id
  GROUP BY lpi.location_id, pii.flavor_id
),
pos_with_inv_ids AS (
  SELECT location_id FROM latest_pos_inv
),
ledger_stock AS (
  SELECT
    cs.location_id,
    cs.flavor_id,
    SUM(cs.current_qty)::numeric AS current_qty
  FROM public.current_stock cs
  JOIN public.pos_locations pl ON pl.id = cs.location_id
  WHERE cs.location_id IS NOT NULL
    AND cs.flavor_id IS NOT NULL
    AND (
      pl.type <> 'pos'
      OR cs.location_id NOT IN (SELECT location_id FROM pos_with_inv_ids)
    )
  GROUP BY cs.location_id, cs.flavor_id
)
SELECT location_id, flavor_id, current_qty FROM pos_stock
UNION ALL
SELECT location_id, flavor_id, current_qty FROM ledger_stock;

-- 2. RPC fix: fallback batch for negative correction (any active batch of the flavor)
CREATE OR REPLACE FUNCTION public.submit_pos_inventory(
  _location_id uuid, _ice_items jsonb, _dry_items jsonb,
  _shortages jsonb, _client_request_id uuid DEFAULT NULL::uuid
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
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  IF NOT (public.is_pos_leader_for_location(_user_id, _location_id) OR public.is_admin_or_ceo(_user_id)) THEN
    RAISE EXCEPTION 'Not authorized for this location';
  END IF;

  IF _client_request_id IS NOT NULL THEN
    SELECT id INTO _existing_id FROM pos_inventories WHERE client_request_id = _client_request_id;
    IF _existing_id IS NOT NULL THEN
      RETURN jsonb_build_object('inventory_id', _existing_id, 'has_shortages', false, 'idempotent', true);
    END IF;
  END IF;

  INSERT INTO pos_inventories (location_id, created_by, client_request_id)
  VALUES (_location_id, _user_id, _client_request_id)
  RETURNING id INTO _inventory_id;

  IF jsonb_array_length(COALESCE(_ice_items, '[]'::jsonb)) > 0 THEN
    INSERT INTO pos_inventory_items (inventory_id, flavor_id, section, quantity)
    SELECT _inventory_id, (item->>'flavor_id')::uuid,
      COALESCE(item->>'section', 'pos_freezer'),
      COALESCE((item->>'quantity')::integer, 0)
    FROM jsonb_array_elements(_ice_items) item;
  END IF;

  IF jsonb_array_length(COALESCE(_dry_items, '[]'::jsonb)) > 0 THEN
    INSERT INTO pos_inventory_dry_items (inventory_id, dry_product_id, quantity)
    SELECT _inventory_id, (item->>'dry_product_id')::uuid,
      COALESCE((item->>'quantity')::integer, 0)
    FROM jsonb_array_elements(_dry_items) item;
  END IF;

  -- Ledger sync per flavor
  FOR _flavor IN
    SELECT (item->>'flavor_id')::uuid AS flavor_id,
           SUM(COALESCE((item->>'quantity')::integer, 0))::integer AS new_qty
    FROM jsonb_array_elements(COALESCE(_ice_items, '[]'::jsonb)) item
    GROUP BY (item->>'flavor_id')::uuid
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
          -- Try batch with positive stock at this location first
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

          -- Fallback: any active batch of this flavor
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
            'POS inventory sync (#' || _inventory_id::text || ')'
          );
        END IF;
      END;
    END IF;
  END LOOP;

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