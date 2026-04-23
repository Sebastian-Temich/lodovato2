import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type BatchType = 'full' | 'leftover';
export type AdjustMode = 'set' | 'delta';

export interface AdjustParams {
  flavorId: string;
  batchType: BatchType;
  mode: AdjustMode;
  value: number;
  reason: string;
  force?: boolean;
}

export interface BulkAdjustItem {
  flavor_id: string;
  batch_type: BatchType;
  new_qty: number;
}

const INVALIDATE_KEYS = [
  ['admin-freezer-data'],
  ['admin-ledger'],
  ['admin-kpis'],
  ['admin-stock-matrix'],
  ['admin-locations'],
  ['b2b-availability'],
  ['b2b-products'],
  ['freezer-summary'],
  ['production-history'],
];

function invalidateAll(qc: ReturnType<typeof useQueryClient>) {
  INVALIDATE_KEYS.forEach(k => qc.invalidateQueries({ queryKey: k }));
}

export function useFreezerAdjust() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: AdjustParams) => {
      const { data, error } = await supabase.rpc('adjust_freezer_stock', {
        _flavor_id: p.flavorId,
        _batch_type: p.batchType,
        _mode: p.mode,
        _value: p.value,
        _reason: p.reason,
        _force: p.force ?? false,
      } as any);
      if (error) throw error;
      return data as any;
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useFreezerBulkAdjust() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: { items: BulkAdjustItem[]; reason: string; force?: boolean }) => {
      const { data, error } = await supabase.rpc('adjust_freezer_inventory_bulk', {
        _items: p.items as any,
        _reason: p.reason,
        _force: p.force ?? false,
      } as any);
      if (error) throw error;
      return data as any;
    },
    onSuccess: () => invalidateAll(qc),
  });
}
