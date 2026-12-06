// Wydanie, załadunek, kompletacja i przypisanie trasy w jednej operacji bazy, lista kierowców z rolą,
// zapis zapasowy na starej bazie (issue #68, T17, N7; W-37/K5, W-38/K8, W-41/K1, W-41/K10; ADR-022,
// ADR-024 pkt 2–3). Błędy: B-612 (wydanie z mroźni bez transakcji), B-613 (załadunek i przypisanie
// trasy bez transakcji, wyniki niesprawdzane).
//
// Nowy ekran na nowej bazie: useTransferOut, useDispatchToVehicle (B2B), kompletacja z
// POSOrderResolver.tsx, useAssignToDriver i useDriversWithTrucks wołają supabase.rpc z nazwą i
// argumentami funkcji z migracji _n7_wydanie_i_trasy.sql i nie piszą do tabel. Nowy ekran na starej
// bazie (funkcji nie ma, PostgREST PGRST202): zapis krok po kroku jak dziś z kontrolą błędu każdego
// kroku (lista kierowców jak dziś). Każdy inny błąd funkcji kończy operację błędem bez zapisu zapasowego.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

vi.mock("@/integrations/supabase/client", async () => ({
  supabase: (await import("./pomocnicze/atrapa-supabase")).atrapa.supabase,
}));
vi.mock("@/lib/geocode", () => ({
  geocodeAddress: vi.fn(async () => ({ lat: 52.25, lng: 21.0 })),
}));

import {
  BRAK_FUNKCJI,
  UZYTKOWNIK_TESTOWY,
  argumentyOperacji,
  atrapa,
  opakowanieZapytan,
  zapytaniaDo,
  type Zapytanie,
} from "./pomocnicze/atrapa-supabase";
import { useTransferOut } from "@/hooks/useInventory";
import { useAssignToDriver, useDispatchToVehicle, type AcceptedOrder } from "@/hooks/useLogistics";
import { useDriversWithTrucks } from "@/hooks/useDrivers";
import { skompletujZapotrzebowanie } from "@/components/logistics/POSOrderResolver";
import { geocodeAddress } from "@/lib/geocode";
import { dzisWarszawa } from "@/lib/dataLokalna";

const MROZNIA_ID = "4e26573c-b007-4136-aea4-c2ba110dcda2";
const AUTO_LOGISTYKA = "auto-logistyka";
const AUTO_KIEROWCY = "auto-kierowcy";
const KIEROWCA = "kierowca-1";
const BLAD_UPRAWNIEN = { code: "42501", message: "NOT_AUTHORIZED:Kierowca bez uprawnień", details: null, hint: null };
const BLAD_STANU = { code: "P0001", message: "Niewystarczający stan magazynowy", details: null, hint: null };
const BLAD_RLS = { code: "42501", message: "new row violates row-level security policy", details: null, hint: null };

const metody = (z: Zapytanie) => z.operacje.map((o) => o.metoda);
const zapisy = (tabela: string, metoda: "insert" | "update") =>
  zapytaniaDo(tabela).flatMap((z) => argumentyOperacji(z, metoda)).map((args) => args[0]);
const zapisyTabel = () =>
  atrapa.historia.filter((z) => !z.tabela.startsWith("rpc:") && metody(z).some((m) => ["insert", "update", "upsert", "delete"].includes(m)));
const wywolaniaRpc = (nazwa: string) => zapytaniaDo(`rpc:${nazwa}`).map((z) => argumentyOperacji(z, "rpc")[0][0]);
// Dzień polski (N8, ADR-026 pkt 5): ta sama funkcja co ekran; w południe czasu PL równy dniowi UTC.
const dzis = () => dzisWarszawa();
// Lato: 2026-07-01T22:30Z to 2 lipca, 00:30 w Polsce (B-602, W-43/K1, K2).
const PO_POLNOCY_PL = "2026-07-01T22:30:00Z";

/** Uruchamia operację z zegarem ustawionym na chwilę `teraz` (tylko Date, timery prawdziwe). */
async function oGodzinie(teraz: string, operacja: () => Promise<void>) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(teraz));
  try {
    await operacja();
  } finally {
    vi.useRealTimers();
  }
}

