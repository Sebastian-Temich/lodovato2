import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { FlavorProduct, Alert, POSLocation, LocationStock, LocationType } from '@/types/admin';
import { ACTIVE_POS_STATUSES } from '@/lib/recordLifecycle';
import { dodajRuchyPoInwentaryzacji, wszystkieStrony, type WierszStanu } from './stanEfektywny';

/**
 * Stan efektywny lokalizacji (W-76/K6, #151): widok location_effective_stock i ruchy lokalizacji z
 * inwentaryzacją późniejsze niż jej ostatnia inwentaryzacja (reguła usePOSStock). Błąd odczytu widoku
 * jak dotąd daje pustą listę; błąd odczytu inwentaryzacji albo ruchów zostawia stan z widoku.
 * Widok, inwentaryzacje i ruchy czytane stronami (limit 1000 wierszy PostgREST, review iteracji 1 #151;
 * widok od #167). Wspólne źródło „Stanu globalnego”, kafla „Całkowity stan” i listy lokalizacji.
 */
export async function pobierzStanEfektywny(): Promise<WierszStanu[]> {
  type WierszWidoku = { location_id: string | null; flavor_id: string | null; current_qty: number | null };
  const [stanRes, inwRes] = await Promise.all([
    // (location_id, flavor_id) jest w widoku jednoznaczne, więc porządek stron jest stały.
    wszystkieStrony<WierszWidoku>((od, doIndeksu) =>
      supabase
        .from('location_effective_stock')
        .select('location_id, flavor_id, current_qty')
        .order('location_id')
        .order('flavor_id')
        .range(od, doIndeksu),
    ),
    wszystkieStrony<{ location_id: string; created_at: string }>((od, doIndeksu) =>
      supabase
        .from('pos_inventories')
        .select('location_id, created_at')
        .order('created_at', { ascending: false })
        .order('id')
        .range(od, doIndeksu),
    ),
  ]);
  const stan: WierszStanu[] = (stanRes.blad ? [] : stanRes.wiersze)
    .filter((w) => w.location_id && w.flavor_id)
    .map((w) => ({ location_id: w.location_id!, flavor_id: w.flavor_id!, current_qty: Number(w.current_qty) || 0 }));
  if (inwRes.blad) return stan;

  const ostatnie = new Map<string, string>();
  for (const i of inwRes.wiersze) {
    if (!ostatnie.has(i.location_id)) ostatnie.set(i.location_id, i.created_at);
  }
  if (ostatnie.size === 0) return stan;

  const punkty = [...ostatnie.keys()].join(',');
  const najwczesniejsza = [...ostatnie.values()].reduce((a, b) => (Date.parse(a) <= Date.parse(b) ? a : b));
  type RuchZPartia = {
    quantity: number;
    from_location: string | null;
    to_location: string | null;
    created_at: string;
    production_batches: { flavor_id: string } | null;
  };
  const { wiersze: ruchy, blad } = await wszystkieStrony<RuchZPartia>(
    (od, doIndeksu) =>
      supabase
        .from('inventory_moves')
        .select('quantity, from_location, to_location, created_at, production_batches!inner(flavor_id)')
        .or(`from_location.in.(${punkty}),to_location.in.(${punkty})`)
        .gt('created_at', najwczesniejsza)
        .order('id')
        .range(od, doIndeksu) as unknown as PromiseLike<{ data: RuchZPartia[] | null; error: unknown }>,
  );
  if (blad) return stan;

  return dodajRuchyPoInwentaryzacji(
    stan,
    ostatnie,
    ruchy
      .filter((r) => r.production_batches?.flavor_id)
      .map((r) => ({
        quantity: r.quantity,
        from_location: r.from_location,
        to_location: r.to_location,
        created_at: r.created_at,
        flavor_id: r.production_batches!.flavor_id,
      })),
  );
}

// ── Slug helper ──
const POLISH_MAP: Record<string, string> = {
  ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n',
  ó: 'o', ś: 's', ź: 'z', ż: 'z',
  Ą: 'a', Ć: 'c', Ę: 'e', Ł: 'l', Ń: 'n',
  Ó: 'o', Ś: 's', Ź: 'z', Ż: 'z',
};

