// W-80 (issue #192, T55; ADR-035 pkt 2, 4; ADR-036 pkt 2–5): mapa trasy kierowcy w „Trasy”
// (LogisticsDriverRoute, DeliveryMap, DeliveryList), mapa trasy auta w „Auto” (LogisticsVehicle), mapka
// punktu przy zleceniu w „Kompletacji” (LogisticsPickingQueue) i link „Nawiguj”. Prawdziwe hooki na atrapie
// Supabase z tabelami w pamięci; kontener Leaflet to lekka atrapa (ADR-036 pkt 4): pinezka to element z
// tytułem „Punkt N: NAZWA”, dymek renderuje się od razu. Wyszukiwanie adresu (src/lib/geocode) to atrapa
// licząca wywołania: wyświetlenie mapy nie może go uruchomić (W-80 R4).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";

type Wiersz = Record<string, unknown>;

const baza = vi.hoisted(() => ({
  tabele: {} as Record<string, Record<string, unknown>[]>,
  geocode: vi.fn(async () => null),
  wyszukaj: vi.fn(async () => ({ stan: "brak" })),
  mapa: {
    invalidateSize: () => {},
    getContainer: () => document.createElement("div"),
    fitBounds: vi.fn(),
    setView: vi.fn(),
  },
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    let wiersze = [...(baza.tabele[tabela] ?? [])];
    const z = {
      select: () => z,
      in: (kolumna: string, wartosci: unknown[]) => {
        wiersze = wiersze.filter((w) => wartosci.includes(w[kolumna]));
        return z;
      },
      eq: (kolumna: string, wartosc: unknown) => {
        wiersze = wiersze.filter((w) => w[kolumna] === wartosc);
        return z;
      },
      is: (kolumna: string, wartosc: unknown) => {
        wiersze = wiersze.filter((w) => (w[kolumna] ?? null) === wartosc);
        return z;
      },
      gt: (kolumna: string, wartosc: number) => {
        wiersze = wiersze.filter((w) => Number(w[kolumna]) > wartosc);
        return z;
      },
      order: () => z,
      limit: () => z,
      maybeSingle: () => Promise.resolve({ data: wiersze[0] ?? null, error: null }),
      then: (ok: (w: { data: unknown; error: null }) => unknown) => Promise.resolve({ data: wiersze, error: null }).then(ok),
    };
    return z;
  }
  return {
    supabase: {
      auth: { getUser: () => Promise.resolve({ data: { user: { id: "kierowca-1" } } }) },
      from: zapytanie,
      rpc: () => Promise.resolve({ data: null, error: null }),
    },
  };
});
vi.mock("@/lib/geocode", () => ({ geocodeAddress: baza.geocode, wyszukajAdres: baza.wyszukaj }));
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children, center, zoom }: { children: ReactNode; center: [number, number]; zoom: number }) => (
    <div data-testid="kontener-mapy" data-srodek={center.join(",")} data-przyblizenie={zoom}>
      {children}
    </div>
  ),
  TileLayer: () => null,
  Marker: ({
    title,
    position,
    icon,
    children,
  }: {
    title: string;
    position: [number, number];
    icon?: { options: { html?: string } };
    children?: ReactNode;
  }) => (
    <div data-testid="pinezka" title={title} data-miejsce={position.join(",")} data-ikona={icon?.options.html ?? ""}>
      {children}
    </div>
  ),
  Popup: ({ children }: { children: ReactNode }) => <div data-testid="dymek">{children}</div>,
  useMap: () => baza.mapa,
}));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/components/driver/TruckInventory", () => ({ TruckInventory: () => null }));
vi.mock("@/hooks/useRipeningFlavors", () => ({ useRipeningFlavors: () => ({ data: {} }) }));
vi.mock("@/hooks/usePOSSummary", () => ({ usePOSLocationSummary: () => ({ data: undefined }) }));
vi.mock("@/components/pos/POSContainersSummary", () => ({ POSContainersSummary: () => null }));
vi.mock("@/components/logistics/AssignDriverModal", () => ({ AssignDriverModal: () => null }));
vi.mock("@/components/logistics/POSOrderResolver", () => ({ POSOrderResolver: () => null }));

import { DeliveryMap, linkNawigacji } from "@/components/driver/DeliveryMap";
import { LogisticsDriverRoute } from "@/components/logistics/LogisticsDriverRoute";
import { LogisticsVehicle } from "@/components/logistics/LogisticsVehicle";
import { LogisticsPickingQueue } from "@/components/logistics/LogisticsPickingQueue";
import { KLUCZE_NA_ZYWO, kluczeDlaTabel } from "@/lib/naZywo";
import { dzisWarszawa } from "@/lib/dataLokalna";
import type { DeliveryPoint } from "@/types/driver";

