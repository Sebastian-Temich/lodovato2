import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasloStartowe, nowyAdres, profilKonta, usunKonta, zalozKonta, znajdzKonta } from "./fikstury/konta";
import { klientAnon, klientSerwisowy, SEED, zaloguj, type Sesja } from "./fikstury/srodowisko";

// O-6 (issue #11, Z-05, ADR-003 pkt 1–2): do N18 obca osoba zakładała konto przez signUp i sprawdzaliśmy, do
// czego ma dostęp. Od N18 (issue #260, W-92/K2, ADR-043 pkt 3) signUp jest odrzucony, a dostęp konta bez
// roli sprawdzamy na koncie fikstury z własnym hasłem (nie tymczasowym, żeby odmowa wynikała z braku roli).
// Oczekiwane (zasada najmniejszych uprawnień): konto bez roli nie czyta alertów, stanów, ruchów ani adresów
// punktów i nie składa zamówień B2B. B-201..B-204 naprawione w N2 (issue #37, ADR-007): zwykłe testy
// regresji (W-08). W-07/K3 (ADR-008): e-mail w profilu nowego konta równy adresowi konta Auth, porównany
// bez wypisywania adresów.

const serwis = klientSerwisowy();
const email = nowyAdres("bez-roli");
const adresObcy = nowyAdres("rejestracja");
const haslo = hasloStartowe();
let nowe: Sesja;
let stanTestowy: string | null = null;
const zamowieniaDoUsuniecia: string[] = [];

beforeAll(async () => {
  await zalozKonta([email], haslo);
  nowe = await zaloguj(email, haslo, "konto fikstury bez roli");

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
  await usunKonta([email, adresObcy]);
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

describe("O-6, W-92/K2: rejestracja obcej osoby i dostęp konta bez roli", () => {
  it("W-92/K2: signUp kluczem publicznym odrzucony, konto, profil i alert nie powstają", async () => {
    const { data, error } = await klientAnon().auth.signUp({
      email: adresObcy,
      password: hasloStartowe(),
      options: { data: { name: "Rejestracja Testowa" } },
    });
    expect(error).not.toBeNull();
    expect(data.session).toBeNull();
    expect((await znajdzKonta([adresObcy])).size).toBe(0);
    const profile = await serwis.from("profiles").select("id", { count: "exact", head: true }).eq("email", adresObcy);
    expect(profile.count).toBe(0);
    const alerty = await serwis
      .from("alerts")
      .select("id", { count: "exact", head: true })
      .like("message", `%(${adresObcy})%`);
    expect(alerty.count).toBe(0);
  });

  it("konto bez roli loguje się i ma profil", async () => {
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

  it("W-07/K3: e-mail w profilu po rejestracji równy adresowi konta Auth", async () => {
    // Odczyt kluczem service_role; porównanie jako wartość logiczna, żeby adresy nie trafiły do logu.
    const { data, error } = await serwis.auth.admin.getUserById(nowe.userId);
    expect(error).toBeNull();
    const profil = await profilKonta(nowe.userId);
    expect(typeof data.user?.email).toBe("string");
    expect(profil?.email === data.user?.email).toBe(true);
  });

  it("B-201: nowe konto bez roli nie czyta alertów (imiona i e-maile innych rejestracji)", async () => {
    // Warunek wstępny: w bazie są alerty innych rejestracji (bez ich treści w logu).
    const { count } = await serwis
      .from("alerts")
      .select("id", { count: "exact", head: true })
      .like("message", "Nowa rejestracja:%")
      .not("message", "like", `%(${email})%`);
    expect(count ?? 0).toBeGreaterThan(0);
    // Tylko id: treść alertów zawiera imiona i e-maile, które nie mogą trafić do logu joba.
    const { data, error } = await nowe.klient.from("alerts").select("id");
    expect(error).toBeNull();
    expect(data ?? []).toHaveLength(0);
  });

  it("B-202: nowe konto bez roli nie czyta stanów location_stocks", async () => {
    const { data, error } = await nowe.klient.from("location_stocks").select("id, location_id, quantity");
    expect(error).toBeNull();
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

  it("B-203: nowe konto bez roli nie czyta adresów pos_locations", async () => {
    const { data, error } = await nowe.klient.from("pos_locations").select("id, address");
    expect(error).toBeNull();
    expect(data ?? []).toHaveLength(0);
  });

  it("B-204: nowe konto bez roli nie składa zamówienia B2B przez submit_b2b_order", async () => {
    const { data, error } = await nowe.klient.rpc("submit_b2b_order", {
      _items: [{ flavor_id: await smak("smietanka"), quantity: 1 }],
      _notes: "T4: zamówienie z konta po rejestracji",
      _delivery_date: null,
      _client_request_id: randomUUID(),
    });
    const id = (data as { order_id?: string } | null)?.order_id;
    if (id) zamowieniaDoUsuniecia.push(id);
    expect(error?.message).toMatch(/^NOT_AUTHORIZED:/);
    expect(id).toBeUndefined();
  });
});
