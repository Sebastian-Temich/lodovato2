
ALTER TABLE public.b2b_orders ADD CONSTRAINT b2b_orders_status_check 
CHECK (status = ANY (ARRAY['submitted', 'accepted', 'ready_for_dispatch', 'in_route', 'delivered', 'partial', 'cancelled', 'rejected']));