/** Tabele starej bazy: odpowiedzi na zapis zapasowy z opcjonalnym błędem wybranej tabeli i metody. */
function tabeleStarejBazy(blad?: { tabela: string; metoda: "insert" | "update" | "select" }) {
  return (zapytanie: Zapytanie) => {
    const m = metody(zapytanie);
    const t = zapytanie.tabela;
    const metoda = m.includes("insert") ? "insert" : m.includes("update") ? "update" : "select";
    if (blad && blad.tabela === t && blad.metoda === metoda) {
      return { data: null, error: BLAD_RLS };
    }
    if (metoda === "insert" || metoda === "update") {
      return { data: { id: `${t}-nowy` }, error: null };
    }
    if (t === "production_batches") return { data: { id: "partia-1", flavors: { name: "Śmietanka" } }, error: null };
    if (t === "pos_locations") {
      const kolumny = String(argumentyOperacji(zapytanie, "select")[0]?.[0] ?? "");
      if (kolumny.includes("address")) return { data: { id: "punkt-klienta", address: "ul. Klienta 1" }, error: null };
      const lider = argumentyOperacji(zapytanie, "eq").find((a) => a[0] === "leader_id")?.[1];
      return { data: lider === KIEROWCA ? { id: AUTO_KIEROWCY } : null, error: null };
    }
    if (t === "pos_requests") return { data: { location_id: "punkt-pos" }, error: null };
    if (t === "current_stock") {
      return { data: [{ batch_id: "partia-1", current_qty: 5, flavor_name: "Śmietanka" }], error: null };
    }
    return { data: null, error: null };
  };
}

// ---------------------------------------------------------------------------------------------
// W-37: useTransferOut → wydaj_z_mrozni
// ---------------------------------------------------------------------------------------------
const WYDANIE = {
  batchId: "partia-1",
  fromLocationId: MROZNIA_ID,
  toLocationId: "punkt-pos",
  quantity: 3,
  recipientName: "Punkt Rynek",
  recipientType: "pos",
  driverId: KIEROWCA,
  truckLocationId: AUTO_KIEROWCY,
  recipientAddress: "ul. Testowa 2",
  flavorId: "smak-1",
};

function hookWydania() {
  return renderHook(() => useTransferOut(), { wrapper: opakowanieZapytan() }).result;
}

