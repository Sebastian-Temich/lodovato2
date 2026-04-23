CREATE OR REPLACE FUNCTION public.deactivate_reservations_on_order_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IN ('delivered', 'partial', 'rejected') 
     AND OLD.status NOT IN ('delivered', 'partial', 'rejected') THEN
    UPDATE public.b2b_reservations
    SET is_active = false
    WHERE order_id = NEW.id AND is_active = true;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_deactivate_reservations
AFTER UPDATE ON public.b2b_orders
FOR EACH ROW EXECUTE FUNCTION public.deactivate_reservations_on_order_status();