// Okno „Zmień hasło” (issue #263, T78; W-94/K2, K3, W-96, stany ekranu z karty W-94).
// Prawdziwy AuthContext (żądanie do konto-haslo i ponowne logowanie); atrapy: klient Supabase i toast.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

const s = vi.hoisted(() => ({
  invoke: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
}));

vi.mock("sonner", () => ({ toast: s.toast }));
vi.mock("@/integrations/supabase/client", () => {
  const sesja = { access_token: "t", user: { id: "u-1", email: "jan@example.com", user_metadata: {} } };
  s.signIn.mockResolvedValue({ data: { session: sesja }, error: null });
  return {
    supabase: {
      auth: {
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
        getSession: async () => ({ data: { session: sesja } }),
        signInWithPassword: s.signIn,
        signOut: s.signOut,
      },
      functions: { invoke: s.invoke },
      rpc: () => ({ single: async () => ({ data: { haslo_tymczasowe: false, token_aktualny: true }, error: null }) }),
      from: (tabela: string) => ({
        select: () => ({
          eq: () =>
            Object.assign(Promise.resolve({ data: [], error: null }), {
              maybeSingle: async () => ({
                data: tabela === "user_roles" ? { role: "warehouse" } : { name: "Jan", email: "jan@example.com" },
                error: null,
              }),
            }),
        }),
      }),
    },
  };
});

import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ZmianaHasla } from "./ZmianaHasla";

const OPIS = "Co najmniej 8 znaków, w tym litera i cyfra";
const ZASADA = "Hasło musi mieć co najmniej 8 znaków, literę i cyfrę";
const ZLE_OBECNE = "Obecne hasło jest nieprawidłowe";
const TO_SAMO = "Nowe hasło musi być inne niż obecne";
const BLAD = "Nie udało się zmienić hasła. Spróbuj ponownie.";
const OBECNE = "obecne-haslo-1";
const NOWE = "nowe-haslo-2";

const bladHttp = (status: number, tresc: string) => ({
  data: null,
  error: Object.assign(new Error("non-2xx"), { context: new Response(tresc, { status }) }),
});

/** Jak nagłówek panelu: przycisk jest tylko u zalogowanego. */
function Naglowek() {
  const { user } = useAuth();
  return user ? (
    <ZmianaHasla>
      <button type="button">Zmień hasło</button>
    </ZmianaHasla>
  ) : (
    <p>wylogowany</p>
  );
}

beforeEach(() => {
  s.invoke.mockReset().mockResolvedValue({ data: { success: true }, error: null });
  s.signIn.mockClear();
  s.signOut.mockReset().mockResolvedValue({ error: null });
  for (const f of Object.values(s.toast)) f.mockReset();
});

const okno = () => screen.queryByRole("dialog", { name: "Zmień hasło" });
const obecne = () => screen.getByLabelText<HTMLInputElement>("Obecne hasło");
const nowe = () => screen.getByLabelText<HTMLInputElement>("Nowe hasło");
const powtorz = () => screen.getByLabelText<HTMLInputElement>("Powtórz nowe hasło");
const zapiszPrzycisk = () => screen.getByRole("button", { name: "Zmień hasło" });

