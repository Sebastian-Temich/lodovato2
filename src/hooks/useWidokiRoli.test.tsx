// useWidokiRoli ze źródłem w matrycy `uprawnienia_widokow` i ProtectedRoute po kluczu panelu
// (issue #125, T35; W-69/K2, K3, R7; ADR-031 pkt 5, 6). Supabase i AuthContext to atrapy tego pliku.
// Przejście od logowania na bazie: e2e/admin/W-69-uprawnienia.spec.ts i e2e/logowanie/role.spec.ts (CI).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { createElement, type ReactNode } from "react";

const stan = vi.hoisted(() => ({
  rola: "warehouse" as string | null,
  /** Wiersze `uprawnienia_widokow` roli (widok, dozwolony) albo błąd odczytu. */
  wiersze: [] as { widok: string; dozwolony: boolean }[],
  blad: null as { code: string; message: string } | null,
  zapytania: 0,
}));

vi.mock("@/contexts/AuthContext", () => ({
  // rola null: zalogowane konto bez roli (F-01/K2).
  useAuth: () => ({
    user: { id: "u", email: "u@example.com", name: "U", role: stan.rola },
    isAuthenticated: true,
    isLoading: false,
  }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (tabela: string) => ({
      select: () => ({
        eq: (_kolumna: string, rola: string) => {
          stan.zapytania += 1;
          if (tabela !== "uprawnienia_widokow") throw new Error(`nieoczekiwana tabela ${tabela}`);
          return Promise.resolve(
            stan.blad ? { data: null, error: stan.blad } : { data: stan.wiersze.map((w) => ({ ...w, rola })), error: null },
          );
        },
      }),
    }),
  },
}));

import { useWidokiRoli } from "@/hooks/useWidokiRoli";
import { MatrycaWidokowProvider, ODSWIEZANIE_MATRYCY_MS } from "@/hooks/useUprawnieniaWidokow";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PANELE, widokiPanelu, type PanelWidokow } from "@/lib/widoki";
import type { UserRole } from "@/types/auth";

let klient: QueryClient;

beforeEach(() => {
  klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  stan.rola = "warehouse";
  stan.wiersze = [];
  stan.blad = null;
  stan.zapytania = 0;
});
afterEach(() => klient.clear());

function opakowanie({ children }: { children: ReactNode }) {
  return createElement(
    QueryClientProvider,
    { client: klient },
    createElement(MatrycaWidokowProvider, { rola: stan.rola as UserRole | null, children }),
  );
}

/** Widoki panelu po odczycie matrycy (czeka na koniec zapytania). */
async function widokiPo(panel: PanelWidokow): Promise<string[]> {
  const { result } = renderHook(() => useWidokiRoli(panel), { wrapper: opakowanie });
  // Inny błąd niż brak tabeli ma jedną ponowną próbę (domyślne opóźnienie 1 s).
  await waitFor(() => expect(klient.isFetching()).toBe(0), { timeout: 4000 });
  return result.current.map((w) => w.klucz);
}

const MAGAZYN = ["magazyn.stan", "magazyn.wydanie", "magazyn.zwroty", "magazyn.straty"];
// T58 (#205, ADR-037 pkt 1): widok poza matrycą na końcu każdej listy panelu roli.
const INSTRUKCJA_MAGAZYNU = "magazyn.instrukcja";

