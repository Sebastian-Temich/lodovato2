// B-114 (issue #91, T22, N10; karta W-50/K6, K7, K10; ADR-028 pkt 8): komunikaty błędów limitu alokacji
// z bazy (parseB2BError) i wykorzystanie limitu w katalogu klienta hurtowego (useB2BAllocations) liczone
// tą samą regułą co baza: tydzień od poniedziałku i miesiąc kalendarzowy czasu polskiego [początek,
// koniec), bez zamówień anulowanych i odrzuconych, jedna pozycja na smak z najmniejszym pozostałym limitem.
import { describe, expect, test, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null }) }));

import { okresAlokacji, parseB2BError, policzLimity, type AlokacjaKlienta, type PozycjaZamowieniaKlienta } from "@/hooks/useB2B";

const SMIETANKA = "11111111-1111-4111-8111-111111111111";
const PISTACJA = "22222222-2222-4222-8222-222222222222";

/** Czwartek 2025-03-13 12:00 czasu polskiego (CET, +01:00): ta sama chwila co w pgTAP n10_limit_alokacji.sql. */
const CZWARTEK = new Date("2025-03-13T12:00:00+01:00");

function alokacja(id: string, flavorId: string, max: number, period: "weekly" | "monthly" | null, nazwa = "Śmietanka"): AlokacjaKlienta {
  return { id, flavor_id: flavorId, max_quantity: max, period, flavors: { name: nazwa } };
}

function pozycja(flavorId: string, ilosc: number, utworzono: string, status = "submitted"): PozycjaZamowieniaKlienta {
  return { flavor_id: flavorId, quantity: ilosc, b2b_orders: { created_at: utworzono, status } };
}

describe("B-114: parseB2BError rozpoznaje błędy limitu alokacji (W-50/K6)", () => {
  test("ALLOCATION_EXCEEDED tygodniowy: komunikat z nazwą smaku, pozostałą ilością i ilością w koszyku", () => {
    expect(parseB2BError("ALLOCATION_EXCEEDED:Śmietanka:weekly:6:11")).toBe(
      "Przekroczony limit smaku „Śmietanka” na ten tydzień: możesz zamówić jeszcze 6, w koszyku 11. Zmniejsz ilość w koszyku.",
    );
  });

  test("ALLOCATION_EXCEEDED miesięczny: „na ten miesiąc”", () => {
    expect(parseB2BError("ALLOCATION_EXCEEDED:Śmietanka:monthly:7:8")).toBe(
      "Przekroczony limit smaku „Śmietanka” na ten miesiąc: możesz zamówić jeszcze 7, w koszyku 8. Zmniejsz ilość w koszyku.",
    );
  });

  test("ALLOCATION_EXCEEDED w dowolnym miejscu komunikatu i dwukropek w nazwie smaku (pola od końca)", () => {
    expect(parseB2BError("P0001: ALLOCATION_EXCEEDED:Lody: Malina:weekly:0:2")).toBe(
      "Przekroczony limit smaku „Lody: Malina” na ten tydzień: możesz zamówić jeszcze 0, w koszyku 2. Zmniejsz ilość w koszyku.",
    );
  });

  test("ALLOCATION_MISSING: smak nie jest objęty limitami klienta", () => {
    expect(parseB2BError("ALLOCATION_MISSING:Pistacja")).toBe("Smak „Pistacja” nie jest objęty Twoimi limitami. Usuń go z koszyka.");
    expect(parseB2BError("błąd bazy: ALLOCATION_MISSING:Pistacja")).toBe(
      "Smak „Pistacja” nie jest objęty Twoimi limitami. Usuń go z koszyka.",
    );
  });

  // Pozostałe gałęzie jak przed N10 dla wejść z prefiksem. Surowy kod bez prefiksu od W-59 (issue #104)
  // daje konkretny komunikat zamiast ogólnego (linie z OVERBOOK bez prefiksu niżej).
  test("inne błędy bez zmian (OVERBOOK, NOT_B2B, INACTIVE, NOT_FOUND, EMPTY_CART, ogólny)", () => {
    expect(parseB2BError("P0001: OVERBOOK:Śmietanka:dostępne 3, zamówiono 5")).toBe(
      'Brak wystarczającej ilości "Śmietanka" (dostępne 3, zamówiono 5). Zaktualizuj koszyk.',
    );
    expect(parseB2BError("P0001: NOT_B2B:Mango:Smak niedostępny w B2B")).toBe('Smak "Mango" nie jest już dostępny w B2B.');
    expect(parseB2BError("P0001: INACTIVE:Mango:Smak nieaktywny")).toBe('Smak "Mango" został wyłączony.');
    expect(parseB2BError("P0001: NOT_FOUND:Smak nie istnieje")).toBe("Jeden ze smaków nie istnieje.");
    expect(parseB2BError("P0001: EMPTY_CART:Koszyk jest pusty")).toBe("Koszyk jest pusty.");
    expect(parseB2BError("")).toBe("Nie udało się złożyć zamówienia. Spróbuj ponownie.");
    // W-59/K1 (issue #104): surowy kod bazy bez prefiksu daje konkretny komunikat.
    expect(parseB2BError("OVERBOOK:Śmietanka:dostępne 3, zamówiono 5")).toBe(
      'Brak wystarczającej ilości "Śmietanka" (dostępne 3, zamówiono 5). Zaktualizuj koszyk.',
    );
    expect(parseB2BError("NOT_AUTHORIZED:Brak uprawnień do składania zamówień hurtowych")).toBe(
      "Nie udało się złożyć zamówienia. Spróbuj ponownie.",
    );
  });
});

