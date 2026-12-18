// Kolumna „W trasie” w Kompletacji (issue #144, T44; W-72/K1, K2, K4). LogisticsPickingQueue i Pulpit
// (LogisticsSummary) z prawdziwymi hookami src/hooks/useLogistics.ts na atrapie Supabase z tabelami w
// pamięci: zamówienie B2B in_route i zapotrzebowanie punktu na trasie kierowcy trafiają do „W trasie”,
// zamówienie po zamkniętej dostawie (dostarczone, nieudane) nie, a liczniki Pulpitu i hooki
// useAcceptedOrders/usePOSOrders zostają jak przed zmianą. Przejście od logowania: e2e/operacje/
// W-72-w-trasie.spec.ts (CI). Okno „Załaduj” zamówienia B2B z wyborem kierowcy (issue #222, T64; W-85/K1):
// bez kierowcy zatwierdzenie zablokowane, z kierowcą zaladuj_z_kierowca i karta w „W trasie”.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

type Wiersz = Record<string, unknown>;

const baza = vi.hoisted(() => ({
  tabele: {} as Record<string, Record<string, unknown>[]>,
  /** Statusy, o które pytają zapytania tabel zamówień: [tabela, kolumna, wartości]. */
  filtry: [] as [string, string, unknown][],
  /** Wywołania funkcji bazy (supabase.rpc). */
  rpc: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => {
  /** Zapytanie PostgREST na wierszach tabeli w pamięci: select, in, eq, is, gt, order, limit, maybeSingle. */
  function zapytanie(tabela: string) {
    let wiersze = [...(baza.tabele[tabela] ?? [])];
    const z = {
      select: () => z,
      in: (kolumna: string, wartosci: unknown[]) => {
        baza.filtry.push([tabela, kolumna, wartosci]);
        wiersze = wiersze.filter((w) => wartosci.includes(w[kolumna]));
        return z;
      },
      eq: (kolumna: string, wartosc: unknown) => {
        baza.filtry.push([tabela, kolumna, wartosc]);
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
vi.mock("@/hooks/useDrivers", () => ({
  useDriversWithTrucks: () => ({
    data: [{ userId: "kierowca-1", name: "Kierowca Pierwszy", truckId: "auto-k1", truckName: "Auto 1" }],
    isLoading: false,
  }),
}));
// Lista wyboru kierowcy (Radix Select) jako natywny <select>: jsdom nie obsługuje wskaźnika Radix; wybór i
// zapis idą przez kod okna (wzór ZapotrzebowanieDoZaladunku.test.tsx).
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
vi.mock("@/components/logistics/AssignDriverModal", () => ({ AssignDriverModal: () => null }));
vi.mock("@/components/logistics/POSOrderResolver", () => ({ POSOrderResolver: () => null }));

import { LogisticsPickingQueue } from "./LogisticsPickingQueue";
import { LogisticsSummary } from "./LogisticsSummary";
import { useAcceptedOrders, usePOSOrders } from "@/hooks/useLogistics";

/** Zamówienie B2B z jedną pozycją. */
function zamowienieB2b(id: string, status: string, klient: string, numer: string): Wiersz[][] {
  return [
    [{ id, client_id: `klient-${id}`, delivery_date: "2026-12-10", status, notes: null, order_number: numer, archived_at: null }],
    [{ id: `poz-${id}`, order_id: id, flavor_id: "smak-1", quantity: 3, flavors: { name: "Śmietanka" } }],
    [{ user_id: `klient-${id}`, name: klient }],
  ];
}

/** Zlecenie i punkt trasy kierowcy dla zamówienia albo zapotrzebowania. */
function trasa(zamowienieId: string, kierowcaId: string, stanPunktu: string, utworzono = "2026-12-09T08:00:00Z"): Wiersz[][] {
  const zlecenie = `zl-${zamowienieId}-${stanPunktu}-${utworzono}`;
  return [
    [{ id: zlecenie, order_id: zamowienieId }],
    [{ id: `pkt-${zlecenie}`, transfer_order_id: zlecenie, driver_id: kierowcaId, status: stanPunktu, created_at: utworzono }],
  ];
}

function ustawBaze() {
  const b2b = [
    zamowienieB2b("b2b-nowe", "submitted", "Klient Nowy", "20261210_klient_nowy"),
    zamowienieB2b("b2b-przyjete", "accepted", "Klient Przyjęty", "20261210_klient_przyjety"),
    zamowienieB2b("b2b-spakowane", "ready_for_dispatch", "Klient Spakowany", "20261210_klient_spakowany"),
    zamowienieB2b("b2b-zaladowane", "in_route", "Klient Załadowany", "20261210_klient_zaladowany"),
    zamowienieB2b("b2b-trasa", "in_route", "Klient Na Trasie", "20261210_klient_na_trasie"),
    zamowienieB2b("b2b-nieudane", "in_route", "Klient Nieudana Dostawa", "20261210_klient_nieudana"),
    zamowienieB2b("b2b-dostarczone", "delivered", "Klient Dostarczony", "20261210_klient_dostarczony"),
  ];
  const trasy = [
    trasa("b2b-trasa", "kierowca-1", "pending"),
    trasa("b2b-nieudane", "kierowca-1", "failed"),
    trasa("b2b-dostarczone", "kierowca-1", "delivered"),
    trasa("pos-trasa", "kierowca-2", "failed", "2026-12-08T08:00:00Z"),
    trasa("pos-trasa", "kierowca-2", "pending", "2026-12-09T09:00:00Z"),
  ];
  baza.tabele = {
    b2b_orders: b2b.flatMap(([z]) => z),
    b2b_order_items: b2b.flatMap(([, p]) => p),
    profiles: [
      ...b2b.flatMap(([, , k]) => k),
      { user_id: "kierowca-1", name: "Kierowca Pierwszy" },
      { user_id: "kierowca-2", name: "Kierowca Drugi" },
    ],
    pos_requests: [
      { id: "pos-nowe", location_id: "punkt-1", created_by: "u", created_at: "2026-12-09T07:00:00Z", status: "submitted", notes: null, archived_at: null },
      { id: "pos-trasa", location_id: "punkt-2", created_by: "u", created_at: "2026-12-09T07:00:00Z", status: "in_route", notes: null, archived_at: null },
    ],
    pos_request_shortage_items: [
      { id: "brak-1", request_id: "pos-nowe", shortage_type: "classic", reference_key: "cream", quantity: 2 },
      { id: "brak-2", request_id: "pos-trasa", shortage_type: "classic", reference_key: "chocolate", quantity: 4 },
      { id: "brak-3", request_id: "pos-trasa", shortage_type: "category", reference_key: "Owocowe", quantity: 1 },
    ],
    pos_locations: [
      { id: "punkt-1", name: "Punkt Nowy", address: "ul. Testowa 1", type: "pos" },
      { id: "punkt-2", name: "Punkt Na Trasie", address: "ul. Testowa 2", type: "pos" },
    ],
    transfer_orders: trasy.flatMap(([z]) => z),
    delivery_points: trasy.flatMap(([, p]) => p),
    current_stock: [],
  };
  baza.filtry = [];
  baza.rpc.mockReset();
  baza.rpc.mockResolvedValue({ data: null, error: null });
}

function owijka({ children }: { children: ReactNode }) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={klient}>{children}</QueryClientProvider>;
}

async function kolumnaWTrasie(): Promise<HTMLElement> {
  render(<LogisticsPickingQueue />, { wrapper: owijka });
  const kolumna = await screen.findByRole("region", { name: "W trasie" });
  await waitFor(() => expect(within(kolumna).queryByText("Brak zamówień")).toBeNull());
  return kolumna;
}

/** Kafelek zamówienia: najbliższy przodek tekstu z obramowaniem (jak `karta` w e2e). */
function kafelek(kolumna: HTMLElement, tekst: string): HTMLElement {
  const kafel = within(kolumna).getByText(tekst, { exact: true }).closest(".border-2");
  expect(kafel).not.toBeNull();
  return kafel as HTMLElement;
}

beforeEach(ustawBaze);

describe("W-72: kolumna „W trasie” w Kompletacji", () => {
  test("W-72/K1: zamówienie B2B załadowane (in_route) bez trasy jest w „W trasie” z numerem, bez przycisków", async () => {
    const kolumna = await kolumnaWTrasie();

    const kafel = kafelek(kolumna, "Klient Załadowany");
    expect(within(kafel).getByText("20261210_klient_zaladowany", { exact: true })).toBeInTheDocument();
    expect(within(kafel).getByText("Pozycje: 1")).toBeInTheDocument();
    expect(within(kafel).queryAllByRole("button")).toHaveLength(0);
  });

  test("W-72/K1: zamówienie B2B in_route z punktem trasy w drodze ma na kafelku kierowcę", async () => {
    const kolumna = await kolumnaWTrasie();

    const kafel = kafelek(kolumna, "Klient Na Trasie");
    expect(within(kafel).getByText("Kierowca: Kierowca Pierwszy")).toBeInTheDocument();
  });

  test("W-72/K2: zapotrzebowanie punktu na trasie kierowcy jest w „W trasie” z nazwą punktu, kierowcą i liczbą pozycji", async () => {
    const kolumna = await kolumnaWTrasie();

    const kafel = kafelek(kolumna, "Punkt Na Trasie");
    expect(within(kafel).getByText("Kierowca: Kierowca Drugi")).toBeInTheDocument();
    expect(within(kafel).getByText("Pozycje: 2")).toBeInTheDocument();
    expect(within(kafel).queryAllByRole("button")).toHaveLength(0);
  });

  test("W-72 Z1: zamówienie po zamkniętej dostawie (nieudanej albo dostarczone) nie jest w „W trasie”; licznik kolumny 3", async () => {
    const kolumna = await kolumnaWTrasie();

    expect(within(kolumna).queryByText("Klient Nieudana Dostawa", { exact: true })).toBeNull();
    expect(within(kolumna).queryByText("Klient Dostarczony", { exact: true })).toBeNull();
    await waitFor(() => expect(within(kolumna).getByTestId("liczba-kolumny").textContent).toBe("3"));
  });

  test("trzy pierwsze kolumny pokazują zamówienia jak dotąd", async () => {
    render(<LogisticsPickingQueue />, { wrapper: owijka });

    const doPrzyjecia = await screen.findByRole("region", { name: "Do przyjęcia" });
    expect(within(doPrzyjecia).getByText("Klient Nowy")).toBeInTheDocument();
    expect(within(doPrzyjecia).getByText("Punkt Nowy")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Do spakowania" })).getByText("Klient Przyjęty")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Do załadunku" })).getByText("Klient Spakowany")).toBeInTheDocument();
  });
});

/** Stan mroźni pod zamówienia B2B (sprawdzenie dostępności przed oknem „Załaduj”). */
function mrozniaZeSmietanka() {
  baza.tabele.current_stock = [
    { batch_id: "partia-1", flavor_id: "smak-1", flavor_name: "Śmietanka", current_qty: 10, batch_type: "full", batch_status: "active", location_id: "4e26573c-b007-4136-aea4-c2ba110dcda2" },
  ];
}

/** zaladuj_z_kierowca jak w bazie (ADR-039 pkt 2): zlecenie, przystanek pending z kierowcą, zamówienie in_route. */
function zaladunekJakWBazie(nazwa: string, argumenty: { _typ?: string; _id?: string; _driver_id?: string }) {
  if (nazwa === "zaladuj_z_kierowca") {
    for (const z of baza.tabele.b2b_orders) if (z.id === argumenty._id) z.status = "in_route";
    const zlecenie = `zl-${argumenty._id}`;
    baza.tabele.transfer_orders.push({ id: zlecenie, order_id: argumenty._id });
    baza.tabele.delivery_points.push({
      id: `pkt-${zlecenie}`,
      transfer_order_id: zlecenie,
      driver_id: argumenty._driver_id,
      status: "pending",
      created_at: "2026-12-18T10:00:00Z",
    });
  }
  return Promise.resolve({ data: null, error: null });
}

async function oknoZaladunku(kolumna: string, klient: string, przycisk: string): Promise<HTMLElement> {
  render(<LogisticsPickingQueue />, { wrapper: owijka });
  const region = await screen.findByRole("region", { name: kolumna });
  await within(region).findByText(klient, { exact: true });
  fireEvent.click(within(kafelek(region, klient)).getByRole("button", { name: przycisk }));
  return screen.findByRole("dialog", { name: "Załaduj na auto" });
}

describe("W-85/K1: „Załaduj” zamówienia B2B z wyborem kierowcy", () => {
  beforeEach(mrozniaZeSmietanka);

  test("bez wyboru kierowcy zatwierdzenie jest zablokowane z „Wybierz kierowcę.”; baza nie jest wołana", async () => {
    const okno = await oknoZaladunku("Do załadunku", "Klient Spakowany", "Załaduj na auto");
    expect(within(okno).getByText("Śmietanka")).toBeInTheDocument();
    expect(within(okno).getByText("3 szt.")).toBeInTheDocument();

    fireEvent.click(within(okno).getByRole("button", { name: "Załaduj" }));

    expect(await within(okno).findByRole("alert")).toHaveTextContent("Wybierz kierowcę.");
    expect(baza.rpc).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Załaduj na auto" })).toBeInTheDocument();
  });

  test("po wyborze kierowcy „Załaduj” woła zaladuj_z_kierowca, a karta przechodzi do „W trasie” z kierowcą", async () => {
    baza.rpc.mockImplementation(zaladunekJakWBazie);
    const okno = await oknoZaladunku("Do załadunku", "Klient Spakowany", "Załaduj na auto");

    fireEvent.click(within(okno).getByRole("button", { name: "Załaduj" }));
    await within(okno).findByText("Wybierz kierowcę.");
    fireEvent.change(within(okno).getByRole("combobox", { name: "Kierowca" }), { target: { value: "kierowca-1" } });
    expect(within(okno).queryByText("Wybierz kierowcę.")).toBeNull();
    fireEvent.click(within(okno).getByRole("button", { name: "Załaduj" }));

    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Załaduj na auto" })).toBeNull());
    expect(baza.rpc).toHaveBeenCalledTimes(1);
    expect(baza.rpc).toHaveBeenCalledWith("zaladuj_z_kierowca", { _typ: "b2b", _id: "b2b-spakowane", _driver_id: "kierowca-1" });
    const wTrasie = screen.getByRole("region", { name: "W trasie" });
    const kafel = await waitFor(() => kafelek(wTrasie, "Klient Spakowany"));
    expect(within(kafel).getByText("Kierowca: Kierowca Pierwszy")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Do załadunku" })).queryByText("Klient Spakowany")).toBeNull();
  });

  test("„Załaduj” z „Do spakowania” otwiera to samo okno; stare funkcje załadunku nie są wołane", async () => {
    baza.rpc.mockImplementation(zaladunekJakWBazie);
    const okno = await oknoZaladunku("Do spakowania", "Klient Przyjęty", "Załaduj");

    fireEvent.change(within(okno).getByRole("combobox", { name: "Kierowca" }), { target: { value: "kierowca-1" } });
    fireEvent.click(within(okno).getByRole("button", { name: "Załaduj" }));

    await waitFor(() => expect(baza.rpc).toHaveBeenCalledWith("zaladuj_z_kierowca", { _typ: "b2b", _id: "b2b-przyjete", _driver_id: "kierowca-1" }));
    const nazwy = baza.rpc.mock.calls.map(([nazwa]) => nazwa);
    expect(nazwy).not.toContain("zaladuj_zamowienie_b2b");
    expect(nazwy).not.toContain("przypisz_trase");
    expect(nazwy).not.toContain("safe_dispatch_move");
  });

  test("błąd bazy zostaje w oknie, okno otwarte, zamówienie w „Do załadunku”", async () => {
    baza.rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "Kierowca nie ma przypisanego auta." } });
    const okno = await oknoZaladunku("Do załadunku", "Klient Spakowany", "Załaduj na auto");

    fireEvent.change(within(okno).getByRole("combobox", { name: "Kierowca" }), { target: { value: "kierowca-1" } });
    fireEvent.click(within(okno).getByRole("button", { name: "Załaduj" }));

    expect(await within(okno).findByRole("alert")).toHaveTextContent("Nie udało się załadować: Kierowca nie ma przypisanego auta.");
    expect(within(okno).getByRole("button", { name: "Załaduj" })).toBeEnabled();
    expect(within(screen.getByRole("region", { name: "Do załadunku", hidden: true })).getByText("Klient Spakowany", { exact: true })).toBeInTheDocument();
  });
});

describe("W-72/K4: liczniki Pulpitu bez zmian", () => {
  test("Pulpit: „Zamówienia B2B” liczy tylko złożone, przyjęte i spakowane (3), bez zamówień w trasie", async () => {
    render(<LogisticsSummary onNavigate={() => {}} />, { wrapper: owijka });

    const etykieta = screen.getByText("Zamówienia B2B");
    const kafel = etykieta.parentElement as HTMLElement;
    await waitFor(() => expect(within(kafel).getByText("3")).toBeInTheDocument());
  });

  test("useAcceptedOrders i usePOSOrders zwracają te same zamówienia co przed zmianą (bez in_route)", async () => {
    const b2b = renderHook(() => useAcceptedOrders(), { wrapper: owijka });
    const pos = renderHook(() => usePOSOrders(), { wrapper: owijka });

    await waitFor(() => expect(b2b.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(pos.result.current.isSuccess).toBe(true));
    expect(b2b.result.current.data?.map((o) => o.id)).toEqual(["b2b-nowe", "b2b-przyjete", "b2b-spakowane"]);
    expect(pos.result.current.data?.map((o) => o.id)).toEqual(["pos-nowe"]);
    expect(baza.filtry).toContainEqual(["b2b_orders", "status", ["submitted", "accepted", "ready_for_dispatch"]]);
    expect(baza.filtry).toContainEqual(["pos_requests", "status", ["submitted", "accepted"]]);
  });
});
