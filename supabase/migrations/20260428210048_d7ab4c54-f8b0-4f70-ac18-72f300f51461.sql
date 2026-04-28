-- 1. Ensure the system "Mroźnia Centralna" location has the canonical ID expected by app code and DB functions.
DO $$
DECLARE
  _canonical uuid := '4e26573c-b007-4136-aea4-c2ba110dcda2';
  _existing_id uuid;
BEGIN
  -- If canonical row already exists, do nothing
  IF EXISTS (SELECT 1 FROM public.pos_locations WHERE id = _canonical) THEN
    RETURN;
  END IF;

  -- Find an existing warehouse-type location (the manually created one)
  SELECT id INTO _existing_id
  FROM public.pos_locations
  WHERE type = 'warehouse'
  ORDER BY created_at ASC
  LIMIT 1;

  IF _existing_id IS NOT NULL THEN
    -- Repoint all FKs from old id to canonical id, then update the location's id.
    UPDATE public.inventory_moves SET to_location   = _canonical WHERE to_location   = _existing_id;
    UPDATE public.inventory_moves SET from_location = _canonical WHERE from_location = _existing_id;
    UPDATE public.delivery_points SET location_id   = _canonical WHERE location_id   = _existing_id;
    UPDATE public.location_stocks SET location_id   = _canonical WHERE location_id   = _existing_id;
    UPDATE public.point_employees SET location_id   = _canonical WHERE location_id   = _existing_id;
    UPDATE public.pos_daily_reports SET location_id = _canonical WHERE location_id   = _existing_id;
    UPDATE public.pos_inventories SET location_id   = _canonical WHERE location_id   = _existing_id;
    UPDATE public.pos_requests SET location_id      = _canonical WHERE location_id   = _existing_id;
    UPDATE public.pos_shortage_reports SET location_id = _canonical WHERE location_id = _existing_id;
    UPDATE public.dry_stock_reports SET location_id  = _canonical WHERE location_id  = _existing_id;
    UPDATE public.pos_classic_optimal_levels SET pos_id = _canonical WHERE pos_id    = _existing_id;
    UPDATE public.pos_dry_optimal_levels SET pos_id     = _canonical WHERE pos_id    = _existing_id;
    UPDATE public.pos_ice_optimal_levels SET pos_id     = _canonical WHERE pos_id    = _existing_id;
    UPDATE public.transfer_orders SET recipient_id  = _canonical WHERE recipient_id  = _existing_id;

    UPDATE public.pos_locations SET id = _canonical WHERE id = _existing_id;
  ELSE
    -- No warehouse exists at all; create the canonical one.
    INSERT INTO public.pos_locations (id, name, address, type, freezer_capacity, display_capacity)
    VALUES (_canonical, 'Mroźnia Centralna', 'Magazyn główny', 'warehouse', 10000, 0);
  END IF;
END $$;

-- 2. Backfill missing 'production' inventory_moves for batches that never made it to the freezer ledger.
INSERT INTO public.inventory_moves (batch_id, to_location, quantity, type, batch_type, created_by, notes, created_at)
SELECT
  b.id,
  '4e26573c-b007-4136-aea4-c2ba110dcda2'::uuid,
  b.quantity,
  'production'::inventory_move_type,
  'full',
  b.produced_by,
  'Backfill: brakujący ruch produkcyjny do mroźni',
  b.created_at
FROM public.production_batches b
LEFT JOIN public.inventory_moves m
  ON m.batch_id = b.id AND m.type = 'production'
WHERE m.id IS NULL
  AND b.quantity > 0;