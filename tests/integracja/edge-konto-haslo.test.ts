import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { zmienHaslo, type KlientHasla, type StanHasla } from "../../supabase/functions/konto-haslo/zmiana";
import { hasloStartowe, nowyAdres, usunKonta, zalozKonta, type KontoFikstury } from "./fikstury/konta";
import {
  BEZ_NAGLOWKA,
  czyLoguje,
  KLUCZ_ANON,
  klientAnon,
  klientSerwisowy,
  sesja,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  wywolajFunkcje,
  zaloguj,
  type Sesja,
} from "./fikstury/srodowisko";

// Edge function konto-haslo (issue #262, T77; W-93/K3, K4, W-94 R2–R4, W-96; ADR-043 pkt 5) przez
// `supabase functions serve` na prawdziwym Supabase Auth. Błędu pojedynczego kroku i limitu prób nie da się
// wywołać żądaniem HTTP, więc te przypadki wołają moduł funkcji (konto-haslo/zmiana.ts) z atrapą jednego kroku.

const ZASADA = "Hasło musi mieć co najmniej 8 znaków, literę i cyfrę";
const ZLE_OBECNE = "Obecne hasło jest nieprawidłowe";
const SLABE_HASLA = [
  ["za krótkie", "abcde12"],
  ["bez cyfry", "abcdefgh"],
  ["bez litery", "12345678"],
  ["ponad 72 znaki", `${"a".repeat(72)}1`],
  ["puste", ""],
] as const;

let tymczasoweHaslo: string;
let wlasneHaslo: string;
let tymczasowe: KontoFikstury;
let wlasne: KontoFikstury;
let adresy: string[];

beforeEach(async () => {
  tymczasoweHaslo = hasloStartowe();
  wlasneHaslo = hasloStartowe();
  adresy = [nowyAdres("n18-tymczasowe"), nowyAdres("n18-wlasne")];
  [tymczasowe] = await zalozKonta([adresy[0]], tymczasoweHaslo, "warehouse", { tymczasowe: true });
  [wlasne] = await zalozKonta([adresy[1]], wlasneHaslo, "warehouse");
});

afterEach(async () => {
  await usunKonta(adresy);
});

const wywolaj = (s: Sesja, tresc: unknown) => wywolajFunkcje("konto-haslo", sesja(s), tresc);

async function stanHasla(s: Sesja): Promise<StanHasla> {
  const { data, error } = await s.klient.rpc("stan_mojego_hasla").single();
  expect(error).toBeNull();
  return data as StanHasla;
}

async function liczbaSmakow(s: Sesja): Promise<number> {
  const { data, error } = await s.klient.from("flavors").select("id");
  expect(error).toBeNull();
  return data?.length ?? 0;
}

describe("konto-haslo: „Ustaw własne hasło” (konto z hasłem tymczasowym)", () => {
  it("W-93/K4: 200, tylko nowe hasło działa, konto ma dostęp do danych, a stara sesja go nie ma", async () => {
    const przed = await zaloguj(tymczasowe.email, tymczasoweHaslo, "hasło tymczasowe");
    expect(await liczbaSmakow(przed)).toBe(0);

    const nowe = hasloStartowe();
    const odp = await wywolaj(przed, { noweHaslo: nowe });
    expect(odp.status).toBe(200);
    expect(odp.dane).toEqual({ success: true });

    expect(await czyLoguje(tymczasowe.email, tymczasoweHaslo)).toBe(false);
    const po = await zaloguj(tymczasowe.email, nowe, "własne hasło");
    expect(await stanHasla(po)).toEqual({ haslo_tymczasowe: false, token_aktualny: true });
    expect(await liczbaSmakow(po)).toBeGreaterThan(0);

    const odswiezenie = await przed.klient.auth.refreshSession();
    expect(odswiezenie.error).not.toBeNull();
    expect(odswiezenie.data.session).toBeNull();
  });

  it("W-93/K3: hasło równe tymczasowemu: 400, hasło i stan bez zmian, bieżąca sesja zostaje", async () => {
    const s = await zaloguj(tymczasowe.email, tymczasoweHaslo, "hasło tymczasowe");
    const odp = await wywolaj(s, { noweHaslo: tymczasoweHaslo });
    expect(odp.status).toBe(400);
    expect(odp.dane).toEqual({ error: "Nowe hasło musi być inne niż tymczasowe" });
    // Sesja próbna jest wylogowana osobno: użytkownik może od razu wpisać inne hasło.
    expect((await s.klient.auth.refreshSession()).error).toBeNull();
    expect(await stanHasla(s)).toEqual({ haslo_tymczasowe: true, token_aktualny: true });
    expect(await czyLoguje(tymczasowe.email, tymczasoweHaslo)).toBe(true);
  });
});

