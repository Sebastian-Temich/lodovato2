
-- 1. Add columns to pos_locations
ALTER TABLE public.pos_locations 
  ADD COLUMN IF NOT EXISTS has_display_case boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_pos_freezer boolean NOT NULL DEFAULT false;

-- 2. Create classic_type enum
DO $$ BEGIN
  CREATE TYPE public.classic_type AS ENUM ('cream', 'chocolate', 'strawberry');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. ice_classics - mapping flavors to classic types
CREATE TABLE public.ice_classics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  flavor_id uuid NOT NULL REFERENCES public.flavors(id) ON DELETE CASCADE,
  classic_type classic_type NOT NULL,
  UNIQUE(flavor_id)
);
ALTER TABLE public.ice_classics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read ice_classics" ON public.ice_classics FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can manage ice_classics" ON public.ice_classics FOR ALL TO authenticated USING (is_admin_or_ceo(auth.uid())) WITH CHECK (is_admin_or_ceo(auth.uid()));

-- 4. pos_ice_optimal_levels - optimal qty per category per POS
CREATE TABLE public.pos_ice_optimal_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pos_id uuid NOT NULL REFERENCES public.pos_locations(id) ON DELETE CASCADE,
  category text NOT NULL,
  optimal_qty integer NOT NULL DEFAULT 0,
  UNIQUE(pos_id, category)
);
ALTER TABLE public.pos_ice_optimal_levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read pos_ice_optimal_levels" ON public.pos_ice_optimal_levels FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can manage pos_ice_optimal_levels" ON public.pos_ice_optimal_levels FOR ALL TO authenticated USING (is_admin_or_ceo(auth.uid())) WITH CHECK (is_admin_or_ceo(auth.uid()));

-- 5. pos_classic_optimal_levels - optimal qty per classic type per POS
CREATE TABLE public.pos_classic_optimal_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pos_id uuid NOT NULL REFERENCES public.pos_locations(id) ON DELETE CASCADE,
  classic_type classic_type NOT NULL,
  optimal_qty integer NOT NULL DEFAULT 0,
  UNIQUE(pos_id, classic_type)
);
ALTER TABLE public.pos_classic_optimal_levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read pos_classic_optimal_levels" ON public.pos_classic_optimal_levels FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can manage pos_classic_optimal_levels" ON public.pos_classic_optimal_levels FOR ALL TO authenticated USING (is_admin_or_ceo(auth.uid())) WITH CHECK (is_admin_or_ceo(auth.uid()));

-- 6. pos_dry_optimal_levels - per-POS optimal qty for dry products
CREATE TABLE public.pos_dry_optimal_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pos_id uuid NOT NULL REFERENCES public.pos_locations(id) ON DELETE CASCADE,
  dry_product_id uuid NOT NULL REFERENCES public.dry_products(id) ON DELETE CASCADE,
  optimal_qty integer NOT NULL DEFAULT 0,
  UNIQUE(pos_id, dry_product_id)
);
ALTER TABLE public.pos_dry_optimal_levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read pos_dry_optimal_levels" ON public.pos_dry_optimal_levels FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can manage pos_dry_optimal_levels" ON public.pos_dry_optimal_levels FOR ALL TO authenticated USING (is_admin_or_ceo(auth.uid())) WITH CHECK (is_admin_or_ceo(auth.uid()));

-- 7. pos_inventories - inventory header
CREATE TABLE public.pos_inventories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id uuid NOT NULL REFERENCES public.pos_locations(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pos_inventories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "POS leader can create inventories" ON public.pos_inventories FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid() AND is_pos_leader_for_location(auth.uid(), location_id));
CREATE POLICY "POS leader can view own inventories" ON public.pos_inventories FOR SELECT TO authenticated USING (is_pos_leader_for_location(auth.uid(), location_id));
CREATE POLICY "Admin/Logistics can view all inventories" ON public.pos_inventories FOR SELECT TO authenticated USING (is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role));

