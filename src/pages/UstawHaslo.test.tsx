// „Ustaw własne hasło” (issue #262, T77; W-93/K3, K4, W-96, stany ekranu z karty W-93).
// Prawdziwe App i AuthContext; atrapy: klient Supabase (edge function konto-haslo) i panel magazynu.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

const s = vi.hoisted(() => ({
  sesja: null as null | object,
  tymczasowe: true,
  invoke: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
      getSession: async () => ({ data: { session: s.sesja } }),
      signInWithPassword: s.signIn,
      signOut: s.signOut,
    },
    functions: { invoke: s.invoke },
    rpc: () => ({ single: async () => ({ data: { haslo_tymczasowe: s.tymczasowe, token_aktualny: true }, error: null }) }),
    from: (tabela: string) => ({
      select: () => ({
        eq: () =>
          Object.assign(Promise.resolve({ data: [], error: null }), {
            // Jak w bazie: konto z hasłem tymczasowym nie widzi swojej roli ani profilu.
            maybeSingle: async () => ({
              data: s.tymczasowe ? null : tabela === "user_roles" ? { role: "warehouse" } : { name: "Jan", email: "jan@example.com" },
              error: null,
            }),
          }),
      }),
    }),
  },
}));

vi.mock("@/pages/AdminDashboard", () => ({ default: () => null }));
vi.mock("@/pages/ProductionDashboard", () => ({ default: () => null }));
vi.mock("@/pages/WarehouseDashboard", () => ({ default: () => <p>panel magazynu</p> }));
vi.mock("@/pages/POSDashboard", () => ({ default: () => null }));
vi.mock("@/pages/B2BDashboard", () => ({ default: () => null }));
vi.mock("@/pages/LogisticsDashboard", () => ({ default: () => null }));

import App from "@/App";

const ZASADA = "Hasło musi mieć co najmniej 8 znaków, literę i cyfrę";
const BLAD = "Nie udało się ustawić hasła. Spróbuj ponownie.";
const DOBRE = "wlasne-haslo-1";
const sesja = (token: string) => ({ access_token: token, user: { id: "u-1", email: "jan@example.com", user_metadata: {} } });
const bladHttp = (status: number, tresc: string) => ({
  data: null,
  error: Object.assign(new Error("non-2xx"), { context: new Response(tresc, { status }) }),
});

beforeEach(() => {
  s.sesja = sesja("tymczasowy");
  s.tymczasowe = true;
  s.invoke.mockReset().mockImplementation(async () => {
    s.tymczasowe = false;
    return { data: { success: true }, error: null };
  });
  s.signIn.mockReset().mockImplementation(async () => {
    s.sesja = sesja("nowy");
    return { data: { session: s.sesja }, error: null };
  });
  s.signOut.mockReset().mockResolvedValue({ error: null });
});

const pole = () => screen.getByLabelText<HTMLInputElement>("Nowe hasło");
const powtorz = () => screen.getByLabelText<HTMLInputElement>("Powtórz nowe hasło");

async function otworz() {
  window.history.pushState({}, "", "/ustaw-haslo");
  render(<App />);
  await screen.findByRole("heading", { name: "Ustaw własne hasło" });
}

function zapisz(haslo: string, drugie = haslo) {
  fireEvent.change(pole(), { target: { value: haslo } });
  fireEvent.change(powtorz(), { target: { value: drugie } });
  fireEvent.click(screen.getByRole("button", { name: "Ustaw hasło" }));
}