describe("konto-haslo: zasada hasła na serwerze (W-96)", () => {
  for (const [opis, slabe] of SLABE_HASLA) {
    it(`hasło ${opis}: 400 z tekstem zasady dla obu trybów, hasła bez zmian`, async () => {
      const t = await zaloguj(tymczasowe.email, tymczasoweHaslo, "hasło tymczasowe");
      const w = await zaloguj(wlasne.email, wlasneHaslo, "własne hasło");
      for (const odp of [
        await wywolaj(t, { noweHaslo: slabe }),
        await wywolaj(w, { noweHaslo: slabe, obecneHaslo: wlasneHaslo }),
      ]) {
        expect(odp.status).toBe(400);
        expect(odp.dane).toEqual({ error: ZASADA });
      }
      expect(await czyLoguje(tymczasowe.email, tymczasoweHaslo)).toBe(true);
      expect(await czyLoguje(wlasne.email, wlasneHaslo)).toBe(true);
    });
  }
});

describe("konto-haslo: konto z własnym hasłem zawsze podaje obecne", () => {
  it("brak, złe obecne hasło, nowe równe obecnemu i pole trybu w żądaniu: 400, hasło bez zmian", async () => {
    const s = await zaloguj(wlasne.email, wlasneHaslo, "własne hasło");
    const nowe = hasloStartowe();
    const przypadki: [Record<string, unknown>, string][] = [
      [{ noweHaslo: nowe }, ZLE_OBECNE],
      [{ noweHaslo: nowe, obecneHaslo: "" }, ZLE_OBECNE],
      [{ noweHaslo: nowe, obecneHaslo: hasloStartowe() }, ZLE_OBECNE],
      [{ noweHaslo: wlasneHaslo, obecneHaslo: wlasneHaslo }, "Nowe hasło musi być inne niż obecne"],
      [{ noweHaslo: nowe, haslo_tymczasowe: true }, "Nieprawidłowe żądanie"],
      [{ noweHaslo: nowe, obecneHaslo: wlasneHaslo, tryb: "ustaw" }, "Nieprawidłowe żądanie"],
    ];
    for (const [indeks, [tresc, komunikat]] of przypadki.entries()) {
      const odp = await wywolaj(s, tresc);
      expect(odp.status, `przypadek ${indeks}`).toBe(400);
      expect(odp.dane, `przypadek ${indeks}`).toEqual({ error: komunikat });
    }
    expect(await czyLoguje(wlasne.email, nowe)).toBe(false);
    expect(await czyLoguje(wlasne.email, wlasneHaslo)).toBe(true);
    expect(await stanHasla(s)).toEqual({ haslo_tymczasowe: false, token_aktualny: true });
  });

  it("poprawne obecne hasło: 200, działa tylko nowe, a drugie urządzenie nie odświeża sesji", async () => {
    const s = await zaloguj(wlasne.email, wlasneHaslo, "pierwsze urządzenie");
    const drugie = await zaloguj(wlasne.email, wlasneHaslo, "drugie urządzenie");
    const nowe = hasloStartowe();
    const odp = await wywolaj(s, { noweHaslo: nowe, obecneHaslo: wlasneHaslo });
    expect(odp.status).toBe(200);
    expect(odp.dane).toEqual({ success: true });
    expect(await czyLoguje(wlasne.email, wlasneHaslo)).toBe(false);
    expect(await czyLoguje(wlasne.email, nowe)).toBe(true);
    expect((await drugie.klient.auth.refreshSession()).error).not.toBeNull();
  });
});

