// Hooki dostawy i odbioru po N6 (issue #61; ADR-021 pkt 2; karty W-29, W-30, W-32).
// - B-614 (W-32): błąd odczytu powiązania albo zapisu stanu zapotrzebowania/zamówienia przerywa mutację
//   (ekran pokazuje istniejący komunikat błędu), a zapytania odświeżają się także po błędzie;
//   0 wierszy bez błędu (stara baza, brak polityki) to nadal sukces.
// - B-502 (W-29): zapis kierowcy nie wysyła recipient_confirmed ani recipient_confirmed_at.
// - W-29 R2: lista „Dostawy do potwierdzenia” obejmuje stany delivered i partial.
// - W-30 Z2 (O-5): potwierdzenie odbioru dostawy bez order_id nie zmienia żadnego zapotrzebowania ani
//   zamówienia (brak ścieżki zapasowej „najnowsze in_route”).
// Atrapa klienta Supabase (bez sieci i bazy); kolejność i treść zapytań z src/hooks.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));

import { BRAK_FUNKCJI, atrapa, argumentyOperacji, opakowanieZapytan, zapytaniaDo, type Wynik, type Zapytanie } from "./pomocnicze/atrapa-supabase";
import { useConfirmDelivery } from "@/hooks/useDeliveries";
import { useConfirmLogisticsDelivery } from "@/hooks/useLogistics";
import { useConfirmReceipt, useIncomingDeliveries } from "@/hooks/useIncomingDeliveries";

const PUNKT = "92000000-0000-4000-8000-0000000000aa";
const ZLECENIE = "91000000-0000-4000-8000-0000000000aa";
const ZAMOWIENIE = "e0000000-0000-4000-8000-0000000000aa";
const LOKALIZACJA = "b0000000-0000-4000-8000-0000000000aa";
const BLAD = { message: "permission denied", code: "42501" };

type Powiazanie = { recipient_type: "pos" | "b2b"; recipient_id?: string; order_id: string | null } | null;
const INNE_ZAPOTRZEBOWANIE = "f0000000-0000-4000-8000-0000000000bb";
const INNE_ZAMOWIENIE = "e0000000-0000-4000-8000-0000000000bb";
const KLIENT = "a0000000-0000-4000-8000-0000000000bb";

function czyOperacja(z: Zapytanie, metoda: string): boolean {
  return z.operacje.some((o) => o.metoda === metoda);
}

// Odpowiedzi: punkt trasy powiązany ze zleceniem, zlecenie z order_id; błąd w wybranym kroku.
function ustawBaze(opcje: { powiazanie?: Powiazanie; bladW?: "punkt" | "zlecenie" | "pos_requests" | "b2b_orders" } = {}) {
  const powiazanie = opcje.powiazanie === undefined ? { recipient_type: "pos" as const, order_id: ZAMOWIENIE } : opcje.powiazanie;
  atrapa.ustawOdpowiedzi((z): Wynik => {
    if (z.tabela === "delivery_points" && czyOperacja(z, "select")) {
      if (opcje.bladW === "punkt") return { data: null, error: BLAD };
      return { data: { transfer_order_id: powiazanie ? ZLECENIE : null, location_id: LOKALIZACJA }, error: null };
    }
    if (z.tabela === "transfer_orders") {
      if (opcje.bladW === "zlecenie") return { data: null, error: BLAD };
      return { data: powiazanie, error: null };
    }
    if (z.tabela === "pos_requests" && czyOperacja(z, "update")) {
      return opcje.bladW === "pos_requests" ? { data: null, error: BLAD } : { data: null, error: null };
    }
    if (z.tabela === "b2b_orders" && czyOperacja(z, "update")) {
      return opcje.bladW === "b2b_orders" ? { data: null, error: BLAD } : { data: null, error: null };
    }
    if (z.tabela === "delivery_items") return { data: [], error: null };
    // Druga, otwarta (in_route) pozycja tego samego odbiorcy, powiązana z inną dostawą (ADR-021 pkt 2):
    // dawna ścieżka zapasowa bez order_id trafiała właśnie w nią.
    if (z.tabela === "pos_requests" && czyOperacja(z, "select")) return { data: { id: INNE_ZAPOTRZEBOWANIE }, error: null };
    if (z.tabela === "b2b_orders" && czyOperacja(z, "select")) return { data: { id: INNE_ZAMOWIENIE }, error: null };
    if (z.tabela === "pos_locations") return { data: { leader_id: KLIENT }, error: null };
    return { data: null, error: null };
  });
}

