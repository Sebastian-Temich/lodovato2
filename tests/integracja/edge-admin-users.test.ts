import { randomUUID } from "node:crypto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, test } from "vitest";
import { hasloStartowe, liczbaRol, usunKonta, zalozKonta, type KontoFikstury } from "./fikstury/konta-qa";
import {
  BEZ_NAGLOWKA,
  czyLoguje,
  HASLO_SEED,
  KLUCZ_ANON,
  klientSerwisowy,
  SEED,
  sesja,
  wywolajFunkcje,
  zaloguj,
  type Sesja,
} from "./fikstury/srodowisko";

// Edge function admin-users (issue #11, ADR-003 pkt 2 i 6, karta F-03): wywołanie bez nagłówka,
// kluczem anon, sesją roli bez uprawnień (warehouse) i sesją admina. Skutki odczytane kluczem
// service_role. Akcja bootstrap_users (B-208) działa przed sprawdzeniem JWT; adres w kodzie funkcji
// nie istnieje (konta przychodzą w żądaniu), więc fikstura używa kont syntetycznych @example.test.

const serwis = klientSerwisowy();
let admin: Sesja;
let magazyn: Sesja;

beforeAll(async () => {
  admin = await zaloguj(SEED.admin.email, HASLO_SEED, "admin z seeda");
  magazyn = await zaloguj(SEED.magazyn.email, HASLO_SEED, "magazyn z seeda");
});

describe("admin-users: list_users (F-03/K5)", () => {
  it("F-03/K5: list_users bez nagłówka Authorization: funkcja odmawia (401)", async () => {
    const odp = await wywolajFunkcje("admin-users", BEZ_NAGLOWKA, { action: "list_users" });
    expect(odp.status).toBe(401);
  });

  it("F-03/K5: list_users z kluczem anon zamiast tokenu użytkownika: funkcja odmawia (401)", async () => {
    const odp = await wywolajFunkcje("admin-users", KLUCZ_ANON, { action: "list_users" });
    expect(odp.status).toBe(401);
  });

  it("list_users sesją roli bez uprawnień (warehouse): 403", async () => {
    const odp = await wywolajFunkcje("admin-users", sesja(magazyn), { action: "list_users" });
    expect(odp.status).toBe(403);
  });

  it("list_users sesją admina: 200 i lista kont z rolami z seeda", async () => {
    const odp = await wywolajFunkcje("admin-users", sesja(admin), { action: "list_users" });
    expect(odp.status).toBe(200);
    const uzytkownicy = (odp.dane?.users ?? []) as { role: string | null }[];
    expect(uzytkownicy.length).toBeGreaterThanOrEqual(9);
    expect(uzytkownicy.some((u) => u.role === "admin")).toBe(true);
  });
});

