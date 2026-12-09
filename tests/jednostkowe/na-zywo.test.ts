// Mapa odświeżania na żywo i łączenie zdarzeń (issue #149, T48; W-71; ADR-033 pkt 1, 3, 7).
// Mapa src/lib/naZywo.ts: tabela z publikacji supabase_realtime → prefiksy kluczy TanStack Query.
// Hook useOdswiezanieNaZywo z atrapą kanału: zdarzenie unieważnia tylko klucze swojej tabeli, a seria
// zdarzeń z okna 300 ms daje jedno unieważnienie na klucz.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import migracjaN13 from "../../supabase/migrations/20261209180100_n13_publikacja_realtime.sql?raw";
import { realtime } from "./pomocnicze/atrapa-realtime";

vi.mock("@/integrations/supabase/client", async () => {
  const { realtime: r } = await import("./pomocnicze/atrapa-realtime");
  return { supabase: r.supabase };
});

import {
  KLUCZE_NA_ZYWO,
  OKNO_LACZENIA_MS,
  TABELE_NA_ZYWO,
  kluczeDlaTabel,
  wszystkieKlucze,
} from "@/lib/naZywo";
import { useOdswiezanieNaZywo } from "@/hooks/useOdswiezanieNaZywo";
import { KLUCZ_UPRAWNIEN } from "@/hooks/useUprawnieniaWidokow";

/** Tabele publikacji po N13: pięć sprzed N13 i dziewięć z ADR-033 pkt 1. */
const TABELE_SPRZED_N13 = ["b2b_reservations", "b2b_orders", "flavors", "pos_inventories", "pos_inventory_items"];
const TABELE_ADR_033 = [
  "production_batches",
  "inventory_moves",
  "pos_requests",
  "pos_request_items",
  "b2b_order_items",
  "delivery_points",
  "delivery_items",
  "transfer_orders",
  "pos_locations",
];

const pierwsze = (klucze: readonly (readonly string[])[]) => klucze.map((k) => k[0]);

describe("mapa src/lib/naZywo.ts (ADR-033 pkt 1, 7)", () => {
  test("obejmuje dokładnie tabele publikacji supabase_realtime: pięć sprzed N13 i dziewięć z migracji N13", () => {
    expect([...TABELE_NA_ZYWO].sort()).toEqual([...TABELE_SPRZED_N13, ...TABELE_ADR_033].sort());
    for (const tabela of TABELE_ADR_033) expect(migracjaN13).toContain(`'${tabela}'`);
  });

  test("każda tabela ma co najmniej jeden klucz, bez powtórzeń", () => {
    for (const tabela of TABELE_NA_ZYWO) {
      const klucze = pierwsze(KLUCZE_NA_ZYWO[tabela]);
      expect(klucze.length, tabela).toBeGreaterThan(0);
      expect(new Set(klucze).size, tabela).toBe(klucze.length);
    }
  });

  test.each([
    [
      "production_batches",
      ["current_stock", "freezer_summary", "batches", "admin-freezer-data", "admin-stock-matrix", "admin-kpis", "pos-stock", "truck-stock", "admin-pos-overview"],
    ],
    [
      "inventory_moves",
      ["current_stock", "freezer_summary", "batches", "admin-freezer-data", "admin-stock-matrix", "admin-kpis", "pos-stock", "truck-stock", "admin-pos-overview", "pos-location-summary"],
    ],
    ["b2b_orders", ["logistics-accepted-orders", "logistics-w-trasie", "admin-b2b-orders", "admin-kpis", "b2b-orders", "b2b-availability"]],
    ["b2b_order_items", ["logistics-accepted-orders", "admin-b2b-orders", "admin-kpis", "b2b-orders", "b2b-availability"]],
    ["b2b_reservations", ["logistics-accepted-orders", "admin-b2b-orders", "admin-kpis", "b2b-orders", "b2b-availability"]],
    ["pos_requests", ["logistics-pos-orders", "logistics-w-trasie", "pos-requests", "admin-pos-orders", "admin-pos-overview", "admin-kpis"]],
    ["pos_request_items", ["logistics-pos-orders", "pos-requests", "admin-pos-orders", "admin-kpis"]],
    ["pos_inventories", ["logistics-pos-orders", "pos-requests", "admin-pos-orders", "admin-pos-overview", "admin-kpis", "pos-stock", "pos-latest-shortages"]],
    ["pos_inventory_items", ["admin-pos-overview", "admin-kpis", "pos-stock"]],
    ["delivery_points", ["driver-deliveries", "logistics-deliveries", "logistics-w-trasie", "incoming-deliveries", "delivery-registry", "admin-kpis"]],
    ["delivery_items", ["driver-deliveries", "logistics-deliveries", "incoming-deliveries", "delivery-registry", "admin-kpis"]],
    ["transfer_orders", ["driver-deliveries", "logistics-deliveries", "logistics-w-trasie", "incoming-deliveries", "delivery-registry", "admin-kpis"]],
    ["flavors", ["b2b-products", "b2b-availability", "flavors", "flavors-active"]],
    ["pos_locations", ["admin-locations", "admin-location-details", "admin-pos-overview", "pos-location", "b2b-location"]],
  ])("%s unieważnia klucze widoków z ADR-033 pkt 7 i karty W-71", (tabela, oczekiwane) => {
    expect(pierwsze(KLUCZE_NA_ZYWO[tabela as keyof typeof KLUCZE_NA_ZYWO])).toEqual(expect.arrayContaining(oczekiwane));
  });

  test("bez kluczy ekranów spoza łańcucha: matryca uprawnień, dziennik korekt, użytkownicy (W-71 poza zakresem)", () => {
    const wszystkie = pierwsze(wszystkieKlucze());
    for (const klucz of [KLUCZ_UPRAWNIEN, "admin-ledger", "admin-users", "users"]) {
      expect(wszystkie).not.toContain(klucz);
    }
  });

  test("kluczeDlaTabel łączy klucze kilku tabel bez powtórzeń; nieznana tabela nic nie dodaje", () => {
    const klucze = pierwsze(kluczeDlaTabel(["b2b_orders", "b2b_order_items", "nie_ma_takiej"]));
    expect(new Set(klucze).size).toBe(klucze.length);
    expect(klucze).toEqual(expect.arrayContaining(pierwsze(KLUCZE_NA_ZYWO.b2b_orders)));
    expect(kluczeDlaTabel(["nie_ma_takiej"])).toEqual([]);
  });
});

