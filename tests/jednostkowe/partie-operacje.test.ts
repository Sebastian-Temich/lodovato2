// Partie w jednej operacji bazy i zapis zapasowy na starej bazie (issue #67, T16, N7; W-34/K5,
// W-35/K5, W-41/K1, W-41/K10; ADR-022, ADR-024 pkt 2–3). Błędy: B-611 (partia i ruch albo ilość i
// korekta bez transakcji), B-610 (waga korekty ilości).
//
// Nowy ekran na nowej bazie: useAddBatch i useUpdateBatchQuantity wołają supabase.rpc z nazwą i
// argumentami funkcji z migracji _n7_partie.sql i nie piszą do tabel. Nowy ekran na starej bazie
// (funkcji nie ma, PostgREST PGRST202): zapis krok po kroku jak dziś z kontrolą błędu każdego kroku i
// wagą korekty według W-35 R3/R4. Każdy inny błąd funkcji kończy mutację błędem bez zapisu zapasowego.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import {
  BRAK_FUNKCJI,
  UZYTKOWNIK_TESTOWY,
  argumentyOperacji,
  atrapa,
  opakowanieZapytan,
  zapytaniaDo,
  type Zapytanie,
} from "./pomocnicze/atrapa-supabase";
import { useAddBatch, useUpdateBatchQuantity } from "@/hooks/useBatches";

const MROZNIA_ID = "4e26573c-b007-4136-aea4-c2ba110dcda2";
const BLAD_UPRAWNIEN = { code: "42501", message: "new row violates row-level security policy", details: null, hint: null };

const metody = (z: Zapytanie) => z.operacje.map((o) => o.metoda);
const zapisy = (tabela: string, metoda: "insert" | "update") =>
  zapytaniaDo(tabela).flatMap((z) => argumentyOperacji(z, metoda)).map((args) => args[0]);

interface StanStarejBazy {
  iloscPartii?: number;
  ruchProdukcji?: { batch_type: string; weight_net_total: number | null; quantity: number } | null;
  bladInsertPartii?: boolean;
  bladInsertRuchu?: boolean;
  bladUpdatePartii?: boolean;
  bladOdczytuRuchu?: boolean;
}

/** Tabele starej bazy (zapis zapasowy) i Mroźnia Centralna dla odczytu kontrolnego. */
function tabeleStarejBazy(stan: StanStarejBazy = {}) {
  return (zapytanie: Zapytanie, historia: Zapytanie[]) => {
    const m = metody(zapytanie);
    if (zapytanie.tabela === "pos_locations") {
      return { data: { id: MROZNIA_ID, name: "Mroźnia Centralna", type: "warehouse" }, error: null };
    }
    if (zapytanie.tabela === "production_batches") {
      if (m.includes("insert")) {
        return stan.bladInsertPartii ? { data: null, error: BLAD_UPRAWNIEN } : { data: { id: "partia-zapas" }, error: null };
      }
      if (m.includes("update")) {
        return { data: null, error: stan.bladUpdatePartii ? BLAD_UPRAWNIEN : null };
      }
      return { data: { quantity: stan.iloscPartii ?? 3 }, error: null };
    }
    if (zapytanie.tabela === "inventory_moves") {
      if (m.includes("insert")) {
        return { data: null, error: stan.bladInsertRuchu ? BLAD_UPRAWNIEN : null };
      }
      if (stan.bladOdczytuRuchu) {
        return { data: null, error: BLAD_UPRAWNIEN };
      }
      // Odczyt atrybutów ruchu production (zmiana ilości) albo odczyt kontrolny po rejestracji.
      const kolumny = String(argumentyOperacji(zapytanie, "select")[0]?.[0] ?? "");
      if (kolumny.includes("weight_net_total")) {
        return { data: stan.ruchProdukcji ?? null, error: null };
      }
      const ostatniInsert = historia
        .filter((z) => z.tabela === "inventory_moves")
        .flatMap((z) => argumentyOperacji(z, "insert"))
        .at(-1)?.[0] as { to_location?: string } | undefined;
      return { data: { id: "ruch", to_location: ostatniInsert?.to_location }, error: null };
    }
    return { data: null, error: null };
  };
}

