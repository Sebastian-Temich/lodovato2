// Ekran logowania bez rejestracji i „Zapomniałeś hasła?” bez e-maila (issue #262, T77; W-92/K1, W-95/K1, K2).
// Prawdziwy AuthContext, atrapa klienta Supabase z licznikiem wywołań Auth.
import { beforeEach, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const auth = vi.hoisted(() => ({
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
  getSession: async () => ({ data: { session: null } }),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
}));
const invoke = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth, functions: { invoke } } }));

import { AuthProvider } from "@/contexts/AuthContext";
import Login from "./Login";

const INFORMACJA =
  "Hasło ustawi Ci administrator. Skontaktuj się z nim: nada Ci hasło tymczasowe, a po zalogowaniu ustawisz własne.";

beforeEach(() => {
  vi.clearAllMocks();
  render(
    <MemoryRouter>
      <AuthProvider>
        <Login />
      </AuthProvider>
    </MemoryRouter>,
  );
});

test("W-92/K1: pola adresu i hasła, bez „Zarejestruj się” i formularza rejestracji", () => {
  expect(screen.getByLabelText("Adres Email")).toBeInTheDocument();
  expect(screen.getByLabelText("Hasło")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "ZALOGUJ SIĘ" })).toBeInTheDocument();
  expect(screen.queryByText(/zarejestruj|rejestracj|nie masz konta/i)).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/imię|powtórz/i)).not.toBeInTheDocument();
});

test("W-95/K1, K2: informacja z karty bez pól i bez wywołania serwera; „Wróć do logowania” wraca do formularza", () => {
  fireEvent.change(screen.getByLabelText("Adres Email"), { target: { value: "jan@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Zapomniałeś hasła?" }));

  expect(screen.getByText(INFORMACJA)).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Hasło")).not.toBeInTheDocument();
  const wroc = screen.getByRole("button", { name: "Wróć do logowania" });
  expect(wroc).toHaveFocus();
  fireEvent.click(wroc);

  expect(screen.getByRole("button", { name: "ZALOGUJ SIĘ" })).toBeInTheDocument();
  expect(screen.queryByText(INFORMACJA)).not.toBeInTheDocument();
  for (const wywolanie of [auth.resetPasswordForEmail, auth.signUp, auth.signInWithPassword, invoke]) {
    expect(wywolanie).not.toHaveBeenCalled();
  }
});
