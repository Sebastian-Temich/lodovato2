ALTER TABLE public.transfer_orders
  DROP CONSTRAINT IF EXISTS transfer_orders_recipient_id_fkey;

ALTER TABLE public.transfer_orders
  ADD CONSTRAINT transfer_orders_recipient_id_fkey
  FOREIGN KEY (recipient_id) REFERENCES public.pos_locations(id);