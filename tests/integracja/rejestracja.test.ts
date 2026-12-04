import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, test } from "vitest";
import { usunKonta } from "./fikstury/konta-qa";
import { klientAnon, klientSerwisowy, SEED, type Sesja } from "./fikstury/srodowisko";

// O-6 (issue #11, Z-05, ADR-003 pkt 1–2): obca osoba zakłada konto przez signUp na lokalnym Auth i
// sprawdzamy, do czego ma dostęp. Oczekiwane (zasada najmniejszych uprawnień): konto bez roli nie
// czyta alertów, stanów, ruchów ani adresów punktów i nie składa zamówień B2B. Rozbieżność z kodem
// to znany błąd: test.fails z B-2NN (bez napraw w M1, ADR-003).

const serwis = klientSerwisowy();
const email = `rejestracja-${randomUUID()}@example.test`;
const haslo = `rejestracja-${randomUUID()}`;
let nowe: Sesja;
let stanTestowy: string | null = null;
const zamowieniaDoUsuniecia: string[] = [];

beforeAll(async () => {
  const klient = klientAnon();
  const { data, error } = await klient.auth.signUp({
    email,
    password: haslo,
    options: { data: { name: "Rejestracja Testowa" } },
  });
  if (error || !data.session || !data.user) {
    throw new Error(`signUp nie dał sesji (${error?.status ?? "brak sesji"})`);
  }
  nowe = { klient, token: data.session.access_token, userId: data.user.id };

  // Seed nie ma wierszy location_stocks (migracja 20260429081307 czyści tabelę): jeden wiersz
  // testowy, żeby odczyt „0 wierszy” znaczył brak dostępu, a nie pustą tabelę.
  const { data: wiersz, error: bladStanu } = await serwis
    .from("location_stocks")
    .insert({ location_id: SEED.punktRynek, flavor_id: await smak("smietanka"), quantity: 5 })
    .select("id")
    .single();
  if (bladStanu && bladStanu.code !== "23505") throw new Error(`location_stocks: ${bladStanu.code}`);
  stanTestowy = wiersz?.id ?? null;
});

afterAll(async () => {
  for (const id of zamowieniaDoUsuniecia) await serwis.from("b2b_orders").delete().eq("id", id);
  if (stanTestowy) await serwis.from("location_stocks").delete().eq("id", stanTestowy);
  await usunKonta([email]);
});

async function smak(slug: string): Promise<string> {
  const { data, error } = await serwis.from("flavors").select("id").eq("slug", slug).single();
  if (error || !data) throw new Error(`Brak smaku ${slug} w seedzie`);
  return data.id as string;
}

async function liczbaWierszy(tabela: string): Promise<number> {
  const { count, error } = await serwis.from(tabela).select("*", { count: "exact", head: true });
  if (error) throw new Error(`${tabela}: ${error.code}`);
  return count ?? 0;
}

describe("O-6: rejestracja obcej osoby (signUp na lokalnym Auth)", () => {
  it("signUp daje od razu sesję, profil i konto bez roli", async () => {
    expect(nowe.token).not.toBe("");
    const { data: role, error } = await nowe.klient.from("user_roles").select("role").eq("user_id", nowe.userId);
    expect(error).toBeNull();
    expect(role).toHaveLength(0);
    const { count } = await serwis
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("user_id", nowe.userId);
    expect(count).toBe(1);
  });

  it("w bazie są alerty, stany, ruchy i lokalizacje (warunek wstępny testów dostępu)", async () => {
    expect(await liczbaWierszy("alerts")).toBeGreaterThan(0);
    expect(await liczbaWierszy("location_stocks")).toBeGreaterThan(0);
    expect(await liczbaWierszy("inventory_moves")).toBeGreaterThan(0);
    expect(await liczbaWierszy("pos_locations")).toBeGreaterThan(0);
  });

  test.fails("B-201: nowe konto bez roli nie czyta alertów (imiona i e-maile innych rejestracji)", async () => {
    // Tylko id: treść alertów zawiera imiona i e-maile, które nie mogą trafić do logu joba.
    const { data } = await nowe.klient.from("alerts").select("id");
    expect(data ?? []).toHaveLength(0);
  });

  test.fails("B-202: nowe konto bez roli nie czyta stanów location_stocks", async () => {
    const { data } = await nowe.klient.from("location_stocks").select("id, location_id, quantity");
    expect(data ?? []).toHaveLength(0);
  });

  it("nowe konto bez roli nie czyta ruchów inventory_moves (0 wierszy)", async () => {
    const { data, error } = await nowe.klient.from("inventory_moves").select("id");
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("nowe konto bez roli nie zapisuje ruchu do inventory_moves (RLS, 42501)", async () => {
    const { error } = await nowe.klient.from("inventory_moves").insert({
      batch_id: SEED.partiaSmietanka,
      from_location: SEED.mroznia,
      to_location: SEED.auto1,
      quantity: 1,
      type: "transfer",
      batch_type: "full",
      notes: `T4-rejestracja-${nowe.userId}`,
    });
    expect(error?.code).toBe("42501");
    const { count } = await serwis
      .from("inventory_moves")
      .select("id", { count: "exact", head: true })
      .eq("notes", `T4-rejestracja-${nowe.userId}`);
    expect(count).toBe(0);
  });

  test.fails("B-203: nowe konto bez roli nie czyta adresów pos_locations", async () => {
    const { data } = await nowe.klient.from("pos_locations").select("id, address");
    expect(data ?? []).toHaveLength(0);
  });

  test.fails("B-204: nowe konto bez roli nie składa zamówienia B2B przez submit_b2b_order", async () => {
    const { data, error } = await nowe.klient.rpc("submit_b2b_order", {
      _items: [{ flavor_id: await smak("smietanka"), quantity: 1 }],
      _notes: "T4: zamówienie z konta po rejestracji",
      _delivery_date: null,
      _client_request_id: randomUUID(),
    });
    const id = (data as { order_id?: string } | null)?.order_id;
    if (id) zamowieniaDoUsuniecia.push(id);
    expect(error).not.toBeNull();
    expect(id).toBeUndefined();
  });
});
