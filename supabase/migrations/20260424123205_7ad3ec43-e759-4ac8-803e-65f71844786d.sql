-- Update handle_new_user to also create an admin alert about pending role assignment
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _name text;
BEGIN
  _name := COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1));

  -- Create profile (idempotent)
  INSERT INTO public.profiles (user_id, name, email)
  VALUES (NEW.id, _name, NEW.email)
  ON CONFLICT (user_id) DO NOTHING;

  -- Notify administrators about the new pending registration
  INSERT INTO public.alerts (type, message, location)
  VALUES (
    'warning',
    'Nowa rejestracja: ' || _name || ' (' || NEW.email || ') — wymaga przypisania roli',
    'System'
  );

  RETURN NEW;
END;
$function$;

-- Ensure the trigger exists on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();