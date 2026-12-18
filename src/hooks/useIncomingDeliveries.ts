import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { numerZamowienia, zapytanieZNumerem } from '@/lib/numerZamowienia';

/** Pozycja dostawy na liście odbiorcy. */
export interface PozycjaDostawy {
  flavorName: string;
  quantity: number;
  batchNumber?: string;
}

export interface IncomingDelivery {
  id: string;
  /** Nazwa odbiorcy (delivery_points.name, punkt albo lokalizacja klienta). */
  name: string;
  address: string;
  /**
   * Nadawca (#179 pkt 4): auto dostawy (delivery_points.truck_id, N16), a bez niego auto kierowcy
   * (pos_locations typu truck z leader_id = driver_id); null, gdy nie da się go ustalić.
   */
  senderName: string | null;
  /**
   * Numer zamówienia w oknie potwierdzenia (W-85 Z1): numer zamówienia B2B, a bez niego (zapotrzebowanie
   * punktu, stara baza) skrót identyfikatora zamówienia albo dostawy, jak na tablicy logistyki.
   */
  orderLabel: string;
  /**
   * Stan przystanku: `pending` (w drodze, N16) albo `delivered`/`partial` (dostarczona przed N16 i czeka
   * na potwierdzenie odbiorcy, ADR-039 pkt 5).
   */
  status: string;
  deliveryDate: string | null;
  deliveredAt: string | null;
  items: PozycjaDostawy[];
}

