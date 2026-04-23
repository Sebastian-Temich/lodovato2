CREATE POLICY "Logistics can create request items"
ON public.pos_request_items FOR INSERT TO authenticated
WITH CHECK (has_role(auth.uid(), 'logistics'::app_role));