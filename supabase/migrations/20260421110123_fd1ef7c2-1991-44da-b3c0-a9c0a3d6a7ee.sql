CREATE OR REPLACE VIEW public.pos_location_summary
WITH (security_invoker = true) AS
WITH latest_inv AS (
  SELECT DISTINCT ON (location_id)
    id, location_id, created_at, empty_containers_qty
  FROM public.pos_inventories
  ORDER BY location_id, created_at DESC
),
items_agg AS (
  SELECT
    li.location_id,
    li.id AS inventory_id,
    li.created_at AS inventory_at,
    li.empty_containers_qty,
    COALESCE(SUM(CASE WHEN i.section IS NULL THEN i.freezer_units ELSE 0 END), 0)::int AS full_units,
    COALESCE(COUNT(*) FILTER (WHERE (i.display_top_grams + i.display_bottom_grams) > 0), 0)::int AS leftover_units
  FROM latest_inv li
  LEFT JOIN public.pos_inventory_items i ON i.inventory_id = li.id
  GROUP BY li.location_id, li.id, li.created_at, li.empty_containers_qty
)
SELECT
  l.id AS location_id,
  ia.inventory_id,
  ia.inventory_at,
  COALESCE(ia.full_units, 0) AS full_units,
  COALESCE(ia.leftover_units, 0) AS leftover_units,
  COALESCE(ia.empty_containers_qty, 0) AS empty_containers,
  (COALESCE(ia.full_units, 0) + COALESCE(ia.leftover_units, 0)) AS total_with_ice,
  l.display_capacity,
  l.freezer_capacity,
  (l.display_capacity + l.freezer_capacity) AS total_capacity,
  (COALESCE(ia.full_units, 0) + COALESCE(ia.leftover_units, 0) + COALESCE(ia.empty_containers_qty, 0)) AS occupied_capacity,
  GREATEST(0, (l.display_capacity + l.freezer_capacity) - (COALESCE(ia.full_units, 0) + COALESCE(ia.leftover_units, 0) + COALESCE(ia.empty_containers_qty, 0))) AS free_capacity,
  ((COALESCE(ia.full_units, 0) + COALESCE(ia.leftover_units, 0) + COALESCE(ia.empty_containers_qty, 0)) > (l.display_capacity + l.freezer_capacity)) AS over_capacity,
  -- Per-section breakdown
  COALESCE(ia.leftover_units, 0) AS display_occupied,
  GREATEST(0, l.display_capacity - COALESCE(ia.leftover_units, 0)) AS display_free,
  (COALESCE(ia.full_units, 0) + COALESCE(ia.empty_containers_qty, 0)) AS freezer_occupied,
  GREATEST(0, l.freezer_capacity - (COALESCE(ia.full_units, 0) + COALESCE(ia.empty_containers_qty, 0))) AS freezer_free
FROM public.pos_locations l
LEFT JOIN items_agg ia ON ia.location_id = l.id
WHERE l.type = 'pos';