const NAZWA_MAPY = "Mapa trasy dnia";
const BRAK_NA_LISCIE = "Brak lokalizacji na mapie";
const ZADEN_PUNKT = "Żaden punkt trasy nie ma lokalizacji na mapie. Nawigacja działa po adresie.";

/** Lokalizacja odbiorcy (pos_locations). */
function lokalizacja(id: string, nazwa: string, lat: number | null, lng: number | null, inne: Wiersz = {}): Wiersz {
  return { id, name: nazwa, address: `ul. ${nazwa} 1, Kraków`, type: "pos", leader_id: null, created_at: "2026-01-01", lat, lng, ...inne };
}

/** Punkt trasy na dziś kierowcy testu. */
function punktTrasy(id: string, lok: Wiersz, inne: Wiersz = {}): Wiersz {
  return {
    id,
    driver_id: "kierowca-1",
    name: lok.name,
    address: lok.address,
    location_id: lok.id,
    delivery_date: dzisWarszawa(),
    status: "pending",
    transfer_order_id: null,
    delivered_at: null,
    created_at: "2026-12-15T08:00:00Z",
    lat: null,
    lng: null,
    ...inne,
  };
}

const RYNEK = lokalizacja("lok-1", "Punkt Rynek", 50.061697, 19.937116);
const KAZIMIERZ = lokalizacja("lok-2", "Punkt Kazimierz", 50.051849, 19.944544);
const PODGORZE = lokalizacja("lok-3", "Punkt Podgórze", null, null);

function ustawTrase(lokalizacje: Wiersz[], punkty: Wiersz[]) {
  baza.tabele = {
    pos_locations: [...lokalizacje, { id: "auto-1", name: "Auto", address: "-", type: "truck", leader_id: "kierowca-1" }],
    delivery_points: punkty,
    delivery_items: [],
    transfer_orders: [],
    current_stock: [],
  };
}

function owijka({ children }: { children: ReactNode }) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={klient}>{children}</QueryClientProvider>;
}

const pinezki = () => screen.getAllByTestId("pinezka");
const tytulyPinezek = () => pinezki().map((p) => p.getAttribute("title"));

beforeEach(() => {
  baza.geocode.mockClear();
  baza.wyszukaj.mockClear();
  baza.mapa.fitBounds.mockClear();
  baza.mapa.setView.mockClear();
});