describe("useWidokiRoli: źródło w matrycy uprawnienia_widokow (ADR-031 pkt 5)", () => {
  test("odczyt z bazy filtruje widoki: Magazyn z wyłączonymi Stratami nie ma magazyn.straty", async () => {
    stan.wiersze = MAGAZYN.map((widok) => ({ widok, dozwolony: widok !== "magazyn.straty" }));

    expect(await widokiPo("magazyn")).toEqual(["magazyn.stan", "magazyn.wydanie", "magazyn.zwroty", INSTRUKCJA_MAGAZYNU]);
    expect(stan.zapytania).toBe(1);
  });

  test("R7: klucz z rejestru bez wiersza w bazie jest włączony dla ról panelu", async () => {
    stan.wiersze = [
      { widok: "magazyn.stan", dozwolony: true },
      { widok: "magazyn.straty", dozwolony: false },
    ];

    expect(await widokiPo("magazyn")).toEqual(["magazyn.stan", "magazyn.wydanie", "magazyn.zwroty", INSTRUKCJA_MAGAZYNU]);
  });

  test("rola bez dostępu do danych panelu nie dostaje jego widoków mimo wiersza w bazie (R4)", async () => {
    stan.wiersze = [{ widok: "produkcja.zasilenie", dozwolony: true }];

    expect(await widokiPo("produkcja")).toEqual([]);
  });

  test.each([
    ["PGRST205", "Could not find the table 'public.uprawnienia_widokow' in the schema cache"],
    ["42P01", 'relation "public.uprawnienia_widokow" does not exist'],
    ["08006", "connection failure"],
  ])("błąd odczytu %s → dzisiejsze uprawnienia z rejestru", async (code, message) => {
    stan.blad = { code, message };

    expect(await widokiPo("magazyn")).toEqual([...MAGAZYN, INSTRUKCJA_MAGAZYNU]);
  });

  test("administrator zawsze wszystkie widoki (z admin.uprawnienia), bez odczytu matrycy", async () => {
    stan.rola = "admin";
    stan.wiersze = [{ widok: "admin.pulpit", dozwolony: false }];

    expect(await widokiPo("admin")).toEqual(widokiPanelu("admin").map((w) => w.klucz));
    // T56 (#193, ADR-036 pkt 6): + admin.mapa_punktow, 18→19. T58: + admin.instrukcja, 19→20.
    expect(await widokiPo("admin")).toHaveLength(20);
    expect(stan.zapytania).toBe(0);
  });

  test("Prezes z wyłączonymi Użytkownikami nie ma admin.uprawnienia ani admin.uzytkownicy (K4)", async () => {
    stan.rola = "ceo";
    stan.wiersze = [{ widok: "admin.uzytkownicy", dozwolony: false }];

    const widoki = await widokiPo("admin");
    // T56 (#193, ADR-036 pkt 6): + admin.mapa_punktow, 16→17. T58: + admin.instrukcja, 17→18.
    expect(widoki).toHaveLength(18);
    expect(widoki).not.toContain("admin.uzytkownicy");
    expect(widoki).not.toContain("admin.uprawnienia");
  });

  test("matryca odświeża się co 60 s i przy powrocie do karty (Z7)", async () => {
    await widokiPo("magazyn");
    const zapytanie = klient.getQueryCache().getAll()[0];
    const opcje = zapytanie.options as { refetchInterval?: unknown; refetchOnWindowFocus?: unknown };
    expect(ODSWIEZANIE_MATRYCY_MS).toBe(60_000);
    expect(opcje.refetchInterval).toBe(60_000);
    expect(opcje.refetchOnWindowFocus).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------------
// ProtectedRoute z kluczem panelu (W-69/K2; ADR-031 pkt 5, 6; E-006).
// ---------------------------------------------------------------------------------------------------

/** Tabela „Trasa | Role dziś” z karty W-69 (przed N12). */
const TRASY_PRZED_N12: Record<string, UserRole[]> = {
  "/admin": ["admin", "ceo"],
  "/production": ["production_manager", "admin", "ceo"],
  "/warehouse": ["warehouse", "admin", "ceo"],
  "/pos": ["pos_leader", "admin", "ceo"],
  "/b2b": ["b2b_client", "admin", "ceo"],
  "/logistics": ["logistics", "driver", "admin", "ceo"],
};
const ROLE: UserRole[] = ["admin", "ceo", "production_manager", "warehouse", "logistics", "driver", "pos_leader", "b2b_client"];

function Adres() {
  const { pathname, search } = useLocation();
  return <output data-testid="adres">{pathname + search}</output>;
}

function renderujTrasy(adres: string) {
  const trasy = (Object.keys(PANELE) as PanelWidokow[]).map((panel) => (
    <Route
      key={panel}
      path={PANELE[panel].trasa}
      element={
        <ProtectedRoute panel={panel}>
          <p>panel {panel}</p>
        </ProtectedRoute>
      }
    />
  ));
  return render(
    <QueryClientProvider client={klient}>
      <MatrycaWidokowProvider rola={stan.rola as UserRole | null}>
        <MemoryRouter initialEntries={[adres]}>
          <Routes>
            {trasy}
            <Route path="/brak-widokow" element={<p>brak widoków</p>} />
            <Route path="/oczekiwanie" element={<p>oczekiwanie</p>} />
          </Routes>
          <Adres />
        </MemoryRouter>
      </MatrycaWidokowProvider>
    </QueryClientProvider>,
  );
}

async function adresPo(adres: string): Promise<string> {
  renderujTrasy(adres);
  await waitFor(() => expect(screen.queryByText("Ładowanie...")).toBeNull());
  return screen.getByTestId("adres").textContent ?? "";
}

describe("ProtectedRoute po kluczu panelu: te same role co tabela tras sprzed N12 (W-69/K2)", () => {
  for (const [trasa, wpuszczone] of Object.entries(TRASY_PRZED_N12)) {
    test(`${trasa}: wpuszcza ${wpuszczone.join(", ")}; inne role trafiają do swojego panelu`, async () => {
      for (const rola of ROLE) {
        stan.rola = rola;
        const { unmount } = renderujTrasy(trasa);
        await waitFor(() => expect(screen.queryByText("Ładowanie...")).toBeNull());
        const adres = new URL(screen.getByTestId("adres").textContent ?? "", "http://x").pathname;
        const oczekiwany = wpuszczone.includes(rola)
          ? trasa
          : Object.entries(TRASY_PRZED_N12).find(([, role]) => role.includes(rola))![0];
        expect(adres, `${rola} na ${trasa}`).toBe(oczekiwany);
        unmount();
        klient.clear();
      }
    });
  }

  test("konto bez roli trafia na /oczekiwanie", async () => {
    stan.rola = null;
    renderujTrasy("/warehouse");
    expect(screen.getByTestId("adres").textContent).toBe("/oczekiwanie");
  });
});

describe("ProtectedRoute z matrycą (W-69/K3, K9; R8)", () => {
  test("K3: /warehouse?widok=straty przy wyłączonych Stratach kończy się na Stanie magazynu", async () => {
    stan.wiersze = [{ widok: "magazyn.straty", dozwolony: false }];

    expect(await adresPo("/warehouse?widok=straty")).toBe("/warehouse?widok=stan");
    expect(screen.getByText("panel magazyn")).toBeInTheDocument();
  });

  test("włączony widok z linku zostaje (?widok=zwroty)", async () => {
    stan.wiersze = [{ widok: "magazyn.straty", dozwolony: false }];

    expect(await adresPo("/warehouse?widok=zwroty")).toBe("/warehouse?widok=zwroty");
  });

  test("Prezes z /admin?widok=uprawnienia trafia na pierwszy dostępny widok panelu (Pulpit)", async () => {
    stan.rola = "ceo";

    expect(await adresPo("/admin?widok=uprawnienia")).toBe("/admin?widok=pulpit");
  });

  test("Prezes z wyłączonym całym panelem admina trafia na pierwszy włączony widok w kolejności menu", async () => {
    stan.rola = "ceo";
    stan.wiersze = widokiPanelu("admin")
      .filter((w) => !w.tylkoAdministrator)
      .map((w) => ({ widok: w.klucz, dozwolony: false }));

    expect(await adresPo("/admin")).toBe("/production");
  });

  test("K9: rola bez żadnego włączonego widoku trafia na /brak-widokow", async () => {
    stan.rola = "driver";
    stan.wiersze = widokiPanelu("logistyka").map((w) => ({ widok: w.klucz, dozwolony: false }));

    expect(await adresPo("/logistics")).toBe("/brak-widokow");
  });

  test("błąd odczytu matrycy (stara baza) → dzisiejsze uprawnienia, wejście na Straty bez przekierowania", async () => {
    stan.blad = { code: "PGRST205", message: "brak tabeli" };

    expect(await adresPo("/warehouse?widok=straty")).toBe("/warehouse?widok=straty");
  });
});
