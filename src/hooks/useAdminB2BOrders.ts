import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { B2BOrderStatus } from '@/types/admin';
import { applyLifecycleFilter, type RecordView } from '@/lib/recordLifecycle';

export interface AdminB2BOrder {
  id: string;
  /** Numer zamówienia z bazy (N12, ADR-030); null na starej bazie bez kolumny. */
  order_number: string | null;
  clientId: string;
  clientName: string;
  clientEmail: string;
  deliveryDate: string | null;
  status: B2BOrderStatus;
  notes: string | null;
  createdAt: string;
  archivedAt: string | null;
  archiveReason: string | null;
  items: { flavorId: string; flavorName: string; quantity: number; price: number }[];
}

export function useAdminB2BOrders(filters?: { status?: string; clientId?: string; view?: RecordView }) {
  const view: RecordView = filters?.view ?? 'active';
  return useQuery({
    queryKey: ['admin-b2b-orders', filters],
    queryFn: async (): Promise<AdminB2BOrder[]> => {
      let query: any = supabase
        .from('b2b_orders')
        .select('*')
        .order('created_at', { ascending: false });

      query = applyLifecycleFilter(query, view, 'b2b_orders');
      if (filters?.status) query = query.eq('status', filters.status);
      if (filters?.clientId) query = query.eq('client_id', filters.clientId);

      const { data: orders, error } = await query;
      if (error) throw error;

      const clientIds = [...new Set((orders ?? []).map((o: any) => o.client_id))] as string[];
      const orderIds = (orders ?? []).map((o: any) => o.id);

      const [profilesRes, itemsRes] = await Promise.all([
        clientIds.length > 0
          ? supabase.from('profiles').select('user_id, name, email').in('user_id', clientIds)
          : { data: [] },
        orderIds.length > 0
          ? supabase.from('b2b_order_items').select('order_id, flavor_id, quantity, price')
              .in('order_id', orderIds)
          : { data: [] },
      ]);

      const profileMap: Record<string, { name: string; email: string }> = {};
      (profilesRes.data ?? []).forEach((p: any) => {
        profileMap[p.user_id] = { name: p.name, email: p.email };
      });

      const flavorIds = [...new Set((itemsRes.data ?? []).map((i: any) => i.flavor_id))] as string[];
      const flavorMap: Record<string, string> = {};
      if (flavorIds.length > 0) {
        const { data: flavors } = await supabase.from('flavors').select('id, name').in('id', flavorIds);
        (flavors ?? []).forEach(f => { flavorMap[f.id] = f.name; });
      }

      const itemsByOrder: Record<string, AdminB2BOrder['items']> = {};
      (itemsRes.data ?? []).forEach((i: any) => {
        if (!itemsByOrder[i.order_id]) itemsByOrder[i.order_id] = [];
        itemsByOrder[i.order_id].push({
          flavorId: i.flavor_id,
          flavorName: flavorMap[i.flavor_id] ?? '?',
          quantity: i.quantity,
          price: Number(i.price),
        });
      });

      return (orders ?? []).map((o: any) => ({
        id: o.id,
        order_number: o.order_number ?? null,
        clientId: o.client_id,
        clientName: profileMap[o.client_id]?.name ?? '—',
        clientEmail: profileMap[o.client_id]?.email ?? '',
        deliveryDate: o.delivery_date,
        status: o.status as B2BOrderStatus,
        notes: o.notes,
        createdAt: o.created_at,
        archivedAt: o.archived_at ?? null,
        archiveReason: o.archive_reason ?? null,
        items: itemsByOrder[o.id] ?? [],
      }));
    },
  });
}

export function useUpdateB2BOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: B2BOrderStatus }) => {
      const { error } = await supabase
        .from('b2b_orders')
        .update({ status })
        .eq('id', orderId);
      if (error) throw error;

      if (status === 'rejected' || status === 'cancelled') {
        await supabase
          .from('b2b_reservations')
          .update({ is_active: false })
          .eq('order_id', orderId);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-b2b-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-kpis'] });
      qc.invalidateQueries({ queryKey: ['admin-freezer-data'] });
      qc.invalidateQueries({ queryKey: ['admin-locations'] });
      qc.invalidateQueries({ queryKey: ['b2b-availability'] });
      qc.invalidateQueries({ queryKey: ['b2b-orders'] });
      qc.invalidateQueries({ queryKey: ['b2b-allocations'] });
    },
  });
}

export function useUpdateB2BOrderItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      clientId,
      items,
    }: {
      orderId: string;
      clientId: string;
      items: { flavorId: string; quantity: number; price: number }[];
    }) => {
      const { data, error } = await supabase.functions.invoke('update-b2b-order', {
        body: { orderId, items },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-b2b-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-freezer-data'] });
      qc.invalidateQueries({ queryKey: ['b2b-availability'] });
      qc.invalidateQueries({ queryKey: ['b2b-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-kpis'] });
      qc.invalidateQueries({ queryKey: ['admin-locations'] });
    },
  });
}
