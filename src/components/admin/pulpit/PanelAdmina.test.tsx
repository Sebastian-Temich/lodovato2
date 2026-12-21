// Panel Administratora w układzie biurowym v2 (issue #122, T33; W-63/K1, W-62/K3; N17: W-89/K2).
// Strona /admin (src/pages/AdminDashboard.tsx) z atrapami dzisiejszych komponentów zakładek: menu z
// rejestru widoków w 5 grupach i 19 pozycjach (od T56 z „Mapą punktów”), każda pozycja pokazuje dzisiejszy komponent,
// każde konto administratora z „Uprawnieniami”, wąski ekran z przyciskiem „Menu”. Pełne przejście od logowania:
// e2e/admin/W-63-panel-v2.spec.ts i e2e/admin/W-89-jedna-rola.spec.ts (CI).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

const rola = vi.hoisted(() => ({ wartosc: "admin" as string, id: "u", name: "Użytkownik Testowy" }));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: rola.id, email: "u@example.com", name: rola.name, role: rola.wartosc },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/components/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock("@/hooks/useAdmin", () => ({
  useAdminFlavors: () => ({ data: [], isLoading: false }),
  useAdminLocations: () => ({ data: [], isLoading: false }),
  useGlobalStockMatrix: () => ({ data: [], isLoading: false }),
  useAdminKPIs: () => ({ data: { b2bSubmitted: 2, posActive: 0 }, isLoading: false }),
}));
vi.mock("@/components/admin/pulpit/PulpitAdmina", () => ({ PulpitAdmina: () => <p>atrapa: PulpitAdmina</p> }));

vi.mock("@/components/admin/ProductsTable", () => ({ ProductsTable: () => <p>atrapa: ProductsTable</p> }));
vi.mock("@/components/admin/LocationsList", () => ({ LocationsList: () => <p>atrapa: LocationsList</p> }));
vi.mock("@/components/admin/GlobalStateMatrix", () => ({ GlobalStateMatrix: () => <p>atrapa: GlobalStateMatrix</p> }));
vi.mock("@/components/admin/UsersList", () => ({ UsersList: () => <p>atrapa: UsersList</p> }));
vi.mock("@/components/admin/BatchBlockingPanel", () => ({ BatchBlockingPanel: () => <p>atrapa: BatchBlockingPanel</p> }));
vi.mock("@/components/admin/BlockedBatchesList", () => ({ BlockedBatchesList: () => <p>atrapa: BlockedBatchesList</p> }));
vi.mock("@/components/admin/AllocationsPanel", () => ({ AllocationsPanel: () => <p>atrapa: AllocationsPanel</p> }));
vi.mock("@/components/admin/DriverDeliveryRegistry", () => ({
  DriverDeliveryRegistry: () => <p>atrapa: DriverDeliveryRegistry</p>,
}));
vi.mock("@/components/admin/AdminFreezerPanel", () => ({ AdminFreezerPanel: () => <p>atrapa: AdminFreezerPanel</p> }));
vi.mock("@/components/admin/AdminB2BOrders", () => ({ AdminB2BOrders: () => <p>atrapa: AdminB2BOrders</p> }));
vi.mock("@/components/admin/AdminPOSOrders", () => ({ AdminPOSOrders: () => <p>atrapa: AdminPOSOrders</p> }));
vi.mock("@/components/admin/AdminDryStorage", () => ({ AdminDryStorage: () => <p>atrapa: AdminDryStorage</p> }));
vi.mock("@/components/admin/AdminLedger", () => ({ AdminLedger: () => <p>atrapa: AdminLedger</p> }));
vi.mock("@/components/admin/AdminAdjustment", () => ({ AdminAdjustment: () => <p>atrapa: AdminAdjustment</p> }));
vi.mock("@/components/admin/POSConfigPanel", () => ({ POSConfigPanel: () => <p>atrapa: POSConfigPanel</p> }));
vi.mock("@/components/admin/AdminPOSOverview", () => ({ AdminPOSOverview: () => <p>atrapa: AdminPOSOverview</p> }));
vi.mock("@/components/admin/AdminCleanup", () => ({ AdminCleanup: () => <p>atrapa: AdminCleanup</p> }));
vi.mock("@/components/admin/AdminUprawnienia", () => ({ AdminUprawnienia: () => null }));
vi.mock("@/components/admin/MapaPunktow", () => ({ MapaPunktow: () => <p>atrapa: MapaPunktow</p> }));
vi.mock("@/components/instrukcja/WidokInstrukcji", () => ({ WidokInstrukcji: () => <p>atrapa: WidokInstrukcji</p> }));

import AdminDashboard from "@/pages/AdminDashboard";

