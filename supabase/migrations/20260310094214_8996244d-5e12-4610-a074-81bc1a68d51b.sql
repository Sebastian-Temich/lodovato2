CREATE OR REPLACE VIEW public.freezer_summary 
WITH (security_invoker = true) AS
WITH moves AS (
  SELECT batch_id, batch_type, quantity AS qty
  FROM public.inventory_moves
  WHERE to_location = '4e26573c-b007-4136-aea4-c2ba110dcda2'
  UNION ALL
  SELECT batch_id, batch_type, -quantity AS qty
  FROM public.inventory_moves
  WHERE from_location = '4e26573c-b007-4136-aea4-c2ba110dcda2'
)
SELECT
  f.id AS flavor_id,
  f.name AS flavor_name,
  f.color AS flavor_color,
  f.category AS flavor_category,
  COALESCE(SUM(CASE WHEN m.batch_type = 'full' THEN m.qty ELSE 0 END), 0) AS total_full_qty,
  COALESCE(SUM(CASE WHEN m.batch_type = 'leftover' THEN m.qty ELSE 0 END), 0) AS total_leftover_qty
FROM public.flavors f
LEFT JOIN public.production_batches pb ON pb.flavor_id = f.id
LEFT JOIN moves m ON m.batch_id = pb.id
WHERE f.is_active = true
GROUP BY f.id, f.name, f.color, f.category;