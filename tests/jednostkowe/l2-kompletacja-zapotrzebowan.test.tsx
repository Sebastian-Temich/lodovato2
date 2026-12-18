// Ł2 (issue #168): wydanie zapotrzebowania punktu w Kompletacji. Test wchodzi od ekranu
// LogisticsPickingQueue (prawdziwe hooki useLogistics i okno POSOrderResolver na atrapie Supabase z
// tabelami w pamięci) i sprawdza, którą operacją bazy idzie zapotrzebowanie: „Skompletuj” → wybór
// 2 kuwet smaku → „Załaduj na pojazd” woła skompletuj_zapotrzebowanie, a przypisanie kierowcy
// przypisz_trase ze źródłem 'pos'; zaladuj_zamowienie_b2b (operacja zamówień hurtowych) nie pada.
// Dla kontrastu zamówienie hurtowe „Załaduj” idzie od N16 (issue #222, W-85/K1) przez okno wyboru
// kierowcy i zaladuj_z_kierowca.
// Skutki tych operacji w bazie: supabase/tests/l2_wydanie_zapotrzebowan.sql (pgTAP).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { AcceptedOrder } from "@/hooks/useLogistics";

const MROZNIA = "4e26573c-b007-4136-aea4-c2ba110dcda2";

const baza = vi.hoisted(() => ({
  tabele: {} as Record<string, Record<string, unknown>[]>,
  /** Wywołania funkcji bazy: [nazwa, argumenty]. */
  rpc: [] as [string, Record<string, unknown>][],
  /** Zapisy do tabel (update, insert): [tabela, operacja]. */
  zapisy: [] as [string, string][],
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
      update: () => {
        baza.zapisy.push([tabela, "update"]);
        return z;
      },
      insert: () => {
        baza.zapisy.push([tabela, "insert"]);
        return z;
      },
      maybeSingle: () => Promise.resolve({ data: wiersze[0] ?? null, error: null }),
      then: (gotowe: (w: { data: unknown; error: null }) => unknown) => Promise.resolve({ data: wiersze, error: null }).then(gotowe),
    };
    return z;
  }
  return {
    supabase: {
      auth: { getUser: () => Promise.resolve({ data: { user: { id: "logistyk-1" } } }) },
      from: zapytanie,
      rpc: (nazwa: string, argumenty: Record<string, unknown>) => {
        baza.rpc.push([nazwa, argumenty]);
        return Promise.resolve({ data: null, error: null });
      },
    },
  };
});
vi.mock("@/lib/geocode", () => ({ geocodeAddress: () => Promise.resolve({ lat: 52.25, lng: 21 }) }));
vi.mock("@/hooks/useRipeningFlavors", () => ({ useRipeningFlavors: () => ({ data: {} }) }));
vi.mock("@/hooks/usePOSSummary", () => ({ usePOSLocationSummary: () => ({ data: undefined }) }));
vi.mock("@/hooks/useDryStorage", () => ({ useDryProducts: () => ({ data: [] }) }));
vi.mock("@/components/pos/POSContainersSummary", () => ({ POSContainersSummary: () => null }));
// Okno „Załaduj” zamówienia hurtowego (N16, W-85/K1): lista kierowców z atrapy, Radix Select jako natywny
// <select> (jsdom nie obsługuje wskaźnika Radix).
vi.mock("@/hooks/useDrivers", () => ({
  useDriversWithTrucks: () => ({
    data: [{ userId: "kierowca-1", name: "Kierowca 1", truckId: "auto-k1", truckName: "Auto 1" }],
    isLoading: false,
  }),
}));
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value: string; onValueChange: (v: string) => void; children: ReactNode }) => (
    <select aria-label="Kierowca" value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">—</option>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));
// Okno przypisania kierowcy: atrapa z jednym przyciskiem, który przekazuje zamówienie z okna kompletacji
// do onAssign (wybór kierowcy z listy sprawdza e2e/lancuch/lancuch.spec.ts).
vi.mock("@/components/logistics/AssignDriverModal", () => ({
  AssignDriverModal: ({ order, onAssign }: { order: AcceptedOrder | null; onAssign: (o: AcceptedOrder, k: string) => Promise<void> }) =>
    order ? (
      <div role="dialog" aria-label="Przypisz do kierowcy">
        <button type="button" onClick={() => void onAssign(order, "kierowca-1").catch(() => {})}>
          Przypisz kierowcę 1
        </button>
      </div>
    ) : null,
}));

import { LogisticsPickingQueue } from "@/components/logistics/LogisticsPickingQueue";

function ustawBaze() {
  baza.tabele = {
    b2b_orders: [
      {
        id: "b2b-1",
        client_id: "klient-1",
        delivery_date: "2026-12-10",
        status: "accepted",
        notes: null,
        order_number: "20261210_kawiarnia",
        archived_at: null,
      },
    ],
    b2b_order_items: [{ id: "poz-b2b-1", order_id: "b2b-1", flavor_id: "smak-x", quantity: 2, flavors: { name: "Smak X" } }],
    profiles: [{ user_id: "klient-1", name: "Kawiarnia" }],
    pos_requests: [
      {
        id: "zap-1",
        location_id: "punkt-1",
        created_by: "kierownik-1",
        created_at: "2026-12-09T07:00:00Z",
        status: "accepted",
        notes: null,
        archived_at: null,
      },
    ],
    pos_request_shortage_items: [{ id: "brak-1", request_id: "zap-1", shortage_type: "category", reference_key: "Owocowe", quantity: 2 }],
    pos_locations: [
      { id: "punkt-1", name: "Punkt Rynek", address: "ul. Testowa 2", type: "pos", leader_id: "kierownik-1" },
      { id: "auto-logistyka", name: "Auto logistyka", address: null, type: "truck", leader_id: "logistyk-1" },
    ],
    current_stock: [
      {
        batch_id: "partia-x",
        flavor_id: "smak-x",
        flavor_name: "Smak X",
        flavor_color: "#f00",
        batch_number: "P-1",
        current_qty: 5,
        batch_type: "full",
        batch_status: "active",
        location_id: MROZNIA,
      },
    ],
    flavors: [{ id: "smak-x", name: "Smak X", category: "Owocowe", color: "#f00", is_active: true }],
    ice_classics: [],
    transfer_orders: [],
    delivery_points: [],
  };
  baza.rpc = [];
  baza.zapisy = [];
}

const nowyKlient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

function owijka({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={nowyKlient()}>{children}</QueryClientProvider>;
}

/** Kafelek kolumny Kompletacji z nazwą klienta albo punktu (jak `kafelKompletacji` w e2e łańcucha). */
async function kafelek(kolumna: string, nazwa: string): Promise<HTMLElement> {
  const region = await screen.findByRole("region", { name: kolumna });
  const tekst = await within(region).findByText(nazwa, { exact: true });
  return tekst.closest(".border-2") as HTMLElement;
}

const nazwyRpc = () => baza.rpc.map(([nazwa]) => nazwa);

beforeEach(ustawBaze);

describe("Ł2: zapotrzebowanie punktu w Kompletacji idzie operacjami zapotrzebowań, nie zamówień hurtowych", () => {
  test("Ł2/K1: „Skompletuj” → 2 kuwety smaku X → „Załaduj na pojazd” woła skompletuj_zapotrzebowanie (mroźnia → auto logistyka), bez zaladuj_zamowienie_b2b", async () => {
    render(<LogisticsPickingQueue />, { wrapper: owijka });

    fireEvent.click(within(await kafelek("Do spakowania", "Punkt Rynek")).getByRole("button", { name: "Skompletuj" }));
    const okno = await screen.findByRole("dialog", { name: "Kompletacja: Punkt Rynek" });
    const wiersz = (await within(okno).findByText("Smak X")).closest("div.py-1") as HTMLElement;
    const plus = within(wiersz).getAllByRole("button")[1];
    fireEvent.click(plus);
    fireEvent.click(plus);
    expect(within(okno).getByText("2/2")).toBeInTheDocument();
    fireEvent.click(within(okno).getByRole("button", { name: "Załaduj na pojazd" }));

    await waitFor(() => expect(nazwyRpc()).toContain("skompletuj_zapotrzebowanie"));
    expect(baza.rpc).toEqual([
      [
        "skompletuj_zapotrzebowanie",
        {
          _request_id: "zap-1",
          _truck_id: "auto-logistyka",
          _items: [{ flavor_id: "smak-x", quantity: 2 }],
          _moves: [{ batch_id: "partia-x", quantity: 2, batch_type: "full" }],
        },
      ],
    ]);
    expect(nazwyRpc()).not.toContain("zaladuj_zamowienie_b2b");
    // Stan ready_for_dispatch ustawia funkcja bazy; ekran nie zmienia zapotrzebowania ani zamówień osobno.
    expect(baza.zapisy).toEqual([]);
  });

  test("Ł2/K1, K3: przypisanie kierowcy po kompletacji woła przypisz_trase ze źródłem pos, pozycjami z kompletacji i nazwą punktu", async () => {
    render(<LogisticsPickingQueue />, { wrapper: owijka });

    fireEvent.click(within(await kafelek("Do spakowania", "Punkt Rynek")).getByRole("button", { name: "Skompletuj" }));
    const okno = await screen.findByRole("dialog", { name: "Kompletacja: Punkt Rynek" });
    const wiersz = (await within(okno).findByText("Smak X")).closest("div.py-1") as HTMLElement;
    const plus = within(wiersz).getAllByRole("button")[1];
    fireEvent.click(plus);
    fireEvent.click(plus);
    fireEvent.click(within(okno).getByRole("button", { name: "Załaduj na pojazd" }));

    fireEvent.click(await screen.findByRole("button", { name: "Przypisz kierowcę 1" }));
    await waitFor(() => expect(nazwyRpc()).toContain("przypisz_trase"));
    const [, argumenty] = baza.rpc.find(([nazwa]) => nazwa === "przypisz_trase")!;
    expect(argumenty).toEqual({
      _source: "pos",
      _order_id: "zap-1",
      _driver_id: "kierowca-1",
      _truck_id: "auto-logistyka",
      _items: [{ flavor_id: "smak-x", quantity: 2 }],
      _recipient_name: "Punkt Rynek",
      _lat: 52.25,
      _lng: 21,
      _delivery_date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
    expect(nazwyRpc()).toEqual(["skompletuj_zapotrzebowanie", "przypisz_trase"]);
    expect(baza.zapisy).toEqual([]);
  });

  test("Ł2 (kontrast): zamówienie hurtowe „Załaduj” z wybranym kierowcą idzie przez zaladuj_z_kierowca (N16), bez okna kompletacji punktu", async () => {
    const klient = nowyKlient();
    render(
      <QueryClientProvider client={klient}>
        <LogisticsPickingQueue />
      </QueryClientProvider>,
    );

    const kafel = await kafelek("Do spakowania", "Kawiarnia");
    // Ekran sprawdza stan mroźni z osobnego zapytania: przed jego wczytaniem „Załaduj” kończy się
    // komunikatem bez okna, więc test klika raz, gdy żadne zapytanie już nie trwa.
    await waitFor(() => expect(klient.isFetching()).toBe(0));
    fireEvent.click(within(kafel).getByRole("button", { name: "Załaduj" }));
    const okno = await screen.findByRole("dialog", { name: "Załaduj na auto" });
    fireEvent.change(within(okno).getByRole("combobox", { name: "Kierowca" }), { target: { value: "kierowca-1" } });
    fireEvent.click(within(okno).getByRole("button", { name: "Załaduj" }));

    await waitFor(() => expect(nazwyRpc()).toContain("zaladuj_z_kierowca"));
    expect(baza.rpc).toEqual([["zaladuj_z_kierowca", { _typ: "b2b", _id: "b2b-1", _driver_id: "kierowca-1" }]]);
    expect(screen.queryByRole("dialog", { name: /^Kompletacja:/ })).toBeNull();
  });
});
