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

CREATE OR REPLACE FUNCTION public.adjust_freezer_stock(_flavor_id uuid, _batch_type text, _mode text, _value integer, _reason text, _force boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _user_id uuid := auth.uid();
  _warehouse_id uuid := '4e26573c-b007-4136-aea4-c2ba110dcda2'::uuid;
  _flavor record;
  _current_qty integer := 0;
  _new_qty integer;
  _diff integer;
  _reserved integer := 0;
  _batch_id uuid;
  _move_id uuid;
  _flavor_name text;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  IF NOT public.is_admin_or_ceo(_user_id) THEN RAISE EXCEPTION 'NOT_AUTHORIZED'; END IF;

  IF _reason IS NULL OR length(trim(_reason)) < 3 THEN
    RAISE EXCEPTION 'NULL_REASON:Powód korekty wymagany (min 3 znaki)';
  END IF;

  IF _batch_type NOT IN ('full','leftover') THEN
    RAISE EXCEPTION 'INVALID_BATCH_TYPE:%', _batch_type;
  END IF;

  IF _mode NOT IN ('set','delta') THEN
    RAISE EXCEPTION 'INVALID_MODE:%', _mode;
  END IF;

  SELECT id, name, b2b_visible_qty INTO _flavor
  FROM flavors WHERE id = _flavor_id FOR UPDATE;

  IF _flavor.id IS NULL THEN RAISE EXCEPTION 'FLAVOR_NOT_FOUND'; END IF;
  _flavor_name := _flavor.name;

  IF _batch_type = 'full' THEN
    SELECT COALESCE(total_full_qty, 0)::integer INTO _current_qty
    FROM freezer_summary WHERE flavor_id = _flavor_id;
  ELSE
    SELECT COALESCE(total_leftover_qty, 0)::integer INTO _current_qty
    FROM freezer_summary WHERE flavor_id = _flavor_id;
  END IF;
  _current_qty := COALESCE(_current_qty, 0);

  IF _mode = 'set' THEN
    IF _value < 0 THEN RAISE EXCEPTION 'NEGATIVE_RESULT:Stan nie może być ujemny'; END IF;
    _new_qty := _value;
    _diff := _new_qty - _current_qty;
  ELSE
    _new_qty := _current_qty + _value;
    IF _new_qty < 0 THEN RAISE EXCEPTION 'NEGATIVE_RESULT:Wynikowy stan ujemny (%)', _new_qty; END IF;
    _diff := _value;
  END IF;

  IF _diff = 0 THEN
    RETURN jsonb_build_object('move_id', NULL, 'old_qty', _current_qty, 'new_qty', _new_qty, 'diff', 0, 'noop', true);
  END IF;

  IF _batch_type = 'full' THEN
    WITH locked_reservations AS (
      SELECT id, quantity
      FROM b2b_reservations
      WHERE flavor_id = _flavor_id AND is_active = true
      FOR UPDATE
    )
    SELECT COALESCE(SUM(quantity), 0)::integer
    INTO _reserved
    FROM locked_reservations;

    IF _new_qty < _reserved AND NOT _force THEN
      RAISE EXCEPTION 'BELOW_RESERVED:%:reserved=%,new=%', _flavor_name, _reserved, _new_qty;
    END IF;
  END IF;

  IF _diff < 0 THEN
    SELECT b.id INTO _batch_id
    FROM production_batches b
    WHERE b.flavor_id = _flavor_id AND b.status = 'active'
      AND COALESCE((
        SELECT SUM(CASE
          WHEN m.to_location = _warehouse_id AND m.batch_type = _batch_type THEN m.quantity
          WHEN m.from_location = _warehouse_id AND m.batch_type = _batch_type THEN -m.quantity
          ELSE 0 END)
        FROM inventory_moves m WHERE m.batch_id = b.id
      ), 0) > 0
    ORDER BY b.production_date ASC
    LIMIT 1;

    IF _batch_id IS NULL THEN
      SELECT b.id INTO _batch_id FROM production_batches b
      WHERE b.flavor_id = _flavor_id AND b.status = 'active'
      ORDER BY b.production_date DESC LIMIT 1;
    END IF;
  ELSE
    SELECT b.id INTO _batch_id FROM production_batches b
    WHERE b.flavor_id = _flavor_id AND b.status = 'active'
    ORDER BY b.production_date DESC LIMIT 1;
  END IF;

  IF _batch_id IS NULL THEN
    INSERT INTO production_batches (flavor_id, batch_number, quantity, status, produced_by)
    VALUES (_flavor_id, 'ADJ-' || to_char(now(), 'YYYYMMDDHH24MISS'), 0, 'active', _user_id)
    RETURNING id INTO _batch_id;
  END IF;

  INSERT INTO inventory_moves (
    batch_id, batch_type, quantity, type, from_location, to_location, created_by, notes
  ) VALUES (
    _batch_id, _batch_type, ABS(_diff), 'correction'::inventory_move_type,
    CASE WHEN _diff < 0 THEN _warehouse_id ELSE NULL END,
    CASE WHEN _diff > 0 THEN _warehouse_id ELSE NULL END,
    _user_id,
    'ADJ: ' || _reason
  ) RETURNING id INTO _move_id;

  IF _batch_type = 'full' AND _new_qty < COALESCE(_flavor.b2b_visible_qty, 0) THEN
    UPDATE flavors SET b2b_visible_qty = _new_qty WHERE id = _flavor_id;
  END IF;

  INSERT INTO alerts (type, message, location)
  VALUES (
    CASE WHEN _force AND _batch_type = 'full' AND _new_qty < _reserved THEN 'warning' ELSE 'info' END,
    'Korekta mroźni: ' || _flavor_name || ' (' || upper(_batch_type) || '): ' ||
      _current_qty || ' → ' || _new_qty || ' (Δ ' || (CASE WHEN _diff > 0 THEN '+' ELSE '' END) || _diff || '). Powód: ' || _reason,
    'Mroźnia Centralna'
  );

  RETURN jsonb_build_object(
    'move_id', _move_id,
    'old_qty', _current_qty,
    'new_qty', _new_qty,
    'diff', _diff,
    'reserved', _reserved,
    'forced', (_force AND _batch_type = 'full' AND _new_qty < _reserved)
  );
END;
$function$;