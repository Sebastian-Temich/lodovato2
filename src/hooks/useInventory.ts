import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { dzisWarszawa } from '@/lib/dataLokalna';

const MROZNIA_ID = '4e26573c-b007-4136-aea4-c2ba110dcda2';

/** Funkcji nie ma w bazie (stara baza bez N7): PostgREST PGRST202 (ADR-024 pkt 2). */
function czyBrakFunkcjiBazy(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 'PGRST202';
}

export interface StockItem {
  location_id: string;
  batch_id: string;
  flavor_id: string;
  flavor_name: string;
  flavor_color: string;
  production_date: string;
  batch_number: string;
  batch_status: string;
  current_qty: number;
}

export function useWarehouseStock() {
  return useQuery({
    queryKey: ['current_stock', 'warehouse'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('current_stock')
        .select('*')
        .eq('location_id', MROZNIA_ID)
        .eq('batch_status', 'active')
        .order('production_date', { ascending: true });
      if (error) throw error;
      return data as StockItem[];
    },
    staleTime: 30 * 1000,
  });
}

export function useLocationStock(locationId: string | undefined) {
  return useQuery({
    queryKey: ['current_stock', locationId],
    queryFn: async () => {
      if (!locationId) return [];
      const { data, error } = await (supabase as any)
        .from('current_stock')
        .select('*')
        .eq('location_id', locationId)
        .eq('batch_status', 'active')
        .order('production_date', { ascending: true });
      if (error) throw error;
      return data as StockItem[];
    },
    enabled: !!locationId,
    staleTime: 30 * 1000,
  });
}

export function useTransferOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      batchId,
      fromLocationId,
      toLocationId,
      quantity,
      recipientName,
      recipientType,
      driverId,
      truckLocationId,
      recipientAddress,
      flavorId,
    }: {
      batchId: string;
      fromLocationId: string;
      toLocationId: string;
      quantity: number;
      recipientName: string;
      recipientType: string;
      driverId: string;
      truckLocationId: string;
      recipientAddress: string;
      flavorId: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // N7 (W-37, B-612, ADR-022): wydanie z mroźni w jednej transakcji bazy (zlecenie, pozycja, ruch,
      // punkt trasy i jego pozycja). Mroźnia źródłowa jest w funkcji (jedyny wołający: TransferForm z
      // MROZNIA_ID). Stara baza bez funkcji (PGRST202, ADR-024 pkt 2): zapis krok po kroku jak dziś.
      // N8 (ADR-025 pkt 3, B-602): dzień polski, ten sam w rpc i w zapisie zapasowym.
      const deliveryDate = dzisWarszawa();
      const { data: orderId, error: rpcError } = await supabase.rpc('wydaj_z_mrozni', {
        _batch_id: batchId,
        _quantity: quantity,
        _recipient_id: toLocationId,
        _recipient_name: recipientName,
        _recipient_type: recipientType,
        _recipient_address: recipientAddress,
        _driver_id: driverId,
        _truck_id: truckLocationId,
        _delivery_date: deliveryDate,
      });
      if (!rpcError) return { id: orderId as string };
      if (!czyBrakFunkcjiBazy(rpcError)) throw rpcError;

      // 1. Create transfer order
      const { data: order, error: orderError } = await supabase
        .from('transfer_orders')
        .insert({
          recipient_id: toLocationId,
          recipient_name: recipientName,
          recipient_type: recipientType,
          created_by: user.id,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // 2. Get batch info for flavor_name
      const { data: batch, error: batchError } = await supabase
        .from('production_batches')
        .select('*, flavors(name)')
        .eq('id', batchId)
        .single();

      if (batchError) throw batchError;

      // 3. Create transfer order item
      const { error: itemError } = await supabase
        .from('transfer_order_items')
        .insert({
          transfer_order_id: order.id,
          batch_id: batchId,
          flavor_name: (batch as any)?.flavors?.name || 'Unknown',
          quantity,
        });

      if (itemError) throw itemError;

      // 4. Create inventory move (mroźnia → ciężarówka kierowcy)
      const { error: moveError } = await (supabase as any)
        .from('inventory_moves')
        .insert({
          batch_id: batchId,
          from_location: fromLocationId,
          to_location: truckLocationId,
          quantity,
          type: 'transfer',
          created_by: user.id,
        });

      if (moveError) throw moveError;

      // 5. Create delivery_point for the driver
      const { data: deliveryPoint, error: dpError } = await (supabase as any)
        .from('delivery_points')
        .insert({
          driver_id: driverId,
          name: recipientName,
          address: recipientAddress,
          location_id: toLocationId,
          delivery_date: deliveryDate,
          transfer_order_id: order.id,
        })
        .select()
        .single();

      if (dpError) throw dpError;

      // 6. Create delivery_items
      const { error: diError } = await supabase
        .from('delivery_items')
        .insert({
          delivery_point_id: deliveryPoint.id,
          flavor_id: flavorId,
          batch_id: batchId,
          quantity,
        });

      if (diError) throw diError;

      return order;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current_stock'] });
      queryClient.invalidateQueries({ queryKey: ['driver-deliveries'] });
    },
  });
}

