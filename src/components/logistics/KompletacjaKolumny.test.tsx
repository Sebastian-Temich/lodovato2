// Kompletacja w kolumnach statusów (issue #123, T37; W-65/K2). LogisticsPickingQueue z atrapami
// dzisiejszych hooków danych (useLogistics, useRipeningFlavors): zamówienia w czterech statusach trafiają
// do kolumny swojego statusu, kafelek ma numer zamówienia (numerZamowienia, W-61) i nazwę klienta, a
// komponent nie wysyła własnych zapytań do bazy. Przejście od logowania: e2e/operacje/F-16 (CI).
import { describe, expect, test, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { AcceptedOrder } from "@/hooks/useLogistics";

const dane = vi.hoisted(() => ({
  b2b: [] as AcceptedOrder[],
  pos: [] as AcceptedOrder[],
  from: vi.fn(),
  mutacja: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock("@/hooks/useLogistics", () => ({
  useAcceptedOrders: () => ({ data: dane.b2b, isLoading: false }),
  usePOSOrders: () => ({ data: dane.pos, isLoading: false }),
  // Kolumna „W trasie” z osobnego zapytania (W-72, issue #144): pusta, zamówienia in_route z dane.b2b.
  useZamowieniaWTrasie: () => ({ data: [], isLoading: false }),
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
    const kolumny = screen.getAllByRole("region").map((r) => within(r).getByRole("heading", { level: 2 }).textContent);
    expect(kolumny).toEqual(oczekiwane.map(([k]) => k));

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
