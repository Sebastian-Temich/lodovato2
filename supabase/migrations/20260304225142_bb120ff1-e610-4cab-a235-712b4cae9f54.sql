
-- Fix security definer view warning
CREATE OR REPLACE VIEW public.freezer_summary 
WITH (security_invoker = true) AS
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