/** Menu z designu (AdminV2.jsx NAV) i „Uprawnienia” (W-69 Z9): grupa, klucz, etykieta, dzisiejsze komponenty. */
const MENU: [grupa: string, pozycje: [klucz: string, etykieta: string, komponenty: string[]][]][] = [
  [
    "Operacje",
    [
      ["admin.pulpit", "Pulpit", ["PulpitAdmina"]],
      ["admin.zamowienia_b2b", "Zamówienia B2B", ["AdminB2BOrders"]],
      ["admin.zamowienia_pos", "Zamówienia POS", ["AdminPOSOrders"]],
      ["admin.trasy", "Trasy", ["DriverDeliveryRegistry"]],
      ["admin.mroznia", "Mroźnia", ["AdminFreezerPanel"]],
    ],
  ],
  [
    "Stany",
    [
      ["admin.stan_pos", "Stan POS", ["AdminPOSOverview"]],
      ["admin.stan_globalny", "Stan globalny", ["GlobalStateMatrix"]],
      ["admin.magazyn_suchy", "Magazyn suchy", ["AdminDryStorage"]],
    ],
  ],
  [
    "Katalog",
    [
      ["admin.produkty", "Produkty", ["ProductsTable"]],
      ["admin.lokalizacje", "Lokalizacje", ["LocationsList"]],
      // T56 (#193, W-81): nowy widok w grupie „Katalog” (ADR-036 pkt 6).
      ["admin.mapa_punktow", "Mapa punktów", ["MapaPunktow"]],
      ["admin.alokacje", "Alokacje", ["AllocationsPanel"]],
    ],
  ],
  [
    "Kontrola",
    [
      ["admin.dziennik", "Dziennik", ["AdminLedger"]],
      ["admin.korekty", "Korekty", ["AdminAdjustment"]],
      ["admin.bezpieczenstwo", "Bezpieczeństwo", ["BatchBlockingPanel", "BlockedBatchesList"]],
      ["admin.porzadkowanie", "Porządkowanie", ["AdminCleanup"]],
    ],
  ],
  [
    "System",
    [
      ["admin.uzytkownicy", "Użytkownicy", ["UsersList"]],
      ["admin.konfiguracja_pos", "Konfig. POS", ["POSConfigPanel"]],
      ["admin.uprawnienia", "Uprawnienia", []],
    ],
  ],
  // T58 (#205, W-82, ADR-037 pkt 2): „Instrukcja” ostatnia, w grupie „Pomoc” (strona z własnym nagłówkiem).
  ["Pomoc", [["admin.instrukcja", "Instrukcja", ["WidokInstrukcji"]]]],
];
const POZYCJE = MENU.flatMap(([, p]) => p);

const oryginalneMatchMedia = window.matchMedia;