// W-59 (issue #104, T28): kody odmowy submit_b2b_order rozpoznawane na początku komunikatu i po prefiksie.
describe("W-59: parseB2BError wyszukuje kod odmowy zamówienia hurtowego", () => {
  const TEKSTY: Array<[string, string]> = [
    ["OVERBOOK:Śmietanka:dostępne 3, zamówiono 5", 'Brak wystarczającej ilości "Śmietanka" (dostępne 3, zamówiono 5). Zaktualizuj koszyk.'],
    ["NOT_B2B:Mango:Smak niedostępny w B2B", 'Smak "Mango" nie jest już dostępny w B2B.'],
    ["INACTIVE:Mango:Smak nieaktywny", 'Smak "Mango" został wyłączony.'],
    ["NOT_FOUND:Smak nie istnieje", "Jeden ze smaków nie istnieje."],
    ["EMPTY_CART:Koszyk jest pusty", "Koszyk jest pusty."],
  ];

  test.each(TEKSTY)("K1, K2: kod bez prefiksu %s daje konkretny komunikat", (komunikat, oczekiwany) => {
    expect(parseB2BError(komunikat)).toBe(oczekiwany);
  });

  test.each(TEKSTY)("K3, R1: kod z prefiksem „P0001: ” %s daje ten sam komunikat co bez prefiksu", (komunikat, oczekiwany) => {
    expect(parseB2BError(`P0001: ${komunikat}`)).toBe(oczekiwany);
    expect(parseB2BError(`P0001: ${komunikat}`)).toBe(parseB2BError(komunikat));
  });

  test("Z3: OVERBOOK z dwukropkiem w nazwie smaku: nazwa do ostatniego dwukropka (bez i z prefiksem)", () => {
    const oczekiwany = 'Brak wystarczającej ilości "Lody: Malina" (dostępne 0, zamówiono 2). Zaktualizuj koszyk.';
    expect(parseB2BError("OVERBOOK:Lody: Malina:dostępne 0, zamówiono 2")).toBe(oczekiwany);
    expect(parseB2BError("P0001: OVERBOOK:Lody: Malina:dostępne 0, zamówiono 2")).toBe(oczekiwany);
  });

  test("K4, R3, Z2: pozostałe komunikaty bez zmian", () => {
    const ogolny = "Nie udało się złożyć zamówienia. Spróbuj ponownie.";
    expect(parseB2BError("")).toBe(ogolny);
    expect(parseB2BError("NOT_AUTHORIZED:Brak uprawnień do składania zamówień hurtowych")).toBe(ogolny);
    expect(parseB2BError("P0001: NOT_AUTHORIZED:Brak uprawnień do składania zamówień hurtowych")).toBe(ogolny);
    expect(parseB2BError("NOT_AUTHORIZED")).toBe(ogolny);
    expect(parseB2BError("Not authenticated")).toBe(ogolny);
    expect(parseB2BError("coś zupełnie innego")).toBe(ogolny);
    expect(parseB2BError("0A000: FOR UPDATE is not allowed with aggregate functions")).toBe(
      "Nie udało się złożyć zamówienia. Spróbuj ponownie za chwilę.",
    );
    expect(parseB2BError("aggregate functions are not allowed in FOR UPDATE")).toBe(
      "Nie udało się złożyć zamówienia. Spróbuj ponownie za chwilę.",
    );
    expect(parseB2BError("ALLOCATION_EXCEEDED:Śmietanka:weekly:6:11")).toBe(
      "Przekroczony limit smaku „Śmietanka” na ten tydzień: możesz zamówić jeszcze 6, w koszyku 11. Zmniejsz ilość w koszyku.",
    );
    expect(parseB2BError("ALLOCATION_MISSING:Pistacja")).toBe("Smak „Pistacja” nie jest objęty Twoimi limitami. Usuń go z koszyka.");
  });
});

