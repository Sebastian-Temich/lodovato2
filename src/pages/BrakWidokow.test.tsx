// Strona „Brak dostępnych widoków” i przekierowanie po logowaniu (issue #125, T35; W-69/K9, R8, Z8;
// ADR-031 pkt 5). Supabase i AuthContext to atrapy tego pliku; matryca roli z MatrycaWidokowProvider.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

const stan = vi.hoisted(() => ({
  rola: "driver" as string,
  wiersze: [] as { widok: string; dozwolony: boolean }[],
  zalogowany: true,
  logout: (async () => undefined) as () => Promise<void>,
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: stan.zalogowany ? { id: "u", email: "kierowca@example.com", name: "Kierowca Testowy", role: stan.rola } : null,
    isAuthenticated: stan.zalogowany,
    isLoading: false,
    logout: stan.logout,
    login: vi.fn(),
    register: vi.fn(),
    resetPassword: vi.fn(),
  }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: (_k: string, rola: string) =>
          Promise.resolve({ data: stan.wiersze.map((w) => ({ ...w, rola })), error: null }),
      }),
    }),
  },
}));

import BrakWidokow from "@/pages/BrakWidokow";
import Login from "@/pages/Login";
import PendingApproval from "@/pages/PendingApproval";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { MatrycaWidokowProvider } from "@/hooks/useUprawnieniaWidokow";
import { widokiPanelu, wMatrycy } from "@/lib/widoki";
import type { UserRole } from "@/types/auth";

const TEKST = "Brak dostępnych widoków. Skontaktuj się z administratorem.";

function Adres() {
  const { pathname, search } = useLocation();
  return <output data-testid="adres">{pathname + search}</output>;
}

function renderuj(adres: string) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={klient}>
      <MatrycaWidokowProvider rola={stan.rola as UserRole}>
        <MemoryRouter initialEntries={[adres]}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/brak-widokow" element={<BrakWidokow />} />
            <Route
              path="/logistics"
              element={
                <ProtectedRoute panel="logistyka">
                  <p>panel logistyki</p>
                </ProtectedRoute>
              }
            />
          </Routes>
          <Adres />
        </MemoryRouter>
      </MatrycaWidokowProvider>
    </QueryClientProvider>,
  );
}

const wszystkieWylaczone = () => widokiPanelu("logistyka").map((w) => ({ widok: w.klucz, dozwolony: false }));

beforeEach(() => {
  stan.rola = "driver";
  stan.wiersze = [];
  stan.zalogowany = true;
  // Jak AuthContext.logout: po wylogowaniu brak użytkownika.
  stan.logout = vi.fn(async () => {
    stan.zalogowany = false;
  });
});

describe("W-69/K9: rola bez włączonych widoków", () => {
  test("po zalogowaniu (Login) rola bez widoków trafia na stronę „Brak dostępnych widoków” z „Wyloguj”", async () => {
    stan.wiersze = wszystkieWylaczone();
    renderuj("/login");

    expect(await screen.findByText(TEKST)).toBeInTheDocument();
    expect(screen.getByTestId("adres").textContent).toBe("/brak-widokow");
    expect(screen.getByRole("button", { name: "Wyloguj" })).toBeInTheDocument();
  });

  test("wejście linkiem na panel roli bez widoków kończy się na tej stronie", async () => {
    stan.wiersze = wszystkieWylaczone();
    renderuj("/logistics");

    expect(await screen.findByText(TEKST)).toBeInTheDocument();
    expect(screen.queryByText("panel logistyki")).toBeNull();
  });

  test("„Wyloguj” woła wylogowanie i prowadzi na /login", async () => {
    stan.wiersze = wszystkieWylaczone();
    renderuj("/brak-widokow");
    await screen.findByText(TEKST);

    fireEvent.click(screen.getByRole("button", { name: "Wyloguj" }));

    await waitFor(() => expect(stan.logout).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId("adres").textContent).toBe("/login"));
  });

  // Issue #263 (T78; W-94 Z5): rola bez widoków zmienia hasło, konto bez roli (/oczekiwanie) nie.
  test("W-94/K1: dokładnie jeden „Zmień hasło” obok „Wyloguj”, otwiera okno", async () => {
    stan.wiersze = wszystkieWylaczone();
    renderuj("/brak-widokow");
    await screen.findByText(TEKST);

    const przycisk = screen.getByRole("button", { name: "Zmień hasło" });
    expect(przycisk.nextElementSibling).toBe(screen.getByRole("button", { name: "Wyloguj" }));
    fireEvent.click(przycisk);
    expect(screen.getByRole("dialog", { name: "Zmień hasło" })).toBeInTheDocument();
  });

  test("W-94/K1: /oczekiwanie ma „Wyloguj”, ale nie ma „Zmień hasło”", () => {
    stan.rola = ""; // konto bez roli
    render(
      <MemoryRouter>
        <PendingApproval />
      </MemoryRouter>,
    );
    expect(screen.getByRole("button", { name: /wyloguj/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /zmień hasło/i })).toBeNull();
  });
});

