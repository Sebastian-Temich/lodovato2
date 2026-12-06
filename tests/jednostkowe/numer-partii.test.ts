// Numer partii (#9, Z-07; ADR-003 pkt 1; N7: issue #67, W-34/K4, W-41/K1, ADR-023).
// Do N7 numer partii losowała przeglądarka („LOD-rok-4 losowe cyfry”, B-601: możliwa kolizja). Od N7
// numer nadaje baza (licznik smaku i dnia w funkcji zarejestruj_partie i triggerze nadaj_numer_partii),
// a ekran bierze go z wyniku funkcji bazy. Martwy generateBatchNumber usunięty razem z kodem (W-34 Z4).
// Zapis zapasowy na starej bazie (numer LOD-…) sprawdza partie-operacje.test.ts.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import { atrapa, argumentyOperacji, opakowanieZapytan, zapytaniaDo, type Zapytanie } from "./pomocnicze/atrapa-supabase";
import { useAddBatch } from "@/hooks/useBatches";
import * as produkcja from "@/types/production";

function odpowiedziTabel(zapytanie: Zapytanie) {
  if (zapytanie.tabela === "pos_locations") {
    return { data: { id: "mroznia", name: "Mroźnia Centralna", type: "warehouse" }, error: null };
  }
  return { data: null, error: null };
}

/** Funkcja bazy nadaje kolejne numery smaku w dniu, jak licznik z migracji _n7_partie.sql. */
function licznikBazy() {
  let nr = 0;
  return (nazwa: string, args: unknown) => {
    if (nazwa !== "zarejestruj_partie") return { data: null, error: null };
    nr += 1;
    const { _flavor_id, _quantity } = args as { _flavor_id: string; _quantity: number };
    return {
      data: { id: `partia-${nr}`, flavor_id: _flavor_id, quantity: _quantity, batch_number: `20260701-pistacja-0${nr}` },
      error: null,
    };
  };
}

async function dodajPartie(ile: number) {
  const { result } = renderHook(() => useAddBatch(), { wrapper: opakowanieZapytan() });
  const numery: string[] = [];
  for (let i = 0; i < ile; i++) {
    const wynik = await act(() => result.current.mutateAsync({ flavorId: "smak-1", quantity: 3 }));
    numery.push(wynik.batch.batch_number);
  }
  return numery;
}

describe("numer partii (useAddBatch, src/hooks/useBatches.ts)", () => {
  beforeEach(() => {
    atrapa.wyczysc();
    atrapa.ustawOdpowiedzi(odpowiedziTabel);
    atrapa.ustawOdpowiedziRpc(licznikBazy());
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-07-01T10:00:00Z"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  test("B-601: numer partii pochodzi z wyniku funkcji bazy zarejestruj_partie, przeglądarka go nie wysyła", async () => {
    const [numer] = await dodajPartie(1);
    expect(numer).toBe("20260701-pistacja-01");
    const [wywolanie] = zapytaniaDo("rpc:zarejestruj_partie");
    expect(argumentyOperacji(wywolanie, "rpc")[0][0]).not.toHaveProperty("_batch_number");
    expect(zapytaniaDo("production_batches")).toHaveLength(0);
  });

  test("B-601: dwie partie z tego samego dnia dostają różne numery także przy tym samym losowaniu", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const numery = await dodajPartie(2);
    expect(numery).toEqual(["20260701-pistacja-01", "20260701-pistacja-02"]);
    expect(numery[0]).not.toBe(numery[1]);
  });

  test("W-34 Z4: src/types/production.ts nie eksportuje już generateBatchNumber (drugie źródło numerów)", () => {
    expect(produkcja).not.toHaveProperty("generateBatchNumber");
  });
});
