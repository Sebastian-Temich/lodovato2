// Testy charakteryzujące „dziś” (#9, Z-07; ADR-003 pkt 1).
// Logika z analizy: „dziś” liczone w UTC przez new Date().toISOString().split('T')[0]
// (raport.md, „Dług techniczny”: przesunięcie po północy czasu PL). Oczekiwane zachowanie: „dziś” to
// data kalendarzowa w Polsce (Europe/Warsaw), bo z aplikacji korzystają punkty i produkcja w Polsce.
// Znany błąd: B-602 (docs/wydanie/techniczna/weryfikacja-kodu-M1.md). Kod src/ bez zmian (zasada M1).
//
// Założenie: zakres production_date bez strefy (np. "2026-07-01T00:00:00") Postgres porównuje z
// timestamptz w strefie sesji, a sesje PostgREST w Supabase mają strefę UTC; test czyta go więc jako UTC.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import { atrapa, argumentyOperacji, opakowanieZapytan, zapytaniaDo } from "./pomocnicze/atrapa-supabase";
import { useTodayBatches } from "@/hooks/useBatches";
import { useDriverDeliveries } from "@/hooks/useDeliveries";
import { useLogisticsDeliveries } from "@/hooks/useLogistics";

// Lato (CEST, UTC+2): 2026-07-01T22:30Z to 2 lipca, 00:30 w Polsce.
const PO_POLNOCY_PL = "2026-07-01T22:30:00Z";
const POLUDNIE_PL = "2026-07-01T10:00:00Z";

function jakoChwila(wartosc: string): number {
  const maStrefe = /(Z|[+-]\d{2}:?\d{2})$/.test(wartosc);
  return Date.parse(maStrefe ? wartosc : `${wartosc}Z`);
}

function zakresDzisiejszychPartii(): { od: number; do: number } {
  const [zapytanie] = zapytaniaDo("production_batches");
  const [[, od]] = argumentyOperacji(zapytanie, "gte") as [string, string][];
  const [[, doKonca]] = argumentyOperacji(zapytanie, "lte") as [string, string][];
  return { od: jakoChwila(od), do: jakoChwila(doKonca) };
}

function czyPartiaDzisiaj(produkcjaIso: string): boolean {
  const { od, do: doKonca } = zakresDzisiejszychPartii();
  const chwila = Date.parse(produkcjaIso);
  return chwila >= od && chwila <= doKonca;
}

function dataDostawZapytania(): string {
  const [zapytanie] = zapytaniaDo("delivery_points");
  const filtr = argumentyOperacji(zapytanie, "eq").find(([kolumna]) => kolumna === "delivery_date");
  return filtr?.[1] as string;
}

async function pobierzDzisiejszePartie(teraz: string) {
  vi.setSystemTime(new Date(teraz));
  const { result, unmount } = renderHook(() => useTodayBatches(), { wrapper: opakowanieZapytan() });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  unmount();
}

async function pobierzDostawy(hook: () => { isSuccess: boolean }, teraz: string) {
  vi.setSystemTime(new Date(teraz));
  const { result, unmount } = renderHook(hook, { wrapper: opakowanieZapytan() });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  unmount();
}

beforeEach(() => {
  atrapa.wyczysc();
  atrapa.ustawOdpowiedzi(() => ({ data: [], error: null }));
  vi.useFakeTimers({ toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("dzisiejsze partie produkcji (useTodayBatches, src/hooks/useBatches.ts:10-15)", () => {
  test("w południe czasu PL partia z rana tego dnia jest w zakresie „dziś”", async () => {
    await pobierzDzisiejszePartie(POLUDNIE_PL);
    expect(czyPartiaDzisiaj("2026-07-01T06:00:00Z")).toBe(true);
  });

  test.fails("B-602: po północy czasu PL partia z poprzedniego dnia (14:00) nie jest w zakresie „dziś”", async () => {
    await pobierzDzisiejszePartie(PO_POLNOCY_PL);
    // 2026-07-01T12:00Z to 1 lipca, 14:00 w Polsce: wczoraj.
    expect(czyPartiaDzisiaj("2026-07-01T12:00:00Z")).toBe(false);
  });

  test.fails("B-602: rano czasu PL partia z 00:30 tego dnia jest w zakresie „dziś”", async () => {
    await pobierzDzisiejszePartie("2026-07-02T08:00:00Z");
    // 2026-07-01T22:30Z to 2 lipca, 00:30 w Polsce: dziś.
    expect(czyPartiaDzisiaj("2026-07-01T22:30:00Z")).toBe(true);
  });
});

describe("dzisiejsze dostawy kierowcy (useDriverDeliveries, src/hooks/useDeliveries.ts:13-19)", () => {
  test("w południe czasu PL filtr delivery_date to data tego dnia", async () => {
    await pobierzDostawy(() => useDriverDeliveries(), POLUDNIE_PL);
    expect(dataDostawZapytania()).toBe("2026-07-01");
  });

  test.fails("B-602: po północy czasu PL filtr delivery_date to już nowa data (2026-07-02)", async () => {
    await pobierzDostawy(() => useDriverDeliveries(), PO_POLNOCY_PL);
    expect(dataDostawZapytania()).toBe("2026-07-02");
  });
});

describe("dzisiejsze dostawy logistyka (useLogisticsDeliveries, src/hooks/useLogistics.ts:312-318)", () => {
  test("w południe czasu PL filtr delivery_date to data tego dnia", async () => {
    await pobierzDostawy(() => useLogisticsDeliveries(), POLUDNIE_PL);
    expect(dataDostawZapytania()).toBe("2026-07-01");
  });

  test.fails("B-602: po północy czasu PL filtr delivery_date to już nowa data (2026-07-02)", async () => {
    await pobierzDostawy(() => useLogisticsDeliveries(), PO_POLNOCY_PL);
    expect(dataDostawZapytania()).toBe("2026-07-02");
  });
});
