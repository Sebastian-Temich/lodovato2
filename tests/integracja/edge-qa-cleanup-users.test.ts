import { afterEach, beforeAll, beforeEach, describe, expect, it, test } from "vitest";
import {
  hasloStartowe,
  liczbaRol,
  QA,
  usunKontaQa,
  zalozKonta,
  znajdzKonta,
  type KontoFikstury,
} from "./fikstury/konta-qa";
import {
  BEZ_NAGLOWKA,
  czyLoguje,
  HASLO_SEED,
  KLUCZ_ANON,
  SEED,
  sesja,
  wywolajFunkcje,
  zaloguj,
  type Sesja,
} from "./fikstury/srodowisko";

// Edge function qa-cleanup-users (issue #11, ADR-003 pkt 6, B-210): fikstura zakłada wszystkie konta
// z listy usuwanych i połowę kont z listy zachowywanych (z syntetyczną rolą driver), reszta listy
// zachowywanych nie istnieje. Po teście usuwa wszystkie adresy z kodu funkcji qa-*.

const ZACHOWAJ = QA.sprzatanie.zachowaj;
const ISTNIEJACE_ZACHOWAJ = ZACHOWAJ.slice(0, Math.ceil(ZACHOWAJ.length / 2));

let admin: Sesja;
let magazyn: Sesja;
let haslo: string;
let zachowywane: KontoFikstury[];

beforeAll(async () => {
  admin = await zaloguj(SEED.admin.email, HASLO_SEED, "admin z seeda");
  magazyn = await zaloguj(SEED.magazyn.email, HASLO_SEED, "magazyn z seeda");
});

beforeEach(async () => {
  await usunKontaQa();
  haslo = hasloStartowe();
  await zalozKonta(QA.sprzatanie.usun, haslo);
  zachowywane = await zalozKonta(
    ISTNIEJACE_ZACHOWAJ.map((k) => k.email),
    haslo,
    "driver",
  );
});

afterEach(async () => {
  await usunKontaQa();
});

async function liczbaIstniejacychUsuwanych(): Promise<number> {
  return (await znajdzKonta(QA.sprzatanie.usun)).size;
}

describe("qa-cleanup-users", () => {
  it("fikstura: konta z listy usuwanych istnieją, a lista zachowywanych jest niepełna", async () => {
    expect(await liczbaIstniejacychUsuwanych()).toBe(QA.sprzatanie.usun.length);
    expect((await znajdzKonta(ZACHOWAJ.map((k) => k.email))).size).toBe(ISTNIEJACE_ZACHOWAJ.length);
    expect(ISTNIEJACE_ZACHOWAJ.length).toBeLessThan(ZACHOWAJ.length);
  });

  it("bez nagłówka Authorization: 401, konta bez zmian", async () => {
    const odp = await wywolajFunkcje("qa-cleanup-users", BEZ_NAGLOWKA);
    expect(odp.status).toBe(401);
    expect(await liczbaIstniejacychUsuwanych()).toBe(QA.sprzatanie.usun.length);
    expect(await czyLoguje(zachowywane[0].email, haslo)).toBe(true);
  });

  it("skutek B-210: kluczem anon usuwa konta, ustawia hasło i role zachowywanym, zakłada brakujące, zwraca hasło", async () => {
    const odp = await wywolajFunkcje("qa-cleanup-users", KLUCZ_ANON);
    expect(odp.status).toBe(200);
    const zwrocone = odp.dane?.password;
    expect(typeof zwrocone).toBe("string");

    expect(await liczbaIstniejacychUsuwanych()).toBe(0);
    const poWywolaniu = await znajdzKonta(ZACHOWAJ.map((k) => k.email));
    expect(poWywolaniu.size).toBe(ZACHOWAJ.length);
    for (const [indeks, k] of ZACHOWAJ.entries()) {
      const u = poWywolaniu.get(k.email);
      expect(u, `konto zachowywane ${indeks}`).toBeDefined();
      expect(await liczbaRol(u?.id ?? "", k.rola), `rola konta zachowywanego ${indeks}`).toBe(1);
      if (k.rola !== "driver") {
        expect(await liczbaRol(u?.id ?? "", "driver"), `rola fikstury konta ${indeks}`).toBe(0);
      }
    }
    expect(await czyLoguje(zachowywane[0].email, haslo)).toBe(false);
    expect(await czyLoguje(zachowywane[0].email, String(zwrocone))).toBe(true);
  });

  test.fails("B-210: kluczem anon: 401, konta bez zmian", async () => {
    const odp = await wywolajFunkcje("qa-cleanup-users", KLUCZ_ANON);
    expect(odp.status).toBe(401);
    expect(await liczbaIstniejacychUsuwanych()).toBe(QA.sprzatanie.usun.length);
  });

  test.fails("B-210: sesją roli bez uprawnień (warehouse): 403, konta bez zmian", async () => {
    const odp = await wywolajFunkcje("qa-cleanup-users", sesja(magazyn));
    expect(odp.status).toBe(403);
    expect(await liczbaIstniejacychUsuwanych()).toBe(QA.sprzatanie.usun.length);
  });

  it("sesją admina: 200, konta z listy usuwanych znikają z auth.users", async () => {
    const odp = await wywolajFunkcje("qa-cleanup-users", sesja(admin));
    expect(odp.status).toBe(200);
    expect(await liczbaIstniejacychUsuwanych()).toBe(0);
  });
});
