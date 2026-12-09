// W-75/K1 i K2: drobne błędy ekranów administratora i klienta hurtowego (issue #145, T45; pozycje
// B1, B2, B3, B4, B8, B11, B12 karty docs/00-intake/funkcje/W-75.md). Każdy blok `describe` to jedna
// pozycja z zachowaniem z kolumny „Po zmianie”. Komponenty renderowane tak, jak wpinają je strony
// (/admin?widok=pulpit: PulpitAdmina; /b2b: B2BDashboard; okno edycji w /admin?widok=zamowienia_b2b),
// z atrapami hooków danych i klienta Supabase. Hook useB2BAllocations przy błędzie i > 1000 pozycji:
// tests/jednostkowe/limit-alokacji-bledy.test.ts.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { AdminB2BOrder } from "@/hooks/useAdminB2BOrders";
import type { B2BOrder, B2BOrderStatus, FlavorProduct } from "@/types/admin";

const stan = vi.hoisted(() => ({
  // Pulpit administratora
  kpis: undefined as Record<string, number> | undefined,
  zamowieniaAdmina: [] as unknown[],
  // Okno edycji zamówienia
  zapiszPozycje: vi.fn(),
  // Panel klienta B2B
  alokacjeBlad: false,
  produkty: [] as unknown[],
  dostepnosc: {} as Record<string, unknown>,
  zamowieniaKlienta: [] as unknown[],
  lokalizacja: { data: null as unknown, error: null as unknown },
  // Matryca uprawnień
  rpc: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    const wynik = () => {
      if (tabela === "uprawnienia_widokow") return { data: [], error: null };
      if (tabela === "uprawnienia_widokow_historia") return { data: [], error: null };
      return { data: [], error: null };
    };
    const q: Record<string, unknown> = {};
    for (const metoda of ["select", "in", "eq", "order", "limit"]) q[metoda] = () => q;
    q.maybeSingle = async () => (tabela === "pos_locations" ? stan.lokalizacja : { data: null, error: null });
    q.then = (ok: (w: unknown) => unknown, blad: (e: unknown) => unknown) => Promise.resolve(wynik()).then(ok, blad);
    return q;
  }
  return {
    supabase: {
      from: zapytanie,
      rpc: async (nazwa: string) => {
        stan.rpc(nazwa);
        return { data: 7, error: null };
      },
    },
  };
});
// Kanał na żywo z DashboardLayout (#149) sprawdza src/components/DashboardLayout.test.tsx.
vi.mock("@/hooks/useOdswiezanieNaZywo", () => ({ useOdswiezanieNaZywo: () => {} }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "klient@example.com", name: "Klient Testowy", role: "b2b_client" },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/hooks/useAdmin", () => ({
  useAdminKPIs: () => ({ data: stan.kpis, isLoading: false, isError: false }),
  useAdminAlerts: () => ({ data: [], isLoading: false, isError: false }),
  useResolveAlert: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock("@/hooks/useAdminB2BOrders", () => ({
  useAdminB2BOrders: () => ({ data: stan.zamowieniaAdmina, isLoading: false, isError: false }),
  useUpdateB2BOrderItems: () => ({ mutateAsync: stan.zapiszPozycje, isPending: false }),
}));
vi.mock("@/hooks/useB2B", () => ({
  useB2BRealtime: () => {},
  useB2BProducts: () => ({ data: stan.produkty, isLoading: false }),
  useB2BOrders: () => ({ data: stan.zamowieniaKlienta, isLoading: false }),
  useB2BAllocations: () =>
    stan.alokacjeBlad ? { data: undefined, isError: true, isLoading: false } : { data: [], isError: false, isLoading: false },
  useB2BAvailability: () => ({ data: stan.dostepnosc }),
  useSubmitB2BOrder: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCancelB2BOrder: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/hooks/useRipeningFlavors", () => ({ useRipeningFlavors: () => ({ data: {} }) }));
vi.mock("@/components/b2b/IncomingDeliveries", () => ({
  B2BIncomingDeliveries: () => <p>atrapa: dostawy</p>,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { PulpitAdmina } from "@/components/admin/pulpit/PulpitAdmina";
import { EditB2BOrderModal } from "@/components/admin/EditB2BOrderModal";
import { B2BOrderList } from "@/components/b2b/B2BOrderList";
import B2BDashboard from "@/pages/B2BDashboard";
import { useUprawnieniaWidokow } from "@/hooks/useUprawnieniaWidokow";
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

function zamowienieAdmina(id: string, status: B2BOrderStatus): AdminB2BOrder {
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
    items: [{ flavorId: "smak-1", flavorName: "Smak testowy", quantity: 5, price: 40 }],
  };
}

function zamowienieKlienta(status: B2BOrderStatus): B2BOrder {
  return {
    id: "z-1",
    order_number: "B2B-2026-0007",
    status,
    deliveryDate: new Date(2026, 11, 12),
    createdAt: new Date(2026, 11, 9),
    items: [{ flavorId: "smak-1", flavorName: "Smak testowy", quantity: 2, price: 95 }],
  } as B2BOrder;
}

const PRODUKT: FlavorProduct = {
  id: "smak-1",
  name: "Śmietanka testowa",
  category: "Klasyczne",
  color: "#ffffff",
  isActive: true,
  isB2BAvailable: true,
  price: 95,
  defaultNetWeight: null,
  isReturnablePackaging: false,
} as FlavorProduct;

function renderujPanelKlienta(adres: string) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[adres]}>
        <B2BDashboard />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  stan.kpis = { ...KPI_ZERO };
  stan.zamowieniaAdmina = [];
  stan.zapiszPozycje.mockReset();
  stan.zapiszPozycje.mockResolvedValue({});
  stan.alokacjeBlad = false;
  stan.produkty = [PRODUKT];
  stan.dostepnosc = { "smak-1": { flavorId: "smak-1", freezerQty: 12, reservedQty: 0, availableQty: 12 } };
  stan.zamowieniaKlienta = [];
  stan.lokalizacja = { data: { id: "punkt-1", name: "Kawiarnia Testowa" }, error: null };
  stan.rpc.mockReset();
});

describe("B1: pulpit administratora, kafel widoku wyłączonego w matrycy", () => {
  test("kafel „Braki Suche” przy wyłączonym Magazynie suchym jest nieaktywny i nie przechodzi; inne kafle działają", () => {
    const onPrzejdz = vi.fn();
    render(
      <PulpitAdmina
        dostepneWidoki={WSZYSTKIE_WIDOKI.filter((k) => k !== "admin.magazyn_suchy" && k !== "admin.mroznia")}
        onPrzejdz={onPrzejdz}
        teraz={TERAZ}
      />,
    );

    const braki = document.querySelector('[data-kpi="Braki Suche"]') as HTMLButtonElement;
    expect(braki).toBeDisabled();
    expect(braki.className).toMatch(/disabled:opacity-50/);
    fireEvent.click(braki);
    expect(onPrzejdz).not.toHaveBeenCalled();
    // Link „Szczegóły” karty Mroźni (widok wyłączony) też nieaktywny.
    expect(screen.getByRole("button", { name: "Szczegóły: Mroźnia" })).toBeDisabled();

    const pos = document.querySelector('[data-kpi="POS Aktywne"]') as HTMLButtonElement;
    expect(pos).toBeEnabled();
    fireEvent.click(pos);
    expect(onPrzejdz).toHaveBeenCalledWith("admin.zamowienia_pos");
  });
});

describe("B11: pulpit administratora, jedna liczba złożonych zamówień", () => {
  test("lista „Wymaga uwagi”, kafel „B2B Złożone” i pasek etapów pokazują tę samą liczbę złożonych z listy Zamówień B2B", () => {
    // Liczba z useAdminKPIs (z zarchiwizowanymi) różna od listy „Aktywne” Zamówień B2B (W-75 Z2).
    stan.kpis = { ...KPI_ZERO, b2bSubmitted: 5 };
    stan.zamowieniaAdmina = [
      zamowienieAdmina("1", "submitted"),
      zamowienieAdmina("2", "submitted"),
      zamowienieAdmina("3", "submitted"),
      zamowienieAdmina("4", "accepted"),
    ];
    render(<PulpitAdmina dostepneWidoki={WSZYSTKIE_WIDOKI} onPrzejdz={vi.fn()} teraz={TERAZ} />);

    const uwaga = document.querySelector('[data-sprawa="zamowienia_b2b"]') as HTMLElement;
    expect(uwaga).toHaveTextContent("3 zamówienia B2B czekają na akceptację");
    expect(document.querySelector('[data-kpi="B2B Złożone"] [data-kpi-wartosc]')).toHaveTextContent(/^3$/);
    expect(document.querySelector('[data-etap="submitted"] [data-etap-liczba]')).toHaveTextContent(/^3$/);
  });
});

describe("B2: katalog klienta hurtowego przy błędzie wczytania limitów", () => {
  test("bez błędu katalog pokazuje liczbę dostępności („12 szt”)", () => {
    renderujPanelKlienta("/b2b?widok=katalog");

    expect(screen.getByRole("heading", { name: "Śmietanka testowa" })).toBeInTheDocument();
    expect(screen.getByText("12 szt", { exact: true })).toBeInTheDocument();
  });

  test("błąd zapytania zamówień (limit alokacji) → brak liczby dostępności i komunikat błędu", () => {
    stan.alokacjeBlad = true;
    renderujPanelKlienta("/b2b?widok=katalog");

    expect(screen.getByRole("alert")).toHaveTextContent("Nie udało się wczytać danych.");
    expect(screen.queryByText(/\d+ szt$/)).toBeNull();
    expect(screen.queryByText(/Dostępne:|Limit:/)).toBeNull();
    expect(screen.queryByRole("heading", { name: "Śmietanka testowa" })).toBeNull();
  });
});

describe("B3: panel klienta hurtowego przy błędzie wczytania punktu", () => {
  test("błąd zapytania o punkt klienta → „Nie udało się wczytać danych klienta. Odśwież stronę.”", async () => {
    stan.lokalizacja = { data: null, error: { message: "upstream timeout", code: "57014" } };
    renderujPanelKlienta("/b2b?widok=dostawy");

    expect(await screen.findByText("Nie udało się wczytać danych klienta. Odśwież stronę.")).toBeInTheDocument();
    expect(screen.queryByText("Brak przypisanej lokalizacji B2B")).toBeNull();
  });

  test("klient bez punktu (bez błędu) → dalej „Brak przypisanej lokalizacji B2B”", async () => {
    stan.lokalizacja = { data: null, error: null };
    renderujPanelKlienta("/b2b?widok=dostawy");

    expect(await screen.findByText("Brak przypisanej lokalizacji B2B")).toBeInTheDocument();
  });
});

describe("B4: matryca uprawnień, powrót do karty przeglądarki", () => {
  afterEach(() => {
    act(() => focusManager.setFocused(undefined));
  });

  function wrapper({ children }: { children: ReactNode }) {
    const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return <QueryClientProvider client={klient}>{children}</QueryClientProvider>;
  }

  async function powrotDoKarty() {
    act(() => focusManager.setFocused(false));
    act(() => focusManager.setFocused(true));
    await new Promise((r) => setTimeout(r, 0));
  }

  test("z niezapisanymi zmianami powrót do karty nie odświeża matrycy (wersja i wiersze zostają)", async () => {
    const { result } = renderHook(() => useUprawnieniaWidokow({ wstrzymajOdswiezanie: true }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(stan.rpc).toHaveBeenCalledTimes(1);

    await powrotDoKarty();

    expect(stan.rpc).toHaveBeenCalledTimes(1);
    expect(result.current.data?.wersja).toBe(7);
  });

  test("bez niezapisanych zmian powrót do karty odświeża matrycę jak dziś", async () => {
    const { result } = renderHook(() => useUprawnieniaWidokow({ wstrzymajOdswiezanie: false }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(stan.rpc).toHaveBeenCalledTimes(1);

    await powrotDoKarty();

    await waitFor(() => expect(stan.rpc).toHaveBeenCalledTimes(2));
  });
});

describe("B8: edycja zamówienia hurtowego, ilość 0", () => {
  test("pole ilości ma minimum 1; przy 0 komunikat „Ilość musi być większa od zera.” i brak zapisu", async () => {
    render(<EditB2BOrderModal order={zamowienieAdmina("1", "submitted")} />);
    fireEvent.click(screen.getByRole("button", { name: /Edytuj/ }));
    const okno = screen.getByRole("dialog", { name: "Edycja zamówienia B2B" });
    const pole = within(okno).getByRole("spinbutton");
    expect(pole).toHaveAttribute("min", "1");

    fireEvent.change(pole, { target: { value: "0" } });

    expect(within(okno).getByText("Ilość musi być większa od zera.")).toBeInTheDocument();
    expect(pole).toHaveAttribute("aria-invalid", "true");
    expect(pole).toHaveAccessibleDescription("Ilość musi być większa od zera.");
    const zapisz = within(okno).getByRole("button", { name: "Zapisz Zmiany" });
    expect(zapisz).toBeDisabled();
    fireEvent.click(zapisz);
    expect(stan.zapiszPozycje).not.toHaveBeenCalled();

    fireEvent.change(pole, { target: { value: "1" } });
    expect(within(okno).queryByText("Ilość musi być większa od zera.")).toBeNull();
    fireEvent.click(within(okno).getByRole("button", { name: "Zapisz Zmiany" }));
    await waitFor(() => expect(stan.zapiszPozycje).toHaveBeenCalledTimes(1));
    expect(stan.zapiszPozycje.mock.calls[0][0].items[0]).toMatchObject({ quantity: 1 });
  });
});

describe("B12: zamówienia klienta na telefonie, plakietka etapu", () => {
  test("plakietka „W dostawie” ma pełną nazwę etapu (skracana tylko wielokropkiem), bez ucinania do „W”", () => {
    render(<B2BOrderList orders={[zamowienieKlienta("in_route")]} />);

    const karta = document.querySelector('[data-zamowienie="z-1"]') as HTMLElement;
    expect(within(karta).queryByText("W", { exact: true })).toBeNull();
    const etykieta = within(karta).getByText("W dostawie", { exact: true });
    expect(etykieta.className).toMatch(/\btruncate\b/);
    expect(etykieta.className).not.toMatch(/\bhidden\b/);
    expect(etykieta).toHaveAttribute("title", "W dostawie");
  });
});