/** Dostawa potwierdzona przez odbiorcę („Historia” w „Dostawach”, W-85 R8). */
export interface PotwierdzonaDostawa {
  id: string;
  name: string;
  senderName: string | null;
  orderLabel: string;
  recipientConfirmedAt: string;
  items: PozycjaDostawy[];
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

/** Okno „Historii” dostaw odbiorcy w dniach (W-85 R8, K8). */
export const DNI_HISTORII_DOSTAW = 30;

/** Najwcześniejsza chwila potwierdzenia w „Historii”: `teraz` minus 30 dni (ISO). */
export function granicaHistoriiDostaw(teraz: Date = new Date()): string {
  return new Date(teraz.getTime() - DNI_HISTORII_DOSTAW * 24 * 60 * 60 * 1000).toISOString();
}

interface WierszPrzystanku {
  id: string;
  name: string;
  address: string;
  status: string;
  delivery_date: string | null;
  delivered_at: string | null;
  driver_id: string | null;
  truck_id?: string | null;
  transfer_order_id: string | null;
  recipient_confirmed_at?: string | null;
}

interface DodatkiDostaw {
  pozycje: (id: string) => PozycjaDostawy[];
  nadawca: (p: WierszPrzystanku) => string | null;
  numer: (p: WierszPrzystanku) => string;
}

/**
 * Pozycje, nadawca i numer zamówienia dla przystanków odbiorcy. Błąd odczytu aut albo numerów nie ukrywa
 * dostaw (nadawca „—”, skrót identyfikatora zamiast numeru); błąd pozycji przerywa, bo bez nich odbiorca
 * nie wie, co potwierdza.
 */
async function dodatkiDostaw(punkty: WierszPrzystanku[]): Promise<DodatkiDostaw> {
  const idPunktow = punkty.map((p) => p.id);
  const { data: items, error: itemsErr } = await supabase
    .from('delivery_items')
    .select('delivery_point_id, quantity, flavors(name), production_batches(batch_number)')
    .in('delivery_point_id', idPunktow);
  if (itemsErr) throw itemsErr;

  // #179 pkt 4, ADR-039 pkt 1: nadawca to auto dostawy, a bez niego (stare przystanki) auto kierowcy.
  const autoKierowcy = new Map<string, string>();
  const nazwyAut = new Map<string, string>();
  const kierowcy = [...new Set(punkty.map((p) => p.driver_id).filter((id): id is string => Boolean(id)))];
  if (kierowcy.length > 0) {
    const { data: trucks, error: trucksErr } = await supabase
      .from('pos_locations')
      .select('id, name, leader_id')
      .eq('type', 'truck')
      .in('leader_id', kierowcy);
    if (!trucksErr) {
      for (const t of trucks || []) {
        nazwyAut.set(t.id, t.name);
        if (t.leader_id && !autoKierowcy.has(t.leader_id)) autoKierowcy.set(t.leader_id, t.name);
      }
    }
  }
  const brakujaceAuta = [
    ...new Set(punkty.map((p) => p.truck_id).filter((id): id is string => Boolean(id) && !nazwyAut.has(id as string))),
  ];
  if (brakujaceAuta.length > 0) {
    const { data: auta, error: autaErr } = await supabase.from('pos_locations').select('id, name').in('id', brakujaceAuta);
    if (!autaErr) for (const a of auta || []) nazwyAut.set(a.id, a.name);
  }

  // W-85 Z1: numer zamówienia przez zlecenie wydania (transfer_orders.order_id → b2b_orders.order_number).
  const zamowienieZlecenia = new Map<string, string>();
  const numery = new Map<string, string>();
  const zlecenia = [...new Set(punkty.map((p) => p.transfer_order_id).filter((id): id is string => Boolean(id)))];
  if (zlecenia.length > 0) {
    const { data: transfery, error: toErr } = await supabase
      .from('transfer_orders')
      .select('id, recipient_type, order_id')
      .in('id', zlecenia);
    if (!toErr) {
      const zamowieniaB2B: string[] = [];
      for (const t of transfery || []) {
        if (!t.order_id) continue;
        zamowienieZlecenia.set(t.id, t.order_id);
        if (t.recipient_type === 'b2b') zamowieniaB2B.push(t.order_id);
      }
      if (zamowieniaB2B.length > 0) {
        const { data, error } = await zapytanieZNumerem((zNumerem) =>
          supabase
            .from('b2b_orders')
            .select(zNumerem ? 'id, order_number' : 'id')
            .in('id', [...new Set(zamowieniaB2B)]),
        );
        if (!error) {
          for (const z of (data ?? []) as { id: string; order_number?: string | null }[]) {
            if (z.order_number) numery.set(z.id, z.order_number);
          }
        }
      }
    }
  }

  return {
    pozycje: (id) =>
      (items || [])
        .filter((i) => i.delivery_point_id === id)
        .map((i) => ({
          flavorName: (i as { flavors?: { name?: string } | null }).flavors?.name || '?',
          quantity: i.quantity,
          batchNumber: (i as { production_batches?: { batch_number?: string } | null }).production_batches?.batch_number,
        })),
    nadawca: (p) =>
      (p.truck_id && nazwyAut.get(p.truck_id)) || (p.driver_id && autoKierowcy.get(p.driver_id)) || null,
    numer: (p) => {
      const zamowienieId = p.transfer_order_id ? zamowienieZlecenia.get(p.transfer_order_id) : undefined;
      return numerZamowienia(
        { id: zamowienieId ?? p.id, order_number: zamowienieId ? numery.get(zamowienieId) : null },
        'koniec4',
        { przedSkrotem: '#' },
      );
    },
  };
}

/**
 * Dostawy „W drodze” odbiorcy (W-85 R2, R8; ADR-039 pkt 7): przystanki lokalizacji odbiorcy w trasie
 * (`pending`) niezależnie od daty dostawy (karta, „Przypadki brzegowe”), oraz dostawy dostarczone przed
 * N16, które dalej czekają na potwierdzenie odbiorcy (`delivered`/`partial` bez `recipient_confirmed`).
 * Długość listy to licznik „do potwierdzenia” na Starcie punktu.
 */
export function useIncomingDeliveries(locationId: string | undefined) {
  return useQuery({
    queryKey: ['incoming-deliveries', locationId],
    queryFn: async (): Promise<IncomingDelivery[]> => {
      if (!locationId) return [];

      const { data: points, error } = await supabase
        .from('delivery_points')
        .select('id, name, address, status, delivery_date, delivered_at, driver_id, truck_id, transfer_order_id')
        .eq('location_id', locationId)
        .in('status', ['pending', 'delivered', 'partial'])
        .eq('recipient_confirmed', false)
        .is('archived_at', null)
        .order('created_at', { ascending: true });

      if (error) throw error;
      if (!points || points.length === 0) return [];

      const punkty = points as WierszPrzystanku[];
      const dodatki = await dodatkiDostaw(punkty);
      return punkty.map((p) => ({
        id: p.id,
        name: p.name,
        address: p.address,
        senderName: dodatki.nadawca(p),
        orderLabel: dodatki.numer(p),
        status: p.status,
        deliveryDate: p.delivery_date,
        deliveredAt: p.delivered_at,
        items: dodatki.pozycje(p.id),
      }));
    },
    enabled: !!locationId,
    refetchInterval: 30_000,
  });
}

/**
 * „Historia” dostaw odbiorcy (W-85 R8, K8): przystanki lokalizacji potwierdzone przez odbiorcę w ostatnich
 * 30 dniach, od najnowszego potwierdzenia. Klucz z przedrostkiem `incoming-deliveries`, więc odświeżają go
 * te same unieważnienia co „W drodze” (potwierdzenie, zmiany na żywo).
 */
export function useHistoriaDostawOdbiorcy(locationId: string | undefined) {
  return useQuery({
    queryKey: ['incoming-deliveries', 'historia', locationId],
    queryFn: async (): Promise<PotwierdzonaDostawa[]> => {
      if (!locationId) return [];

      const { data: points, error } = await supabase
        .from('delivery_points')
        .select('id, name, address, status, delivery_date, delivered_at, driver_id, truck_id, transfer_order_id, recipient_confirmed_at')
        .eq('location_id', locationId)
        .eq('recipient_confirmed', true)
        .gte('recipient_confirmed_at', granicaHistoriiDostaw())
        .is('archived_at', null)
        .order('recipient_confirmed_at', { ascending: false });

      if (error) throw error;
      if (!points || points.length === 0) return [];

      const punkty = (points as WierszPrzystanku[]).filter((p) => p.recipient_confirmed_at);
      if (punkty.length === 0) return [];
      const dodatki = await dodatkiDostaw(punkty);
      return punkty.map((p) => ({
        id: p.id,
        name: p.name,
        senderName: dodatki.nadawca(p),
        orderLabel: dodatki.numer(p),
        recipientConfirmedAt: p.recipient_confirmed_at as string,
        items: dodatki.pozycje(p.id),
      }));
    },
    enabled: !!locationId,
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

/** Komunikaty potwierdzenia dostawy (karta W-85, „Stany ekranu”). */
export const KOMUNIKAT_DOSTAWY = {
  sukces: 'Dostawa potwierdzona.',
  juzPotwierdzona: 'Ta dostawa jest już potwierdzona.',
  brakDostepu: 'Nie masz dostępu do tej dostawy.',
  blad: 'Nie udało się potwierdzić dostawy. Spróbuj ponownie.',
} as const;

export type RodzajBleduPotwierdzenia = 'juzPotwierdzona' | 'brakDostepu' | 'blad';

/**
 * Rodzaj błędu potwierdzenia z odpowiedzi bazy (karta W-85, „Odpowiedzi i błędy”): `P0001` z komunikatem
 * „już potwierdzona” (drugie potwierdzenie, W-85/K6), `42501` (konto spoza odbiorcy), każdy inny błąd.
 */
export function rodzajBleduPotwierdzenia(error: unknown): RodzajBleduPotwierdzenia {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  if (code === 'P0001' && typeof message === 'string' && message.includes('już potwierdzona')) return 'juzPotwierdzona';
  if (code === '42501') return 'brakDostepu';
  return 'blad';
}

/**
 * Potwierdzenie dostawy przez odbiorcę (W-85 R1–R4; ADR-039 pkt 3, 5): przystanek w drodze przez
 * `potwierdz_dostawe_odbiorcy` (towar z auta do odbiorcy, przystanek i zamówienie dostarczone w jednej
 * transakcji), a dostawa dostarczona przed N16 przez `potwierdz_odbior` (samo potwierdzenie odbioru, towar
 * przeniesiony już przy dostawie). Bez zapisu wprost do tabel: strażnik przystanku odrzuca go z API.
 */
export function usePotwierdzDostawe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (dostawa: Pick<IncomingDelivery, 'id' | 'status'>) => {
      const { error } =
        dostawa.status === 'pending'
          ? await supabase.rpc('potwierdz_dostawe_odbiorcy', { _point_id: dostawa.id })
          : await supabase.rpc('potwierdz_odbior', { _point_id: dostawa.id });
      if (error) throw error;
    },
    // Odświeżenie także po błędzie: „już potwierdzona” pokazuje odświeżoną listę (karta W-85).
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