function ustawSzerokosc(px: number) {
  window.matchMedia = ((q: string) => {
    const min = /min-width:\s*(\d+)px/.exec(q);
    const max = /max-width:\s*(\d+)px/.exec(q);
    return {
      matches: (!min || px >= Number(min[1])) && (!max || px <= Number(max[1])),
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

function renderuj(adres = "/admin") {
  return render(
    <MemoryRouter initialEntries={[adres]}>
      <AdminDashboard />
      <Adres />
    </MemoryRouter>,
  );
}

/** Nazwy atrap widoczne na stronie (dzisiejsze komponenty zakładki). */
function widoczneAtrapy(): string[] {
  return screen.queryAllByText(/^atrapa: /).map((el) => (el.textContent ?? "").replace("atrapa: ", ""));
}

beforeEach(() => {
  rola.wartosc = "admin";
  rola.id = "u";
  rola.name = "Użytkownik Testowy";
  ustawSzerokosc(1280);
});
afterEach(() => {
  window.matchMedia = oryginalneMatchMedia;
});

describe("W-63/K1: menu i podpięcie /admin", () => {
  test("układ biurowy z bocznym menu: 5 grup z designu i „Pomoc”, 20 pozycji (T56: + Mapa punktów, T58: + Instrukcja)", () => {
    const { container } = renderuj();

    expect(container.querySelector('[data-uklad="biurowy"]')).not.toBeNull();
    const menu = screen.getByRole("navigation", { name: "Menu panelu" });
    expect(within(menu).getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(
      MENU.map(([grupa]) => grupa),
    );
    const pozycje = [...menu.querySelectorAll("[data-widok]")].map((el) => [
      el.getAttribute("data-widok"),
      el.getAttribute("data-etykieta"),
    ]);
    expect(pozycje).toEqual(POZYCJE.map(([klucz, etykieta]) => [klucz, etykieta]));
    expect(pozycje).toHaveLength(20);
  });

  test("bez ?widok= panel otwiera się na Pulpicie; licznik złożonych B2B przy „Zamówieniach B2B”", () => {
    renderuj();

    expect(widoczneAtrapy()).toEqual(["PulpitAdmina"]);
    expect(document.querySelector('[data-widok="admin.pulpit"]')).toHaveAttribute("aria-current", "page");
    expect(document.querySelector('[data-widok="admin.zamowienia_b2b"]')).toHaveAccessibleName("Zamówienia B2B, 2");
    expect(document.querySelector('[data-widok="admin.zamowienia_pos"]')).toHaveAccessibleName("Zamówienia POS");
  });

  test.each(POZYCJE.map(([klucz, etykieta, komponenty]) => [klucz, etykieta, komponenty] as const))(
    "pozycja %s (%s) ustawia ?widok= i pokazuje dzisiejszy komponent zakładki",
    (klucz, etykieta, komponenty) => {
      renderuj(klucz === "admin.pulpit" ? "/admin?widok=dziennik" : "/admin");

      fireEvent.click(document.querySelector(`[data-widok="${klucz}"]`) as HTMLElement);

      expect(screen.getByTestId("adres").textContent).toBe(`?widok=${klucz.split(".")[1]}`);
      expect(document.querySelector(`[data-widok="${klucz}"]`)).toHaveAttribute("aria-current", "page");
      expect(widoczneAtrapy()).toEqual(komponenty);
      expect(screen.getByRole("region", { name: etykieta })).toBeInTheDocument();
      // Pulpit i Instrukcja mają własny nagłówek (PulpitAdmina, StronaInstrukcji „Instrukcja: ROLA”).
      if (klucz !== "admin.pulpit" && klucz !== "admin.instrukcja") {
        expect(screen.getByRole("heading", { level: 1, name: etykieta })).toBeInTheDocument();
      }
    },
  );

  test("„Uprawnienia” to sam nagłówek z opisem (tabelę matrycy wpina T35)", () => {
    renderuj("/admin?widok=uprawnienia");

    const region = screen.getByRole("region", { name: "Uprawnienia" });
    expect(within(region).getByRole("heading", { level: 1, name: "Uprawnienia" })).toBeInTheDocument();
    expect(
      within(region).getByText("Kto widzi które widoki aplikacji. Nie zmienia dostępu do danych w bazie."),
    ).toBeInTheDocument();
    expect(widoczneAtrapy()).toEqual([]);
  });
});

// N17 (issue #242, W-89/K2; zastępuje „W-63/K4: Prezes”): każde konto z rolą admin, także dawny prezes
// i nowo nadany administrator, ma pełne menu z „Uprawnieniami”.
describe("W-89/K2: trzy konta administratora", () => {
  const KONTA = [
    ["a0000000-0000-4000-8000-000000000001", "Seed Admin"],
    ["a0000000-0000-4000-8000-000000000002", "Seed Prezes"],
    ["17170000-0000-4000-8000-000000000003", "Nowy Administrator"],
  ] as const;

  test.each(KONTA)("konto %s (%s): 20 pozycji menu z „Uprawnieniami”, ?widok=uprawnienia otwiera Uprawnienia", (id, name) => {
    rola.id = id;
    rola.name = name;
    const { unmount } = renderuj();

    const menu = screen.getByRole("navigation", { name: "Menu panelu" });
    const klucze = [...menu.querySelectorAll("[data-widok]")].map((el) => el.getAttribute("data-widok"));
    expect(klucze).toEqual(POZYCJE.map(([k]) => k));
    expect(within(menu).getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(
      MENU.map(([grupa]) => grupa),
    );
    unmount();

    renderuj("/admin?widok=uprawnienia");
    expect(screen.getByRole("region", { name: "Uprawnienia" })).toBeInTheDocument();
    expect(document.querySelector('[data-widok="admin.uprawnienia"]')).toHaveAttribute("aria-current", "page");
  });

  test("rola spoza administratora (logistyka) nie ma menu panelu administratora", () => {
    rola.wartosc = "logistics";
    renderuj("/admin?widok=uprawnienia");

    expect(document.querySelectorAll('[data-widok^="admin."]')).toHaveLength(0);
    expect(screen.queryByText("Kto widzi które widoki aplikacji. Nie zmienia dostępu do danych w bazie.")).toBeNull();
  });
});

describe("W-62/K3: wąski ekran", () => {
  test("390 px: menu ukryte za przyciskiem „Menu”, który otwiera listę z 20 pozycjami (T58: „Instrukcja” ostatnia)", () => {
    ustawSzerokosc(390);
    renderuj();

    expect(document.querySelectorAll("[data-widok]")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    const lista = screen.getByRole("dialog", { name: "Menu" });
    expect(lista.querySelectorAll("[data-widok]")).toHaveLength(20);
    expect([...lista.querySelectorAll("[data-widok]")].at(-1)?.getAttribute("data-widok")).toBe("admin.instrukcja");
    fireEvent.click(lista.querySelector('[data-widok="admin.korekty"]') as HTMLElement);
    expect(widoczneAtrapy()).toEqual(["AdminAdjustment"]);
  });
});
