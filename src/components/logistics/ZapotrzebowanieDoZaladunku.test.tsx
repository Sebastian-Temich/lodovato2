// Ł3 (issue #171): zapotrzebowanie punktu skompletowane na auto logistyka (ready_for_dispatch), którego
// okno przydziału zamknięto bez wyboru, jest w kolumnie „Do załadunku” z przyciskiem „Przypisz kierowcę”.
// Przycisk otwiera to samo okno przydziału (AssignDriverModal) co po kompletacji; po przydziale
// (przypisz_trase ze źródłem pos) zapotrzebowanie przechodzi do „W trasie”. LogisticsPickingQueue z
// prawdziwymi hookami src/hooks/useLogistics.ts i prawdziwym oknem przydziału na atrapie Supabase z
// tabelami w pamięci. Lista wyboru kierowcy (Radix Select) zastąpiona natywnym <select>, bo jsdom nie
// obsługuje wskaźnika Radix; wybór i zapis idą przez kod okna. Przejście od logowania: e2e/operacje/
// L3-zapotrzebowanie-do-zaladunku.spec.ts (CI).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const baza = vi.hoisted(() => ({
  tabele: {} as Record<string, Record<string, unknown>[]>,
  rpc: vi.fn(),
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
      then: (gotowe: (w: { data: unknown; error: null }) => unknown) => Promise.resolve({ data: wiersze, error: null }).then(gotowe),
    };
    return z;
  }
  return {
    supabase: {
      auth: { getUser: () => Promise.resolve({ data: { user: { id: "logistyk-1" } } }) },
      from: zapytanie,
      rpc: (nazwa: string, argumenty: unknown) => baza.rpc(nazwa, argumenty),
    },
  };
});
vi.mock("@/lib/geocode", () => ({ geocodeAddress: () => Promise.resolve(null) }));
vi.mock("@/hooks/useDrivers", () => ({
  useDriversWithTrucks: () => ({ data: [{ userId: "kierowca-1", name: "Kierowca Pierwszy", truckName: "Auto 1" }] }),
}));
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value: string; onValueChange: (v: string) => void; children: ReactNode }) => (
    <select aria-label="Kierowca" value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">Wybierz kierowcę...</option>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));
vi.mock("@/hooks/useRipeningFlavors", () => ({ useRipeningFlavors: () => ({ data: {} }) }));
vi.mock("@/hooks/usePOSSummary", () => ({ usePOSLocationSummary: () => ({ data: undefined }) }));
vi.mock("@/components/pos/POSContainersSummary", () => ({ POSContainersSummary: () => null }));
vi.mock("@/components/logistics/POSOrderResolver", () => ({ POSOrderResolver: () => null }));

import { LogisticsPickingQueue } from "./LogisticsPickingQueue";

/** Zapotrzebowanie punktu-1 po „Skompletuj” (ready_for_dispatch) z pozycją kompletacji 2 × smak-1. */
function ustawBaze() {
  baza.tabele = {
    b2b_orders: [
      { id: "b2b-spakowane", client_id: "klient-1", delivery_date: "2026-12-10", status: "ready_for_dispatch", notes: null, order_number: "20261210_klient", archived_at: null },
    ],
    b2b_order_items: [{ id: "poz-b2b", order_id: "b2b-spakowane", flavor_id: "smak-1", quantity: 1, flavors: { name: "Śmietanka" } }],
    profiles: [{ user_id: "klient-1", name: "Klient Spakowany" }],
    pos_requests: [
      { id: "pos-skompletowane", location_id: "punkt-1", created_by: "u", created_at: "2026-12-09T07:00:00Z", status: "ready_for_dispatch", notes: null, archived_at: null },
    ],
    pos_request_shortage_items: [
      { id: "brak-1", request_id: "pos-skompletowane", shortage_type: "classic", reference_key: "cream", quantity: 2 },
    ],
    pos_request_items: [
      { id: "kompl-1", request_id: "pos-skompletowane", flavor_id: "smak-1", quantity: 2, flavors: { name: "Śmietanka Klasyczna" } },
    ],
    pos_locations: [
      { id: "punkt-1", name: "Punkt Skompletowany", address: "ul. Testowa 1", type: "pos" },
      { id: "auto-logistyka", name: "Auto logistyka", type: "truck", leader_id: "logistyk-1" },
    ],
    transfer_orders: [],
    delivery_points: [],
    current_stock: [],
  };
  baza.rpc.mockReset();
  // przypisz_trase jak w bazie: zapotrzebowanie przechodzi do in_route.
  baza.rpc.mockImplementation((nazwa: string, argumenty: { _order_id?: string }) => {
    if (nazwa === "przypisz_trase") {
      for (const r of baza.tabele.pos_requests) if (r.id === argumenty._order_id) r.status = "in_route";
    }
    return Promise.resolve({ data: null, error: null });
  });
}

function owijka({ children }: { children: ReactNode }) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={klient}>{children}</QueryClientProvider>;
}

/** Kafelek zamówienia: najbliższy przodek tekstu z obramowaniem (jak `karta` w e2e). */
function kafelek(kolumna: HTMLElement, tekst: string): HTMLElement {
  const kafel = within(kolumna).getByText(tekst, { exact: true }).closest(".border-2");
  expect(kafel).not.toBeNull();
  return kafel as HTMLElement;
}

