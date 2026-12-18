import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { dzisWarszawa } from '@/lib/dataLokalna';
import { czyBrakKolumnyNumeru, zapytanieZNumerem } from '@/lib/numerZamowienia';
import { miejsceZKolumn, type Miejsce } from '@/components/mapa/stale';
import type { DeliveryPoint, DeliveryItem, TruckStockItem } from '@/types/driver';

/**
 * Miejsca lokalizacji (W-80; ADR-035 pkt 2–3): id lokalizacji → `pos_locations.lat/lng`, tylko
 * lokalizacje z obiema współrzędnymi. Stara baza bez kolumn (42703, PGRST204, przed migracją N14):
 * pusta mapa, bez błędu. Bez wyszukiwania adresów (ADR-036 pkt 3).
 */
export async function miejscaLokalizacji(ids: (string | null | undefined)[]): Promise<Map<string, Miejsce>> {
  const miejsca = new Map<string, Miejsce>();
  const unikalne = [...new Set(ids.filter((id): id is string => !!id))];
  if (unikalne.length === 0) return miejsca;
  const { data, error } = await supabase.from('pos_locations').select('id, lat, lng').in('id', unikalne);
  if (error) {
    if (czyBrakKolumnyNumeru(error)) return miejsca;
    throw error;
  }
  for (const l of (data ?? []) as { id: string; lat: number | null; lng: number | null }[]) {
    const miejsce = miejsceZKolumn(l.lat, l.lng);
    if (miejsce) miejsca.set(l.id, miejsce);
  }
  return miejsca;
}

/**
 * Miejsce punktu trasy przy wyświetlaniu (ADR-035 pkt 2): z lokalizacji odbiorcy (odczyt na żywo, więc
 * pinezka przesunięta po przypisaniu działa od razu), a bez niego z `delivery_points.lat/lng`.
 */
export function miejscePunktuTrasy(
  lokalizacjaId: string | null | undefined,
  miejsca: Map<string, Miejsce>,
  lat: number | null | undefined,
  lng: number | null | undefined,
): Miejsce | null {
  return (lokalizacjaId ? miejsca.get(lokalizacjaId) : undefined) ?? miejsceZKolumn(lat, lng);
}

/**
 * Numery zamówień B2B dostaw (W-61/K11, Z9; ADR-030 pkt 10): delivery_points.transfer_order_id →
 * transfer_orders z recipient_type 'b2b' → b2b_orders.order_number. Zlecenie typu pos albo brak zlecenia:
 * bez numeru. Stara baza bez kolumny (42703, PGRST204): bez numerów, bez błędu (W-61/K12). Mapa
 * id zlecenia → numer.
 */
export async function numeryZamowienDostaw(zlecenia: (string | null)[]): Promise<Map<string, string>> {
  const numery = new Map<string, string>();
  const idZlecen = [...new Set(zlecenia.filter((id): id is string => !!id))];
  if (idZlecen.length === 0) return numery;

  const { data: transfery, error: toErr } = await supabase
    .from('transfer_orders')
    .select('id, recipient_type, order_id')
    .in('id', idZlecen);
  if (toErr) throw toErr;
  const zleceniaB2B = (transfery ?? []).filter((t) => t.recipient_type === 'b2b' && t.order_id);
  if (zleceniaB2B.length === 0) return numery;

  const idZamowien = [...new Set(zleceniaB2B.map((t) => t.order_id as string))];
  const { data, error: zamErr } = await zapytanieZNumerem((zNumerem) =>
    supabase
      .from('b2b_orders')
      .select(zNumerem ? 'id, order_number' : 'id')
      .in('id', idZamowien),
  );
  if (zamErr) throw zamErr;
  const zamowienia = (data ?? []) as { id: string; order_number?: string | null }[];
  const numerZamowienia = new Map(zamowienia.map((z) => [z.id, z.order_number]));
  for (const t of zleceniaB2B) {
    const numer = numerZamowienia.get(t.order_id as string);
    if (numer) numery.set(t.id, numer);
  }
  return numery;
}

