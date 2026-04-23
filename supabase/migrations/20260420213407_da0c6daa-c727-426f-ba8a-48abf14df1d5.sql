CREATE UNIQUE INDEX IF NOT EXISTS flavors_name_lower_unique ON public.flavors (LOWER(name));
CREATE UNIQUE INDEX IF NOT EXISTS flavors_slug_unique ON public.flavors (slug);