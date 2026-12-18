// Mapa odświeżania na żywo (W-71; ADR-033 pkt 1, 3, 7): tabela z publikacji supabase_realtime →
// prefiksy kluczy TanStack Query widoków łańcucha, które jej zmiana ma unieważnić. Jeden hook
// (src/hooks/useOdswiezanieNaZywo.ts) subskrybuje każdą tabelę z mapy. Nowa tabela łańcucha = wpis w
// publikacji (migracja) i tutaj. Klucze ekranów spoza łańcucha (matryca uprawnień, dziennik korekt,
// użytkownicy, konfiguracja) celowo poza mapą (W-71 „Poza zakresem”). Wyjątek: lista punktów „Konfig. POS”
// (`admin-pos-locations`) przy pos_locations, żeby nowy punkt pojawiał się bez przeładowania (#185 a).
// Przy pos_locations też klucze map tras i Kompletacji (W-80, ADR-035 pkt 4).

export type KluczZapytania = readonly string[];

/** Okno łączenia zdarzeń: seria zmian w tym czasie daje jedno unieważnienie na klucz (ADR-033 pkt 3). */
export const OKNO_LACZENIA_MS = 300;

/** Zapas, gdy kanał nie jest SUBSCRIBED: co tyle unieważniamy wszystkie klucze mapy (ADR-033 pkt 4, W-71 Z2). */
export const ODSWIEZANIE_ZAPASOWE_MS = 30_000;

/** Stan magazynów, mroźni, aut i punktów (partie i ruchy). */
const STAN: KluczZapytania[] = [
  ["current_stock"],
  ["freezer_summary"],
  ["batches"],
  ["production_history"],
  ["freezer-stock-by-batch"],
  ["storage-location-stock"],
  ["admin-freezer-data"],
  ["admin-stock-matrix"],
  ["admin-kpis"],
  ["admin-alerts"],
  ["admin-locations"],
  ["admin-location-details"],
  ["admin-pos-overview"],
  ["pos-stock"],
  ["pos-location-summary"],
  ["pos-latest-shortages"],
  ["incoming-deliveries"],
  ["pos-delivery-history"],
  ["truck-stock"],
  ["truck-stock-detailed"],
  ["logistics-truck-stock"],
  ["ripening-flavors"],
  ["b2b-products"],
  ["b2b-availability"],
];

/** Zamówienia B2B: kompletacja, pulpity, zamówienia i katalog klienta, wydanie z magazynu. */
const ZAMOWIENIA_B2B: KluczZapytania[] = [
  ["logistics-accepted-orders"],
  ["admin-b2b-orders"],
  ["admin-kpis"],
  ["admin-freezer-data"],
  ["admin-locations"],
  ["b2b-orders"],
  ["b2b-availability"],
  ["b2b-allocations"],
  ["pending_orders"],
  ["freezer_summary"],
];

/** Zapotrzebowania i inwentaryzacje punktów: kompletacja, zamówienia i stan POS, ekrany punktu. */
const ZAPOTRZEBOWANIA: KluczZapytania[] = [
  ["logistics-pos-orders"],
  ["logistics-accepted-orders"],
  ["pos-requests"],
  ["admin-pos-orders"],
  ["admin-pos-overview"],
  ["admin-pos-detail"],
  ["admin-pos-inventory-detail"],
  ["admin-location-details"],
  ["admin-locations"],
  ["admin-kpis"],
];

/** Inwentaryzacje punktu: stan i braki punktu (dane do formularza tylko jako wartości startowe). */
const INWENTARYZACJE: KluczZapytania[] = [
  ...ZAPOTRZEBOWANIA,
  ["pos-stock"],
  ["pos-inventories"],
  ["pos-inventory-detail"],
  ["pos-latest-shortages"],
  ["pos-last-inventory-values"],
  ["pos-location-summary"],
];

/** Trasy, punkty dostaw i transfery: kierowca, auto, dostawy punktu i klienta, rejestr tras. */
const DOSTAWY: KluczZapytania[] = [
  ["driver-deliveries"],
  ["logistics-deliveries"],
  ["logistics-accepted-orders"],
  ["incoming-deliveries"],
  ["pos-delivery-history"],
  ["delivery-registry"],
  ["truck-stock"],
  ["logistics-truck-stock"],
  ["b2b-orders"],
  ["pos-requests"],
  ["pos-stock"],
  ["pos-location-summary"],
  ["pos-latest-shortages"],
  ["admin-pos-overview"],
  ["admin-kpis"],
];