async function kafelekDoZaladunku(): Promise<HTMLElement> {
  render(<LogisticsPickingQueue />, { wrapper: owijka });
  const kolumna = await screen.findByRole("region", { name: "Do załadunku" });
  await within(kolumna).findByText("Punkt Skompletowany", { exact: true });
  return kafelek(kolumna, "Punkt Skompletowany");
}

/** Okno przydziału z kafelka: „Przypisz kierowcę”, wybór kierowcy z listy. */
async function wybierzKierowce(kafel: HTMLElement): Promise<HTMLElement> {
  fireEvent.click(within(kafel).getByRole("button", { name: "Przypisz kierowcę" }));
  const okno = await screen.findByRole("dialog", { name: "Przypisz do kierowcy" });
  fireEvent.change(within(okno).getByRole("combobox", { name: "Kierowca" }), { target: { value: "kierowca-1" } });
  return okno;
}

beforeEach(ustawBaze);

describe("Ł3 (#171): skompletowane zapotrzebowanie punktu w „Do załadunku”", () => {
  test("zapotrzebowanie po „Skompletuj” jest w „Do załadunku” z przyciskiem „Przypisz kierowcę” i danymi jak w „Do spakowania”", async () => {
    const kafel = await kafelekDoZaladunku();

    expect(within(kafel).getByText("POS", { exact: true })).toBeInTheDocument();
    expect(within(kafel).getByText("Śmietanka", { exact: true })).toBeInTheDocument();
    expect(within(kafel).getByText("brak 2 szt.", { exact: true })).toBeInTheDocument();
    expect(within(kafel).getAllByRole("button").map((b) => b.textContent?.trim())).toEqual(["Przypisz kierowcę"]);
    // Zamówienie hurtowe w tym samym stanie zostaje w kolumnie z dzisiejszym przyciskiem.
    const kolumna = screen.getByRole("region", { name: "Do załadunku" });
    expect(within(kafelek(kolumna, "Klient Spakowany")).getAllByRole("button").map((b) => b.textContent?.trim())).toEqual([
      "Załaduj na auto",
    ]);
    expect(within(kolumna).getByTestId("liczba-kolumny").textContent).toBe("2");
    // W pozostałych kolumnach go nie ma.
    for (const inna of ["Do przyjęcia", "Do spakowania", "W trasie"]) {
      expect(within(screen.getByRole("region", { name: inna })).queryByText("Punkt Skompletowany")).toBeNull();
    }
  });

  test("„Przypisz kierowcę” i wybór kierowcy wołają przypisz_trase ze źródłem pos i pozycjami kompletacji; kafelek przechodzi do „W trasie”", async () => {
    const okno = await wybierzKierowce(await kafelekDoZaladunku());
    // To samo okno co po kompletacji: pozycje kompletacji na liście.
    expect(within(okno).getByText("Śmietanka Klasyczna")).toBeInTheDocument();

    fireEvent.click(within(okno).getByRole("button", { name: "Przypisz" }));

    await waitFor(() => expect(baza.rpc).toHaveBeenCalledWith("przypisz_trase", expect.anything()));
    expect(baza.rpc.mock.calls.filter(([nazwa]) => nazwa === "przypisz_trase")).toHaveLength(1);
    expect(baza.rpc.mock.calls[0][1]).toMatchObject({
      _source: "pos",
      _order_id: "pos-skompletowane",
      _driver_id: "kierowca-1",
      _truck_id: "auto-logistyka",
      _items: [{ flavor_id: "smak-1", quantity: 2 }],
      _recipient_name: "Punkt Skompletowany",
    });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Przypisz do kierowcy" })).toBeNull());
    const wTrasie = screen.getByRole("region", { name: "W trasie" });
    await within(wTrasie).findByText("Punkt Skompletowany", { exact: true });
    expect(within(screen.getByRole("region", { name: "Do załadunku" })).queryByText("Punkt Skompletowany")).toBeNull();
  });

  test("dwa kliknięcia podczas zapisu: przydział idzie raz, przyciski przydziału zablokowane do końca zapisu", async () => {
    let zakonczZapis: (w: { data: null; error: null }) => void = () => {};
    baza.rpc.mockImplementation(() => new Promise((gotowe) => (zakonczZapis = gotowe)));
    const kafel = await kafelekDoZaladunku();
    const okno = await wybierzKierowce(kafel);
    const przypisz = within(okno).getByRole("button", { name: "Przypisz" });

    fireEvent.click(przypisz);
    await waitFor(() => expect(baza.rpc).toHaveBeenCalledTimes(1));
    fireEvent.click(przypisz);
    expect(przypisz).toBeDisabled();
    // Kafelek za otwartym oknem (Radix ukrywa tło przed czytnikami), stąd `hidden: true`.
    const przyciskKafelka = within(kafel).getByRole("button", { name: "Przypisz kierowcę", hidden: true });
    expect(przyciskKafelka).toBeDisabled();
    fireEvent.click(przyciskKafelka);
    fireEvent.click(przypisz);

    zakonczZapis({ data: null, error: null });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Przypisz do kierowcy" })).toBeNull());
    expect(baza.rpc).toHaveBeenCalledTimes(1);
  });
});
