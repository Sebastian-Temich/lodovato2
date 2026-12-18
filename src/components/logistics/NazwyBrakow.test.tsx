// Nazwy braków na karcie zapotrzebowania punktu w Kompletacji (issue #221, T65; W-88/K4, R3).
// LogisticsPickingQueue z prawdziwymi hookami na atrapie Supabase z tabelami w pamięci: brak produktu
// suchego pokazuje nazwę z katalogu dry_products, a brak produktu usuniętego (nieaktywnego albo bez
// wiersza) „Produkt usunięty”; identyfikator dry_products nie pojawia się nigdy.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const baza = vi.hoisted(() => ({
  tabele: {} as Record<string, Record<string, unknown>[]>,
}));

vi.mock("@/integrations/supabase/client", () => {
  /** Zapytanie PostgREST na wierszach tabeli w pamięci: select, in, eq, is, gt, order, limit, maybeSingle. */
  function zapytanie(tabela: string) {
    let wiersze = [...(baza.tabele[tabela] ?? [])];
    const z = {
      select: () => z,
      in: (kolumna: string, wartosci: unknown[]) => {
        wiersze = wiersze.filter((w) => wartosci.includes(w[kolumna]));
        return z;
      },
      eq: (kolumna: string, wartosc: unknown) => {
        wiersze = wiersze.filter((w) => w[kolumna] === wartosc);
        return z;
      },
      is: (kolumna: string, wartosc: unknown) => {
        wiersze = wiersze.filter((w) => (w[kolumna] ?? null) === wartosc);
        return z;
      },
      gt: (kolumna: string, wartosc: number) => {
        wiersze = wiersze.filter((w) => Number(w[kolumna]) > wartosc);
        return z;
      },
      order: () => z,
      limit: () => z,
      maybeSingle: () => Promise.resolve({ data: wiersze[0] ?? null, error: null }),
      then: (gotowe: (w: { data: unknown; error: null }) => unknown) =>
        Promise.resolve({ data: wiersze, error: null }).then(gotowe),
    };
    return z;
  }
  return {
    supabase: {
      auth: { getUser: () => Promise.resolve({ data: { user: { id: "logistyk-1" } } }) },
      from: zapytanie,
      rpc: () => Promise.resolve({ data: null, error: null }),
    },
  };
});
vi.mock("@/hooks/useRipeningFlavors", () => ({ useRipeningFlavors: () => ({ data: {} }) }));
vi.mock("@/hooks/usePOSSummary", () => ({ usePOSLocationSummary: () => ({ data: undefined }) }));
vi.mock("@/components/pos/POSContainersSummary", () => ({ POSContainersSummary: () => null }));
vi.mock("@/components/logistics/AssignDriverModal", () => ({ AssignDriverModal: () => null }));
vi.mock("@/components/logistics/POSOrderResolver", () => ({ POSOrderResolver: () => null }));

import { LogisticsPickingQueue } from "./LogisticsPickingQueue";

/** Identyfikatory dry_products (UUID jak w bazie), które nie mogą trafić na kartę. */
const KUBKI = "c0000000-0000-4000-8000-000000000001";
const USUNIETY = "c0000000-0000-4000-8000-000000000002";
const NIEAKTYWNY = "c0000000-0000-4000-8000-000000000003";

function ustawBaze() {
  baza.tabele = {
    b2b_orders: [],
    b2b_order_items: [],
    profiles: [],
    pos_requests: [
      { id: "pos-braki", location_id: "punkt-1", created_by: "u", created_at: "2026-12-18T07:00:00Z", status: "submitted", notes: null, archived_at: null },
    ],
    pos_request_shortage_items: [
      { id: "brak-kl", request_id: "pos-braki", shortage_type: "classic", reference_key: "cream", quantity: 2 },
      { id: "brak-kat", request_id: "pos-braki", shortage_type: "category", reference_key: "Owocowe", quantity: 1 },
      { id: "brak-suchy", request_id: "pos-braki", shortage_type: "dry", reference_key: KUBKI, quantity: 5 },
      { id: "brak-usuniety", request_id: "pos-braki", shortage_type: "dry", reference_key: USUNIETY, quantity: 3 },
      { id: "brak-nieaktywny", request_id: "pos-braki", shortage_type: "dry", reference_key: NIEAKTYWNY, quantity: 4 },
    ],
    pos_locations: [{ id: "punkt-1", name: "Punkt Braków", address: "ul. Testowa 1", type: "pos" }],
    dry_products: [
      { id: KUBKI, name: "Kubki 150 ml", is_active: true },
      { id: NIEAKTYWNY, name: "Łyżeczki stare", is_active: false },
    ],
    transfer_orders: [],
    delivery_points: [],
    current_stock: [],
  };
}

function owijka({ children }: { children: ReactNode }) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={klient}>{children}</QueryClientProvider>;
}

/** Karta zapotrzebowania „Punkt Braków” w kolumnie „Do przyjęcia”. */
async function kartaPunktu(): Promise<HTMLElement> {
  render(<LogisticsPickingQueue />, { wrapper: owijka });
  const kolumna = await screen.findByRole("region", { name: "Do przyjęcia" });
  const tytul = await within(kolumna).findByText("Punkt Braków", { exact: true });
  const karta = tytul.closest(".border-2");
  expect(karta).not.toBeNull();
  return karta as HTMLElement;
}

beforeEach(ustawBaze);

describe("W-88/K4: nazwy braków na karcie punktu (tablica logistyki)", () => {
  test("W-88/K4: brak produktu suchego pokazuje nazwę produktu z katalogu, nie identyfikator", async () => {
    const karta = await kartaPunktu();

    expect(await within(karta).findByText("Kubki 150 ml")).toBeInTheDocument();
    expect(karta.textContent).not.toContain(KUBKI);
  });

  test("W-88/K4: brak usuniętego produktu suchego (bez wiersza albo nieaktywny) pokazuje „Produkt usunięty”", async () => {
    const karta = await kartaPunktu();

    await waitFor(() => expect(within(karta).getAllByText("Produkt usunięty")).toHaveLength(2));
    expect(karta.textContent).not.toContain(USUNIETY);
    expect(karta.textContent).not.toContain(NIEAKTYWNY);
    expect(within(karta).queryByText("Łyżeczki stare")).toBeNull();
  });

  test("W-88 R3: karta nie pokazuje identyfikatora produktu suchego także przed wczytaniem katalogu", async () => {
    render(<LogisticsPickingQueue />, { wrapper: owijka });
    const kolumna = await screen.findByRole("region", { name: "Do przyjęcia" });
    // Każdy stan karty od pierwszego renderu: identyfikator nigdy w treści.
    expect(kolumna.textContent).not.toMatch(/c0000000-/);
    await within(kolumna).findByText("Kubki 150 ml");
    expect(kolumna.textContent).not.toMatch(/c0000000-/);
  });

  test("braki klasyczne i kategorii pokazują nazwę jak dotąd (Śmietanka, Owocowe)", async () => {
    const karta = await kartaPunktu();

    expect(within(karta).getByText("Śmietanka")).toBeInTheDocument();
    expect(within(karta).getByText("Owocowe")).toBeInTheDocument();
  });
});
