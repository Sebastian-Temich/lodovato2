import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { geocodeAddress } from '@/lib/geocode';
import { dzisWarszawa } from '@/lib/dataLokalna';
import { czyBrakKolumnyNumeru, zapytanieZNumerem } from '@/lib/numerZamowienia';
import { miejsceZKolumn, type Miejsce } from '@/components/mapa/stale';
import { miejscaLokalizacji, miejscePunktuTrasy, numeryZamowienDostaw } from '@/hooks/useDeliveries';
import type { DeliveryItem, DeliveryPoint } from '@/types/driver';

const MROZNIA_ID = '4e26573c-b007-4136-aea4-c2ba110dcda2';

/** Funkcji nie ma w bazie (stara baza bez N7): PostgREST PGRST202 (ADR-024 pkt 2). */
function czyBrakFunkcjiBazy(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 'PGRST202';
}

// ── Truck location for logged-in logistics user ──
export function useLogisticsTruckId() {
  return useQuery({
    queryKey: ['logistics-truck-id'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      const { data } = await supabase
        .from('pos_locations')
        .select('id')
        .eq('type', 'truck')
        .eq('leader_id', user.id)
        .maybeSingle();
      return data?.id ?? null;
    },
    staleTime: 5 * 60 * 1000,
  });
}

// ── Freezer summary (read-only) ──
export interface FreezerRow {
  flavor_id: string;
  flavor_name: string;
  flavor_color: string;
  flavor_category: string;
  total_full_qty: number;
  total_leftover_qty: number;
}

export function useLogisticsFreezer() {
  return useQuery({
    queryKey: ['freezer_summary'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('freezer_summary')
        .select('*')
        .order('flavor_name');
      if (error) throw error;
      return data as FreezerRow[];
    },
    staleTime: 30_000,
  });
}

// ── B2B orders with status accepted ──
export interface AcceptedOrderItem {
  id: string;
  flavor_id: string;
  flavor_name: string;
  quantity: number;
}

export interface ShortageOrderItem {
  id: string;
  shortage_type: string; // 'classic' | 'category' | 'dry'
  reference_key: string; // 'cream' | 'Owocowe' | dry_product_id
  quantity: number;
}

export interface AcceptedOrder {
  id: string;
  /** Numer zamówienia B2B (N12, ADR-030); brak dla zapotrzebowań punktów i na starej bazie. */
  order_number?: string | null;
  client_id: string;
  client_name: string;
  delivery_date: string | null;
  status: string;
  notes: string | null;
  source: 'b2b' | 'pos';
  location_id?: string;
  items: AcceptedOrderItem[];
  shortageItems?: ShortageOrderItem[];
  /** Kierowca trasy w drodze (kolumna „W trasie”, W-72); brak przed przydziałem trasy. */
  kierowca?: string | null;
  /**
   * Chwila załadunku (utworzenia przystanku w drodze, delivery_points.created_at) karty „W trasie”; do
   * znacznika czekania na potwierdzenie odbiorcy (W-87 R5). Brak, gdy zamówienie nie ma przystanku.
   */
  zaladowano?: string | null;
}

// ── Kolumna „Dostarczone” i znacznik czekania (W-87) ──
const DOBA_MS = 24 * 60 * 60 * 1000;
/** Karta jest w „Dostarczone” przez tyle pełnych dób od potwierdzenia (W-87 R2, Z6). */
export const DOBY_DOSTARCZONYCH = 7;
/** Znacznik czekania na karcie „W trasie” od tylu pełnych dób od załadunku (W-87 R5, Z6). */
export const DOBY_DO_ZNACZNIKA = 2;

/** Pełne doby (24 h, nie dni kalendarzowe; W-87 Z6) od chwili `od` do `teraz`. */
export function pelneDobyOd(od: string, teraz: Date = new Date()): number {
  return Math.floor((teraz.getTime() - new Date(od).getTime()) / DOBA_MS);
}

/** Granica okna „Dostarczone”: chwila 7 × 24 h przed `teraz` (ISO). */
export function granicaDostarczonych(teraz: Date = new Date()): string {
  return new Date(teraz.getTime() - DOBY_DOSTARCZONYCH * DOBA_MS).toISOString();
}

/** Potwierdzenie `potwierdzono` mieści się w oknie „Dostarczone” (ostatnie 7 × 24 h, W-87 R2). */
export function czyWOknieDostarczonych(potwierdzono: string, teraz: Date = new Date()): boolean {
  return new Date(potwierdzono).getTime() >= new Date(granicaDostarczonych(teraz)).getTime();
}

/** Karta kolumny „Dostarczone” (W-87): przystanek potwierdzony przez odbiorcę. */
export interface ZamowienieDostarczone {
  /** Identyfikator przystanku (delivery_points.id). */
  id: string;
  /** Zamówienie B2B albo zapotrzebowanie punktu zlecenia przystanku; brak dla przystanku bez zlecenia. */
  zamowienieId: string | null;
  /** Numer zamówienia B2B (ADR-030); brak dla punktów i na starej bazie. */
  order_number: string | null;
  source: 'b2b' | 'pos';
  /** Odbiorca z przystanku (delivery_points.name). */
  odbiorca: string;
  /** Chwila potwierdzenia przez odbiorcę (recipient_confirmed_at, ISO). */
  potwierdzono: string;
  pozycje: { id: string; flavor_name: string; quantity: number }[];
}

/**
 * Dostawy potwierdzone przez odbiorcę w ostatnich 7 × 24 h (W-87 R1, R2, Z6), od najnowszego
 * potwierdzenia: przystanki z `recipient_confirmed_at` w oknie, bez zarchiwizowanych; pozycje z
 * delivery_items (to, co dowieziono); rodzaj i numer zamówienia przez zlecenie. Dane starsze zostają w
 * bazie (R3): okno ogranicza tylko zapytanie. Klient jako parametr, żeby test integracyjny pytał bazę
 * sesją logistyka (W-87/K2).
 */
