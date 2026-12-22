// „Resetuj Hasło” z „Użytkowników” (issue #261, T76; W-93/K8, W-96, stany okna z karty W-93).
// Okno otwierane z UsersList przyciskiem „Resetuj”; atrapa edge function admin-users.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { hasloZgodne } from "@/lib/haslo";

const invoke = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { access_token: "atrapa" } } }) },
    functions: { invoke },
  },
}));

import { UsersList } from "./UsersList";

const ZASADA = "Hasło musi mieć co najmniej 8 znaków, literę i cyfrę";
const SUKCES = "Hasło tymczasowe nadane. Przekaż je pracownikowi: przy logowaniu ustawi własne.";
const CZESCIOWO =
  "Hasło tymczasowe nadane, ale nie udało się wylogować pracownika na jego urządzeniach. Do czasu zmiany hasła i tak nie zobaczy danych.";
const BLAD = "Nie udało się zresetować hasła. Spróbuj ponownie.";
const DOBRE = "tymczasowe1";
const PRACOWNIK = { userId: "u-1", name: "Pracownik Testowy", email: "pracownik@example.com", role: "driver", createdAt: "" };

let odpowiedz: () => Promise<unknown>;
const wywolaniaResetu = () => invoke.mock.calls.filter(([, o]) => o.body.action === "reset_password");
const bladHttp = (status: number, tresc: string) => ({
  data: null,
  error: Object.assign(new Error("non-2xx"), { context: new Response(tresc, { status }) }),
});

beforeEach(() => {
  invoke.mockReset();
  odpowiedz = async () => ({ data: { success: true }, error: null });
  invoke.mockImplementation((_nazwa: string, o: { body: { action: string } }) =>
    o.body.action === "reset_password" ? odpowiedz() : Promise.resolve({ data: { users: [PRACOWNIK] }, error: null }),
  );
});

async function otworz() {
  render(<UsersList />);
  fireEvent.click(await screen.findByRole("button", { name: "Resetuj" }));
  return screen.findByRole("dialog");
}

const pole = (okno: HTMLElement) => within(okno).getByLabelText<HTMLInputElement>("Hasło tymczasowe");

function zapisz(okno: HTMLElement, haslo: string) {
  fireEvent.change(pole(okno), { target: { value: haslo } });
  fireEvent.click(within(okno).getByRole("button", { name: "Zapisz" }));
}

describe("okno „Resetuj Hasło”", () => {
  test("W-92/K4: puste pole z opisem zasady, „Wygeneruj” wpisuje widoczne hasło zgodne z zasadą", async () => {
    const okno = await otworz();
    expect(pole(okno).value).toBe("");
    expect(pole(okno)).toHaveAccessibleDescription("Co najmniej 8 znaków, w tym litera i cyfra");
    fireEvent.click(within(okno).getByRole("button", { name: "Wygeneruj" }));
    expect(pole(okno).type).toBe("text");
    expect(hasloZgodne(pole(okno).value)).toBe(true);
  });

  test.each(["", "abcde12", "abcdefgh", "12345678"])(
    "W-96: hasło „%s” odrzucone przy polu, bez wywołania serwera",
    async (haslo) => {
      const okno = await otworz();
      zapisz(okno, haslo);
      expect(pole(okno)).toHaveAccessibleDescription(ZASADA);
      expect(pole(okno)).toBeInvalid();
      expect(wywolaniaResetu()).toHaveLength(0);
    },
  );

  test("w trakcie „Resetuję…” zablokowany; sukces w oknie, hasło widoczne do zamknięcia i nie wraca później", async () => {
    let zakoncz!: (w: unknown) => void;
    odpowiedz = () => new Promise((gotowe) => (zakoncz = gotowe));
    const okno = await otworz();
    zapisz(okno, DOBRE);

    const przycisk = within(okno).getByRole("button", { name: "Resetuję…" });
    expect(przycisk).toBeDisabled();
    fireEvent.click(przycisk);
    fireEvent.keyDown(okno, { key: "Escape" });
    await waitFor(() => expect(wywolaniaResetu()).toHaveLength(1));
    expect(wywolaniaResetu()[0][1]).toEqual({
      body: { action: "reset_password", userId: "u-1", newPassword: DOBRE },
      timeout: 10_000,
    });

    await act(async () => zakoncz({ data: { success: true }, error: null }));
    expect(within(okno).getByRole("status")).toHaveTextContent(SUKCES);
    expect(pole(okno)).toHaveValue(DOBRE);
    expect(pole(okno)).toHaveAttribute("readonly");
    expect(within(okno).queryByRole("button", { name: "Zapisz" })).not.toBeInTheDocument();

    fireEvent.click(within(okno).getByRole("button", { name: "Zamknij" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Resetuj" }));
    const ponownie = await screen.findByRole("dialog");
    expect(pole(ponownie)).toHaveValue("");
    expect(within(ponownie).queryByText(SUKCES)).not.toBeInTheDocument();
  });

  test("W-93/K8: wylogowanie sesji się nie udało: częściowy sukces z karty", async () => {
    odpowiedz = async () => ({ data: { success: true, czesciowo: true }, error: null });
    const okno = await otworz();
    zapisz(okno, DOBRE);
    expect(await within(okno).findByText(CZESCIOWO)).toBeInTheDocument();
    expect(within(okno).queryByText(SUKCES)).not.toBeInTheDocument();
  });

  test.each([
    ["500 z admin-users", () => bladHttp(500, JSON.stringify({ error: BLAD })), BLAD],
    ["brak odpowiedzi albo limit czasu", () => ({ data: null, error: new Error("Failed to send a request") }), BLAD],
    ["odpowiedź bramki bez JSON", () => bladHttp(502, "<html>"), BLAD],
    [
      "403: odmowa jak dziś",
      () => bladHttp(403, JSON.stringify({ error: "Brak uprawnień administratora" })),
      "Brak uprawnień administratora",
    ],
  ])("W-93/K8: %s: błąd w oknie, można ponowić z tym samym hasłem", async (_opis, wynik, komunikat) => {
    odpowiedz = async () => wynik();
    const okno = await otworz();
    zapisz(okno, DOBRE);
    expect(await within(okno).findByRole("alert")).toHaveTextContent(komunikat);
    expect(pole(okno)).toHaveValue(DOBRE);

    odpowiedz = async () => ({ data: { success: true }, error: null });
    fireEvent.click(within(okno).getByRole("button", { name: "Zapisz" }));
    expect(await within(okno).findByText(SUKCES)).toBeInTheDocument();
    expect(within(okno).queryByRole("alert")).not.toBeInTheDocument();
  });
});