describe("formularz", () => {
  test("puste pola, opis zasady przy polu i przycisk pokazania hasła z etykietą", async () => {
    await otworz();
    expect(pole()).toHaveValue("");
    expect(pole()).toHaveAccessibleDescription("Co najmniej 8 znaków, w tym litera i cyfra");
    expect(pole().type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Pokaż hasło" }));
    expect(pole().type).toBe("text");
    expect(powtorz().type).toBe("text");
    expect(screen.getByRole("button", { name: "Ukryj hasło" })).toBeInTheDocument();
  });

  test.each(["", "abcde12", "abcdefgh", "12345678", `${"a".repeat(72)}1`])(
    "W-93/K3, W-96: hasło „%s” odrzucone przy polu, bez wywołania serwera",
    async (haslo) => {
      await otworz();
      zapisz(haslo);
      expect(pole()).toHaveAccessibleDescription(ZASADA);
      expect(pole()).toBeInvalid();
      expect(s.invoke).not.toHaveBeenCalled();
    },
  );

  test("W-93/K3: różne hasła: „Hasła nie są takie same” przy drugim polu, bez wywołania serwera", async () => {
    await otworz();
    zapisz(DOBRE, `${DOBRE}x`);
    expect(powtorz()).toHaveAccessibleDescription("Hasła nie są takie same");
    expect(s.invoke).not.toHaveBeenCalled();
  });
});

describe("zapis", () => {
  test("W-93/K4: jedno żądanie, „Ustawiam…”, ponowne logowanie nowym hasłem, komunikat i panel roli", async () => {
    let zakoncz!: () => void;
    s.invoke.mockImplementation(
      () =>
        new Promise((gotowe) => {
          zakoncz = () => {
            s.tymczasowe = false;
            gotowe({ data: { success: true }, error: null });
          };
        }),
    );
    await otworz();
    zapisz(DOBRE);
    const przycisk = await screen.findByRole("button", { name: "Ustawiam…" });
    expect(przycisk).toBeDisabled();
    fireEvent.submit(przycisk.closest("form")!);
    await waitFor(() => expect(zakoncz).toBeDefined());
    expect(s.invoke).toHaveBeenCalledExactlyOnceWith("konto-haslo", { body: { noweHaslo: DOBRE }, timeout: 10_000 });

    await act(async () => zakoncz());
    expect(await screen.findByText("panel magazynu")).toBeInTheDocument();
    expect(await screen.findByText("Hasło ustawione")).toBeInTheDocument();
    expect(s.signIn).toHaveBeenCalledExactlyOnceWith({ email: "jan@example.com", password: DOBRE });
    expect(window.location.pathname).toBe("/warehouse");
  });

  test.each([
    ["równe tymczasowemu", () => bladHttp(400, '{"error":"Nowe hasło musi być inne niż tymczasowe"}'), "Nowe hasło musi być inne niż tymczasowe"],
    ["500", () => bladHttp(500, JSON.stringify({ error: BLAD })), BLAD],
    ["500 z innym tekstem serwera", () => bladHttp(500, '{"error":"Błąd serwera"}'), BLAD],
    ["odpowiedź bramki bez JSON", () => bladHttp(502, "<html>"), BLAD],
    ["brak odpowiedzi albo limit czasu", () => ({ data: null, error: new Error("Failed to send a request") }), BLAD],
  ])("W-93/K3: %s: komunikat z karty, zostaje na ekranie bez logowania", async (_opis, wynik, komunikat) => {
    s.invoke.mockImplementation(async () => wynik());
    await otworz();
    zapisz(DOBRE);
    expect(await screen.findByRole("alert")).toHaveTextContent(komunikat);
    expect(s.signIn).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Ustaw hasło" })).toBeEnabled();
    expect(pole()).toHaveValue(DOBRE);
  });

  test("401 (stary token): wylogowanie tego urządzenia i ekran logowania", async () => {
    s.invoke.mockImplementation(async () => bladHttp(401, '{"error":"Sesja wygasła. Zaloguj się ponownie."}'));
    await otworz();
    zapisz(DOBRE);
    expect(await screen.findByRole("button", { name: "ZALOGUJ SIĘ" })).toBeInTheDocument();
    expect(s.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  test("czesciowo, a konto dalej tymczasowe: błąd na ekranie, bez „Hasło ustawione”", async () => {
    s.invoke.mockImplementation(async () => ({ data: { success: true, czesciowo: true }, error: null }));
    await otworz();
    zapisz(DOBRE);
    expect(await screen.findByRole("alert")).toHaveTextContent(BLAD);
    expect(screen.queryByText("Hasło ustawione")).not.toBeInTheDocument();
    expect(window.location.pathname).toBe("/ustaw-haslo");
  });

  test("hasło ustawione, ale ponowne logowanie nieudane: ekran logowania", async () => {
    s.signIn.mockResolvedValue({ data: { session: null }, error: { message: "sieć" } });
    await otworz();
    zapisz(DOBRE);
    expect(await screen.findByRole("button", { name: "ZALOGUJ SIĘ" })).toBeInTheDocument();
    expect(await screen.findByText("Hasło ustawione")).toBeInTheDocument();
  });
});
