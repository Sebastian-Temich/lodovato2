
-- BUG-005: Add 'cancelled' to deactivate_reservations trigger
CREATE OR REPLACE FUNCTION public.deactivate_reservations_on_order_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IN ('delivered', 'partial', 'rejected', 'cancelled') 
     AND OLD.status NOT IN ('delivered', 'partial', 'rejected', 'cancelled') THEN
    UPDATE public.b2b_reservations
    SET is_active = false
    WHERE order_id = NEW.id AND is_active = true;
  END IF;
  RETURN NEW;
END;
$function$;

-- BUG-014: Fix current_stock view to use production move batch_type
DROP VIEW IF EXISTS public.current_stock;
CREATE VIEW public.current_stock AS
SELECT
  m.batch_id,
  pb.batch_number,
  pb.flavor_id,
  f.name AS flavor_name,
  f.color AS flavor_color,
  pb.status AS batch_status,
  pb.production_date,
  im_loc.location_id,
  im_loc.current_qty,
  COALESCE(
    (SELECT im_prod.batch_type 
     FROM public.inventory_moves im_prod 
     WHERE im_prod.batch_id = m.batch_id AND im_prod.type = 'production' 
     ORDER BY im_prod.created_at ASC LIMIT 1),
    'full'
  ) AS batch_type
FROM (
  SELECT 
    batch_id,
    to_location AS location_id,
    SUM(CASE WHEN to_location IS NOT NULL THEN quantity ELSE 0 END) 
    - COALESCE((SELECT SUM(quantity) FROM public.inventory_moves im2 WHERE im2.batch_id = im.batch_id AND im2.from_location = im.to_location), 0) AS current_qty
  FROM public.inventory_moves im
  WHERE to_location IS NOT NULL
  GROUP BY batch_id, to_location
) im_loc
JOIN (SELECT DISTINCT batch_id FROM public.inventory_moves) m ON m.batch_id = im_loc.batch_id
JOIN public.production_batches pb ON pb.id = m.batch_id
JOIN public.flavors f ON f.id = pb.flavor_id
WHERE im_loc.current_qty > 0;
