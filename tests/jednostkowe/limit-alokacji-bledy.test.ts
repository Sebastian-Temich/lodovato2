// W-75/K2 (B2; issue #145, T45): limit alokacji klienta B2B (useB2BAllocations) przy błędzie zapytania
// o pozycje zamówień i przy ponad 1000 pozycjach (limit wierszy PostgREST na jedno zapytanie).
// Atrapa klienta Supabase: b2b_allocations i b2b_order_items w pamięci, `range(od, do)` tnie wynik jak
// PostgREST (najwyżej 1000 wierszy na odpowiedź). Ekran katalogu przy błędzie:
// tests/jednostkowe/w75-admin-b2b.test.tsx („B2: katalog …”).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";

const LIMIT_POSTGREST = 1000;

const baza = vi.hoisted(() => ({
  alokacje: [] as Record<string, unknown>[],
  pozycje: [] as Record<string, unknown>[],
  bladPozycji: null as { message: string } | null,
  zakresy: [] as [number, number][],
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "klient-1", email: "klient@example.com", role: "b2b_client" } }),
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    let zakres: [number, number] | null = null;
    const wykonaj = () => {
      if (tabela === "b2b_allocations") return { data: baza.alokacje, error: null };
      if (tabela !== "b2b_order_items") return { data: [], error: null };
      if (baza.bladPozycji) return { data: null, error: baza.bladPozycji };
      if (zakres) baza.zakresy.push(zakres);
      const [od, doIndeksu] = zakres ?? [0, LIMIT_POSTGREST - 1];
      const koniec = Math.min(doIndeksu, od + LIMIT_POSTGREST - 1);
      return { data: baza.pozycje.slice(od, koniec + 1), error: null };
    };
    const q: Record<string, unknown> = {};
    for (const metoda of ["select", "eq", "in", "gte", "lt", "not", "order"]) q[metoda] = () => q;
    q.range = (od: number, doIndeksu: number) => {
      zakres = [od, doIndeksu];
      return q;
    };
    q.then = (ok: (w: unknown) => unknown, blad: (e: unknown) => unknown) => Promise.resolve(wykonaj()).then(ok, blad);
    return q;
  }
  return { supabase: { from: zapytanie } };
});

import { useB2BAllocations } from "@/hooks/useB2B";

function wrapper({ children }: { children: ReactNode }) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client: klient }, children);
}

/** Pozycja zamówienia złożonego teraz (w bieżącym okresie alokacji). */
function pozycja(ilosc: number) {
  return { flavor_id: "smak-1", quantity: ilosc, b2b_orders: { created_at: new Date().toISOString(), status: "submitted" } };
}

beforeEach(() => {
  baza.alokacje = [{ id: "a1", flavor_id: "smak-1", max_quantity: 5000, period: "weekly", flavors: { name: "Śmietanka" } }];
  baza.pozycje = [];
  baza.bladPozycji = null;
  baza.zakresy = [];
});

describe("W-75/K2 (B2): limit alokacji w katalogu klienta hurtowego", () => {
  test("błąd zapytania o pozycje zamówień → hook w stanie błędu, bez wyliczonego limitu", async () => {
    baza.bladPozycji = { message: "upstream timeout" };

    const { result } = renderHook(() => useB2BAllocations(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });

  test("1500 pozycji w okresie → wykorzystanie liczy wszystkie (więcej niż 1000 pozycji)", async () => {
    baza.pozycje = Array.from({ length: 1500 }, () => pozycja(2));

    const { result } = renderHook(() => useB2BAllocations(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([
      expect.objectContaining({ flavorId: "smak-1", maxQuantity: 5000, used: 3000, remaining: 2000 }),
    ]);
    expect(baza.zakresy).toEqual([
      [0, 999],
      [1000, 1999],
    ]);
  });

  test("dokładnie 1000 pozycji → druga strona pusta, wykorzystanie z 1000 pozycji", async () => {
    baza.pozycje = Array.from({ length: 1000 }, () => pozycja(1));

    const { result } = renderHook(() => useB2BAllocations(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.[0]).toMatchObject({ used: 1000, remaining: 4000 });
  });
});
