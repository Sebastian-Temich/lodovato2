
-- 1. Create b2b_reservations table
CREATE TABLE public.b2b_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.b2b_orders(id) ON DELETE CASCADE,
  flavor_id uuid NOT NULL REFERENCES public.flavors(id),
  quantity integer NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Enable RLS
ALTER TABLE public.b2b_reservations ENABLE ROW LEVEL SECURITY;

-- 3. RLS: Clients can view own reservations (through order ownership)
CREATE POLICY "Clients view own reservations"
ON public.b2b_reservations FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.b2b_orders o
    WHERE o.id = b2b_reservations.order_id AND o.client_id = auth.uid()
  )
);

-- 4. RLS: Clients can insert reservations (through order ownership)
CREATE POLICY "Clients create reservations"
ON public.b2b_reservations FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.b2b_orders o
    WHERE o.id = b2b_reservations.order_id AND o.client_id = auth.uid()
  )
);

-- 5. RLS: Clients can update own reservations (for cancel/deactivate)
CREATE POLICY "Clients update own reservations"
ON public.b2b_reservations FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.b2b_orders o
    WHERE o.id = b2b_reservations.order_id AND o.client_id = auth.uid()
  )
);

-- 6. RLS: Admin/CEO/Logistics can do everything
CREATE POLICY "Admins manage reservations"
ON public.b2b_reservations FOR ALL
TO authenticated
USING (
  is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role)
);

-- 7. Update b2b_orders default status
ALTER TABLE public.b2b_orders ALTER COLUMN status SET DEFAULT 'submitted';

-- 8. Update RLS policy for client cancel (submitted OR pending)
DROP POLICY IF EXISTS "Clients update pending orders" ON public.b2b_orders;
CREATE POLICY "Clients update submitted orders"
ON public.b2b_orders FOR UPDATE
TO authenticated
USING (
  client_id = auth.uid() AND status IN ('pending', 'submitted')
);
