// Testy charakteryzujące numeru partii (#9, Z-07; ADR-003 pkt 1).
// Logika z analizy: numer partii to „LOD-rok-losowe 4 cyfry” (raport.md, „Dług techniczny”;
// watki-z-rozmow.md W-T07). Oczekiwane zachowanie: dwie partie nie dostają tego samego numeru.
// Znany błąd: B-601 (docs/wydanie/techniczna/weryfikacja-kodu-M1.md). Kod src/ bez zmian (zasada M1).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import { atrapa, argumentyOperacji, opakowanieZapytan, zapytaniaDo, type Zapytanie } from "./pomocnicze/atrapa-supabase";
import { useAddBatch } from "@/hooks/useBatches";
import { generateBatchNumber } from "@/types/production";

const FORMAT_NUMERU = /^LOD-(\d{4})-(\d{4})$/;

function odpowiedziDodaniaPartii(zapytanie: Zapytanie, historia: Zapytanie[]) {
  const metody = zapytanie.operacje.map((o) => o.metoda);
  if (zapytanie.tabela === "pos_locations") {
    return { data: { id: "mroznia", name: "Mroźnia Centralna", type: "warehouse" }, error: null };
  }
  if (zapytanie.tabela === "production_batches" && metody.includes("insert")) {
    return { data: { id: `partia-${historia.length}` }, error: null };
  }
  if (zapytanie.tabela === "inventory_moves" && metody.includes("select")) {
    // Weryfikacja po zapisie: ruch trafił tam, gdzie wskazał ostatni insert ruchu.
    const ostatniInsert = historia
      .filter((z) => z.tabela === "inventory_moves")
      .flatMap((z) => argumentyOperacji(z, "insert"))
      .at(-1)?.[0] as { to_location?: string } | undefined;
    return { data: { id: "ruch", to_location: ostatniInsert?.to_location }, error: null };
  }
  return { data: null, error: null };
}

function zapisaneNumeryPartii(): string[] {
  return zapytaniaDo("production_batches")
    .flatMap((z) => argumentyOperacji(z, "insert"))
    .map((args) => (args[0] as { batch_number: string }).batch_number);
}

async function dodajPartie(ile: number) {
  const { result } = renderHook(() => useAddBatch(), { wrapper: opakowanieZapytan() });
  for (let i = 0; i < ile; i++) {
    await act(() => result.current.mutateAsync({ flavorId: "smak-1", quantity: 3 }));
  }
}

describe("numer partii (useAddBatch, src/hooks/useBatches.ts:76-79)", () => {
  beforeEach(() => {
    atrapa.wyczysc();
    atrapa.ustawOdpowiedzi(odpowiedziDodaniaPartii);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-07-01T10:00:00Z"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  test("zapisana partia ma numer w formacie LOD-RRRR-NNNN z bieżącym rokiem", async () => {
    await dodajPartie(1);
    const [numer] = zapisaneNumeryPartii();
    expect(numer).toMatch(FORMAT_NUMERU);
    expect(numer.slice(4, 8)).toBe("2026");
  });

  test.fails("B-601: dwie partie z tego samego roku dostają różne numery (dziś 4 losowe cyfry, możliwa kolizja)", async () => {
    // Te same 4 „losowe” cyfry dla obu partii: numer unikalny nie może zależeć od losowania.
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    await dodajPartie(2);
    const numery = zapisaneNumeryPartii();
    expect(numery).toHaveLength(2);
    expect(numery[0]).not.toBe(numery[1]);
  });
});

describe("numer partii (generateBatchNumber, src/types/production.ts:59-64, kod używany tylko w ProductionContext)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("numer ma format LOD-RRRR-NNNN", () => {
    expect(generateBatchNumber()).toMatch(FORMAT_NUMERU);
  });

  test.fails("B-601: dwa kolejne numery są różne (dziś 4 losowe cyfry, możliwa kolizja)", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    expect(generateBatchNumber()).not.toBe(generateBatchNumber());
  });
});
