
DROP POLICY "Clients update submitted orders" ON public.b2b_orders;

CREATE POLICY "Clients update submitted orders"
ON public.b2b_orders
FOR UPDATE
TO authenticated
USING (
  (client_id = auth.uid()) 
  AND (status = ANY (ARRAY['pending'::text, 'submitted'::text]))
)
WITH CHECK (
  (client_id = auth.uid()) 
  AND (status = ANY (ARRAY['pending'::text, 'submitted'::text, 'cancelled'::text]))
);
