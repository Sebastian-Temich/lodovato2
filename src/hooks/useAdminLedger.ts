import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface LedgerEntry {
  id: string;
  createdAt: string;
  userName: string;
  type: string;
  flavorName: string;
  batchNumber: string;
  quantity: number;
  fromLocation: string | null;
  toLocation: string | null;
  notes: string | null;
}

export function useAdminLedger(filters?: { type?: string; flavorId?: string }) {
  return useQuery({
    queryKey: ['admin-ledger', filters],
    queryFn: async (): Promise<LedgerEntry[]> => {
      let query = supabase
        .from('inventory_moves')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (filters?.type) query = query.eq('type', filters.type as any);

      const { data: moves, error } = await query;
      if (error) throw error;

      const userIds = [...new Set((moves ?? []).map(m => m.created_by).filter(Boolean))] as string[];
      const batchIds = [...new Set((moves ?? []).map(m => m.batch_id))];
      const locationIds = [...new Set([
        ...(moves ?? []).map(m => m.from_location),
        ...(moves ?? []).map(m => m.to_location),
      ].filter(Boolean))] as string[];

      const [profilesRes, batchesRes, locsRes] = await Promise.all([
        userIds.length > 0
          ? supabase.from('profiles').select('user_id, name').in('user_id', userIds)
          : { data: [] },
        batchIds.length > 0
          ? supabase.from('production_batches').select('id, batch_number, flavor_id').in('id', batchIds)
          : { data: [] },
        locationIds.length > 0
          ? supabase.from('pos_locations').select('id, name').in('id', locationIds)
          : { data: [] },
      ]);

      const profileMap: Record<string, string> = {};
      (profilesRes.data ?? []).forEach(p => { profileMap[p.user_id] = p.name; });

      const batchMap: Record<string, { batchNumber: string; flavorId: string }> = {};
      (batchesRes.data ?? []).forEach(b => { batchMap[b.id] = { batchNumber: b.batch_number, flavorId: b.flavor_id }; });

      const flavorIds = [...new Set(Object.values(batchMap).map(b => b.flavorId))];
      const flavorMap: Record<string, string> = {};
      if (flavorIds.length > 0) {
        const { data: flavors } = await supabase.from('flavors').select('id, name').in('id', flavorIds);
        (flavors ?? []).forEach(f => { flavorMap[f.id] = f.name; });
      }

      const locMap: Record<string, string> = {};
      (locsRes.data ?? []).forEach(l => { locMap[l.id] = l.name; });

      return (moves ?? []).map(m => ({
        id: m.id,
        createdAt: m.created_at,
        userName: m.created_by ? (profileMap[m.created_by] ?? '—') : '—',
        type: m.type,
        flavorName: batchMap[m.batch_id] ? (flavorMap[batchMap[m.batch_id].flavorId] ?? '?') : '?',
        batchNumber: batchMap[m.batch_id]?.batchNumber ?? '?',
        quantity: m.quantity,
        fromLocation: m.from_location ? (locMap[m.from_location] ?? '?') : null,
        toLocation: m.to_location ? (locMap[m.to_location] ?? '?') : null,
        notes: m.notes,
      }));
    },
  });
}
