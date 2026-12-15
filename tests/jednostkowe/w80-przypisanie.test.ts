// W-80/K4 (issue #192, T55; ADR-035 pkt 2–3, ADR-036 pkt 3): przypisanie kierowcy (useAssignToDriver)
// bierze miejsce z lokalizacji odbiorcy, a wyszukiwanie adresu (geocodeAddress) woła tylko, gdy lokalizacja
// go nie ma. Trasa kierowcy (useDriverDeliveries) i „Auto” (useLogisticsDeliveries) czytają miejsce punktu
// z lokalizacji, a bez niego z delivery_points.lat/lng. Atrapa klienta Supabase z tabelami w pamięci.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";

type Wiersz = Record<string, unknown>;

const baza = vi.hoisted(() => ({
  tabele: {} as Record<string, Record<string, unknown>[]>,
  /** Stara baza bez kolumn pos_locations.lat/lng (przed migracją N14): select z `lat` daje 42703. */
  bezKolumnWspolrzednych: false,
  rpc: [] as { nazwa: string; argumenty: Record<string, unknown> }[],
  /** Co robi RPC przypisz_trase poza zapisem argumentów (np. dodaje punkt trasy). */
  poPrzypisaniu: null as null | ((argumenty: Record<string, unknown>) => void),
  geocode: vi.fn<(adres: string) => Promise<{ lat: number; lng: number } | null>>(),
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    let wiersze = [...(baza.tabele[tabela] ?? [])];
    let kolumny = "";
    const wynik = () => {
      if (tabela === "pos_locations" && baza.bezKolumnWspolrzednych && /\blat\b/.test(kolumny)) {
        return { data: null, error: { code: "42703", message: "column pos_locations.lat does not exist" } };
      }
      return { data: wiersze, error: null };
    };
    const z = {
      select: (k = "*") => {
        kolumny = k;
        return z;
      },
      in: (kolumna: string, wartosci: unknown[]) => {
        wiersze = wiersze.filter((w) => wartosci.includes(w[kolumna]));
        return z;
      },
      eq: (kolumna: string, wartosc: unknown) => {
        wiersze = wiersze.filter((w) => w[kolumna] === wartosc);
        return z;
      },
      is: () => z,
      gt: () => z,
      order: () => z,
      limit: () => z,
      maybeSingle: async () => {
        const w = wynik();
        return w.error ? w : { data: (w.data as Wiersz[])[0] ?? null, error: null };
      },
      then: (ok: (w: unknown) => unknown, blad?: (e: unknown) => unknown) => Promise.resolve(wynik()).then(ok, blad),
    };
    return z;
  }
  return {
    supabase: {
      auth: { getUser: async () => ({ data: { user: { id: "kierowca-1" } } }) },
      from: zapytanie,
      rpc: async (nazwa: string, argumenty: Record<string, unknown>) => {
        baza.rpc.push({ nazwa, argumenty });
        if (nazwa === "przypisz_trase") baza.poPrzypisaniu?.(argumenty);
        return { data: null, error: null };
      },
    },
  };
});
vi.mock("@/lib/geocode", () => ({ geocodeAddress: baza.geocode, wyszukajAdres: vi.fn() }));

import { useAssignToDriver, useLogisticsDeliveries, type AcceptedOrder } from "@/hooks/useLogistics";
import { useDriverDeliveries } from "@/hooks/useDeliveries";
import { dzisWarszawa } from "@/lib/dataLokalna";

const KLIENT_B2B = { id: "lok-b2b", name: "Hurt Rynek", address: "ul. Rynek 1, Kraków", type: "b2b_virtual", leader_id: "klient-1", created_at: "2026-01-01" };
const PUNKT_POS = { id: "lok-pos", name: "Punkt Floriańska", address: "ul. Floriańska 3, Kraków", type: "pos", leader_id: null, created_at: "2026-01-01" };

const ZAMOWIENIE_B2B: AcceptedOrder = {
  id: "zam-1",
  client_id: "klient-1",
  client_name: "Hurt Rynek",
  delivery_date: null,
  status: "ready_for_dispatch",
  notes: null,
  source: "b2b",
  items: [{ id: "poz-1", flavor_id: "smak-1", flavor_name: "Śmietanka", quantity: 2 }],
};
const ZAPOTRZEBOWANIE: AcceptedOrder = { ...ZAMOWIENIE_B2B, id: "zap-1", source: "pos", client_name: "Punkt Floriańska", location_id: "lok-pos" };

