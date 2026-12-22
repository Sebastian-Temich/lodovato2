// „Oczekiwanie na rolę” bez wzmianki o rejestracji (issue #262, T77; W-92/K6, R5).
import { expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u-1", email: "jan@example.com", name: "Jan Testowy", role: null, hasloTymczasowe: false },
    isAuthenticated: true,
    isLoading: false,
    logout: vi.fn(),
    refreshUser: vi.fn(),
  }),
}));

import PendingApproval from "./PendingApproval";

test("W-92/K6: konto bez roli widzi tekst z R5, bez wzmianki o rejestracji", () => {
  const { container } = render(
    <MemoryRouter>
      <PendingApproval />
    </MemoryRouter>,
  );
  expect(screen.getByText("Oczekiwanie na nadanie roli")).toBeInTheDocument();
  expect(screen.getByText("Twoje konto nie ma jeszcze roli. Skontaktuj się z administratorem.")).toBeInTheDocument();
  expect(container).not.toHaveTextContent(/rejestracj/i);
});
