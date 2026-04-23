
-- 1. pos_requests
CREATE TABLE public.pos_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id uuid NOT NULL REFERENCES public.pos_locations(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  status text NOT NULL DEFAULT 'submitted',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.pos_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "POS leader can create own requests" ON public.pos_requests
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() AND is_pos_leader_for_location(auth.uid(), location_id));

CREATE POLICY "POS leader can view own location requests" ON public.pos_requests
  FOR SELECT TO authenticated
  USING (is_pos_leader_for_location(auth.uid(), location_id));

CREATE POLICY "Admin/CEO/Logistics can view all requests" ON public.pos_requests
  FOR SELECT TO authenticated
  USING (is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role));

CREATE POLICY "Admin/CEO/Logistics can update requests" ON public.pos_requests
  FOR UPDATE TO authenticated
  USING (is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role));

-- 2. pos_request_items
CREATE TABLE public.pos_request_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.pos_requests(id) ON DELETE CASCADE,
  flavor_id uuid NOT NULL REFERENCES public.flavors(id),
  quantity integer NOT NULL
);

ALTER TABLE public.pos_request_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "POS leader can create request items" ON public.pos_request_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.pos_requests r
    WHERE r.id = pos_request_items.request_id
      AND r.created_by = auth.uid()
  ));

CREATE POLICY "POS leader can view own request items" ON public.pos_request_items
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.pos_requests r
    WHERE r.id = pos_request_items.request_id
      AND is_pos_leader_for_location(auth.uid(), r.location_id)
  ));

CREATE POLICY "Admin/CEO/Logistics can view all request items" ON public.pos_request_items
  FOR SELECT TO authenticated
  USING (is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role));

-- 3. dry_products
CREATE TABLE public.dry_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  optimal_qty integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dry_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read dry products" ON public.dry_products
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin can manage dry products" ON public.dry_products
  FOR ALL TO authenticated USING (is_admin_or_ceo(auth.uid()));

-- 4. dry_stock_reports
CREATE TABLE public.dry_stock_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id uuid NOT NULL REFERENCES public.pos_locations(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dry_stock_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "POS leader can create dry reports" ON public.dry_stock_reports
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() AND is_pos_leader_for_location(auth.uid(), location_id));

CREATE POLICY "POS leader can view own dry reports" ON public.dry_stock_reports
  FOR SELECT TO authenticated
  USING (is_pos_leader_for_location(auth.uid(), location_id));

CREATE POLICY "Admin/CEO/Logistics can view all dry reports" ON public.dry_stock_reports
  FOR SELECT TO authenticated
  USING (is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role));

-- 5. dry_stock_report_items
CREATE TABLE public.dry_stock_report_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.dry_stock_reports(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.dry_products(id),
  current_qty integer NOT NULL,
  optimal_qty integer NOT NULL,
  shortage_qty integer NOT NULL DEFAULT 0
);

ALTER TABLE public.dry_stock_report_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "POS leader can create dry report items" ON public.dry_stock_report_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.dry_stock_reports r
    WHERE r.id = dry_stock_report_items.report_id
      AND r.created_by = auth.uid()
  ));

CREATE POLICY "POS leader can view own dry report items" ON public.dry_stock_report_items
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.dry_stock_reports r
    WHERE r.id = dry_stock_report_items.report_id
      AND is_pos_leader_for_location(auth.uid(), r.location_id)
  ));

CREATE POLICY "Admin/CEO/Logistics can view all dry report items" ON public.dry_stock_report_items
  FOR SELECT TO authenticated
  USING (is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role));
