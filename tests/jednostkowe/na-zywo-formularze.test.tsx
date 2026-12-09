// W-71/K4, R3 (issue #149, T48; ADR-033 pkt 5): zmiana innej osoby przychodzi na żywo w trakcie
// wpisywania, a wpisane dane zostają. Panel przez prawdziwy DashboardLayout z useOdswiezanieNaZywo i atrapą
// kanału Realtime; dane z TanStack Query z „serwera” w teście, który zmienia się między pobraniami.
// Sprawdzane: koszyk klienta B2B z uwagami (B2BDashboard) i inwentaryzacja punktu (InventoryForm).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { CartItem } from "@/types/admin";
import { realtime } from "./pomocnicze/atrapa-realtime";

const serwer = vi.hoisted(() => ({
  rola: "b2b_client",
  produkty: [] as { id: string; name: string }[],
  smaki: [] as { id: string; name: string; color: string; category: string }[],
  ostatnie: {
    flavors: {} as Record<string, { top: number; bottom: number; freezer: number }>,
    dry: {} as Record<string, number>,
    emptyContainers: 0,
    inventoryId: null as string | null,
  },
  pobrania: { produkty: 0, zamowienia: 0, smaki: 0, ostatnie: 0 },
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u-1", email: "osoba@example.com", name: "Osoba Testowa", role: serwer.rola },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/integrations/supabase/client", async () => {
  const { realtime: r } = await import("./pomocnicze/atrapa-realtime");
  const zapytanie: Record<string, unknown> = {};
  for (const metoda of ["select", "in", "eq", "order", "limit", "gte", "lt"]) zapytanie[metoda] = () => zapytanie;
  zapytanie.maybeSingle = async () => ({ data: { id: "punkt-1", name: "Kawiarnia Testowa" }, error: null });
  return { supabase: { ...r.supabase, from: () => zapytanie } };
});
vi.mock("@/hooks/useB2B", async () => {
  const { useQuery } = await import("@tanstack/react-query");
  return {
    useB2BProducts: () =>
      useQuery({
        queryKey: ["b2b-products"],
        queryFn: async () => {
          serwer.pobrania.produkty += 1;
          return [...serwer.produkty];
        },
      }),
    useB2BOrders: () =>
      useQuery({
        queryKey: ["b2b-orders"],
        queryFn: async () => {
          serwer.pobrania.zamowienia += 1;
          return [];
        },
      }),
    useB2BAllocations: () => useQuery({ queryKey: ["b2b-allocations", "u-1"], queryFn: async () => [] }),
    useB2BAvailability: () => useQuery({ queryKey: ["b2b-availability"], queryFn: async () => ({}) }),
    useSubmitB2BOrder: () => ({ mutateAsync: vi.fn(), isPending: false }),
    useCancelB2BOrder: () => ({ mutateAsync: vi.fn(), isPending: false }),
  };
});
vi.mock("@/hooks/useRipeningFlavors", () => ({ useRipeningFlavors: () => ({ data: {} }) }));
vi.mock("@/components/b2b/IncomingDeliveries", () => ({ B2BIncomingDeliveries: () => null }));
// Katalog: atrapa z liczbą produktów z zapytania (widać odświeżenie) i przyciskiem dodania 3 kuwet.
const TRZY_KUWETY: CartItem[] = [
  { flavorId: "s1", flavorName: "Śmietanka testowa", quantity: 2, price: 95 },
  { flavorId: "s2", flavorName: "Truskawka testowa", quantity: 1, price: 98 },
];
vi.mock("@/components/b2b/ProductCatalog", () => ({
  ProductCatalog: ({ products, onAddToCart }: { products: unknown[]; onAddToCart: (item: CartItem) => void }) => (
    <section aria-label="atrapa: katalog">
      <p>Produktów w katalogu: {products.length}</p>
      <button type="button" onClick={() => TRZY_KUWETY.forEach(onAddToCart)}>
        atrapa: dodaj 3 kuwety
      </button>
    </section>
  ),
}));
vi.mock("@/hooks/useFlavors", async () => {
  const { useQuery } = await import("@tanstack/react-query");
  return {
    useFlavors: () =>
      useQuery({
        queryKey: ["flavors"],
        queryFn: async () => {
          serwer.pobrania.smaki += 1;
          return [...serwer.smaki];
        },
      }),
  };
});
vi.mock("@/hooks/useDryStorage", () => ({ useDryProducts: () => ({ data: [], isLoading: false }) }));
vi.mock("@/hooks/usePOSInventory", async () => {
  const { useQuery } = await import("@tanstack/react-query");
  return {
    useIceClassics: () => ({ data: [] }),
    usePOSIceOptimalLevels: () => ({ data: [] }),
    usePOSClassicOptimalLevels: () => ({ data: [] }),
    usePOSDryOptimalLevels: () => ({ data: [] }),
    useSubmitInventory: () => ({ mutateAsync: vi.fn(), isPending: false }),
    useLastInventoryValues: (locationId: string) =>
      useQuery({
        queryKey: ["pos-last-inventory-values", locationId],
        queryFn: async () => {
          serwer.pobrania.ostatnie += 1;
          return structuredClone(serwer.ostatnie);
        },
      }),
  };
});

import B2BDashboard from "@/pages/B2BDashboard";
import { DashboardLayout } from "@/components/DashboardLayout";
import { InventoryForm } from "@/components/pos/InventoryForm";

function renderuj(element: ReactNode, adres = "/") {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 300_000 } } })}>
      <MemoryRouter initialEntries={[adres]}>{element}</MemoryRouter>
    </QueryClientProvider>,
  );
}