function aktualizacje(tabela: string): Zapytanie[] {
  return zapytaniaDo(tabela).filter((z) => czyOperacja(z, "update"));
}

function opakowanieZeSzpiegiem() {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const odswiez = vi.spyOn(klient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client: klient }, children);
  return { wrapper, odswiez };
}

// Trzy hooki z tym samym kontraktem W-32; każdy wywołany tak, jak robi to jego ekran.
const HOOKI = [
  {
    nazwa: "useConfirmDelivery (kierowca, Moja Trasa)",
    uruchom: async (wrapper = opakowanieZapytan()) => {
      const { result } = renderHook(() => useConfirmDelivery(), { wrapper });
      return act(() => result.current.mutateAsync({ pointId: PUNKT, items: [], signatureData: null, targetLocationId: LOKALIZACJA }));
    },
  },
  {
    nazwa: "useConfirmLogisticsDelivery (logistyk jako kierowca, „Dostarczono w całości”)",
    uruchom: async (wrapper = opakowanieZapytan()) => {
      const { result } = renderHook(() => useConfirmLogisticsDelivery(), { wrapper });
      return act(() =>
        result.current.mutateAsync({ pointId: PUNKT, status: "delivered", truckLocationId: "auto", targetLocationId: LOKALIZACJA, items: [], signatureData: null }),
      );
    },
  },
  {
    nazwa: "useConfirmReceipt (odbiorca, „Potwierdź odbiór”)",
    uruchom: async (wrapper = opakowanieZapytan()) => {
      const { result } = renderHook(() => useConfirmReceipt(), { wrapper });
      return act(() => result.current.mutateAsync(PUNKT));
    },
  },
] as const;

beforeEach(() => {
  atrapa.wyczysc();
  // N7 (T18, W-39/K6, ADR-024 pkt 2): stara baza bez potwierdz_dostawe i potwierdz_odbior, więc hooki
  // zapisują krok po kroku jak po N6 i ten kontrakt obowiązuje bez zmian.
  atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
});

describe.each(HOOKI)("B-614, W-32: $nazwa", ({ uruchom }) => {
  test("B-614: wszystkie zapisy bez błędu → sukces i zapis stanu powiązanego zapotrzebowania", async () => {
    ustawBaze();
    await expect(uruchom()).resolves.toBeUndefined();
    expect(aktualizacje("pos_requests")).toHaveLength(1);
    expect(argumentyOperacji(aktualizacje("pos_requests")[0], "update")).toEqual([[{ status: "delivered" }]]);
    expect(argumentyOperacji(aktualizacje("pos_requests")[0], "eq")).toEqual([["id", ZAMOWIENIE]]);
  });

  test("B-614: 0 wierszy bez błędu (brak polityki na starej bazie) → sukces", async () => {
    ustawBaze({ powiazanie: { recipient_type: "b2b", order_id: ZAMOWIENIE } });
    await expect(uruchom()).resolves.toBeUndefined();
    expect(aktualizacje("b2b_orders")).toHaveLength(1);
  });

  test("B-614: błąd zapisu stanu zapotrzebowania → mutacja kończy się błędem", async () => {
    ustawBaze({ bladW: "pos_requests" });
    await expect(uruchom()).rejects.toEqual(BLAD);
  });

  test("B-614: błąd zapisu stanu zamówienia B2B → mutacja kończy się błędem", async () => {
    ustawBaze({ powiazanie: { recipient_type: "b2b", order_id: ZAMOWIENIE }, bladW: "b2b_orders" });
    await expect(uruchom()).rejects.toEqual(BLAD);
  });

  test("B-614: błąd odczytu powiązania punktu trasy → błąd, bez zapisu zapotrzebowania i zamówienia", async () => {
    ustawBaze({ bladW: "punkt" });
    await expect(uruchom()).rejects.toEqual(BLAD);
    expect(aktualizacje("pos_requests")).toHaveLength(0);
    expect(aktualizacje("b2b_orders")).toHaveLength(0);
  });

  test("B-614: błąd odczytu zlecenia wydania → błąd, bez zapisu zapotrzebowania i zamówienia", async () => {
    ustawBaze({ bladW: "zlecenie" });
    await expect(uruchom()).rejects.toEqual(BLAD);
    expect(aktualizacje("pos_requests")).toHaveLength(0);
    expect(aktualizacje("b2b_orders")).toHaveLength(0);
  });

  test("B-614: po błędzie mutacja kończy się błędem, a zapytania i tak się odświeżają (onSettled)", async () => {
    ustawBaze({ bladW: "pos_requests" });
    const { wrapper, odswiez } = opakowanieZeSzpiegiem();
    await expect(uruchom(wrapper)).rejects.toEqual(BLAD);
    await waitFor(() => expect(odswiez).toHaveBeenCalledWith({ queryKey: ["incoming-deliveries"] }));
    expect(odswiez).toHaveBeenCalledWith({ queryKey: ["pos-requests"] });
    expect(odswiez).toHaveBeenCalledWith({ queryKey: ["b2b-orders"] });
  });

  test.each(["pos", "b2b"] as const)(
    "W-30 Z2 (O-5): zlecenie %s bez order_id, a odbiorca ma inną otwartą pozycję → bez odczytu i zapisu zapotrzebowań i zamówień",
    async (rodzaj) => {
      ustawBaze({ powiazanie: { recipient_type: rodzaj, recipient_id: LOKALIZACJA, order_id: null } });
      await expect(uruchom()).resolves.toBeUndefined();
      expect(zapytaniaDo("pos_requests")).toHaveLength(0);
      expect(zapytaniaDo("b2b_orders")).toHaveLength(0);
    },
  );
});