function toSlug(name: string): string {
  return name
    .split('')
    .map((ch) => POLISH_MAP[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// ── Flavors ──

export function useAdminFlavors() {
  return useQuery({
    queryKey: ['admin-flavors'],
    queryFn: async (): Promise<FlavorProduct[]> => {
      const { data, error } = await supabase
        .from('flavors')
        .select('*')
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
  });
}

function invalidateAllFlavorQueries(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['admin-flavors'] });
  qc.invalidateQueries({ queryKey: ['b2b-products'] });
  qc.invalidateQueries({ queryKey: ['b2b-availability'] });
  qc.invalidateQueries({ queryKey: ['flavors'] });
  qc.invalidateQueries({ queryKey: ['flavors-active'] });
  qc.invalidateQueries({ queryKey: ['freezer_summary'] });
  qc.invalidateQueries({ queryKey: ['admin-freezer-data'] });
}

export function useAddFlavor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (product: Omit<FlavorProduct, 'id'>) => {
      const { error } = await supabase.from('flavors').insert({
        name: product.name,
        category: product.category,
        color: product.color,
        price: product.price,
        is_active: product.isActive,
        is_b2b_available: product.isB2BAvailable,
        slug: toSlug(product.name),
        default_net_weight: product.defaultNetWeight ?? null,
        is_returnable_packaging: product.isReturnablePackaging,
      });
      if (error) {
        if ((error as any).code === '23505') {
          throw new Error('Smak o tej nazwie już istnieje');
        }
        throw error;
      }
    },
    onSuccess: () => {
      invalidateAllFlavorQueries(qc);
    },
  });
}

export function useToggleFlavorActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, currentValue }: { id: string; currentValue: boolean }) => {
      const { error } = await supabase
        .from('flavors')
        .update({ is_active: !currentValue })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAllFlavorQueries(qc);
    },
  });
}

export function useToggleFlavorB2B() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, currentValue }: { id: string; currentValue: boolean }) => {
      const { error } = await supabase
        .from('flavors')
        .update({ is_b2b_available: !currentValue })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAllFlavorQueries(qc);
    },
  });
}

export function useUpdateFlavorName() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, newName }: { id: string; newName: string }) => {
      const { error } = await supabase
        .from('flavors')
        .update({ name: newName, slug: toSlug(newName) })
        .eq('id', id);
      if (error) {
        if ((error as any).code === '23505') {
          throw new Error('Smak o tej nazwie już istnieje');
        }
        throw error;
      }
    },
    onSuccess: () => {
      invalidateAllFlavorQueries(qc);
    },
  });
}

export function useDeleteFlavor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('flavors')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAllFlavorQueries(qc);
    },
  });
}

// ── Alerts ──

export function useAdminAlerts() {
  return useQuery({
    queryKey: ['admin-alerts'],
    queryFn: async (): Promise<Alert[]> => {
      const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .eq('is_resolved', false)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).map((a) => ({
        id: a.id,
        type: a.type as Alert['type'],
        message: a.message,
        location: a.location,
        timestamp: new Date(a.created_at),
      }));
    },
  });
}

export function useResolveAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('alerts')
        .update({ is_resolved: true })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-alerts'] });
      qc.invalidateQueries({ queryKey: ['admin-kpis'] });
    },
  });
}

// ── Locations ──

/** Lokalizacja na liście administratora z miejscem na mapie (W-79, ADR-035); bez kolumn: oba `null`. */
export type LokalizacjaAdmina = POSLocation & { lat: number | null; lng: number | null };

type WierszLokalizacji = {
  id: string;
  name: string;
  address: string;
  leader_id: string | null;
  type: string;
  lat?: number | null;
  lng?: number | null;
};

/** Brak kolumny w bazie (PostgREST/Postgres 42703): stara baza przed migracją N14. */
function czyBrakKolumny(blad: unknown): boolean {
  return (blad as { code?: string } | null)?.code === '42703';
}

/**
 * Lokalizacje z `lat`/`lng` (W-79). Baza bez tych kolumn (42703, migracja N14 jeszcze niewdrożona)
 * daje ponowny odczyt bez nich: lista działa, lokalizacje bez współrzędnych (ADR-035, zgodność wstecz).
 */
