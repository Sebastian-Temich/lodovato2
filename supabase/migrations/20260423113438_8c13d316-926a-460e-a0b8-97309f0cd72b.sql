CREATE OR REPLACE VIEW public.pos_location_summary AS
WITH latest_inv AS (
  SELECT DISTINCT ON (pi.location_id)
    pi.id,
    pi.location_id,
    pi.created_at,
    pi.empty_containers_qty
  FROM public.pos_inventories pi
  ORDER BY pi.location_id, pi.created_at DESC
),
items_agg AS (
  SELECT
    li.location_id,
    li.id AS inventory_id,
    li.created_at AS inventory_at,
    li.empty_containers_qty,
    COALESCE(SUM(CASE WHEN i.section IS NULL THEN i.freezer_units ELSE 0 END), 0)::integer AS snapshot_full_units,
    COALESCE(COUNT(*) FILTER (WHERE (COALESCE(i.display_top_grams, 0) + COALESCE(i.display_bottom_grams, 0)) > 0), 0)::integer AS snapshot_leftover_units
  FROM latest_inv li
  LEFT JOIN public.pos_inventory_items i ON i.inventory_id = li.id
  GROUP BY li.location_id, li.id, li.created_at, li.empty_containers_qty
),
moves_delta AS (
  SELECT
    l.id AS location_id,
    COALESCE(SUM(CASE
      WHEN m.batch_type = 'full' AND m.to_location = l.id THEN m.quantity
      WHEN m.batch_type = 'full' AND m.from_location = l.id THEN -m.quantity
      ELSE 0
    END), 0)::integer AS delta_full,
    COALESCE(SUM(CASE
      WHEN m.batch_type = 'leftover' AND m.to_location = l.id THEN m.quantity
      WHEN m.batch_type = 'leftover' AND m.from_location = l.id THEN -m.quantity
      ELSE 0
    END), 0)::integer AS delta_leftover
  FROM public.pos_locations l
  LEFT JOIN latest_inv li ON li.location_id = l.id
  LEFT JOIN public.inventory_moves m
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
  GREATEST(
    0,
    (l.display_capacity + l.freezer_capacity)
    - (
      GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0))
      + GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0))
      + COALESCE(ia.empty_containers_qty, 0)
    )
  ) AS free_capacity,
  (
    GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0))
    + GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0))
    + COALESCE(ia.empty_containers_qty, 0)
  ) > (l.display_capacity + l.freezer_capacity) AS over_capacity,
  GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0)) AS display_occupied,
  GREATEST(0, l.display_capacity - GREATEST(0, COALESCE(ia.snapshot_leftover_units, 0) + COALESCE(md.delta_leftover, 0))) AS display_free,
  GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0)) + COALESCE(ia.empty_containers_qty, 0) AS freezer_occupied,
  GREATEST(0, l.freezer_capacity - (GREATEST(0, COALESCE(ia.snapshot_full_units, 0) + COALESCE(md.delta_full, 0)) + COALESCE(ia.empty_containers_qty, 0))) AS freezer_free
FROM public.pos_locations l
LEFT JOIN items_agg ia ON ia.location_id = l.id
LEFT JOIN moves_delta md ON md.location_id = l.id
WHERE l.type = 'pos';

