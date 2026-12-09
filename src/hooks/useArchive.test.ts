// Archiwizacja przez RPC z kontrolą błędu (issue #147, T43; karta W-73, ADR-034 pkt 2).
// - Ścieżka główna: public.archiwizuj_rekord(p_tabela, p_id, p_archiwizuj, p_powod) dla czterech tabel
//   archiwizowalnych, bez zwykłego UPDATE.
// - W-73/K5 (R4): RPC kończy się błędem P0002 (0 zmienionych wierszy) albo 42501 (brak uprawnień) → mutacja
//   kończy się błędem z tekstem karty; nigdy sukces.
// - Zapas dla starej bazy bez funkcji (PGRST202): dotychczasowy UPDATE z .select(); 0 wierszy → ten sam
//   błąd, 1 wiersz → sukces.
// Atrapa klienta Supabase (bez sieci i bazy).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("../../tests/jednostkowe/pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import {
  BRAK_FUNKCJI,
  UZYTKOWNIK_TESTOWY,
  argumentyOperacji,
  atrapa,
  opakowanieZapytan,
  zapytaniaDo,
  type Wynik,
} from "../../tests/jednostkowe/pomocnicze/atrapa-supabase";
import { KOMUNIKAT_BRAK_ZMIANY, useArchiveRecord, useUnarchiveRecord } from "./useArchive";
import type { ArchivableTable } from "@/lib/recordLifecycle";

const ID = "90000000-0000-4000-8000-0000000000aa";
const TABELE: ArchivableTable[] = ["delivery_points", "b2b_orders", "pos_requests", "transfer_orders"];
const BRAK_ZMIANY = {
  code: "P0002",
  message: "Nie udało się zarchiwizować: rekord nie istnieje albo nie masz do niego uprawnień.",
  details: null,
  hint: null,
};
const BRAK_UPRAWNIEN = { code: "42501", message: "Brak uprawnień do tej operacji.", details: null, hint: null };

function rpcZwraca(wynik: Wynik) {
  atrapa.ustawOdpowiedziRpc(() => wynik);
}

function updateZwraca(wynik: Wynik) {
  atrapa.ustawOdpowiedzi((z) => (z.operacje.some((o) => o.metoda === "update") ? wynik : { data: null, error: null }));
}

function wywolaniaRpc() {
  return zapytaniaDo("rpc:archiwizuj_rekord").map((z) => z.operacje[0].args[0]);
}

async function archiwizuj(opcje: { table?: ArchivableTable; reason?: string; mode?: "archive" | "cleanup" } = {}) {
  const { result } = renderHook(() => useArchiveRecord(), { wrapper: opakowanieZapytan() });
  let blad: unknown = null;
  await act(async () => {
    try {
      await result.current.mutateAsync({ table: opcje.table ?? "delivery_points", id: ID, reason: opcje.reason ?? "stara trasa", mode: opcje.mode });
    } catch (e) {
      blad = e;
    }
  });
  return blad as { message?: string } | null;
}

async function przywroc(table: ArchivableTable = "delivery_points") {
  const { result } = renderHook(() => useUnarchiveRecord(), { wrapper: opakowanieZapytan() });
  let blad: unknown = null;
  await act(async () => {
    try {
      await result.current.mutateAsync({ table, id: ID });
    } catch (e) {
      blad = e;
    }
  });
  return blad as { message?: string } | null;
}

