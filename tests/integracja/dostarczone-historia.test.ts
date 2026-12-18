import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hasloStartowe, nowyAdres, usunKonta, zalozKonta } from "./fikstury/konta";
import { SEED, klientSerwisowy, zaloguj, type Sesja } from "./fikstury/srodowisko";

// Moduł hooków importuje klienta przeglądarki (import.meta.env); tu pytamy bazę sesją z fikstury.
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { pobierzDostarczone } from "@/hooks/useLogistics";

// Kolumna „Dostarczone” na tablicy logistyki (issue #224, T67; karta W-87, kryterium W-87/K2, R2, R3).
// Punkt wejścia: pobierzDostarczone, zapytanie hooka useZamowieniaDostarczone (kolumna w Kompletacji),
// wykonane sesją logistyka (RLS jak w przeglądarce).
//
// - W-87/K2: Given dostawa potwierdzona przez odbiorcę 8 dni temu i druga 1 dzień temu, when logistyk
//   pobiera dane tablicy, then jest tylko ta sprzed 1 dnia, a zamówienie sprzed 8 dni dalej istnieje w
//   bazie ze statusem delivered (R3: nic nie jest usuwane).
//
// Przygotowanie (klucz service_role, tylko lokalny Supabase): konta logistyka i klienta B2B
// @example.test, dwa zamówienia B2B delivered, zlecenia i przystanki do Punktu Rynek z seeda; po teście
// wszystko jest usuwane.

const serwis = klientSerwisowy();
const adresLogistyka = nowyAdres("w87-dostarczone-logistyk");
const adresKlienta = nowyAdres("w87-dostarczone-klient");
const DOBA_MS = 24 * 60 * 60 * 1000;

let logistyk: Sesja;
const zamowienia: string[] = [];
const zlecenia: string[] = [];
const punkty: string[] = [];

function sprawdz<T>(wynik: { data: T | null; error: { code?: string } | null }, co: string): T {
  if (wynik.error || wynik.data === null) throw new Error(`${co} nie powiodło się (${wynik.error?.code ?? "brak danych"})`);
  return wynik.data;
}

/** Zamówienie B2B delivered, zlecenie i przystanek potwierdzony przez odbiorcę `dniTemu` dób temu. */
async function dostawaPotwierdzona(klientId: string, nazwa: string, dniTemu: number): Promise<{ zamowienie: string; punkt: string }> {
  const kiedy = new Date(Date.now() - dniTemu * DOBA_MS).toISOString();
  const zamowienie = sprawdz(
    await serwis
      .from("b2b_orders")
      .insert({ client_id: klientId, status: "delivered", delivery_date: kiedy.slice(0, 10), notes: `Integracja W-87 ${nazwa}` })
      .select("id")
      .single(),
    "Wstawienie zamówienia B2B",
  ) as { id: string };
  zamowienia.push(zamowienie.id);
  const zlecenie = sprawdz(
    await serwis
      .from("transfer_orders")
      .insert({ recipient_type: "b2b", recipient_id: SEED.punktRynek, recipient_name: nazwa, order_id: zamowienie.id })
      .select("id")
      .single(),
    "Wstawienie zlecenia",
  ) as { id: string };
  zlecenia.push(zlecenie.id);
  const punkt = sprawdz(
    await serwis
      .from("delivery_points")
      .insert({
        location_id: SEED.punktRynek,
        transfer_order_id: zlecenie.id,
        name: nazwa,
        address: "ul. Testowa 87, 00-001 Testowo",
        status: "delivered",
        delivery_date: kiedy.slice(0, 10),
        delivered_at: kiedy,
        recipient_confirmed: true,
        recipient_confirmed_at: kiedy,
      })
      .select("id")
      .single(),
    "Wstawienie przystanku",
  ) as { id: string };
  punkty.push(punkt.id);
  return { zamowienie: zamowienie.id, punkt: punkt.id };
}

let wczoraj: { zamowienie: string; punkt: string };
let sprzedTygodnia: { zamowienie: string; punkt: string };

beforeAll(async () => {
  const haslo = hasloStartowe();
  await zalozKonta([adresLogistyka], haslo, "logistics");
  const [klient] = await zalozKonta([adresKlienta], hasloStartowe(), "b2b_client");
  wczoraj = await dostawaPotwierdzona(klient.userId, "Integracja W-87 potwierdzona wczoraj", 1);
  sprzedTygodnia = await dostawaPotwierdzona(klient.userId, "Integracja W-87 potwierdzona 8 dni temu", 8);
  logistyk = await zaloguj(adresLogistyka, haslo, "logistyk fikstury");
});

afterAll(async () => {
  if (punkty.length > 0) await serwis.from("delivery_points").delete().in("id", punkty);
  if (zlecenia.length > 0) await serwis.from("transfer_orders").delete().in("id", zlecenia);
  if (zamowienia.length > 0) await serwis.from("b2b_orders").delete().in("id", zamowienia);
  await usunKonta([adresLogistyka, adresKlienta]);
});

describe("W-87: kolumna „Dostarczone” (dane tablicy logistyki)", () => {
  it("W-87/K2: dostawy sprzed 8 dni nie ma na tablicy, a zamówienie dalej istnieje w bazie ze statusem delivered", async () => {
    const dane = await pobierzDostarczone(logistyk.klient as unknown as Parameters<typeof pobierzDostarczone>[0]);

    const id = dane.map((d) => d.id);
    expect(id).toContain(wczoraj.punkt);
    expect(id).not.toContain(sprzedTygodnia.punkt);
    const karta = dane.find((d) => d.id === wczoraj.punkt);
    expect(karta).toMatchObject({ zamowienieId: wczoraj.zamowienie, source: "b2b", odbiorca: "Integracja W-87 potwierdzona wczoraj" });
    expect(karta?.order_number).toBeTruthy();

    // R3: dane zostają w bazie (zamówienie i przystanek sprzed 8 dni).
    const zamowienie = sprawdz(
      await serwis.from("b2b_orders").select("id, status").eq("id", sprzedTygodnia.zamowienie).single(),
      "Odczyt zamówienia",
    ) as { id: string; status: string };
    expect(zamowienie.status).toBe("delivered");
    const punkt = sprawdz(
      await serwis.from("delivery_points").select("id, recipient_confirmed").eq("id", sprzedTygodnia.punkt).single(),
      "Odczyt przystanku",
    ) as { id: string; recipient_confirmed: boolean };
    expect(punkt.recipient_confirmed).toBe(true);
  });

  it("W-87 R2: granica 7 × 24 h liczona od chwili zapytania; ta sama dostawa sprzed 1 dnia znika, gdy „teraz” jest 6 dni później", async () => {
    const zaTydzien = new Date(Date.now() + 6 * DOBA_MS + 60 * 60 * 1000);
    const dane = await pobierzDostarczone(logistyk.klient as unknown as Parameters<typeof pobierzDostarczone>[0], zaTydzien);
    expect(dane.map((d) => d.id)).not.toContain(wczoraj.punkt);
  });
});
