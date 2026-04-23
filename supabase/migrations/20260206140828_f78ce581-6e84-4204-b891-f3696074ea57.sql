
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('ceo', 'admin', 'production_manager', 'warehouse', 'driver', 'pos_leader', 'b2b_client');

-- ============ BASE TABLES ============

-- 1. User profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. User roles (separate table for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  assigned_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- 3. Flavors (ice cream products)
CREATE TABLE public.flavors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Klasyczne',
  color TEXT NOT NULL DEFAULT '#FEF3C7',
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_b2b_available BOOLEAN NOT NULL DEFAULT false,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. POS Locations
CREATE TABLE public.pos_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  leader_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Production batches
CREATE TABLE public.production_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_number TEXT NOT NULL UNIQUE,
  flavor_id UUID REFERENCES public.flavors(id) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  production_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  produced_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Location stocks (per location per flavor)
CREATE TABLE public.location_stocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES public.pos_locations(id) ON DELETE CASCADE NOT NULL,
  flavor_id UUID REFERENCES public.flavors(id) ON DELETE CASCADE NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (location_id, flavor_id)
);

-- 7. Transfer orders (warehouse -> driver/pos)
CREATE TABLE public.transfer_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_type TEXT NOT NULL CHECK (recipient_type IN ('driver', 'pos')),
  recipient_id UUID REFERENCES auth.users(id),
  recipient_name TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Transfer order items
CREATE TABLE public.transfer_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_order_id UUID REFERENCES public.transfer_orders(id) ON DELETE CASCADE NOT NULL,
  batch_id UUID REFERENCES public.production_batches(id) NOT NULL,
  flavor_name TEXT NOT NULL,
  quantity INTEGER NOT NULL
);

-- 9. Delivery points (driver routes)
CREATE TABLE public.delivery_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID REFERENCES auth.users(id) NOT NULL,
  location_id UUID REFERENCES public.pos_locations(id),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivered')),
  delivered_at TIMESTAMPTZ,
  signature_data TEXT,
  delivery_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Delivery items
CREATE TABLE public.delivery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_point_id UUID REFERENCES public.delivery_points(id) ON DELETE CASCADE NOT NULL,
  flavor_id UUID REFERENCES public.flavors(id) NOT NULL,
  quantity INTEGER NOT NULL
);

-- 11. B2B Orders
CREATE TABLE public.b2b_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES auth.users(id) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'delivered')),
  delivery_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. B2B Order Items
CREATE TABLE public.b2b_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.b2b_orders(id) ON DELETE CASCADE NOT NULL,
  flavor_id UUID REFERENCES public.flavors(id) NOT NULL,
  quantity INTEGER NOT NULL,
  price NUMERIC(10,2) NOT NULL DEFAULT 0
);

-- 13. System alerts
CREATE TABLE public.alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('error', 'warning', 'info')),
  message TEXT NOT NULL,
  location TEXT NOT NULL,
  is_resolved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. POS daily reports
CREATE TABLE public.pos_daily_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES public.pos_locations(id) NOT NULL,
  reported_by UUID REFERENCES auth.users(id) NOT NULL,
  report_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_sales NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (location_id, report_date)
);

-- 15. POS shortage reports
CREATE TABLE public.pos_shortage_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES public.pos_locations(id) NOT NULL,
  flavor_id UUID REFERENCES public.flavors(id) NOT NULL,
  system_quantity INTEGER NOT NULL,
  actual_quantity INTEGER NOT NULL,
  reported_by UUID REFERENCES auth.users(id) NOT NULL,
  report_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ ENABLE RLS ============
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flavors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.location_stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transfer_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transfer_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.b2b_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_daily_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_shortage_reports ENABLE ROW LEVEL SECURITY;

-- ============ SECURITY HELPER FUNCTIONS ============

-- Check if user has a specific role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Check if user is admin or CEO
CREATE OR REPLACE FUNCTION public.is_admin_or_ceo(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'ceo')
  )
$$;

-- Check if user is POS leader for a specific location
CREATE OR REPLACE FUNCTION public.is_pos_leader_for_location(_user_id UUID, _location_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.pos_locations
    WHERE id = _location_id
      AND leader_id = _user_id
  )
$$;

-- ============ RLS POLICIES ============

-- PROFILES
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.is_admin_or_ceo(auth.uid()));
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all profiles" ON public.profiles
  FOR ALL USING (public.is_admin_or_ceo(auth.uid()));

