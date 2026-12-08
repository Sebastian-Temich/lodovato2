import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { applyLifecycleFilter, type RecordView } from '@/lib/recordLifecycle';

export interface AdminPOSOrder {
  id: string;
  locationName: string;
  locationId: string;
  createdAt: string;
  status: string;
  notes: string | null;
  archivedAt: string | null;
  archiveReason: string | null;
  items: { flavorId: string; flavorName: string; quantity: number }[];
}

export function useAdminPOSOrders(filters?: { status?: string; view?: RecordView }) {
  const view: RecordView = filters?.view ?? 'active';
  return useQuery({
    queryKey: ['admin-pos-orders', filters],
    queryFn: async (): Promise<AdminPOSOrder[]> => {
      let query: any = supabase
        .from('pos_requests')
        .select('*')
        .order('created_at', { ascending: false });

      query = applyLifecycleFilter(query, view, 'pos_requests');
      if (filters?.status) query = query.eq('status', filters.status);

      const { data: requests, error } = await query;
      if (error) throw error;

      const locationIds = [...new Set((requests ?? []).map((r: any) => r.location_id))] as string[];
      const requestIds = (requests ?? []).map((r: any) => r.id);

      const [locsRes, itemsRes] = await Promise.all([
        locationIds.length > 0
          ? supabase.from('pos_locations').select('id, name').in('id', locationIds)
          : { data: [] },
        requestIds.length > 0
          ? supabase.from('pos_request_items').select('request_id, flavor_id, quantity')
              .in('request_id', requestIds)
          : { data: [] },
      ]);

      const locMap: Record<string, string> = {};
      (locsRes.data ?? []).forEach((l: any) => { locMap[l.id] = l.name; });

      const flavorIds = [...new Set((itemsRes.data ?? []).map((i: any) => i.flavor_id))] as string[];
      const flavorMap: Record<string, string> = {};
      if (flavorIds.length > 0) {
        const { data: flavors } = await supabase.from('flavors').select('id, name').in('id', flavorIds);
        (flavors ?? []).forEach(f => { flavorMap[f.id] = f.name; });
      }

      const itemsByReq: Record<string, AdminPOSOrder['items']> = {};
      (itemsRes.data ?? []).forEach((i: any) => {
        if (!itemsByReq[i.request_id]) itemsByReq[i.request_id] = [];
        itemsByReq[i.request_id].push({
          flavorId: i.flavor_id,
          flavorName: flavorMap[i.flavor_id] ?? '?',
          quantity: i.quantity,
        });
      });

      return (requests ?? []).map((r: any) => ({
        id: r.id,
        locationName: locMap[r.location_id] ?? '—',
        locationId: r.location_id,
        createdAt: r.created_at,
        status: r.status,
        notes: r.notes,
        archivedAt: r.archived_at ?? null,
        archiveReason: r.archive_reason ?? null,
        items: itemsByReq[r.id] ?? [],
      }));
    },
  });
}
