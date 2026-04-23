
CREATE OR REPLACE FUNCTION public.to_date_immutable(ts timestamp with time zone)
RETURNS date
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$ SELECT ts::date; $$;