async function pobierzLokalizacje(): Promise<WierszLokalizacji[]> {
  const pelny = await supabase
    .from('pos_locations')
    .select('id, name, address, leader_id, type, lat, lng')
    .order('name');
  if (!pelny.error) return (pelny.data ?? []) as WierszLokalizacji[];
  if (!czyBrakKolumny(pelny.error)) throw pelny.error;
  const bezWspolrzednych = await supabase
    .from('pos_locations')
    .select('id, name, address, leader_id, type')
    .order('name');
  if (bezWspolrzednych.error) throw bezWspolrzednych.error;
  return (bezWspolrzednych.data ?? []) as WierszLokalizacji[];
}

export function useAdminLocations() {
  return useQuery({
    queryKey: ['admin-locations'],
    queryFn: async (): Promise<LokalizacjaAdmina[]> => {
      const locs = await pobierzLokalizacje();

      // Fetch profiles for leader names
      const leaderIds = (locs ?? []).map((l) => l.leader_id).filter(Boolean) as string[];
      let profilesMap: Record<string, string> = {};
      if (leaderIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, name')
          .in('user_id', leaderIds);
        profilesMap = Object.fromEntries(
          (profiles ?? []).map((p) => [p.user_id, p.name])
        );
      }

      // Stan efektywny jak w „Stanie globalnym” (Ł1, #167): punkt z inwentaryzacją = jej pozycje + ruchy
      // po niej, pozostałe lokalizacje z ledgera; odczyt stronami (pobierzStanEfektywny, W-76/K6, #151).
      const stocks = await pobierzStanEfektywny();
      const stockByLocation: Record<string, number> = {};
      stocks.forEach((s) => {
        if (s.current_qty) {
          stockByLocation[s.location_id] = (stockByLocation[s.location_id] || 0) + Number(s.current_qty);
        }
      });

      return (locs ?? []).map((l) => ({
        id: l.id,
        name: l.name,
        address: l.address,
        leader: l.leader_id ? profilesMap[l.leader_id] ?? '—' : '—',
        currentStock: stockByLocation[l.id] || 0,
        type: (l.type || 'pos') as LocationType,
        lat: typeof l.lat === 'number' ? l.lat : null,
        lng: typeof l.lng === 'number' ? l.lng : null,
      }));
    },
  });
}

export function useAddLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (loc: {
      name: string;
      address: string;
      type: LocationType;
      leaderId?: string;
      lat?: number | null;
      lng?: number | null;
    }) => {
      const insertData: {
        name: string;
        address: string;
        type: string;
        leader_id?: string;
        lat?: number;
        lng?: number;
      } = {
        name: loc.name,
        address: loc.address,
        type: loc.type,
      };
      if (loc.leaderId) {
        insertData.leader_id = loc.leaderId;
      }
      // W-79: współrzędne tylko z pinezką (obie naraz, ADR-035); bez niej kolumn nie wysyłamy, więc
      // dodanie działa też na bazie sprzed migracji N14.
      if (typeof loc.lat === 'number' && typeof loc.lng === 'number') {
        insertData.lat = loc.lat;
        insertData.lng = loc.lng;
      }
      const { error } = await supabase.from('pos_locations').insert(insertData);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-locations'] });
      qc.invalidateQueries({ queryKey: ['admin-location-details'] });
      qc.invalidateQueries({ queryKey: ['admin-kpis'] });
      qc.invalidateQueries({ queryKey: ['admin-pos-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-pos-overview'] });
    },
  });
}

