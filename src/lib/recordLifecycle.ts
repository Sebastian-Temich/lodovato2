// Centralna klasyfikacja rekordów: aktywne / historyczne / archiwalne.
// Używane przez admina, B2B, POS i logistykę aby utrzymać spójne widoki.

export const ACTIVE_B2B_STATUSES = ['submitted', 'accepted', 'ready_for_dispatch', 'in_route'] as const;
export const HISTORY_B2B_STATUSES = ['delivered', 'partial', 'cancelled', 'rejected'] as const;

export const ACTIVE_POS_STATUSES = ['submitted', 'accepted', 'ready_for_dispatch', 'in_route'] as const;
export const HISTORY_POS_STATUSES = ['delivered', 'partial', 'cancelled'] as const;

export const ACTIVE_DELIVERY_STATUSES = ['pending', 'in_route'] as const;
export const HISTORY_DELIVERY_STATUSES = ['delivered', 'partial', 'failed'] as const;

export type RecordView = 'active' | 'history' | 'archived' | 'all';

export const RECORD_VIEW_LABELS: Record<RecordView, string> = {
  active: 'Aktywne',
  history: 'Historia',
  archived: 'Archiwalne',
  all: 'Wszystkie',
};

export type ArchivableTable = 'b2b_orders' | 'pos_requests' | 'delivery_points' | 'transfer_orders';

const ACTIVE_BY_TABLE: Record<ArchivableTable, readonly string[]> = {
  b2b_orders: ACTIVE_B2B_STATUSES,
  pos_requests: ACTIVE_POS_STATUSES,
  delivery_points: ACTIVE_DELIVERY_STATUSES,
  transfer_orders: [],
};

const HISTORY_BY_TABLE: Record<ArchivableTable, readonly string[]> = {
  b2b_orders: HISTORY_B2B_STATUSES,
  pos_requests: HISTORY_POS_STATUSES,
  delivery_points: HISTORY_DELIVERY_STATUSES,
  transfer_orders: [],
};

/**
 * Aplikuje filtr lifecycle do query Supabase.
 * - active: archived_at IS NULL AND status IN active_set (jeśli niepuste)
 * - history: archived_at IS NULL AND status IN history_set
 * - archived: archived_at IS NOT NULL
 * - all: brak filtra
 */
export function applyLifecycleFilter<T>(query: T, view: RecordView, table: ArchivableTable): T {
  const q = query as any;
  if (view === 'all') return q;
  if (view === 'archived') return q.not('archived_at', 'is', null);
  // active / history
  let r = q.is('archived_at', null);
  const set = view === 'active' ? ACTIVE_BY_TABLE[table] : HISTORY_BY_TABLE[table];
  if (set.length > 0) r = r.in('status', set as unknown as string[]);
  return r;
}

export function isArchived(record: { archived_at?: string | null } | null | undefined): boolean {
  return !!record?.archived_at;
}
