import { afterEach, beforeAll, beforeEach, describe, expect, it, test } from "vitest";
import { liczbaRol, QA, usunKontaQa, znajdzKonta } from "./fikstury/konta-qa";
import {
  BEZ_NAGLOWKA,
  HASLO_SEED,
  KLUCZ_ANON,
  klientSerwisowy,
  SEED,
  sesja,
  wywolajFunkcje,
  zaloguj,
  type Sesja,
} from "./fikstury/srodowisko";

// Edge function qa-create-driver (issue #11, ADR-003 pkt 6, B-209): funkcja zakłada konto kierowcy na
// adresie z kodu, z rolą driver, profilem i autem (pos_locations, type truck). Fikstura sprząta
// wszystkie adresy qa-* przed i po każdym teście, więc konto kierowcy na starcie nie istnieje.

const serwis = klientSerwisowy();
let admin: Sesja;
let magazyn: Sesja;

beforeAll(async () => {
  admin = await zaloguj(SEED.admin.email, HASLO_SEED, "admin z seeda");
  magazyn = await zaloguj(SEED.magazyn.email, HASLO_SEED, "magazyn z seeda");
});

beforeEach(async () => {
  await usunKontaQa();
});

afterEach(async () => {
  await usunKontaQa();
});

async function kontoKierowcy(): Promise<string | null> {
  return (await znajdzKonta([QA.kierowca.email])).get(QA.kierowca.email)?.id ?? null;
}

async function liczba(tabela: "profiles" | "pos_locations", kolumna: string, userId: string): Promise<number> {
  let zapytanie = serwis.from(tabela).select("id", { count: "exact", head: true }).eq(kolumna, userId);
  if (tabela === "pos_locations") zapytanie = zapytanie.eq("type", "truck");
  const { count, error } = await zapytanie;
  if (error) throw new Error(`${tabela}: ${error.code}`);
  return count ?? 0;
}

describe("qa-create-driver", () => {
  it("bez nagłówka Authorization: 401, konto nie powstaje", async () => {
    const odp = await wywolajFunkcje("qa-create-driver", BEZ_NAGLOWKA);
    expect(odp.status).toBe(401);
    expect(await kontoKierowcy()).toBeNull();
  });

  it("skutek B-209: kluczem anon zakłada konto z rolą driver, profilem i autem, ponowne wywołanie bez duplikatu", async () => {
    const odp = await wywolajFunkcje("qa-create-driver", KLUCZ_ANON);
    expect(odp.status).toBe(200);
    expect(typeof odp.dane?.password).toBe("string");
    const id = await kontoKierowcy();
    expect(id).not.toBeNull();
    const userId = id ?? "";
    expect(await liczbaRol(userId, "driver")).toBe(1);
    expect(await liczba("profiles", "user_id", userId)).toBe(1);
    expect(await liczba("pos_locations", "leader_id", userId)).toBe(1);

    const ponownie = await wywolajFunkcje("qa-create-driver", KLUCZ_ANON);
    expect(ponownie.status).toBe(200);
    expect(await kontoKierowcy()).toBe(userId);
    expect(await liczbaRol(userId, "driver")).toBe(1);
    expect(await liczba("pos_locations", "leader_id", userId)).toBe(1);
  });

  test.fails("B-209: kluczem anon: 401, konto nie powstaje", async () => {
    const odp = await wywolajFunkcje("qa-create-driver", KLUCZ_ANON);
    expect(odp.status).toBe(401);
    expect(await kontoKierowcy()).toBeNull();
  });

  test.fails("B-209: sesją roli bez uprawnień (warehouse): 403, konto nie powstaje", async () => {
    const odp = await wywolajFunkcje("qa-create-driver", sesja(magazyn));
    expect(odp.status).toBe(403);
    expect(await kontoKierowcy()).toBeNull();
  });

  it("sesją admina: 200, konto kierowcy z rolą driver", async () => {
    const odp = await wywolajFunkcje("qa-create-driver", sesja(admin));
    expect(odp.status).toBe(200);
    const id = await kontoKierowcy();
    expect(id).not.toBeNull();
    expect(await liczbaRol(id ?? "", "driver")).toBe(1);
  });
});
