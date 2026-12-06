// Edycja zamówienia hurtowego w jednej operacji bazy, zapis zapasowy na starej bazie (issue #70, T19, N7;
// W-40/K3, K6, W-41/K10; ADR-022 pkt 3–4, ADR-024 pkt 2, 5). Błąd: B-615 (funkcja serwerowa
// update-b2b-order usuwała i wstawiała pozycje oraz rezerwacje bez transakcji, błędów usuwania nie
// sprawdzała).
//
// Logika funkcji serwerowej w supabase/functions/update-b2b-order/zamiana-pozycji.ts (bez importów z
// adresów URL, klienci jako parametry): najpierw rpc zamien_pozycje_zamowienia_b2b klientem z tokenem
// użytkownika; brak błędu → koniec; PGRST202 (stara baza bez N7) → zapis jak dziś kluczem service_role z
// kontrolą błędu każdego kroku; każdy inny błąd → błąd bez zapisu zapasowego.
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  BRAK_FUNKCJI,
  argumentyOperacji,
  atrapa,
  zapytaniaDo,
  type Wynik,
  type Zapytanie,
} from "./pomocnicze/atrapa-supabase";
import {
  BladZamianyPozycji,
  czyBrakFunkcjiBazy,
  zamienPozycjeZamowienia,
  type KlientTabel,
  type KlientZTokenem,
} from "../../supabase/functions/update-b2b-order/zamiana-pozycji";

const ZAMOWIENIE = "e0000000-0000-4000-8000-0000000000bb";
const POZYCJE = [
  { flavorId: "f0000000-0000-4000-8000-000000000001", quantity: 4, price: 10 },
  { flavorId: "f0000000-0000-4000-8000-000000000002", quantity: 1, price: 12.5 },
  { flavorId: "f0000000-0000-4000-8000-000000000003", quantity: 6, price: 0 },
];
const BLAD_UPRAWNIEN = { code: "42501", message: "NOT_AUTHORIZED:Brak uprawnień", details: null, hint: null };
const BLAD_DANYCH = { code: "P0001", message: "Nieprawidłowa ilość pozycji", details: null, hint: null };
const BLAD_KLUCZA = { code: "23503", message: "insert or update violates foreign key constraint", details: null, hint: null };
const BLAD_SIECI = { message: "TypeError: Failed to fetch", details: "", hint: "", code: "" };
const NIE_ZNALEZIONO_BEZ_PGRST202 = { code: "404", message: "Not Found", details: null, hint: null };
const BLAD_ZAPISU = { code: "XX000", message: "błąd zapisu", details: null, hint: null };

const metody = (z: Zapytanie) => z.operacje.map((o) => o.metoda);
/** Kolejne zapisy klienta service_role: 'tabela:metoda'. */
const zapisyTabel = () =>
  atrapa.historia
    .filter((z) => !z.tabela.startsWith("rpc:"))
    .map((z) => `${z.tabela}:${metody(z).find((m) => ["insert", "update", "upsert", "delete"].includes(m)) ?? "select"}`);

/** Klient z tokenem użytkownika: tylko rpc, z odpowiedzią ustawioną w teście. */
function klientUzytkownika(wynik: Wynik) {
  const rpc = vi.fn((_nazwa: string, _args: Record<string, unknown>) => Promise.resolve(wynik));
  return { klient: { rpc } as KlientZTokenem, rpc };
}
const serwis = () => atrapa.supabase as unknown as KlientTabel;

/** Błąd jednego kroku zapisu zapasowego (tabela + metoda), pozostałe kroki bez błędu. */
function bladKroku(tabela: string, metoda: "delete" | "insert") {
  atrapa.ustawOdpowiedzi((z) =>
    z.tabela === tabela && metody(z).includes(metoda) ? { data: null, error: BLAD_ZAPISU } : { data: null, error: null },
  );
}

beforeEach(() => {
  atrapa.wyczysc();
});