describe("B-114: okres alokacji w czasie polskim (W-50 R2, ADR-028 pkt 3)", () => {
  test("tydzień od poniedziałku 0:00 do następnego poniedziałku 0:00 czasu polskiego", () => {
    expect(okresAlokacji("weekly", CZWARTEK)).toEqual({
      od: "2025-03-09T23:00:00.000Z",
      do: "2025-03-16T23:00:00.000Z",
    });
  });

  test("miesiąc kalendarzowy czasu polskiego", () => {
    expect(okresAlokacji("monthly", CZWARTEK)).toEqual({
      od: "2025-02-28T23:00:00.000Z",
      do: "2025-03-31T22:00:00.000Z",
    });
  });

  test("brak okresu liczy się jak tydzień", () => {
    expect(okresAlokacji(null, CZWARTEK)).toEqual(okresAlokacji("weekly", CZWARTEK));
  });

  test("niedziela 23:30 czasu polskiego należy do kończącego się tygodnia, poniedziałek 0:30 do nowego", () => {
    expect(okresAlokacji("weekly", new Date("2025-03-09T23:30:00+01:00")).od).toBe("2025-03-02T23:00:00.000Z");
    expect(okresAlokacji("weekly", new Date("2025-03-10T00:30:00+01:00")).od).toBe("2025-03-09T23:00:00.000Z");
  });

  test("granica dnia liczona w Polsce, nie w UTC: poniedziałek 0:30 czasu polskiego to jeszcze niedziela w UTC", () => {
    const poniedzialek = new Date("2025-03-09T23:30:00.000Z");
    expect(okresAlokacji("weekly", poniedzialek).od).toBe("2025-03-09T23:00:00.000Z");
  });

  test("tydzień ze zmianą czasu na letni ma 167 godzin", () => {
    const { od, do: koniec } = okresAlokacji("weekly", new Date("2025-03-26T12:00:00+01:00"));
    expect(od).toBe("2025-03-23T23:00:00.000Z");
    expect(koniec).toBe("2025-03-30T22:00:00.000Z");
  });
});