// T58 (#205, W-82/K5, ADR-037 pkt 5): „Instrukcja” (pozaMatryca) nie liczy się jako dostępny widok.
describe("W-82/K5: „Instrukcja” poza matrycą a „Brak dostępnych widoków”", () => {
  /** Wiersze matrycy tylko dla widoków matrycy (w bazie nie ma par *.instrukcja). */
  const matrycaWylaczona = () => widokiPanelu("logistyka").filter(wMatrycy).map((w) => ({ widok: w.klucz, dozwolony: false }));

  test("matryca wyłącza wszystkie widoki roli: po logowaniu „Brak dostępnych widoków”, nie sama „Instrukcja”", async () => {
    stan.wiersze = matrycaWylaczona();
    renderuj("/login");

    expect(await screen.findByText(TEKST)).toBeInTheDocument();
    expect(screen.getByTestId("adres").textContent).toBe("/brak-widokow");
  });

  test("link /logistics?widok=instrukcja przy matrycy bez widoków roli kończy się na „Brak dostępnych widoków”", async () => {
    stan.wiersze = matrycaWylaczona();
    renderuj("/logistics?widok=instrukcja");

    expect(await screen.findByText(TEKST)).toBeInTheDocument();
    expect(screen.queryByText("panel logistyki")).toBeNull();
  });

  test("rola z jednym widokiem (Trasy): po logowaniu trasa panelu, bez ?widok=instrukcja; ?widok=instrukcja wpuszcza do panelu", async () => {
    stan.wiersze = matrycaWylaczona().map((w) => (w.widok === "logistyka.trasy" ? { ...w, dozwolony: true } : w));
    const { unmount } = renderuj("/login");

    expect(await screen.findByText("panel logistyki")).toBeInTheDocument();
    expect(screen.getByTestId("adres").textContent).toBe("/logistics");
    unmount();

    renderuj("/logistics?widok=instrukcja");
    expect(await screen.findByText("panel logistyki")).toBeInTheDocument();
    expect(screen.getByTestId("adres").textContent).toBe("/logistics?widok=instrukcja");
  });
});

describe("R8: przekierowanie po logowaniu na pierwszy włączony widok roli", () => {
  test("matryca domyślna: Kierowca z /login trafia na /logistics", async () => {
    renderuj("/login");

    expect(await screen.findByText("panel logistyki")).toBeInTheDocument();
    expect(screen.getByTestId("adres").textContent).toBe("/logistics");
  });

  test("rola z widokami na /brak-widokow wraca na swój pierwszy widok", async () => {
    stan.wiersze = [{ widok: "logistyka.pulpit", dozwolony: false }];
    renderuj("/brak-widokow");

    expect(await screen.findByText("panel logistyki")).toBeInTheDocument();
  });
});