export function useDeleteLocation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (locationId: string) => {
      const { data: location, error: locationError } = await supabase
        .from('pos_locations')
        .select('id, name, leader_id, type')
        .eq('id', locationId)
        .maybeSingle();

      if (locationError) throw locationError;
      if (!location) throw new Error('Nie znaleziono lokalizacji do usunięcia.');

      const [
        posRequests,
        posInventories,
        deliveryPoints,
        movesFrom,
        movesTo,
        transferOrders,
        dryReports,
        dailyReports,
        shortageReports,
        b2bOrders,
      ] = await Promise.all([
        supabase.from('pos_requests').select('id', { count: 'exact', head: true }).eq('location_id', locationId),
        supabase.from('pos_inventories').select('id', { count: 'exact', head: true }).eq('location_id', locationId),
        supabase.from('delivery_points').select('id', { count: 'exact', head: true }).eq('location_id', locationId),
        supabase.from('inventory_moves').select('id', { count: 'exact', head: true }).eq('from_location', locationId),
        supabase.from('inventory_moves').select('id', { count: 'exact', head: true }).eq('to_location', locationId),
        supabase.from('transfer_orders').select('id', { count: 'exact', head: true }).eq('recipient_id', locationId),
        supabase.from('dry_stock_reports').select('id', { count: 'exact', head: true }).eq('location_id', locationId),
        supabase.from('pos_daily_reports').select('id', { count: 'exact', head: true }).eq('location_id', locationId),
        supabase.from('pos_shortage_reports').select('id', { count: 'exact', head: true }).eq('location_id', locationId),
        location.leader_id && (location.type === 'b2b' || location.type === 'b2b_virtual')
          ? supabase.from('b2b_orders').select('id', { count: 'exact', head: true }).eq('client_id', location.leader_id)
          : Promise.resolve({ count: 0, error: null } as { count: number | null; error: null }),
      ]);

      const dependencyErrors = [
        posRequests.error,
        posInventories.error,
        deliveryPoints.error,
        movesFrom.error,
        movesTo.error,
        transferOrders.error,
        dryReports.error,
        dailyReports.error,
        shortageReports.error,
        b2bOrders.error,
      ].filter(Boolean);

      if (dependencyErrors.length > 0) {
        throw dependencyErrors[0];
      }

      const blockers = [
        { label: 'zapotrzebowania POS', count: posRequests.count ?? 0 },
        { label: 'inwentaryzacje POS', count: posInventories.count ?? 0 },
        { label: 'punkty dostaw', count: deliveryPoints.count ?? 0 },
        { label: 'ruchy magazynowe wydania', count: movesFrom.count ?? 0 },
        { label: 'ruchy magazynowe przyjęcia', count: movesTo.count ?? 0 },
        { label: 'zlecenia transferowe', count: transferOrders.count ?? 0 },
        { label: 'raporty magazynu suchego', count: dryReports.count ?? 0 },
        { label: 'raporty dzienne POS', count: dailyReports.count ?? 0 },
        { label: 'raporty braków POS', count: shortageReports.count ?? 0 },
        { label: 'zamówienia B2B', count: b2bOrders.count ?? 0 },
      ].filter((entry) => entry.count > 0);

      if (blockers.length > 0) {
        throw new Error(
          `Nie można usunąć lokalizacji, ponieważ ma historię operacyjną: ${blockers
            .map((entry) => `${entry.label} (${entry.count})`)
            .join(', ')}.`
        );
      }

      const cleanupSteps = [
        supabase.from('point_employees').delete().eq('location_id', locationId),
        supabase.from('location_stocks').delete().eq('location_id', locationId),
        supabase.from('pos_classic_optimal_levels').delete().eq('pos_id', locationId),
        supabase.from('pos_dry_optimal_levels').delete().eq('pos_id', locationId),
        supabase.from('pos_ice_optimal_levels').delete().eq('pos_id', locationId),
      ];

      const cleanupResults = await Promise.all(cleanupSteps);
      const cleanupError = cleanupResults.find((result) => result.error)?.error;
      if (cleanupError) throw cleanupError;

      const { error: deleteError } = await supabase
        .from('pos_locations')
        .delete()
        .eq('id', locationId);

      if (deleteError) throw deleteError;

      return location.name;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-locations'] });
      qc.invalidateQueries({ queryKey: ['admin-location-details'] });
      qc.invalidateQueries({ queryKey: ['admin-kpis'] });
      qc.invalidateQueries({ queryKey: ['admin-pos-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-pos-overview'] });
    },
  });
}


// ── Global Stock Matrix ──

