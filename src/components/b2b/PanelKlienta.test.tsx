// Panel klienta hurtowego w układzie dotykowym v2 (issue #124, T40; W-68/K1, K2). Strona /b2b
// (src/pages/B2BDashboard.tsx) z atrapami hooków danych i części widoków: pasek z rejestru widoków
// (useWidokiRoli('b2b')) z pozycją pomocniczą Koszyk, ?widok=, pasek „Przejdź do koszyka” na telefonie
// i koszyk obok katalogu na tablecie. Pełne przejście od logowania przy 390×844 i 1024×768:
// e2e/pos-b2b/W-68-klient-b2b-v2.spec.ts (CI).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { B2BOrder, CartItem } from "@/types/admin";

const zlozZamowienie = vi.fn();
let dane: { zamowienia: B2BOrder[]; lokalizacja: { id: string; name: string } | null };

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "klient@example.com", name: "Klient Testowy", role: "b2b_client" },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/components/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock("@/hooks/useB2B", () => ({
  useB2BProducts: () => ({ data: [], isLoading: false }),
  useB2BOrders: () => ({ data: dane.zamowienia, isLoading: false }),
  useB2BAllocations: () => ({ data: [] }),
  useB2BAvailability: () => ({ data: {} }),
  useSubmitB2BOrder: () => ({ mutateAsync: zlozZamowienie, isPending: false }),
  useCancelB2BOrder: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/hooks/useRipeningFlavors", () => ({ useRipeningFlavors: () => ({ data: {} }) }));
vi.mock("@/integrations/supabase/client", () => {
  const zapytanie: Record<string, unknown> = {};
  for (const metoda of ["select", "in", "eq", "order", "limit"]) zapytanie[metoda] = () => zapytanie;
  zapytanie.maybeSingle = async () => ({ data: dane.lokalizacja, error: null });
  return { supabase: { from: () => zapytanie } };
});
// Katalog: atrapa z przyciskiem, który dodaje 3 kuwety (dzisiejszy ProductCatalog sprawdza F-25 w e2e).
const TRZY_KUWETY: CartItem[] = [
  { flavorId: "s1", flavorName: "Śmietanka testowa", quantity: 2, price: 95 },
  { flavorId: "s2", flavorName: "Truskawka testowa", quantity: 1, price: 98 },
];
vi.mock("@/components/b2b/ProductCatalog", () => ({
  ProductCatalog: ({ onAddToCart }: { onAddToCart: (item: CartItem) => void }) => (
    <section aria-label="atrapa: katalog">
      <button type="button" onClick={() => TRZY_KUWETY.forEach(onAddToCart)}>
        atrapa: dodaj 3 kuwety
      </button>
    </section>
  ),
}));
vi.mock("@/components/b2b/IncomingDeliveries", () => ({
  B2BIncomingDeliveries: () => <p>atrapa: dostawy</p>,
}));
vi.mock("@/components/instrukcja/WidokInstrukcji", () => ({ WidokInstrukcji: () => <p>atrapa: WidokInstrukcji</p> }));

import B2BDashboard from "@/pages/B2BDashboard";

function Adres() {
  const { search, pathname } = useLocation();
  return <output data-testid="adres">{pathname + search}</output>;
}

function renderuj(adres = "/b2b") {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[adres]}>
        <B2BDashboard />
        <Adres />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function pasek() {
  return screen.getByRole("navigation", { name: "Nawigacja panelu" });
}

/** Szerokość okna dla useZapytanieMedialne (jsdom nie ma matchMedia). */
function ustawSzerokosc(szerokosc: number) {
  vi.stubGlobal("matchMedia", (zapytanie: string) => {
    const min = /min-width:\s*(\d+)px/.exec(zapytanie);
    const max = /max-width:\s*(\d+)px/.exec(zapytanie);
    const matches = (!min || szerokosc >= Number(min[1])) && (!max || szerokosc <= Number(max[1]));
    return { matches, media: zapytanie, addEventListener: () => {}, removeEventListener: () => {} };
  });
}

beforeEach(() => {
  zlozZamowienie.mockReset();
  dane = { zamowienia: [], lokalizacja: { id: "punkt-1", name: "Kawiarnia Testowa" } };
  ustawSzerokosc(390);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("W-68/K1: panel klienta hurtowego w układzie dotykowym", () => {
  // T58 (#205, W-82, ADR-037 pkt 2): z „Instrukcją” 6 pozycji → w pasku Start, Katalog, Koszyk,
  // Zamówienia i „Więcej” z Dostawami i „Instrukcją” (oczekiwanie zmienione z „Dostawy w pasku, bez Więcej”).
  test("pasek z 5 pozycjami: Start, Katalog, Koszyk, Zamówienia, Więcej; w „Więcej” Dostawy i Instrukcja", () => {
    const { container } = renderuj();

    expect(container.querySelector('[data-uklad="dotykowy"]')).not.toBeNull();
    const przyciski = within(pasek()).getAllByRole("button");
    expect(przyciski.map((p) => p.getAttribute("data-etykieta"))).toEqual([
      "Start",
      "Katalog",
      "Koszyk",
      "Zamówienia",
      "Więcej",
    ]);
    expect([...pasek().querySelectorAll("[data-widok]")].map((el) => el.getAttribute("data-widok"))).toEqual([
      "b2b.start",
      "b2b.katalog",
      "b2b.zamowienia",
    ]);
    const koszyk = pasek().querySelector('[data-pozycja="koszyk"]');
    expect(koszyk).not.toBeNull();
    expect(koszyk?.hasAttribute("data-widok")).toBe(false);
    fireEvent.click(within(pasek()).getByRole("button", { name: "Więcej" }));
    const wiecej = screen.getByRole("dialog", { name: "Więcej" });
    expect([...wiecej.querySelectorAll("[data-widok]")].map((el) => el.getAttribute("data-widok"))).toEqual([
      "b2b.dostawy",
      "b2b.instrukcja",
    ]);
  });

  test("bez ?widok= Start z dzisiejszym pulpitem i nagłówkiem „Panel B2B”", () => {
    renderuj();

    expect(screen.getByRole("heading", { level: 1, name: "Panel B2B" })).toBeInTheDocument();
    expect(screen.getByText("Złóż zamówienie", { exact: true })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ostatnie zamówienia" })).toBeInTheDocument();
    expect(screen.getByText("Brak zamówień", { exact: true })).toBeInTheDocument();
    expect(within(pasek()).getByRole("button", { name: "Start" })).toHaveAttribute("aria-current", "page");
  });

  test.each([
    ["b2b.katalog", "katalog", () => screen.getByRole("region", { name: "atrapa: katalog" })],
    ["b2b.zamowienia", "zamowienia", () => screen.getByText("Nie masz jeszcze żadnych zamówień")],
    ["b2b.dostawy", "dostawy", () => screen.findByText("atrapa: dostawy")],
    ["b2b.instrukcja", "instrukcja", () => screen.findByText("atrapa: WidokInstrukcji")],
  ])("pozycja %s ustawia ?widok=%s i pokazuje dzisiejszy widok", async (klucz, zakladka, widok) => {
    renderuj();

    // T58: Dostawy i Instrukcja są na telefonie w „Więcej”.
    if (!pasek().querySelector(`[data-widok="${klucz}"]`)) {
      fireEvent.click(within(pasek()).getByRole("button", { name: "Więcej" }));
    }
    fireEvent.click(document.querySelector(`[data-widok="${klucz}"]`) as HTMLElement);

    expect(screen.getByTestId("adres").textContent).toBe(`/b2b?widok=${zakladka}`);
    expect(await widok()).toBeInTheDocument();
  });

  test("szybka akcja „Złóż zamówienie” na Starcie otwiera Katalog", () => {
    renderuj();

    fireEvent.click(screen.getByRole("button", { name: "Złóż zamówienie" }));
    expect(screen.getByTestId("adres").textContent).toBe("/b2b?widok=katalog");
  });

  test("klient bez punktu: w Dostawach „Brak przypisanej lokalizacji B2B”", async () => {
    dane.lokalizacja = null;
    renderuj("/b2b?widok=dostawy");

    await waitFor(() => expect(screen.getByText("Brak przypisanej lokalizacji B2B")).toBeInTheDocument());
  });
});

describe("W-68/K1, K2: koszyk na telefonie (390 px)", () => {
  test("Koszyk w pasku otwiera koszyk (widok b2b.katalog) i jest aktywny zamiast Katalogu", () => {
    renderuj();

    fireEvent.click(pasek().querySelector('[data-pozycja="koszyk"]') as HTMLElement);

    expect(screen.getByTestId("adres").textContent).toBe("/b2b?widok=katalog");
    expect(screen.getByRole("region", { name: "Koszyk (0)" })).toBeInTheDocument();
    expect(screen.getByText("Koszyk jest pusty")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "atrapa: katalog" })).toBeNull();
    expect(pasek().querySelector('[data-pozycja="koszyk"]')).toHaveAttribute("aria-current", "page");
    expect(pasek().querySelector('[data-widok="b2b.katalog"]')).not.toHaveAttribute("aria-current");
  });

  test("3 kuwety w koszyku → w katalogu pasek „Przejdź do koszyka” z 3 i 288 zł, licznik 3 przy Koszyku", () => {
    renderuj("/b2b?widok=katalog");
    expect(screen.queryByRole("button", { name: /Przejdź do koszyka/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "atrapa: dodaj 3 kuwety" }));

    expect(screen.getByRole("button", { name: "Przejdź do koszyka: 3 kuwety, 288 zł" })).toBeInTheDocument();
    expect(within(pasek()).getByRole("button", { name: "Koszyk, 3" })).toBeInTheDocument();
    // Na telefonie koszyk nie jest obok katalogu.
    expect(screen.queryByRole("region", { name: /^Koszyk/ })).toBeNull();
  });

  test("„Przejdź do koszyka” otwiera koszyk z pozycjami i sumą jak dziś; Katalog wraca do katalogu", () => {
    renderuj("/b2b?widok=katalog");
    fireEvent.click(screen.getByRole("button", { name: "atrapa: dodaj 3 kuwety" }));

    fireEvent.click(screen.getByRole("button", { name: /Przejdź do koszyka/ }));

    const koszyk = screen.getByRole("region", { name: "Koszyk (3)" });
    expect(within(koszyk).getByRole("heading", { name: "Śmietanka testowa" })).toBeInTheDocument();
    expect(within(koszyk).getByText("288 zł")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Przejdź do koszyka/ })).toBeNull();

    fireEvent.click(pasek().querySelector('[data-widok="b2b.katalog"]') as HTMLElement);
    expect(screen.getByRole("region", { name: "atrapa: katalog" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /^Koszyk/ })).toBeNull();
  });
});

describe("W-68/K1: koszyk obok katalogu na tablecie (1024 px)", () => {
  test("Katalog pokazuje katalog i koszyk obok, bez paska „Przejdź do koszyka”", () => {
    ustawSzerokosc(1024);
    renderuj("/b2b?widok=katalog");
    fireEvent.click(screen.getByRole("button", { name: "atrapa: dodaj 3 kuwety" }));

    expect(screen.getByRole("region", { name: "atrapa: katalog" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Koszyk (3)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Przejdź do koszyka/ })).toBeNull();
  });

  test("Koszyk w pasku na tablecie: katalog i koszyk obok, Koszyk aktywny", () => {
    ustawSzerokosc(1024);
    renderuj();

    fireEvent.click(pasek().querySelector('[data-pozycja="koszyk"]') as HTMLElement);

    expect(screen.getByRole("region", { name: "atrapa: katalog" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Koszyk (0)" })).toBeInTheDocument();
    expect(pasek().querySelector('[data-pozycja="koszyk"]')).toHaveAttribute("aria-current", "page");
  });
});
