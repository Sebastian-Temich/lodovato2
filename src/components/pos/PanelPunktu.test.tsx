// Panel punktu sprzedaży w układzie dotykowym v2 (issue #121, T39; W-67/K1, K2, W-62/K4). Strona /pos
// (src/pages/POSDashboard.tsx) z atrapami hooków danych i widoków: pasek z rejestru widoków
// (useWidokiRoli('pos')), Start z zadaniami z danych już pobieranych, ?widok= i dzisiejsze komponenty.
// Pełne przejście od logowania przy 390×844 i 1024×768: e2e/pos-b2b/W-67-punkt-v2.spec.ts (CI).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

let dane: {
  lokalizacja: { id: string; name: string } | null;
  ladowanie: boolean;
  stan: { systemQuantity: number }[];
  dostawy: unknown[];
  braki: { shortages: unknown[]; inventoryDate: string | null };
};

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "punkt@example.com", name: "Kierownik Testowy", role: "pos_leader" },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/components/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock("@/hooks/usePOS", () => ({
  usePOSLocation: () => ({ data: dane.lokalizacja, isLoading: dane.ladowanie }),
  usePOSStock: () => ({ data: dane.stan, isLoading: false }),
}));
vi.mock("@/hooks/useIncomingDeliveries", () => ({ useIncomingDeliveries: () => ({ data: dane.dostawy }) }));
vi.mock("@/hooks/usePOSInventory", () => ({ useLatestShortages: () => ({ data: dane.braki }) }));
vi.mock("@/components/pos/POSContainersSummary", () => ({ POSContainersSummary: () => <p>atrapa: kuwety</p> }));
vi.mock("@/components/pos/POSStockView", () => ({
  POSStockView: ({ onBack }: { onBack: () => void }) => (
    <button type="button" onClick={onBack}>
      atrapa: POSStockView
    </button>
  ),
}));
vi.mock("@/components/pos/InventoryForm", () => ({ InventoryForm: () => <p>atrapa: InventoryForm</p> }));
vi.mock("@/components/pos/ShortageView", () => ({
  ShortageView: ({ onBack }: { onBack: () => void }) => (
    <button type="button" onClick={onBack}>
      atrapa: ShortageView
    </button>
  ),
}));
vi.mock("@/components/pos/IncomingDeliveries", () => ({ IncomingDeliveries: () => <p>atrapa: IncomingDeliveries</p> }));
vi.mock("@/components/pos/DryStorageForm", () => ({ DryStorageForm: () => <p>atrapa: DryStorageForm</p> }));
vi.mock("@/components/pos/POSHistoryView", () => ({ POSHistoryView: () => <p>atrapa: POSHistoryView</p> }));
vi.mock("@/components/instrukcja/WidokInstrukcji", () => ({ WidokInstrukcji: () => <p>atrapa: WidokInstrukcji</p> }));

import POSDashboard from "@/pages/POSDashboard";

function Adres() {
  const { search, pathname } = useLocation();
  return <output data-testid="adres">{pathname + search}</output>;
}

function renderuj(adres = "/pos") {
  return render(
    <MemoryRouter initialEntries={[adres]}>
      <POSDashboard />
      <Adres />
    </MemoryRouter>,
  );
}

function pasek() {
  return screen.getByRole("navigation", { name: "Nawigacja panelu" });
}

beforeEach(() => {
  dane = {
    lokalizacja: { id: "punkt-1", name: "Punkt Testowy" },
    ladowanie: false,
    stan: [{ systemQuantity: 1 }, { systemQuantity: 5 }],
    dostawy: [{ id: "d1" }],
    braki: { shortages: [{}, {}], inventoryDate: null },
  };
});