export function useGlobalStockMatrix() {
  return useQuery({
    queryKey: ['admin-stock-matrix'],
    queryFn: async () => {
      // Fetch locations for names
      const { data: locs } = await supabase
        .from('pos_locations')
        .select('id, name')
        .order('name');

      // Stan efektywny: widok i ruchy po ostatniej inwentaryzacji punktu (W-76/K6, #151)
      const stocks = await pobierzStanEfektywny();

      const locationStocks: LocationStock[] = (locs ?? []).map((l) => {
        const stocksForLoc: Record<string, number> = {};
        stocks.forEach((s) => {
          if (s.location_id === l.id && s.flavor_id && s.current_qty) {
            stocksForLoc[s.flavor_id] = (stocksForLoc[s.flavor_id] || 0) + Number(s.current_qty);
          }
        });
        return {
          locationId: l.id,
          locationName: l.name,
          stocks: stocksForLoc,
        };
      });

      return locationStocks;
    },
  });
}

// ── KPI helpers ──

// ── Braki magazynu suchego (W-53, ADR-028 pkt 7, B-321) ──

export interface BrakSuchy {
  id: string;
  locationName: string;
  productName: string;
  currentQty: number;
  optimalQty: number;
  shortageQty: number;
}

interface WierszBraku {
  report_id: string | null;
  product_id: string | null;
  location_name: string | null;
  product_name: string | null;
  current_qty: number | null;
  optimal_qty: number | null;
  shortage_qty: number | null;
}

/** Brak relacji: PostgREST (`PGRST205`, stara baza bez widoku) albo Postgres (`42P01`). */
const KODY_BRAKU_WIDOKU = new Set(['PGRST205', '42P01']);

function naBraki(wiersze: WierszBraku[]): BrakSuchy[] {
  return wiersze
    .map((w) => ({
      id: `${w.report_id}:${w.product_id}`,
      locationName: w.location_name ?? '?',
      productName: w.product_name ?? '?',
      currentQty: w.current_qty ?? 0,
      optimalQty: w.optimal_qty ?? 0,
      shortageQty: w.shortage_qty ?? 0,
    }))
    .sort(
      (a, b) =>
        a.locationName.localeCompare(b.locationName, 'pl') ||
        a.productName.localeCompare(b.productName, 'pl') ||
        a.id.localeCompare(b.id),
    );
}

/**
 * Zapas dla starej bazy bez widoku (ADR-028 pkt 7): to samo co `braki_suche_najnowsze`, liczone na
 * ekranie. Każdy punkt z `pos_locations` (bez filtra typu, Z4), jeden najnowszy raport na punkt
 * (`created_at desc, id desc`, limit 1), pozycje z `shortage_qty > 0` i nazwy produktów.
 */
async function brakiSucheZapas(): Promise<WierszBraku[]> {
  const { data: punkty, error: bladPunktow } = await supabase.from('pos_locations').select('id, name');
  if (bladPunktow) throw bladPunktow;

  const najnowsze = await Promise.all(
    (punkty ?? []).map(async (punkt) => {
      const { data, error } = await supabase
        .from('dry_stock_reports')
        .select('id, location_id, created_at')
        .eq('location_id', punkt.id)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(1);
      if (error) throw error;
      return data?.[0] ? { raportId: data[0].id, nazwa: punkt.name } : null;
    }),
  );
  const raporty = najnowsze.filter((r): r is { raportId: string; nazwa: string } => r !== null);
  if (raporty.length === 0) return [];

  const [pozycjeRes, produktyRes] = await Promise.all([
    supabase
      .from('dry_stock_report_items')
      .select('report_id, product_id, current_qty, optimal_qty, shortage_qty')
      .in('report_id', raporty.map((r) => r.raportId))
      .gt('shortage_qty', 0),
    supabase.from('dry_products').select('id, name'),
  ]);
  if (pozycjeRes.error) throw pozycjeRes.error;
  if (produktyRes.error) throw produktyRes.error;

  const nazwaPunktu = new Map(raporty.map((r) => [r.raportId, r.nazwa]));
  const nazwaProduktu = new Map((produktyRes.data ?? []).map((p) => [p.id, p.name]));
  return (pozycjeRes.data ?? []).map((i) => ({
    report_id: i.report_id,
    product_id: i.product_id,
    location_name: nazwaPunktu.get(i.report_id) ?? null,
    product_name: nazwaProduktu.get(i.product_id) ?? null,
    current_qty: i.current_qty,
    optimal_qty: i.optimal_qty,
    shortage_qty: i.shortage_qty,
  }));
}

