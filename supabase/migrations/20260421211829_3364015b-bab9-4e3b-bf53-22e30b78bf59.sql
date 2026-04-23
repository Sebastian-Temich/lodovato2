-- Add archival columns to operational tables
ALTER TABLE public.b2b_orders
  ADD COLUMN IF NOT EXISTS archived_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS archived_by uuid NULL,
  ADD COLUMN IF NOT EXISTS archive_reason text NULL;

ALTER TABLE public.pos_requests
  ADD COLUMN IF NOT EXISTS archived_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS archived_by uuid NULL,
  ADD COLUMN IF NOT EXISTS archive_reason text NULL;

ALTER TABLE public.delivery_points
  ADD COLUMN IF NOT EXISTS archived_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS archived_by uuid NULL,
  ADD COLUMN IF NOT EXISTS archive_reason text NULL;

ALTER TABLE public.transfer_orders
  ADD COLUMN IF NOT EXISTS archived_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS archived_by uuid NULL,
  ADD COLUMN IF NOT EXISTS archive_reason text NULL;

-- Partial indexes optimized for "active" queries
CREATE INDEX IF NOT EXISTS idx_b2b_orders_active ON public.b2b_orders (created_at DESC) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_pos_requests_active ON public.pos_requests (created_at DESC) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_delivery_points_active ON public.delivery_points (delivery_date DESC) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_transfer_orders_active ON public.transfer_orders (created_at DESC) WHERE archived_at IS NULL;

-- RLS: only admin/CEO can archive (UPDATE archived_*). Existing UPDATE policies remain;
-- we add admin-only ALL guard via dedicated archive policies (admin already has ALL via existing policies,
-- but we guarantee non-admin clients/logistics cannot accidentally archive via plain UPDATE because
-- their policies only allow specific status changes — archived_* changes via the same UPDATE will succeed
-- only if the row also satisfies their existing USING clause). To prevent that, add a column-aware trigger.

CREATE OR REPLACE FUNCTION public.guard_archive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.archived_at IS DISTINCT FROM OLD.archived_at
      OR NEW.archived_by IS DISTINCT FROM OLD.archived_by
      OR NEW.archive_reason IS DISTINCT FROM OLD.archive_reason)
     AND NOT public.is_admin_or_ceo(auth.uid()) THEN
    RAISE EXCEPTION 'Only admin/CEO can modify archive fields';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_archive_b2b_orders ON public.b2b_orders;
CREATE TRIGGER guard_archive_b2b_orders
  BEFORE UPDATE ON public.b2b_orders
  FOR EACH ROW EXECUTE FUNCTION public.guard_archive_columns();

DROP TRIGGER IF EXISTS guard_archive_pos_requests ON public.pos_requests;
CREATE TRIGGER guard_archive_pos_requests
  BEFORE UPDATE ON public.pos_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_archive_columns();

DROP TRIGGER IF EXISTS guard_archive_delivery_points ON public.delivery_points;
CREATE TRIGGER guard_archive_delivery_points
  BEFORE UPDATE ON public.delivery_points
  FOR EACH ROW EXECUTE FUNCTION public.guard_archive_columns();

DROP TRIGGER IF EXISTS guard_archive_transfer_orders ON public.transfer_orders;
CREATE TRIGGER guard_archive_transfer_orders
  BEFORE UPDATE ON public.transfer_orders
  FOR EACH ROW EXECUTE FUNCTION public.guard_archive_columns();