describe("B-502, W-29: kierowca nie potwierdza odbioru za odbiorcę", () => {
  test("B-502: useConfirmDelivery zapisuje stan, datę i podpis bez recipient_confirmed i recipient_confirmed_at", async () => {
    ustawBaze();
    await HOOKI[0].uruchom();
    const [zapis] = aktualizacje("delivery_points");
    const [[wartosci]] = argumentyOperacji(zapis, "update") as [[Record<string, unknown>]];
    expect(Object.keys(wartosci).sort()).toEqual(["delivered_at", "signature_data", "status"]);
    expect(wartosci.status).toBe("delivered");
  });

  test.each(["delivered", "partial", "failed"] as const)(
    "B-502: useConfirmLogisticsDelivery (%s) zapisuje stan bez recipient_confirmed i recipient_confirmed_at",
    async (stan) => {
      ustawBaze();
      const { result } = renderHook(() => useConfirmLogisticsDelivery(), { wrapper: opakowanieZapytan() });
      await act(() =>
        result.current.mutateAsync({ pointId: PUNKT, status: stan, truckLocationId: "auto", targetLocationId: LOKALIZACJA, items: [], signatureData: null }),
      );
      const [zapis] = aktualizacje("delivery_points");
      const [[wartosci]] = argumentyOperacji(zapis, "update") as [[Record<string, unknown>]];
      expect(Object.keys(wartosci).sort()).toEqual(["delivered_at", "signature_data", "status"]);
      expect(wartosci.status).toBe(stan);
    },
  );

  test("W-29/K4: useConfirmReceipt zapisuje potwierdzenie odbioru odbiorcy (recipient_confirmed = true z datą)", async () => {
    ustawBaze({ powiazanie: null });
    await HOOKI[2].uruchom();
    const [zapis] = aktualizacje("delivery_points");
    const [[wartosci]] = argumentyOperacji(zapis, "update") as [[Record<string, unknown>]];
    expect(wartosci.recipient_confirmed).toBe(true);
    expect(typeof wartosci.recipient_confirmed_at).toBe("string");
  });
});

describe("W-29 R2: lista „Dostawy do potwierdzenia” (useIncomingDeliveries)", () => {
  test("W-29 R2: filtr obejmuje stany delivered i partial, bez potwierdzenia i bez archiwum", async () => {
    atrapa.ustawOdpowiedzi(() => ({ data: [], error: null }));
    const { result } = renderHook(() => useIncomingDeliveries(LOKALIZACJA), { wrapper: opakowanieZapytan() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const [lista] = zapytaniaDo("delivery_points");
    expect(argumentyOperacji(lista, "in")).toEqual([["status", ["delivered", "partial"]]]);
    expect(argumentyOperacji(lista, "eq")).toEqual([
      ["location_id", LOKALIZACJA],
      ["recipient_confirmed", false],
    ]);
    expect(argumentyOperacji(lista, "is")).toEqual([["archived_at", null]]);
  });
});
