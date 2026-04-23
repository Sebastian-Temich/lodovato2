-- Allow warehouse role to read b2b_orders for demand planning
CREATE POLICY "Warehouse can view orders"
ON public.b2b_orders
FOR SELECT
USING (has_role(auth.uid(), 'warehouse'::app_role));

-- Allow warehouse role to read b2b_order_items for demand planning
CREATE POLICY "Warehouse can view order items"
ON public.b2b_order_items
FOR SELECT
USING (has_role(auth.uid(), 'warehouse'::app_role));