/** Zmiana innej osoby: zdarzenia Realtime z tabel, potem okno łączenia 300 ms i ponowne pobranie. */
function zmianaInnejOsoby(...tabele: string[]) {
  act(() => {
    for (const t of tabele) realtime.emituj(t, "UPDATE");
  });
}

beforeEach(() => {
  realtime.wyczysc();
  serwer.pobrania = { produkty: 0, zamowienia: 0, smaki: 0, ostatnie: 0 };
  // Tablet: koszyk obok katalogu (W-68), żeby katalog i koszyk były na ekranie jednocześnie.
  vi.stubGlobal("matchMedia", (zapytanie: string) => {
    const min = /min-width:\s*(\d+)px/.exec(zapytanie);
    const max = /max-width:\s*(\d+)px/.exec(zapytanie);
    const matches = (!min || 1024 >= Number(min[1])) && (!max || 1024 <= Number(max[1]));
    return { matches, media: zapytanie, addEventListener: () => {}, removeEventListener: () => {} };
  });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("W-71/K4: koszyk B2B w trakcie wpisywania", () => {
  test("zmiana katalogu i zamówień od innej osoby odświeża katalog, a koszyk z uwagami zostaje", async () => {
    serwer.rola = "b2b_client";
    serwer.produkty = [{ id: "s1", name: "Śmietanka testowa" }];
    renderuj(<B2BDashboard />, "/b2b?widok=katalog");
    expect(await screen.findByText("Produktów w katalogu: 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "atrapa: dodaj 3 kuwety" }));
    fireEvent.change(screen.getByLabelText("Uwagi do zamówienia"), { target: { value: "Dostawa przed 9:00" } });
    expect(screen.getByRole("region", { name: "Koszyk (3)" })).toBeInTheDocument();

    serwer.produkty = [...serwer.produkty, { id: "s3", name: "Pistacja testowa" }];
    zmianaInnejOsoby("flavors", "b2b_orders");

    expect(await screen.findByText("Produktów w katalogu: 2")).toBeInTheDocument();
    expect(serwer.pobrania.produkty).toBe(2);
    await waitFor(() => expect(serwer.pobrania.zamowienia).toBe(2));
    expect(screen.getByRole("region", { name: "Koszyk (3)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Śmietanka testowa" })).toBeInTheDocument();
    expect(screen.getByLabelText("Uwagi do zamówienia")).toHaveValue("Dostawa przed 9:00");
  });
});

describe("W-71/K4: inwentaryzacja punktu w trakcie wpisywania", () => {
  test("nowa inwentaryzacja i zmiana smaków od innej osoby nie nadpisują wpisanych wartości ani kroku", async () => {
    serwer.rola = "pos_leader";
    serwer.smaki = [{ id: "s1", name: "Śmietanka testowa", color: "#FFF8E1", category: "mleczne" }];
    serwer.ostatnie = {
      flavors: { s1: { top: 1000, bottom: 800, freezer: 2 } },
      dry: {},
      emptyContainers: 1,
      inventoryId: "inw-1",
    };
    renderuj(
      <DashboardLayout>
        <InventoryForm locationId="punkt-1" onBack={() => {}} />
      </DashboardLayout>,
    );
    const gora = await screen.findByLabelText("Witryna góra");
    expect(gora).toHaveValue("1000");

    fireEvent.change(gora, { target: { value: "1500" } });
    fireEvent.change(screen.getByLabelText("Witryna dół"), { target: { value: "650" } });

    serwer.smaki = [...serwer.smaki, { id: "s2", name: "Truskawka testowa", color: "#FCE4EC", category: "owocowe" }];
    serwer.ostatnie = {
      flavors: { s1: { top: 2000, bottom: 100, freezer: 5 }, s2: { top: 300, bottom: 0, freezer: 1 } },
      dry: {},
      emptyContainers: 4,
      inventoryId: "inw-2",
    };
    zmianaInnejOsoby("pos_inventories", "pos_inventory_items", "flavors");

    await waitFor(() => expect(serwer.pobrania.ostatnie).toBe(2));
    await waitFor(() => expect(serwer.pobrania.smaki).toBe(2));
    expect(screen.getByLabelText("Witryna góra")).toHaveValue("1500");
    expect(screen.getByLabelText("Witryna dół")).toHaveValue("650");
    expect(screen.getByText("Smak 1 z 1")).toBeInTheDocument();
  });
});