/**
 * Braki magazynu suchego z najnowszego raportu każdego punktu (W-53): wspólne źródło zakładki
 * „Mag. Suchy” → „Braki” i kafelka „Braki Suche” (R4). Czyta widok `braki_suche_najnowsze`; przy
 * `PGRST205`/`42P01` liczy to samo na ekranie; inny błąd rzuca.
 */
export async function pobierzBrakiSuche(): Promise<BrakSuchy[]> {
  const { data, error } = await supabase
    .from('braki_suche_najnowsze')
    .select('report_id, product_id, location_name, product_name, current_qty, optimal_qty, shortage_qty');
  if (!error) return naBraki(data ?? []);
  if (!KODY_BRAKU_WIDOKU.has(error.code)) throw error;
  return naBraki(await brakiSucheZapas());
}

export function useAdminKPIs() {
  return useQuery({
    queryKey: ['admin-kpis'],
    queryFn: async () => {
      // Total stock: stan efektywny (widok i ruchy po ostatniej inwentaryzacji punktu, W-76/K6, #151)
      const stocks = await pobierzStanEfektywny();

      // Flavor prices
      const { data: flavors } = await supabase
        .from('flavors')
        .select('id, price');

      const priceMap: Record<string, number> = {};
      (flavors ?? []).forEach((f) => {
        priceMap[f.id] = Number(f.price);
      });

      let totalStock = 0;
      let warehouseValue = 0;
      stocks.forEach((s) => {
        const qty = Number(s.current_qty) || 0;
        totalStock += qty;
        if (s.flavor_id) {
          warehouseValue += qty * (priceMap[s.flavor_id] || 0);
        }
      });

      // Alerts count
      const { count: alertsCount } = await supabase
        .from('alerts')
        .select('id', { count: 'exact', head: true })
        .eq('is_resolved', false);

      // Freezer summary
      const { data: freezerData } = await supabase
        .from('freezer_summary')
        .select('total_full_qty, total_leftover_qty');
      let freezerFull = 0, freezerLeftover = 0;
      (freezerData ?? []).forEach(f => {
        freezerFull += Number(f.total_full_qty) || 0;
        freezerLeftover += Number(f.total_leftover_qty) || 0;
      });

      // B2B orders by status
      const { count: b2bSubmitted } = await supabase
        .from('b2b_orders').select('id', { count: 'exact', head: true }).eq('status', 'submitted');
      const { count: b2bAccepted } = await supabase
        .from('b2b_orders').select('id', { count: 'exact', head: true }).eq('status', 'accepted');
      const { count: b2bInRoute } = await supabase
        .from('b2b_orders').select('id', { count: 'exact', head: true }).eq('status', 'in_route');

      // POS active requests
      const { count: posActive } = await supabase
        .from('pos_requests')
        .select('id', { count: 'exact', head: true })
        .is('archived_at', null)
        .in('status', [...ACTIVE_POS_STATUSES]);

      // Deliveries in route
      const { count: deliveriesInRoute } = await supabase
        .from('delivery_points').select('id', { count: 'exact', head: true }).eq('status', 'pending');

      // Braki suche: to samo zestawienie co zakładka „Braki” (W-53/K2). Błąd jak dziś: 0 (F-02, znany problem).
      const dryShortages = await pobierzBrakiSuche().then(
        (braki) => braki.length,
        () => 0,
      );

      return {
        totalStock,
        warehouseValue,
        alertsCount: alertsCount || 0,
        freezerFull,
        freezerLeftover,
        b2bSubmitted: b2bSubmitted || 0,
        b2bAccepted: b2bAccepted || 0,
        b2bInRoute: b2bInRoute || 0,
        posActive: posActive || 0,
        deliveriesInRoute: deliveriesInRoute || 0,
        dryShortages,
      };
    },
  });
}
