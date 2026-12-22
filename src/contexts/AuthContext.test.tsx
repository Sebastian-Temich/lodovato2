// Logowanie, straż hasła tymczasowego i świeżość tokenu (issue #262, T77; W-93/K1, K4, W-92/K6; ADR-043 pkt 9).
// Wejście od tras prawdziwej aplikacji (App); atrapy: klient Supabase i strony paneli.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

type Zdarzenie = (event: string, sesja: unknown) => void;

const s = vi.hoisted(() => ({
  sesja: null as null | { access_token: string; user: { id: string; email: string; user_metadata: object } },
  rola: "warehouse" as string | null,
  stan: (async () => ({ data: null, error: null })) as () => Promise<unknown>,
  sluchacz: null as unknown as Zdarzenie,
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      onAuthStateChange: (f: Zdarzenie) => {
        s.sluchacz = f;
        return { data: { subscription: { unsubscribe: () => undefined } } };
      },
      getSession: async () => ({ data: { session: s.sesja } }),
      signInWithPassword: s.signIn,
      signOut: s.signOut,
    },
    rpc: () => ({ single: () => s.stan() }),
    from: (tabela: string) => ({
      select: () => ({
        eq: () =>
          Object.assign(Promise.resolve({ data: [], error: null }), {
            maybeSingle: async () => ({
              data: tabela === "user_roles" ? (s.rola ? { role: s.rola } : null) : { name: "Jan Testowy", email: "jan@example.com" },
              error: null,
            }),
          }),
      }),
    }),
  },
}));

vi.mock("@/pages/AdminDashboard", () => ({ default: () => <p>panel admina</p> }));
vi.mock("@/pages/ProductionDashboard", () => ({ default: () => <p>panel produkcji</p> }));
vi.mock("@/pages/WarehouseDashboard", () => ({ default: () => <p>panel magazynu</p> }));
vi.mock("@/pages/POSDashboard", () => ({ default: () => <p>panel punktu</p> }));
vi.mock("@/pages/B2BDashboard", () => ({ default: () => <p>panel klienta</p> }));
vi.mock("@/pages/LogisticsDashboard", () => ({ default: () => <p>panel logistyki</p> }));

import App from "@/App";

const nowaSesja = (token: string) => ({ access_token: token, user: { id: "u-1", email: "jan@example.com", user_metadata: {} } });
const stan = (haslo_tymczasowe: boolean, token_aktualny = true) => async () => ({
  data: { haslo_tymczasowe, token_aktualny },
  error: null,
});

function otworz(adres: string) {
  window.history.pushState({}, "", adres);
  return render(<App />);
}

const naglowekUstaw = () => screen.findByRole("heading", { name: "Ustaw własne hasło" });

async function zaloguj() {
  fireEvent.change(await screen.findByLabelText("Adres Email"), { target: { value: "jan@example.com" } });
  fireEvent.change(screen.getByLabelText("Hasło"), { target: { value: "haslo-testowe-1" } });
  fireEvent.click(screen.getByRole("button", { name: "ZALOGUJ SIĘ" }));
}

beforeEach(() => {
  s.sesja = null;
  s.rola = "warehouse";
  s.stan = stan(false);
  s.signIn.mockReset().mockImplementation(async () => {
    s.sesja = nowaSesja("nowy");
    s.sluchacz("SIGNED_IN", s.sesja);
    return { data: { user: s.sesja.user, session: s.sesja }, error: null };
  });
  s.signOut.mockReset().mockImplementation(async () => {
    s.sesja = null;
    s.sluchacz("SIGNED_OUT", null);
    return { error: null };
  });
});

describe("W-93/K1: hasło tymczasowe prowadzi tylko na „Ustaw własne hasło”", () => {
  test("logowanie hasłem tymczasowym kończy się na /ustaw-haslo", async () => {
    s.stan = stan(true);
    s.rola = null; // baza nie pokazuje roli zablokowanemu kontu
    otworz("/login");
    await zaloguj();
    expect(await naglowekUstaw()).toBeInTheDocument();
    expect(window.location.pathname).toBe("/ustaw-haslo");
  });

  test.each([
    "/login",
    "/oczekiwanie",
    "/brak-widokow",
    "/admin?widok=uzytkownicy",
    "/production",
    "/warehouse",
    "/pos",
    "/b2b",
    "/logistics?widok=trasy",
    "/nie-ma-takiej",
  ])("wejście na %s wraca na /ustaw-haslo", async (adres) => {
    s.sesja = nowaSesja("tymczasowy");
    s.stan = stan(true);
    otworz(adres);
    expect(await naglowekUstaw()).toBeInTheDocument();
    expect(window.location.pathname).toBe("/ustaw-haslo");
    expect(screen.queryByText(/^panel /)).not.toBeInTheDocument();
  });

  test("„Wyloguj” wraca na logowanie, a następne logowanie znów na /ustaw-haslo", async () => {
    s.sesja = nowaSesja("tymczasowy");
    s.stan = stan(true);
    otworz("/ustaw-haslo");
    await naglowekUstaw();
    fireEvent.click(screen.getByRole("button", { name: "Wyloguj" }));
    await zaloguj();
    expect(await naglowekUstaw()).toBeInTheDocument();
  });

  test("nieudany odczyt stanu w tle nie zdejmuje blokady", async () => {
    s.sesja = nowaSesja("tymczasowy");
    s.stan = stan(true);
    otworz("/ustaw-haslo");
    await naglowekUstaw();
    const odczyt = vi.fn(async () => ({ data: null, error: { code: "ATRAPA" } }));
    s.stan = odczyt;
    act(() => s.sluchacz("SIGNED_IN", s.sesja));
    await waitFor(() => expect(odczyt).toHaveBeenCalled());
    await act(async () => undefined);
    expect(window.location.pathname).toBe("/ustaw-haslo");
  });
});

