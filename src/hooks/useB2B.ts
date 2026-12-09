import { useQuery, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { FlavorProduct, B2BOrder, B2BOrderStatus } from '@/types/admin';
import type { CartItem } from '@/types/admin';
import { dataKalendarza, dzisWarszawa, zakresDniaWarszawa } from '@/lib/dataLokalna';
import { zapytanieZNumerem } from '@/lib/numerZamowienia';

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

// N10 (ADR-028 pkt 3 i 8, W-50 R2, R3, R7, R10; B-114): okres i wykorzystanie limitu liczone tą samą
// regułą co private.sprawdz_limit_alokacji w bazie.

/** Północ czasu polskiego dnia rok-miesiąc-dzień (dzień może wyjść poza miesiąc, jak w Date.UTC), ISO w UTC. */
function polnocPolska(rok: number, miesiac: number, dzien: number): string {
  // 12:00 UTC to zawsze ten sam dzień kalendarzowy w Polsce (13:00 albo 14:00).
  return zakresDniaWarszawa(new Date(Date.UTC(rok, miesiac - 1, dzien, 12))).od;
}

/**
 * Okres alokacji `[od, do)` dla chwili `teraz`: tydzień od poniedziałku 0:00 albo miesiąc kalendarzowy
 * czasu polskiego (brak okresu jak tydzień). Tydzień ze zmianą czasu ma 167 albo 169 godzin.
 */
export function okresAlokacji(period: string | null | undefined, teraz: Date = new Date()): { od: string; do: string } {
  const [rok, miesiac, dzien] = dzisWarszawa(teraz).split('-').map(Number);
  if (period === 'monthly') {
    return { od: polnocPolska(rok, miesiac, 1), do: polnocPolska(rok, miesiac + 1, 1) };
  }
  const dniOdPoniedzialku = (new Date(Date.UTC(rok, miesiac - 1, dzien)).getUTCDay() + 6) % 7;
  const poniedzialek = dzien - dniOdPoniedzialku;
  return { od: polnocPolska(rok, miesiac, poniedzialek), do: polnocPolska(rok, miesiac, poniedzialek + 7) };
}

/** Wiersz b2b_allocations klienta z nazwą smaku. */
export interface AlokacjaKlienta {
  id: string;
  flavor_id: string;
  max_quantity: number;
  period: string | null;
  flavors?: { name: string } | null;
}

/** Pozycja zamówienia klienta z chwilą złożenia i stanem zamówienia. */
export interface PozycjaZamowieniaKlienta {
  flavor_id: string;
  quantity: number;
  b2b_orders: { created_at: string; status: string } | null;
}

const STANY_BEZ_LIMITU = ['cancelled', 'rejected'];

/** Wielkość strony pozycji zamówień: domyślny limit wierszy PostgREST (`max_rows`). */
const STRONA_POZYCJI = 1000;

/**
 * Pozostały limit każdego smaku: wykorzystanie to suma pozycji smaku z zamówień w okresie alokacji, bez
 * anulowanych i odrzuconych; przy kilku alokacjach smaku jedna pozycja z najmniejszym pozostałym limitem
 * (remis: tygodniowa przed miesięczną), kolejność smaków jak w alokacjach.
 */
export function policzLimity(
  alokacje: AlokacjaKlienta[],
  pozycje: PozycjaZamowieniaKlienta[],
  teraz: Date = new Date(),
): B2BAllocation[] {
  const wybrane = new Map<string, { wynik: B2BAllocation; surowe: number }>();
  for (const a of alokacje) {
    const period: B2BAllocation['period'] = a.period === 'monthly' ? 'monthly' : 'weekly';
    const okres = okresAlokacji(period, teraz);
    const od = Date.parse(okres.od);
    const doChwili = Date.parse(okres.do);
    const used = pozycje
      .filter((p) => {
        if (p.flavor_id !== a.flavor_id || !p.b2b_orders) return false;
        if (STANY_BEZ_LIMITU.includes(p.b2b_orders.status)) return false;
        const chwila = Date.parse(p.b2b_orders.created_at);
        return chwila >= od && chwila < doChwili;
      })
      .reduce((suma, p) => suma + Number(p.quantity), 0);
    const surowe = a.max_quantity - used;
    const wynik: B2BAllocation = {
      id: a.id,
      flavorId: a.flavor_id,
      flavorName: a.flavors?.name ?? 'Nieznany',
      maxQuantity: a.max_quantity,
      used,
      remaining: Math.max(0, surowe),
      period,
    };
    const dotychczas = wybrane.get(a.flavor_id);
    const lepsza =
      !dotychczas ||
      surowe < dotychczas.surowe ||
      (surowe === dotychczas.surowe && period === 'weekly' && dotychczas.wynik.period === 'monthly');
    if (lepsza) wybrane.set(a.flavor_id, { wynik, surowe });
  }
  return [...wybrane.values()].map((w) => w.wynik);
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
      // N12 (W-61/K12, ADR-030 pkt 12): stara baza bez order_number → jedno ponowienie bez tej kolumny.
      const { data, error } = await zapytanieZNumerem((zNumerem) =>
        supabase
          .from('b2b_orders')
          .select(`
            id, status, delivery_date, notes, created_at, updated_at,${zNumerem ? ' order_number,' : ''}
            b2b_order_items ( flavor_id, quantity, price, flavors ( name ) )
          `)
          .is('archived_at', null)
          .order('created_at', { ascending: false }),
      );
      if (error) throw error;

      // Klient widzi wszystkie nie-zarchiwizowane (aktywne + historię); filtr aktywne/historia odbywa się po stronie UI.
      return ((data as unknown[] | null) ?? [])
        .map((o: any) => ({
          id: o.id,
          order_number: o.order_number ?? null,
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

      // Jedno zapytanie o pozycje z najszerszego okresu alokacji klienta; podział na okresy i stany w
      // policzLimity (ta sama reguła co w bazie, ADR-028 pkt 8).
      const teraz = new Date();
      const okresy = allocs.map((a) => okresAlokacji(a.period, teraz));
      const od = okresy.reduce((min, o) => (o.od < min ? o.od : min), okresy[0].od);
      const doChwili = okresy.reduce((max, o) => (o.do > max ? o.do : max), okresy[0].do);

      // W-75/K2 (B2): pozycje stronami po STRONA_POZYCJI (PostgREST zwraca najwyżej 1000 wierszy na
      // zapytanie), stała kolejność po id; błąd zapytania to błąd hooka, a nie wykorzystanie 0.
      const smaki = [...new Set(allocs.map((a) => a.flavor_id))];
      const pozycje: PozycjaZamowieniaKlienta[] = [];
      for (let poczatek = 0; ; poczatek += STRONA_POZYCJI) {
        const { data: strona, error: bladPozycji } = await supabase
          .from('b2b_order_items')
          .select('flavor_id, quantity, b2b_orders!inner ( client_id, created_at, status )')
          .in('flavor_id', smaki)
          .eq('b2b_orders.client_id', user.id)
          .gte('b2b_orders.created_at', od)
          .lt('b2b_orders.created_at', doChwili)
          .not('b2b_orders.status', 'in', `(${STANY_BEZ_LIMITU.join(',')})`)
          .order('id')
          .range(poczatek, poczatek + STRONA_POZYCJI - 1);
        if (bladPozycji) throw bladPozycji;
        const wiersze = (strona ?? []) as unknown as PozycjaZamowieniaKlienta[];
        pozycje.push(...wiersze);
        if (wiersze.length < STRONA_POZYCJI) break;
      }

      return policzLimity(allocs as unknown as AlokacjaKlienta[], pozycje, teraz);
    },
    staleTime: 60 * 1000,
  });
}

// ── Submit Order (with reservations) ──

// Parse server-side errors from atomic RPC into friendly Polish messages
export function parseB2BError(message: string): string {
  if (!message) return 'Nie udało się złożyć zamówienia. Spróbuj ponownie.';
  // N10 (ADR-028 pkt 3 i 8, W-50/K6): błędy limitu alokacji w dowolnym miejscu komunikatu; pola liczbowe
  // czytane od końca, więc dwukropek w nazwie smaku nie psuje odczytu.
  const przekroczony = /ALLOCATION_EXCEEDED:(.+):(weekly|monthly):(\d+):(\d+)/s.exec(message);
  if (przekroczony) {
    const [, nazwa, okres, pozostalo, wKoszyku] = przekroczony;
    const naOkres = okres === 'monthly' ? 'na ten miesiąc' : 'na ten tydzień';
    return `Przekroczony limit smaku „${nazwa}” ${naOkres}: możesz zamówić jeszcze ${pozostalo}, w koszyku ${wKoszyku}. Zmniejsz ilość w koszyku.`;
  }
  const bezAlokacji = /ALLOCATION_MISSING:(.+)/s.exec(message);
  if (bezAlokacji) {
    return `Smak „${bezAlokacji[1].trim()}” nie jest objęty Twoimi limitami. Usuń go z koszyka.`;
  }
  // W-59 (issue #104): kod odmowy submit_b2b_order wyszukiwany na początku komunikatu albo po prefiksie
  // (np. „P0001: ”), a nie przez zdjęcie pierwszego „X:”, które gubiło kod surowego komunikatu bazy.
  const odmowa = /(?:^|\s)(OVERBOOK|NOT_B2B|INACTIVE|NOT_FOUND|EMPTY_CART):(.*)$/s.exec(message.trim());
  const kod = odmowa?.[1];
  const reszta = odmowa?.[2] ?? '';
  if (kod === 'OVERBOOK') {
    // Z3: nazwa smaku do ostatniego dwukropka; część „dostępne X, zamówiono Y” jest bez dwukropka.
    const ostatni = reszta.lastIndexOf(':');
    const name = ostatni === -1 ? reszta : reszta.slice(0, ostatni);
    const info = ostatni === -1 ? '' : reszta.slice(ostatni + 1);
    return `Brak wystarczającej ilości "${name}" (${info.trim()}). Zaktualizuj koszyk.`;
  }
  if (kod === 'NOT_B2B') {
    const [name] = reszta.split(':');
    return `Smak "${name}" nie jest już dostępny w B2B.`;
  }
  if (kod === 'INACTIVE') {
    const [name] = reszta.split(':');
    return `Smak "${name}" został wyłączony.`;
  }
  if (kod === 'NOT_FOUND') return 'Jeden ze smaków nie istnieje.';
  if (kod === 'EMPTY_CART') return 'Koszyk jest pusty.';
  if (
    message.includes('FOR UPDATE is not allowed with aggregate functions') ||
    message.includes('aggregate functions are not allowed in FOR UPDATE')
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
      // N12 (ADR-030 pkt 8): numer z wyniku RPC; stara baza go nie zwraca (potwierdzenie pokaże skrót).
      const payload = data as { order_id: string; items_count?: number; idempotent?: boolean; order_number?: string };
      return { id: payload.order_id, order_number: payload.order_number ?? null };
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
