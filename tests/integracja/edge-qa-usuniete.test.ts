import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  hasloStartowe,
  idKontAuth,
  nowyAdres,
  roleKonta,
  usunKonta,
  zalozKonta,
  type KontoFikstury,
} from "./fikstury/konta";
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

// Usunięte funkcje testowe (issue #31, ADR-005 pkt 5, ADR-006 pkt 4, W-02, W-03): regresja B-209–B-212.
// Funkcji nie ma w repo, więc `supabase functions serve` odpowiada „nie znaleziono” bez skutku dla kont.
// Konto fikstury (@example.test, rola driver) sprawdza, że żadne wywołanie nie zmienia hasła ani roli i
// nie zakłada kont. B-212 sprawdza brak katalogów i dokumentu bez zapisywania usuniętych wartości.

const USUNIETE: [string, string][] = [
  ["B-209", "qa-create-driver"],
  ["B-210", "qa-cleanup-users"],
  ["B-211", "qa-reset-passwords"],
];

let admin: Sesja;
let haslo: string;
let konto: KontoFikstury;
let adresy: string[];

beforeAll(async () => {
  admin = await zaloguj(SEED.admin.email, HASLO_SEED, "admin z seeda");
});

beforeEach(async () => {
  haslo = hasloStartowe();
  adresy = [nowyAdres("qa-usuniete")];
  [konto] = await zalozKonta(adresy, haslo, "driver");
});

afterEach(async () => {
  await usunKonta(adresy);
});

for (const [numer, funkcja] of USUNIETE) {
  describe(`${numer}: funkcji ${funkcja} nie ma`, () => {
    async function bezSkutku(kontaPrzed: string[]): Promise<void> {
      expect(await czyLoguje(konto.email, haslo)).toBe(true);
      expect(await roleKonta(konto.userId)).toEqual(["driver"]);
      expect(await idKontAuth()).toEqual(kontaPrzed);
    }

    it(`${numer}: ${funkcja} kluczem anon: 404, konta bez zmian`, async () => {
      const przed = await idKontAuth();
      const odp = await wywolajFunkcje(funkcja, KLUCZ_ANON);
      expect(odp.status).toBe(404);
      await bezSkutku(przed);
    });

    it(`${numer}: ${funkcja} sesją admina: 404, konta bez zmian`, async () => {
      const przed = await idKontAuth();
      const odp = await wywolajFunkcje(funkcja, sesja(admin));
      expect(odp.status).toBe(404);
      await bezSkutku(przed);
    });

    it(`${numer}: ${funkcja} bez nagłówka Authorization: odpowiedź nie 2xx, konta bez zmian`, async () => {
      const przed = await idKontAuth();
      const odp = await wywolajFunkcje(funkcja, BEZ_NAGLOWKA);
      expect(odp.status === 401 || odp.status === 404, `status ${odp.status}`).toBe(true);
      await bezSkutku(przed);
    });
  });
}

describe("B-212: repo bez funkcji testowych i listy kont", () => {
  const korzen = process.cwd();

  it("B-212: supabase/functions/ zawiera tylko admin-users, konto-haslo, update-b2b-order i moduły _shared (N18), bez katalogów qa-*", () => {
    const katalogi = readdirSync(path.join(korzen, "supabase/functions"), { withFileTypes: true })
      .filter((w) => w.isDirectory())
      .map((w) => w.name)
      .sort();
    expect(katalogi).toEqual(["_shared", "admin-users", "konto-haslo", "update-b2b-order"]);
    // _shared to same moduły: bez index.ts nie jest funkcją dostępną z sieci.
    expect(existsSync(path.join(korzen, "supabase/functions/_shared/index.ts"))).toBe(false);
    expect(katalogi.filter((k) => k.startsWith("qa-"))).toEqual([]);
  });

  it("B-212: brak pliku docs/tested_users.md", () => {
    expect(existsSync(path.join(korzen, "docs/tested_users.md"))).toBe(false);
  });
});
