
-- BUG-019: Add dispatch and delivery to inventory_move_type enum
ALTER TYPE public.inventory_move_type ADD VALUE IF NOT EXISTS 'dispatch';
ALTER TYPE public.inventory_move_type ADD VALUE IF NOT EXISTS 'delivery';

-- BUG-018: Update deactivate_reservations function to include 'in_route'
CREATE OR REPLACE FUNCTION public.deactivate_reservations_on_order_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('delivered', 'partial', 'rejected', 'cancelled', 'in_route') 
     AND OLD.status NOT IN ('delivered', 'partial', 'rejected', 'cancelled', 'in_route') THEN
    UPDATE public.b2b_reservations
    SET is_active = false
    WHERE order_id = NEW.id AND is_active = true;
  END IF;
  RETURN NEW;
END;
$$;

-- BUG-018: Create trigger on b2b_orders (was missing)
DROP TRIGGER IF EXISTS trg_deactivate_reservations ON public.b2b_orders;
CREATE TRIGGER trg_deactivate_reservations
  AFTER UPDATE ON public.b2b_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.deactivate_reservations_on_order_status();

-- BUG-017: Create safe_dispatch_move RPC with atomic stock check
CREATE OR REPLACE FUNCTION public.safe_dispatch_move(
  _batch_id uuid,
  _from_location uuid,
  _to_location uuid,
  _quantity integer,
  _type text,
  _batch_type text DEFAULT 'full',
  _notes text DEFAULT NULL,
  _created_by uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _available integer;
  _move_id uuid;
BEGIN
  -- Compute available qty for this batch at from_location using inventory_moves ledger
  SELECT COALESCE(SUM(
    CASE
      WHEN to_location = _from_location THEN quantity
      WHEN from_location = _from_location THEN -quantity
      ELSE 0
    END
  ), 0)
  INTO _available
  FROM public.inventory_moves
  WHERE batch_id = _batch_id
    AND (to_location = _from_location OR from_location = _from_location)
  FOR UPDATE;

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
$$;

-- BUG-026: Add order_id to transfer_orders for precise matching
ALTER TABLE public.transfer_orders ADD COLUMN IF NOT EXISTS order_id uuid;