/** Kolumna „W trasie” w Kompletacji (useZamowieniaWTrasie): znika po archiwizacji i dostawie (review T44). */
const W_TRASIE: KluczZapytania = ["logistics-w-trasie"];

/**
 * „Dostawy” odbiorcy (W-85, ADR-039 pkt 7): „W drodze” i „Historia” (przedrostek `incoming-deliveries`).
 * Załadunek z kierowcą i potwierdzenie odbiorcy zmieniają przystanek (delivery_points, klucz w DOSTAWY) i
 * zamówienie B2B, więc obie tabele odświeżają listę odbiorcy.
 */
const DOSTAWY_ODBIORCY: KluczZapytania = ["incoming-deliveries"];

export const KLUCZE_NA_ZYWO = {
  // Publikacja przed N13 (20260421093620, 20260421095417).
  b2b_reservations: ZAMOWIENIA_B2B,
  b2b_orders: [...ZAMOWIENIA_B2B, W_TRASIE, DOSTAWY_ODBIORCY],
  flavors: [
    ["b2b-products"],
    ["b2b-availability"],
    ["flavors"],
    ["flavors-active"],
    ["admin-flavors"],
    ["freezer_summary"],
    ["admin-freezer-data"],
    ["ripening-flavors"],
  ],
  pos_inventories: INWENTARYZACJE,
  pos_inventory_items: INWENTARYZACJE,
  // Migracja N13 (20261209180100_n13_publikacja_realtime.sql, ADR-033 pkt 1).
  production_batches: STAN,
  inventory_moves: STAN,
  pos_requests: [...ZAPOTRZEBOWANIA, W_TRASIE],
  pos_request_items: ZAPOTRZEBOWANIA,
  b2b_order_items: ZAMOWIENIA_B2B,
  // DOSTAWY ma już klucz „Dostaw” odbiorcy (incoming-deliveries).
  delivery_points: [...DOSTAWY, W_TRASIE],
  delivery_items: DOSTAWY,
  transfer_orders: [...DOSTAWY, W_TRASIE],
  pos_locations: [
    ["admin-locations"],
    ["admin-location-details"],
    ["admin-pos-overview"],
    ["admin-pos-inventory-detail"],
    ["pos-location"],
    ["pos-location-summary"],
    ["pos-stock"],
    ["pos-inventories"],
    ["pos-latest-shortages"],
    ["pos-last-inventory-values"],
    ["pos-requests"],
    ["incoming-deliveries"],
    ["pos-delivery-history"],
    ["b2b-location"],
    ["admin-pos-locations"],
    // W-80 (ADR-035 pkt 4): pinezka zmieniona przez administratora odświeża mapę „Trasy”, „Auto” i
    // mapkę zlecenia w „Kompletacji” (miejsce punktu czytane na żywo z lokalizacji).
    ["driver-deliveries"],
    ["logistics-deliveries"],
    ["logistics-miejsca-odbiorcow"],
  ],
} as const satisfies Record<string, readonly KluczZapytania[]>;

export type TabelaNaZywo = keyof typeof KLUCZE_NA_ZYWO;

/** Tabele subskrybowane przez jeden kanał (wszystkie z publikacji supabase_realtime). */
export const TABELE_NA_ZYWO = Object.keys(KLUCZE_NA_ZYWO) as TabelaNaZywo[];

function bezPowtorzen(klucze: Iterable<KluczZapytania>): KluczZapytania[] {
  const wynik = new Map<string, KluczZapytania>();
  for (const k of klucze) {
    const id = JSON.stringify(k);
    if (!wynik.has(id)) wynik.set(id, k);
  }
  return [...wynik.values()];
}

/** Klucze do unieważnienia po zmianach w tabelach `tabele`, bez powtórzeń; nieznane tabele pomijane. */
export function kluczeDlaTabel(tabele: Iterable<string>): KluczZapytania[] {
  const klucze: KluczZapytania[] = [];
  for (const t of tabele) {
    if (Object.prototype.hasOwnProperty.call(KLUCZE_NA_ZYWO, t)) klucze.push(...KLUCZE_NA_ZYWO[t as TabelaNaZywo]);
  }
  return bezPowtorzen(klucze);
}

/** Wszystkie klucze mapy (zapas pollingu i powrót połączenia). */
export function wszystkieKlucze(): KluczZapytania[] {
  return kluczeDlaTabel(TABELE_NA_ZYWO);
}
