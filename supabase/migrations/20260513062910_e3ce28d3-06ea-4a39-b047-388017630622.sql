
-- Make all referencing columns nullable, drop existing FKs, recreate as ON DELETE SET NULL

-- b2b_orders.client_id
ALTER TABLE public.b2b_orders ALTER COLUMN client_id DROP NOT NULL;
ALTER TABLE public.b2b_orders DROP CONSTRAINT IF EXISTS b2b_orders_client_id_fkey;
ALTER TABLE public.b2b_orders ADD CONSTRAINT b2b_orders_client_id_fkey
  FOREIGN KEY (client_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- delivery_points.driver_id
ALTER TABLE public.delivery_points ALTER COLUMN driver_id DROP NOT NULL;
ALTER TABLE public.delivery_points DROP CONSTRAINT IF EXISTS delivery_points_driver_id_fkey;
ALTER TABLE public.delivery_points ADD CONSTRAINT delivery_points_driver_id_fkey
  FOREIGN KEY (driver_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- pos_daily_reports.reported_by
ALTER TABLE public.pos_daily_reports ALTER COLUMN reported_by DROP NOT NULL;
ALTER TABLE public.pos_daily_reports DROP CONSTRAINT IF EXISTS pos_daily_reports_reported_by_fkey;
ALTER TABLE public.pos_daily_reports ADD CONSTRAINT pos_daily_reports_reported_by_fkey
  FOREIGN KEY (reported_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- pos_locations.leader_id (already nullable)
ALTER TABLE public.pos_locations DROP CONSTRAINT IF EXISTS pos_locations_leader_id_fkey;
ALTER TABLE public.pos_locations ADD CONSTRAINT pos_locations_leader_id_fkey
  FOREIGN KEY (leader_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- pos_shortage_reports.reported_by
ALTER TABLE public.pos_shortage_reports ALTER COLUMN reported_by DROP NOT NULL;
ALTER TABLE public.pos_shortage_reports DROP CONSTRAINT IF EXISTS pos_shortage_reports_reported_by_fkey;
ALTER TABLE public.pos_shortage_reports ADD CONSTRAINT pos_shortage_reports_reported_by_fkey
  FOREIGN KEY (reported_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- production_batches.produced_by (already nullable)
ALTER TABLE public.production_batches DROP CONSTRAINT IF EXISTS production_batches_produced_by_fkey;
ALTER TABLE public.production_batches ADD CONSTRAINT production_batches_produced_by_fkey
  FOREIGN KEY (produced_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- transfer_orders.created_by (already nullable)
ALTER TABLE public.transfer_orders DROP CONSTRAINT IF EXISTS transfer_orders_created_by_fkey;
ALTER TABLE public.transfer_orders ADD CONSTRAINT transfer_orders_created_by_fkey
  FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- user_roles.assigned_by (already nullable)
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_assigned_by_fkey;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_assigned_by_fkey
  FOREIGN KEY (assigned_by) REFERENCES auth.users(id) ON DELETE SET NULL;
