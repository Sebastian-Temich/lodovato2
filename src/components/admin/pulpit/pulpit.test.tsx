// Pulpit Administratora v2 (issue #122, T33): lista „Wymaga uwagi” (W-63/K2, K3), pasek etapów B2B
// zgodny z listą Zamówień B2B (W-63/K5), nagłówek z liczbą spraw. Dane przez atrapy hooków, które
// pulpit już ma (useAdminKPIs, useAdminAlerts, useAdminB2BOrders); pełne przejście od logowania:
// e2e/admin/F-02-pulpit.spec.ts i e2e/admin/W-63-panel-v2.spec.ts (CI).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { AdminB2BOrder } from "@/hooks/useAdminB2BOrders";
import type { Alert, B2BOrderStatus } from "@/types/admin";

const stan = vi.hoisted(() => ({
  kpis: undefined as Record<string, number> | undefined,
  kpiLadowanie: false,
  kpiBlad: false,
  alerty: [] as Alert[],
  alertyLadowanie: false,
  alertyBlad: false,
  zamowienia: [] as AdminB2BOrder[],
  mutate: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/hooks/useAdmin", () => ({
  useAdminKPIs: () => ({ data: stan.kpis, isLoading: stan.kpiLadowanie, isError: stan.kpiBlad }),
  useAdminAlerts: () => ({ data: stan.alerty, isLoading: stan.alertyLadowanie, isError: stan.alertyBlad }),
  useResolveAlert: () => ({ mutate: stan.mutate, isPending: false }),
}));
vi.mock("@/hooks/useAdminB2BOrders", () => ({
  useAdminB2BOrders: () => ({ data: stan.zamowienia, isLoading: false, isError: false }),
  useUpdateB2BOrderStatus: () => ({ mutate: vi.fn() }),
  useUpdateB2BOrderItems: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock("@/hooks/useArchive", () => ({
  useArchiveRecord: () => ({ mutate: vi.fn(), isPending: false }),
  useUnarchiveRecord: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock("@/hooks/use-toast", () => ({ toast: stan.toast, useToast: () => ({ toast: stan.toast }) }));

import { PulpitAdmina } from "./PulpitAdmina";
import { AdminB2BOrders } from "@/components/admin/AdminB2BOrders";
import { odmiana, opisSpraw, policzEtapyB2B, sprawyDoDecyzji } from "./sprawy";
import { widokiPanelu } from "@/lib/widoki";

const WSZYSTKIE_WIDOKI = widokiPanelu("admin").map((w) => w.klucz);
const TERAZ = new Date(2026, 11, 9, 10, 0);

const KPI_ZERO = {
  totalStock: 0,
  warehouseValue: 0,
  alertsCount: 0,
  freezerFull: 0,
  freezerLeftover: 0,
  b2bSubmitted: 0,
  b2bAccepted: 0,
  b2bInRoute: 0,
  posActive: 0,
  deliveriesInRoute: 0,
  dryShortages: 0,
};

function alert(id: string, message: string, type: Alert["type"] = "warning"): Alert {
  return { id, type, message, location: "Punkt Testowy", timestamp: new Date(2026, 11, 9, 8, 30) };
}

function zamowienie(id: string, status: B2BOrderStatus): AdminB2BOrder {
  return {
    id,
    order_number: `B2B-2026-${id}`,
    clientId: "k",
    clientName: `Klient ${id}`,
    clientEmail: "klient@example.com",
    deliveryDate: null,
    status,
    notes: null,
    createdAt: "2026-12-09T08:00:00Z",
    archivedAt: null,
    archiveReason: null,
    items: [],
  };
}

function renderujPulpit(onPrzejdz = vi.fn(), dostepne: readonly string[] = WSZYSTKIE_WIDOKI) {
  render(<PulpitAdmina dostepneWidoki={dostepne} onPrzejdz={onPrzejdz} teraz={TERAZ} />);
  return onPrzejdz;
}

function kartaUwagi(): HTMLElement {
  return document.querySelector('[data-karta="Wymaga uwagi"]') as HTMLElement;
}

beforeEach(() => {
  stan.kpis = { ...KPI_ZERO };
  stan.kpiLadowanie = false;
  stan.kpiBlad = false;
  stan.alerty = [];
  stan.alertyLadowanie = false;
  stan.alertyBlad = false;
  stan.zamowienia = [];
  stan.mutate.mockReset();
  stan.toast.mockReset();
});

describe("Wymaga uwagi (W-63/K2, K3)", () => {
  test("W-63/K3: brak spraw → „Wszystko zrobione. Nic nie czeka.” i nagłówek „brak spraw do decyzji”", () => {
    renderujPulpit();

    expect(within(kartaUwagi()).getByText("Wszystko zrobione. Nic nie czeka.")).toBeInTheDocument();
    expect(within(kartaUwagi()).queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.getByRole("heading", { level: 1, name: "Pulpit" })).toBeInTheDocument();
    expect(screen.getByText("środa, 9 grudnia · brak spraw do decyzji")).toBeInTheDocument();
  });

  test("W-63/K2: 2 zamówienia B2B złożone i 1 alert → pozycja zamówień z „Przejrzyj” do Zamówień B2B i pozycja alertu", () => {
    // W-75 B11: liczba złożonych z listy Zamówień B2B („Aktywne”), nie z useAdminKPIs.
    stan.kpis = { ...KPI_ZERO, alertsCount: 1 };
    stan.zamowienia = [zamowienie("1", "submitted"), zamowienie("2", "submitted")];
    stan.alerty = [alert("a1", "Niski stan: Pistacja")];
    const onPrzejdz = renderujPulpit();

    const pozycje = within(kartaUwagi()).getAllByRole("listitem");
    expect(pozycje.map((p) => p.getAttribute("data-sprawa"))).toEqual(["zamowienia_b2b", "alert"]);
    expect(pozycje[0]).toHaveTextContent("2 zamówienia B2B czekają na akceptację");
    expect(pozycje[1]).toHaveTextContent("Niski stan: Pistacja");
    expect(pozycje[1]).toHaveTextContent("Ostrzeżenie");
    expect(within(kartaUwagi()).getByLabelText("Liczba spraw: 2")).toHaveTextContent("2");
    expect(screen.getByText("środa, 9 grudnia · 2 sprawy wymagają decyzji")).toBeInTheDocument();

    fireEvent.click(within(pozycje[0]).getByRole("button", { name: /^Przejrzyj/ }));
    expect(onPrzejdz).toHaveBeenCalledWith("admin.zamowienia_b2b");
    // Pozycja alertu nie ma przejścia, tylko odrzucenie.
    expect(within(pozycje[1]).queryByRole("button", { name: /^Przejrzyj/ })).toBeNull();
  });

  test("W-63/K2: ptaszek przy alercie odrzuca go jak dziś (useResolveAlert) i daje „Alert usunięty”", () => {
    stan.alerty = [alert("a1", "Częściowa dostawa", "info")];
    stan.mutate.mockImplementation((_id: string, opcje: { onSuccess: () => void }) => opcje.onSuccess());
    renderujPulpit();

    fireEvent.click(within(kartaUwagi()).getByRole("button", { name: "Oznacz jako załatwione" }));
    expect(stan.mutate).toHaveBeenCalledWith("a1", expect.anything());
    expect(stan.toast).toHaveBeenCalledWith({ title: "Alert usunięty" });
  });

  test("aktywne zamówienia POS prowadzą do Zamówień POS; widok niedostępny dla roli nie ma pozycji", () => {
    stan.kpis = { ...KPI_ZERO, posActive: 1 };
    stan.zamowienia = ["1", "2", "3", "4", "5"].map((id) => zamowienie(id, "submitted"));
    const onPrzejdz = renderujPulpit(vi.fn(), WSZYSTKIE_WIDOKI.filter((k) => k !== "admin.zamowienia_b2b"));

    const pozycje = within(kartaUwagi()).getAllByRole("listitem");
    expect(pozycje.map((p) => p.getAttribute("data-sprawa"))).toEqual(["zamowienia_pos"]);
    expect(pozycje[0]).toHaveTextContent("1 aktywne zamówienie POS");
    fireEvent.click(within(pozycje[0]).getByRole("button", { name: /^Przejrzyj/ }));
    expect(onPrzejdz).toHaveBeenCalledWith("admin.zamowienia_pos");
  });

  test("ładowanie: szkielety kart; błąd alertów: „Nie udało się wczytać danych.” tylko w tej karcie", () => {
    stan.alertyLadowanie = true;
    const { unmount } = render(<PulpitAdmina dostepneWidoki={WSZYSTKIE_WIDOKI} onPrzejdz={vi.fn()} teraz={TERAZ} />);
    expect(screen.getByTestId("szkielet-wymaga-uwagi")).toBeInTheDocument();
    unmount();

    stan.alertyLadowanie = false;
    stan.alertyBlad = true;
    renderujPulpit();
    expect(within(kartaUwagi()).getByText("Nie udało się wczytać danych.")).toBeInTheDocument();
    expect(document.querySelector('[data-karta="Mroźnia"]')).not.toBeNull();
  });
});

describe("Pasek etapów B2B (W-63/K5)", () => {
  test("W-63/K5: zamówienia w czterech statusach → liczby paska równe liczbom statusów na liście Zamówień B2B", () => {
    stan.zamowienia = [
      zamowienie("1", "submitted"),
      zamowienie("2", "submitted"),
      zamowienie("3", "submitted"),
      zamowienie("4", "accepted"),
      zamowienie("5", "accepted"),
      zamowienie("6", "ready_for_dispatch"),
      zamowienie("7", "in_route"),
      zamowienie("8", "in_route"),
      zamowienie("9", "in_route"),
      zamowienie("10", "in_route"),
    ];
    render(
      <>
        <PulpitAdmina dostepneWidoki={WSZYSTKIE_WIDOKI} onPrzejdz={vi.fn()} teraz={TERAZ} />
        <AdminB2BOrders />
      </>,
    );

    const lista = screen.getByRole("table");
    const wiersze = within(lista).getAllByRole("row").slice(1);
    expect(wiersze).toHaveLength(10);

    const oczekiwane: [string, string, number][] = [
      ["submitted", "Złożone", 3],
      ["accepted", "Przyjęte do realizacji", 2],
      ["ready_for_dispatch", "Spakowane", 1],
      ["in_route", "W dostawie", 4],
    ];
    for (const [status, etykieta, liczba] of oczekiwane) {
      const naLiscie = wiersze.filter((w) => within(w).queryByText(etykieta, { exact: true })).length;
      const etap = document.querySelector(`[data-etap="${status}"]`) as HTMLElement;
      expect(etap, status).toHaveAccessibleName(`${etykieta}: ${liczba}`);
      expect(etap.querySelector("[data-etap-liczba]")?.textContent).toBe(String(naLiscie));
      expect(naLiscie).toBe(liczba);
    }
  });

  test("kliknięcie etapu otwiera Zamówienia B2B", () => {
    stan.zamowienia = [zamowienie("1", "accepted")];
    const onPrzejdz = renderujPulpit();
    fireEvent.click(document.querySelector('[data-etap="accepted"]') as HTMLElement);
    expect(onPrzejdz).toHaveBeenCalledWith("admin.zamowienia_b2b");
  });
});

describe("Kafle KPI pulpitu (W-63 Z4)", () => {
  test("te same wartości co dziś w kartach Mroźnia, Zamówienia i alerty, Sieć POS; kafel otwiera widok", () => {
    stan.kpis = { ...KPI_ZERO, freezerFull: 12, dryShortages: 2, warehouseValue: 1500 };
    stan.zamowienia = ["1", "2", "3"].map((id) => zamowienie(id, "submitted"));
    const onPrzejdz = renderujPulpit();

    const wartosc = (etykieta: string) =>
      document.querySelector(`[data-kpi="${etykieta}"] [data-kpi-wartosc]`) as HTMLElement;
    expect(wartosc("Mroźnia PEŁNE")).toHaveTextContent("12 szt");
    expect(wartosc("B2B Złożone")).toHaveTextContent("3");
    expect(wartosc("B2B Złożone").className).toMatch(/text-status-amber-700/);
    expect(wartosc("Wartość Magazynu").textContent).toMatch(/^1\s?500 PLN$/);
    expect(document.querySelector('[data-kpi="Alerty"]')).toHaveTextContent("Brak aktywnych alertów");

    fireEvent.click(document.querySelector('[data-kpi="Braki Suche"]') as HTMLElement);
    expect(onPrzejdz).toHaveBeenCalledWith("admin.magazyn_suchy");
    fireEvent.click(screen.getByRole("button", { name: "Szczegóły: Mroźnia" }));
    expect(onPrzejdz).toHaveBeenCalledWith("admin.mroznia");
  });
});

describe("sprawy.ts", () => {
  test.each([
    [1, "sprawa"],
    [2, "sprawy"],
    [4, "sprawy"],
    [5, "spraw"],
    [12, "spraw"],
    [14, "spraw"],
    [22, "sprawy"],
    [25, "spraw"],
  ])("odmiana(%i) → %s", (n, slowo) => {
    expect(odmiana(n, ["sprawa", "sprawy", "spraw"])).toBe(slowo);
  });

  test("opisSpraw: 0, 1, 3, 5", () => {
    expect(opisSpraw(0)).toBe("brak spraw do decyzji");
    expect(opisSpraw(1)).toBe("1 sprawa wymaga decyzji");
    expect(opisSpraw(3)).toBe("3 sprawy wymagają decyzji");
    expect(opisSpraw(5)).toBe("5 spraw wymaga decyzji");
  });

  test("policzEtapyB2B pomija statusy spoza czterech etapów", () => {
    const etapy = policzEtapyB2B([{ status: "delivered" }, { status: "submitted" }, { status: "cancelled" }]);
    expect(etapy.map((e) => [e.status, e.liczba])).toEqual([
      ["submitted", 1],
      ["accepted", 0],
      ["ready_for_dispatch", 0],
      ["in_route", 0],
    ]);
  });

  test("sprawyDoDecyzji: bez zamówień i alertów pusta lista", () => {
    expect(sprawyDoDecyzji({ b2bZlozone: 0, posAktywne: 0, alerty: [] })).toEqual([]);
  });
});
