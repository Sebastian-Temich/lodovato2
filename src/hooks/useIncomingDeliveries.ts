import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface IncomingDelivery {
  id: string;
  name: string;
  address: string;
  deliveredAt: string | null;
  items: { flavorName: string; quantity: number; batchNumber?: string }[];
}

export interface POSDeliveryHistoryItem {
  id: string;
  name: string;
  address: string;
  status: string;
  deliveredAt: string | null;
  deliveryDate: string;
  recipientConfirmed: boolean;
  recipientConfirmedAt: string | null;
  items: { flavorName: string; quantity: number; batchNumber?: string }[];
}

export function useIncomingDeliveries(locationId: string | undefined) {
  return useQuery({
    queryKey: ['incoming-deliveries', locationId],
    queryFn: async () => {
      if (!locationId) return [];

      const { data: points, error } = await (supabase as any)
        .from('delivery_points')
        .select('id, name, address, delivered_at')
        .eq('location_id', locationId)
        .eq('status', 'delivered')
        .eq('recipient_confirmed', false)
        .is('archived_at', null)
        .order('delivered_at', { ascending: false });

      if (error) throw error;
      if (!points || points.length === 0) return [];

      const pointIds = points.map((p: any) => p.id);
      const { data: items, error: itemsErr } = await supabase
        .from('delivery_items')
        .select('delivery_point_id, quantity, flavors(name), production_batches(batch_number)')
        .in('delivery_point_id', pointIds);

      if (itemsErr) throw itemsErr;

      return points.map((p: any): IncomingDelivery => ({
        id: p.id,
        name: p.name,
        address: p.address,
        deliveredAt: p.delivered_at,
        items: (items || [])
          .filter((i: any) => i.delivery_point_id === p.id)
          .map((i: any) => ({
            flavorName: i.flavors?.name || '?',
            quantity: i.quantity,
            batchNumber: i.production_batches?.batch_number,
          })),
      }));
    },
    enabled: !!locationId,
    refetchInterval: 30_000,
  });
}

export function usePOSDeliveryHistory(locationId: string | undefined) {
  return useQuery({
    queryKey: ['pos-delivery-history', locationId],
    queryFn: async () => {
      if (!locationId) return [];

      const { data: points, error } = await (supabase as any)
        .from('delivery_points')
        .select('id, name, address, status, delivered_at, delivery_date, recipient_confirmed, recipient_confirmed_at')
        .eq('location_id', locationId)
        .is('archived_at', null)
        .order('delivery_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (!points || points.length === 0) return [];

      const pointIds = points.map((p: any) => p.id);
      const { data: items, error: itemsErr } = await supabase
        .from('delivery_items')
        .select('delivery_point_id, quantity, flavors(name), production_batches(batch_number)')
        .in('delivery_point_id', pointIds);

      if (itemsErr) throw itemsErr;

      return points.map((p: any): POSDeliveryHistoryItem => ({
        id: p.id,
        name: p.name,
        address: p.address,
        status: p.status,
        deliveredAt: p.delivered_at,
        deliveryDate: p.delivery_date,
        recipientConfirmed: p.recipient_confirmed,
        recipientConfirmedAt: p.recipient_confirmed_at,
        items: (items || [])
          .filter((i: any) => i.delivery_point_id === p.id)
          .map((i: any) => ({
            flavorName: i.flavors?.name || '?',
            quantity: i.quantity,
            batchNumber: i.production_batches?.batch_number,
          })),
      }));
    },
    enabled: !!locationId,
  });
}

export function useConfirmReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (deliveryPointId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // 1. Mark as confirmed
      const { error } = await (supabase as any)
        .from('delivery_points')
        .update({
          recipient_confirmed: true,
          recipient_confirmed_at: new Date().toISOString(),
        })
        .eq('id', deliveryPointId);
      if (error) throw error;

      // 2. Get delivery point location_id
      const { data: dp, error: dpErr } = await supabase
        .from('delivery_points')
        .select('location_id')
        .eq('id', deliveryPointId)
        .single();
      if (dpErr) throw dpErr;

      // 3. Get delivery items with batch info
      const { data: items, error: itemsErr } = await supabase
        .from('delivery_items')
        .select('batch_id, quantity')
        .eq('delivery_point_id', deliveryPointId);
      if (itemsErr) throw itemsErr;

      // BUG-016: Stock already moved truck→destination on delivery confirm.
      // Receipt confirmation only updates order status, no inventory moves needed.

      // BUG-026: Use order_id from transfer_orders for precise matching
      const { data: dpFull } = await supabase
        .from('delivery_points')
        .select('transfer_order_id')
        .eq('id', deliveryPointId)
        .single();

      if (dpFull?.transfer_order_id) {
        const { data: transferOrder } = await (supabase as any)
          .from('transfer_orders')
          .select('recipient_type, recipient_id, order_id')
          .eq('id', dpFull.transfer_order_id)
          .single();

        if (transferOrder) {
          if (transferOrder.order_id) {
            // Precise matching via order_id
            if (transferOrder.recipient_type === 'pos') {
              await supabase.from('pos_requests').update({ status: 'delivered' }).eq('id', transferOrder.order_id);
            } else if (transferOrder.recipient_type === 'b2b') {
              await supabase.from('b2b_orders').update({ status: 'delivered' }).eq('id', transferOrder.order_id);
            }
          } else {
            // Fallback: heuristic matching for old data without order_id
            if (transferOrder.recipient_type === 'pos' && transferOrder.recipient_id) {
              const { data: posReq } = await supabase
                .from('pos_requests')
                .select('id')
                .eq('location_id', transferOrder.recipient_id)
                .eq('status', 'in_route')
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle();
              if (posReq) {
                await supabase.from('pos_requests').update({ status: 'delivered' }).eq('id', posReq.id);
              }
            } else if (transferOrder.recipient_type === 'b2b' && transferOrder.recipient_id) {
              const { data: location } = await supabase
                .from('pos_locations')
                .select('leader_id')
                .eq('id', transferOrder.recipient_id)
                .maybeSingle();
              if (location?.leader_id) {
                const { data: b2bOrder } = await supabase
                  .from('b2b_orders')
                  .select('id')
                  .eq('client_id', location.leader_id)
                  .eq('status', 'in_route')
                  .order('updated_at', { ascending: false })
                  .limit(1)
                  .maybeSingle();
                if (b2bOrder) {
                  await supabase.from('b2b_orders').update({ status: 'delivered' }).eq('id', b2bOrder.id);
                }
              }
            }
          }
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incoming-deliveries'] });
      queryClient.invalidateQueries({ queryKey: ['pos-stock'] });
      queryClient.invalidateQueries({ queryKey: ['pos-location-summary'] });
      queryClient.invalidateQueries({ queryKey: ['pos-latest-shortages'] });
      queryClient.invalidateQueries({ queryKey: ['pos-delivery-history'] });
      queryClient.invalidateQueries({ queryKey: ['admin-location-details'] });
      queryClient.invalidateQueries({ queryKey: ['current_stock'] });
      queryClient.invalidateQueries({ queryKey: ['b2b-orders'] });
      queryClient.invalidateQueries({ queryKey: ['pos-requests'] });
    },
  });
}