describe("W-80/K1, K3: mapa w „Trasy” (LogisticsDriverRoute)", () => {
  test("K1: punkty ze współrzędnymi lokalizacji: ponumerowane pinezki w kolejności dostaw, zero wyszukiwań adresu", async () => {
    ustawTrase([RYNEK, KAZIMIERZ], [punktTrasy("p1", RYNEK), punktTrasy("p2", KAZIMIERZ)]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });

    const mapa = await screen.findByRole("region", { name: NAZWA_MAPY });
    expect(within(mapa).getAllByTestId("pinezka").map((p) => p.getAttribute("title"))).toEqual([
      "Punkt 1: Punkt Rynek",
      "Punkt 2: Punkt Kazimierz",
    ]);
    expect(pinezki().map((p) => p.getAttribute("data-miejsce"))).toEqual(["50.061697,19.937116", "50.051849,19.944544"]);
    expect(pinezki()[0].getAttribute("data-ikona")).toContain(">1<");
    expect(pinezki()[1].getAttribute("data-ikona")).toContain(">2<");
    expect(baza.geocode).not.toHaveBeenCalled();
    expect(baza.wyszukaj).not.toHaveBeenCalled();
    expect(screen.queryByText(BRAK_NA_LISCIE)).toBeNull();
  });

  test("K3: punkt bez współrzędnych: „Brak lokalizacji na mapie” przy punkcie na liście i licznik pod mapą", async () => {
    ustawTrase([RYNEK, PODGORZE], [punktTrasy("p1", RYNEK), punktTrasy("p2", PODGORZE)]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });

    await screen.findByRole("region", { name: NAZWA_MAPY });
    expect(tytulyPinezek()).toEqual(["Punkt 1: Punkt Rynek"]);
    expect(screen.getByText("Bez lokalizacji na mapie: 1 punkt")).toBeInTheDocument();
    const kartaPodgorza = screen.getByRole("heading", { name: "Punkt Podgórze" }).closest(".border-2") as HTMLElement;
    expect(within(kartaPodgorza).getByText(BRAK_NA_LISCIE)).toBeInTheDocument();
    const kartaRynku = screen.getByRole("heading", { name: "Punkt Rynek" }).closest(".border-2") as HTMLElement;
    expect(within(kartaRynku).queryByText(BRAK_NA_LISCIE)).toBeNull();
    expect(baza.geocode).not.toHaveBeenCalled();
  });

  test("źródło miejsca: lokalizacja przed delivery_points.lat/lng, bez niej współrzędne punktu trasy (ADR-035 pkt 2)", async () => {
    ustawTrase(
      [RYNEK, PODGORZE],
      [punktTrasy("p1", RYNEK, { lat: 49.1, lng: 18.1 }), punktTrasy("p2", PODGORZE, { lat: 50.04, lng: 19.95 })],
    );

    render(<LogisticsDriverRoute />, { wrapper: owijka });

    await screen.findByRole("region", { name: NAZWA_MAPY });
    expect(pinezki().map((p) => p.getAttribute("data-miejsce"))).toEqual(["50.061697,19.937116", "50.04,19.95"]);
    expect(screen.queryByText(/Bez lokalizacji na mapie/)).toBeNull();
  });

  test("żaden punkt bez miejsca: zamiast mapy komunikat, bez wyszukiwania adresów", async () => {
    ustawTrase([PODGORZE], [punktTrasy("p1", PODGORZE)]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });

    expect(await screen.findByText(ZADEN_PUNKT)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: NAZWA_MAPY })).toBeNull();
    expect(screen.getByText(BRAK_NA_LISCIE)).toBeInTheDocument();
    expect(baza.geocode).not.toHaveBeenCalled();
  });

  test("punkt dostarczony zostaje na mapie wyszarzony (R6)", async () => {
    ustawTrase([RYNEK, KAZIMIERZ], [punktTrasy("p1", RYNEK, { status: "delivered" }), punktTrasy("p2", KAZIMIERZ)]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });

    await screen.findByRole("region", { name: NAZWA_MAPY });
    expect(pinezki()[0].getAttribute("data-ikona")).toContain("bg-muted");
    expect(pinezki()[1].getAttribute("data-ikona")).not.toContain("bg-muted");
  });
});

describe("DeliveryMap: widok mapy", () => {
  const punkt = (id: string, nazwa: string, lat: number | null, lng: number | null): DeliveryPoint => ({
    id,
    name: nazwa,
    address: `ul. ${nazwa} 1`,
    status: "pending",
    deliveryDate: "2026-12-15",
    lat,
    lng,
    items: [],
  });

  test("jeden punkt: mapa wyśrodkowana na nim, przybliżenie 15", () => {
    render(<DeliveryMap deliveryPoints={[punkt("a", "Rynek", 50.061697, 19.937116)]} />);

    const kontener = screen.getByTestId("kontener-mapy");
    expect(kontener.getAttribute("data-srodek")).toBe("50.061697,19.937116");
    expect(kontener.getAttribute("data-przyblizenie")).toBe("15");
    expect(baza.mapa.fitBounds).not.toHaveBeenCalled();
  });

  test("kilka punktów: widok dopasowany do wszystkich pinezek", () => {
    render(<DeliveryMap deliveryPoints={[punkt("a", "Rynek", 50.06, 19.93), punkt("b", "Nowa Huta", 50.07, 20.03)]} />);

    expect(baza.mapa.fitBounds).toHaveBeenCalledTimes(1);
    const [granice] = baza.mapa.fitBounds.mock.calls[0] as [{ getSouthWest(): { lat: number; lng: number }; getNorthEast(): { lat: number; lng: number } }];
    expect(granice.getSouthWest()).toMatchObject({ lat: 50.06, lng: 19.93 });
    expect(granice.getNorthEast()).toMatchObject({ lat: 50.07, lng: 20.03 });
  });

  test("licznik odmienia „punkt”: 2 punkty, 5 punktów", () => {
    const bez = (n: number) => Array.from({ length: n }, (_, i) => punkt(`b${i}`, `Bez ${i}`, null, null));
    const { rerender } = render(<DeliveryMap deliveryPoints={[punkt("a", "Rynek", 50.06, 19.93), ...bez(2)]} />);
    expect(screen.getByText("Bez lokalizacji na mapie: 2 punkty")).toBeInTheDocument();

    rerender(<DeliveryMap deliveryPoints={[punkt("a", "Rynek", 50.06, 19.93), ...bez(5)]} />);
    expect(screen.getByText("Bez lokalizacji na mapie: 5 punktów")).toBeInTheDocument();
  });
});

