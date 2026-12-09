// Ł1 (issue #167): kolumna stanu na liście lokalizacji administratora (useAdminLocations, LocationsList)
// liczy stan punktu jak „Stan globalny” (useGlobalStockMatrix): ostatnia inwentaryzacja + ruchy po niej
// (pobierzStanEfektywny, W-76/K6, #151). Przed poprawką lista czytała sam widok location_effective_stock,
// więc dostawa po inwentaryzacji nie zmieniała liczby.
// Atrapa klienta Supabase: tabele w pamięci, filtry używane przez hooki (`or`, `gt`, `in`) i `range(od, do)`
// tnące wynik jak PostgREST (najwyżej 1000 wierszy na odpowiedź, także bez `range`).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import type { POSLocation } from "@/types/admin";

const LIMIT_POSTGREST = 1000;

type Wiersz = Record<string, unknown>;

const baza = vi.hoisted(() => ({
  tabele: {} as Record<string, Record<string, unknown>[]>,
  zakresy: {} as Record<string, [number, number][]>,
  szczegoly: {} as Record<string, { currentStock: number }>,
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    const filtry: Array<(w: Record<string, unknown>) => boolean> = [];
    let zakres: [number, number] | null = null;
    const wykonaj = () => {
      if (zakres) (baza.zakresy[tabela] ??= []).push(zakres);
      const [od, doIndeksu] = zakres ?? [0, LIMIT_POSTGREST - 1];
      const koniec = Math.min(doIndeksu, od + LIMIT_POSTGREST - 1);
      const wiersze = (baza.tabele[tabela] ?? []).filter((w) => filtry.every((f) => f(w)));
      return { data: wiersze.slice(od, koniec + 1), error: null };
    };
    const q: Record<string, unknown> = {};
    for (const metoda of ["select", "order", "eq"]) q[metoda] = () => q;
    q.in = (kolumna: string, wartosci: unknown[]) => {
      filtry.push((w) => wartosci.includes(w[kolumna]));
      return q;
    };
    q.gt = (kolumna: string, wartosc: string) => {
      filtry.push((w) => Date.parse(String(w[kolumna])) > Date.parse(wartosc));
      return q;
    };
    // Postać z pobierzStanEfektywny: `from_location.in.(a,b),to_location.in.(a,b)`.
    q.or = (wyrazenie: string) => {
      const warunki = [...wyrazenie.matchAll(/(\w+)\.in\.\(([^)]*)\)/g)].map(([, kolumna, lista]) => ({
        kolumna,
        wartosci: lista.split(","),
      }));
      filtry.push((w) => warunki.some((c) => c.wartosci.includes(String(w[c.kolumna]))));
      return q;
    };
    q.range = (od: number, doIndeksu: number) => {
      zakres = [od, doIndeksu];
      return q;
    };
    q.then = (ok: (w: unknown) => unknown, blad: (e: unknown) => unknown) => Promise.resolve(wykonaj()).then(ok, blad);
    return q;
  }
  return { supabase: { from: zapytanie } };
});

vi.mock("@/hooks/useAdminLocationDetails", () => ({
  useAdminLocationDetails: () => ({ data: baza.szczegoly, isLoading: false }),
}));
vi.mock("@/components/pos/POSContainersSummary", () => ({ POSContainersSummary: () => null }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));

import { useAdminLocations, useGlobalStockMatrix } from "@/hooks/useAdmin";
import { LocationsList } from "@/components/admin/LocationsList";

const PUNKT = "punkt-1";
const MROZNIA = "mroznia-1";
const AUTO = "auto-1";
const INWENTARYZACJA = "2026-12-09T10:00:00.000+00:00";
const PO_INWENTARYZACJI = "2026-12-09T11:00:00.000+00:00";

function wrapper({ children }: { children: ReactNode }) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client: klient }, children);
}

function ruch(r: { od?: string | null; do?: string | null; ilosc: number; chwila?: string; smak?: string }): Wiersz {
  return {
    quantity: r.ilosc,
    from_location: r.od ?? null,
    to_location: r.do ?? null,
    created_at: r.chwila ?? PO_INWENTARYZACJI,
    production_batches: { flavor_id: r.smak ?? "smak-a" },
  };
}

/** Punkt z inwentaryzacją (5 kuwet smaku A), mroźnia z ledgera (4 kuwety). */
function bazaWyjsciowa() {
  baza.tabele = {
    pos_locations: [
      { id: MROZNIA, name: "Mroźnia Centralna", address: "ul. Testowa 1", leader_id: null, type: "warehouse" },
      { id: PUNKT, name: "Punkt Testowy", address: "ul. Testowa 2", leader_id: null, type: "pos" },
    ],
    profiles: [],
    location_effective_stock: [
      { location_id: PUNKT, flavor_id: "smak-a", current_qty: 5 },
      { location_id: MROZNIA, flavor_id: "smak-a", current_qty: 4 },
    ],
    pos_inventories: [{ id: "inw-1", location_id: PUNKT, created_at: INWENTARYZACJA }],
    inventory_moves: [],
  };
}