beforeEach(() => {
  baza.tabele = {
    pos_locations: [
      { ...KLIENT_B2B, lat: 50.0614, lng: 19.9366 },
      { ...PUNKT_POS, lat: 50.0631, lng: 19.9385 },
    ],
    pos_requests: [{ id: "zap-1", location_id: "lok-pos" }],
    delivery_points: [],
    delivery_items: [],
    transfer_orders: [],
  };
  baza.bezKolumnWspolrzednych = false;
  baza.rpc = [];
  baza.poPrzypisaniu = null;
  baza.geocode.mockReset();
  baza.geocode.mockResolvedValue({ lat: 52.2297, lng: 21.0122 });
});

function nowyKlient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
}

function owijka(klient: QueryClient) {
  return ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client: klient }, children);
}

async function przypisz(zamowienie: AcceptedOrder, klient = nowyKlient()) {
  const { result } = renderHook(() => useAssignToDriver(), { wrapper: owijka(klient) });
  await act(async () => {
    await result.current.mutateAsync({ order: zamowienie, driverId: "kierowca-1", truckLocationId: "auto-1" });
  });
  return baza.rpc.find((r) => r.nazwa === "przypisz_trase")?.argumenty;
}

describe("W-80/K4: przypisanie kierowcy bierze miejsce z lokalizacji odbiorcy", () => {
  test("klient B2B z miejscem: przypisz_trase dostaje współrzędne lokalizacji, geocodeAddress nie jest wołane", async () => {
    const argumenty = await przypisz(ZAMOWIENIE_B2B);

    expect(argumenty).toMatchObject({ _lat: 50.0614, _lng: 19.9366, _order_id: "zam-1", _source: "b2b" });
    expect(baza.geocode).not.toHaveBeenCalled();
  });

  test("punkt sprzedaży z miejscem: przypisz_trase dostaje współrzędne punktu, bez wyszukiwania adresu", async () => {
    const argumenty = await przypisz(ZAPOTRZEBOWANIE);

    expect(argumenty).toMatchObject({ _lat: 50.0631, _lng: 19.9385, _source: "pos" });
    expect(baza.geocode).not.toHaveBeenCalled();
  });

  test("lokalizacja bez miejsca: zostaje dzisiejsze wyszukiwanie adresu, jego wynik trafia do przypisz_trase", async () => {
    baza.tabele.pos_locations = [{ ...KLIENT_B2B, lat: null, lng: null }];

    const argumenty = await przypisz(ZAMOWIENIE_B2B);

    expect(baza.geocode).toHaveBeenCalledTimes(1);
    expect(baza.geocode).toHaveBeenCalledWith(KLIENT_B2B.address);
    expect(argumenty).toMatchObject({ _lat: 52.2297, _lng: 21.0122 });
  });

  test("stara baza bez kolumn współrzędnych (42703): przypisanie działa jak dziś, z wyszukiwaniem adresu", async () => {
    baza.bezKolumnWspolrzednych = true;

    const argumenty = await przypisz(ZAPOTRZEBOWANIE);

    expect(baza.geocode).toHaveBeenCalledWith(PUNKT_POS.address);
    expect(argumenty).toMatchObject({ _lat: 52.2297, _lng: 21.0122 });
  });

  test("lokalizacja bez miejsca i nieudane wyszukiwanie: przypisanie kończy się sukcesem, punkt bez współrzędnych", async () => {
    baza.tabele.pos_locations = [{ ...PUNKT_POS, lat: null, lng: null }];
    baza.geocode.mockResolvedValue(null);

    const argumenty = await przypisz(ZAPOTRZEBOWANIE);

    expect(argumenty).toMatchObject({ _lat: null, _lng: null });
  });

  test("po przypisaniu odświeżane są trasa kierowcy i „Auto” (driver-deliveries, logistics-deliveries)", async () => {
    const klient = nowyKlient();
    const uniewaznij = vi.spyOn(klient, "invalidateQueries");

    await przypisz(ZAMOWIENIE_B2B, klient);

    const klucze = uniewaznij.mock.calls.map(([filtr]) => (filtr as { queryKey: unknown[] }).queryKey[0]);
    expect(klucze).toEqual(expect.arrayContaining(["driver-deliveries", "logistics-deliveries"]));
  });

  test("pinezka dodana po przypisaniu jest widoczna na trasie kierowcy z miejscem lokalizacji", async () => {
    baza.poPrzypisaniu = (a) => {
      baza.tabele.delivery_points.push({
        id: "pkt-nowy",
        driver_id: a._driver_id,
        name: a._recipient_name,
        address: KLIENT_B2B.address,
        location_id: KLIENT_B2B.id,
        delivery_date: a._delivery_date,
        status: "pending",
        transfer_order_id: null,
        lat: a._lat,
        lng: a._lng,
      });
    };
    const klient = nowyKlient();
    const trasa = renderHook(() => useDriverDeliveries(), { wrapper: owijka(klient) });
    await waitFor(() => expect(trasa.result.current.data).toEqual([]));

    await przypisz(ZAMOWIENIE_B2B, klient);

    await waitFor(() =>
      expect(trasa.result.current.data).toEqual([expect.objectContaining({ id: "pkt-nowy", lat: 50.0614, lng: 19.9366 })]),
    );
  });
});

