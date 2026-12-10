// Ekran awarii w układach paneli i na poziomie aplikacji (issue #181, pkt 2): awaria widoku nie zostawia
// pustego ekranu. W układzie paneli menu zostaje, a wybór innego widoku zdejmuje ekran awarii.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));
vi.mock("@/hooks/useOdswiezanieNaZywo", () => ({ useOdswiezanieNaZywo: () => {} }));
vi.mock("@/contexts/AuthContext", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useAuth: () => ({
    user: { id: "u", email: "u@example.com", name: "Użytkownik Testowy", role: "admin" },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/hooks/useUprawnieniaWidokow", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  MatrycaWidokowProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
// Strona logowania (cel przekierowania z „/”) pada przy renderze: granica na poziomie aplikacji.
vi.mock("@/pages/Login", () => ({
  default: function Login(): never {
    throw new Error("awaria strony logowania");
  },
}));

import App from "@/App";
import { widokiPanelu } from "@/lib/widoki";
import { UkladBiurowy } from "@/components/uklad/UkladBiurowy";
import { UkladDotykowy } from "@/components/uklad/UkladDotykowy";

function Wybuch(): never {
  throw new Error("awaria widoku");
}

describe("granica błędów w układach i aplikacji (#181)", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  test("UkladBiurowy: awaria widoku daje „Coś poszło nie tak”, a menu panelu zostaje", () => {
    const widoki = widokiPanelu("produkcja");
    render(
      <MemoryRouter>
        <UkladBiurowy widoki={widoki} aktywny={widoki[0].klucz} onWybierz={() => {}}>
          <Wybuch />
        </UkladBiurowy>
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Coś poszło nie tak" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Odśwież stronę" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument();
  });

  test("UkladBiurowy: wybór innego widoku po awarii pokazuje nowy widok", () => {
    const widoki = widokiPanelu("produkcja");
    const { rerender } = render(
      <MemoryRouter>
        <UkladBiurowy widoki={widoki} aktywny={widoki[0].klucz} onWybierz={() => {}}>
          <Wybuch />
        </UkladBiurowy>
      </MemoryRouter>,
    );
    rerender(
      <MemoryRouter>
        <UkladBiurowy widoki={widoki} aktywny={widoki[1].klucz} onWybierz={() => {}}>
          <p>Drugi widok</p>
        </UkladBiurowy>
      </MemoryRouter>,
    );
    expect(screen.getByText("Drugi widok")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Coś poszło nie tak" })).not.toBeInTheDocument();
  });

  test("UkladDotykowy: awaria widoku daje „Coś poszło nie tak”, a nawigacja panelu zostaje", () => {
    const widoki = widokiPanelu("pos");
    render(
      <MemoryRouter>
        <UkladDotykowy widoki={widoki} aktywny={widoki[0].klucz} onWybierz={() => {}}>
          <Wybuch />
        </UkladDotykowy>
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Coś poszło nie tak" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Nawigacja panelu" })).toBeInTheDocument();
  });

  test("App: awaria strony poza panelami daje „Coś poszło nie tak” z „Odśwież stronę”", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Coś poszło nie tak" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Odśwież stronę" })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("awaria strony logowania");
  });
});
