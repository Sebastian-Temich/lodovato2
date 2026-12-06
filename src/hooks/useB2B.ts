import { useQuery, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { FlavorProduct, B2BOrder, B2BOrderStatus } from '@/types/admin';
import type { CartItem } from '@/types/admin';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';
import { dataKalendarza } from '@/lib/dataLokalna';

// Shared cache invalidation for B2B-related changes (catalog, admin, logistics)
function invalidateB2BAll(qc: QueryClient) {
  // Client-facing
  qc.invalidateQueries({ queryKey: ['b2b-products'] });
  qc.invalidateQueries({ queryKey: ['b2b-availability'] });
  qc.invalidateQueries({ queryKey: ['b2b-orders'] });
  qc.invalidateQueries({ queryKey: ['b2b-allocations'] });
  // Admin-facing
  qc.invalidateQueries({ queryKey: ['admin-b2b-orders'] });
  qc.invalidateQueries({ queryKey: ['admin-freezer-data'] });
  qc.invalidateQueries({ queryKey: ['admin-locations'] });
  qc.invalidateQueries({ queryKey: ['admin-kpis'] });
  qc.invalidateQueries({ queryKey: ['admin-stock-matrix'] });
  qc.invalidateQueries({ queryKey: ['freezer_summary'] });
}

// Realtime: keep B2B catalog/orders/availability in sync across users
export function useB2BRealtime() {
  const qc = useQueryClient();
  useEffect(() => {
    const channel = supabase
      .channel('b2b-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'b2b_reservations' }, () => {
        qc.invalidateQueries({ queryKey: ['b2b-availability'] });
        qc.invalidateQueries({ queryKey: ['admin-freezer-data'] });
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'flavors' }, () => {
        qc.invalidateQueries({ queryKey: ['b2b-products'] });
        qc.invalidateQueries({ queryKey: ['b2b-availability'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'b2b_orders' }, () => {
        qc.invalidateQueries({ queryKey: ['b2b-orders'] });
        qc.invalidateQueries({ queryKey: ['admin-b2b-orders'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [qc]);
}

// ── Allocation types ──

export interface B2BAllocation {
  id: string;
  flavorId: string;
  flavorName: string;
  maxQuantity: number;
  used: number;
  remaining: number;
  period: 'weekly' | 'monthly';
}

function getPeriodRange(period: 'weekly' | 'monthly'): { from: string; to: string } {
  const now = new Date();
  if (period === 'weekly') {
    return {
      from: startOfWeek(now, { weekStartsOn: 1 }).toISOString(),
      to: endOfWeek(now, { weekStartsOn: 1 }).toISOString(),
    };
  }
  return {
    from: startOfMonth(now).toISOString(),
    to: endOfMonth(now).toISOString(),
  };
}

export function useB2BProducts() {
  return useQuery({
    queryKey: ['b2b-products'],
    queryFn: async (): Promise<FlavorProduct[]> => {
      const { data, error } = await supabase
        .from('flavors')
        .select('*')
        .eq('is_active', true)
        .eq('is_b2b_available', true)
        .order('name');
      if (error) throw error;
      return (data ?? []).map((f) => ({
        id: f.id,
        name: f.name,
        category: f.category,
        color: f.color,
        isActive: f.is_active,
        isB2BAvailable: f.is_b2b_available,
        price: Number(f.price),
        defaultNetWeight: f.default_net_weight != null ? Number(f.default_net_weight) : null,
        isReturnablePackaging: f.is_returnable_packaging,
      }));
    },
    staleTime: 5 * 60 * 1000,
  });
}

// ── Availability (freezer stock - active reservations) ──

export interface B2BAvailability {
  flavorId: string;
  freezerQty: number;
  reservedQty: number;
  availableQty: number;
}

export function useB2BAvailability() {
  return useQuery({
    queryKey: ['b2b-availability'],
    queryFn: async (): Promise<Record<string, B2BAvailability>> => {
      // SECURITY DEFINER RPC bypasses RLS on inventory_moves and returns
      // only aggregated availability for B2B-eligible flavors.
      const { data, error } = await supabase.rpc('get_b2b_availability' as any);
      if (error) throw error;

      const result: Record<string, B2BAvailability> = {};
      for (const row of (data ?? []) as Array<{
        flavor_id: string;
        freezer_qty: number | string;
        visible_qty: number | string;
        reserved_qty: number | string;
        available_qty: number | string;
      }>) {
        result[row.flavor_id] = {
          flavorId: row.flavor_id,
          freezerQty: Number(row.freezer_qty ?? 0),
          reservedQty: Number(row.reserved_qty ?? 0),
          availableQty: Number(row.available_qty ?? 0),
        };
      }
      return result;
    },
    staleTime: 30 * 1000,
  });
}

export function useB2BOrders() {
  return useQuery({
    queryKey: ['b2b-orders'],
    queryFn: async (): Promise<B2BOrder[]> => {
      const { data, error } = await supabase
        .from('b2b_orders')
        .select(`
          id, status, delivery_date, notes, created_at, updated_at,
          b2b_order_items ( flavor_id, quantity, price, flavors ( name ) )
        `)
        .is('archived_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;

      // Klient widzi wszystkie nie-zarchiwizowane (aktywne + historię); filtr aktywne/historia odbywa się po stronie UI.
      return (data ?? [])
        .map((o: any) => ({
          id: o.id,
          status: o.status as B2BOrderStatus,
          deliveryDate: new Date(o.delivery_date),
          notes: o.notes ?? undefined,
          createdAt: new Date(o.created_at),
          items: (o.b2b_order_items ?? []).map((item: any) => ({
            flavorId: item.flavor_id,
            flavorName: item.flavors?.name ?? 'Nieznany',
            quantity: item.quantity,
            price: Number(item.price ?? 0),
          })),
        }));
    },
  });
}

// ── Allocations ──

export function useB2BAllocations() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['b2b-allocations', user?.id],
    enabled: !!user,
    queryFn: async (): Promise<B2BAllocation[]> => {
      if (!user) return [];

      const { data: allocs, error: allocErr } = await supabase
        .from('b2b_allocations')
        .select('id, flavor_id, max_quantity, period, flavors ( name )')
        .eq('client_id', user.id);
      if (allocErr) throw allocErr;
      if (!allocs || allocs.length === 0) return [];

      const results: B2BAllocation[] = [];

      for (const alloc of allocs) {
        const period = (alloc.period || 'weekly') as 'weekly' | 'monthly';
        const range = getPeriodRange(period);

        const { data: orderItems } = await supabase
          .from('b2b_order_items')
          .select('quantity, b2b_orders!inner ( client_id, created_at )')
          .eq('flavor_id', alloc.flavor_id)
          .eq('b2b_orders.client_id', user.id)
          .gte('b2b_orders.created_at', range.from)
          .lte('b2b_orders.created_at', range.to);

        const used = (orderItems ?? []).reduce((sum, item) => sum + item.quantity, 0);

        results.push({
          id: alloc.id,
          flavorId: alloc.flavor_id,
          flavorName: (alloc.flavors as any)?.name ?? 'Nieznany',
          maxQuantity: alloc.max_quantity,
          used,
          remaining: Math.max(0, alloc.max_quantity - used),
          period,
        });
      }

      return results;
    },
    staleTime: 60 * 1000,
  });
}

// ── Submit Order (with reservations) ──

// Parse server-side errors from atomic RPC into friendly Polish messages
function parseB2BError(message: string): string {
  if (!message) return 'Nie udało się złożyć zamówienia. Spróbuj ponownie.';
  // Remove postgres error prefix
  const m = message.replace(/^.*?:\s*/, '').trim();
  if (m.startsWith('OVERBOOK:')) {
    const [, name, info] = m.split(':');
    return `Brak wystarczającej ilości "${name}" (${info?.trim() ?? ''}). Zaktualizuj koszyk.`;
  }
  if (m.startsWith('NOT_B2B:')) {
    const [, name] = m.split(':');
    return `Smak "${name}" nie jest już dostępny w B2B.`;
  }
  if (m.startsWith('INACTIVE:')) {
    const [, name] = m.split(':');
    return `Smak "${name}" został wyłączony.`;
  }
  if (m.startsWith('NOT_FOUND:')) return 'Jeden ze smaków nie istnieje.';
  if (m.startsWith('EMPTY_CART:')) return 'Koszyk jest pusty.';
  if (
    m.includes('FOR UPDATE is not allowed with aggregate functions') ||
    m.includes('aggregate functions are not allowed in FOR UPDATE')
  ) {
    return 'Nie udało się złożyć zamówienia. Spróbuj ponownie za chwilę.';
  }
  return 'Nie udało się złożyć zamówienia. Spróbuj ponownie.';
}

export function useSubmitB2BOrder() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      cart,
      deliveryDate,
      notes,
    }: {
      cart: CartItem[];
      deliveryDate: Date;
      notes: string;
      allocations?: B2BAllocation[];
      availability?: Record<string, B2BAvailability>;
    }) => {
      if (!user) throw new Error('Not authenticated');

      // Idempotency token — guards against double-click / retry double-submit
      const clientRequestId = (globalThis.crypto?.randomUUID?.() ??
        `${Date.now()}-${Math.random().toString(36).slice(2)}`);

      const { data, error } = await supabase.rpc('submit_b2b_order' as any, {
        _items: cart.map((c) => ({ flavor_id: c.flavorId, quantity: c.quantity })),
        _notes: notes || null,
        // N8 (ADR-025 pkt 4, B-603): dzień kliknięty w kalendarzu, bez przeliczania stref.
        _delivery_date: dataKalendarza(deliveryDate),
        _client_request_id: clientRequestId,
      });

      if (error) {
        throw new Error(parseB2BError(error.message));
      }
      const payload = data as { order_id: string; items_count?: number; idempotent?: boolean };
      return { id: payload.order_id };
    },
    onSuccess: () => {
      invalidateB2BAll(queryClient);
    },
  });
}

// ── Cancel Order ──

export function useCancelB2BOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string) => {
      // 1. Update order status to cancelled
      const { error: orderErr } = await supabase
        .from('b2b_orders')
        .update({ status: 'cancelled' })
        .eq('id', orderId);
      if (orderErr) throw orderErr;

      // 2. Deactivate reservations
      const { error: resErr } = await supabase
        .from('b2b_reservations')
        .update({ is_active: false })
        .eq('order_id', orderId);
      if (resErr) throw resErr;

      return orderId;
    },
    onSuccess: (orderId) => {
      queryClient.setQueryData<B2BOrder[]>(['b2b-orders'], (current = []) =>
        current.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: 'cancelled',
              }
            : order
        )
      );
      invalidateB2BAll(queryClient);
    },
  });
}

