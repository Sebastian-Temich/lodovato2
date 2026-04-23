
-- Fix: use immutable function for date casting in unique index
CREATE OR REPLACE FUNCTION public.to_date_immutable(ts timestamp with time zone)
RETURNS date
LANGUAGE sql
IMMUTABLE
AS $$ SELECT ts::date; $$;

-- Now create the unique index using the immutable function
CREATE UNIQUE INDEX idx_unique_flavor_per_day 
ON public.production_batches (flavor_id, public.to_date_immutable(production_date));
