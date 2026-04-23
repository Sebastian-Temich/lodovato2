CREATE POLICY "Production can update own production moves"
ON public.inventory_moves
FOR UPDATE
TO authenticated
USING (
  type = 'production'
  AND created_by = auth.uid()
  AND has_role(auth.uid(), 'production_manager'::app_role)
);