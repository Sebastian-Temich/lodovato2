import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasloStartowe, nowyAdres, usunKonta, zalozKonta } from "./fikstury/konta";
import { stanPartii, usunPartie, zalozPartieWLokalizacji } from "./fikstury/partie";
import { HASLO_SEED, klientSerwisowy, SEED, zaloguj, type Sesja } from "./fikstury/srodowisko";

// B-609, W-10/K3 (issue #43, N3, ADR-011): dwa równoległe wydania tej samej partii z tej samej
// lokalizacji nie schodzą razem poniżej zera. Given partia z N szt. w Mroźni, When dwie sesje magazynu
// jednocześnie wydają po N szt. (POST /rest/v1/inventory_moves, trigger block_negative_stock), Then
// jedno wydanie przechodzi, drugie dostaje „Niewystarczający stan magazynowy”, a suma ruchów partii w
// Mroźni = 0. Powtórzone POWTORZENIA razy, każde na nowej partii.
//
// Przygotowanie (klucz service_role): drugie konto magazynu (syntetyczne @example.test) i partie
// LOD-TEST-… z przyjęciem do Mroźni. Po teście: partie z ruchami i drugie konto usunięte.

const N = 3;
const POWTORZENIA = 5;

const serwis = klientSerwisowy();
const adresDrugiego = nowyAdres("magazyn-2-b609");
const partie: string[] = [];
let smietanka: string;
let magazyn1: Sesja;
let magazyn2: Sesja;

beforeAll(async () => {
  const { data: smak, error } = await serwis.from("flavors").select("id").eq("slug", "smietanka").single();
  if (error || !smak) throw new Error("Brak Śmietanki w seedzie");
  smietanka = smak.id as string;

  const haslo = hasloStartowe();
  await zalozKonta([adresDrugiego], haslo, "warehouse");
  magazyn1 = await zaloguj(SEED.magazyn.email, HASLO_SEED, "magazyn z seeda");
  magazyn2 = await zaloguj(adresDrugiego, haslo, "drugie konto magazynu");
});

afterAll(async () => {
  await usunPartie(partie);
  await usunKonta([adresDrugiego]);
});

describe("B-609, W-10/K3: równoległe wydania tej samej partii", () => {
  it(`B-609: dwie sesje jednocześnie wydają po ${N} szt. partii z ${N} szt.: jedno przechodzi, drugie dostaje „Niewystarczający stan magazynowy”, stan = 0 (${POWTORZENIA} powtórzeń)`, async () => {
    for (let i = 0; i < POWTORZENIA; i++) {
      const partia = await zalozPartieWLokalizacji(smietanka, SEED.mroznia, N, SEED.magazyn.id);
      partie.push(partia.id);
      expect(await stanPartii(partia.id, SEED.mroznia)).toBe(N);

      const wydanie = (s: Sesja) =>
        s.klient.from("inventory_moves").insert({
          batch_id: partia.id,
          from_location: SEED.mroznia,
          to_location: SEED.auto1,
          quantity: N,
          type: "transfer",
          created_by: s.userId,
        });
      const wyniki = await Promise.all([wydanie(magazyn1), wydanie(magazyn2)]);

      const udane = wyniki.filter((w) => !w.error);
      const odrzucone = wyniki.filter((w) => w.error);
      expect(udane, `powtórzenie ${i + 1}: liczba udanych wydań`).toHaveLength(1);
      expect(odrzucone, `powtórzenie ${i + 1}: liczba odrzuconych wydań`).toHaveLength(1);
      expect(odrzucone[0].error?.message ?? "").toMatch(/^Niewystarczający stan magazynowy/);
      expect(await stanPartii(partia.id, SEED.mroznia), `powtórzenie ${i + 1}: stan partii w Mroźni`).toBe(0);
    }
  });
});