// ── Admin: Allocation Management ──

export interface AdminAllocation {
  id: string;
  clientId: string;
  clientName: string;
  flavorId: string;
  flavorName: string;
  maxQuantity: number;
  period: string;
}

export function useAdminAllocations() {
  return useQuery({
    queryKey: ['admin-allocations'],
    queryFn: async (): Promise<AdminAllocation[]> => {
      const { data, error } = await supabase
        .from('b2b_allocations')
        .select('id, client_id, flavor_id, max_quantity, period, flavors ( name )')
        .order('created_at', { ascending: false });
      if (error) throw error;

      const clientIds = [...new Set((data ?? []).map((a) => a.client_id))];
      let profilesMap: Record<string, string> = {};
      if (clientIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, name')
          .in('user_id', clientIds);
        profilesMap = Object.fromEntries(
          (profiles ?? []).map((p) => [p.user_id, p.name])
        );
      }

      return (data ?? []).map((a) => ({
        id: a.id,
        clientId: a.client_id,
        clientName: profilesMap[a.client_id] ?? a.client_id,
        flavorId: a.flavor_id,
        flavorName: (a.flavors as any)?.name ?? 'Nieznany',
        maxQuantity: a.max_quantity,
        period: a.period,
      }));
    },
  });
}

export function useAddAllocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (alloc: { clientId: string; flavorId: string; maxQuantity: number; period: string }) => {
      const { error } = await supabase.from('b2b_allocations').insert({
        client_id: alloc.clientId,
        flavor_id: alloc.flavorId,
        max_quantity: alloc.maxQuantity,
        period: alloc.period,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-allocations'] });
    },
  });
}

export function useUpdateAllocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, maxQuantity, period }: { id: string; maxQuantity: number; period: string }) => {
      const { error } = await supabase
        .from('b2b_allocations')
        .update({ max_quantity: maxQuantity, period })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-allocations'] });
    },
  });
}

export function useDeleteAllocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('b2b_allocations').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-allocations'] });
    },
  });
}
