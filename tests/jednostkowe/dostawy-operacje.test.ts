// Potwierdzenie dostawy w jednej operacji bazy (issue #69, T18, N7; W-39/K6; ADR-022). Błąd: B-614
// (potwierdzenie krok po kroku, błąd w połowie zostawiał część zapisów).
//
// Od N16 (issue #222, T64; W-85 R5, R6; ADR-039 pkt 3, 5, 7) dostawę potwierdza wyłącznie odbiorca:
// usePotwierdzDostawe („Dostawy” /b2b i /pos) woła potwierdz_dostawe_odbiorcy dla przystanku w trasie
// (pending), a potwierdz_odbior dla przystanku dostarczonego przed N16 bez potwierdzenia odbiorcy. Hook nie
// czyta i nie pisze tabel i nie ma zapisu zapasowego: straże bazy (T63) odrzucają zmianę stanu przystanku z
// API, więc zapis krok po kroku jak po N6 nie ma już sensu. Hooki kierowcy i logistyka
// (useConfirmDelivery, useConfirmLogisticsDelivery) i stary hook odbiorcy (useConfirmReceipt) usunięte.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import { BRAK_FUNKCJI, argumentyOperacji, atrapa, opakowanieZapytan, zapytaniaDo } from "./pomocnicze/atrapa-supabase";
import {
  KOMUNIKAT_DOSTAWY,
  rodzajBleduPotwierdzenia,
  usePotwierdzDostawe,
  type IncomingDelivery,
} from "@/hooks/useIncomingDeliveries";

const PUNKT = "92000000-0000-4000-8000-0000000000aa";
const BLAD_UPRAWNIEN = { code: "42501", message: "Dostawę potwierdza odbiorca.", details: null, hint: null };
const JUZ_POTWIERDZONA = { code: "P0001", message: "Ta dostawa jest już potwierdzona.", details: null, hint: null };

const wywolaniaRpc = (nazwa: string) => zapytaniaDo(`rpc:${nazwa}`).map((z) => argumentyOperacji(z, "rpc")[0][0]);
const zapytaniaTabel = () => atrapa.historia.filter((z) => !z.tabela.startsWith("rpc:"));

function opakowanieZeSzpiegiem() {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const odswiez = vi.spyOn(klient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client: klient }, children);
  return { wrapper, odswiez };
}

async function potwierdz(status: IncomingDelivery["status"], wrapper = opakowanieZapytan()) {
  const { result } = renderHook(() => usePotwierdzDostawe(), { wrapper });
  return act(() => result.current.mutateAsync({ id: PUNKT, status }));
}

beforeEach(() => {
  atrapa.wyczysc();
  atrapa.ustawOdpowiedzi(() => ({ data: null, error: null }));
  atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: null }));
});

describe("W-85 R5, ADR-039 pkt 3: usePotwierdzDostawe dla dostawy w trasie", () => {
  test("przystanek pending → rpc potwierdz_dostawe_odbiorcy z punktem; bez odczytów i zapisów tabel", async () => {
    await expect(potwierdz("pending")).resolves.toBeUndefined();
    expect(wywolaniaRpc("potwierdz_dostawe_odbiorcy")).toEqual([{ _point_id: PUNKT }]);
    expect(wywolaniaRpc("potwierdz_odbior")).toEqual([]);
    expect(wywolaniaRpc("potwierdz_dostawe")).toEqual([]);
    expect(zapytaniaTabel()).toHaveLength(0);
  });

  test.each([
    ["42501 (konto spoza odbiorcy)", BLAD_UPRAWNIEN],
    ["P0001 (dostawa już potwierdzona)", JUZ_POTWIERDZONA],
    ["PGRST202 (baza bez funkcji N16)", BRAK_FUNKCJI],
  ])("błąd funkcji %s → mutacja kończy się tym błędem, bez zapisu zapasowego", async (_opis, blad) => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: blad }));
    await expect(potwierdz("pending")).rejects.toEqual(blad);
    expect(zapytaniaTabel()).toHaveLength(0);
  });

  test("po błędzie zapytania odbiorcy, stanów i zamówień i tak się odświeżają (onSettled)", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: JUZ_POTWIERDZONA }));
    const { wrapper, odswiez } = opakowanieZeSzpiegiem();
    await expect(potwierdz("pending", wrapper)).rejects.toEqual(JUZ_POTWIERDZONA);
    await waitFor(() => expect(odswiez).toHaveBeenCalledWith({ queryKey: ["incoming-deliveries"] }));
    for (const klucz of ["pos-stock", "current_stock", "b2b-orders", "pos-requests", "pos-delivery-history"]) {
      expect(odswiez).toHaveBeenCalledWith({ queryKey: [klucz] });
    }
  });
});

describe("ADR-039 pkt 5: dostawa dostarczona przed N16 bez potwierdzenia odbiorcy", () => {
  test.each(["delivered", "partial"] as const)("przystanek %s → rpc potwierdz_odbior z punktem; bez tabel", async (stan) => {
    await expect(potwierdz(stan)).resolves.toBeUndefined();
    expect(wywolaniaRpc("potwierdz_odbior")).toEqual([{ _point_id: PUNKT }]);
    expect(wywolaniaRpc("potwierdz_dostawe_odbiorcy")).toEqual([]);
    expect(zapytaniaTabel()).toHaveLength(0);
  });

  test("brak funkcji (PGRST202) → błąd bez zapisu zapasowego (straże bazy odrzucają zapis z API)", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    await expect(potwierdz("delivered")).rejects.toEqual(BRAK_FUNKCJI);
    expect(zapytaniaTabel()).toHaveLength(0);
  });
});

describe("W-85/K6: rodzaj błędu potwierdzenia i komunikat ekranu", () => {
  test.each([
    [JUZ_POTWIERDZONA, "juzPotwierdzona", "Ta dostawa jest już potwierdzona."],
    [BLAD_UPRAWNIEN, "brakDostepu", "Nie masz dostępu do tej dostawy."],
    [{ code: "P0001", message: "Inny błąd stanu" }, "blad", "Nie udało się potwierdzić dostawy. Spróbuj ponownie."],
    [BRAK_FUNKCJI, "blad", "Nie udało się potwierdzić dostawy. Spróbuj ponownie."],
    [new Error("Failed to fetch"), "blad", "Nie udało się potwierdzić dostawy. Spróbuj ponownie."],
  ] as const)("%o → %s", (blad, rodzaj, komunikat) => {
    const wynik = rodzajBleduPotwierdzenia(blad);
    expect(wynik).toBe(rodzaj);
    expect(KOMUNIKAT_DOSTAWY[wynik]).toBe(komunikat);
  });
});
