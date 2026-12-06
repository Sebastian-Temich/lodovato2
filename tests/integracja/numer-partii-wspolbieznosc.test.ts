import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { usunPartie } from "./fikstury/partie";
import { HASLO_SEED, klientSerwisowy, SEED, zaloguj, type Sesja } from "./fikstury/srodowisko";

// B-604, W-34/K3 (issue #67, T16, N7, ADR-023): dwie równoległe rejestracje partii tego samego smaku w
// tym samym dniu dostają różne, kolejne numery. Given smak bez partii, When dwie sesje kierownika
// produkcji jednocześnie wołają POST /rest/v1/rpc/zarejestruj_partie, Then obie przechodzą, a numery
// to RRRRMMDD-slug-01 i RRRRMMDD-slug-02 (licznik pod blokadą doradczą smaku i dnia). Powtórzone
// POWTORZENIA razy, każde na nowym smaku.
//
// Przygotowanie (klucz service_role): smaki z unikalnym slugiem; konto produkcji z seeda
// (produkcja@example.test). Po teście: partie z ruchami i smaki usunięte.

const POWTORZENIA = 5;
const PRODUKCJA = { email: "produkcja@example.test", id: "a0000000-0000-4000-8000-000000000003" };

const serwis = klientSerwisowy();
const smaki: string[] = [];
const partie: string[] = [];
let produkcja1: Sesja;
let produkcja2: Sesja;

async function nowySmak(): Promise<{ id: string; slug: string }> {
  const slug = `it-b604-${randomUUID().slice(0, 8)}`;
  const { data, error } = await serwis
    .from("flavors")
    .insert({ name: `IT B-604 ${slug}`, slug, category: "Klasyczne", color: "#FEF3C7", is_active: true })
    .select("id")
    .single();
  if (error || !data) throw new Error(`Fikstura smaku: nie założono smaku (${error?.code ?? "?"})`);
  smaki.push(data.id as string);
  return { id: data.id as string, slug };
}

/** Dzień w Europe/Warsaw jako RRRRMMDD. */
function dzienWarszawa(chwila = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(chwila).replaceAll("-", "");
}

beforeAll(async () => {
  produkcja1 = await zaloguj(PRODUKCJA.email, HASLO_SEED, "produkcja z seeda (sesja 1)");
  produkcja2 = await zaloguj(PRODUKCJA.email, HASLO_SEED, "produkcja z seeda (sesja 2)");
  expect(produkcja1.userId).toBe(PRODUKCJA.id);
});

afterAll(async () => {
  await usunPartie(partie);
  if (smaki.length > 0) await serwis.from("flavors").delete().in("id", smaki);
});

describe("B-604, W-34/K3: równoległe rejestracje partii tego samego smaku", () => {
  it(`B-604: dwie sesje jednocześnie rejestrują partię smaku: obie przechodzą, numery -01 i -02 (${POWTORZENIA} powtórzeń)`, async () => {
    expect(SEED.mroznia).toBe("4e26573c-b007-4136-aea4-c2ba110dcda2");
    for (let i = 0; i < POWTORZENIA; i++) {
      const smak = await nowySmak();
      const dzien = dzienWarszawa();
      const rejestracja = (s: Sesja) =>
        s.klient.rpc("zarejestruj_partie", { _flavor_id: smak.id, _quantity: 2, _batch_type: "full", _weight_net_total: 8000 });
      const wyniki = await Promise.all([rejestracja(produkcja1), rejestracja(produkcja2)]);

      for (const w of wyniki) {
        expect(w.error, `powtórzenie ${i + 1}: błąd rejestracji`).toBeNull();
        partie.push((w.data as { id: string }).id);
      }
      const numery = wyniki.map((w) => (w.data as { batch_number: string }).batch_number).sort();
      const dzienPo = dzienWarszawa();
      expect([dzien, dzienPo], `powtórzenie ${i + 1}: dzień numeru`).toContain(numery[0].slice(0, 8));
      const d = numery[0].slice(0, 8);
      expect(numery, `powtórzenie ${i + 1}: różne, kolejne numery`).toEqual([`${d}-${smak.slug}-01`, `${d}-${smak.slug}-02`]);

      const { data: ruchy, error } = await serwis
        .from("inventory_moves")
        .select("batch_id, type, to_location, quantity")
        .in("batch_id", wyniki.map((w) => (w.data as { id: string }).id));
      expect(error).toBeNull();
      expect(ruchy, `powtórzenie ${i + 1}: po jednym ruchu production do Mroźni`).toHaveLength(2);
      for (const r of ruchy ?? []) {
        expect(r).toMatchObject({ type: "production", to_location: SEED.mroznia, quantity: 2 });
      }
    }
  });
});
