// Panel Magazynu w układzie biurowym v2 (issue #119, T36; W-64/K1, K3). Strona /warehouse
// (src/pages/WarehouseDashboard.tsx) z atrapami formularzy i listy: test sprawdza menu z rejestru
// widoków, widok startowy, ?widok= i to, że każda pozycja pokazuje dzisiejszy komponent.
// Pełne przejście od logowania: e2e/operacje/W-64-magazyn-v2.spec.ts (CI).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "magazyn@example.com", name: "Magazynier Testowy", role: "warehouse" },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/components/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock("@/components/warehouse/InventoryList", () => ({ InventoryList: () => <p>atrapa: InventoryList</p> }));
vi.mock("@/components/warehouse/TransferForm", () => ({ TransferForm: () => <p>atrapa: TransferForm</p> }));
vi.mock("@/components/warehouse/ReturnForm", () => ({ ReturnForm: () => <p>atrapa: ReturnForm</p> }));
vi.mock("@/components/warehouse/ReportLossForm", () => ({ ReportLossForm: () => <p>atrapa: ReportLossForm</p> }));
vi.mock("@/components/instrukcja/WidokInstrukcji", () => ({ WidokInstrukcji: () => <p>atrapa: WidokInstrukcji</p> }));

import WarehouseDashboard from "@/pages/WarehouseDashboard";

const oryginalneMatchMedia = window.matchMedia;

function Adres() {
  const { search } = useLocation();
  return <output data-testid="adres">{search}</output>;
}

function renderuj(adres = "/warehouse") {
  return render(
    <MemoryRouter initialEntries={[adres]}>
      <WarehouseDashboard />
      <Adres />
    </MemoryRouter>,
  );
}

describe("W-64/K1: panel Magazynu w układzie biurowym", () => {
  beforeEach(() => {
    // Szerokość biurka (od 1024 px): boczne menu.
    window.matchMedia = ((q: string) => ({
      matches: /min-width:\s*1024px/.test(q),
      media: q,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = oryginalneMatchMedia;
  });

  // T58 (#205, W-82, ADR-037 pkt 2): + grupa „Pomoc” z „Instrukcją” na końcu menu.
  test("strona w układzie biurowym z menu w grupach Mroźnia (Stan magazynu), Ruchy (Wydanie do POS, Zwroty, Straty) i Pomoc (Instrukcja)", () => {
    const { container } = renderuj();

    expect(container.querySelector('[data-uklad="biurowy"]')).not.toBeNull();
    const menu = screen.getByRole("navigation", { name: "Menu panelu" });
    const grupy = within(menu).getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(grupy).toEqual(["Mroźnia", "Ruchy", "Pomoc"]);
    const pozycje = [...menu.querySelectorAll("[data-widok]")].map((el) => [el.getAttribute("data-widok"), el.textContent]);
    expect(pozycje).toEqual([
      ["magazyn.stan", "Stan magazynu"],
      ["magazyn.wydanie", "Wydanie do POS"],
      ["magazyn.zwroty", "Zwroty"],
      ["magazyn.straty", "Straty"],
      ["magazyn.instrukcja", "Instrukcja"],
    ]);
  });

  test("W-82/K1: pozycja magazyn.instrukcja ustawia ?widok=instrukcja i pokazuje stronę instrukcji", () => {
    renderuj();

    fireEvent.click(document.querySelector('[data-widok="magazyn.instrukcja"]') as HTMLElement);

    expect(screen.getByTestId("adres").textContent).toBe("?widok=instrukcja");
    expect(screen.getByText("atrapa: WidokInstrukcji")).toBeInTheDocument();
  });

  test("bez ?widok= panel otwiera się na Stanie magazynu", () => {
    renderuj();

    expect(screen.getByRole("heading", { level: 1, name: "Stan magazynu" })).toBeInTheDocument();
    expect(screen.getByText("atrapa: InventoryList")).toBeInTheDocument();
  });

  test.each([
    ["magazyn.wydanie", "wydanie", "Wydanie do POS", "atrapa: TransferForm"],
    ["magazyn.zwroty", "zwroty", "Zwroty", "atrapa: ReturnForm"],
    ["magazyn.straty", "straty", "Straty", "atrapa: ReportLossForm"],
    ["magazyn.stan", "stan", "Stan magazynu", "atrapa: InventoryList"],
  ])("pozycja %s ustawia ?widok=%s i pokazuje dzisiejszy komponent", (klucz, zakladka, tytul, komponent) => {
    renderuj("/warehouse?widok=straty");

    fireEvent.click(document.querySelector(`[data-widok="${klucz}"]`) as HTMLElement);

    expect(screen.getByTestId("adres").textContent).toBe(`?widok=${zakladka}`);
    expect(screen.getByRole("heading", { level: 1, name: tytul })).toBeInTheDocument();
    expect(screen.getByText(komponent)).toBeInTheDocument();
  });

  test("nieznany ?widok= daje Stan magazynu", () => {
    renderuj("/warehouse?widok=pulpit");

    expect(screen.getByText("atrapa: InventoryList")).toBeInTheDocument();
  });
});
