// Hooki dostawy i odbioru (issue #61; ADR-021 pkt 2; karty W-29, W-30, W-32), stan po N16 (issue #222,
// T64; W-85 R5, R6, K7, K8; ADR-039 pkt 3, 7).
// - B-502 (W-29): kierowca nie potwierdza odbioru za odbiorcę. Po N16 kierowca i logistyk w ogóle nie
//   potwierdzają dostawy: hooki useConfirmDelivery i useConfirmLogisticsDelivery (z zapisem stanu, daty i
//   podpisu wprost do delivery_points) usunięte, potwierdza wyłącznie odbiorca (dostawy-operacje.test.ts).
// - B-614 i W-30 Z2 (zapis krok po kroku po N6) nie dotyczą już ekranu: hook odbiorcy nie pisze tabel,
//   całość robi funkcja bazy (supabase/tests/ dla N16).
// - W-29 R2 → W-85 R5: lista „W drodze” obejmuje przystanki w trasie (pending) i dostarczone przed N16
//   (delivered, partial) bez potwierdzenia odbiorcy i bez archiwum, bez ograniczenia daty.
// - W-85 R8, K8: „Historia” to dostawy potwierdzone przez odbiorcę w ostatnich 30 dniach.
// Atrapa klienta Supabase (bez sieci i bazy); kolejność i treść zapytań z src/hooks.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import { atrapa, argumentyOperacji, opakowanieZapytan, zapytaniaDo } from "./pomocnicze/atrapa-supabase";
import * as dostawyKierowcy from "@/hooks/useDeliveries";
import * as logistyka from "@/hooks/useLogistics";
import * as dostawyOdbiorcy from "@/hooks/useIncomingDeliveries";
import { granicaHistoriiDostaw, useHistoriaDostawOdbiorcy, useIncomingDeliveries } from "@/hooks/useIncomingDeliveries";

const LOKALIZACJA = "b0000000-0000-4000-8000-0000000000aa";

beforeEach(() => {
  atrapa.wyczysc();
  atrapa.ustawOdpowiedzi(() => ({ data: [], error: null }));
});

describe("B-502, W-85 R6, K7: kierowca i logistyk nie potwierdzają dostawy", () => {
  test("moduły kierowcy, logistyki i odbiorcy nie mają hooków potwierdzenia przez kierowcę ani starego odbioru", () => {
    expect(Object.keys(dostawyKierowcy)).not.toContain("useConfirmDelivery");
    expect(Object.keys(logistyka)).not.toContain("useConfirmLogisticsDelivery");
    expect(Object.keys(dostawyOdbiorcy)).not.toContain("useConfirmReceipt");
    expect(Object.keys(dostawyOdbiorcy)).toContain("usePotwierdzDostawe");
  });
});

describe("W-85 R5: lista „W drodze” (useIncomingDeliveries)", () => {
  test("filtr: pending, delivered i partial, bez potwierdzenia odbiorcy, bez archiwum, bez ograniczenia daty", async () => {
    const { result } = renderHook(() => useIncomingDeliveries(LOKALIZACJA), { wrapper: opakowanieZapytan() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const [lista] = zapytaniaDo("delivery_points");
    expect(argumentyOperacji(lista, "in")).toEqual([["status", ["pending", "delivered", "partial"]]]);
    expect(argumentyOperacji(lista, "eq")).toEqual([
      ["location_id", LOKALIZACJA],
      ["recipient_confirmed", false],
    ]);
    expect(argumentyOperacji(lista, "is")).toEqual([["archived_at", null]]);
    expect(argumentyOperacji(lista, "gte")).toEqual([]);
  });
});

describe("W-85 R8, K8: „Historia” odbiorcy (useHistoriaDostawOdbiorcy)", () => {
  test("filtr: potwierdzone przez odbiorcę od granicy 30 dni wstecz, bez archiwum, najnowsze pierwsze", async () => {
    const teraz = new Date("2026-12-18T12:00:00Z");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(teraz);
    try {
      const { result } = renderHook(() => useHistoriaDostawOdbiorcy(LOKALIZACJA), { wrapper: opakowanieZapytan() });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      const [lista] = zapytaniaDo("delivery_points");
      expect(argumentyOperacji(lista, "eq")).toEqual([
        ["location_id", LOKALIZACJA],
        ["recipient_confirmed", true],
      ]);
      expect(argumentyOperacji(lista, "gte")).toEqual([["recipient_confirmed_at", "2026-11-18T12:00:00.000Z"]]);
      expect(argumentyOperacji(lista, "is")).toEqual([["archived_at", null]]);
      expect(argumentyOperacji(lista, "order")).toEqual([["recipient_confirmed_at", { ascending: false }]]);
    } finally {
      vi.useRealTimers();
    }
  });

  test("granica historii to dokładnie 30 dni przed chwilą odczytu", () => {
    expect(granicaHistoriiDostaw(new Date("2026-03-31T08:30:00Z"))).toBe("2026-03-01T08:30:00.000Z");
  });
});
