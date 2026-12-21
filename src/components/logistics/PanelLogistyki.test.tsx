// Panel Logistyki i Kierowcy w układzie biurowym v2 (issue #123, T37; W-65/K1, K4). Strona /logistics
// (src/pages/LogisticsDashboard.tsx) z atrapami widoków: test sprawdza menu z rejestru widoków w grupach
// Dzień i Ruchy dla logistyka i kierowcy, widok startowy, ?widok=, to, że każda pozycja pokazuje dzisiejszy
// komponent, i dolny pasek na telefonie. Pełne przejście od logowania: e2e/operacje/W-65-logistyka-v2.spec.ts.
import { afterEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

const sesja = vi.hoisted(() => ({ rola: "logistics" }));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "logistyka@example.com", name: "Konto Testowe", role: sesja.rola },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/components/DashboardLayout", () => ({
  // Atrapa pokazuje parametr pełnej szerokości treści (issue #250); klasę kontenera sprawdza
  // src/components/DashboardLayout.test.tsx.
  DashboardLayout: ({ children, pelnaSzerokosc }: { children: ReactNode; pelnaSzerokosc?: boolean }) => (
    <main data-pelna-szerokosc={String(Boolean(pelnaSzerokosc))}>{children}</main>
  ),
}));
vi.mock("@/hooks/useLogistics", () => ({
  useAcceptedOrders: () => ({
    data: [
      { id: "1", status: "submitted" },
      { id: "2", status: "accepted" },
      { id: "3", status: "ready_for_dispatch" },
    ],
  }),
  usePOSOrders: () => ({ data: [{ id: "4", status: "submitted" }] }),
}));
vi.mock("@/components/logistics/LogisticsSummary", () => ({
  LogisticsSummary: ({ onNavigate }: { onNavigate: (tab: string) => void }) => (
    <div>
      <p>atrapa: LogisticsSummary</p>
      <button type="button" onClick={() => onNavigate("picking")}>
        kafelek: picking
      </button>
      <button type="button" onClick={() => onNavigate("vehicle")}>
        kafelek: vehicle
      </button>
    </div>
  ),
}));
vi.mock("@/components/logistics/LogisticsPickingQueue", () => ({
  LogisticsPickingQueue: () => <p>atrapa: LogisticsPickingQueue</p>,
}));
vi.mock("@/components/logistics/LogisticsVehicle", () => ({ LogisticsVehicle: () => <p>atrapa: LogisticsVehicle</p> }));
vi.mock("@/components/logistics/LogisticsDriverRoute", () => ({
  LogisticsDriverRoute: () => <p>atrapa: LogisticsDriverRoute</p>,
}));
vi.mock("@/components/logistics/LogisticsReturns", () => ({ LogisticsReturns: () => <p>atrapa: LogisticsReturns</p> }));
vi.mock("@/components/logistics/LogisticsFreezerView", () => ({
  LogisticsFreezerView: () => <p>atrapa: LogisticsFreezerView</p>,
}));
vi.mock("@/components/instrukcja/WidokInstrukcji", () => ({ WidokInstrukcji: () => <p>atrapa: WidokInstrukcji</p> }));

import LogisticsDashboard from "@/pages/LogisticsDashboard";

const oryginalneMatchMedia = window.matchMedia;

/** Szerokość okna dla useZapytanieMedialne (min-width / max-width). */
function ustawSzerokosc(szerokosc: number) {
  window.matchMedia = ((q: string) => {
    const min = /min-width:\s*(\d+)px/.exec(q);
    const max = /max-width:\s*(\d+)px/.exec(q);
    const matches = (!min || szerokosc >= Number(min[1])) && (!max || szerokosc <= Number(max[1]));
    return {
      matches,
      media: q,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    };
  }) as unknown as typeof window.matchMedia;
}

function Adres() {
  const { search } = useLocation();
  return <output data-testid="adres">{search}</output>;
}

function renderuj(adres = "/logistics") {
  return render(
    <MemoryRouter initialEntries={[adres]}>
      <LogisticsDashboard />
      <Adres />
    </MemoryRouter>,
  );
}

