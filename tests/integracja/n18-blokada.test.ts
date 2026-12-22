import { afterEach, describe, expect, it } from "vitest";
import { hasloStartowe, nowyAdres, usunKonta, zalozKonta, znajdzKonta } from "./fikstury/konta";
import {
  HASLO_SEED,
  HASLO_SEED_TYMCZASOWE,
  klientAnon,
  klientSerwisowy,
  SEED,
  zaloguj,
  type Sesja,
} from "./fikstury/srodowisko";

// N18 (issue #260, T75; ADR-043 pkt 1–3): próba na prawdziwym Supabase Auth, której pgTAP nie wykona (tam
// session_user to postgres). Zakładanie kont tylko ze zgodą (W-92/K2) i blokada konta z hasłem tymczasowym
// albo starym tokenem przez PostgREST (W-93/K2). Pełna macierz tabel i ról: supabase/tests/n18_hasla.sql.

const serwis = klientSerwisowy();
let adresy: string[] = [];

afterEach(async () => {
  for (const adres of adresy) await serwis.rpc("konto_cofnij_zgode", { _email: adres });
  await usunKonta(adresy);
  adresy = [];
});

function adres(przedrostek: string): string {
  const nowy = nowyAdres(przedrostek);
  adresy.push(nowy);
  return nowy;
}

async function zgoda(email: string): Promise<void> {
  const { error } = await serwis.rpc("konto_zgoda_zalozenia", { _email: email });
  expect(error).toBeNull();
}

/** Założenie konta przez Auth admin API; zwraca, czy się udało. */
async function zaloz(email: string): Promise<boolean> {
  const { data, error } = await serwis.auth.admin.createUser({
    email,
    password: hasloStartowe(),
    email_confirm: true,
    user_metadata: { name: "Fikstura N18" },
  });
  return !error && Boolean(data.user);
}

async function istnieje(email: string): Promise<boolean> {
  return (await znajdzKonta([email])).size === 1;
}

async function liczbaSmakow(sesja: Sesja): Promise<number> {
  const { data, error } = await sesja.klient.from("flavors").select("id");
  expect(error).toBeNull();
  return data?.length ?? 0;
}

async function stanHasla(sesja: Sesja): Promise<unknown> {
  const { data, error } = await sesja.klient.rpc("stan_mojego_hasla").single();
  expect(error).toBeNull();
  return data;
}

describe("W-92/K2: Supabase Auth zakłada konto tylko z jednorazową zgodą", () => {
  it("Auth admin API bez zgody: odmowa, konto nie powstaje", async () => {
    const email = adres("n18-bez-zgody");
    expect(await zaloz(email)).toBe(false);
    expect(await istnieje(email)).toBe(false);
  });

  it("Auth admin API ze zgodą: konto powstaje, a zgoda jest zużyta (drugie założenie odrzucone)", async () => {
    const email = adres("n18-zgoda");
    // Zgoda niezależna od wielkości liter: Supabase Auth zapisuje adres małymi literami.
    await zgoda(email.toUpperCase());
    expect(await zaloz(email)).toBe(true);

    await usunKonta([email]);
    expect(await istnieje(email)).toBe(false);
    expect(await zaloz(email)).toBe(false);
    expect(await istnieje(email)).toBe(false);
  });

  it("zgoda działa tylko na swój adres i do cofnięcia", async () => {
    const ze = adres("n18-ze-zgoda");
    const bez = adres("n18-inny");
    await zgoda(ze);
    expect(await zaloz(bez)).toBe(false);

    expect((await serwis.rpc("konto_cofnij_zgode", { _email: ze })).error).toBeNull();
    expect(await zaloz(ze)).toBe(false);
    expect(await istnieje(ze)).toBe(false);
  });
});

describe("W-93/K2: hasło tymczasowe i stary token przez API", () => {
  it("konto z Supabase Auth jest tymczasowe: loguje się, ale nie czyta i nie zapisuje danych; po zmianie ma dostęp", async () => {
    const email = adres("n18-tymczasowe");
    const haslo = hasloStartowe();
    const [konto] = await zalozKonta([email], haslo, "warehouse", { tymczasowe: true });

    const przed = await zaloguj(email, haslo, "konto tymczasowe");
    expect(await stanHasla(przed)).toEqual({ haslo_tymczasowe: true, token_aktualny: true });
    expect((await przed.klient.rpc("czy_sesja_zablokowana")).data).toBe(true);
    expect(await liczbaSmakow(przed)).toBe(0);
    const zapis = await przed.klient.from("transfer_orders").insert({
      recipient_type: "pos",
      recipient_name: "Próba N18",
      created_by: konto.userId,
    });
    expect(zapis.error?.code).toBe("42501");

    // iat ma pełne sekundy: zmiana dopiero w następnej, żeby wcześniejszy token był starszy.
    await new Promise((gotowe) => setTimeout(gotowe, 1100));
    expect((await serwis.rpc("haslo_zakoncz_zmiane", { _user_id: konto.userId })).error).toBeNull();

    expect(await stanHasla(przed)).toEqual({ haslo_tymczasowe: false, token_aktualny: false });
    expect(await liczbaSmakow(przed)).toBe(0);

    const po = await zaloguj(email, haslo, "konto po zmianie hasła");
    expect(await stanHasla(po)).toEqual({ haslo_tymczasowe: false, token_aktualny: true });
    expect((await po.klient.rpc("czy_sesja_zablokowana")).data).toBe(false);
    expect(await liczbaSmakow(po)).toBeGreaterThan(0);
  });

  it("konto seeda z hasłem tymczasowym jest zablokowane, a magazyn z seeda nie (ADR-043 pkt 8)", async () => {
    const tymczasowe = await zaloguj(SEED.hasloTymczasowe.email, HASLO_SEED_TYMCZASOWE, "seed: hasło tymczasowe");
    expect(await liczbaSmakow(tymczasowe)).toBe(0);
    const magazyn = await zaloguj(SEED.magazyn.email, HASLO_SEED, "magazyn z seeda");
    expect(await liczbaSmakow(magazyn)).toBeGreaterThan(0);
  });

  it("RPC zmiany stanu niedostępne kluczem anon i sesją administratora", async () => {
    const admin = await zaloguj(SEED.admin.email, HASLO_SEED, "admin z seeda");
    const email = nowyAdres("n18-obcy");
    for (const klient of [klientAnon(), admin.klient]) {
      for (const funkcja of ["haslo_oznacz_tymczasowe", "haslo_zakoncz_zmiane", "konto_usun_sesje"]) {
        const { error } = await klient.rpc(funkcja, { _user_id: SEED.hasloTymczasowe.id });
        expect(error?.code, funkcja).toBe("42501");
      }
      for (const funkcja of ["konto_zgoda_zalozenia", "konto_cofnij_zgode"]) {
        const { error } = await klient.rpc(funkcja, { _email: email });
        expect(error?.code, funkcja).toBe("42501");
      }
    }
  });
});