describe("konto-haslo: odmowa bez ważnego tokenu", () => {
  it("bez nagłówka i kluczem anon: 401", async () => {
    const tresc = { noweHaslo: hasloStartowe() };
    expect((await wywolajFunkcje("konto-haslo", BEZ_NAGLOWKA, tresc)).status).toBe(401);
    expect((await wywolajFunkcje("konto-haslo", KLUCZ_ANON, tresc)).status).toBe(401);
  });

  it("token sprzed sesje_wazne_od przy istniejącej sesji: 401 dla obu trybów, hasła bez zmian", async () => {
    const serwis = klientSerwisowy();
    const t = await zaloguj(tymczasowe.email, tymczasoweHaslo, "hasło tymczasowe");
    const w = await zaloguj(wlasne.email, wlasneHaslo, "własne hasło");
    // Porównanie iat jest co do pełnej sekundy: zmiana musi wypaść w późniejszej sekundzie niż token.
    await new Promise((gotowe) => setTimeout(gotowe, 1_100));
    // Same RPC stanu, bez usunięcia sesji: jak „Resetuj” i zmiana hasła, w których usunięcie sesji się nie udało.
    expect((await serwis.rpc("haslo_oznacz_tymczasowe", { _user_id: tymczasowe.userId })).error).toBeNull();
    expect((await serwis.rpc("haslo_zakoncz_zmiane", { _user_id: wlasne.userId })).error).toBeNull();

    const nowe = hasloStartowe();
    for (const odp of [
      await wywolaj(t, { noweHaslo: nowe }),
      await wywolaj(w, { noweHaslo: nowe, obecneHaslo: wlasneHaslo }),
    ]) {
      expect(odp.status).toBe(401);
      expect(odp.dane).toEqual({ error: "Sesja wygasła. Zaloguj się ponownie." });
    }
    expect(await czyLoguje(tymczasowe.email, nowe)).toBe(false);
    expect(await czyLoguje(wlasne.email, nowe)).toBe(false);
  });

  it("uszkodzone żądanie: 400 bez cytowania treści z hasłem", async () => {
    const s = await zaloguj(tymczasowe.email, tymczasoweHaslo, "hasło tymczasowe");
    const sekret = hasloStartowe();
    const odp = await fetch(`${SUPABASE_URL}/functions/v1/konto-haslo`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${s.token}`, "Content-Type": "application/json" },
      body: `"${sekret}" {`,
    });
    expect(odp.status).toBe(400);
    expect((await odp.text()).includes(sekret.slice(0, 8))).toBe(false);
  });
});

describe("konto-haslo: błąd pojedynczego kroku (moduł zmiana.ts, prawdziwa baza i Auth)", () => {
  type Krok = "proba" | "haslo" | "haslo_zakoncz_zmiane" | "konto_usun_sesje";

  /** Zmiana hasła konta tymczasowego, w której jeden krok kończy się podanym błędem; sprawdza też log. */
  async function zBledem(krok: Krok, blad: { code: string; status?: number }, noweHaslo: string) {
    const serwis = klientSerwisowy();
    const s = await zaloguj(tymczasowe.email, tymczasoweHaslo, "hasło tymczasowe");
    const odmowa = async () => ({ error: blad });
    const klient: KlientHasla = {
      rpc: (nazwa, argumenty) => (nazwa === krok ? odmowa() : serwis.rpc(nazwa, argumenty)),
      auth: {
        admin: {
          updateUserById: (id, zmiany) => (krok === "haslo" ? odmowa() : serwis.auth.admin.updateUserById(id, zmiany)),
        },
      },
    };
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const odp = await zmienHaslo(
        klient,
        {
          userId: tymczasowe.userId,
          stan: await stanHasla(s),
          probaLogowania: (password) =>
            krok === "proba"
              ? odmowa()
              : klientAnon().auth.signInWithPassword({ email: tymczasowe.email, password }),
        },
        { noweHaslo },
      );
      const wpisy = log.mock.calls.flat().join(" ");
      expect(wpisy).toContain(`${blad.code} ${tymczasowe.userId}`);
      expect([noweHaslo, tymczasoweHaslo, tymczasowe.email].some((t) => wpisy.includes(t))).toBe(false);
      return { odp, s };
    } finally {
      log.mockRestore();
    }
  }

  const NIEUDANE = { status: 500, tresc: { error: "Nie udało się ustawić hasła. Spróbuj ponownie." } };
  const CZESCIOWO = { status: 200, tresc: { success: true, czesciowo: true } };

  it("haslo_zakoncz_zmiane: 200 z czesciowo, nowe hasło działa, sesje usunięte, konto dalej tymczasowe", async () => {
    const nowe = hasloStartowe();
    const { odp, s } = await zBledem("haslo_zakoncz_zmiane", { code: "ATRAPA" }, nowe);
    expect(odp).toEqual(CZESCIOWO);
    expect((await s.klient.auth.refreshSession()).error).not.toBeNull();
    const po = await zaloguj(tymczasowe.email, nowe, "nowe hasło");
    expect(await stanHasla(po)).toEqual({ haslo_tymczasowe: true, token_aktualny: true });
  });

  it("konto_usun_sesje: 200 z czesciowo, konto nie jest tymczasowe", async () => {
    const nowe = hasloStartowe();
    expect((await zBledem("konto_usun_sesje", { code: "ATRAPA" }, nowe)).odp).toEqual(CZESCIOWO);
    const po = await zaloguj(tymczasowe.email, nowe, "nowe hasło");
    expect(await stanHasla(po)).toEqual({ haslo_tymczasowe: false, token_aktualny: true });
  });

  it("zapis hasła: 500, hasło i stan bez zmian; hasło odrzucone przez Auth jako słabe: 400 z zasadą", async () => {
    const nowe = hasloStartowe();
    expect((await zBledem("haslo", { code: "ATRAPA" }, nowe)).odp).toEqual(NIEUDANE);
    expect((await zBledem("haslo", { code: "weak_password" }, nowe)).odp).toEqual({ status: 400, tresc: { error: ZASADA } });
    expect(await czyLoguje(tymczasowe.email, nowe)).toBe(false);
    const s = await zaloguj(tymczasowe.email, tymczasoweHaslo, "hasło tymczasowe");
    expect(await stanHasla(s)).toMatchObject({ haslo_tymczasowe: true });
  });

  it("próba logowania: limit Auth daje 429, inny błąd 500; hasło bez zmian", async () => {
    const nowe = hasloStartowe();
    expect((await zBledem("proba", { code: "over_request_rate_limit", status: 429 }, nowe)).odp).toEqual({
      status: 429,
      tresc: { error: "Za dużo prób. Spróbuj ponownie za kilka minut." },
    });
    expect((await zBledem("proba", { code: "ATRAPA", status: 500 }, nowe)).odp).toEqual(NIEUDANE);
    expect(await czyLoguje(tymczasowe.email, nowe)).toBe(false);
  });
});