export async function pobierzDostarczone(
  klient: typeof supabase,
  teraz: Date = new Date(),
): Promise<ZamowienieDostarczone[]> {
  const { data: punktyDane, error } = await klient
    .from('delivery_points')
    .select('id, name, transfer_order_id, recipient_confirmed_at')
    .eq('recipient_confirmed', true)
    .gte('recipient_confirmed_at', granicaDostarczonych(teraz))
    .is('archived_at', null)
    .order('recipient_confirmed_at', { ascending: false });
  if (error) throw error;
  const punkty = ((punktyDane ?? []) as {
    id: string;
    name: string;
    transfer_order_id: string | null;
    recipient_confirmed_at: string | null;
  }[])
    .flatMap((p) => (p.recipient_confirmed_at && czyWOknieDostarczonych(p.recipient_confirmed_at, teraz) ? [{ ...p, potwierdzono: p.recipient_confirmed_at }] : []))
    .sort((a, b) => new Date(b.potwierdzono).getTime() - new Date(a.potwierdzono).getTime());
  if (punkty.length === 0) return [];

  const idZlecen = [...new Set(punkty.flatMap((p) => (p.transfer_order_id ? [p.transfer_order_id] : [])))];
  const pusto = Promise.resolve({ data: [], error: null });
  const [pozycjeWynik, zleceniaWynik] = await Promise.all([
    klient.from('delivery_items').select('id, delivery_point_id, quantity, flavors(name)').in('delivery_point_id', punkty.map((p) => p.id)),
    idZlecen.length > 0 ? klient.from('transfer_orders').select('id, recipient_type, order_id').in('id', idZlecen) : pusto,
  ]);
  if (pozycjeWynik.error) throw pozycjeWynik.error;
  if (zleceniaWynik.error) throw zleceniaWynik.error;
  const pozycje = (pozycjeWynik.data ?? []) as { id: string; delivery_point_id: string; quantity: number; flavors?: { name?: string } | null }[];
  const zlecenia = new Map(
    ((zleceniaWynik.data ?? []) as { id: string; recipient_type: string | null; order_id: string | null }[]).map((z) => [z.id, z]),
  );

  const idZamowienB2b = [...new Set([...zlecenia.values()].flatMap((z) => (z.recipient_type === 'b2b' && z.order_id ? [z.order_id] : [])))];
  const numery = new Map<string, string | null>();
  if (idZamowienB2b.length > 0) {
    const { data, error: numErr } = await zapytanieZNumerem((zNumerem) =>
      klient.from('b2b_orders').select(zNumerem ? 'id, order_number' : 'id').in('id', idZamowienB2b),
    );
    if (numErr) throw numErr;
    for (const z of (data ?? []) as { id: string; order_number?: string | null }[]) numery.set(z.id, z.order_number ?? null);
  }

  return punkty.map((p): ZamowienieDostarczone => {
    const zlecenie = p.transfer_order_id ? zlecenia.get(p.transfer_order_id) : undefined;
    const zamowienieId = zlecenie?.order_id ?? null;
    const source = zlecenie?.recipient_type === 'b2b' ? 'b2b' : 'pos';
    return {
      id: p.id,
      zamowienieId,
      order_number: source === 'b2b' && zamowienieId ? numery.get(zamowienieId) ?? null : null,
      source,
      odbiorca: p.name,
      potwierdzono: p.potwierdzono,
      pozycje: pozycje
        .filter((i) => i.delivery_point_id === p.id)
        .map((i) => ({ id: i.id, flavor_name: i.flavors?.name || '?', quantity: i.quantity })),
    };
  });
}

/**
 * Kolumna „Dostarczone” Kompletacji (W-87). Klucz z przedrostkiem `logistics-w-trasie`, więc zmiany na
 * żywo `delivery_points`, `transfer_orders` i `b2b_orders` (wpisy W_TRASIE w src/lib/naZywo.ts, ADR-033)
 * przenoszą kartę z „W trasie” do „Dostarczone” bez odświeżania strony (W-87/K3), bez nowego wpisu w mapie.
 */
export function useZamowieniaDostarczone() {
  return useQuery({
    queryKey: ['logistics-w-trasie', 'dostarczone'],
    queryFn: () => pobierzDostarczone(supabase),
    // Jak „W trasie”: zapas, gdy kanał zmian na żywo nie działa.
    refetchInterval: 30_000,
  });
}

export function useAcceptedOrders() {
  return useQuery({
    queryKey: ['logistics-accepted-orders'],
    queryFn: async () => {
      // N12 (W-61/K12, ADR-030 pkt 12): stara baza bez order_number → jedno ponowienie bez tej kolumny.
      const { data, error } = await zapytanieZNumerem((zNumerem) =>
        supabase
          .from('b2b_orders')
          .select(zNumerem ? 'id, client_id, delivery_date, status, notes, order_number' : 'id, client_id, delivery_date, status, notes')
          .in('status', ['submitted', 'accepted', 'ready_for_dispatch'])
          .is('archived_at', null)
          .order('delivery_date', { ascending: true }),
      );
      if (error) throw error;
      const orders = data as {
        id: string;
        client_id: string;
        delivery_date: string | null;
        status: string;
        notes: string | null;
        order_number?: string | null;
      }[] | null;
      if (!orders || orders.length === 0) return [];

      const orderIds = orders.map(o => o.id);
      const clientIds = [...new Set(orders.map(o => o.client_id))];

      const [{ data: items }, { data: profiles }] = await Promise.all([
        supabase.from('b2b_order_items').select('id, order_id, flavor_id, quantity, flavors(name)').in('order_id', orderIds),
        supabase.from('profiles').select('user_id, name').in('user_id', clientIds),
      ]);

      const profileMap = new Map((profiles || []).map(p => [p.user_id, p.name]));

      return orders.map((o): AcceptedOrder => ({
        id: o.id,
        order_number: o.order_number ?? null,
        client_id: o.client_id,
        client_name: profileMap.get(o.client_id) || 'Nieznany',
        delivery_date: o.delivery_date,
        status: o.status,
        notes: o.notes,
        source: 'b2b',
        items: (items || [])
          .filter(i => i.order_id === o.id)
          .map(i => ({
            id: i.id,
            flavor_id: i.flavor_id,
            flavor_name: (i as any).flavors?.name || '?',
            quantity: i.quantity,
          })),
      }));
    },
    staleTime: 30_000,
  });
}

