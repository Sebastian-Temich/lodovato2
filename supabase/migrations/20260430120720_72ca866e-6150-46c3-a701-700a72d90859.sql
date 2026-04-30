-- Backfill: zamówienia, których fizyczna dostawa została potwierdzona przez kierowcę,
-- ale status zamówienia pozostał 'in_route' z powodu starego dwukrokowego flow.

-- B2B orders
UPDATE public.b2b_orders o
SET status = 'delivered', updated_at = now()
WHERE o.status = 'in_route'
  AND EXISTS (
    SELECT 1
    FROM public.transfer_orders t
    JOIN public.delivery_points dp ON dp.transfer_order_id = t.id
    WHERE t.order_id = o.id
      AND t.recipient_type = 'b2b'
      AND dp.status IN ('delivered', 'partial')
  );

-- POS requests
UPDATE public.pos_requests r
SET status = 'delivered'
WHERE r.status = 'in_route'
  AND EXISTS (
    SELECT 1
    FROM public.transfer_orders t
    JOIN public.delivery_points dp ON dp.transfer_order_id = t.id
    WHERE t.order_id = r.id
      AND t.recipient_type = 'pos'
      AND dp.status IN ('delivered', 'partial')
  );

-- Oznacz odpowiadające delivery_points jako odebrane przez klienta
UPDATE public.delivery_points dp
SET recipient_confirmed = true,
    recipient_confirmed_at = COALESCE(recipient_confirmed_at, delivered_at, now())
WHERE dp.status IN ('delivered', 'partial')
  AND dp.recipient_confirmed = false;