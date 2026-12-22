import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { hasloStartowe, nowyAdres, usunKonta, zalozKonta } from "./fikstury/konta";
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

// Edge function update-b2b-order (issue #11, ADR-003 pkt 2, karta F-09): wywołanie bez nagłówka,
// kluczem anon, sesją roli bez uprawnień (warehouse) i sesją admina. Zamówienie „złożone” z seeda
// (Śmietanka × 3); skutki (pozycje i rezerwacje) odczytane kluczem service_role.

const serwis = klientSerwisowy();
const ZAMOWIENIE = SEED.zamowienieZlozone;
let admin: Sesja;
let magazyn: Sesja;

interface Pozycja {
  flavor_id: string;
  quantity: number;
  price: number;
}
let pierwotne: Pozycja[];

async function pozycje(): Promise<Pozycja[]> {
  const { data, error } = await serwis
    .from("b2b_order_items")
    .select("flavor_id, quantity, price")
    .eq("order_id", ZAMOWIENIE);
  if (error) throw new Error(`b2b_order_items: ${error.code}`);
  return (data ?? []) as Pozycja[];
}

async function rezerwacje(): Promise<{ quantity: number; is_active: boolean }[]> {
  const { data, error } = await serwis
    .from("b2b_reservations")
    .select("quantity, is_active")
    .eq("order_id", ZAMOWIENIE);
  if (error) throw new Error(`b2b_reservations: ${error.code}`);
  return (data ?? []) as { quantity: number; is_active: boolean }[];
}

function edycja(ilosc: number) {
  return {
    orderId: ZAMOWIENIE,
    items: pierwotne.map((p) => ({ flavorId: p.flavor_id, quantity: ilosc, price: p.price })),
  };
}

beforeAll(async () => {
  admin = await zaloguj(SEED.admin.email, HASLO_SEED, "admin z seeda");
  magazyn = await zaloguj(SEED.magazyn.email, HASLO_SEED, "magazyn z seeda");
});

beforeEach(async () => {
  pierwotne = await pozycje();
  expect(pierwotne).toHaveLength(1);
});

afterEach(async () => {
  // Przywrócenie zamówienia z seeda tą samą funkcją (sesja admina), gdy test je zmienił.
  const teraz = await pozycje();
  if (teraz.length !== 1 || teraz[0].quantity !== pierwotne[0].quantity) {
    const odp = await wywolajFunkcje("update-b2b-order", sesja(admin), {
      orderId: ZAMOWIENIE,
      items: pierwotne.map((p) => ({ flavorId: p.flavor_id, quantity: p.quantity, price: p.price })),
    });
    if (odp.status !== 200) throw new Error(`Przywrócenie zamówienia z seeda: ${odp.status}`);
  }
});

describe("update-b2b-order", () => {
  it("bez nagłówka Authorization: 401, pozycje bez zmian", async () => {
    const odp = await wywolajFunkcje("update-b2b-order", BEZ_NAGLOWKA, edycja(1));
    expect(odp.status).toBe(401);
    expect((await pozycje())[0].quantity).toBe(pierwotne[0].quantity);
  });

  it("kluczem anon: 401, pozycje bez zmian", async () => {
    const odp = await wywolajFunkcje("update-b2b-order", KLUCZ_ANON, edycja(1));
    expect(odp.status).toBe(401);
    expect((await pozycje())[0].quantity).toBe(pierwotne[0].quantity);
  });

  it("sesją roli bez uprawnień (warehouse): 403, pozycje bez zmian", async () => {
    const odp = await wywolajFunkcje("update-b2b-order", sesja(magazyn), edycja(1));
    expect(odp.status).toBe(403);
    expect((await pozycje())[0].quantity).toBe(pierwotne[0].quantity);
  });

  it("sesją admina: 200, pozycja i aktywna rezerwacja mają nową ilość (F-09)", async () => {
    const nowa = pierwotne[0].quantity - 1;
    const odp = await wywolajFunkcje("update-b2b-order", sesja(admin), edycja(nowa));
    expect(odp.status).toBe(200);
    const po = await pozycje();
    expect(po).toHaveLength(1);
    expect(po[0].quantity).toBe(nowa);
    expect(await rezerwacje()).toEqual([{ quantity: nowa, is_active: true }]);
  });
});

// N18 (issue #261, T76; W-93/K7, ADR-043 pkt 2): funkcja działa kluczem service_role, który omija blokadę w
// bazie, więc sama odmawia kontu z hasłem tymczasowym. Klient B2B także przed N18 dostawał 403 (brak roli).
describe("update-b2b-order: konto z hasłem tymczasowym (N18, W-93/K7)", () => {
  for (const [rola, kodPoZmianie] of [
    ["admin", 200],
    ["b2b_client", 403],
  ] as const) {
    it(`${rola}: 403 i pozycje bez zmian, a po haslo_zakoncz_zmiane ${kodPoZmianie} jak przed N18`, async () => {
      const email = nowyAdres("b2b-order-tymczasowe");
      const haslo = hasloStartowe();
      try {
        const [konto] = await zalozKonta([email], haslo, rola, { tymczasowe: true });
        const nowa = pierwotne[0].quantity - 1;

        const przed = await zaloguj(email, haslo, `${rola} z hasłem tymczasowym`);
        const odmowa = await wywolajFunkcje("update-b2b-order", sesja(przed), edycja(nowa));
        expect(odmowa.status).toBe(403);
        expect(await pozycje()).toEqual(pierwotne);

        expect((await serwis.rpc("haslo_zakoncz_zmiane", { _user_id: konto.userId })).error).toBeNull();
        const po = await zaloguj(email, haslo, `${rola} po zmianie hasła`);
        const odp = await wywolajFunkcje("update-b2b-order", sesja(po), edycja(nowa));
        expect(odp.status).toBe(kodPoZmianie);
        expect((await pozycje())[0].quantity).toBe(kodPoZmianie === 200 ? nowa : pierwotne[0].quantity);
      } finally {
        await usunKonta([email]);
      }
    });
  }
});

