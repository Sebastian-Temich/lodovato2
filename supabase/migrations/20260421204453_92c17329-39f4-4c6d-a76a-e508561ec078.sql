CREATE OR REPLACE VIEW public.pos_location_summary AS
WITH latest_inv AS (
  SELECT DISTINCT ON (pos_inventories.location_id)
    pos_inventories.id,
    pos_inventories.location_id,
    pos_inventories.created_at,
    pos_inventories.empty_containers_qty
  FROM pos_inventories
  ORDER BY pos_inventories.location_id, pos_inventories.created_at DESC
),
items_agg AS (
  SELECT
    li.location_id,
    li.id AS inventory_id,
    li.created_at AS inventory_at,
    li.empty_containers_qty,
    COALESCE(SUM(CASE WHEN i.section IS NULL THEN i.freezer_units ELSE 0 END), 0)::integer AS snapshot_full_units,
    COALESCE(COUNT(*) FILTER (WHERE (i.display_top_grams + i.display_bottom_grams) > 0::numeric), 0)::integer AS snapshot_leftover_units
  FROM latest_inv li
  LEFT JOIN pos_inventory_items i ON i.inventory_id = li.id
  GROUP BY li.location_id, li.id, li.created_at, li.empty_containers_qty
),
moves_delta AS (
  -- Delta po ostatniej inwentaryzacji (lub wszystkie ruchy gdy brak inwentaryzacji)
  SELECT
    l.id AS location_id,
    COALESCE(SUM(
      CASE
        WHEN m.batch_type = 'full' AND m.to_location = l.id THEN m.quantity
        WHEN m.batch_type = 'full' AND m.from_location = l.id THEN -m.quantity
        ELSE 0
      END
    ), 0)::integer AS delta_full,
    COALESCE(SUM(
      CASE
        WHEN m.batch_type = 'leftover' AND m.to_location = l.id THEN m.quantity
        WHEN m.batch_type = 'leftover' AND m.from_location = l.id THEN -m.quantity
        ELSE 0
      END
    ), 0)::integer AS delta_leftover
  FROM pos_locations l
  LEFT JOIN latest_inv li ON li.location_id = l.id
  LEFT JOIN inventory_moves m
    ON (m.to_location = l.id OR m.from_location = l.id)
    AND (li.created_at IS NULL OR m.created_at > li.created_at)
  WHERE l.type = 'pos'
  GROUP BY l.id
)
SELECT
  l.id AS location_id,
  ia.inventory_id,
  ia.inventory_at,
  GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0)) AS full_units,
  GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0)) AS leftover_units,
  COALESCE(ia.empty_containers_qty, 0) AS empty_containers,
  GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0))
    + GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0)) AS total_with_ice,
  l.display_capacity,
  l.freezer_capacity,
  l.display_capacity + l.freezer_capacity AS total_capacity,
  GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0))
    + GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0))
    + COALESCE(ia.empty_containers_qty, 0) AS occupied_capacity,
  GREATEST(0, l.display_capacity + l.freezer_capacity - (
    GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0))
    + GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0))
    + COALESCE(ia.empty_containers_qty, 0)
  )) AS free_capacity,
  (GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0))
    + GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0))
    + COALESCE(ia.empty_containers_qty, 0)) > (l.display_capacity + l.freezer_capacity) AS over_capacity,
  GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0)) AS display_occupied,
  GREATEST(0, l.display_capacity - GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0))) AS display_free,
  GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0)) + COALESCE(ia.empty_containers_qty, 0) AS freezer_occupied,
  GREATEST(0, l.freezer_capacity - (GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0)) + COALESCE(ia.empty_containers_qty, 0))) AS freezer_free
FROM pos_locations l
LEFT JOIN items_agg ia ON ia.location_id = l.id
LEFT JOIN moves_delta md ON md.location_id = l.id
WHERE l.type = 'pos';