describe("B-114: limit w katalogu liczony jak w bazie (W-50/K7, K10, R3, R7, R10)", () => {
  test("K10: 10/tydz. i 15/mies., zamówione 8 w miesiącu przed tygodniem → dostępne 7 (limit miesięczny)", () => {
    const wynik = policzLimity(
      [alokacja("a-tydz", SMIETANKA, 10, "weekly"), alokacja("a-mies", SMIETANKA, 15, "monthly")],
      [pozycja(SMIETANKA, 8, "2025-03-05T12:00:00+01:00")],
      CZWARTEK,
    );
    expect(wynik).toHaveLength(1);
    expect(wynik[0]).toMatchObject({ id: "a-mies", flavorId: SMIETANKA, remaining: 7, used: 8, maxQuantity: 15, period: "monthly" });
  });

  test("K7: anulowane i odrzucone zamówienia nie zmniejszają limitu (alokacja 10/tydz., anulowane 4 → 10)", () => {
    const wynik = policzLimity(
      [alokacja("a", SMIETANKA, 10, "weekly")],
      [
        pozycja(SMIETANKA, 4, "2025-03-12T09:00:00+01:00", "cancelled"),
        pozycja(SMIETANKA, 3, "2025-03-12T10:00:00+01:00", "rejected"),
      ],
      CZWARTEK,
    );
    expect(wynik[0]).toMatchObject({ remaining: 10, used: 0 });
  });

  test("zamówienia w innych stanach liczą się (także zarchiwizowane: stan delivered)", () => {
    const wynik = policzLimity(
      [alokacja("a", SMIETANKA, 10, "weekly")],
      [pozycja(SMIETANKA, 4, "2025-03-11T09:00:00+01:00", "submitted"), pozycja(SMIETANKA, 2, "2025-03-12T09:00:00+01:00", "delivered")],
      CZWARTEK,
    );
    expect(wynik[0]).toMatchObject({ remaining: 4, used: 6 });
  });

  test("granica tygodnia: niedziela 23:30 nie liczy się, poniedziałek 0:30 się liczy", () => {
    const wynik = policzLimity(
      [alokacja("a", SMIETANKA, 10, "weekly")],
      [pozycja(SMIETANKA, 5, "2025-03-09T23:30:00+01:00"), pozycja(SMIETANKA, 3, "2025-03-10T00:30:00+01:00")],
      CZWARTEK,
    );
    expect(wynik[0]).toMatchObject({ remaining: 7, used: 3 });
  });

  test("granica miesiąca: 28 lutego 23:30 czasu polskiego nie liczy się do marca", () => {
    const wynik = policzLimity(
      [alokacja("a", SMIETANKA, 15, "monthly")],
      [pozycja(SMIETANKA, 8, "2025-02-28T23:30:00+01:00"), pozycja(SMIETANKA, 2, "2025-03-01T00:30:00+01:00")],
      CZWARTEK,
    );
    expect(wynik[0]).toMatchObject({ remaining: 13, used: 2 });
  });

  test("pozycje innego smaku nie liczą się; limit zmniejszony poniżej zamówionego daje 0", () => {
    const wynik = policzLimity(
      [alokacja("s", SMIETANKA, 3, "weekly"), alokacja("p", PISTACJA, 4, "monthly", "Pistacja")],
      [pozycja(SMIETANKA, 5, "2025-03-11T09:00:00+01:00"), pozycja(PISTACJA, 1, "2025-03-11T09:00:00+01:00")],
      CZWARTEK,
    );
    expect(wynik).toEqual([
      { id: "s", flavorId: SMIETANKA, flavorName: "Śmietanka", maxQuantity: 3, used: 5, remaining: 0, period: "weekly" },
      { id: "p", flavorId: PISTACJA, flavorName: "Pistacja", maxQuantity: 4, used: 1, remaining: 3, period: "monthly" },
    ]);
  });

  test("remis pozostałego limitu: tygodniowa przed miesięczną (jak baza)", () => {
    const wynik = policzLimity(
      [alokacja("m", SMIETANKA, 10, "monthly"), alokacja("t", SMIETANKA, 10, "weekly")],
      [],
      CZWARTEK,
    );
    expect(wynik).toHaveLength(1);
    expect(wynik[0]).toMatchObject({ id: "t", period: "weekly", remaining: 10 });
  });
});
