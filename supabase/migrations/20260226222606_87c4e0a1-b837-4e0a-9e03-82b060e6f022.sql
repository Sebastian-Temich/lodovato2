ALTER TABLE public.flavors
  ADD COLUMN default_net_weight numeric DEFAULT NULL,
  ADD COLUMN is_returnable_packaging boolean NOT NULL DEFAULT false;