// Fetch today's delivery points for the logged-in driver
export function useDriverDeliveries() {
  return useQuery({
    queryKey: ['driver-deliveries'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // N8 (ADR-025 pkt 2, B-602): dzień polski, nie UTC.
      const today = dzisWarszawa();

      const { data: points, error } = await supabase
        .from('delivery_points')
        .select('*')
        .eq('driver_id', user.id)
        .eq('delivery_date', today)
        .order('created_at');

      if (error) throw error;
      if (!points || points.length === 0) return [];

      // Fetch items for all points
      const pointIds = points.map((p) => p.id);
      const { data: items, error: itemsError } = await supabase
        .from('delivery_items')
        .select('*, flavors(name, color)')
        .in('delivery_point_id', pointIds);

      if (itemsError) throw itemsError;

      const numery = await numeryZamowienDostaw(points.map((p) => p.transfer_order_id));
      // W-80 (ADR-035 pkt 2): miejsce z lokalizacji odbiorcy, bez wyszukiwania adresów.
      const miejsca = await miejscaLokalizacji(points.map((p) => p.location_id));

      // Map to our types
      return points.map((p): DeliveryPoint => {
        const miejsce = miejscePunktuTrasy(p.location_id, miejsca, p.lat, p.lng);
        return {
        id: p.id,
        name: p.name,
        address: p.address,
        status: p.status as 'pending' | 'delivered',
        deliveredAt: p.delivered_at
          ? new Date(p.delivered_at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })
          : null,
        deliveryDate: p.delivery_date,
        locationId: p.location_id,
        lat: miejsce?.lat ?? null,
        lng: miejsce?.lng ?? null,
        orderNumber: (p.transfer_order_id && numery.get(p.transfer_order_id)) || null,
        items: (items || [])
          .filter((i) => i.delivery_point_id === p.id)
          .map((i): DeliveryItem => ({
            id: i.id,
            flavorId: i.flavor_id,
            flavorName: (i.flavors as any)?.name ?? '?',
            color: (i.flavors as any)?.color ?? '#ccc',
            quantity: i.quantity,
            batchId: (i as any).batch_id ?? null,
          })),
        };
      });
    },
    refetchInterval: 30_000,
  });
}

// Fetch truck stock for the logged-in driver
export function useTruckStock() {
  return useQuery({
    queryKey: ['truck-stock'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Find truck location for this driver
      const { data: truck, error: truckErr } = await supabase
        .from('pos_locations')
        .select('id')
        .eq('type', 'truck')
        .eq('leader_id', user.id)
        .maybeSingle();

      if (truckErr) throw truckErr;
      if (!truck) return [];

      const { data: stock, error: stockErr } = await supabase
        .from('current_stock')
        .select('*')
        .eq('location_id', truck.id)
        .gt('current_qty', 0);

      if (stockErr) throw stockErr;

      // Aggregate per flavor
      const map = new Map<string, TruckStockItem>();
      for (const row of stock || []) {
        const key = row.flavor_id!;
        const existing = map.get(key);
        if (existing) {
          existing.totalQuantity += Number(row.current_qty ?? 0);
        } else {
          map.set(key, {
            flavorId: key,
            flavorName: row.flavor_name ?? '?',
            flavorColor: row.flavor_color ?? '#ccc',
            totalQuantity: Number(row.current_qty ?? 0),
          });
        }
      }
      return Array.from(map.values());
    },
    refetchInterval: 30_000,
  });
}

// Potwierdzenie dostawy przez kierowcę (potwierdz_dostawe z podpisem i zapisem zapasowym wprost do tabel)
// usunięte w N16 (W-85 R5, R6, K7; ADR-039 pkt 7): dostawę potwierdza odbiorca w „Dostawach”
// (usePotwierdzDostawe w useIncomingDeliveries.ts).