describe("zdarzenie unieważnia tylko klucze swojej tabeli, łączone w oknie 300 ms (ADR-033 pkt 3)", () => {
  let klient: QueryClient;
  let uniewaznij: ReturnType<typeof vi.spyOn>;

  const uniewaznione = () => uniewaznij.mock.calls.map(([f]) => (f as { queryKey: string[] }).queryKey);

  function zamontuj() {
    const opakowanie = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: klient }, children);
    return renderHook(() => useOdswiezanieNaZywo("u-1", "logistics"), { wrapper: opakowanie });
  }

  beforeEach(() => {
    vi.useFakeTimers();
    realtime.wyczysc();
    klient = new QueryClient();
    uniewaznij = vi.spyOn(klient, "invalidateQueries");
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("jeden kanał z `postgres_changes` event '*' bez filtra dla każdej tabeli mapy", () => {
    zamontuj();
    expect(realtime.channel).toHaveBeenCalledTimes(1);
    const [kanal] = realtime.kanaly;
    expect(kanal.sluchacze.map((s) => s.filtr.table).sort()).toEqual([...TABELE_NA_ZYWO].sort());
    for (const s of kanal.sluchacze) {
      expect(s.typ).toBe("postgres_changes");
      expect(s.filtr).toEqual({ event: "*", schema: "public", table: s.filtr.table });
    }
  });

  test("zmiana b2b_orders po 300 ms unieważnia dokładnie klucze b2b_orders, przed upływem okna nic", () => {
    zamontuj();
    realtime.ustawStatus("SUBSCRIBED");

    realtime.emituj("b2b_orders");
    vi.advanceTimersByTime(OKNO_LACZENIA_MS - 1);
    expect(uniewaznij).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(uniewaznione()).toEqual(KLUCZE_NA_ZYWO.b2b_orders.map((k) => [...k]));
    expect(pierwsze(uniewaznione())).not.toContain("production_history");
  });

  test("seria zmian w oknie (kompletacja kilku pozycji) daje jedno unieważnienie na klucz", () => {
    zamontuj();
    realtime.ustawStatus("SUBSCRIBED");

    realtime.emituj("b2b_order_items", "UPDATE");
    vi.advanceTimersByTime(100);
    realtime.emituj("b2b_order_items", "UPDATE");
    realtime.emituj("b2b_orders", "UPDATE");
    vi.advanceTimersByTime(100);
    realtime.emituj("b2b_reservations", "DELETE");
    vi.advanceTimersByTime(OKNO_LACZENIA_MS);

    const klucze = pierwsze(uniewaznione());
    expect(new Set(klucze).size).toBe(klucze.length);
    expect(klucze.sort()).toEqual(
      pierwsze(kluczeDlaTabel(["b2b_order_items", "b2b_orders", "b2b_reservations"])).sort(),
    );
  });

  test("zdarzenie po zamknięciu okna otwiera nowe okno i unieważnia ponownie", () => {
    zamontuj();
    realtime.ustawStatus("SUBSCRIBED");

    realtime.emituj("flavors", "UPDATE");
    vi.advanceTimersByTime(OKNO_LACZENIA_MS);
    realtime.emituj("flavors", "UPDATE");
    vi.advanceTimersByTime(OKNO_LACZENIA_MS);

    expect(uniewaznij).toHaveBeenCalledTimes(KLUCZE_NA_ZYWO.flavors.length * 2);
  });

  test("zapytanie z prefiksem klucza tabeli (z filtrami) jest unieważnione, zapytanie innej tabeli nie", () => {
    klient.setQueryData(["admin-b2b-orders", { status: "submitted" }], ["z1"]);
    klient.setQueryData(["production_history", {}], ["h1"]);
    zamontuj();
    realtime.ustawStatus("SUBSCRIBED");

    realtime.emituj("b2b_orders");
    vi.advanceTimersByTime(OKNO_LACZENIA_MS);

    expect(klient.getQueryState(["admin-b2b-orders", { status: "submitted" }])?.isInvalidated).toBe(true);
    expect(klient.getQueryState(["production_history", {}])?.isInvalidated).toBe(false);
  });
});
