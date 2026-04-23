
-- Funkcja: szybka korekta (per smak × typ partii)
CREATE OR REPLACE FUNCTION public.adjust_freezer_stock(
  _flavor_id uuid,
  _batch_type text,
  _mode text,
  _value integer,
  _reason text,
  _force boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  -- Lock smaku
  SELECT id, name, b2b_visible_qty INTO _flavor
  FROM flavors WHERE id = _flavor_id FOR UPDATE;

  IF _flavor.id IS NULL THEN RAISE EXCEPTION 'FLAVOR_NOT_FOUND'; END IF;
  _flavor_name := _flavor.name;

  -- Aktualny stan z freezer_summary per typ
  IF _batch_type = 'full' THEN
    SELECT COALESCE(total_full_qty, 0)::integer INTO _current_qty
    FROM freezer_summary WHERE flavor_id = _flavor_id;
  ELSE
    SELECT COALESCE(total_leftover_qty, 0)::integer INTO _current_qty
    FROM freezer_summary WHERE flavor_id = _flavor_id;
  END IF;
  _current_qty := COALESCE(_current_qty, 0);

  -- Wyliczenie new_qty + diff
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

  -- Walidacja rezerwacji B2B (tylko FULL)
  IF _batch_type = 'full' THEN
    SELECT COALESCE(SUM(quantity), 0)::integer INTO _reserved
    FROM b2b_reservations WHERE flavor_id = _flavor_id AND is_active = true FOR UPDATE;

    IF _new_qty < _reserved AND NOT _force THEN
      RAISE EXCEPTION 'BELOW_RESERVED:%:reserved=%,new=%', _flavor_name, _reserved, _new_qty;
    END IF;
  END IF;

  -- Wybór batcha
  IF _diff < 0 THEN
    -- Zdejmujemy: szukamy partii z dodatnim stanem w mroźni, danego typu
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
    -- Dodajemy: najnowszy aktywny lub stwórz nowy
    SELECT b.id INTO _batch_id FROM production_batches b
    WHERE b.flavor_id = _flavor_id AND b.status = 'active'
    ORDER BY b.production_date DESC LIMIT 1;
  END IF;

  IF _batch_id IS NULL THEN
    INSERT INTO production_batches (flavor_id, batch_number, quantity, status, produced_by)
    VALUES (_flavor_id, 'ADJ-' || to_char(now(), 'YYYYMMDDHH24MISS'), 0, 'active', _user_id)
    RETURNING id INTO _batch_id;
  END IF;

  -- INSERT do ledgera
  INSERT INTO inventory_moves (
    batch_id, batch_type, quantity, type, from_location, to_location, created_by, notes
  ) VALUES (
    _batch_id, _batch_type, ABS(_diff), 'correction'::inventory_move_type,
    CASE WHEN _diff < 0 THEN _warehouse_id ELSE NULL END,
    CASE WHEN _diff > 0 THEN _warehouse_id ELSE NULL END,
    _user_id,
    'ADJ: ' || _reason
  ) RETURNING id INTO _move_id;

  -- Synchronizacja b2b_visible_qty (tylko FULL, gdy spada poniżej)
  IF _batch_type = 'full' AND _new_qty < COALESCE(_flavor.b2b_visible_qty, 0) THEN
    UPDATE flavors SET b2b_visible_qty = _new_qty WHERE id = _flavor_id;
  END IF;

  -- Alert audytowy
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
$$;

-- Funkcja: pełna inwentaryzacja (bulk)
CREATE OR REPLACE FUNCTION public.adjust_freezer_inventory_bulk(
  _items jsonb,
  _reason text,
  _force boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid := auth.uid();
  _session_id uuid := gen_random_uuid();
  _item jsonb;
  _result jsonb;
  _applied integer := 0;
  _conflicts jsonb := '[]'::jsonb;
  _flavor_id uuid;
  _batch_type text;
  _new_qty integer;
  _flavor_name text;
  _reserved integer;
  _current_full integer;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  IF NOT public.is_admin_or_ceo(_user_id) THEN RAISE EXCEPTION 'NOT_AUTHORIZED'; END IF;

  IF _reason IS NULL OR length(trim(_reason)) < 3 THEN
    RAISE EXCEPTION 'NULL_REASON:Powód inwentaryzacji wymagany (min 3 znaki)';
  END IF;

  -- Pre-walidacja konfliktów (bez force)
  IF NOT _force THEN
    FOR _item IN SELECT * FROM jsonb_array_elements(_items) LOOP
      _flavor_id := (_item->>'flavor_id')::uuid;
      _batch_type := _item->>'batch_type';
      _new_qty := COALESCE((_item->>'new_qty')::integer, 0);

      IF _batch_type = 'full' THEN
        SELECT COALESCE(SUM(quantity), 0)::integer INTO _reserved
        FROM b2b_reservations WHERE flavor_id = _flavor_id AND is_active = true;

        IF _new_qty < _reserved THEN
          SELECT name INTO _flavor_name FROM flavors WHERE id = _flavor_id;
          _conflicts := _conflicts || jsonb_build_object(
            'flavor_id', _flavor_id, 'flavor_name', _flavor_name,
            'reserved', _reserved, 'new_qty', _new_qty
          );
        END IF;
      END IF;
    END LOOP;

    IF jsonb_array_length(_conflicts) > 0 THEN
      RAISE EXCEPTION 'BULK_CONFLICTS:%', _conflicts::text;
    END IF;
  END IF;

  -- Wykonanie
  FOR _item IN SELECT * FROM jsonb_array_elements(_items) LOOP
    _flavor_id := (_item->>'flavor_id')::uuid;
    _batch_type := _item->>'batch_type';
    _new_qty := COALESCE((_item->>'new_qty')::integer, 0);

    BEGIN
      _result := public.adjust_freezer_stock(
        _flavor_id, _batch_type, 'set', _new_qty,
        'INV[' || _session_id::text || '] ' || _reason,
        _force
      );
      IF NOT COALESCE((_result->>'noop')::boolean, false) THEN
        _applied := _applied + 1;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE; -- propaguje, transakcja rollback
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'session_id', _session_id,
    'applied', _applied,
    'total', jsonb_array_length(_items)
  );
END;
$$;
