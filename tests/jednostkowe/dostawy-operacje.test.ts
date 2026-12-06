// Potwierdzenie dostawy i potwierdzenie odbioru w jednej operacji bazy, zapis zapasowy na starej bazie
// (issue #69, T18, N7; W-39/K6, W-41/K1, W-41/K10; ADR-022, ADR-024 pkt 2–3). Błąd: B-614 (potwierdzenie
// krok po kroku, błąd w połowie zostawiał część zapisów).
//
// Nowy ekran na nowej bazie: useConfirmDelivery („Moja Trasa”, /driver), useConfirmLogisticsDelivery
// („Auto”) i useConfirmReceipt (/pos „DOSTAWY”, /b2b „Dostawy”) wołają supabase.rpc z nazwą i argumentami
// funkcji z migracji _n7_dostawy.sql i nie piszą do tabel. Nowy ekran na starej bazie (funkcji nie ma,
// PostgREST PGRST202): zapis krok po kroku jak po N6 (dostawy-bledy-zapisu.test.ts). Każdy inny błąd
// funkcji kończy operację błędem bez zapisu zapasowego.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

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
  type Wynik,
  type Zapytanie,
} from "./pomocnicze/atrapa-supabase";
import { useConfirmDelivery } from "@/hooks/useDeliveries";
import { useConfirmLogisticsDelivery } from "@/hooks/useLogistics";
import { useConfirmReceipt } from "@/hooks/useIncomingDeliveries";
import type { DeliveryItem } from "@/types/driver";

const PUNKT = "92000000-0000-4000-8000-0000000000aa";
const LOKALIZACJA = "b0000000-0000-4000-8000-0000000000aa";
const ZLECENIE = "91000000-0000-4000-8000-0000000000aa";
const ZAMOWIENIE = "e0000000-0000-4000-8000-0000000000aa";
const AUTO_KIEROWCY = "auto-kierowcy";
const AUTO_LOGISTYKA = "auto-logistyka";
const BLAD_UPRAWNIEN = { code: "42501", message: "NOT_AUTHORIZED:Brak uprawnień", details: null, hint: null };
const BLAD_STANU = { code: "P0001", message: "Niewystarczający stan magazynowy", details: null, hint: null };

const metody = (z: Zapytanie) => z.operacje.map((o) => o.metoda);
const zapisyTabel = () =>
  atrapa.historia.filter((z) => !z.tabela.startsWith("rpc:") && metody(z).some((m) => ["insert", "update", "upsert", "delete"].includes(m)));
const wywolaniaRpc = (nazwa: string) => zapytaniaDo(`rpc:${nazwa}`).map((z) => argumentyOperacji(z, "rpc")[0][0]);
const zapisy = (tabela: string, metoda: "insert" | "update") =>
  zapytaniaDo(tabela).flatMap((z) => argumentyOperacji(z, metoda)).map((args) => args[0]);

/** Tabele starej bazy: auto kierowcy, punkt trasy powiązany ze zleceniem zapotrzebowania. */
function tabeleStarejBazy(zapytanie: Zapytanie): Wynik {
  const m = metody(zapytanie);
  if (m.includes("insert") || m.includes("update")) return { data: null, error: null };
  if (zapytanie.tabela === "pos_locations") return { data: { id: AUTO_KIEROWCY }, error: null };
  if (zapytanie.tabela === "delivery_points") return { data: { transfer_order_id: ZLECENIE, location_id: LOKALIZACJA }, error: null };
  if (zapytanie.tabela === "transfer_orders") return { data: { recipient_type: "pos", order_id: ZAMOWIENIE }, error: null };
  if (zapytanie.tabela === "delivery_items") return { data: [], error: null };
  return { data: null, error: null };
}

function pozycjaKierowcy(batchId: string | null, quantity: number): DeliveryItem {
  return { id: `poz-${batchId}`, flavorId: "smak-1", flavorName: "Śmietanka", color: "#fff", quantity, batchId };
}

function opakowanieZeSzpiegiem() {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const odswiez = vi.spyOn(klient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client: klient }, children);
  return { wrapper, odswiez };
}

async function dostawaKierowcy(wrapper = opakowanieZapytan()) {
  const { result } = renderHook(() => useConfirmDelivery(), { wrapper });
  return act(() =>
    result.current.mutateAsync({
      pointId: PUNKT,
      items: [pozycjaKierowcy("partia-1", 3), pozycjaKierowcy("partia-2", 0), pozycjaKierowcy(null, 2)],
      signatureData: "podpis",
      targetLocationId: LOKALIZACJA,
    }),
  );
}

