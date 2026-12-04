import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it, test } from "vitest";
import { ADRESY_QA, hasloStartowe, QA, usunKonta, usunKontaQa, zalozKonta } from "./fikstury/konta-qa";
import {
  BEZ_NAGLOWKA,
  HASLO_SEED,
  KLUCZ_ANON,
  klientAnon,
  klientSerwisowy,
  SEED,
  SUPABASE_URL,
  wywolajFunkcje,
  zaloguj,
} from "./fikstury/srodowisko";

// O-5 (issue #11, Z-05, ADR-003 pkt 2): wywołania bez logowania. Każde RPC i każda z 5 edge functions
// dostaje żądanie z publicznym kluczem anon (jest w paczce frontendu) i bez nagłówka. Oczekiwane:
// odmowa bez skutków. To, co dziś przechodzi bez autoryzacji, ma test.fails z B-2NN (bez napraw w M1).
// Skutki wywołań edge functions sprawdzają szczegółowo pliki edge-*.test.ts.

const serwis = klientSerwisowy();
const anon = klientAnon();
const znacznik = `T4-anon-${randomUUID()}`;

const ruch = {
  _batch_id: SEED.partiaSmietanka,
  _from_location: SEED.mroznia,
  _to_location: SEED.auto1,
  _quantity: 1,
  _type: "transfer",
  _batch_type: "full",
  _notes: znacznik,
  _created_by: SEED.admin.id, // podrobiony autor ruchu
};

async function liczbaRuchowTestu(): Promise<number> {
  const { count, error } = await serwis
    .from("inventory_moves")
    .select("id", { count: "exact", head: true })
    .eq("notes", znacznik);
  if (error) throw new Error(`inventory_moves: ${error.code}`);
  return count ?? 0;
}

async function rpcBezNaglowka(nazwa: string, argumenty: Record<string, unknown>): Promise<number> {
  const odp = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${nazwa}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(argumenty),
  });
  await odp.text();
  return odp.status;
}

describe("O-5: RPC bez logowania", () => {
  afterAll(async () => {
    await serwis.from("inventory_moves").delete().eq("notes", znacznik);
  });

  // Lokalne API przepuszcza żądanie bez apikey i Authorization jako rolę anon (CI run 47339035568:
  // safe_dispatch_move 200), więc „bez nagłówka” to ten sam błąd co klucz anon.
  test.fails("B-205: safe_dispatch_move bez nagłówka: API odrzuca żądanie (401), ruch nie powstaje", async () => {
    expect(await rpcBezNaglowka("safe_dispatch_move", ruch)).toBe(401);
    expect(await liczbaRuchowTestu()).toBe(0);
  });

  test.fails("B-205: safe_dispatch_move kluczem anon kończy się odmową (42501), ruch nie powstaje", async () => {
    const { error } = await anon.rpc("safe_dispatch_move", ruch);
    expect(error?.code).toBe("42501");
    expect(await liczbaRuchowTestu()).toBe(0);
  });

  // Bez nagłówka i kluczem anon RPC wchodzi do treści funkcji i wywraca się na crypt (HTTP 404 =
  // 42883, CI run 47339035568), a nie na braku uprawnień.
  test.fails("B-206: verify_employee_pin bez nagłówka: API odrzuca żądanie (401)", async () => {
    expect(await rpcBezNaglowka("verify_employee_pin", { _location_id: SEED.punktRynek, _pin: "0000" })).toBe(401);
  });

  test.fails("B-206: verify_employee_pin kluczem anon kończy się odmową (42501)", async () => {
    const { error } = await anon.rpc("verify_employee_pin", { _location_id: SEED.punktRynek, _pin: "0000" });
    expect(error?.code).toBe("42501");
  });

  test.fails("B-213: verify_employee_pin dla lidera punktu z poprawnym PIN-em zwraca pracownika (F-24)", async () => {
    const lider = await zaloguj(SEED.liderRynku.email, HASLO_SEED, "lider punktu z seeda");
    const { data, error } = await lider.klient.rpc("verify_employee_pin", {
      _location_id: SEED.punktRynek,
      _pin: SEED.pinPracownika,
    });
    expect(error?.code ?? null).toBeNull();
    expect((data as { employee_name?: string } | null)?.employee_name).toBe("Seed Sprzedawca");
  });

  test.fails("B-207: get_pos_live_shortages bez nagłówka: API odrzuca żądanie (401)", async () => {
    expect(await rpcBezNaglowka("get_pos_live_shortages", { _location_id: SEED.punktRynek })).toBe(401);
  });

  test.fails("B-207: get_pos_live_shortages kluczem anon kończy się odmową (42501) bez danych", async () => {
    const { data, error } = await anon.rpc("get_pos_live_shortages", { _location_id: SEED.punktRynek });
    expect(error?.code).toBe("42501");
    expect(data ?? []).toHaveLength(0);
  });
});