describe("W-67/K1, W-62/K4: panel punktu w układzie dotykowym", () => {
  // T74 (#255, decyzja właściciela 2026-12-21): wszystkie 8 pozycji w pasku, bez „Więcej” (było: 4 pozycje
  // i „Więcej” z Zgłoś brak, Magazyn suchy, Historia, Instrukcja i stopką „Wyloguj”). Wylogowanie zostaje
  // w nagłówku DashboardLayout (tu atrapa; test nagłówka: DashboardLayout.test.tsx).
  test("pasek z 8 pozycjami w kolejności z widoki.ts, bez „Więcej” i bez listy", () => {
    const { container } = renderuj();

    expect(container.querySelector('[data-uklad="dotykowy"]')).not.toBeNull();
    const przyciski = within(pasek()).getAllByRole("button");
    expect(przyciski).toHaveLength(8);
    expect([...pasek().querySelectorAll("[data-widok]")].map((el) => el.getAttribute("data-widok"))).toEqual([
      "pos.start",
      "pos.stan",
      "pos.inwentaryzacja",
      "pos.dostawy",
      "pos.braki",
      "pos.magazyn_suchy",
      "pos.historia",
      "pos.instrukcja",
    ]);
    expect(screen.queryByRole("button", { name: "Więcej" })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("„Historia” w pasku otwiera ?widok=historia jednym kliknięciem, bez listy", () => {
    renderuj();

    fireEvent.click(within(pasek()).getByRole("button", { name: "Historia" }));

    expect(screen.getByTestId("adres").textContent).toBe("/pos?widok=historia");
    expect(screen.getByText("atrapa: POSHistoryView")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("bez ?widok= Start z nazwą punktu (h1), zadaniami dnia i stanem kuwet", () => {
    renderuj();

    expect(screen.getByRole("heading", { level: 1, name: "Punkt Testowy" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Inwentaryzacja: Poranna — jeszcze nie zrobiona" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dostawy: 1 do potwierdzenia" })).toBeInTheDocument();
    // Niski stan: ta sama reguła co plakietka w nagłówku (ilość ≤ 2).
    expect(screen.getByRole("button", { name: "Braki: 1 smak z niskim stanem" })).toBeInTheDocument();
    expect(screen.getByText("1 niski stan")).toBeInTheDocument();
    expect(screen.getByText("Stan: 6 szt")).toBeInTheDocument();
    expect(screen.getByText("atrapa: kuwety")).toBeInTheDocument();
  });

  test("liczniki pozycji: Inwentaryzacja 1 (nierobiona), Dostawy 1, Zgłoś brak 2", () => {
    renderuj();

    expect(within(pasek()).getByRole("button", { name: "Inwentaryzacja, 1" })).toBeInTheDocument();
    expect(within(pasek()).getByRole("button", { name: "Dostawy, 1" })).toBeInTheDocument();
    expect(within(pasek()).getByRole("button", { name: "Zgłoś brak, 2" })).toBeInTheDocument();
  });

  test("dzisiejsza inwentaryzacja: bez licznika przy Inwentaryzacji", () => {
    dane.braki.inventoryDate = new Date().toISOString();
    renderuj();

    expect(within(pasek()).getByRole("button", { name: "Inwentaryzacja" })).toBeInTheDocument();
  });

  test.each([
    ["pos.stan", "stan", "atrapa: POSStockView"],
    ["pos.inwentaryzacja", "inwentaryzacja", "atrapa: InventoryForm"],
    ["pos.dostawy", "dostawy", "atrapa: IncomingDeliveries"],
    ["pos.braki", "braki", "atrapa: ShortageView"],
    ["pos.magazyn_suchy", "magazyn_suchy", "atrapa: DryStorageForm"],
    ["pos.historia", "historia", "atrapa: POSHistoryView"],
    ["pos.instrukcja", "instrukcja", "atrapa: WidokInstrukcji"],
  ])("pozycja %s ustawia ?widok=%s i pokazuje dzisiejszy komponent", (klucz, zakladka, komponent) => {
    renderuj();

    fireEvent.click(pasek().querySelector(`[data-widok="${klucz}"]`) as HTMLElement);

    expect(screen.getByTestId("adres").textContent).toBe(`/pos?widok=${zakladka}`);
    expect(screen.getByText(komponent)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Punkt Testowy" })).toBeInTheDocument();
  });

  // #179 pkt 5: zadanie „Braki” otwiera „Zgłoś brak” (było: „Stan”).
  test("zadanie „Braki” na Starcie otwiera widok „Zgłoś brak”, a powrót z widoku wraca na Start", () => {
    renderuj();

    fireEvent.click(screen.getByRole("button", { name: /^Braki:/ }));
    expect(screen.getByTestId("adres").textContent).toBe("/pos?widok=braki");
    fireEvent.click(screen.getByRole("button", { name: "atrapa: ShortageView" }));

    expect(screen.getByTestId("adres").textContent).toBe("/pos?widok=start");
    expect(screen.getByRole("button", { name: /^Inwentaryzacja:/ })).toBeInTheDocument();
  });

  test("punkt bez lokalizacji: komunikat bez nawigacji", () => {
    dane.lokalizacja = null;
    const { container } = renderuj();

    expect(screen.getByRole("heading", { name: "Brak przypisanej lokalizacji" })).toBeInTheDocument();
    expect(container.querySelector("[data-widok]")).toBeNull();
  });
});
