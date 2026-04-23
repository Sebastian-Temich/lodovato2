CREATE OR REPLACE FUNCTION public.get_b2b_availability()
RETURNS TABLE (
  flavor_id uuid,
  freezer_qty bigint,
  visible_qty integer,
  reserved_qty bigint,
  available_qty bigint
)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT
    f.id,
    COALESCE(fs.total_full_qty, 0)::bigint                       AS freezer_qty,
    f.b2b_visible_qty,
    COALESCE(r.reserved, 0)::bigint                              AS reserved_qty,
    GREATEST(0, LEAST(f.b2b_visible_qty, COALESCE(fs.total_full_qty, 0))
                - COALESCE(r.reserved, 0))::bigint               AS available_qty
  FROM flavors f
  LEFT JOIN freezer_summary fs ON fs.flavor_id = f.id
  LEFT JOIN (
    SELECT flavor_id, SUM(quantity) AS reserved
    FROM b2b_reservations
    WHERE is_active = true
    GROUP BY flavor_id
  ) r ON r.flavor_id = f.id
  WHERE f.is_active = true AND f.is_b2b_available = true;
$$;

GRANT EXECUTE ON FUNCTION public.get_b2b_availability() TO authenticated;