describe("O-5: edge functions bez logowania", () => {
  const bootstrapEmail = `anon-bootstrap-${randomUUID()}@example.test`;
  const bootstrap = {
    action: "bootstrap_users",
    users: [{ email: bootstrapEmail, password: hasloStartowe(), name: "Anon Bootstrap" }],
  };
  const edycjaZamowienia = { orderId: randomUUID(), items: [] };

  beforeEach(async () => {
    await usunKontaQa();
    await zalozKonta(Array.from(new Set([...QA.reset.cele, ...QA.sprzatanie.usun])), hasloStartowe());
  });

  afterEach(async () => {
    await usunKontaQa();
    await usunKonta([bootstrapEmail]);
  });

  it("fikstura zakłada konta qa-* z adresów w kodzie funkcji", () => {
    expect(ADRESY_QA.length).toBeGreaterThan(0);
  });

  const bezNaglowka: [string, unknown][] = [
    ["admin-users (list_users)", { action: "list_users" }],
    ["admin-users (bootstrap_users)", bootstrap],
    ["update-b2b-order", edycjaZamowienia],
    ["qa-create-driver", {}],
    ["qa-cleanup-users", {}],
    ["qa-reset-passwords", {}],
  ];

  for (const [opis, tresc] of bezNaglowka) {
    it(`${opis} bez nagłówka Authorization: 401`, async () => {
      const funkcja = opis.split(" ")[0];
      const odp = await wywolajFunkcje(funkcja, BEZ_NAGLOWKA, tresc);
      expect(odp.status).toBe(401);
    });
  }

  it("admin-users (list_users) kluczem anon: 401 (klucz anon nie jest sesją użytkownika)", async () => {
    const odp = await wywolajFunkcje("admin-users", KLUCZ_ANON, { action: "list_users" });
    expect(odp.status).toBe(401);
  });

  it("update-b2b-order kluczem anon: 401", async () => {
    const odp = await wywolajFunkcje("update-b2b-order", KLUCZ_ANON, edycjaZamowienia);
    expect(odp.status).toBe(401);
  });

  test.fails("B-208: admin-users (bootstrap_users) kluczem anon: 401", async () => {
    const odp = await wywolajFunkcje("admin-users", KLUCZ_ANON, bootstrap);
    expect(odp.status).toBe(401);
  });

  test.fails("B-209: qa-create-driver kluczem anon: 401", async () => {
    const odp = await wywolajFunkcje("qa-create-driver", KLUCZ_ANON);
    expect(odp.status).toBe(401);
  });

  test.fails("B-210: qa-cleanup-users kluczem anon: 401", async () => {
    const odp = await wywolajFunkcje("qa-cleanup-users", KLUCZ_ANON);
    expect(odp.status).toBe(401);
  });

  test.fails("B-211: qa-reset-passwords kluczem anon: 401", async () => {
    const odp = await wywolajFunkcje("qa-reset-passwords", KLUCZ_ANON);
    expect(odp.status).toBe(401);
  });
});
