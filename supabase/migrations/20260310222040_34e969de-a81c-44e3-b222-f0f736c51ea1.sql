DROP VIEW IF EXISTS public.freezer_summary;

CREATE VIEW public.freezer_summary 
WITH (security_invoker = true) AS
WITH batch_type_map AS (
  SELECT DISTINCT batch_id, batch_type
  FROM public.inventory_moves
  WHERE type = 'production'
    AND to_location = '4e26573c-b007-4136-aea4-c2ba110dcda2'
),
moves AS (
  SELECT batch_id, quantity AS qty
  FROM public.inventory_moves
  WHERE to_location = '4e26573c-b007-4136-aea4-c2ba110dcda2'
  UNION ALL
  SELECT batch_id, -quantity AS qty
  FROM public.inventory_moves
  WHERE from_location = '4e26573c-b007-4136-aea4-c2ba110dcda2'
),
batch_net AS (
  SELECT batch_id, SUM(qty) AS net
  FROM moves
  GROUP BY batch_id
  HAVING SUM(qty) > 0
)
SELECT
  f.id AS flavor_id,
  f.name AS flavor_name,
  f.color AS flavor_color,
  f.category AS flavor_category,
  COALESCE(SUM(CASE WHEN COALESCE(bt.batch_type, 'full') = 'full' THEN bn.net ELSE 0 END), 0)::bigint AS total_full_qty,
  COALESCE(SUM(CASE WHEN bt.batch_type = 'leftover' THEN bn.net ELSE 0 END), 0)::bigint AS total_leftover_qty
FROM public.flavors f
LEFT JOIN public.production_batches pb ON pb.flavor_id = f.id
LEFT JOIN batch_net bn ON bn.batch_id = pb.id
LEFT JOIN batch_type_map bt ON bt.batch_id = pb.id
WHERE f.is_active = true
GROUP BY f.id, f.name, f.color, f.category;