// N7 (issue #70, T19; W-40/K1, K2, ADR-022 pkt 3, ADR-024 pkt 5): na nowej bazie funkcja serwerowa woła
// public.zamien_pozycje_zamowienia_b2b tokenem administratora. Przypadki niżej rozróżniają funkcję bazy od
// zapisu krok po kroku: przy nieistniejącym smaku zapis krok po kroku zostawiłby zamówienie bez pozycji,
// a ilość 0 zapisałby bez błędu.
describe("update-b2b-order: edycja przez funkcję bazy (N7, B-615)", () => {
  const SMAK_SPOZA_BAZY = "f0000000-0000-4000-8000-0000000000ff";

  async function innySmak(): Promise<string> {
    const { data, error } = await serwis
      .from("flavors")
      .select("id")
      .neq("id", pierwotne[0].flavor_id)
      .order("slug")
      .limit(1)
      .single();
    if (error || !data) throw new Error(`flavors: ${error?.code ?? "brak"}`);
    return (data as { id: string }).id;
  }

  it("B-615, W-40/K1: sesją admina zamiana na 2 pozycje: 200, dokładnie 2 pozycje i 2 aktywne rezerwacje", async () => {
    const drugi = await innySmak();
    const odp = await wywolajFunkcje("update-b2b-order", sesja(admin), {
      orderId: ZAMOWIENIE,
      items: [
        { flavorId: pierwotne[0].flavor_id, quantity: 2, price: pierwotne[0].price },
        { flavorId: drugi, quantity: 1, price: 7 },
      ],
    });
    expect(odp.status).toBe(200);
    const po = (await pozycje()).map((p) => `${p.flavor_id}|${p.quantity}`).sort();
    expect(po).toEqual([`${pierwotne[0].flavor_id}|2`, `${drugi}|1`].sort());
    const rez = (await rezerwacje()).map((r) => `${r.quantity}|${r.is_active}`).sort();
    expect(rez).toEqual(["1|true", "2|true"]);
  });

  it("B-615, W-40/K2: nieistniejący smak: 500, pozycje i rezerwacje jak przed edycją", async () => {
    const rezerwacjePrzed = await rezerwacje();
    const odp = await wywolajFunkcje("update-b2b-order", sesja(admin), {
      orderId: ZAMOWIENIE,
      items: [
        { flavorId: pierwotne[0].flavor_id, quantity: 1, price: pierwotne[0].price },
        { flavorId: SMAK_SPOZA_BAZY, quantity: 1, price: 1 },
      ],
    });
    expect(odp.status).toBe(500);
    expect(await pozycje()).toEqual(pierwotne);
    expect(await rezerwacje()).toEqual(rezerwacjePrzed);
  });

  it("B-615, ADR-022 pkt 3: ilość 0: 500 i dane bez zmian (kontrola funkcji bazy)", async () => {
    const rezerwacjePrzed = await rezerwacje();
    const odp = await wywolajFunkcje("update-b2b-order", sesja(admin), edycja(0));
    expect(odp.status).toBe(500);
    expect(await pozycje()).toEqual(pierwotne);
    expect(await rezerwacje()).toEqual(rezerwacjePrzed);
  });
});

// N13 (issue #150, T51; W-77 grupa 5, backlog: review PR #74 i T-70): odpowiedź 500 ma ogólny komunikat,
// bez treści błędu bazy (nazwy ograniczenia, klucza, kodu SQLSTATE ani wartości z żądania). Ekran nie
// pokazuje treści odpowiedzi 500 (useAdminB2BOrders: błąd z supabase.functions.invoke), więc zachowanie
// dla użytkownika się nie zmienia.
describe("update-b2b-order: odpowiedź 500 bez treści błędu bazy (N13, W-77)", () => {
  const SMAK_SPOZA_BAZY = "f0000000-0000-4000-8000-0000000000ff";
  const OGOLNY_KOMUNIKAT = "Nie udało się zapisać zmian zamówienia";

  it("nieistniejący smak (błąd klucza obcego): 500 z ogólnym komunikatem, bez nazwy ograniczenia i identyfikatora", async () => {
    const odp = await wywolajFunkcje("update-b2b-order", sesja(admin), {
      orderId: ZAMOWIENIE,
      items: [{ flavorId: SMAK_SPOZA_BAZY, quantity: 1, price: 1 }],
    });
    expect(odp.status).toBe(500);
    expect(odp.dane).toEqual({ error: OGOLNY_KOMUNIKAT });
    const tresc = JSON.stringify(odp.dane);
    expect(tresc).not.toMatch(/foreign key|violates|constraint|fkey|23503/i);
    expect(tresc).not.toContain(SMAK_SPOZA_BAZY);
  });

  it("ilość 0 (odmowa funkcji bazy): 500 z tym samym ogólnym komunikatem", async () => {
    const odp = await wywolajFunkcje("update-b2b-order", sesja(admin), edycja(0));
    expect(odp.status).toBe(500);
    expect(odp.dane).toEqual({ error: OGOLNY_KOMUNIKAT });
  });
});
