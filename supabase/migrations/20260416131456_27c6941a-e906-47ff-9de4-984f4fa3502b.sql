
-- 1. Fix CRITICAL: Restrict point_employees SELECT to admins + POS leaders only
DROP POLICY "Authenticated can read point employees" ON public.point_employees;
CREATE POLICY "Admins and POS leaders can read point employees"
  ON public.point_employees FOR SELECT TO authenticated
  USING (is_admin_or_ceo(auth.uid()) OR is_pos_leader_for_location(auth.uid(), location_id));

-- 2. Restrict inventory_moves SELECT to operational roles
DROP POLICY "Authenticated can read moves" ON public.inventory_moves;
CREATE POLICY "Operational roles can read moves"
  ON public.inventory_moves FOR SELECT TO authenticated
  USING (
    is_admin_or_ceo(auth.uid()) 
    OR has_role(auth.uid(), 'warehouse'::app_role) 
    OR has_role(auth.uid(), 'logistics'::app_role) 
    OR has_role(auth.uid(), 'production_manager'::app_role)
    OR has_role(auth.uid(), 'driver'::app_role)
    OR has_role(auth.uid(), 'pos_leader'::app_role)
  );

-- 3. Fix is_pos_leader_for_location to filter by type = 'pos'
CREATE OR REPLACE FUNCTION public.is_pos_leader_for_location(_user_id uuid, _location_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.pos_locations
    WHERE id = _location_id
      AND leader_id = _user_id
      AND type = 'pos'
  )
$$;