describe("W-93/K4: konto z własnym hasłem", () => {
  test("logowanie prowadzi prosto do panelu roli", async () => {
    otworz("/login");
    await zaloguj();
    expect(await screen.findByText("panel magazynu")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/warehouse");
  });

  test("/ustaw-haslo prowadzi do panelu, a bez sesji na logowanie", async () => {
    s.sesja = nowaSesja("wlasne");
    const { unmount } = otworz("/ustaw-haslo");
    expect(await screen.findByText("panel magazynu")).toBeInTheDocument();
    unmount();

    s.sesja = null;
    otworz("/ustaw-haslo");
    expect(await screen.findByRole("button", { name: "ZALOGUJ SIĘ" })).toBeInTheDocument();
  });

  test.each([
    ["konto bez odczytanej roli", null, false],
    ["konto z rolą", "warehouse", false],
    ["tylko pierwszy odczyt nieudany", "warehouse", true],
  ])("logowanie bez odczytu stanu hasła (%s): widoczny błąd na formularzu i wylogowanie", async (_opis, rola, kolejneUdane) => {
    let odczyty = 0;
    s.stan = async () => {
      odczyty += 1;
      return kolejneUdane && odczyty > 1 ? stan(false)() : { data: null, error: { code: "ATRAPA" } };
    };
    s.rola = rola;
    // Wylogowanie czeka na sieć: w tym czasie formularz nie może zniknąć.
    s.signOut.mockImplementation(async () => {
      await new Promise((gotowe) => setTimeout(gotowe, 50));
      s.sesja = null;
      s.sluchacz("SIGNED_OUT", null);
      return { error: null };
    });
    otworz("/login");
    await zaloguj();
    expect(await screen.findByText("Nie udało się załadować profilu użytkownika")).toBeInTheDocument();
    expect(s.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(screen.getByRole("button", { name: "ZALOGUJ SIĘ" })).toBeEnabled();
    expect(screen.getByLabelText("Adres Email")).toHaveValue("jan@example.com");
    expect(window.location.pathname).toBe("/login");
  });
});

describe("token sprzed „Resetuj” albo zmiany hasła", () => {
  test("token_aktualny false: wylogowanie tylko tego urządzenia i ekran logowania", async () => {
    s.sesja = nowaSesja("stary");
    s.stan = stan(true, false);
    otworz("/warehouse");
    expect(await screen.findByRole("button", { name: "ZALOGUJ SIĘ" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
    expect(s.signOut).toHaveBeenCalledExactlyOnceWith({ scope: "local" });
  });

  test("spóźniona odpowiedź dla starego tokenu nie wylogowuje nowej sesji", async () => {
    let odpowiedzStara!: (w: unknown) => void;
    s.sesja = nowaSesja("stary");
    s.stan = () => new Promise((gotowe) => (odpowiedzStara = gotowe));
    otworz("/warehouse");
    await waitFor(() => expect(odpowiedzStara).toBeDefined());

    s.stan = stan(false);
    s.sesja = nowaSesja("nowy");
    act(() => s.sluchacz("SIGNED_IN", s.sesja));
    expect(await screen.findByText("panel magazynu")).toBeInTheDocument();

    await act(async () => odpowiedzStara({ data: { haslo_tymczasowe: true, token_aktualny: false }, error: null }));
    expect(s.signOut).not.toHaveBeenCalled();
    expect(screen.getByText("panel magazynu")).toBeInTheDocument();
  });
});

test("W-92/K6: trasa /aktywacja nie istnieje", async () => {
  otworz("/aktywacja");
  expect(await screen.findByText("404")).toBeInTheDocument();
});