describe("useTransferOut: wydanie z mroźni w jednej operacji bazy (W-37, B-612)", () => {
  beforeEach(() => atrapa.wyczysc());

  test("B-612 W-37/K5: woła wydaj_z_mrozni z argumentami migracji i nie pisze do tabel", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: "zlecenie-1", error: null }));
    const wynik = hookWydania();
    let zlecenie: unknown;
    await act(async () => {
      zlecenie = await wynik.current.mutateAsync(WYDANIE);
    });
    expect(wywolaniaRpc("wydaj_z_mrozni")).toEqual([
      {
        _batch_id: "partia-1",
        _quantity: 3,
        _recipient_id: "punkt-pos",
        _recipient_name: "Punkt Rynek",
        _recipient_type: "pos",
        _recipient_address: "ul. Testowa 2",
        _driver_id: KIEROWCA,
        _truck_id: AUTO_KIEROWCY,
        _delivery_date: dzis(),
      },
    ]);
    expect(zlecenie).toEqual({ id: "zlecenie-1" });
    expect(zapisyTabel()).toEqual([]);
  });

  test("B-612 W-41/K2: błąd funkcji (brak stanu) kończy wydanie błędem bez zapisu zapasowego", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BLAD_STANU }));
    const wynik = hookWydania();
    await act(async () => {
      await expect(wynik.current.mutateAsync(WYDANIE)).rejects.toMatchObject({ code: "P0001" });
    });
    expect(zapisyTabel()).toEqual([]);
  });

  test("B-612 W-37/K3: kierowca bez roli (42501) kończy wydanie błędem bez zapisu zapasowego", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BLAD_UPRAWNIEN }));
    const wynik = hookWydania();
    await act(async () => {
      await expect(wynik.current.mutateAsync(WYDANIE)).rejects.toMatchObject({ code: "42501" });
    });
    expect(zapisyTabel()).toEqual([]);
  });

  test("B-612 W-41/K10: stara baza (PGRST202) → zapis krok po kroku jak dziś", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    const wynik = hookWydania();
    await act(async () => {
      await wynik.current.mutateAsync(WYDANIE);
    });
    expect(zapisy("transfer_orders", "insert")).toEqual([
      { recipient_id: "punkt-pos", recipient_name: "Punkt Rynek", recipient_type: "pos", created_by: UZYTKOWNIK_TESTOWY },
    ]);
    expect(zapisy("transfer_order_items", "insert")).toEqual([
      { transfer_order_id: "transfer_orders-nowy", batch_id: "partia-1", flavor_name: "Śmietanka", quantity: 3 },
    ]);
    expect(zapisy("inventory_moves", "insert")).toEqual([
      { batch_id: "partia-1", from_location: MROZNIA_ID, to_location: AUTO_KIEROWCY, quantity: 3, type: "transfer", created_by: UZYTKOWNIK_TESTOWY },
    ]);
    expect(zapisy("delivery_points", "insert")).toEqual([
      {
        driver_id: KIEROWCA,
        name: "Punkt Rynek",
        address: "ul. Testowa 2",
        location_id: "punkt-pos",
        delivery_date: dzis(),
        transfer_order_id: "transfer_orders-nowy",
      },
    ]);
    expect(zapisy("delivery_items", "insert")).toEqual([
      { delivery_point_id: "delivery_points-nowy", flavor_id: "smak-1", batch_id: "partia-1", quantity: 3 },
    ]);
  });

  test("B-602 W-43/K1: po północy czasu PL (2026-07-01T22:30Z) wydaj_z_mrozni dostaje _delivery_date 2026-07-02", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: "zlecenie-1", error: null }));
    const wynik = hookWydania();
    await oGodzinie(PO_POLNOCY_PL, async () => {
      await act(async () => {
        await wynik.current.mutateAsync(WYDANIE);
      });
    });
    expect(wywolaniaRpc("wydaj_z_mrozni")).toEqual([expect.objectContaining({ _delivery_date: "2026-07-02" })]);
  });

  test("B-602 W-43/K1: stara baza (PGRST202) po północy czasu PL → zapis zapasowy punktu trasy z datą 2026-07-02", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    const wynik = hookWydania();
    await oGodzinie(PO_POLNOCY_PL, async () => {
      await act(async () => {
        await wynik.current.mutateAsync(WYDANIE);
      });
    });
    expect(wywolaniaRpc("wydaj_z_mrozni")).toEqual([expect.objectContaining({ _delivery_date: "2026-07-02" })]);
    expect(zapisy("delivery_points", "insert")).toEqual([expect.objectContaining({ delivery_date: "2026-07-02" })]);
  });

  test("B-612 W-41/K10: stara baza, błąd odczytu partii → błąd i brak dalszych zapisów", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy({ tabela: "production_batches", metoda: "select" }));
    const wynik = hookWydania();
    await act(async () => {
      await expect(wynik.current.mutateAsync(WYDANIE)).rejects.toMatchObject({ code: "42501" });
    });
    expect(zapisy("transfer_order_items", "insert")).toEqual([]);
    expect(zapisy("inventory_moves", "insert")).toEqual([]);
    expect(zapisy("delivery_points", "insert")).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// W-38/K1: useDispatchToVehicle (B2B) → zaladuj_zamowienie_b2b
// ---------------------------------------------------------------------------------------------
const ZALADUNEK = {
  orderId: "e0000000-0000-4000-8000-000000000003",
  truckLocationId: AUTO_LOGISTYKA,
  items: [
    { batchId: "partia-1", quantity: 2, flavorName: "Śmietanka", batchType: "leftover" },
    { batchId: "partia-2", quantity: 1, flavorName: "Pistacja" },
  ],
};

function hookZaladunku() {
  return renderHook(() => useDispatchToVehicle(), { wrapper: opakowanieZapytan() }).result;
}