// ── Update order status ──
export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, status, source = 'b2b' }: { orderId: string; status: string; source?: 'b2b' | 'pos' }) => {
      if (source === 'pos') {
        const { error } = await supabase
          .from('pos_requests')
          .update({ status })
          .eq('id', orderId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('b2b_orders')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', orderId);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['logistics-accepted-orders'] });
      qc.invalidateQueries({ queryKey: ['logistics-pos-orders'] });
      qc.invalidateQueries({ queryKey: ['logistics-deliveries'] });
    },
  });
}

// ── POS orders ──
export function usePOSOrders() {
  return useQuery({
    queryKey: ['logistics-pos-orders'],
    queryFn: async () => {
      const { data: requests, error } = await supabase
        .from('pos_requests')
        .select('id, location_id, created_by, created_at, status, notes')
        .in('status', ['submitted', 'accepted'])
        .is('archived_at', null)
        .order('created_at', { ascending: true });
      if (error) throw error;
      if (!requests || requests.length === 0) return [];

      const requestIds = requests.map(r => r.id);
      const locationIds = [...new Set(requests.map(r => r.location_id))];

      const [{ data: shortageItems }, { data: locations }] = await Promise.all([
        supabase.from('pos_request_shortage_items').select('id, request_id, shortage_type, reference_key, quantity').in('request_id', requestIds),
        supabase.from('pos_locations').select('id, name, address').in('id', locationIds),
      ]);

      const locationMap = new Map((locations || []).map(l => [l.id, l]));

      return requests.map((r): AcceptedOrder => {
        const loc = locationMap.get(r.location_id);
        return {
          id: r.id,
          client_id: r.created_by,
          client_name: loc?.name || 'Punkt POS',
          delivery_date: null,
          status: r.status,
          notes: r.notes,
          source: 'pos',
          location_id: r.location_id,
          items: [], // POS orders use shortageItems instead
          shortageItems: (shortageItems || [])
            .filter(i => i.request_id === r.id)
            .map(i => ({
              id: i.id,
              shortage_type: i.shortage_type,
              reference_key: i.reference_key,
              quantity: i.quantity,
            })),
        };
      });
    },
    staleTime: 30_000,
  });
}

// ── Zapotrzebowania punktów do załadunku (kolumna „Do załadunku” Kompletacji, Ł3, issue #171) ──
/**
 * Zapotrzebowania punktów skompletowane na auto logistyka (`ready_for_dispatch`), jeszcze bez trasy: kafelek
 * w „Do załadunku” z przydziałem kierowcy. Pozycje (`items`) to pozycje kompletacji z `pos_request_items`,
 * które przypisz_trase przenosi na trasę; braki (`shortageItems`) jak na kafelku w „Do spakowania”.
 * Osobne zapytanie: usePOSOrders liczy Pulpit i zostaje bez zmian (W-72/K4). Klucz z przedrostkiem
 * `logistics-pos-orders`, więc odświeżają go te same unieważnienia co usePOSOrders (kompletacja,
 * przydział trasy, zmiany na żywo pos_requests i pos_request_items), bez wspólnej pamięci z usePOSOrders.
 */
export function useZapotrzebowaniaDoZaladunku() {
  return useQuery({
    queryKey: ['logistics-pos-orders', 'do-zaladunku'],
    queryFn: async (): Promise<AcceptedOrder[]> => {
      const { data: requests, error } = await supabase
        .from('pos_requests')
        .select('id, location_id, created_by, created_at, status, notes')
        .eq('status', 'ready_for_dispatch')
        .is('archived_at', null)
        .order('created_at', { ascending: true });
      if (error) throw error;
      if (!requests || requests.length === 0) return [];

      const requestIds = requests.map((r) => r.id);
      const locationIds = [...new Set(requests.map((r) => r.location_id))];

      const [brakiWynik, pozycjeWynik, punktyWynik] = await Promise.all([
        supabase.from('pos_request_shortage_items').select('id, request_id, shortage_type, reference_key, quantity').in('request_id', requestIds),
        supabase.from('pos_request_items').select('id, request_id, flavor_id, quantity, flavors(name)').in('request_id', requestIds),
        supabase.from('pos_locations').select('id, name, address').in('id', locationIds),
      ]);
      for (const wynik of [brakiWynik, pozycjeWynik, punktyWynik]) {
        if (wynik.error) throw wynik.error;
      }
      const braki = (brakiWynik.data ?? []) as { id: string; request_id: string; shortage_type: string; reference_key: string; quantity: number }[];
      const pozycje = (pozycjeWynik.data ?? []) as { id: string; request_id: string; flavor_id: string; quantity: number; flavors?: { name?: string } | null }[];
      const lokalizacje = new Map(((punktyWynik.data ?? []) as { id: string; name: string }[]).map((l) => [l.id, l.name]));

      return requests.map((r): AcceptedOrder => ({
        id: r.id,
        client_id: r.created_by,
        client_name: lokalizacje.get(r.location_id) || 'Punkt POS',
        delivery_date: null,
        status: r.status,
        notes: r.notes,
        source: 'pos',
        location_id: r.location_id,
        items: pozycje
          .filter((i) => i.request_id === r.id)
          .map((i) => ({ id: i.id, flavor_id: i.flavor_id, flavor_name: i.flavors?.name || '?', quantity: i.quantity })),
        shortageItems: braki
          .filter((i) => i.request_id === r.id)
          .map((i) => ({ id: i.id, shortage_type: i.shortage_type, reference_key: i.reference_key, quantity: i.quantity })),
      }));
    },
    staleTime: 30_000,
  });
}