async function dostawaLogistyka(status: "delivered" | "partial" | "failed", wrapper = opakowanieZapytan()) {
  const { result } = renderHook(() => useConfirmLogisticsDelivery(), { wrapper });
  return act(() =>
    result.current.mutateAsync({
      pointId: PUNKT,
      status,
      truckLocationId: AUTO_LOGISTYKA,
      targetLocationId: LOKALIZACJA,
      items: [
        { batchId: "partia-1", quantity: status === "failed" ? 0 : 2 },
        { batchId: "", quantity: status === "failed" ? 0 : 1 },
      ],
      signatureData: null,
    }),
  );
}

async function odbior(wrapper = opakowanieZapytan()) {
  const { result } = renderHook(() => useConfirmReceipt(), { wrapper });
  return act(() => result.current.mutateAsync(PUNKT));
}

beforeEach(() => {
  atrapa.wyczysc();
  atrapa.ustawOdpowiedzi(tabeleStarejBazy);
});

// ---------------------------------------------------------------------------------------------
// useConfirmDelivery → potwierdz_dostawe
// ---------------------------------------------------------------------------------------------
describe("B-614, W-39/K6: useConfirmDelivery woła potwierdz_dostawe", () => {
  test("B-614: rpc potwierdz_dostawe z punktem, stanem delivered, autem kierowcy, pozycjami i podpisem; bez zapisów do tabel", async () => {
    await expect(dostawaKierowcy()).resolves.toBeUndefined();
    expect(wywolaniaRpc("potwierdz_dostawe")).toEqual([
      {
        _point_id: PUNKT,
        _status: "delivered",
        _truck_id: AUTO_KIEROWCY,
        _items: [{ batch_id: "partia-1", quantity: 3 }],
        _signature_data: "podpis",
      },
    ]);
    expect(argumentyOperacji(zapytaniaDo("pos_locations")[0], "eq")).toEqual([
      ["type", "truck"],
      ["leader_id", UZYTKOWNIK_TESTOWY],
    ]);
    expect(zapisyTabel()).toHaveLength(0);
    expect(zapytaniaDo("transfer_orders")).toHaveLength(0);
  });

  test.each([
    ["42501 (cudza dostawa)", BLAD_UPRAWNIEN],
    ["P0001 (ilość ponad stan auta)", BLAD_STANU],
  ])("B-614: błąd funkcji %s → mutacja kończy się błędem bez zapisu zapasowego", async (_opis, blad) => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: blad }));
    await expect(dostawaKierowcy()).rejects.toEqual(blad);
    expect(zapisyTabel()).toHaveLength(0);
  });

  test("B-614: brak funkcji (PGRST202) → zapis zapasowy jak po N6: punkt, ruch delivery i stan zapotrzebowania", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    await expect(dostawaKierowcy()).resolves.toBeUndefined();
    expect(zapisy("delivery_points", "update")).toEqual([
      expect.objectContaining({ status: "delivered", signature_data: "podpis" }),
    ]);
    expect(zapisy("inventory_moves", "insert")).toEqual([
      [expect.objectContaining({ batch_id: "partia-1", quantity: 3, type: "delivery", from_location: AUTO_KIEROWCY, to_location: LOKALIZACJA })],
    ]);
    expect(zapisy("pos_requests", "update")).toEqual([{ status: "delivered" }]);
  });

  test("B-614: po błędzie funkcji zapytania i tak się odświeżają (onSettled)", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BLAD_UPRAWNIEN }));
    const { wrapper, odswiez } = opakowanieZeSzpiegiem();
    await expect(dostawaKierowcy(wrapper)).rejects.toEqual(BLAD_UPRAWNIEN);
    await waitFor(() => expect(odswiez).toHaveBeenCalledWith({ queryKey: ["driver-deliveries"] }));
    expect(odswiez).toHaveBeenCalledWith({ queryKey: ["truck-stock"] });
  });
});

