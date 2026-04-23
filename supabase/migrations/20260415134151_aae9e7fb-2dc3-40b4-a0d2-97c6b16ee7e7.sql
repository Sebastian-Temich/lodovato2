-- BUG-015 FIX: Add b2b_client role to inventory_moves INSERT policy
DROP POLICY "Operational roles can insert moves" ON public.inventory_moves;

CREATE POLICY "Operational roles can insert moves"
ON public.inventory_moves
FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'production_manager'::app_role)
  OR has_role(auth.uid(), 'warehouse'::app_role)
  OR has_role(auth.uid(), 'driver'::app_role)
  OR has_role(auth.uid(), 'pos_leader'::app_role)
  OR has_role(auth.uid(), 'logistics'::app_role)
  OR has_role(auth.uid(), 'b2b_client'::app_role)
  OR is_admin_or_ceo(auth.uid())
);