describe("B-615, W-40: zamiana pozycji zamówienia funkcją bazy (nowa baza)", () => {
  test("B-615, W-40/K1: woła rpc zamien_pozycje_zamowienia_b2b z zamówieniem i pozycjami jako parametrami", async () => {
    const { klient, rpc } = klientUzytkownika({ data: null, error: null });
    await zamienPozycjeZamowienia(klient, serwis(), ZAMOWIENIE, POZYCJE);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("zamien_pozycje_zamowienia_b2b", { _order_id: ZAMOWIENIE, _items: POZYCJE });
  });

  test("B-615, ADR-022 pkt 4: funkcja bazy wołana klientem z tokenem użytkownika, nie kluczem service_role", async () => {
    const { klient } = klientUzytkownika({ data: null, error: null });
    await zamienPozycjeZamowienia(klient, serwis(), ZAMOWIENIE, POZYCJE);
    expect(atrapa.historia.filter((z) => z.tabela.startsWith("rpc:"))).toEqual([]);
  });

  test("B-615, W-40/K1: po udanej funkcji bazy brak zapisów do tabel kluczem service_role", async () => {
    const { klient } = klientUzytkownika({ data: null, error: null });
    await zamienPozycjeZamowienia(klient, serwis(), ZAMOWIENIE, POZYCJE);
    expect(zapisyTabel()).toEqual([]);
  });
});

describe("B-615, W-40/K6: brak funkcji bazy (PGRST202, stara baza) → zapis zapasowy z kontrolą błędów", () => {
  test("B-615, W-40/K6: zapis jak dziś: usunięcie pozycji i rezerwacji zamówienia, potem wstawienie pozycji i aktywnych rezerwacji", async () => {
    const { klient } = klientUzytkownika({ data: null, error: BRAK_FUNKCJI });
    await zamienPozycjeZamowienia(klient, serwis(), ZAMOWIENIE, POZYCJE);

    expect(zapisyTabel()).toEqual([
      "b2b_order_items:delete",
      "b2b_reservations:delete",
      "b2b_order_items:insert",
      "b2b_reservations:insert",
    ]);
    for (const tabela of ["b2b_order_items", "b2b_reservations"]) {
      const usun = zapytaniaDo(tabela).find((z) => metody(z).includes("delete"))!;
      expect(argumentyOperacji(usun, "eq")).toEqual([["order_id", ZAMOWIENIE]]);
    }
    const wstaw = (tabela: string) =>
      argumentyOperacji(zapytaniaDo(tabela).find((z) => metody(z).includes("insert"))!, "insert")[0][0];
    expect(wstaw("b2b_order_items")).toEqual(
      POZYCJE.map((p) => ({ order_id: ZAMOWIENIE, flavor_id: p.flavorId, quantity: p.quantity, price: p.price })),
    );
    expect(wstaw("b2b_reservations")).toEqual(
      POZYCJE.map((p) => ({ order_id: ZAMOWIENIE, flavor_id: p.flavorId, quantity: p.quantity, is_active: true })),
    );
  });

  test("B-615, W-40 Z2: pusta lista przy PGRST202 → tylko usunięcie pozycji i rezerwacji (jak dziś)", async () => {
    const { klient } = klientUzytkownika({ data: null, error: BRAK_FUNKCJI });
    await zamienPozycjeZamowienia(klient, serwis(), ZAMOWIENIE, []);
    expect(zapisyTabel()).toEqual(["b2b_order_items:delete", "b2b_reservations:delete"]);
  });

  test("B-615, W-40 R4: błąd usuwania pozycji → błąd, bez usuwania rezerwacji i bez wstawiania", async () => {
    const { klient } = klientUzytkownika({ data: null, error: BRAK_FUNKCJI });
    bladKroku("b2b_order_items", "delete");
    await expect(zamienPozycjeZamowienia(klient, serwis(), ZAMOWIENIE, POZYCJE)).rejects.toBeInstanceOf(BladZamianyPozycji);
    expect(zapisyTabel()).toEqual(["b2b_order_items:delete"]);
  });

  test("B-615, W-40 R4: błąd usuwania rezerwacji → błąd, bez wstawiania pozycji i rezerwacji", async () => {
    const { klient } = klientUzytkownika({ data: null, error: BRAK_FUNKCJI });
    bladKroku("b2b_reservations", "delete");
    await expect(zamienPozycjeZamowienia(klient, serwis(), ZAMOWIENIE, POZYCJE)).rejects.toBeInstanceOf(BladZamianyPozycji);
    expect(zapisyTabel()).toEqual(["b2b_order_items:delete", "b2b_reservations:delete"]);
  });

  test("B-615: błąd wstawienia pozycji → błąd, bez wstawiania rezerwacji", async () => {
    const { klient } = klientUzytkownika({ data: null, error: BRAK_FUNKCJI });
    bladKroku("b2b_order_items", "insert");
    await expect(zamienPozycjeZamowienia(klient, serwis(), ZAMOWIENIE, POZYCJE)).rejects.toBeInstanceOf(BladZamianyPozycji);
    expect(zapisyTabel()).toEqual(["b2b_order_items:delete", "b2b_reservations:delete", "b2b_order_items:insert"]);
  });

  test("B-615: błąd wstawienia rezerwacji → błąd z kodem kroku", async () => {
    const { klient } = klientUzytkownika({ data: null, error: BRAK_FUNKCJI });
    bladKroku("b2b_reservations", "insert");
    const wynik = zamienPozycjeZamowienia(klient, serwis(), ZAMOWIENIE, POZYCJE);
    await expect(wynik).rejects.toMatchObject({ kod: BLAD_ZAPISU.code, message: BLAD_ZAPISU.message });
    expect(zapisyTabel()).toEqual([
      "b2b_order_items:delete",
      "b2b_reservations:delete",
      "b2b_order_items:insert",
      "b2b_reservations:insert",
    ]);
  });
});