CREATE OR REPLACE FUNCTION public.get_pos_live_shortages(_location_id uuid)
RETURNS TABLE (
  shortage_type text,
  reference_key text,
  optimal_qty integer,
  current_qty integer,
  shortage_qty integer,
  inventory_date timestamptz,
  basis text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
WITH latest_inv AS (
  SELECT pi.id, pi.created_at
  FROM public.pos_inventories pi
  WHERE pi.location_id = _location_id
  ORDER BY pi.created_at DESC
  LIMIT 1
),
live_stock AS (
  SELECT
    cs.flavor_id,
    COALESCE(SUM(cs.current_qty), 0)::integer AS freezer_units
  FROM public.current_stock cs
  WHERE cs.location_id = _location_id
    AND COALESCE(cs.current_qty, 0) > 0
  GROUP BY cs.flavor_id
),
display_stock AS (
  SELECT
    pii.flavor_id,
    CASE
      WHEN (COALESCE(pii.display_top_grams, 0) + COALESCE(pii.display_bottom_grams, 0)) > 0 THEN 1
      ELSE 0
    END AS has_display
  FROM public.pos_inventory_items pii
  JOIN latest_inv li ON li.id = pii.inventory_id
),
classics_current AS (
  SELECT
    ic.classic_type::text AS reference_key,
    COALESCE(SUM(ls.freezer_units), 0)::integer AS current_qty
  FROM public.ice_classics ic
  LEFT JOIN live_stock ls ON ls.flavor_id = ic.flavor_id
  GROUP BY ic.classic_type
),
classics_shortages AS (
  SELECT
    'classic'::text AS shortage_type,
    pol.classic_type::text AS reference_key,
    pol.optimal_qty::integer AS optimal_qty,
    COALESCE(cc.current_qty, 0)::integer AS current_qty,
    GREATEST(pol.optimal_qty - COALESCE(cc.current_qty, 0), 0)::integer AS shortage_qty
  FROM public.pos_classic_optimal_levels pol
  LEFT JOIN classics_current cc ON cc.reference_key = pol.classic_type::text
  WHERE pol.pos_id = _location_id
),
category_current AS (
  SELECT
    f.category AS reference_key,
    COALESCE(SUM(ls.freezer_units), 0)::integer
    + COALESCE(SUM(COALESCE(ds.has_display, 0)), 0)::integer AS current_qty
  FROM public.flavors f
  LEFT JOIN live_stock ls ON ls.flavor_id = f.id
  LEFT JOIN display_stock ds ON ds.flavor_id = f.id
  GROUP BY f.category
),
category_shortages AS (
  SELECT
    'category'::text AS shortage_type,
    poi.category::text AS reference_key,
    poi.optimal_qty::integer AS optimal_qty,
    COALESCE(cc.current_qty, 0)::integer AS current_qty,
    GREATEST(poi.optimal_qty - COALESCE(cc.current_qty, 0), 0)::integer AS shortage_qty
  FROM public.pos_ice_optimal_levels poi
  LEFT JOIN category_current cc ON cc.reference_key = poi.category
  WHERE poi.pos_id = _location_id
),
latest_dry_report AS (
  SELECT dsr.id
  FROM public.dry_stock_reports dsr
  WHERE dsr.location_id = _location_id
  ORDER BY dsr.created_at DESC
  LIMIT 1
),
dry_current AS (
  SELECT
    pdi.dry_product_id::text AS reference_key,
    COALESCE(pdi.quantity, 0)::integer AS current_qty
  FROM public.pos_inventory_dry_items pdi
  JOIN latest_inv li ON li.id = pdi.inventory_id
),
dry_report_current AS (
  SELECT
    dsri.product_id::text AS reference_key,
    COALESCE(dsri.current_qty, 0)::integer AS current_qty
  FROM public.dry_stock_report_items dsri
  JOIN latest_dry_report ldr ON ldr.id = dsri.report_id
),
dry_shortages AS (
  SELECT
    'dry'::text AS shortage_type,
    pdol.dry_product_id::text AS reference_key,
    pdol.optimal_qty::integer AS optimal_qty,
    COALESCE(dc.current_qty, drc.current_qty, 0)::integer AS current_qty,
    GREATEST(pdol.optimal_qty - COALESCE(dc.current_qty, drc.current_qty, 0), 0)::integer AS shortage_qty
  FROM public.pos_dry_optimal_levels pdol
  LEFT JOIN dry_current dc ON dc.reference_key = pdol.dry_product_id::text
  LEFT JOIN dry_report_current drc ON drc.reference_key = pdol.dry_product_id::text
  WHERE pdol.pos_id = _location_id
),
all_shortages AS (
  SELECT * FROM classics_shortages
  UNION ALL
  SELECT * FROM category_shortages
  UNION ALL
  SELECT * FROM dry_shortages
)
SELECT
  s.shortage_type,
  s.reference_key,
  s.optimal_qty,
  s.current_qty,
  s.shortage_qty,
  li.created_at AS inventory_date,
  CASE
    WHEN s.shortage_type = 'dry' THEN 'current_operational_stock_with_dry_report_fallback'
    ELSE 'current_operational_stock'
  END AS basis
FROM all_shortages s
LEFT JOIN latest_inv li ON true
WHERE s.shortage_qty > 0
ORDER BY s.shortage_type, s.reference_key;
$$;