-- BUG-002: Drop and recreate current_stock view with batch_type column
DROP VIEW IF EXISTS public.current_stock;

CREATE VIEW public.current_stock AS
WITH moves AS (
  SELECT
    to_location AS location_id,
    batch_id,
    quantity AS qty,
    batch_type
  FROM inventory_moves
  WHERE to_location IS NOT NULL
  UNION ALL
  SELECT
    from_location AS location_id,
    batch_id,
    -quantity AS qty,
    batch_type
  FROM inventory_moves
  WHERE from_location IS NOT NULL
)
SELECT
  m.location_id,
  m.batch_id,
  pb.flavor_id,
  f.name AS flavor_name,
  f.color AS flavor_color,
  pb.production_date,
  pb.batch_number,
  pb.status AS batch_status,
  sum(m.qty) AS current_qty,
  (SELECT im.batch_type FROM inventory_moves im WHERE im.batch_id = m.batch_id ORDER BY im.created_at DESC LIMIT 1) AS batch_type
FROM moves m
JOIN production_batches pb ON pb.id = m.batch_id
JOIN flavors f ON f.id = pb.flavor_id
GROUP BY m.location_id, m.batch_id, pb.flavor_id, f.name, f.color, pb.production_date, pb.batch_number, pb.status
HAVING sum(m.qty) > 0;