-- USER ROLES
CREATE POLICY "Users can view own role" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all roles" ON public.user_roles
  FOR ALL USING (public.is_admin_or_ceo(auth.uid()));

-- FLAVORS
CREATE POLICY "Authenticated can read flavors" ON public.flavors
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage flavors" ON public.flavors
  FOR INSERT TO authenticated WITH CHECK (public.is_admin_or_ceo(auth.uid()));
CREATE POLICY "Admins can update flavors" ON public.flavors
  FOR UPDATE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));
CREATE POLICY "Admins can delete flavors" ON public.flavors
  FOR DELETE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));

-- POS LOCATIONS
CREATE POLICY "Authenticated can read locations" ON public.pos_locations
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage locations" ON public.pos_locations
  FOR INSERT TO authenticated WITH CHECK (public.is_admin_or_ceo(auth.uid()));
CREATE POLICY "Admins can update locations" ON public.pos_locations
  FOR UPDATE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));
CREATE POLICY "Admins can delete locations" ON public.pos_locations
  FOR DELETE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));

-- PRODUCTION BATCHES
CREATE POLICY "Authenticated can read batches" ON public.production_batches
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Production/Admin can create batches" ON public.production_batches
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'production_manager') OR public.is_admin_or_ceo(auth.uid())
  );
CREATE POLICY "Production/Warehouse/Admin can update batches" ON public.production_batches
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'production_manager')
    OR public.has_role(auth.uid(), 'warehouse')
    OR public.is_admin_or_ceo(auth.uid())
  );
CREATE POLICY "Admins can delete batches" ON public.production_batches
  FOR DELETE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));

-- LOCATION STOCKS
CREATE POLICY "Authenticated can read stocks" ON public.location_stocks
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Warehouse/Admin can manage stocks" ON public.location_stocks
  FOR INSERT TO authenticated WITH CHECK (
    public.has_role(auth.uid(), 'warehouse') OR public.is_admin_or_ceo(auth.uid())
  );
CREATE POLICY "Warehouse/Admin can update stocks" ON public.location_stocks
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'warehouse') OR public.is_admin_or_ceo(auth.uid())
  );
CREATE POLICY "Admins can delete stocks" ON public.location_stocks
  FOR DELETE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));

-- TRANSFER ORDERS
CREATE POLICY "Authenticated can read transfers" ON public.transfer_orders
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Warehouse/Admin can create transfers" ON public.transfer_orders
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'warehouse') OR public.is_admin_or_ceo(auth.uid())
  );
CREATE POLICY "Warehouse/Admin can update transfers" ON public.transfer_orders
  FOR UPDATE TO authenticated USING (
    public.has_role(auth.uid(), 'warehouse') OR public.is_admin_or_ceo(auth.uid())
  );
CREATE POLICY "Admins can delete transfers" ON public.transfer_orders
  FOR DELETE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));

-- TRANSFER ORDER ITEMS
CREATE POLICY "Authenticated can read transfer items" ON public.transfer_order_items
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Warehouse/Admin can create transfer items" ON public.transfer_order_items
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'warehouse') OR public.is_admin_or_ceo(auth.uid())
  );
CREATE POLICY "Admins can delete transfer items" ON public.transfer_order_items
  FOR DELETE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));

-- DELIVERY POINTS
CREATE POLICY "Drivers can view own deliveries" ON public.delivery_points
  FOR SELECT USING (driver_id = auth.uid());
CREATE POLICY "Admins can view all deliveries" ON public.delivery_points
  FOR SELECT USING (public.is_admin_or_ceo(auth.uid()) OR public.has_role(auth.uid(), 'warehouse'));
CREATE POLICY "Drivers can update own deliveries" ON public.delivery_points
  FOR UPDATE USING (driver_id = auth.uid());
CREATE POLICY "Admins/Warehouse can manage deliveries" ON public.delivery_points
  FOR INSERT TO authenticated WITH CHECK (
    public.is_admin_or_ceo(auth.uid()) OR public.has_role(auth.uid(), 'warehouse')
  );
CREATE POLICY "Admins can delete deliveries" ON public.delivery_points
  FOR DELETE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));

