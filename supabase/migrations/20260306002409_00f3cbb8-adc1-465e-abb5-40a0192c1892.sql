CREATE POLICY "Warehouse can update order status"
ON public.b2b_orders
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'warehouse'::app_role))
WITH CHECK (has_role(auth.uid(), 'warehouse'::app_role));