beforeEach(() => {
  atrapa.wyczysc();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

describe("useArchiveRecord: archiwizacja przez archiwizuj_rekord (ADR-034 pkt 2)", () => {
  test.each(TABELE)("tabela %s: jedno wywołanie RPC z p_archiwizuj=true i powodem, bez zwykłego UPDATE", async (tabela) => {
    rpcZwraca({ data: { id: ID, zarchiwizowany: true }, error: null });
    expect(await archiwizuj({ table: tabela, reason: "  stara trasa  " })).toBeNull();
    expect(wywolaniaRpc()).toEqual([{ p_tabela: tabela, p_id: ID, p_archiwizuj: true, p_powod: "stara trasa" }]);
    expect(zapytaniaDo(tabela)).toHaveLength(0);
  });

  test("tryb cleanup („Porządkowanie”) wysyła powód z przedrostkiem „ARTEFAKT: ”", async () => {
    rpcZwraca({ data: { id: ID, zarchiwizowany: true }, error: null });
    expect(await archiwizuj({ table: "b2b_orders", reason: "abc", mode: "cleanup" })).toBeNull();
    expect(wywolaniaRpc()).toEqual([{ p_tabela: "b2b_orders", p_id: ID, p_archiwizuj: true, p_powod: "ARTEFAKT: abc" }]);
  });

  test("powód krótszy niż 3 znaki po trim: błąd bez wywołania RPC", async () => {
    const blad = await archiwizuj({ reason: "  ab  " });
    expect(blad?.message).toBe("Powód archiwizacji musi mieć min. 3 znaki");
    expect(wywolaniaRpc()).toHaveLength(0);
  });

  test("W-73/K5: RPC z błędem P0002 (0 zmienionych wierszy) kończy mutację błędem z tekstem karty", async () => {
    rpcZwraca({ data: null, error: BRAK_ZMIANY });
    const blad = await archiwizuj();
    expect(blad?.message).toBe(KOMUNIKAT_BRAK_ZMIANY);
    expect(KOMUNIKAT_BRAK_ZMIANY).toBe(
      "Nie udało się zarchiwizować: rekord nie istnieje albo nie masz do niego uprawnień.",
    );
    expect(zapytaniaDo("delivery_points")).toHaveLength(0);
  });

  test("W-73 (brak dostępu): RPC z błędem 42501 kończy mutację błędem z tym samym tekstem karty, bez zapasu", async () => {
    rpcZwraca({ data: null, error: BRAK_UPRAWNIEN });
    expect((await archiwizuj())?.message).toBe(KOMUNIKAT_BRAK_ZMIANY);
    expect(zapytaniaDo("delivery_points")).toHaveLength(0);
  });

  test("błąd usługi (inny kod) przechodzi do ekranu z opisem jak dziś, bez zapasu", async () => {
    rpcZwraca({ data: null, error: { code: "08006", message: "connection failure", details: null, hint: null } });
    expect((await archiwizuj())?.message).toBe("connection failure");
    expect(zapytaniaDo("delivery_points")).toHaveLength(0);
  });

  test("W-73/K5: stara baza (PGRST202) → UPDATE z .select(); 0 wierszy kończy mutację błędem i ostrzeżeniem z tabelą i id", async () => {
    rpcZwraca({ data: null, error: BRAK_FUNKCJI });
    updateZwraca({ data: [], error: null });
    const blad = await archiwizuj();
    expect(blad?.message).toBe(KOMUNIKAT_BRAK_ZMIANY);
    const [update] = zapytaniaDo("delivery_points");
    const [zmiany] = argumentyOperacji(update, "update")[0] as [Record<string, unknown>];
    expect(zmiany).toEqual({
      archived_at: expect.any(String),
      archived_by: UZYTKOWNIK_TESTOWY,
      archive_reason: "stara trasa",
    });
    expect(argumentyOperacji(update, "eq")).toEqual([["id", ID]]);
    expect(argumentyOperacji(update, "select")).toEqual([["id"]]);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining(`delivery_points ${ID}`));
  });

  test("stara baza (PGRST202) → UPDATE z .select(); 1 wiersz to sukces", async () => {
    rpcZwraca({ data: null, error: BRAK_FUNKCJI });
    updateZwraca({ data: [{ id: ID }], error: null });
    expect(await archiwizuj()).toBeNull();
    expect(zapytaniaDo("delivery_points")).toHaveLength(1);
  });

  test("stara baza (PGRST202): błąd UPDATE przechodzi do ekranu", async () => {
    rpcZwraca({ data: null, error: BRAK_FUNKCJI });
    updateZwraca({ data: null, error: { code: "42501", message: "permission denied" } });
    expect((await archiwizuj())?.message).toBe("permission denied");
  });
});

describe("useUnarchiveRecord: przywrócenie przez archiwizuj_rekord (ADR-034 pkt 2)", () => {
  test.each(TABELE)("tabela %s: jedno wywołanie RPC z p_archiwizuj=false, bez zwykłego UPDATE", async (tabela) => {
    rpcZwraca({ data: { id: ID, zarchiwizowany: false }, error: null });
    expect(await przywroc(tabela)).toBeNull();
    expect(wywolaniaRpc()).toEqual([{ p_tabela: tabela, p_id: ID, p_archiwizuj: false }]);
    expect(zapytaniaDo(tabela)).toHaveLength(0);
  });

  test("W-73 R4: RPC z błędem P0002 kończy przywrócenie błędem z tekstem karty", async () => {
    rpcZwraca({ data: null, error: BRAK_ZMIANY });
    expect((await przywroc())?.message).toBe(KOMUNIKAT_BRAK_ZMIANY);
  });

  test("stara baza (PGRST202) → UPDATE z .select(); 0 wierszy kończy przywrócenie błędem", async () => {
    rpcZwraca({ data: null, error: BRAK_FUNKCJI });
    updateZwraca({ data: [], error: null });
    expect((await przywroc())?.message).toBe(KOMUNIKAT_BRAK_ZMIANY);
    const [update] = zapytaniaDo("delivery_points");
    expect(argumentyOperacji(update, "update")[0]).toEqual([{ archived_at: null, archived_by: null, archive_reason: null }]);
    expect(argumentyOperacji(update, "select")).toEqual([["id"]]);
  });

  test("stara baza (PGRST202) → UPDATE z .select(); 1 wiersz to sukces", async () => {
    rpcZwraca({ data: null, error: BRAK_FUNKCJI });
    updateZwraca({ data: [{ id: ID }], error: null });
    expect(await przywroc()).toBeNull();
  });
});