-- DELIVERY ITEMS
CREATE POLICY "Read delivery items" ON public.delivery_items
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.delivery_points dp
      WHERE dp.id = delivery_point_id
      AND (dp.driver_id = auth.uid() OR public.is_admin_or_ceo(auth.uid()) OR public.has_role(auth.uid(), 'warehouse'))
    )
  );
CREATE POLICY "Admin/Warehouse can manage delivery items" ON public.delivery_items
  FOR INSERT TO authenticated WITH CHECK (
    public.is_admin_or_ceo(auth.uid()) OR public.has_role(auth.uid(), 'warehouse')
  );
CREATE POLICY "Admins can delete delivery items" ON public.delivery_items
  FOR DELETE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));

-- B2B ORDERS
CREATE POLICY "Clients view own orders" ON public.b2b_orders
  FOR SELECT USING (client_id = auth.uid());
CREATE POLICY "Admins view all orders" ON public.b2b_orders
  FOR SELECT USING (public.is_admin_or_ceo(auth.uid()));
CREATE POLICY "Clients create orders" ON public.b2b_orders
  FOR INSERT WITH CHECK (client_id = auth.uid());
CREATE POLICY "Clients update pending orders" ON public.b2b_orders
  FOR UPDATE USING (client_id = auth.uid() AND status = 'pending');
CREATE POLICY "Admins manage all orders" ON public.b2b_orders
  FOR UPDATE USING (public.is_admin_or_ceo(auth.uid()));
CREATE POLICY "Admins delete orders" ON public.b2b_orders
  FOR DELETE USING (public.is_admin_or_ceo(auth.uid()));

-- B2B ORDER ITEMS
CREATE POLICY "Clients view own order items" ON public.b2b_order_items
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.b2b_orders o
      WHERE o.id = order_id
      AND (o.client_id = auth.uid() OR public.is_admin_or_ceo(auth.uid()))
    )
  );
CREATE POLICY "Clients create order items" ON public.b2b_order_items
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.b2b_orders o
      WHERE o.id = order_id AND o.client_id = auth.uid()
    )
  );
CREATE POLICY "Admins manage order items" ON public.b2b_order_items
  FOR ALL USING (public.is_admin_or_ceo(auth.uid()));

-- ALERTS
CREATE POLICY "Staff can read alerts" ON public.alerts
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage alerts" ON public.alerts
  FOR INSERT TO authenticated WITH CHECK (public.is_admin_or_ceo(auth.uid()));
CREATE POLICY "Admins can update alerts" ON public.alerts
  FOR UPDATE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));
CREATE POLICY "Admins can delete alerts" ON public.alerts
  FOR DELETE TO authenticated USING (public.is_admin_or_ceo(auth.uid()));

-- POS DAILY REPORTS
CREATE POLICY "POS leader manages own reports" ON public.pos_daily_reports
  FOR ALL USING (reported_by = auth.uid());
CREATE POLICY "Admins view all reports" ON public.pos_daily_reports
  FOR SELECT USING (public.is_admin_or_ceo(auth.uid()));

-- POS SHORTAGE REPORTS
CREATE POLICY "POS leader manages shortage reports" ON public.pos_shortage_reports
  FOR ALL USING (reported_by = auth.uid());
CREATE POLICY "Admins view all shortage reports" ON public.pos_shortage_reports
  FOR SELECT USING (public.is_admin_or_ceo(auth.uid()));

-- ============ TRIGGERS ============

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_flavors_updated_at
  BEFORE UPDATE ON public.flavors
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pos_locations_updated_at
  BEFORE UPDATE ON public.pos_locations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_location_stocks_updated_at
  BEFORE UPDATE ON public.location_stocks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_b2b_orders_updated_at
  BEFORE UPDATE ON public.b2b_orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ SEED DATA: FLAVORS ============
INSERT INTO public.flavors (slug, name, category, color, is_active, is_b2b_available, price) VALUES
  ('smietanka', 'Śmietanka', 'Klasyczne', '#FEF3C7', true, true, 45),
  ('czekolada', 'Czekolada', 'Klasyczne', '#92400E', true, true, 48),
  ('truskawka', 'Truskawka', 'Owocowe', '#FECACA', true, true, 50),
  ('mango', 'Mango', 'Owocowe', '#FDE68A', true, false, 55),
  ('pistacja', 'Pistacja', 'Premium', '#D1FAE5', true, true, 65),
  ('karmel', 'Solony Karmel', 'Premium', '#FCD34D', false, false, 60);
