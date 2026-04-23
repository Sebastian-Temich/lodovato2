
-- Enable pgcrypto for PIN hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Function to verify employee PIN securely (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.verify_employee_pin(_location_id uuid, _pin text)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _employee record;
BEGIN
  SELECT id, name INTO _employee
  FROM public.point_employees
  WHERE location_id = _location_id
    AND is_active = true
    AND pin_hash = crypt(_pin, pin_hash);

  IF _employee IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN json_build_object('employee_id', _employee.id, 'employee_name', _employee.name);
END;
$$;
