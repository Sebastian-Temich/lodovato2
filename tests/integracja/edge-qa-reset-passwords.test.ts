import { afterEach, beforeAll, beforeEach, describe, expect, it, test } from "vitest";
import { hasloStartowe, QA, usunKontaQa, zalozKonta, type KontoFikstury } from "./fikstury/konta-qa";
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

// Edge function qa-reset-passwords (issue #11, ADR-003 pkt 6, B-211): przed każdym testem fikstura
// zakłada konta na adresach z kodu funkcji z syntetycznym hasłem startowym, po teście je usuwa.
// Asercje na liczby i flagi, bez adresów i haseł w komunikatach.

let admin: Sesja;
let magazyn: Sesja;
let haslo: string;
let konta: KontoFikstury[];

beforeAll(async () => {
  admin = await zaloguj(SEED.admin.email, HASLO_SEED, "admin z seeda");
  magazyn = await zaloguj(SEED.magazyn.email, HASLO_SEED, "magazyn z seeda");
});

beforeEach(async () => {
  await usunKontaQa();
  haslo = hasloStartowe();
  konta = await zalozKonta(QA.reset.cele, haslo);
});

afterEach(async () => {
  await usunKontaQa();
});

async function liczbaKontZHaslemStartowym(): Promise<number> {
  let liczba = 0;
  for (const k of konta) if (await czyLoguje(k.email, haslo)) liczba += 1;
  return liczba;
}

describe("qa-reset-passwords", () => {
  it("fikstura: konta z listy funkcji logują się hasłem startowym", async () => {
    expect(konta.length).toBeGreaterThan(0);
    expect(await liczbaKontZHaslemStartowym()).toBe(konta.length);
  });

  it("bez nagłówka Authorization: 401, hasło startowe działa", async () => {
    const odp = await wywolajFunkcje("qa-reset-passwords", BEZ_NAGLOWKA);
    expect(odp.status).toBe(401);
    expect(await czyLoguje(konta[0].email, haslo)).toBe(true);
  });

  it("skutek B-211: kluczem anon zmienia hasło każdego konta z listy i zwraca nowe hasło w odpowiedzi", async () => {
    const odp = await wywolajFunkcje("qa-reset-passwords", KLUCZ_ANON);
    expect(odp.status).toBe(200);
    const zwrocone = odp.dane?.password;
    expect(typeof zwrocone).toBe("string");
    expect(await liczbaKontZHaslemStartowym()).toBe(0);
    expect(await czyLoguje(konta[0].email, String(zwrocone))).toBe(true);
  });

  test.fails("B-211: kluczem anon: 401, hasło bez zmian", async () => {
    const odp = await wywolajFunkcje("qa-reset-passwords", KLUCZ_ANON);
    expect(odp.status).toBe(401);
    expect(await czyLoguje(konta[0].email, haslo)).toBe(true);
  });

  test.fails("B-211: sesją roli bez uprawnień (warehouse): 403, hasło bez zmian", async () => {
    const odp = await wywolajFunkcje("qa-reset-passwords", sesja(magazyn));
    expect(odp.status).toBe(403);
    expect(await czyLoguje(konta[0].email, haslo)).toBe(true);
  });

  it("sesją admina: 200, hasło startowe przestaje działać", async () => {
    const odp = await wywolajFunkcje("qa-reset-passwords", sesja(admin));
    expect(odp.status).toBe(200);
    expect(await czyLoguje(konta[0].email, haslo)).toBe(false);
  });
});