export function useRecipients() {
  return useQuery({
    queryKey: ['recipients'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_locations')
        .select('id, name, type')
        .neq('type', 'warehouse')
        .order('name');
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useReturnSources() {
  return useQuery({
    queryKey: ['return_sources'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_locations')
        .select('id, name, type')
        .in('type', ['pos', 'truck'])
        .order('name');
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useReturnStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      batchId,
      fromLocationId,
      quantity,
      notes,
    }: {
      batchId: string;
      fromLocationId: string;
      quantity: number;
      notes: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await (supabase as any)
        .from('inventory_moves')
        .insert({
          batch_id: batchId,
          from_location: fromLocationId,
          to_location: MROZNIA_ID,
          quantity,
          type: 'return',
          notes,
          created_by: user.id,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current_stock'] });
    },
  });
}

export function useReportLoss() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      batchId,
      fromLocationId,
      quantity,
      notes,
    }: {
      batchId: string;
      fromLocationId: string;
      quantity: number;
      notes: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await (supabase as any)
        .from('inventory_moves')
        .insert({
          batch_id: batchId,
          from_location: fromLocationId,
          quantity,
          type: 'loss',
          notes,
          created_by: user.id,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current_stock'] });
    },
  });
}

export interface DemandSummary {
  flavor_id: string;
  flavor_name: string;
  flavor_color: string;
  total_demand: number;
}

export interface PendingOrder {
  id: string;
  client_id: string;
  client_name: string;
  client_type: 'b2b';
  client_address: string;
  delivery_date: string | null;
  status: string;
  created_at: string;
  notes: string | null;
  items: { flavor_id: string; flavor_name: string; quantity: number }[];
}

export function usePendingOrders() {
  return useQuery({
    queryKey: ['pending_orders'],
    queryFn: async () => {
      // Fetch pending/confirmed orders
      const { data: orders, error: ordersError } = await supabase
        .from('b2b_orders')
        .select('id, client_id, delivery_date, status, created_at, notes')
        .in('status', ['submitted', 'accepted', 'ready_for_dispatch'])
        .order('delivery_date', { ascending: true });
      if (ordersError) throw ordersError;
      if (!orders || orders.length === 0) return { orders: [] as PendingOrder[], demandByFlavor: [] as DemandSummary[] };

      // Fetch all items for these orders
      const orderIds = orders.map(o => o.id);
      const { data: items, error: itemsError } = await supabase
        .from('b2b_order_items')
        .select('order_id, flavor_id, quantity, flavors(name, color)')
        .in('order_id', orderIds);
      if (itemsError) throw itemsError;

      // Fetch client profiles and their B2B locations (for address)
      const clientIds = [...new Set(orders.map(o => o.client_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, name')
        .in('user_id', clientIds);
      const profileMap = new Map((profiles || []).map(p => [p.user_id, p.name]));

      // Get B2B locations for addresses
      const { data: b2bLocations } = await supabase
        .from('pos_locations')
        .select('id, name, address, leader_id')
        .eq('type', 'b2b')
        .in('leader_id', clientIds);
      const locationByClient = new Map((b2bLocations || []).map(l => [l.leader_id!, { name: l.name, address: l.address }]));

      // Build order list
      const pendingOrders: PendingOrder[] = orders.map(o => {
        const loc = locationByClient.get(o.client_id);
        return {
          id: o.id,
          client_id: o.client_id,
          client_name: profileMap.get(o.client_id) || 'Nieznany klient',
          client_type: 'b2b' as const,
          client_address: loc?.address || '',
          delivery_date: o.delivery_date,
          status: o.status,
          created_at: o.created_at,
          notes: o.notes ?? null,
          items: (items || [])
            .filter(i => i.order_id === o.id)
            .map(i => ({
              flavor_id: i.flavor_id,
              flavor_name: (i as any).flavors?.name || 'Unknown',
              quantity: i.quantity,
            })),
        };
      });

      // Aggregate demand by flavor
      const demandMap = new Map<string, DemandSummary>();
      for (const item of items || []) {
        const existing = demandMap.get(item.flavor_id);
        if (existing) {
          existing.total_demand += item.quantity;
        } else {
          demandMap.set(item.flavor_id, {
            flavor_id: item.flavor_id,
            flavor_name: (item as any).flavors?.name || 'Unknown',
            flavor_color: (item as any).flavors?.color || '#ccc',
            total_demand: item.quantity,
          });
        }
      }

      return {
        orders: pendingOrders,
        demandByFlavor: Array.from(demandMap.values()).sort((a, b) => b.total_demand - a.total_demand),
      };
    },
    staleTime: 30 * 1000,
  });
}

export { MROZNIA_ID };