describe("W-80/K1, K3 (ADR-035 pkt 2): źródło miejsca punktu trasy przy wyświetlaniu", () => {
  function punkt(id: string, lokalizacja: string | null, lat: number | null, lng: number | null): Wiersz {
    return {
      id,
      driver_id: "kierowca-1",
      name: `Punkt ${id}`,
      address: `ul. Testowa ${id}`,
      location_id: lokalizacja,
      delivery_date: dzisWarszawa(),
      status: "pending",
      transfer_order_id: null,
      delivered_at: null,
      created_at: "2026-12-15T08:00:00Z",
      lat,
      lng,
    };
  }

  beforeEach(() => {
    baza.tabele.pos_locations = [
      { ...PUNKT_POS, lat: 50.0631, lng: 19.9385 },
      { ...KLIENT_B2B, lat: null, lng: null },
    ];
    baza.tabele.delivery_points = [
      // Pinezka przesunięta po przypisaniu: lokalizacja ma nowe miejsce, punkt trasy stare.
      punkt("1", PUNKT_POS.id, 49.0, 18.0),
      // Lokalizacja bez miejsca: stare współrzędne punktu trasy.
      punkt("2", KLIENT_B2B.id, 50.1, 19.1),
      // Ani lokalizacja, ani punkt trasy.
      punkt("3", KLIENT_B2B.id, null, null),
    ];
  });

  const OCZEKIWANE = [
    { id: "1", lat: 50.0631, lng: 19.9385 },
    { id: "2", lat: 50.1, lng: 19.1 },
    { id: "3", lat: null, lng: null },
  ];

  test("useDriverDeliveries: miejsce z lokalizacji, bez niego z delivery_points.lat/lng, bez obu brak", async () => {
    const { result } = renderHook(() => useDriverDeliveries(), { wrapper: owijka(nowyKlient()) });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.map(({ id, lat, lng }) => ({ id, lat, lng }))).toEqual(OCZEKIWANE);
    expect(baza.geocode).not.toHaveBeenCalled();
  });

  test("useLogisticsDeliveries („Auto”): to samo źródło miejsca", async () => {
    const { result } = renderHook(() => useLogisticsDeliveries(), { wrapper: owijka(nowyKlient()) });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.map(({ id, lat, lng }) => ({ id, lat, lng }))).toEqual(OCZEKIWANE);
  });

  test("stara baza bez kolumn współrzędnych lokalizacji: trasa działa na delivery_points.lat/lng", async () => {
    baza.bezKolumnWspolrzednych = true;
    const { result } = renderHook(() => useDriverDeliveries(), { wrapper: owijka(nowyKlient()) });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.map(({ lat, lng }) => [lat, lng])).toEqual([
      [49.0, 18.0],
      [50.1, 19.1],
      [null, null],
    ]);
  });
});
