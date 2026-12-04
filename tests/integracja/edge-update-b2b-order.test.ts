import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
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