// ── Zamówienia w trasie (kolumna „W trasie” Kompletacji, W-72) ──
/**
 * Zamówienia B2B i zapotrzebowania punktów w stanie `in_route`, które są w drodze: bez punktu trasy
 * (B2B załadowane, trasa jeszcze nieprzydzielona) albo z punktem trasy `pending`. Po zamknięciu dostawy
 * (punkt `delivered`, `partial` albo `failed`, karta W-72 Z1) zamówienie znika z kolumny. Osobne zapytanie:
 * useAcceptedOrders i usePOSOrders liczą Pulpit i zostają bez zmian (W-72/K4).
 */
export function useZamowieniaWTrasie() {
  return useQuery({
    queryKey: ['logistics-w-trasie'],
    queryFn: async (): Promise<AcceptedOrder[]> => {
      const [b2bWynik, posWynik] = await Promise.all([
        zapytanieZNumerem((zNumerem) =>
          supabase
            .from('b2b_orders')
            .select(zNumerem ? 'id, client_id, delivery_date, status, notes, order_number' : 'id, client_id, delivery_date, status, notes')
            .eq('status', 'in_route')
            .is('archived_at', null)
            .order('delivery_date', { ascending: true }),
        ),
        supabase
          .from('pos_requests')
          .select('id, location_id, created_by, created_at, status, notes')
          .eq('status', 'in_route')
          .is('archived_at', null)
          .order('created_at', { ascending: true }),
      ]);
      if (b2bWynik.error) throw b2bWynik.error;
      if (posWynik.error) throw posWynik.error;
      const zamowienia = (b2bWynik.data ?? []) as {
        id: string;
        client_id: string;
        delivery_date: string | null;
        status: string;
        notes: string | null;
        order_number?: string | null;
      }[];
      const zapotrzebowania = posWynik.data ?? [];
      const wszystkieId = [...zamowienia.map((o) => o.id), ...zapotrzebowania.map((r) => r.id)];
      if (wszystkieId.length === 0) return [];

      // Punkty trasy przez zlecenie wydania (transfer_orders.order_id → delivery_points.transfer_order_id).
      const { data: zlecenia, error: zlErr } = await supabase
        .from('transfer_orders')
        .select('id, order_id')
        .in('order_id', wszystkieId);
      if (zlErr) throw zlErr;
      const zamowienieZlecenia = new Map((zlecenia ?? []).map((z) => [z.id, z.order_id as string]));
      const punktyZamowienia = new Map<string, { status: string; driver_id: string; created_at: string }[]>();
      if (zamowienieZlecenia.size > 0) {
        const { data: punkty, error: pktErr } = await supabase
          .from('delivery_points')
          .select('transfer_order_id, status, driver_id, created_at')
          .in('transfer_order_id', [...zamowienieZlecenia.keys()]);
        if (pktErr) throw pktErr;
        for (const p of punkty ?? []) {
          const zamowienieId = p.transfer_order_id ? zamowienieZlecenia.get(p.transfer_order_id) : undefined;
          if (!zamowienieId) continue;
          punktyZamowienia.set(zamowienieId, [...(punktyZamowienia.get(zamowienieId) ?? []), p]);
        }
      }
      /**
       * Kierowca i chwila załadunku (utworzenia) najnowszego punktu w drodze (W-87 R5); `undefined`, gdy
       * wszystkie punkty zamówienia są zamknięte.
       */
      const wDrodze = (id: string): { kierowcaId: string | null; zaladowano: string | null } | undefined => {
        const punkty = punktyZamowienia.get(id);
        if (!punkty || punkty.length === 0) return { kierowcaId: null, zaladowano: null };
        const otwarte = punkty.filter((p) => p.status === 'pending').sort((a, b) => b.created_at.localeCompare(a.created_at));
        return otwarte.length > 0 ? { kierowcaId: otwarte[0].driver_id, zaladowano: otwarte[0].created_at ?? null } : undefined;
      };

      const b2b = zamowienia.flatMap((o) => {
        const trasa = wDrodze(o.id);
        return trasa ? [{ o, ...trasa }] : [];
      });
      const pos = zapotrzebowania.flatMap((r) => {
        const trasa = wDrodze(r.id);
        return trasa ? [{ r, ...trasa }] : [];
      });
      if (b2b.length === 0 && pos.length === 0) return [];

      const osoby = [
        ...new Set([...b2b.map(({ o }) => o.client_id), ...[...b2b, ...pos].flatMap(({ kierowcaId }) => (kierowcaId ? [kierowcaId] : []))]),
      ];
      const [pozycjeWynik, profileWynik, brakiWynik, punktyWynik] = await Promise.all([
        b2b.length > 0
          ? supabase.from('b2b_order_items').select('id, order_id, flavor_id, quantity, flavors(name)').in('order_id', b2b.map(({ o }) => o.id))
          : Promise.resolve({ data: [], error: null }),
        supabase.from('profiles').select('user_id, name').in('user_id', osoby),
        pos.length > 0
          ? supabase.from('pos_request_shortage_items').select('id, request_id, shortage_type, reference_key, quantity').in('request_id', pos.map(({ r }) => r.id))
          : Promise.resolve({ data: [], error: null }),
        pos.length > 0
          ? supabase.from('pos_locations').select('id, name, address').in('id', [...new Set(pos.map(({ r }) => r.location_id))])
          : Promise.resolve({ data: [], error: null }),
      ]);
      for (const wynik of [pozycjeWynik, profileWynik, brakiWynik, punktyWynik]) {
        if (wynik.error) throw wynik.error;
      }
      const pozycje = (pozycjeWynik.data ?? []) as { id: string; order_id: string; flavor_id: string; quantity: number; flavors?: { name?: string } | null }[];
      const braki = (brakiWynik.data ?? []) as { id: string; request_id: string; shortage_type: string; reference_key: string; quantity: number }[];
      const nazwy = new Map(((profileWynik.data ?? []) as { user_id: string; name: string }[]).map((p) => [p.user_id, p.name]));
      const lokalizacje = new Map(((punktyWynik.data ?? []) as { id: string; name: string }[]).map((l) => [l.id, l.name]));
      const kierowca = (id: string | null) => (id ? nazwy.get(id) ?? null : null);

      return [
        ...b2b.map(({ o, kierowcaId, zaladowano }): AcceptedOrder => ({
          id: o.id,
          order_number: o.order_number ?? null,
          client_id: o.client_id,
          client_name: nazwy.get(o.client_id) || 'Nieznany',
          delivery_date: o.delivery_date,
          status: o.status,
          notes: o.notes,
          source: 'b2b',
          kierowca: kierowca(kierowcaId),
          zaladowano,
          items: pozycje
            .filter((i) => i.order_id === o.id)
            .map((i) => ({ id: i.id, flavor_id: i.flavor_id, flavor_name: i.flavors?.name || '?', quantity: i.quantity })),
        })),
        ...pos.map(({ r, kierowcaId, zaladowano }): AcceptedOrder => ({
          id: r.id,
          client_id: r.created_by,
          client_name: lokalizacje.get(r.location_id) || 'Punkt POS',
          delivery_date: null,
          status: r.status,
          notes: r.notes,
          source: 'pos',
          location_id: r.location_id,
          kierowca: kierowca(kierowcaId),
          zaladowano,
          items: [],
          shortageItems: braki
            .filter((i) => i.request_id === r.id)
            .map((i) => ({ id: i.id, shortage_type: i.shortage_type, reference_key: i.reference_key, quantity: i.quantity })),
        })),
      ];
    },
    // Odświeżanie jak dzisiejsza lista dostaw (useLogisticsDeliveries): dostawę potwierdza odbiorca na
    // swoim urządzeniu (W-72/K3, od N16 W-85). Zmiany na żywo: W-71 (T48).
    refetchInterval: 30_000,
  });
}

