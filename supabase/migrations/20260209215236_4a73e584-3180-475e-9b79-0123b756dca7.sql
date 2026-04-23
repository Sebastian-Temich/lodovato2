
-- 1. Enum for inventory move types
CREATE TYPE public.inventory_move_type AS ENUM (
  'production', 'transfer', 'sale', 'correction', 'loss', 'return'
);

-- 2. Add 'type' column to pos_locations
ALTER TABLE public.pos_locations 
ADD COLUMN type text NOT NULL DEFAULT 'pos';

-- 3. Add quality status columns to production_batches
ALTER TABLE public.production_batches 
ADD COLUMN status text NOT NULL DEFAULT 'active',
ADD COLUMN blocked_by uuid,
ADD COLUMN blocked_at timestamp with time zone;

-- 4. Create inventory_moves table (INSERT ONLY ledger)
CREATE TABLE public.inventory_moves (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  batch_id uuid NOT NULL REFERENCES public.production_batches(id),
  from_location uuid REFERENCES public.pos_locations(id),
  to_location uuid REFERENCES public.pos_locations(id),
  quantity integer NOT NULL CHECK (quantity > 0),
  type public.inventory_move_type NOT NULL,
  employee_id uuid,
  signature_url text,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid
);

-- 5. Create point_employees table
CREATE TABLE public.point_employees (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  location_id uuid NOT NULL REFERENCES public.pos_locations(id),
  name text NOT NULL,
  pin_hash text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- 6. Create b2b_allocations table
CREATE TABLE public.b2b_allocations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id uuid NOT NULL,
  flavor_id uuid NOT NULL REFERENCES public.flavors(id),
  max_quantity integer NOT NULL,
  period text NOT NULL DEFAULT 'weekly',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- 7. Create current_stock view
CREATE OR REPLACE VIEW public.current_stock AS
WITH moves AS (
  SELECT to_location AS location_id, batch_id, quantity AS qty
  FROM public.inventory_moves WHERE to_location IS NOT NULL
  UNION ALL
  SELECT from_location AS location_id, batch_id, -quantity AS qty
  FROM public.inventory_moves WHERE from_location IS NOT NULL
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
  SUM(m.qty) AS current_qty
FROM moves m
JOIN public.production_batches pb ON pb.id = m.batch_id
JOIN public.flavors f ON f.id = pb.flavor_id
GROUP BY m.location_id, m.batch_id, pb.flavor_id, f.name, f.color, pb.production_date, pb.batch_number, pb.status
HAVING SUM(m.qty) > 0;

-- 8. Indexes
CREATE INDEX idx_inventory_moves_to_location ON public.inventory_moves(to_location);
CREATE INDEX idx_inventory_moves_from_location ON public.inventory_moves(from_location);
CREATE INDEX idx_inventory_moves_batch_id ON public.inventory_moves(batch_id);

-- 9. RLS for inventory_moves
ALTER TABLE public.inventory_moves ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read moves"
ON public.inventory_moves FOR SELECT USING (true);

CREATE POLICY "Operational roles can insert moves"
ON public.inventory_moves FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'production_manager') OR
  has_role(auth.uid(), 'warehouse') OR
  has_role(auth.uid(), 'driver') OR
  has_role(auth.uid(), 'pos_leader') OR
  is_admin_or_ceo(auth.uid())
);

CREATE POLICY "Only admins can delete moves"
ON public.inventory_moves FOR DELETE
USING (is_admin_or_ceo(auth.uid()));

-- 10. RLS for point_employees
ALTER TABLE public.point_employees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read point employees"
ON public.point_employees FOR SELECT USING (true);

CREATE POLICY "Admins manage point employees"
ON public.point_employees FOR INSERT
WITH CHECK (is_admin_or_ceo(auth.uid()));

CREATE POLICY "Admins update point employees"
ON public.point_employees FOR UPDATE
USING (is_admin_or_ceo(auth.uid()));

CREATE POLICY "Admins delete point employees"
ON public.point_employees FOR DELETE
USING (is_admin_or_ceo(auth.uid()));

-- 11. RLS for b2b_allocations
ALTER TABLE public.b2b_allocations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients read own allocations"
ON public.b2b_allocations FOR SELECT
USING (client_id = auth.uid() OR is_admin_or_ceo(auth.uid()));

CREATE POLICY "Admins manage allocations"
ON public.b2b_allocations FOR INSERT
WITH CHECK (is_admin_or_ceo(auth.uid()));

CREATE POLICY "Admins update allocations"
ON public.b2b_allocations FOR UPDATE
USING (is_admin_or_ceo(auth.uid()));

CREATE POLICY "Admins delete allocations"
ON public.b2b_allocations FOR DELETE
USING (is_admin_or_ceo(auth.uid()));

-- 12. Insert Mroźnia Centralna
INSERT INTO public.pos_locations (name, address, type)
VALUES ('Mroźnia Centralna', 'Magazyn główny', 'warehouse');