// ---------------------------------------------------------------------------------------------
// useConfirmLogisticsDelivery → potwierdz_dostawe
// ---------------------------------------------------------------------------------------------
describe("B-614, W-39/K6: useConfirmLogisticsDelivery woła potwierdz_dostawe", () => {
  test.each(["delivered", "partial"] as const)(
    "B-614: „%s” → rpc z autem z ekranu i pozycjami z ilością > 0 i partią; bez zapisów do tabel",
    async (stan) => {
      await expect(dostawaLogistyka(stan)).resolves.toBeUndefined();
      expect(wywolaniaRpc("potwierdz_dostawe")).toEqual([
        {
          _point_id: PUNKT,
          _status: stan,
          _truck_id: AUTO_LOGISTYKA,
          _items: [{ batch_id: "partia-1", quantity: 2 }],
          _signature_data: null,
        },
      ]);
      expect(zapisyTabel()).toHaveLength(0);
    },
  );

  test("B-614: „Nie dostarczono” → rpc ze stanem failed i pustą listą pozycji", async () => {
    await expect(dostawaLogistyka("failed")).resolves.toBeUndefined();
    expect(wywolaniaRpc("potwierdz_dostawe")).toEqual([
      { _point_id: PUNKT, _status: "failed", _truck_id: AUTO_LOGISTYKA, _items: [], _signature_data: null },
    ]);
    expect(zapisyTabel()).toHaveLength(0);
  });

  test.each([
    ["42501", BLAD_UPRAWNIEN],
    ["P0001", BLAD_STANU],
  ])("B-614: błąd funkcji %s → błąd bez zapisu zapasowego", async (_kod, blad) => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: blad }));
    await expect(dostawaLogistyka("partial")).rejects.toEqual(blad);
    expect(zapisyTabel()).toHaveLength(0);
  });

  test("B-614: brak funkcji (PGRST202) → zapis zapasowy jak po N6 (punkt partial, ruch 2 szt., zapotrzebowanie)", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    await expect(dostawaLogistyka("partial")).resolves.toBeUndefined();
    expect(zapisy("delivery_points", "update")).toEqual([expect.objectContaining({ status: "partial" })]);
    expect(zapisy("inventory_moves", "insert")).toEqual([
      [expect.objectContaining({ batch_id: "partia-1", quantity: 2, from_location: AUTO_LOGISTYKA, to_location: LOKALIZACJA })],
    ]);
    expect(zapisy("pos_requests", "update")).toEqual([{ status: "delivered" }]);
  });

  test("B-614: brak funkcji (PGRST202) i „Nie dostarczono” → punkt failed bez ruchów i bez zmiany zapotrzebowania", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    await expect(dostawaLogistyka("failed")).resolves.toBeUndefined();
    expect(zapisy("delivery_points", "update")).toEqual([expect.objectContaining({ status: "failed", delivered_at: null })]);
    expect(zapisy("inventory_moves", "insert")).toHaveLength(0);
    expect(zapisy("pos_requests", "update")).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------------------------
// useConfirmReceipt → potwierdz_odbior
// ---------------------------------------------------------------------------------------------
describe("B-614, W-39/K6: useConfirmReceipt woła potwierdz_odbior", () => {
  test("B-614: rpc potwierdz_odbior z punktem trasy; bez odczytów i zapisów tabel", async () => {
    await expect(odbior()).resolves.toBeUndefined();
    expect(wywolaniaRpc("potwierdz_odbior")).toEqual([{ _point_id: PUNKT }]);
    expect(atrapa.historia.filter((z) => !z.tabela.startsWith("rpc:"))).toHaveLength(0);
  });

  test.each([
    ["42501 (odbiorca innego punktu)", BLAD_UPRAWNIEN],
    ["P0001 (błąd domknięcia)", { code: "P0001", message: "Stan nie pozwala na zmianę", details: null, hint: null }],
  ])("B-614: błąd funkcji %s → błąd bez zapisu zapasowego", async (_opis, blad) => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: blad }));
    await expect(odbior()).rejects.toEqual(blad);
    expect(zapisyTabel()).toHaveLength(0);
  });

  test("B-614: brak funkcji (PGRST202) → zapis zapasowy jak po N6: potwierdzenie i domknięcie zapotrzebowania", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    await expect(odbior()).resolves.toBeUndefined();
    expect(zapisy("delivery_points", "update")).toEqual([
      expect.objectContaining({ recipient_confirmed: true, recipient_confirmed_at: expect.any(String) }),
    ]);
    expect(zapisy("pos_requests", "update")).toEqual([{ status: "delivered" }]);
  });

  test("B-614: po błędzie funkcji zapytania odbiorcy i tak się odświeżają (onSettled)", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BLAD_UPRAWNIEN }));
    const { wrapper, odswiez } = opakowanieZeSzpiegiem();
    await expect(odbior(wrapper)).rejects.toEqual(BLAD_UPRAWNIEN);
    await waitFor(() => expect(odswiez).toHaveBeenCalledWith({ queryKey: ["incoming-deliveries"] }));
    expect(odswiez).toHaveBeenCalledWith({ queryKey: ["pos-requests"] });
  });
});