// ── „Załaduj” zamówienie B2B z wyborem kierowcy (mroźnia → auto kierowcy) ──
/**
 * W-85 R7, K1 (ADR-039 pkt 2): `zaladuj_z_kierowca('b2b', …)` w jednej transakcji bazy wydaje pozycje
 * zamówienia z mroźni wprost na auto wybranego kierowcy (partie od najstarszej produkcji), zakłada zlecenie
 * i przystanek z autem kierowcy, a zamówienie przechodzi do `in_route`. Bez kierowcy baza odmawia
 * („Wybierz kierowcę.”); ekran blokuje zatwierdzenie wcześniej. Bez zapisu zapasowego: stare
 * `zaladuj_zamowienie_b2b` odmawia od N16, a załadunek bez przystanku zostawiał zamówienie bez odbiorcy.
 */
export function useDispatchToVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, driverId }: { orderId: string; driverId: string }) => {
      const { error } = await supabase.rpc('zaladuj_z_kierowca', {
        _typ: 'b2b',
        _id: orderId,
        _driver_id: driverId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['logistics-accepted-orders'] });
      qc.invalidateQueries({ queryKey: ['logistics-w-trasie'] });
      qc.invalidateQueries({ queryKey: ['current_stock'] });
      qc.invalidateQueries({ queryKey: ['logistics-truck-stock'] });
      qc.invalidateQueries({ queryKey: ['freezer_summary'] });
      qc.invalidateQueries({ queryKey: ['freezer-stock-by-batch'] });
      qc.invalidateQueries({ queryKey: ['driver-deliveries'] });
      qc.invalidateQueries({ queryKey: ['logistics-deliveries'] });
      qc.invalidateQueries({ queryKey: ['incoming-deliveries'] });
    },
  });
}

// ── Truck stock ──
export interface TruckStockRow {
  batch_id: string;
  flavor_id: string;
  flavor_name: string;
  flavor_color: string;
  batch_number: string;
  batch_type: string;
  current_qty: number;
}

export function useLogisticsTruckStock(truckId: string | null | undefined) {
  return useQuery({
    queryKey: ['logistics-truck-stock', truckId],
    queryFn: async () => {
      if (!truckId) return [];
      const { data, error } = await supabase
        .from('current_stock')
        .select('*')
        .eq('location_id', truckId)
        .eq('batch_status', 'active')
        .gt('current_qty', 0)
        .order('flavor_name');
      if (error) throw error;
      return (data || []).map((r: any): TruckStockRow => ({
        batch_id: r.batch_id,
        flavor_id: r.flavor_id,
        flavor_name: r.flavor_name ?? '?',
        flavor_color: r.flavor_color ?? '#ccc',
        batch_number: r.batch_number ?? '',
        batch_type: r.batch_type ?? 'full',
        current_qty: Number(r.current_qty ?? 0),
      }));
    },
    enabled: !!truckId,
    staleTime: 30_000,
  });
}

// ── Deliveries today ──
export interface LogisticsDelivery {
  id: string;
  name: string;
  address: string;
  status: string;
  delivery_date: string;
  location_id: string | null;
  delivered_at: string | null;
  /** Miejsce punktu na mapie (W-80, ADR-035 pkt 2): z lokalizacji odbiorcy, bez niego z punktu trasy. */
  lat: number | null;
  lng: number | null;
  items: { id: string; flavor_id: string; flavor_name: string; quantity: number; batch_id: string | null }[];
}

