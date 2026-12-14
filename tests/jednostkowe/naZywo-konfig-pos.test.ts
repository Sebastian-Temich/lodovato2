// #185 a (test lokalny właściciela 2026-12-14): nowy punkt POS pojawiał się w „Konfig. POS” dopiero po
// czasie, bo mapa na żywo nie unieważniała klucza listy POSConfigPanel (`admin-pos-locations`).
// Reszta mapy: tests/jednostkowe/na-zywo.test.ts.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { realtime } from "./pomocnicze/atrapa-realtime";

vi.mock("@/integrations/supabase/client", async () => {
  const { realtime: r } = await import("./pomocnicze/atrapa-realtime");
  return { supabase: r.supabase };
});

import { KLUCZE_NA_ZYWO, OKNO_LACZENIA_MS, kluczeDlaTabel } from "@/lib/naZywo";
import { useOdswiezanieNaZywo } from "@/hooks/useOdswiezanieNaZywo";

describe("#185 a: zmiana pos_locations odświeża listę „Konfig. POS”", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    realtime.wyczysc();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("mapa naZywo: pos_locations unieważnia admin-pos-locations", () => {
    expect(KLUCZE_NA_ZYWO.pos_locations.map((k) => k[0])).toContain("admin-pos-locations");
    expect(kluczeDlaTabel(["pos_locations"]).map((k) => k[0])).toContain("admin-pos-locations");
  });

  test("dodanie punktu w innym panelu (INSERT pos_locations) unieważnia otwartą listę „Konfig. POS” bez przeładowania", () => {
    const klient = new QueryClient();
    klient.setQueryData(["admin-pos-locations"], [{ id: "p1", name: "Punkt Testowy Rynek" }]);
    const opakowanie = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: klient }, children);
    renderHook(() => useOdswiezanieNaZywo("u-admin", "admin"), { wrapper: opakowanie });
    realtime.ustawStatus("SUBSCRIBED");

    realtime.emituj("pos_locations", "INSERT");
    vi.advanceTimersByTime(OKNO_LACZENIA_MS);

    expect(klient.getQueryState(["admin-pos-locations"])?.isInvalidated).toBe(true);
  });
});