describe("B-615, ADR-024 pkt 2: inny błąd funkcji bazy → błąd bez zapisu zapasowego", () => {
  test.each([
    ["42501 (konto spoza zarządu)", BLAD_UPRAWNIEN],
    ["P0001 (zła ilość albo cena)", BLAD_DANYCH],
    ["23503 (nieistniejący smak)", BLAD_KLUCZA],
    ["błąd sieci bez kodu", BLAD_SIECI],
    ["404 bez kodu PGRST202", NIE_ZNALEZIONO_BEZ_PGRST202],
  ])("B-615: %s → błąd z kodem i komunikatem funkcji, brak zapisów do tabel", async (_opis, blad) => {
    const { klient } = klientUzytkownika({ data: null, error: blad });
    const wynik = zamienPozycjeZamowienia(klient, serwis(), ZAMOWIENIE, POZYCJE);
    await expect(wynik).rejects.toBeInstanceOf(BladZamianyPozycji);
    await expect(wynik).rejects.toMatchObject({ kod: blad.code, message: blad.message });
    expect(atrapa.historia).toEqual([]);
  });
});

describe("ADR-024 pkt 2: rozpoznanie braku funkcji bazy", () => {
  test("PGRST202 to brak funkcji; inne kody, brak błędu i błąd bez kodu nie", () => {
    expect(czyBrakFunkcjiBazy(BRAK_FUNKCJI)).toBe(true);
    expect(czyBrakFunkcjiBazy(NIE_ZNALEZIONO_BEZ_PGRST202)).toBe(false);
    expect(czyBrakFunkcjiBazy(BLAD_UPRAWNIEN)).toBe(false);
    expect(czyBrakFunkcjiBazy(BLAD_SIECI)).toBe(false);
    expect(czyBrakFunkcjiBazy(null)).toBe(false);
  });
});
