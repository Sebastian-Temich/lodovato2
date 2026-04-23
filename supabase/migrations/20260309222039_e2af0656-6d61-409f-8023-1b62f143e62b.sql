ALTER TABLE public.transfer_orders DROP CONSTRAINT transfer_orders_recipient_type_check;
ALTER TABLE public.transfer_orders ADD CONSTRAINT transfer_orders_recipient_type_check 
  CHECK (recipient_type = ANY (ARRAY['driver','pos','truck','dry_storage','warehouse','b2b']));