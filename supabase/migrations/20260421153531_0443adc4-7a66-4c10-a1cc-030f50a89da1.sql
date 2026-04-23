CREATE OR REPLACE FUNCTION public.safe_dispatch_move(
  _batch_id uuid,
  _from_location uuid,
  _to_location uuid,
  _quantity integer,
  _type text,
  _batch_type text DEFAULT 'full'::text,
  _notes text DEFAULT NULL::text,
  _created_by uuid DEFAULT NULL::uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _available integer;
  _move_id uuid;
BEGIN
  -- Serialize concurrent dispatches of the same batch
  PERFORM 1 FROM public.production_batches WHERE id = _batch_id FOR UPDATE;

  -- Step 1: lock relevant ledger rows (no aggregate allowed with FOR UPDATE)
  -- Step 2: aggregate available qty separately
  WITH locked AS (
    SELECT id, quantity, from_location, to_location
    FROM public.inventory_moves
    WHERE batch_id = _batch_id
      AND (to_location = _from_location OR from_location = _from_location)
    FOR UPDATE
  )
  SELECT COALESCE(SUM(
    CASE
      WHEN to_location = _from_location THEN quantity
      WHEN from_location = _from_location THEN -quantity
      ELSE 0
    END
  ), 0)
  INTO _available
  FROM locked;

  IF _available < _quantity THEN
    RAISE EXCEPTION 'Insufficient stock: available=%, requested=%', _available, _quantity;
  END IF;

  INSERT INTO public.inventory_moves (
    batch_id, from_location, to_location, quantity, type, batch_type, notes, created_by
  ) VALUES (
    _batch_id, _from_location, _to_location, _quantity, _type::inventory_move_type, _batch_type, _notes, _created_by
  )
  RETURNING id INTO _move_id;

  RETURN _move_id;
END;
$function$;