import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasloStartowe, nowyAdres, usunKonta, zalozKonta } from "./fikstury/konta";
import { klientSerwisowy, zaloguj, type Sesja } from "./fikstury/srodowisko";

// Numer zamówienia B2B przez API (issue #115, T30, N12; ADR-030 pkt 5, 8, 13; karta W-61, scenariusz O-1).
// Punkt wejścia: POST /rest/v1/rpc/submit_b2b_order (koszyk /b2b → „Złóż zamówienie”), INSERT do
// b2b_orders uruchamia trigger nadaj_numer_zamowienia_b2b.
//
// - W-61/K1: zamówienie klienta z punktem „Kawiarnia Tychy” zwraca order_number RRRRMMDD_kawiarniatychy
//   (dzień złożenia w czasie polskim, tu: dziś);
// - W-61/K8: ponowienie z tym samym _client_request_id zwraca ten sam numer i idempotent: true;
// - W-61/K3: dwa równoległe zamówienia tego samego klienta (Promise.all) są przyjęte, numery to baza i
//   baza_2, żadne nie kończy się błędem unikalności.
//
// Przygotowanie (klucz service_role, tylko lokalny Supabase): konto klienta hurtowego @example.test, jego
// punkt „Kawiarnia Tychy”, widoczność Śmietanki z zapasem. Zamówienia z tą samą bazą numeru z wcześniejszych
// przebiegów są usuwane przed testem. Po teście: zamówienia, punkt i konto usunięte, widoczność przywrócona.

const serwis = klientSerwisowy();
const adresy = [nowyAdres("n12-numer"), nowyAdres("n12-numer-rownolegle")];
const zadania = { k1: randomUUID(), k3a: randomUUID(), k3b: randomUUID() };
let smietanka: string;
let pierwotnaWidocznosc: number;
const punkty: string[] = [];
let klient: Sesja;
let klient2: Sesja;
let baza: string;
let baza2: string;

/** Dzień w Europe/Warsaw jako RRRRMMDD (format sv-SE to RRRR-MM-DD). */
function dzienPolski(chwila: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(chwila).replaceAll("-", "");
}

function zamow(s: Sesja, idZadania: string) {
  return s.klient.rpc("submit_b2b_order", {
    _items: [{ flavor_id: smietanka, quantity: 1 }],
    _notes: "T30: numer zamówienia",
    _delivery_date: null,
    _client_request_id: idZadania,
  });
}

beforeAll(async () => {
  const { data: smak, error } = await serwis
    .from("flavors")
    .select("id, b2b_visible_qty")
    .eq("slug", "smietanka")
    .single();
  if (error || !smak) throw new Error("Brak Śmietanki w seedzie");
  smietanka = smak.id as string;
  pierwotnaWidocznosc = Number(smak.b2b_visible_qty);

  const { data: rez } = await serwis
    .from("b2b_reservations")
    .select("quantity")
    .eq("flavor_id", smietanka)
    .eq("is_active", true);
  const zarezerwowane = (rez ?? []).reduce((s, r) => s + Number(r.quantity), 0);
  await serwis.from("flavors").update({ b2b_visible_qty: zarezerwowane + 10 }).eq("id", smietanka);

  const haslo = hasloStartowe();
  const konta = await zalozKonta(adresy, haslo, "b2b_client");
  const nazwy = ["Kawiarnia Tychy", "Lodziarnia Równoległa"];
  for (const [i, konto] of konta.entries()) {
    const { data: lokalizacja, error: bladPunktu } = await serwis
      .from("pos_locations")
      .insert({ name: nazwy[i], address: "ul. Testowa 30, 00-001 Testowo", type: "b2b", leader_id: konto.userId })
      .select("id")
      .single();
    if (bladPunktu || !lokalizacja) throw new Error(`Punkt klienta ${i} nie powstał (${bladPunktu?.code ?? "?"})`);
    punkty.push(lokalizacja.id as string);
  }
  klient = await zaloguj(adresy[0], haslo, "klient B2B N12");
  klient2 = await zaloguj(adresy[1], haslo, "drugi klient B2B N12");

  const dzien = dzienPolski(new Date());
  baza = `${dzien}_kawiarniatychy`;
  baza2 = `${dzien}_lodziarniarownolegla`;
  // Zamówienia z tą samą bazą numeru z poprzednich przebiegów na tej samej bazie lokalnej.
  await serwis.from("b2b_orders").delete().like("order_number", `${baza}%`);
  await serwis.from("b2b_orders").delete().like("order_number", `${baza2}%`);
});

afterAll(async () => {
  await serwis.from("b2b_orders").delete().in("client_request_id", Object.values(zadania));
  if (punkty.length) await serwis.from("pos_locations").delete().in("id", punkty);
  if (smietanka) await serwis.from("flavors").update({ b2b_visible_qty: pierwotnaWidocznosc }).eq("id", smietanka);
  await usunKonta(adresy);
});

describe("W-61: numer zamówienia B2B przez rpc/submit_b2b_order", () => {
  it("W-61/K1: zamówienie klienta z punktem „Kawiarnia Tychy” zwraca order_number RRRRMMDD_kawiarniatychy", async () => {
    const { data, error } = await zamow(klient, zadania.k1);
    expect(error).toBeNull();
    const wynik = data as { order_id: string; order_number: string; idempotent: boolean };
    expect(wynik.idempotent).toBe(false);
    expect(wynik.order_number).toBe(baza);

    const { data: zapisane } = await serwis.from("b2b_orders").select("order_number").eq("id", wynik.order_id).single();
    expect(zapisane?.order_number).toBe(baza);
  });

  it("W-61/K8: ponowienie z tym samym _client_request_id zwraca ten sam numer i idempotent: true", async () => {
    const { data: pierwszy } = await serwis.from("b2b_orders").select("id, order_number").eq("client_request_id", zadania.k1).single();
    const { data, error } = await zamow(klient, zadania.k1);
    expect(error).toBeNull();
    expect(data).toEqual({ order_id: pierwszy?.id, order_number: baza, idempotent: true });

    const { count } = await serwis
      .from("b2b_orders")
      .select("id", { count: "exact", head: true })
      .eq("client_request_id", zadania.k1);
    expect(count).toBe(1);
  });

  it("W-61/K3: dwa równoległe pierwsze zamówienia dnia klienta są przyjęte z numerami baza i baza_2, bez błędu unikalności", async () => {
    const wyniki = await Promise.all([zamow(klient2, zadania.k3a), zamow(klient2, zadania.k3b)]);
    expect(wyniki.map((w) => w.error)).toEqual([null, null]);
    const numery = wyniki.map((w) => (w.data as { order_number: string }).order_number).sort();
    expect(numery).toEqual([baza2, `${baza2}_2`]);
  });
});