export function useLogisticsDeliveries() {
  return useQuery({
    queryKey: ['logistics-deliveries'],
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
      if (!points?.length) return [];

      const { data: items } = await supabase
        .from('delivery_items')
        .select('*, flavors(name)')
        .in('delivery_point_id', points.map(p => p.id));
      // W-80/K5 (ADR-035 pkt 2): mapa trasy auta z miejsca lokalizacji, bez wyszukiwania adresów.
      const miejsca = await miejscaLokalizacji(points.map((p) => p.location_id));

      return points.map((p): LogisticsDelivery => {
        const miejsce = miejscePunktuTrasy(p.location_id, miejsca, p.lat, p.lng);
        return {
          id: p.id,
          name: p.name,
          address: p.address,
          status: p.status,
          delivery_date: p.delivery_date,
          location_id: p.location_id,
          delivered_at: p.delivered_at,
          lat: miejsce?.lat ?? null,
          lng: miejsce?.lng ?? null,
          items: (items || [])
            .filter(i => i.delivery_point_id === p.id)
            .map(i => ({
              id: i.id,
              flavor_id: i.flavor_id,
              flavor_name: (i as any).flavors?.name ?? '?',
              quantity: i.quantity,
              batch_id: i.batch_id,
            })),
        };
      });
    },
    refetchInterval: 30_000,
  });
}

/** Przystanek trasy dnia z kierowcą trasy (W-86/K6). */
export interface PunktTrasyKierowcy extends DeliveryPoint {
  driverId: string;
}

/**
 * „Trasy” wszystkich kierowców dnia (W-86/K6, ADR-040 pkt 6): przystanki z dnia polskiego bez filtra
 * `driver_id`; dane ogranicza RLS (logistyk i kierowca czytają wszystkie trasy po migracji ADR-040 pkt 2–3).
 * Klucz pod `driver-deliveries`, więc zmiany na żywo i załadunek odświeżają go jak trasę kierowcy.
 * „Auto” zostaje widokiem własnego auta (useLogisticsDeliveries).
 */
export function useTrasyKierowcow() {
  return useQuery({
    queryKey: ['driver-deliveries', 'wszyscy'],
    queryFn: async (): Promise<PunktTrasyKierowcy[]> => {
      // N8 (ADR-025 pkt 2, B-602): dzień polski, nie UTC.
      const today = dzisWarszawa();

      const { data: points, error } = await supabase
        .from('delivery_points')
        .select('*')
        .eq('delivery_date', today)
        .order('created_at');
      if (error) throw error;
      if (!points?.length) return [];

      const { data: items, error: itemsError } = await supabase
        .from('delivery_items')
        .select('*, flavors(name, color)')
        .in('delivery_point_id', points.map((p) => p.id));
      if (itemsError) throw itemsError;

      const numery = await numeryZamowienDostaw(points.map((p) => p.transfer_order_id));
      // W-80 (ADR-035 pkt 2): miejsce z lokalizacji odbiorcy, bez wyszukiwania adresów.
      const miejsca = await miejscaLokalizacji(points.map((p) => p.location_id));

      return points.map((p): PunktTrasyKierowcy => {
        const miejsce = miejscePunktuTrasy(p.location_id, miejsca, p.lat, p.lng);
        return {
          id: p.id,
          driverId: p.driver_id,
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
            .map((i): DeliveryItem => {
              const smak = (i as { flavors?: { name?: string; color?: string } | null }).flavors;
              return {
                id: i.id,
                flavorId: i.flavor_id,
                flavorName: smak?.name ?? '?',
                color: smak?.color ?? '#ccc',
                quantity: i.quantity,
                batchId: i.batch_id ?? null,
              };
            }),
        };
      });
    },
    refetchInterval: 30_000,
  });
}

// Potwierdzenie dostawy przez logistyka usunięte w N16 (W-85 R5, K7; ADR-039 pkt 7): dostawę potwierdza
// odbiorca w „Dostawach” (usePotwierdzDostawe w useIncomingDeliveries.ts).

// ── Return from truck ──
export function useLogisticsReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      batchId,
      truckLocationId,
      quantity,
      notes,
    }: {
      batchId: string;
      truckLocationId: string;
      quantity: number;
      notes: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase.from('inventory_moves').insert({
        batch_id: batchId,
        from_location: truckLocationId,
        to_location: MROZNIA_ID,
        quantity,
        type: 'return',
        notes,
        created_by: user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['logistics-truck-stock'] });
      qc.invalidateQueries({ queryKey: ['current_stock'] });
      qc.invalidateQueries({ queryKey: ['freezer_summary'] });
    },
  });
}

// ── Loss from truck ──
export function useLogisticsLoss() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      batchId,
      truckLocationId,
      quantity,
      notes,
    }: {
      batchId: string;
      truckLocationId: string;
      quantity: number;
      notes: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase.from('inventory_moves').insert({
        batch_id: batchId,
        from_location: truckLocationId,
        quantity,
        type: 'loss',
        notes,
        created_by: user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['logistics-truck-stock'] });
      qc.invalidateQueries({ queryKey: ['current_stock'] });
    },
  });
}

// ── Freezer stock by batch (for dispatch picking) ──
export function useFreezerStockByBatch() {
  return useQuery({
    queryKey: ['freezer-stock-by-batch'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('current_stock')
        .select('*')
        .eq('location_id', MROZNIA_ID)
        .eq('batch_status', 'active')
        .gt('current_qty', 0)
        .order('production_date', { ascending: true });
      if (error) throw error;
      return (data || []) as {
        batch_id: string;
        flavor_id: string;
        flavor_name: string;
        flavor_color: string;
        batch_number: string;
        current_qty: number;
        batch_type: string;
      }[];
    },
    staleTime: 30_000,
  });
}

