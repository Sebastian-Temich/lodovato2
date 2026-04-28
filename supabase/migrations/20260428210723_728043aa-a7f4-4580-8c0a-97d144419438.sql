CREATE OR REPLACE FUNCTION public.validate_production_move_to_warehouse()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _canonical uuid := '4e26573c-b007-4136-aea4-c2ba110dcda2';
BEGIN
  IF NEW.type = 'production' THEN
    IF NEW.to_location IS NULL OR NEW.to_location <> _canonical THEN
      RAISE EXCEPTION 'PRODUCTION_TARGET_MUST_BE_MROZNIA_CENTRALNA: oczekiwano % a otrzymano %',
        _canonical, NEW.to_location;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.pos_locations
      WHERE id = _canonical AND type = 'warehouse'
    ) THEN
      RAISE EXCEPTION 'MROZNIA_CENTRALNA_MISSING: brak systemowej lokalizacji Mroźnia Centralna (%)', _canonical;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_production_move ON public.inventory_moves;
CREATE TRIGGER trg_validate_production_move
BEFORE INSERT ON public.inventory_moves
FOR EACH ROW
EXECUTE FUNCTION public.validate_production_move_to_warehouse();