async function otworz() {
  const wynik = render(
    <AuthProvider>
      <Naglowek />
    </AuthProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Zmień hasło" }));
  expect(okno()).toBeInTheDocument();
  return wynik;
}

function zapisz(o = OBECNE, n = NOWE, p = n) {
  fireEvent.change(obecne(), { target: { value: o } });
  fireEvent.change(nowe(), { target: { value: n } });
  fireEvent.change(powtorz(), { target: { value: p } });
  fireEvent.click(zapiszPrzycisk());
}

/** Żądanie, które kończy dopiero test. */
function wstrzymaj() {
  let zakoncz!: (wynik: unknown) => void;
  s.invoke.mockImplementation(() => new Promise((gotowe) => (zakoncz = gotowe)));
  return (wynik: unknown) => act(async () => zakoncz(wynik));
}

describe("okno i dostępność", () => {
  test("puste pola typu hasło, opis zasady przy nowym haśle, fokus na pierwszym polu", async () => {
    await otworz();
    for (const pole of [obecne(), nowe(), powtorz()]) {
      expect(pole).toHaveValue("");
      expect(pole.type).toBe("password");
    }
    expect(nowe()).toHaveAccessibleDescription(OPIS);
    await waitFor(() => expect(obecne()).toHaveFocus());
  });

  test.each([
    ["Anuluj", () => fireEvent.click(screen.getByRole("button", { name: "Anuluj" }))],
    ["Escape", () => fireEvent.keyDown(okno()!, { key: "Escape" })],
  ])("%s zamyka okno bez żądania, a hasła nie zostają w polach", async (_opis, zamknij) => {
    await otworz();
    fireEvent.change(obecne(), { target: { value: OBECNE } });
    zamknij();
    await waitFor(() => expect(okno()).toBeNull());
    fireEvent.click(zapiszPrzycisk());
    expect(obecne()).toHaveValue("");
    expect(s.invoke).not.toHaveBeenCalled();
  });
});

describe("W-94/K2, W-96: błąd w danych, hasło bez zmian", () => {
  test.each([
    ["puste obecne", "", NOWE, NOWE, obecne, ZLE_OBECNE],
    ["nowe bez cyfry", OBECNE, "abcdefgh", "abcdefgh", nowe, ZASADA],
    ["nowe za krótkie", OBECNE, "abcde12", "abcde12", nowe, ZASADA],
    ["nowe równe obecnemu", OBECNE, OBECNE, OBECNE, nowe, TO_SAMO],
    ["różne pola", OBECNE, NOWE, `${NOWE}x`, powtorz, "Hasła nie są takie same"],
  ])("%s: komunikat przy polu, bez wywołania serwera", async (_opis, o, n, p, pole, komunikat) => {
    await otworz();
    zapisz(o, n, p);
    expect(pole()).toHaveAccessibleDescription(komunikat);
    expect(pole()).toBeInvalid();
    expect(s.invoke).not.toHaveBeenCalled();
  });

  test.each([
    ["złe obecne hasło", ZLE_OBECNE, obecne],
    ["zasada", ZASADA, nowe],
    ["to samo hasło", TO_SAMO, nowe],
  ])("odmowa serwera (%s): komunikat przy polu, okno zostaje", async (_opis, komunikat, pole) => {
    s.invoke.mockResolvedValue(bladHttp(400, JSON.stringify({ error: komunikat })));
    await otworz();
    zapisz();
    await waitFor(() => expect(pole()).toHaveAccessibleDescription(komunikat));
    expect(pole()).toBeInvalid();
    expect(zapiszPrzycisk()).toBeEnabled();
    expect(s.signIn).not.toHaveBeenCalled();
    expect(s.toast.success).not.toHaveBeenCalled();
  });
});

describe("zapis", () => {
  test("W-94/K3: jedno żądanie z obecnym hasłem, „Zmieniam…”, ponowne logowanie, komunikat i zamknięte okno", async () => {
    const zakoncz = wstrzymaj();
    await otworz();
    zapisz();
    const przycisk = await screen.findByRole("button", { name: "Zmieniam…" });
    expect(przycisk).toBeDisabled();
    fireEvent.submit(przycisk.closest("form")!);
    await waitFor(() => expect(s.invoke).toHaveBeenCalled());
    expect(s.invoke).toHaveBeenCalledExactlyOnceWith("konto-haslo", {
      body: { noweHaslo: NOWE, obecneHaslo: OBECNE },
      timeout: 10_000,
    });

    await zakoncz({ data: { success: true }, error: null });
    await waitFor(() => expect(okno()).toBeNull());
    expect(s.toast.success).toHaveBeenCalledExactlyOnceWith("Hasło zmienione");
    expect(s.signIn).toHaveBeenCalledExactlyOnceWith({ email: "jan@example.com", password: NOWE });
    expect(screen.getByRole("button", { name: "Zmień hasło" })).toBeInTheDocument();
  });

  test("częściowy sukces: tekst z karty, okno zamknięte", async () => {
    s.invoke.mockResolvedValue({ data: { success: true, czesciowo: true }, error: null });
    await otworz();
    zapisz();
    await waitFor(() => expect(okno()).toBeNull());
    expect(s.toast.warning).toHaveBeenCalledExactlyOnceWith(
      "Hasło zmienione. Nie udało się wylogować innych urządzeń: wyloguj się na nich ręcznie.",
    );
    expect(s.toast.success).not.toHaveBeenCalled();
  });

  test.each([
    ["500", () => bladHttp(500, '{"error":"Błąd serwera"}'), BLAD],
    ["brak odpowiedzi albo limit czasu", () => ({ data: null, error: new Error("Failed to send a request") }), BLAD],
    [
      "429",
      () => bladHttp(429, '{"error":"Za dużo prób. Spróbuj ponownie za kilka minut."}'),
      "Za dużo prób. Spróbuj ponownie za kilka minut.",
    ],
  ])("%s: komunikat w oknie, można ponowić", async (_opis, wynik, komunikat) => {
    s.invoke.mockImplementation(async () => wynik());
    await otworz();
    zapisz();
    expect(await screen.findByRole("alert")).toHaveTextContent(komunikat);
    expect(zapiszPrzycisk()).toBeEnabled();
    expect(obecne()).toHaveValue(OBECNE);
  });

  test("wyjątek klienta: komunikat błędu, przycisk odblokowany", async () => {
    s.invoke.mockRejectedValue(new Error("wyjątek"));
    await otworz();
    zapisz();
    expect(await screen.findByRole("alert")).toHaveTextContent(BLAD);
    expect(zapiszPrzycisk()).toBeEnabled();
  });

  test("401 (stary token): wylogowanie tego urządzenia, a powód zostaje w komunikacie poza oknem", async () => {
    s.invoke.mockResolvedValue(bladHttp(401, '{"error":"Sesja wygasła. Zaloguj się ponownie."}'));
    await otworz();
    zapisz();
    expect(await screen.findByText("wylogowany")).toBeInTheDocument();
    expect(s.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(s.toast.error).toHaveBeenCalledExactlyOnceWith("Sesja wygasła. Zaloguj się ponownie.");
  });
});

describe("zamknięcie okna w trakcie zapisu: wynik w komunikacie po zakończeniu", () => {
  test("sukces", async () => {
    const zakoncz = wstrzymaj();
    await otworz();
    zapisz();
    await waitFor(() => expect(s.invoke).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Anuluj" }));
    await waitFor(() => expect(okno()).toBeNull());
    await zakoncz({ data: { success: true }, error: null });
    await waitFor(() => expect(s.toast.success).toHaveBeenCalledExactlyOnceWith("Hasło zmienione"));
  });

  test("błąd; ponownie otwarte okno w trakcie zapisu ma zablokowany przycisk", async () => {
    const zakoncz = wstrzymaj();
    await otworz();
    zapisz();
    await waitFor(() => expect(s.invoke).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Anuluj" }));
    await waitFor(() => expect(okno()).toBeNull());
    fireEvent.click(zapiszPrzycisk());
    expect(screen.getByRole("button", { name: "Zmieniam…" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Anuluj" }));
    await zakoncz(bladHttp(400, JSON.stringify({ error: ZLE_OBECNE })));
    await waitFor(() => expect(s.toast.error).toHaveBeenCalledExactlyOnceWith(ZLE_OBECNE));
  });

  test("odmontowanie nagłówka (przejście do innej strony)", async () => {
    const zakoncz = wstrzymaj();
    const { rerender } = await otworz();
    zapisz();
    await waitFor(() => expect(s.invoke).toHaveBeenCalled());
    rerender(<AuthProvider>inna strona</AuthProvider>);
    await zakoncz(bladHttp(500, "{}"));
    await waitFor(() => expect(s.toast.error).toHaveBeenCalledExactlyOnceWith(BLAD));
  });
});