// ── Assign loaded order to a driver ──
export function useAssignToDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      order,
      driverId,
      truckLocationId,
    }: {
      order: AcceptedOrder;
      driverId: string;
      truckLocationId: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Find the target location (for B2B: client's oldest b2b or b2b_virtual location (W-38 R5, K6),
      // for POS: request's location)
      let targetLocationId: string | null = null;
      let address = 'Brak adresu';

      if (order.source === 'b2b') {
        const { data: loc, error: locErr } = await supabase
          .from('pos_locations')
          .select('id, address')
          .eq('leader_id', order.client_id)
          .in('type', ['b2b', 'b2b_virtual'])
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle();
        if (locErr) throw locErr;
        targetLocationId = loc?.id ?? null;
        address = loc?.address ?? 'Brak adresu';
      } else {
        // POS — get location from the request
        const { data: req, error: reqErr } = await supabase
          .from('pos_requests')
          .select('location_id')
          .eq('id', order.id)
          .maybeSingle();
        if (reqErr) throw reqErr;
        if (req?.location_id) {
          const { data: loc, error: locErr } = await supabase
            .from('pos_locations')
            .select('id, address')
            .eq('id', req.location_id)
            .maybeSingle();
          if (locErr) throw locErr;
          targetLocationId = loc?.id ?? null;
          address = loc?.address ?? 'Brak adresu';
        }
      }

      // W-80/K4 (R5, ADR-035 pkt 3): miejsce z lokalizacji odbiorcy; wyszukiwanie adresu tylko, gdy
      // lokalizacja go nie ma (albo stara baza bez kolumn), jak dotąd. Sygnatura przypisz_trase bez zmian.
      const miejsceLokalizacji = targetLocationId
        ? (await miejscaLokalizacji([targetLocationId])).get(targetLocationId) ?? null
        : null;
      const coords = miejsceLokalizacji ?? (await geocodeAddress(address));
      // N8 (ADR-025 pkt 3, B-602): dzień polski, ten sam w rpc i w zapisie zapasowym.
      const deliveryDate = dzisWarszawa();

      // N7 (W-38 R2, K3, K4, B-613, ADR-022): ruchy auto → auto, zlecenie z order_id, punkt trasy z
      // pozycjami i stan in_route w jednej transakcji bazy; kierowca z aktualną rolą sprawdzany w bazie.
      // Stara baza bez funkcji (PGRST202, ADR-024 pkt 2): zapis krok po kroku jak dziś z kontrolą błędów.
      const { error: rpcErr } = await supabase.rpc('przypisz_trase', {
        _source: order.source,
        _order_id: order.id,
        _driver_id: driverId,
        _truck_id: truckLocationId,
        _items: order.items.map((item) => ({ flavor_id: item.flavor_id, quantity: item.quantity })),
        _recipient_name: order.client_name,
        _lat: coords?.lat ?? null,
        _lng: coords?.lng ?? null,
        _delivery_date: deliveryDate,
      });
      if (!rpcErr) return;
      if (!czyBrakFunkcjiBazy(rpcErr)) throw rpcErr;

      // Find driver's truck
      const { data: driverTruck, error: truckErr } = await supabase
        .from('pos_locations')
        .select('id')
        .eq('type', 'truck')
        .eq('leader_id', driverId)
        .maybeSingle();
      if (truckErr) throw truckErr;

      const driverTruckId = driverTruck?.id;

      // BUG-021 fix: Track moved batches to avoid re-querying current_stock
      const movedBatches: { batchId: string; flavorId: string; flavorName: string; qty: number }[] = [];
      if (driverTruckId && driverTruckId !== truckLocationId) {
        for (const item of order.items) {
          const { data: batches, error: stockErr } = await supabase
            .from('current_stock')
            .select('*')
            .eq('location_id', truckLocationId)
            .eq('flavor_id', item.flavor_id)
            .eq('batch_status', 'active')
            .gt('current_qty', 0)
            .order('production_date', { ascending: true });
          if (stockErr) throw stockErr;

          let remaining = item.quantity;
          for (const batch of (batches || [])) {
            if (remaining <= 0) break;
            const qty = Math.min(remaining, Number(batch.current_qty));
            const { error: moveErr } = await supabase.from('inventory_moves').insert({
              batch_id: batch.batch_id,
              from_location: truckLocationId,
              to_location: driverTruckId,
              quantity: qty,
              type: 'transfer' as const,
              created_by: user.id,
              notes: `Transfer logistyk → kierowca (${order.client_name})`,
            });
            if (moveErr) throw moveErr;
            movedBatches.push({ batchId: batch.batch_id, flavorId: item.flavor_id, flavorName: item.flavor_name, qty });
            remaining -= qty;
          }
        }
      }

      // Create transfer order (BUG-026: include order_id for precise matching)
      const { data: transferOrder, error: toErr } = await supabase
        .from('transfer_orders')
        .insert({
          recipient_id: targetLocationId,
          recipient_name: order.client_name,
          recipient_type: order.source,
          created_by: user.id,
          order_id: order.id,
        } as any)
        .select()
        .single();
      if (toErr) throw toErr;

      // Create delivery_point
      const { data: dp, error: dpErr } = await supabase
        .from('delivery_points')
        .insert({
          driver_id: driverId,
          name: order.client_name,
          address,
          location_id: targetLocationId,
          delivery_date: deliveryDate,
          transfer_order_id: transferOrder.id,
          lat: coords?.lat ?? null,
          lng: coords?.lng ?? null,
        })
        .select()
        .single();
      if (dpErr) throw dpErr;

      // BUG-021 fix: Use moved batches data if available, otherwise query current_stock
      const truck = driverTruckId || truckLocationId;
      if (movedBatches.length > 0) {
        // We already know exactly what batches are on the driver's truck
        for (const mb of movedBatches) {
          const { error: diErr } = await supabase.from('delivery_items').insert({
            delivery_point_id: dp.id,
            flavor_id: mb.flavorId,
            batch_id: mb.batchId,
            quantity: mb.qty,
          });
          if (diErr) throw diErr;
          const { error: toiErr } = await supabase.from('transfer_order_items').insert({
            transfer_order_id: transferOrder.id,
            batch_id: mb.batchId,
            flavor_name: mb.flavorName,
            quantity: mb.qty,
          });
          if (toiErr) throw toiErr;
        }
      } else {
        // Same truck — query current_stock
        for (const item of order.items) {
          const { data: batches, error: stockErr } = await supabase
            .from('current_stock')
            .select('*')
            .eq('location_id', truck)
            .eq('flavor_id', item.flavor_id)
            .eq('batch_status', 'active')
            .gt('current_qty', 0)
            .order('production_date', { ascending: true });
          if (stockErr) throw stockErr;

          let remaining = item.quantity;
          for (const batch of (batches || [])) {
            if (remaining <= 0) break;
            const qty = Math.min(remaining, Number(batch.current_qty));
            const { error: diErr } = await supabase.from('delivery_items').insert({
              delivery_point_id: dp.id,
              flavor_id: item.flavor_id,
              batch_id: batch.batch_id,
              quantity: qty,
            });
            if (diErr) throw diErr;
            const { error: toiErr } = await supabase.from('transfer_order_items').insert({
              transfer_order_id: transferOrder.id,
              batch_id: batch.batch_id,
              flavor_name: item.flavor_name,
              quantity: qty,
            });
            if (toiErr) throw toiErr;
            remaining -= qty;
          }
        }
      }

      // Update order status to in_route
      const { error: statusErr } = order.source === 'b2b'
        ? await supabase.from('b2b_orders').update({ status: 'in_route', updated_at: new Date().toISOString() }).eq('id', order.id)
        : await supabase.from('pos_requests').update({ status: 'in_route' }).eq('id', order.id);
      if (statusErr) throw statusErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['logistics-accepted-orders'] });
      qc.invalidateQueries({ queryKey: ['logistics-pos-orders'] });
      qc.invalidateQueries({ queryKey: ['logistics-w-trasie'] });
      qc.invalidateQueries({ queryKey: ['logistics-truck-stock'] });
      qc.invalidateQueries({ queryKey: ['current_stock'] });
      qc.invalidateQueries({ queryKey: ['driver-deliveries'] });
      // W-80/K4: nowy punkt trasy od razu na mapie „Auto”, gdy logistyk przypisał trasę sobie.
      qc.invalidateQueries({ queryKey: ['logistics-deliveries'] });
    },
  });
}