const POZYCJE: [klucz: string, etykieta: string][] = [
  ["logistyka.pulpit", "Pulpit"],
  ["logistyka.kompletacja", "Kompletacja"],
  ["logistyka.auto", "Auto"],
  ["logistyka.trasy", "Trasy"],
  ["logistyka.zwroty", "Zwroty i puste"],
  ["logistyka.mroznia", "Stan mroźni"],
  // T58 (#205, W-82, ADR-037 pkt 2): „Instrukcja” ostatnia, w grupie „Pomoc”.
  ["logistyka.instrukcja", "Instrukcja"],
];

afterEach(() => {
  window.matchMedia = oryginalneMatchMedia;
  sesja.rola = "logistics";
});

describe("W-65/K1: panel Logistyki w układzie biurowym", () => {
  test.each(["logistics", "driver"])(
    "rola %s: menu w grupach Dzień i Ruchy z 6 pozycjami z designu i „Instrukcją” w grupie „Pomoc”",
    (rola) => {
      sesja.rola = rola;
      ustawSzerokosc(1280);
      const { container } = renderuj();

      expect(container.querySelector('[data-uklad="biurowy"]')).not.toBeNull();
      const menu = screen.getByRole("navigation", { name: "Menu panelu" });
      expect(within(menu).getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Dzień", "Ruchy", "Pomoc"]);
      const pozycje = [...menu.querySelectorAll("[data-widok]")].map((el) => [
        el.getAttribute("data-widok"),
        el.getAttribute("data-etykieta"),
      ]);
      expect(pozycje).toEqual(POZYCJE);
    },
  );

  test("bez ?widok= panel otwiera się na Pulpicie", () => {
    ustawSzerokosc(1280);
    renderuj();

    expect(screen.getByRole("heading", { level: 1, name: "Pulpit" })).toBeInTheDocument();
    expect(screen.getByText("atrapa: LogisticsSummary")).toBeInTheDocument();
  });

  test("Kompletacja ma licznik zamówień do obsłużenia (do przyjęcia, spakowania i załadunku)", () => {
    ustawSzerokosc(1280);
    renderuj();

    const kompletacja = document.querySelector('[data-widok="logistyka.kompletacja"]') as HTMLElement;
    expect(kompletacja.getAttribute("aria-label")).toBe("Kompletacja, 4");
  });

  test.each([
    ["logistyka.kompletacja", "kompletacja", "Kompletacja", "atrapa: LogisticsPickingQueue"],
    ["logistyka.auto", "auto", "Auto", "atrapa: LogisticsVehicle"],
    ["logistyka.trasy", "trasy", "Trasy", "atrapa: LogisticsDriverRoute"],
    ["logistyka.zwroty", "zwroty", "Zwroty i puste", "atrapa: LogisticsReturns"],
    ["logistyka.mroznia", "mroznia", "Stan mroźni", "atrapa: LogisticsFreezerView"],
    ["logistyka.pulpit", "pulpit", "Pulpit", "atrapa: LogisticsSummary"],
  ])("pozycja %s ustawia ?widok=%s i pokazuje dzisiejszy komponent", (klucz, zakladka, tytul, komponent) => {
    ustawSzerokosc(1280);
    renderuj("/logistics?widok=mroznia");

    fireEvent.click(document.querySelector(`[data-widok="${klucz}"]`) as HTMLElement);

    expect(screen.getByTestId("adres").textContent).toBe(`?widok=${zakladka}`);
    expect(screen.getByRole("heading", { level: 1, name: tytul })).toBeInTheDocument();
    expect(screen.getByText(komponent)).toBeInTheDocument();
  });

  test.each([
    ["picking", "kompletacja", "atrapa: LogisticsPickingQueue"],
    ["vehicle", "auto", "atrapa: LogisticsVehicle"],
  ])("kafelek Pulpitu prowadzący do %s otwiera widok %s", (cel, zakladka, komponent) => {
    ustawSzerokosc(1280);
    renderuj();

    fireEvent.click(screen.getByRole("button", { name: `kafelek: ${cel}` }));

    expect(screen.getByTestId("adres").textContent).toBe(`?widok=${zakladka}`);
    expect(screen.getByText(komponent)).toBeInTheDocument();
  });

  test("W-82/K1: pozycja logistyka.instrukcja ustawia ?widok=instrukcja i pokazuje stronę instrukcji (bez nagłówka widoku panelu)", () => {
    ustawSzerokosc(1280);
    renderuj();

    fireEvent.click(document.querySelector('[data-widok="logistyka.instrukcja"]') as HTMLElement);

    expect(screen.getByTestId("adres").textContent).toBe("?widok=instrukcja");
    expect(screen.getByText("atrapa: WidokInstrukcji")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });
});

// Issue #250 (T73; W-90/K3): tablica Kompletacji na całą szerokość okna, inne widoki z limitem jak dziś.
describe("W-90/K3: pełna szerokość treści tylko w widoku Kompletacja", () => {
  test("?widok=kompletacja: DashboardLayout z pelnaSzerokosc", () => {
    ustawSzerokosc(1920);
    const { container } = renderuj("/logistics?widok=kompletacja");

    expect(screen.getByText("atrapa: LogisticsPickingQueue")).toBeInTheDocument();
    expect(container.querySelector("main")?.getAttribute("data-pelna-szerokosc")).toBe("true");
  });

  test.each(["pulpit", "auto", "trasy", "zwroty", "mroznia", "instrukcja"])(
    "?widok=%s: DashboardLayout bez pelnaSzerokosc (limit szerokości jak dziś)",
    (zakladka) => {
      ustawSzerokosc(1920);
      const { container } = renderuj(`/logistics?widok=${zakladka}`);

      expect(screen.getByTestId("adres").textContent).toBe(`?widok=${zakladka}`);
      expect(container.querySelector("main")?.getAttribute("data-pelna-szerokosc")).toBe("false");
    },
  );

  test("przejście z Kompletacji do innego widoku wraca do limitu szerokości", () => {
    ustawSzerokosc(1920);
    const { container } = renderuj("/logistics?widok=kompletacja");

    fireEvent.click(document.querySelector('[data-widok="logistyka.auto"]') as HTMLElement);

    expect(screen.getByText("atrapa: LogisticsVehicle")).toBeInTheDocument();
    expect(container.querySelector("main")?.getAttribute("data-pelna-szerokosc")).toBe("false");
  });
});

describe("W-65/K4: panel Logistyki na telefonie", () => {
  // T58 (#205, ADR-037 pkt 3): 7 pozycji z „Instrukcją” → w pasku 4 widoki i „Więcej” (oczekiwanie
  // zmienione z „6 pozycji w pasku”); reszta w arkuszu „Więcej”, „Instrukcja” ostatnia.
  test("przy 390 px dolny pasek nawigacji z 4 pozycjami menu i „Więcej”, bez przycisku „Menu”", () => {
    ustawSzerokosc(390);
    renderuj();

    const pasek = screen.getByRole("navigation", { name: "Menu panelu" });
    expect(pasek.className).toContain("bottom-0");
    expect([...pasek.querySelectorAll("[data-widok]")].map((el) => el.getAttribute("data-widok"))).toEqual(
      POZYCJE.slice(0, 4).map(([klucz]) => klucz),
    );
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
    fireEvent.click(within(pasek).getByRole("button", { name: "Więcej" }));
    const wiecej = screen.getByRole("dialog", { name: "Więcej" });
    expect([...wiecej.querySelectorAll("[data-widok]")].map((el) => el.getAttribute("data-widok"))).toEqual(
      POZYCJE.slice(4).map(([klucz]) => klucz),
    );
    fireEvent.click(wiecej.querySelector('[data-widok="logistyka.zwroty"]') as HTMLElement);
    expect(screen.getByTestId("adres").textContent).toBe("?widok=zwroty");
    expect(screen.getByText("atrapa: LogisticsReturns")).toBeInTheDocument();

    fireEvent.click(pasek.querySelector('[data-widok="logistyka.trasy"]') as HTMLElement);
    expect(screen.getByTestId("adres").textContent).toBe("?widok=trasy");
    expect(screen.getByText("atrapa: LogisticsDriverRoute")).toBeInTheDocument();
  });
});