describe("useDispatchToVehicle: załadunek zamówienia hurtowego w jednej operacji bazy (W-38, B-613)", () => {
  beforeEach(() => atrapa.wyczysc());

  test("B-613 W-38/K8: woła zaladuj_zamowienie_b2b z argumentami migracji i nie pisze do tabel", async () => {
    const wynik = hookZaladunku();
    await act(async () => {
      await wynik.current.mutateAsync(ZALADUNEK);
    });
    expect(wywolaniaRpc("zaladuj_zamowienie_b2b")).toEqual([
      {
        _order_id: ZALADUNEK.orderId,
        _truck_id: AUTO_LOGISTYKA,
        _items: [
          { batch_id: "partia-1", quantity: 2, batch_type: "leftover" },
          { batch_id: "partia-2", quantity: 1, batch_type: "full" },
        ],
      },
    ]);
    expect(wywolaniaRpc("safe_dispatch_move")).toEqual([]);
    expect(zapisyTabel()).toEqual([]);
  });

  test("B-613 W-38/K1: błąd funkcji (brak stanu drugiej pozycji) bez zapisu zapasowego", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BLAD_STANU }));
    const wynik = hookZaladunku();
    await act(async () => {
      await expect(wynik.current.mutateAsync(ZALADUNEK)).rejects.toMatchObject({ code: "P0001" });
    });
    expect(wywolaniaRpc("safe_dispatch_move")).toEqual([]);
    expect(zapisyTabel()).toEqual([]);
  });

  test("B-613 W-41/K10: stara baza (PGRST202) → safe_dispatch_move dla pozycji i stan in_route jak dziś", async () => {
    atrapa.ustawOdpowiedziRpc((nazwa) => ({ data: null, error: nazwa === "safe_dispatch_move" ? null : BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    const wynik = hookZaladunku();
    await act(async () => {
      await wynik.current.mutateAsync(ZALADUNEK);
    });
    expect(wywolaniaRpc("safe_dispatch_move")).toEqual([
      {
        _batch_id: "partia-1", _from_location: MROZNIA_ID, _to_location: AUTO_LOGISTYKA, _quantity: 2, _type: "dispatch",
        _batch_type: "leftover", _notes: "Załadunek B2B #e0000000", _created_by: UZYTKOWNIK_TESTOWY,
      },
      {
        _batch_id: "partia-2", _from_location: MROZNIA_ID, _to_location: AUTO_LOGISTYKA, _quantity: 1, _type: "dispatch",
        _batch_type: "full", _notes: "Załadunek B2B #e0000000", _created_by: UZYTKOWNIK_TESTOWY,
      },
    ]);
    expect(zapisy("b2b_orders", "update")).toEqual([expect.objectContaining({ status: "in_route" })]);
  });

  test("B-613 W-41/K10: stara baza, błąd zmiany stanu → błąd mutacji", async () => {
    atrapa.ustawOdpowiedziRpc((nazwa) => ({ data: null, error: nazwa === "safe_dispatch_move" ? null : BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy({ tabela: "b2b_orders", metoda: "update" }));
    const wynik = hookZaladunku();
    await act(async () => {
      await expect(wynik.current.mutateAsync(ZALADUNEK)).rejects.toMatchObject({ code: "42501" });
    });
  });
});

// ---------------------------------------------------------------------------------------------
// W-38/K2: kompletacja z POSOrderResolver.tsx → skompletuj_zapotrzebowanie
// ---------------------------------------------------------------------------------------------
const KOMPLETACJA = {
  requestId: "f0000000-0000-4000-8000-000000000001",
  truckId: AUTO_LOGISTYKA,
  items: [{ flavorId: "smak-1", quantity: 3 }],
  moves: [
    { batchId: "partia-1", quantity: 2 },
    { batchId: "partia-2", quantity: 1 },
  ],
};

describe("Kompletacja zapotrzebowania punktu w jednej operacji bazy (W-38, B-613)", () => {
  beforeEach(() => atrapa.wyczysc());

  test("B-613 W-38/K8: woła skompletuj_zapotrzebowanie z argumentami migracji i nie pisze do tabel", async () => {
    await skompletujZapotrzebowanie(KOMPLETACJA);
    expect(wywolaniaRpc("skompletuj_zapotrzebowanie")).toEqual([
      {
        _request_id: KOMPLETACJA.requestId,
        _truck_id: AUTO_LOGISTYKA,
        _items: [{ flavor_id: "smak-1", quantity: 3 }],
        _moves: [
          { batch_id: "partia-1", quantity: 2, batch_type: "full" },
          { batch_id: "partia-2", quantity: 1, batch_type: "full" },
        ],
      },
    ]);
    expect(wywolaniaRpc("safe_dispatch_move")).toEqual([]);
    expect(zapisyTabel()).toEqual([]);
  });

  test("B-613 W-38/K2: błąd funkcji (brak stanu smaku) bez zapisu zapasowego", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BLAD_STANU }));
    await expect(skompletujZapotrzebowanie(KOMPLETACJA)).rejects.toMatchObject({ code: "P0001" });
    expect(wywolaniaRpc("safe_dispatch_move")).toEqual([]);
    expect(zapisyTabel()).toEqual([]);
  });

  test("B-613 W-41/K10: stara baza (PGRST202) → pozycje, safe_dispatch_move i stan ready_for_dispatch jak dziś", async () => {
    atrapa.ustawOdpowiedziRpc((nazwa) => ({ data: null, error: nazwa === "safe_dispatch_move" ? null : BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    await skompletujZapotrzebowanie(KOMPLETACJA);
    expect(zapisy("pos_request_items", "insert")).toEqual([
      [{ request_id: KOMPLETACJA.requestId, flavor_id: "smak-1", quantity: 3 }],
    ]);
    expect(wywolaniaRpc("safe_dispatch_move")).toEqual([
      expect.objectContaining({ _batch_id: "partia-1", _quantity: 2, _type: "dispatch", _batch_type: "full", _notes: "Załadunek POS #f0000000" }),
      expect.objectContaining({ _batch_id: "partia-2", _quantity: 1, _type: "dispatch", _batch_type: "full", _notes: "Załadunek POS #f0000000" }),
    ]);
    expect(zapisy("pos_requests", "update")).toEqual([{ status: "ready_for_dispatch" }]);
  });

  test("B-613 W-41/K10: stara baza, błąd zmiany stanu zapotrzebowania → błąd", async () => {
    atrapa.ustawOdpowiedziRpc((nazwa) => ({ data: null, error: nazwa === "safe_dispatch_move" ? null : BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi(tabeleStarejBazy({ tabela: "pos_requests", metoda: "update" }));
    await expect(skompletujZapotrzebowanie(KOMPLETACJA)).rejects.toMatchObject({ code: "42501" });
  });
});

// ---------------------------------------------------------------------------------------------
// W-38/K3, K6: useAssignToDriver → przypisz_trase
// ---------------------------------------------------------------------------------------------
const ZAMOWIENIE: AcceptedOrder = {
  id: "e0000000-0000-4000-8000-000000000003",
  client_id: "klient-1",
  client_name: "Kawiarnia Testowa",
  delivery_date: null,
  status: "ready_for_dispatch",
  notes: null,
  source: "b2b",
  items: [{ id: "poz-1", flavor_id: "smak-1", flavor_name: "Śmietanka", quantity: 3 }],
} as AcceptedOrder;

function hookPrzypisania() {
  return renderHook(() => useAssignToDriver(), { wrapper: opakowanieZapytan() }).result;
}

describe("useAssignToDriver: przypisanie trasy w jednej operacji bazy (W-38, B-613)", () => {
  beforeEach(() => {
    atrapa.wyczysc();
    vi.mocked(geocodeAddress).mockClear();
  });

  test("B-613 W-38/K8: geokoduje adres punktu klienta i woła przypisz_trase z argumentami migracji bez zapisu do tabel", async () => {
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    atrapa.ustawOdpowiedziRpc(() => ({ data: "zlecenie-1", error: null }));
    const wynik = hookPrzypisania();
    await act(async () => {
      await wynik.current.mutateAsync({ order: ZAMOWIENIE, driverId: KIEROWCA, truckLocationId: AUTO_LOGISTYKA });
    });
    expect(geocodeAddress).toHaveBeenCalledWith("ul. Klienta 1");
    expect(wywolaniaRpc("przypisz_trase")).toEqual([
      {
        _source: "b2b",
        _order_id: ZAMOWIENIE.id,
        _driver_id: KIEROWCA,
        _truck_id: AUTO_LOGISTYKA,
        _items: [{ flavor_id: "smak-1", quantity: 3 }],
        _recipient_name: "Kawiarnia Testowa",
        _lat: 52.25,
        _lng: 21.0,
        _delivery_date: dzis(),
      },
    ]);
    expect(zapisyTabel()).toEqual([]);
  });

  test("B-613 W-38/K6: punkt klienta hurtowego wybierany spośród b2b i b2b_virtual, najstarszy", async () => {
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    const wynik = hookPrzypisania();
    await act(async () => {
      await wynik.current.mutateAsync({ order: ZAMOWIENIE, driverId: KIEROWCA, truckLocationId: AUTO_LOGISTYKA });
    });
    const odczyt = zapytaniaDo("pos_locations")[0];
    expect(argumentyOperacji(odczyt, "eq")).toContainEqual(["leader_id", "klient-1"]);
    expect(argumentyOperacji(odczyt, "in")).toContainEqual(["type", ["b2b", "b2b_virtual"]]);
    expect(argumentyOperacji(odczyt, "order")).toContainEqual(["created_at", { ascending: true }]);
  });

  test("B-613 W-38/K3: kierowca bez roli (42501) → błąd bez zapisu zapasowego", async () => {
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BLAD_UPRAWNIEN }));
    const wynik = hookPrzypisania();
    await act(async () => {
      await expect(
        wynik.current.mutateAsync({ order: ZAMOWIENIE, driverId: "bez-roli", truckLocationId: AUTO_LOGISTYKA }),
      ).rejects.toMatchObject({ code: "42501" });
    });
    expect(zapisyTabel()).toEqual([]);
  });

  test("B-613 W-41/K10: stara baza (PGRST202) → ruch auto → auto, zlecenie z order_id, punkt z pozycjami i stan in_route", async () => {
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    const wynik = hookPrzypisania();
    await act(async () => {
      await wynik.current.mutateAsync({ order: ZAMOWIENIE, driverId: KIEROWCA, truckLocationId: AUTO_LOGISTYKA });
    });
    expect(zapisy("inventory_moves", "insert")).toEqual([
      {
        batch_id: "partia-1", from_location: AUTO_LOGISTYKA, to_location: AUTO_KIEROWCY, quantity: 3, type: "transfer",
        created_by: UZYTKOWNIK_TESTOWY, notes: "Transfer logistyk → kierowca (Kawiarnia Testowa)",
      },
    ]);
    expect(zapisy("transfer_orders", "insert")).toEqual([
      { recipient_id: "punkt-klienta", recipient_name: "Kawiarnia Testowa", recipient_type: "b2b", created_by: UZYTKOWNIK_TESTOWY, order_id: ZAMOWIENIE.id },
    ]);
    expect(zapisy("delivery_points", "insert")).toEqual([
      {
        driver_id: KIEROWCA, name: "Kawiarnia Testowa", address: "ul. Klienta 1", location_id: "punkt-klienta",
        delivery_date: dzis(), transfer_order_id: "transfer_orders-nowy", lat: 52.25, lng: 21.0,
      },
    ]);
    expect(zapisy("delivery_items", "insert")).toEqual([
      { delivery_point_id: "delivery_points-nowy", flavor_id: "smak-1", batch_id: "partia-1", quantity: 3 },
    ]);
    expect(zapisy("transfer_order_items", "insert")).toEqual([
      { transfer_order_id: "transfer_orders-nowy", batch_id: "partia-1", flavor_name: "Śmietanka", quantity: 3 },
    ]);
    expect(zapisy("b2b_orders", "update")).toEqual([expect.objectContaining({ status: "in_route" })]);
  });

  test("B-602 W-43/K2: po północy czasu PL (2026-07-01T22:30Z) przypisz_trase dostaje _delivery_date 2026-07-02", async () => {
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    atrapa.ustawOdpowiedziRpc(() => ({ data: "zlecenie-1", error: null }));
    const wynik = hookPrzypisania();
    await oGodzinie(PO_POLNOCY_PL, async () => {
      await act(async () => {
        await wynik.current.mutateAsync({ order: ZAMOWIENIE, driverId: KIEROWCA, truckLocationId: AUTO_LOGISTYKA });
      });
    });
    expect(wywolaniaRpc("przypisz_trase")).toEqual([expect.objectContaining({ _delivery_date: "2026-07-02" })]);
  });

  test("B-602 W-43/K2: stara baza (PGRST202) po północy czasu PL → zapis zapasowy punktu trasy z datą 2026-07-02", async () => {
    atrapa.ustawOdpowiedzi(tabeleStarejBazy());
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    const wynik = hookPrzypisania();
    await oGodzinie(PO_POLNOCY_PL, async () => {
      await act(async () => {
        await wynik.current.mutateAsync({ order: ZAMOWIENIE, driverId: KIEROWCA, truckLocationId: AUTO_LOGISTYKA });
      });
    });
    expect(wywolaniaRpc("przypisz_trase")).toEqual([expect.objectContaining({ _delivery_date: "2026-07-02" })]);
    expect(zapisy("delivery_points", "insert")).toEqual([expect.objectContaining({ delivery_date: "2026-07-02" })]);
  });

  test("B-613 W-41/K10: stara baza, błąd ruchu auto → auto → błąd i brak zlecenia", async () => {
    atrapa.ustawOdpowiedzi(tabeleStarejBazy({ tabela: "inventory_moves", metoda: "insert" }));
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    const wynik = hookPrzypisania();
    await act(async () => {
      await expect(
        wynik.current.mutateAsync({ order: ZAMOWIENIE, driverId: KIEROWCA, truckLocationId: AUTO_LOGISTYKA }),
      ).rejects.toMatchObject({ code: "42501" });
    });
    expect(zapisy("transfer_orders", "insert")).toEqual([]);
  });

  test("B-613 W-41/K10: stara baza, błąd zmiany stanu → błąd mutacji (dziś bez kontroli)", async () => {
    atrapa.ustawOdpowiedzi(tabeleStarejBazy({ tabela: "b2b_orders", metoda: "update" }));
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    const wynik = hookPrzypisania();
    await act(async () => {
      await expect(
        wynik.current.mutateAsync({ order: ZAMOWIENIE, driverId: KIEROWCA, truckLocationId: AUTO_LOGISTYKA }),
      ).rejects.toMatchObject({ code: "42501" });
    });
  });
});

// ---------------------------------------------------------------------------------------------
// W-38/K5: useDriversWithTrucks → lista_kierowcow
// ---------------------------------------------------------------------------------------------
describe("useDriversWithTrucks: lista kierowców z aktualną rolą (W-38/K5, B-613)", () => {
  beforeEach(() => atrapa.wyczysc());

  test("B-613 W-38/K8: woła lista_kierowcow i mapuje wynik (brak imienia → „Kierowca”) bez odczytu tabel", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({
      data: [
        { user_id: KIEROWCA, name: "Jan", truck_id: AUTO_KIEROWCY, truck_name: "Auto 1" },
        { user_id: "logistyk", name: null, truck_id: AUTO_LOGISTYKA, truck_name: "Auto 2" },
      ],
      error: null,
    }));
    const { result } = renderHook(() => useDriversWithTrucks(), { wrapper: opakowanieZapytan() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(wywolaniaRpc("lista_kierowcow")).toEqual([undefined]);
    expect(result.current.data).toEqual([
      { userId: KIEROWCA, name: "Jan", truckId: AUTO_KIEROWCY, truckName: "Auto 1" },
      { userId: "logistyk", name: "Kierowca", truckId: AUTO_LOGISTYKA, truckName: "Auto 2" },
    ]);
    expect(zapytaniaDo("pos_locations")).toEqual([]);
    expect(zapytaniaDo("profiles")).toEqual([]);
  });

  test("B-613 W-38/K5: błąd funkcji (42501) → błąd zapytania bez odczytu tabel", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BLAD_UPRAWNIEN }));
    const { result } = renderHook(() => useDriversWithTrucks(), { wrapper: opakowanieZapytan() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(zapytaniaDo("pos_locations")).toEqual([]);
  });

  test("B-613 W-41/K10: stara baza (PGRST202) → lista z aut i profili jak dziś", async () => {
    atrapa.ustawOdpowiedziRpc(() => ({ data: null, error: BRAK_FUNKCJI }));
    atrapa.ustawOdpowiedzi((z) => {
      if (z.tabela === "pos_locations") return { data: [{ id: AUTO_KIEROWCY, name: "Auto 1", leader_id: KIEROWCA }], error: null };
      if (z.tabela === "profiles") return { data: [], error: null };
      return { data: null, error: null };
    });
    const { result } = renderHook(() => useDriversWithTrucks(), { wrapper: opakowanieZapytan() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([{ userId: KIEROWCA, name: "Kierowca", truckId: AUTO_KIEROWCY, truckName: "Auto 1" }]);
  });
});