// ── Miejsca odbiorców zleceń w Kompletacji („Pokaż na mapie”, W-80/K6, Z5) ──
export interface MiejsceOdbiorcy {
  nazwa: string;
  adres: string;
  miejsce: Miejsce;
}

/**
 * Miejsca odbiorców zleceń (W-80/K6; ADR-035 pkt 2): klucz odbiorcy (`pos:ID_LOKALIZACJI` dla punktu
 * sprzedaży, `b2b:ID_KLIENTA` dla klienta B2B: jego najstarsza lokalizacja b2b albo b2b_virtual, ta sama
 * reguła co przy przypisaniu kierowcy, W-38 R5) → nazwa, adres i miejsce lokalizacji;
 * tylko odbiorcy z miejscem. Stara baza bez kolumn (42703, PGRST204): pusta mapa, „Pokaż na mapie” się nie
 * pokazuje. Klucz `logistics-miejsca-odbiorcow` jest w mapie zmian na żywo przy `pos_locations`.
 */
export function useMiejscaOdbiorcow(zlecenia: AcceptedOrder[]) {
  const punkty = [...new Set(zlecenia.flatMap((z) => (z.source === 'pos' && z.location_id ? [z.location_id] : [])))].sort();
  const klienci = [...new Set(zlecenia.flatMap((z) => (z.source === 'b2b' ? [z.client_id] : [])))].sort();
  return useQuery({
    queryKey: ['logistics-miejsca-odbiorcow', punkty, klienci],
    enabled: punkty.length + klienci.length > 0,
    queryFn: async (): Promise<Map<string, MiejsceOdbiorcy>> => {
      const kolumny = 'id, name, address, lat, lng, leader_id, created_at';
      const pusto = Promise.resolve({ data: [], error: null });
      const [punktyWynik, klienciWynik] = await Promise.all([
        punkty.length > 0 ? supabase.from('pos_locations').select(kolumny).in('id', punkty) : pusto,
        klienci.length > 0
          ? supabase
              .from('pos_locations')
              .select(kolumny)
              .in('leader_id', klienci)
              .in('type', ['b2b', 'b2b_virtual'])
              .order('created_at', { ascending: true })
          : pusto,
      ]);
      const miejsca = new Map<string, MiejsceOdbiorcy>();
      for (const wynik of [punktyWynik, klienciWynik]) {
        if (!wynik.error) continue;
        if (czyBrakKolumnyNumeru(wynik.error)) return miejsca;
        throw wynik.error;
      }
      type Lok = { id: string; name: string; address: string; lat: number | null; lng: number | null; leader_id: string | null; created_at: string };
      const dodaj = (klucz: string, l: Lok) => {
        const miejsce = miejsceZKolumn(l.lat, l.lng);
        if (miejsce) miejsca.set(klucz, { nazwa: l.name, adres: l.address, miejsce });
      };
      for (const l of (punktyWynik.data ?? []) as Lok[]) dodaj(`pos:${l.id}`, l);
      const najstarsze = new Map<string, Lok>();
      const lokalizacjeKlientow = [...((klienciWynik.data ?? []) as Lok[])].sort((a, b) => a.created_at.localeCompare(b.created_at));
      for (const l of lokalizacjeKlientow) {
        if (l.leader_id && !najstarsze.has(l.leader_id)) najstarsze.set(l.leader_id, l);
      }
      for (const [klient, l] of najstarsze) dodaj(`b2b:${klient}`, l);
      return miejsca;
    },
    staleTime: 30_000,
  });
}