async function listaLokalizacji() {
  const { result } = renderHook(() => useAdminLocations(), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  return result.current.data!;
}

async function stanGlobalny() {
  const { result } = renderHook(() => useGlobalStockMatrix(), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  return result.current.data!;
}

function stanNaLiscie(lista: POSLocation[], id: string) {
  return lista.find((l) => l.id === id)?.currentStock;
}

/** Suma komórek punktu w „Stanie globalnym” (kolumna lokalizacji). */
function sumaWStanieGlobalnym(macierz: Awaited<ReturnType<typeof stanGlobalny>>, id: string) {
  const kolumna = macierz.find((l) => l.locationId === id);
  return Object.values(kolumna?.stocks ?? {}).reduce((a, b) => a + b, 0);
}

beforeEach(() => {
  bazaWyjsciowa();
  baza.zakresy = {};
  baza.szczegoly = {};
});

describe("Ł1 (#167): stan punktu na liście lokalizacji administratora", () => {
  test("dostawa 2 kuwet po inwentaryzacji: kolumna stanu punktu = inwentaryzacja + 2", async () => {
    baza.tabele.inventory_moves = [ruch({ od: AUTO, do: PUNKT, ilosc: 2 })];

    const lista = await listaLokalizacji();

    expect(stanNaLiscie(lista, PUNKT)).toBe(5 + 2);
    expect(stanNaLiscie(lista, MROZNIA)).toBe(4);
  });

  test("ruch z chwili inwentaryzacji i wcześniejszy nie zmieniają stanu punktu (jak dziś)", async () => {
    baza.tabele.inventory_moves = [
      ruch({ do: PUNKT, ilosc: 1, chwila: INWENTARYZACJA }),
      ruch({ do: PUNKT, ilosc: 3, chwila: "2026-12-09T09:00:00.000+00:00" }),
    ];

    expect(stanNaLiscie(await listaLokalizacji(), PUNKT)).toBe(5);
  });

  test("punkt bez inwentaryzacji: stan z widoku jak dziś", async () => {
    baza.tabele.pos_inventories = [];
    baza.tabele.inventory_moves = [ruch({ od: AUTO, do: PUNKT, ilosc: 2 })];

    expect(stanNaLiscie(await listaLokalizacji(), PUNKT)).toBe(5);
  });

  test("lista lokalizacji i „Stan globalny” dają tę samą liczbę dla punktu i mroźni", async () => {
    baza.tabele.inventory_moves = [
      ruch({ od: AUTO, do: PUNKT, ilosc: 2 }),
      ruch({ od: AUTO, do: PUNKT, ilosc: 1, smak: "smak-b" }),
      ruch({ od: PUNKT, ilosc: 1, chwila: "2026-12-09T12:00:00.000+00:00" }),
    ];

    const lista = await listaLokalizacji();
    const macierz = await stanGlobalny();

    expect(stanNaLiscie(lista, PUNKT)).toBe(7);
    expect(stanNaLiscie(lista, PUNKT)).toBe(sumaWStanieGlobalnym(macierz, PUNKT));
    expect(stanNaLiscie(lista, MROZNIA)).toBe(sumaWStanieGlobalnym(macierz, MROZNIA));
  });

  test("ponad 1000 ruchów po inwentaryzacji: wynik nie jest ucięty (odczyt stronami)", async () => {
    baza.tabele.inventory_moves = Array.from({ length: 2500 }, () => ruch({ od: AUTO, do: PUNKT, ilosc: 1 }));

    expect(stanNaLiscie(await listaLokalizacji(), PUNKT)).toBe(5 + 2500);
    expect(baza.zakresy.inventory_moves).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  test("ponad 1000 wierszy widoku stanu: wynik nie jest ucięty (odczyt stronami)", async () => {
    const smaki = Array.from({ length: 1200 }, (_, i) => ({ location_id: MROZNIA, flavor_id: `smak-${i}`, current_qty: 1 }));
    baza.tabele.location_effective_stock = [...baza.tabele.location_effective_stock, ...smaki];

    expect(stanNaLiscie(await listaLokalizacji(), MROZNIA)).toBe(4 + 1200);
    expect(baza.zakresy.location_effective_stock).toEqual([
      [0, 999],
      [1000, 1999],
    ]);
  });
});

describe("Ł1 (#167): LocationsList pokazuje stan z listy lokalizacji", () => {
  test("odznaka stanu punktu to stan efektywny z useAdminLocations, nie sam widok ze szczegółów", () => {
    // Szczegóły lokalizacji (useAdminLocationDetails) liczą z samego widoku: 5; lista: 5 + dostawa 2.
    baza.szczegoly = { [PUNKT]: { currentStock: 5, employees: [], totalSold: 0, totalOrdered: 0 } } as typeof baza.szczegoly;
    const punkt: POSLocation = { id: PUNKT, name: "Punkt Testowy", address: "ul. Testowa 2", leader: "—", currentStock: 7, type: "pos" };

    render(createElement(LocationsList, { locations: [punkt], onSelectLocation: vi.fn() }), { wrapper });

    const karta = document.querySelector(`[data-lokalizacja="${PUNKT}"]`) as HTMLElement;
    expect(karta).not.toBeNull();
    expect(within(karta).getByText("7 szt", { exact: true })).toHaveAttribute("data-stan-lokalizacji");
    expect(screen.queryByText("5 szt", { exact: true })).toBeNull();
  });
});
