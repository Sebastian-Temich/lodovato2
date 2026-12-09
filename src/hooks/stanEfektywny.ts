// Stan efektywny lokalizacji dla „Stanu globalnego” i kafla „Całkowity stan” prezesa (W-76/K6, issue #151).
// Widok location_effective_stock liczy punkt sprzedaży z inwentaryzacją wyłącznie z jej pozycji, więc
// dostawa (i każdy inny ruch) po ostatniej inwentaryzacji nie zmieniała stanu punktu u prezesa, choć
// „Stan punktu” (usePOSStock) i „Stan POS” (pos_location_summary) ją doliczają. Tu ta sama reguła:
// pozycje ostatniej inwentaryzacji + ruchy punktu późniejsze niż ona, najniżej 0 (jak usePOSStock).
// Ruch z tej samej chwili co inwentaryzacja (korekta zapisana w jej transakcji) jest już w jej pozycjach.
// Odczyt z bazy: pobierzStanEfektywny w useAdmin.ts.

export interface WierszStanu {
  location_id: string;
  flavor_id: string;
  current_qty: number;
}

export interface RuchStanu {
  from_location: string | null;
  to_location: string | null;
  flavor_id: string;
  quantity: number;
  created_at: string;
}

/** Rozmiar strony odczytu: PostgREST zwraca najwyżej 1000 wierszy na zapytanie (max_rows). */
export const STRONA_ODCZYTU = 1000;

/**
 * Wszystkie wiersze zapytania stronami (`pobierzStrone(od, do)` z `.order` po kluczu i `.range(od, do)`),
 * do pierwszej niepełnej strony, jak w useB2B.ts (W-75/K2). Błąd dowolnej strony zwraca ten błąd
 * zamiast uciętej listy.
 */
export async function wszystkieStrony<T>(
  pobierzStrone: (od: number, doIndeksu: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  rozmiar: number = STRONA_ODCZYTU,
): Promise<{ wiersze: T[]; blad: unknown }> {
  const wiersze: T[] = [];
  for (let od = 0; ; od += rozmiar) {
    const { data, error } = await pobierzStrone(od, od + rozmiar - 1);
    if (error) return { wiersze, blad: error };
    const strona = data ?? [];
    wiersze.push(...strona);
    if (strona.length < rozmiar) return { wiersze, blad: null };
  }
}

/** Wiersze stanu z ruchami po ostatniej inwentaryzacji punktów z `ostatnie` (id punktu → chwila inwentaryzacji). */
export function dodajRuchyPoInwentaryzacji(
  stan: WierszStanu[],
  ostatnie: ReadonlyMap<string, string>,
  ruchy: RuchStanu[],
): WierszStanu[] {
  const zmiany = new Map<string, { location_id: string; flavor_id: string; delta: number }>();
  const dolicz = (lokalizacja: string | null, flavorId: string, delta: number, chwila: number) => {
    if (!lokalizacja) return;
    const inwentaryzacja = ostatnie.get(lokalizacja);
    if (inwentaryzacja === undefined || !(chwila > Date.parse(inwentaryzacja))) return;
    const klucz = `${lokalizacja}|${flavorId}`;
    const z = zmiany.get(klucz) ?? { location_id: lokalizacja, flavor_id: flavorId, delta: 0 };
    z.delta += delta;
    zmiany.set(klucz, z);
  };
  for (const r of ruchy) {
    const chwila = Date.parse(r.created_at);
    const ilosc = Number(r.quantity) || 0;
    dolicz(r.to_location, r.flavor_id, ilosc, chwila);
    dolicz(r.from_location, r.flavor_id, -ilosc, chwila);
  }
  if (zmiany.size === 0) return stan;

  const wynik = stan.map((w) => {
    const klucz = `${w.location_id}|${w.flavor_id}`;
    const z = zmiany.get(klucz);
    if (!z) return w;
    zmiany.delete(klucz);
    return { ...w, current_qty: Math.max(0, Number(w.current_qty) + z.delta) };
  });
  for (const z of zmiany.values()) {
    if (z.delta > 0) wynik.push({ location_id: z.location_id, flavor_id: z.flavor_id, current_qty: z.delta });
  }
  return wynik;
}