function hookPartii() {
  return renderHook(() => useAddBatch(), { wrapper: opakowanieZapytan() }).result;
}
function hookIlosci() {
  return renderHook(() => useUpdateBatchQuantity(), { wrapper: opakowanieZapytan() }).result;
}

describe("useAddBatch: rejestracja partii w jednej operacji bazy (W-34, B-611)", () => {
  beforeEach(() => {
    atrapa.wyczysc();
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
  });

  test("B-611: woła supabase.rpc('zarejestruj_partie') z argumentami z migracji i nie pisze do tabel", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({
      data: { id: "partia-1", batch_number: "20261206-pistacja-01", quantity: 2 },
      error: null,
    }));
    const hook = hookPartii();
    const wynik = await act(() =>
      hook.current.mutateAsync({ flavorId: "smak-1", quantity: 2, batchType: "leftover", weightNetTotal: 3500, notes: "N7" }),
    );

    const [wywolanie] = zapytaniaDo("rpc:zarejestruj_partie");
    expect(argumentyOperacji(wywolanie, "rpc")[0][0]).toEqual({
      _flavor_id: "smak-1",
      _quantity: 2,
      _batch_type: "leftover",
      _weight_net_total: 3500,
      _notes: "N7",
    });
    expect(wynik).toMatchObject({
      batch: { id: "partia-1", batch_number: "20261206-pistacja-01" },
      verified: true,
      mrozniaId: MROZNIA_ID,
      mrozniaName: "Mroźnia Centralna",
    });
    expect(zapisy("production_batches", "insert")).toEqual([]);
    expect(zapisy("inventory_moves", "insert")).toEqual([]);
  });

  test("B-611: domyślny typ PEŁNA, bez wagi i notatki funkcja dostaje wartości domyślne bazy", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: { id: "partia-1", batch_number: "20261206-pistacja-01" }, error: null }));
    const hook = hookPartii();
    await act(() => hook.current.mutateAsync({ flavorId: "smak-1", quantity: 3 }));
    const [wywolanie] = zapytaniaDo("rpc:zarejestruj_partie");
    expect(argumentyOperacji(wywolanie, "rpc")[0][0]).toEqual({ _flavor_id: "smak-1", _quantity: 3, _batch_type: "full" });
  });

  test("brak Mroźni Centralnej: błąd jak dziś przed wywołaniem funkcji", async () => {
    atrapa.ustawOdpowiedzi((z) => (z.tabela === "pos_locations" ? { data: null, error: null } : { data: null, error: null }));
    const hook = hookPartii();
    await expect(act(() => hook.current.mutateAsync({ flavorId: "smak-1", quantity: 3 }))).rejects.toThrow(
      /Brak systemowej lokalizacji „Mroźnia Centralna"/,
    );
    expect(zapytaniaDo("rpc:zarejestruj_partie")).toHaveLength(0);
  });

  test("W-34/K5 B-611: PGRST202 (stara baza) → zapis zapasowy jak dziś: partia LOD-…, ruch production do Mroźni, odczyt kontrolny", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    const hook = hookPartii();
    const wynik = await act(() =>
      hook.current.mutateAsync({ flavorId: "smak-1", quantity: 3, batchType: "full", weightNetTotal: 12000, notes: "N7" }),
    );

    const [partia] = zapisy("production_batches", "insert") as { batch_number: string }[];
    expect(partia).toMatchObject({ flavor_id: "smak-1", quantity: 3, produced_by: UZYTKOWNIK_TESTOWY });
    expect(partia.batch_number).toMatch(/^LOD-\d{4}-\d{4}$/);
    expect(zapisy("inventory_moves", "insert")).toEqual([
      {
        batch_id: "partia-zapas",
        to_location: MROZNIA_ID,
        quantity: 3,
        type: "production",
        created_by: UZYTKOWNIK_TESTOWY,
        batch_type: "full",
        weight_net_total: 12000,
        notes: "N7",
      },
    ]);
    expect(wynik).toMatchObject({ batch: { id: "partia-zapas" }, verified: true, mrozniaName: "Mroźnia Centralna" });
  });

  test("W-34/K5: PGRST202 i błąd zapisu partii → błąd bez zapisu ruchu", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy({ bladInsertPartii: true }));
    const hook = hookPartii();
    await expect(act(() => hook.current.mutateAsync({ flavorId: "smak-1", quantity: 3 }))).rejects.toMatchObject({
      code: "42501",
    });
    expect(zapisy("inventory_moves", "insert")).toEqual([]);
  });

  test("W-34/K5: PGRST202 i błąd zapisu ruchu → błąd mutacji (kontrola error każdego kroku)", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy({ bladInsertRuchu: true }));
    const hook = hookPartii();
    await expect(act(() => hook.current.mutateAsync({ flavorId: "smak-1", quantity: 3 }))).rejects.toMatchObject({
      code: "42501",
    });
  });

  test.each([
    ["42501 (brak uprawnień)", BLAD_UPRAWNIEN],
    ["P0001 (błąd stanu)", { code: "P0001", message: "Stan nie pozwala na zmianę", details: null, hint: null }],
    ["błąd sieci bez kodu", { message: "Failed to fetch", details: null, hint: null, code: "" }],
  ])("W-34/K5 B-611: inny błąd funkcji: %s → błąd bez zapisu zapasowego", async (_opis, blad) => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: blad }));
    const hook = hookPartii();
    await expect(act(() => hook.current.mutateAsync({ flavorId: "smak-1", quantity: 3 }))).rejects.toMatchObject({
      message: blad.message,
    });
    expect(zapisy("production_batches", "insert")).toEqual([]);
    expect(zapisy("inventory_moves", "insert")).toEqual([]);
  });
});

