import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface IncomingDelivery {
  id: string;
  /** Nazwa odbiorcy (delivery_points.name, punkt albo lokalizacja klienta). */
  name: string;
  address: string;
  /**
   * Nadawca (#179 pkt 4): auto kierowcy dostawy (pos_locations typu truck z leader_id = driver_id);
   * null, gdy dostawa nie ma kierowcy albo kierowca nie ma auta.
   */
  senderName: string | null;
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

      const { data: points, error } = await supabase
        .from('delivery_points')
        .select('id, name, address, delivered_at, driver_id')
        .eq('location_id', locationId)
        // N6, W-29 R2: także dostawy częściowe czekają na potwierdzenie odbiorcy.
        .in('status', ['delivered', 'partial'])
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

      // #179 pkt 4: nadawca to auto kierowcy dostawy (stan schodzi z auta, useConfirmDelivery). Błąd
      // odczytu aut nie ukrywa dostaw do potwierdzenia: nadawca zostaje pusty („—” na ekranie).
      const driverIds = [
        ...new Set(points.map((p) => p.driver_id).filter((id): id is string => Boolean(id))),
      ];
      const autoKierowcy = new Map<string, string>();
      if (driverIds.length > 0) {
        const { data: trucks, error: trucksErr } = await supabase
          .from('pos_locations')
          .select('id, name, leader_id')
          .eq('type', 'truck')
          .in('leader_id', driverIds);
        if (!trucksErr) {
          for (const t of trucks || []) {
            if (t.leader_id && !autoKierowcy.has(t.leader_id)) autoKierowcy.set(t.leader_id, t.name);
          }
        }
      }

      return points.map((p: any): IncomingDelivery => ({
        id: p.id,
        name: p.name,
        address: p.address,
        senderName: (p.driver_id && autoKierowcy.get(p.driver_id)) || null,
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

      const { data: points, error } = await supabase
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

/** Funkcji nie ma w bazie (stara baza bez N7): PostgREST PGRST202 (ADR-024 pkt 2). */
function czyBrakFunkcjiBazy(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 'PGRST202';
}

export function useConfirmReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (deliveryPointId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // N7 (W-39 R2, K4, B-614, ADR-022): potwierdzenie odbioru i domknięcie powiązanego zapotrzebowania
      // albo zamówienia w jednej transakcji bazy. Stara baza bez funkcji (PGRST202, ADR-024 pkt 2): zapis
      // jak po N6.
      const { error: rpcErr } = await supabase.rpc('potwierdz_odbior', { _point_id: deliveryPointId });
      if (!rpcErr) return;
      if (!czyBrakFunkcjiBazy(rpcErr)) throw rpcErr;

      // 1. Mark as confirmed
      const { error } = await supabase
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

      // BUG-026: Use order_id from transfer_orders for precise matching.
      // N6 (ADR-021 pkt 2, W-30 Z2): bez order_id hook nie zmienia żadnego zapotrzebowania ani
      // zamówienia (bez zgadywania „najnowszego in_route”); W-32: każdy błąd przerywa.
      const { data: dpFull, error: dpFullErr } = await supabase
        .from('delivery_points')
        .select('transfer_order_id')
        .eq('id', deliveryPointId)
        .single();
      if (dpFullErr) throw dpFullErr;

      if (dpFull?.transfer_order_id) {
        const { data: transferOrder, error: transferErr } = await supabase
          .from('transfer_orders')
          .select('recipient_type, order_id')
          .eq('id', dpFull.transfer_order_id)
          .single();
        if (transferErr) throw transferErr;

        if (transferOrder?.order_id) {
          if (transferOrder.recipient_type === 'pos') {
            const { error: requestErr } = await supabase
              .from('pos_requests')
              .update({ status: 'delivered' })
              .eq('id', transferOrder.order_id);
            if (requestErr) throw requestErr;
          } else if (transferOrder.recipient_type === 'b2b') {
            const { error: orderErr } = await supabase
              .from('b2b_orders')
              .update({ status: 'delivered' })
              .eq('id', transferOrder.order_id);
            if (orderErr) throw orderErr;
          }
        }
      }
    },
    // N6, W-32: odświeżenie także po błędzie (potwierdzenie mogło się zapisać).
    onSettled: () => {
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
