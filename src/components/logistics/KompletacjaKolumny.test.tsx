// Kompletacja w kolumnach statusów (issue #123, T37; W-65/K2). LogisticsPickingQueue z atrapami
// dzisiejszych hooków danych (useLogistics, useRipeningFlavors): zamówienia w czterech statusach trafiają
// do kolumny swojego statusu, kafelek ma numer zamówienia (numerZamowienia, W-61) i nazwę klienta, a
// komponent nie wysyła własnych zapytań do bazy. Przejście od logowania: e2e/operacje/F-16 (CI).
import { describe, expect, test, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { AcceptedOrder, ZamowienieDostarczone } from "@/hooks/useLogistics";

const dane = vi.hoisted(() => ({
  b2b: [] as AcceptedOrder[],
  pos: [] as AcceptedOrder[],
  dostarczone: [] as ZamowienieDostarczone[],
  from: vi.fn(),
  mutacja: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock("@/hooks/useLogistics", async (oryginal) => ({
  // Czyste funkcje modułu (dniOd) bez zmian; atrapy tylko hooków danych.
  ...(await oryginal<typeof import("@/hooks/useLogistics")>()),
  useAcceptedOrders: () => ({ data: dane.b2b, isLoading: false }),
  usePOSOrders: () => ({ data: dane.pos, isLoading: false }),
  // Kolumna „W trasie” z osobnego zapytania (W-72, issue #144): pusta, zamówienia in_route z dane.b2b.
  useZamowieniaWTrasie: () => ({ data: [], isLoading: false }),
  // Kolumna „Dostarczone” z osobnego zapytania (W-87, issue #224).
  useZamowieniaDostarczone: () => ({ data: dane.dostarczone, isLoading: false }),
  // Zapotrzebowania skompletowane na auto (Ł3, issue #171): puste, testy tego pliku ich nie dotyczą.
  useZapotrzebowaniaDoZaladunku: () => ({ data: [], isLoading: false }),
  // Miejsca odbiorców do „Pokaż na mapie” (W-80/K6, issue #192): brak, testy tego pliku ich nie dotyczą.
  useMiejscaOdbiorcow: () => ({ data: undefined }),
  useLogisticsTruckId: () => ({ data: "auto-1" }),
  useFreezerStockByBatch: () => ({ data: [] }),
  useUpdateOrderStatus: dane.mutacja,
  useDispatchToVehicle: dane.mutacja,
  useAssignToDriver: dane.mutacja,
}));
vi.mock("@/hooks/useRipeningFlavors", () => ({ useRipeningFlavors: () => ({ data: {} }) }));
vi.mock("@/hooks/usePOSSummary", () => ({ usePOSLocationSummary: () => ({ data: undefined }) }));
// #221 (W-88/K4): kafelek czyta nazwy produktów suchych; tu bez QueryClient, więc atrapa hooka.
vi.mock("@/hooks/useDryStorage", () => ({ useDryProducts: () => ({ data: [] }) }));
vi.mock("@/components/pos/POSContainersSummary", () => ({ POSContainersSummary: () => null }));
vi.mock("@/components/logistics/AssignDriverModal", () => ({ AssignDriverModal: () => null }));
vi.mock("@/components/logistics/POSOrderResolver", () => ({ POSOrderResolver: () => null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    // Identyfikator logistyka potrzebny dopiero w przypisaniu kierowcy (atrapa okna); bez odpowiedzi.
    auth: { getUser: () => new Promise(() => {}) },
    from: dane.from,
  },
}));

import { LogisticsPickingQueue } from "./LogisticsPickingQueue";

function zamowienie(
  id: string,
  status: string,
  klient: string,
  numer: string | null,
  zrodlo: "b2b" | "pos" = "b2b",
): AcceptedOrder {
  return {
    id,
    order_number: numer,
    client_id: `klient-${id}`,
    client_name: klient,
    delivery_date: "2026-12-10",
    status,
    notes: null,
    source: zrodlo,
    items: [{ id: `poz-${id}`, flavor_id: "smak-1", flavor_name: "Śmietanka", quantity: 2 }],
  };
}

/** Kafelek zamówienia: najbliższy przodek nazwy klienta z obramowaniem (jak `karta` w e2e). */
function kafelek(kolumna: HTMLElement, klient: string): HTMLElement {
  const nazwa = within(kolumna).getByText(klient, { exact: true });
  const kafel = nazwa.closest(".border-2");
  expect(kafel).not.toBeNull();
  return kafel as HTMLElement;
}

describe("W-65/K2: kompletacja w kolumnach statusów", () => {
  test("zamówienia w czterech statusach są w kolumnie swojego statusu, kafelek ma numer i nazwę klienta", () => {
    dane.b2b = [
      zamowienie("aaaa-0001", "submitted", "Lodziarnia Testowa", "20261210_lodziarnia_testowa"),
      zamowienie("aaaa-0002", "accepted", "Kawiarnia Testowa", "20261210_kawiarnia_testowa"),
      zamowienie("aaaa-0003", "ready_for_dispatch", "Bistro Testowe", "20261210_bistro_testowe"),
      zamowienie("aaaa-0004", "in_route", "Hotel Testowy", "20261210_hotel_testowy"),
    ];
    dane.pos = [];

    render(<LogisticsPickingQueue />);

    const oczekiwane: [kolumna: string, klient: string, numer: string][] = [
      ["Do przyjęcia", "Lodziarnia Testowa", "20261210_lodziarnia_testowa"],
      ["Do spakowania", "Kawiarnia Testowa", "20261210_kawiarnia_testowa"],
      ["Do załadunku", "Bistro Testowe", "20261210_bistro_testowe"],
      ["W trasie", "Hotel Testowy", "20261210_hotel_testowy"],
    ];
    // #243 (W-90): kolumny są regionami w kontenerze „Tablica zamówień” (też region).
    const kolumny = within(screen.getByRole("region", { name: "Tablica zamówień" }))
      .getAllByRole("region")
      .map((r) => within(r).getByRole("heading", { level: 2 }).textContent);
    // W-87 (issue #224): piąta kolumna „Dostarczone” po „W trasie”.
    expect(kolumny).toEqual([...oczekiwane.map(([k]) => k), "Dostarczone"]);

    for (const [nazwaKolumny, klient, numer] of oczekiwane) {
      const kolumna = screen.getByRole("region", { name: nazwaKolumny });
      // Tylko swoje zamówienie w kolumnie.
      for (const [, inny] of oczekiwane.filter(([k]) => k !== nazwaKolumny)) {
        expect(within(kolumna).queryByText(inny, { exact: true })).toBeNull();
      }
      const kafel = kafelek(kolumna, klient);
      expect(within(kafel).getByText(numer, { exact: true })).toBeInTheDocument();
    }
  });

  test("liczba zamówień przy nagłówku kolumny, pusta kolumna ma napis „Brak zamówień”", () => {
    dane.b2b = [
      zamowienie("bbbb-0001", "submitted", "Klient Pierwszy", "20261210_klient_pierwszy"),
      zamowienie("bbbb-0002", "submitted", "Klient Drugi", "20261210_klient_drugi"),
    ];
    dane.pos = [zamowienie("pos-0003", "accepted", "Punkt Testowy", null, "pos")];

    render(<LogisticsPickingQueue />);

    const doPrzyjecia = screen.getByRole("region", { name: "Do przyjęcia" });
    expect(within(doPrzyjecia).getByTestId("liczba-kolumny").textContent).toBe("2");
    expect(within(screen.getByRole("region", { name: "Do spakowania" })).getByText("Punkt Testowy")).toBeInTheDocument();
    for (const pusta of ["Do załadunku", "W trasie"]) {
      const kolumna = screen.getByRole("region", { name: pusta });
      expect(within(kolumna).getByTestId("liczba-kolumny").textContent).toBe("0");
      expect(within(kolumna).getByText("Brak zamówień")).toBeInTheDocument();
    }
  });

  test("zamówienie B2B bez numeru (stara baza) ma na kafelku dzisiejszy skrót identyfikatora", () => {
    dane.b2b = [zamowienie("cccc-00ab", "accepted", "Klient Bez Numeru", null)];
    dane.pos = [];

    render(<LogisticsPickingQueue />);

    const kafel = kafelek(screen.getByRole("region", { name: "Do spakowania" }), "Klient Bez Numeru");
    expect(within(kafel).getByText("#00AB", { exact: true })).toBeInTheDocument();
  });

  test("kafelek zachowuje dzisiejsze przyciski kroków dla każdego statusu", () => {
    dane.b2b = [
      zamowienie("dddd-0001", "submitted", "Klient Złożone", "n1"),
      zamowienie("dddd-0002", "accepted", "Klient Przyjęte", "n2"),
      zamowienie("dddd-0003", "ready_for_dispatch", "Klient Spakowane", "n3"),
    ];
    dane.pos = [zamowienie("pos-0004", "accepted", "Punkt Przyjęte", null, "pos")];

    render(<LogisticsPickingQueue />);

    const przyciski = (klient: string) =>
      within(kafelek(document.body, klient))
        .queryAllByRole("button")
        .map((b) => b.textContent?.trim());
    expect(przyciski("Klient Złożone")).toEqual(["Przyjmij zamówienie"]);
    expect(przyciski("Klient Przyjęte")).toEqual(["Spakowane", "Załaduj"]);
    expect(przyciski("Klient Spakowane")).toEqual(["Załaduj na auto"]);
    expect(przyciski("Punkt Przyjęte")).toEqual(["Skompletuj"]);
  });

  test("dane wyłącznie z dzisiejszych hooków: komponent nie wysyła własnych zapytań do bazy", () => {
    dane.b2b = [zamowienie("eeee-0001", "submitted", "Klient Zapytania", "n1")];
    dane.pos = [];
    dane.from.mockClear();

    render(<LogisticsPickingQueue />);

    expect(screen.getByText("Klient Zapytania")).toBeInTheDocument();
    expect(dane.from).not.toHaveBeenCalled();
  });
});

/** Chwila sprzed `dni` pełnych dób i `godzin` godzin (ISO). */
function temu(dni: number, godzin = 0): string {
  return new Date(Date.now() - (dni * 24 + godzin) * 60 * 60 * 1000).toISOString();
}

/** „DD.MM GG:MM” w czasie polskim, liczone niezależnie od komponentu. */
function dataGodzina(iso: string): string {
  const czesci = new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const cz = (typ: string) => czesci.find((c) => c.type === typ)?.value;
  return `${cz("day")}.${cz("month")} ${cz("hour")}:${cz("minute")}`;
}

function dostarczone(id: string, odbiorca: string, potwierdzono: string, numer: string | null = null): ZamowienieDostarczone {
  return {
    id,
    zamowienieId: `zam-${id}`,
    order_number: numer,
    source: "b2b",
    odbiorca,
    potwierdzono,
    pozycje: [{ id: `poz-${id}`, flavor_name: "Pistacja", quantity: 4 }],
  };
}

describe("W-87: kolumna „Dostarczone”", () => {
  test("W-87/K1: dostawa potwierdzona 1 dzień temu jest w piątej kolumnie „Dostarczone” z „Potwierdzono DD.MM GG:MM”, odbiorcą i pozycjami", () => {
    const potwierdzono = temu(1);
    dane.b2b = [zamowienie("ffff-0001", "in_route", "Hotel W Trasie", "n1")];
    dane.pos = [];
    dane.dostarczone = [dostarczone("pkt-1", "Hurtownia Dostarczona", potwierdzono, "20261217_hurtownia")];

    render(<LogisticsPickingQueue />);

    const regiony = within(screen.getByRole("region", { name: "Tablica zamówień" })).getAllByRole("region");
    expect(regiony).toHaveLength(5);
    expect(within(regiony[4]).getByRole("heading", { level: 2 }).textContent).toBe("Dostarczone");
    const kolumna = screen.getByRole("region", { name: "Dostarczone" });
    expect(within(kolumna).getByTestId("liczba-kolumny").textContent).toBe("1");
    const kafel = kafelek(kolumna, "Hurtownia Dostarczona");
    expect(within(kafel).getByText(`Potwierdzono ${dataGodzina(potwierdzono)}`, { exact: true })).toBeInTheDocument();
    expect(within(kafel).getByText("20261217_hurtownia", { exact: true })).toBeInTheDocument();
    expect(within(kafel).getByText("Pistacja")).toBeInTheDocument();
    expect(within(kafel).getByText("4 szt.")).toBeInTheDocument();
    // W-87 R4: karta „Dostarczone” bez przycisków.
    expect(within(kafel).queryAllByRole("button")).toHaveLength(0);
    // Zamówienie w trasie zostaje w „W trasie”.
    expect(within(kolumna).queryByText("Hotel W Trasie")).toBeNull();
  });

  test("W-87 „Sukces”: karty od najnowszego potwierdzenia", () => {
    dane.b2b = [];
    dane.pos = [];
    dane.dostarczone = [
      dostarczone("pkt-stary", "Odbiorca Starszy", temu(3)),
      dostarczone("pkt-nowy", "Odbiorca Nowszy", temu(0, 2)),
    ];

    render(<LogisticsPickingQueue />);

    const kolumna = screen.getByRole("region", { name: "Dostarczone" });
    const nazwy = within(kolumna)
      .getAllByText(/^Odbiorca /)
      .map((e) => e.textContent);
    expect(nazwy).toEqual(["Odbiorca Nowszy", "Odbiorca Starszy"]);
  });

  test("W-87/K2: dostawa potwierdzona 8 dni temu nie ma karty; pusta kolumna ma „Brak dostarczonych z ostatnich 7 dni”", () => {
    dane.b2b = [];
    dane.pos = [];
    dane.dostarczone = [dostarczone("pkt-8-dni", "Odbiorca Sprzed Tygodnia", temu(8))];

    render(<LogisticsPickingQueue />);

    const kolumna = screen.getByRole("region", { name: "Dostarczone" });
    expect(within(kolumna).queryByText("Odbiorca Sprzed Tygodnia")).toBeNull();
    expect(within(kolumna).getByTestId("liczba-kolumny").textContent).toBe("0");
    expect(within(kolumna).getByText("Brak dostarczonych z ostatnich 7 dni")).toBeInTheDocument();
  });
});