describe("useUpdateBatchQuantity: zmiana ilości w jednej operacji bazy (W-35, B-611, B-610)", () => {
  beforeEach(() => {
    atrapa.wyczysc();
  });

  test("B-611: woła supabase.rpc('zmien_ilosc_partii') z argumentami z migracji i nie pisze do tabel", async () => {
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    atrapa.ustawOdpowiedziRpc(() => ({ data: { id: "partia-1", quantity: 2 }, error: null }));
    const hook = hookIlosci();
    await act(() => hook.current.mutateAsync({ batchId: "partia-1", newQuantity: 2 }));

    const [wywolanie] = zapytaniaDo("rpc:zmien_ilosc_partii");
    expect(argumentyOperacji(wywolanie, "rpc")[0][0]).toEqual({ _batch_id: "partia-1", _new_quantity: 2 });
    expect(zapytaniaDo("production_batches")).toHaveLength(0);
    expect(zapytaniaDo("inventory_moves")).toHaveLength(0);
  });

  test("W-35/K5 B-610: PGRST202 → zapis zapasowy: 3 szt./12000 g na 2 daje korektę 1 szt. z Mroźni z wagą -4000 g", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(
      tabeleStarejBazy({ iloscPartii: 3, ruchProdukcji: { batch_type: "full", weight_net_total: 12000, quantity: 3 } }),
    );
    const hook = hookIlosci();
    await act(() => hook.current.mutateAsync({ batchId: "partia-1", newQuantity: 2 }));

    expect(zapisy("production_batches", "update")).toEqual([{ quantity: 2 }]);
    expect(zapisy("inventory_moves", "insert")).toEqual([
      {
        batch_id: "partia-1",
        from_location: MROZNIA_ID,
        to_location: null,
        quantity: 1,
        type: "correction",
        batch_type: "full",
        weight_net_total: -4000,
        created_by: UZYTKOWNIK_TESTOWY,
        notes: "Korekta ilości partii: 3 → 2",
      },
    ]);
  });

  test("W-35/K5 B-610: PGRST202 → partia 1 szt./4000 g na 3 daje korektę +2 szt. do Mroźni z wagą 8000 g", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(
      tabeleStarejBazy({ iloscPartii: 1, ruchProdukcji: { batch_type: "full", weight_net_total: 4000, quantity: 1 } }),
    );
    const hook = hookIlosci();
    await act(() => hook.current.mutateAsync({ batchId: "partia-1", newQuantity: 3 }));

    expect(zapisy("inventory_moves", "insert")).toEqual([
      expect.objectContaining({ from_location: null, to_location: MROZNIA_ID, quantity: 2, weight_net_total: 8000 }),
    ]);
  });

  test.each([
    ["3 szt./12000 g po korekcie 3 → 2, potem 2 → 1", 2, 1, { weight_net_total: 12000, quantity: 3 }, -4000],
    ["1 szt./4000 g po korekcie 1 → 3, potem 3 → 2", 3, 2, { weight_net_total: 4000, quantity: 1 }, -4000],
  ])(
    "W-35/K5 B-610: PGRST202 → druga zmiana ilości tej samej partii (%s) liczy wagę ze sztuki ruchu production",
    async (_opis, iloscPartii, nowaIlosc, ruch, waga) => {
      atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
      atrapa.ustawOdpowiedzi(tabeleStarejBazy({ iloscPartii, ruchProdukcji: { batch_type: "full", ...ruch } }));
      const hook = hookIlosci();
      await act(() => hook.current.mutateAsync({ batchId: "partia-1", newQuantity: nowaIlosc }));

      const odczytRuchu = zapytaniaDo("inventory_moves").find((z) => z.operacje.some((o) => o.metoda === "select"));
      expect(String(argumentyOperacji(odczytRuchu!, "select")[0][0])).toContain("quantity");
      expect(zapisy("inventory_moves", "insert")).toEqual([
        expect.objectContaining({ from_location: MROZNIA_ID, to_location: null, quantity: 1, weight_net_total: waga }),
      ]);
    },
  );

  test("W-35/K5 B-610: PGRST202 → partia bez wagi daje korektę z pustą wagą (nie -0)", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(
      tabeleStarejBazy({ iloscPartii: 3, ruchProdukcji: { batch_type: "leftover", weight_net_total: null, quantity: 3 } }),
    );
    const hook = hookIlosci();
    await act(() => hook.current.mutateAsync({ batchId: "partia-1", newQuantity: 2 }));

    const [korekta] = zapisy("inventory_moves", "insert") as { weight_net_total: unknown; batch_type: string }[];
    expect(korekta.weight_net_total).toBeNull();
    expect(Object.is(korekta.weight_net_total, -0)).toBe(false);
    expect(korekta.batch_type).toBe("leftover");
  });

  test("W-35 R2: PGRST202 i ta sama ilość → bez zapisu", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy({ iloscPartii: 3 }));
    const hook = hookIlosci();
    await act(() => hook.current.mutateAsync({ batchId: "partia-1", newQuantity: 3 }));
    expect(zapisy("production_batches", "update")).toEqual([]);
    expect(zapisy("inventory_moves", "insert")).toEqual([]);
  });

  test("W-35/K5: PGRST202 i błąd zmiany ilości → błąd bez korekty", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(
      tabeleStarejBazy({ bladUpdatePartii: true, ruchProdukcji: { batch_type: "full", weight_net_total: 12000, quantity: 3 } }),
    );
    const hook = hookIlosci();
    await expect(act(() => hook.current.mutateAsync({ batchId: "partia-1", newQuantity: 2 }))).rejects.toMatchObject({
      code: "42501",
    });
    expect(zapisy("inventory_moves", "insert")).toEqual([]);
  });

  test("W-35/K5: PGRST202 i błąd odczytu ruchu production → błąd bez korekty (kontrola error każdego kroku)", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy({ bladOdczytuRuchu: true }));
    const hook = hookIlosci();
    await expect(act(() => hook.current.mutateAsync({ batchId: "partia-1", newQuantity: 2 }))).rejects.toMatchObject({
      code: "42501",
    });
    expect(zapisy("inventory_moves", "insert")).toEqual([]);
  });

  test.each([
    ["42501 (brak uprawnień)", BLAD_UPRAWNIEN],
    ["P0001 (stan mroźni poniżej zera)", { code: "P0001", message: "Niewystarczający stan", details: null, hint: null }],
  ])("W-35/K5 B-611: inny błąd funkcji: %s → błąd bez zapisu zapasowego", async (_opis, blad) => {
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: blad }));
    const hook = hookIlosci();
    await expect(act(() => hook.current.mutateAsync({ batchId: "partia-1", newQuantity: 2 }))).rejects.toMatchObject({
      message: blad.message,
    });
    expect(zapytaniaDo("production_batches")).toHaveLength(0);
    expect(zapytaniaDo("inventory_moves")).toHaveLength(0);
  });
});