describe("W-80/K2: „Nawiguj” prowadzi do Google Maps", () => {
  test("K2: punkt ze współrzędnymi: link destination=LAT,LNG (6 miejsc), nowa karta, noopener noreferrer", async () => {
    ustawTrase([RYNEK], [punktTrasy("p1", RYNEK)]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });

    await screen.findByRole("region", { name: NAZWA_MAPY });
    const linki = screen.getAllByRole("link", { name: "Nawiguj do: Punkt Rynek (otwiera Google Maps)" });
    // Dymek pinezki i lista punktów (pełny odpowiednik mapy, karta „Dostępność”).
    expect(linki.length).toBeGreaterThanOrEqual(2);
    expect(within(screen.getByTestId("dymek")).getByRole("link", { name: /Nawiguj do: Punkt Rynek/ })).toBeInTheDocument();
    for (const link of linki) {
      expect(link).toHaveAttribute("href", "https://www.google.com/maps/dir/?api=1&destination=50.061697,19.937116");
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(link).toHaveTextContent("Nawiguj");
    }
  });

  test("K2: punkt bez współrzędnych: link z zakodowanym adresem", async () => {
    ustawTrase([PODGORZE], [punktTrasy("p1", PODGORZE)]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });

    const link = await screen.findByRole("link", { name: "Nawiguj do: Punkt Podgórze (otwiera Google Maps)" });
    expect(link).toHaveAttribute(
      "href",
      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent("ul. Punkt Podgórze 1, Kraków")}`,
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  test("linkNawigacji zaokrągla współrzędne do 6 miejsc po przecinku", () => {
    expect(linkNawigacji({ lat: 50.0616974321, lng: 19.9371 }, "ul. A 1")).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=50.061697,19.937100",
    );
    expect(linkNawigacji(null, "ul. Długa 5/2, Kraków")).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=ul.%20D%C5%82uga%205%2F2%2C%20Krak%C3%B3w",
    );
  });
});

describe("W-80/K6: „Pokaż na mapie” przy zleceniu w „Kompletacji”", () => {
  beforeEach(() => {
    baza.tabele = {
      b2b_orders: [
        { id: "b2b-1", client_id: "klient-1", delivery_date: "2026-12-16", status: "accepted", notes: null, order_number: "20261216_hurt", archived_at: null },
        { id: "b2b-2", client_id: "klient-2", delivery_date: "2026-12-16", status: "accepted", notes: null, order_number: "20261216_bez", archived_at: null },
      ],
      b2b_order_items: [],
      profiles: [
        { user_id: "klient-1", name: "Hurt Rynek" },
        { user_id: "klient-2", name: "Hurt Bez Miejsca" },
      ],
      pos_requests: [
        { id: "zap-1", location_id: "lok-1", created_by: "u", created_at: "2026-12-15T07:00:00Z", status: "submitted", notes: null, archived_at: null },
        { id: "zap-2", location_id: "lok-3", created_by: "u", created_at: "2026-12-15T07:00:00Z", status: "submitted", notes: null, archived_at: null },
      ],
      pos_request_shortage_items: [],
      pos_locations: [
        RYNEK,
        PODGORZE,
        lokalizacja("lok-b2b-nowa", "Hurt Rynek magazyn 2", 50.2, 19.2, { type: "b2b", leader_id: "klient-1", created_at: "2026-06-01" }),
        lokalizacja("lok-b2b", "Hurt Rynek magazyn", 50.064, 19.94, { type: "b2b_virtual", leader_id: "klient-1", created_at: "2026-01-01" }),
        lokalizacja("lok-b2b-bez", "Hurt Bez Miejsca", null, null, { type: "b2b_virtual", leader_id: "klient-2" }),
      ],
      transfer_orders: [],
      delivery_points: [],
      current_stock: [],
    };
  });

  async function kafelek(nazwa: string): Promise<HTMLElement> {
    render(<LogisticsPickingQueue />, { wrapper: owijka });
    const tytul = await screen.findByText(nazwa, { exact: true });
    return tytul.closest(".border-2") as HTMLElement;
  }

  test("K6: zlecenie punktu z miejscem: mapka zwinięta, po „Pokaż na mapie” mapka punktu z „Nawiguj”", async () => {
    const kafel = await kafelek("Punkt Rynek");
    const przycisk = await within(kafel).findByRole("button", { name: "Pokaż na mapie" });
    expect(przycisk).toHaveAttribute("aria-expanded", "false");
    expect(within(kafel).queryByRole("region", { name: "Mapa punktu: Punkt Rynek" })).toBeNull();

    fireEvent.click(przycisk);

    expect(przycisk).toHaveAttribute("aria-expanded", "true");
    const mapka = within(kafel).getByRole("region", { name: "Mapa punktu: Punkt Rynek" });
    expect(within(mapka).getByTestId("pinezka").getAttribute("data-miejsce")).toBe("50.061697,19.937116");
    expect(within(kafel).getByTestId("kontener-mapy").getAttribute("data-przyblizenie")).toBe("15");
    const link = within(kafel).getByRole("link", { name: "Nawiguj do: Punkt Rynek (otwiera Google Maps)" });
    expect(link).toHaveAttribute("href", "https://www.google.com/maps/dir/?api=1&destination=50.061697,19.937116");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(baza.geocode).not.toHaveBeenCalled();
  });

  test("K6: zamówienie B2B: mapka najstarszej lokalizacji klienta (ta sama reguła co przypisanie kierowcy)", async () => {
    const kafel = await kafelek("Hurt Rynek");
    fireEvent.click(await within(kafel).findByRole("button", { name: "Pokaż na mapie" }));

    const mapka = within(kafel).getByRole("region", { name: "Mapa punktu: Hurt Rynek magazyn" });
    expect(within(mapka).getByTestId("pinezka").getAttribute("data-miejsce")).toBe("50.064,19.94");
  });

  test("Z5: odbiorca bez miejsca: bez „Pokaż na mapie”", async () => {
    const kafelPunktu = await kafelek("Punkt Podgórze");
    await within(await screen.findByText("Punkt Rynek").then((t) => t.closest(".border-2") as HTMLElement)).findByRole("button", {
      name: "Pokaż na mapie",
    });

    expect(within(kafelPunktu).queryByRole("button", { name: "Pokaż na mapie" })).toBeNull();
    const kafelB2b = screen.getByText("Hurt Bez Miejsca", { exact: true }).closest(".border-2") as HTMLElement;
    expect(within(kafelB2b).queryByRole("button", { name: "Pokaż na mapie" })).toBeNull();
  });
});

describe("W-80/K5: mapa trasy auta w „Auto” (LogisticsVehicle)", () => {
  test("K5: auto z trasą dnia: mapa trasy z ponumerowanymi pinezkami, bez wyszukiwania adresów", async () => {
    ustawTrase([RYNEK, PODGORZE, KAZIMIERZ], [punktTrasy("p1", RYNEK), punktTrasy("p2", PODGORZE), punktTrasy("p3", KAZIMIERZ)]);

    render(<LogisticsVehicle />, { wrapper: owijka });

    const mapa = await screen.findByRole("region", { name: NAZWA_MAPY });
    expect(within(mapa).getAllByTestId("pinezka").map((p) => p.getAttribute("title"))).toEqual([
      "Punkt 1: Punkt Rynek",
      "Punkt 3: Punkt Kazimierz",
    ]);
    expect(screen.getByText("Bez lokalizacji na mapie: 1 punkt")).toBeInTheDocument();
    expect(baza.geocode).not.toHaveBeenCalled();
  });

  test("auto bez trasy: bez mapy, „Brak dostaw” jak dotąd", async () => {
    ustawTrase([], []);

    render(<LogisticsVehicle />, { wrapper: owijka });

    expect(await screen.findByText("Brak dostaw")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: NAZWA_MAPY })).toBeNull();
  });
});

describe("W-80/K5: zmiany na żywo i brak CDN", () => {
  test("zmiana pos_locations unieważnia klucze tras („Trasy”, „Auto”) i Kompletacji (ADR-035 pkt 4)", () => {
    const klucze = kluczeDlaTabel(["pos_locations"]).map((k) => k[0]);

    for (const klucz of ["driver-deliveries", "logistics-deliveries", "logistics-miejsca-odbiorcow"]) {
      expect(klucze).toContain(klucz);
      expect(KLUCZE_NA_ZYWO.pos_locations.map((k) => k[0])).toContain(klucz);
    }
  });

  test("żaden plik w src/ nie odwołuje się do cdnjs (ikony pinezek z bundla)", () => {
    const pliki: string[] = [];
    const przejdz = (katalog: string) => {
      for (const nazwa of readdirSync(katalog)) {
        const sciezka = join(katalog, nazwa);
        if (statSync(sciezka).isDirectory()) przejdz(sciezka);
        else if (/\.(tsx?|css|html)$/.test(nazwa)) pliki.push(sciezka);
      }
    };
    przejdz(join(process.cwd(), "src"));

    expect(pliki.length).toBeGreaterThan(0);
    expect(pliki.filter((p) => readFileSync(p, "utf8").includes("cdnjs"))).toEqual([]);
  });
});
