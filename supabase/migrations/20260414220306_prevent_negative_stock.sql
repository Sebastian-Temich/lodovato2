-- Ograniczenie pozwalające upewnić się, że bieżący stock nigdy nie spadnie poniżej zera

CREATE OR REPLACE FUNCTION check_negative_stock()
RETURNS TRIGGER AS $$
DECLARE
  current_qty int;
BEGIN
  -- We only care when stock is being removed from a location (from_location is not null)
  IF NEW.from_location IS NOT NULL THEN
     SELECT COALESCE(SUM(qty), 0) INTO current_qty
     FROM (
        SELECT quantity AS qty FROM inventory_moves
        WHERE batch_id = NEW.batch_id AND to_location = NEW.from_location
        UNION ALL
        SELECT -quantity AS qty FROM inventory_moves
        WHERE batch_id = NEW.batch_id AND from_location = NEW.from_location
     ) t;

     IF current_qty < 0 THEN
        RAISE EXCEPTION 'Niewystarczający stan magazynowy (Partia: %, Lokalizacja: %)', NEW.batch_id, NEW.from_location;
     END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS block_negative_stock ON public.inventory_moves;
CREATE TRIGGER block_negative_stock
AFTER INSERT OR UPDATE ON public.inventory_moves
FOR EACH ROW EXECUTE FUNCTION check_negative_stock();
