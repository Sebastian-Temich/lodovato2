
-- Add columns to delivery_points
ALTER TABLE public.delivery_points 
  ADD COLUMN IF NOT EXISTS recipient_confirmed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS recipient_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS transfer_order_id uuid REFERENCES public.transfer_orders(id);

-- Create helper function to check if user is b2b_client for a location
CREATE OR REPLACE FUNCTION public.is_b2b_client_for_location(_user_id uuid, _location_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.pos_locations
    WHERE id = _location_id
      AND leader_id = _user_id
      AND type = 'b2b'
  )
$$;

-- RLS: POS leader can SELECT delivery_points for their location
CREATE POLICY "POS leader can view location deliveries"
ON public.delivery_points
FOR SELECT
TO authenticated
USING (
  is_pos_leader_for_location(auth.uid(), location_id)
);

-- RLS: POS leader can UPDATE delivery_points for their location (recipient_confirmed)
CREATE POLICY "POS leader can confirm delivery receipt"
ON public.delivery_points
FOR UPDATE
TO authenticated
USING (
  is_pos_leader_for_location(auth.uid(), location_id)
);

-- RLS: B2B client can SELECT delivery_points for their location
CREATE POLICY "B2B client can view location deliveries"
ON public.delivery_points
FOR SELECT
TO authenticated
USING (
  is_b2b_client_for_location(auth.uid(), location_id)
);

-- RLS: B2B client can UPDATE delivery_points for their location (recipient_confirmed)
CREATE POLICY "B2B client can confirm delivery receipt"
ON public.delivery_points
FOR UPDATE
TO authenticated
USING (
  is_b2b_client_for_location(auth.uid(), location_id)
);

-- Also allow POS/B2B to read delivery_items for their deliveries
CREATE POLICY "POS/B2B can read delivery items"
ON public.delivery_items
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM delivery_points dp
    WHERE dp.id = delivery_items.delivery_point_id
      AND (
        is_pos_leader_for_location(auth.uid(), dp.location_id)
        OR is_b2b_client_for_location(auth.uid(), dp.location_id)
      )
  )
);
