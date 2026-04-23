
-- 1. Add batch_type and weight_net_total to inventory_moves
ALTER TABLE public.inventory_moves 
  ADD COLUMN IF NOT EXISTS batch_type text NOT NULL DEFAULT 'full',
  ADD COLUMN IF NOT EXISTS weight_net_total numeric;

-- 2. Create freezer_summary view
-- Aggregates current_stock from Mroźnia location by flavor and batch_type
CREATE OR REPLACE VIEW public.freezer_summary AS
SELECT 
  f.id AS flavor_id,
  f.name AS flavor_name,
  f.color AS flavor_color,
  f.category AS flavor_category,
  COALESCE(SUM(CASE WHEN im.batch_type = 'full' THEN im.quantity ELSE 0 END), 0) AS total_full_qty,
  COALESCE(SUM(CASE WHEN im.batch_type = 'leftover' THEN im.quantity ELSE 0 END), 0) AS total_leftover_qty
FROM public.flavors f
LEFT JOIN public.inventory_moves im ON im.batch_id IN (
  SELECT pb.id FROM public.production_batches pb WHERE pb.flavor_id = f.id
) AND im.type = 'production'
WHERE f.is_active = true
GROUP BY f.id, f.name, f.color, f.category;

-- 3. Allow production_manager to INSERT flavors
CREATE POLICY "Production can add flavors"
ON public.flavors
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'production_manager'::app_role));