-- 8. pos_inventory_items - ice cream inventory items
CREATE TABLE public.pos_inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id uuid NOT NULL REFERENCES public.pos_inventories(id) ON DELETE CASCADE,
  flavor_id uuid NOT NULL REFERENCES public.flavors(id) ON DELETE CASCADE,
  section text NOT NULL DEFAULT 'pos_freezer',
  quantity integer NOT NULL DEFAULT 0
);
ALTER TABLE public.pos_inventory_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "POS leader can create inventory items" ON public.pos_inventory_items FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM pos_inventories i WHERE i.id = pos_inventory_items.inventory_id AND i.created_by = auth.uid()));
CREATE POLICY "POS leader can view own inventory items" ON public.pos_inventory_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM pos_inventories i WHERE i.id = pos_inventory_items.inventory_id AND is_pos_leader_for_location(auth.uid(), i.location_id)));
CREATE POLICY "Admin/Logistics can view all inventory items" ON public.pos_inventory_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM pos_inventories i WHERE i.id = pos_inventory_items.inventory_id AND (is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role))));

-- 9. pos_inventory_dry_items - dry product inventory items
CREATE TABLE public.pos_inventory_dry_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id uuid NOT NULL REFERENCES public.pos_inventories(id) ON DELETE CASCADE,
  dry_product_id uuid NOT NULL REFERENCES public.dry_products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 0
);
ALTER TABLE public.pos_inventory_dry_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "POS leader can create dry inventory items" ON public.pos_inventory_dry_items FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM pos_inventories i WHERE i.id = pos_inventory_dry_items.inventory_id AND i.created_by = auth.uid()));
CREATE POLICY "POS leader can view own dry inventory items" ON public.pos_inventory_dry_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM pos_inventories i WHERE i.id = pos_inventory_dry_items.inventory_id AND is_pos_leader_for_location(auth.uid(), i.location_id)));
CREATE POLICY "Admin/Logistics can view all dry inventory items" ON public.pos_inventory_dry_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM pos_inventories i WHERE i.id = pos_inventory_dry_items.inventory_id AND (is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role))));

-- 10. pos_shortage_results - computed shortage results
CREATE TABLE public.pos_shortage_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id uuid NOT NULL REFERENCES public.pos_inventories(id) ON DELETE CASCADE,
  shortage_type text NOT NULL, -- 'classic', 'category', 'dry'
  reference_key text NOT NULL, -- classic_type or category name or dry_product_id
  optimal_qty integer NOT NULL DEFAULT 0,
  current_qty integer NOT NULL DEFAULT 0,
  shortage_qty integer NOT NULL DEFAULT 0
);
ALTER TABLE public.pos_shortage_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "POS leader can create shortage results" ON public.pos_shortage_results FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM pos_inventories i WHERE i.id = pos_shortage_results.inventory_id AND i.created_by = auth.uid()));
CREATE POLICY "POS leader can view own shortage results" ON public.pos_shortage_results FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM pos_inventories i WHERE i.id = pos_shortage_results.inventory_id AND is_pos_leader_for_location(auth.uid(), i.location_id)));
CREATE POLICY "Admin/Logistics can view all shortage results" ON public.pos_shortage_results FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM pos_inventories i WHERE i.id = pos_shortage_results.inventory_id AND (is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role))));

-- 11. pos_request_shortage_items - shortage-based request items (category/classic, not flavor)
CREATE TABLE public.pos_request_shortage_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.pos_requests(id) ON DELETE CASCADE,
  shortage_type text NOT NULL,
  reference_key text NOT NULL,
  quantity integer NOT NULL DEFAULT 0
);
ALTER TABLE public.pos_request_shortage_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "POS leader can create request shortage items" ON public.pos_request_shortage_items FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM pos_requests r WHERE r.id = pos_request_shortage_items.request_id AND r.created_by = auth.uid()));
CREATE POLICY "POS leader can view own request shortage items" ON public.pos_request_shortage_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM pos_requests r WHERE r.id = pos_request_shortage_items.request_id AND is_pos_leader_for_location(auth.uid(), r.location_id)));
CREATE POLICY "Admin/Logistics can view all request shortage items" ON public.pos_request_shortage_items FOR SELECT TO authenticated USING (is_admin_or_ceo(auth.uid()) OR has_role(auth.uid(), 'logistics'::app_role));