describe("admin-users: bootstrap_users (B-208)", () => {
  let haslo: string;
  let konto: KontoFikstury;
  let adresy: string[];

  beforeEach(async () => {
    haslo = hasloStartowe();
    adresy = [`bootstrap-${randomUUID()}@example.test`];
    [konto] = await zalozKonta(adresy, haslo);
  });

  afterEach(async () => {
    await usunKonta(adresy);
  });

  function zadanie(email: string, noweHaslo: string) {
    return { action: "bootstrap_users", users: [{ email, password: noweHaslo, name: "Bootstrap Testowy" }] };
  }

  it("bez nagłówka Authorization: 401, hasło konta bez zmian", async () => {
    const odp = await wywolajFunkcje("admin-users", BEZ_NAGLOWKA, zadanie(konto.email, hasloStartowe()));
    expect(odp.status).toBe(401);
    expect(await czyLoguje(konto.email, haslo)).toBe(true);
  });

  async function profil(userId: string): Promise<{ user_id: string; email: string } | null> {
    const { data, error } = await serwis.from("profiles").select("user_id, email").eq("user_id", userId).maybeSingle();
    if (error) throw new Error(`profiles: ${error.code}`);
    return data;
  }

  /**
   * Konto B z rolą warehouse ma profil z adresem konta A; profil A dostaje inny adres. Funkcja szuka
   * profilu po adresie i przepina role z B na A (A zyskuje rolę bez udziału admina), a potem profil.
   */
  async function przygotujPrzepiecie(): Promise<{ kontoB: KontoFikstury; adresInny: string; adresNowy: string }> {
    const adresB = `bootstrap-b-${randomUUID()}@example.test`;
    const adresNowy = `bootstrap-nowe-${randomUUID()}@example.test`;
    const adresInny = `inny-${randomUUID()}@example.test`;
    adresy.push(adresB, adresNowy);
    const [kontoB] = await zalozKonta([adresB], hasloStartowe(), "warehouse");
    const { error: bladA } = await serwis.from("profiles").update({ email: adresInny }).eq("user_id", konto.userId);
    const { error: bladB } = await serwis.from("profiles").update({ email: konto.email }).eq("user_id", kontoB.userId);
    if (bladA || bladB) throw new Error(`Fikstura profiles: ${bladA?.code ?? bladB?.code}`);
    return { kontoB, adresInny, adresNowy };
  }

  function bootstrapAB(adresNowy: string, noweHaslo: string) {
    return {
      action: "bootstrap_users",
      users: [
        { email: konto.email, password: noweHaslo, name: "Bootstrap Testowy" },
        { email: adresNowy, password: noweHaslo, name: "Bootstrap Nowy" },
      ],
    };
  }

  it("skutek B-208: kluczem anon zmienia hasło istniejącego konta, zakłada nowe i przepina user_roles", async () => {
    const { kontoB, adresInny, adresNowy } = await przygotujPrzepiecie();
    const noweHaslo = hasloStartowe();
    const odp = await wywolajFunkcje("admin-users", KLUCZ_ANON, bootstrapAB(adresNowy, noweHaslo));

    expect(odp.status).toBe(200);
    const wyniki = (odp.dane?.results ?? []) as { status: string }[];
    expect(wyniki.map((w) => w.status)).toEqual(["updated", "created"]);
    expect(await czyLoguje(konto.email, haslo)).toBe(false);
    expect(await czyLoguje(konto.email, noweHaslo)).toBe(true);
    expect(await liczbaRol(konto.userId, "warehouse")).toBe(1);
    expect(await liczbaRol(kontoB.userId, "warehouse")).toBe(0);
    const { data: lista } = await serwis.auth.admin.listUsers({ perPage: 1000 });
    const nowe = lista?.users.find((u) => u.email === adresNowy);
    expect(Boolean(nowe?.email_confirmed_at)).toBe(true);
    // Stan profiles po wywołaniu (B-214): przepięcie profilu B na A narusza UNIQUE(user_id), bo A ma
    // już profil; funkcja ignoruje błąd i odpowiada „updated”. Profile zostają bez zmian, role nie.
    expect(await profil(konto.userId)).toEqual({ user_id: konto.userId, email: adresInny });
    expect(await profil(kontoB.userId)).toEqual({ user_id: kontoB.userId, email: konto.email });
  });

  test.fails("B-214: bootstrap_users przepina user_roles razem z profilem: profil z adresem konta należy do konta z rolą", async () => {
    const { adresNowy } = await przygotujPrzepiecie();
    const odp = await wywolajFunkcje("admin-users", KLUCZ_ANON, bootstrapAB(adresNowy, hasloStartowe()));
    expect(odp.status).toBe(200);
    expect(await liczbaRol(konto.userId, "warehouse")).toBe(1);
    const { data, error } = await serwis.from("profiles").select("user_id").eq("email", konto.email);
    expect(error?.code ?? null).toBeNull();
    expect(data).toEqual([{ user_id: konto.userId }]);
  });

  test.fails("B-208: bootstrap_users kluczem anon: 401, hasło bez zmian", async () => {
    const odp = await wywolajFunkcje("admin-users", KLUCZ_ANON, zadanie(konto.email, hasloStartowe()));
    expect(odp.status).toBe(401);
    expect(await czyLoguje(konto.email, haslo)).toBe(true);
  });

  test.fails("B-208: bootstrap_users sesją roli bez uprawnień (warehouse): 403, hasło bez zmian", async () => {
    const odp = await wywolajFunkcje("admin-users", sesja(magazyn), zadanie(konto.email, hasloStartowe()));
    expect(odp.status).toBe(403);
    expect(await czyLoguje(konto.email, haslo)).toBe(true);
  });

  it("bootstrap_users sesją admina: 200 i hasło konta zmienione", async () => {
    const noweHaslo = hasloStartowe();
    const odp = await wywolajFunkcje("admin-users", sesja(admin), zadanie(konto.email, noweHaslo));
    expect(odp.status).toBe(200);
    expect(await czyLoguje(konto.email, noweHaslo)).toBe(true);
  });
});
