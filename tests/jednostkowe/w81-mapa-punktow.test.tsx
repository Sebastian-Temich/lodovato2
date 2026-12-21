// W-81 (issue #193, T56; ADR-036 pkt 2, 4, 6; ADR-031): widok „Mapa punktów” w panelu administracji.
// K1 wchodzi od punktu wejścia: strona /admin (src/pages/AdminDashboard.tsx) i pozycja menu z rejestru
// widoków (admin.mapa_punktow). K2–K4 na komponencie MapaPunktow z atrapą listy lokalizacji
// (useAdminLocations, ta sama co „Lokalizacje”). Kontener Leaflet to lekka atrapa (ADR-036 pkt 4):
// pinezka to element z tytułem „TYP: NAZWA”, dymek renderuje się od razu. Wyszukiwanie adresu
// (src/lib/geocode) to atrapa licząca wywołania: wyświetlenie mapy go nie uruchamia (ADR-036 pkt 3).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

interface Lok {
  id: string;
  name: string;
  address: string;
  leader: string;
  currentStock: number;
  type: string;
  lat: number | null;
  lng: number | null;
}

const stan = vi.hoisted(() => ({
  rola: "admin" as string,
  lokalizacje: {
    data: undefined as unknown,
    isLoading: false,
    isError: false,
  },
  geocode: vi.fn(async () => null),
  wyszukaj: vi.fn(async () => ({ stan: "brak" })),
  mapa: {
    invalidateSize: () => {},
    getContainer: () => document.createElement("div"),
    fitBounds: vi.fn(),
    setView: vi.fn(),
  },
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "u@example.com", name: "Użytkownik Testowy", role: stan.rola },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
// Widok czyta dane tylko przez atrapy hooków niżej; klient Supabase nie jest wołany (komponenty innych
// zakładek importują go przy ładowaniu strony).
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/components/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock("@/hooks/useAdmin", () => ({
  useAdminFlavors: () => ({ data: [], isLoading: false }),
  useAdminLocations: () => stan.lokalizacje,
  useGlobalStockMatrix: () => ({ data: [], isLoading: false }),
  useAdminKPIs: () => ({ data: { b2bSubmitted: 0, posActive: 0 }, isLoading: false }),
}));
vi.mock("@/hooks/useAdminLocationDetails", () => ({
  useAdminLocationDetails: () => ({ data: undefined, isLoading: true }),
}));
vi.mock("@/lib/geocode", () => ({ geocodeAddress: stan.geocode, wyszukajAdres: stan.wyszukaj }));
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
  useMap: () => stan.mapa,
}));
vi.mock("@/components/admin/pulpit/PulpitAdmina", () => ({ PulpitAdmina: () => <p>atrapa: PulpitAdmina</p> }));
vi.mock("@/components/admin/LocationsList", () => ({ LocationsList: () => <p>atrapa: LocationsList</p> }));

import AdminDashboard from "@/pages/AdminDashboard";
import { MapaPunktow } from "@/components/admin/MapaPunktow";

const NAZWA_MAPY = "Mapa punktów POS i B2B";
const PUSTY = "Żaden punkt nie ma jeszcze miejsca na mapie. Wskaż je w edycji lokalizacji.";
const BLAD = "Nie udało się wczytać punktów. Odśwież stronę.";

function lok(id: string, name: string, type: string, lat: number | null, lng: number | null): Lok {
  return { id, name, address: `ul. ${name} 1, Kraków`, leader: "—", currentStock: 0, type, lat, lng };
}

const RYNEK = lok("pos-1", "Punkt Rynek", "pos", 50.061697, 19.937116);
const KAZIMIERZ = lok("pos-2", "Punkt Kazimierz", "pos", 50.051849, 19.944544);
const PODGORZE = lok("pos-3", "Punkt Podgórze", "pos", null, null);
const HURT = lok("b2b-1", "Hurt Nowa Huta", "b2b_virtual", 50.07, 20.03);
const HURT_BEZ = lok("b2b-2", "Hurt Bez Miejsca", "b2b", null, null);
const MROZNIA = lok("mag-1", "Mroźnia Główna", "warehouse", 50.1, 19.9);
const AUTO = lok("auto-1", "Auto 1", "truck", null, null);

function ustawLokalizacje(lista: Lok[]) {
  stan.lokalizacje = { data: lista, isLoading: false, isError: false };
}

function owijka({ children }: { children: ReactNode }) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={klient}>
      <MemoryRouter initialEntries={["/admin"]}>{children}</MemoryRouter>
    </QueryClientProvider>
  );
}

const tytulyPinezek = () => screen.queryAllByTestId("pinezka").map((p) => p.getAttribute("title"));

const oryginalneMatchMedia = window.matchMedia;

beforeEach(() => {
  stan.rola = "admin";
  stan.geocode.mockClear();
  stan.wyszukaj.mockClear();
  stan.mapa.fitBounds.mockClear();
  stan.mapa.setView.mockClear();
  ustawLokalizacje([RYNEK, KAZIMIERZ, PODGORZE, HURT, HURT_BEZ, MROZNIA, AUTO]);
  // Szeroki ekran: układ biurowy z bocznym menu (jak PanelAdmina.test.tsx).
  window.matchMedia = ((q: string) => ({
    matches: !/max-width/.test(q),
    media: q,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  window.matchMedia = oryginalneMatchMedia;
});

describe("W-81/K1: „Mapa punktów” w menu administracji (punkt wejścia /admin)", () => {
  function Adres() {
    const { search } = useLocation();
    return <output data-testid="adres">{search}</output>;
  }

  test("administrator klika „Mapa punktów” w grupie „Katalog”: ?widok=mapa_punktow, nagłówek i mapa", () => {
    render(
      <>
        <AdminDashboard />
        <Adres />
      </>,
      { wrapper: owijka },
    );

    const menu = screen.getByRole("navigation", { name: "Menu panelu" });
    const pozycja = menu.querySelector('[data-widok="admin.mapa_punktow"]') as HTMLElement;
    expect(pozycja).not.toBeNull();
    expect(pozycja).toHaveAccessibleName("Mapa punktów");
    // Grupa „Katalog”, zaraz po „Lokalizacjach”.
    const klucze = [...menu.querySelectorAll("[data-widok]")].map((el) => el.getAttribute("data-widok"));
    expect(klucze.indexOf("admin.mapa_punktow")).toBe(klucze.indexOf("admin.lokalizacje") + 1);

    fireEvent.click(pozycja);

    expect(screen.getByTestId("adres").textContent).toBe("?widok=mapa_punktow");
    expect(pozycja).toHaveAttribute("aria-current", "page");
    const region = screen.getByRole("region", { name: "Mapa punktów" });
    expect(within(region).getByRole("heading", { level: 1, name: "Mapa punktów" })).toBeInTheDocument();
    expect(within(region).getByRole("region", { name: NAZWA_MAPY })).toBeInTheDocument();
    expect(stan.geocode).not.toHaveBeenCalled();
    expect(stan.wyszukaj).not.toHaveBeenCalled();
  });

  // N17 (issue #242, W-89): dawny przypadek Prezesa; link ?widok=mapa_punktow sprawdzany dla administratora.
  test("administrator z linkiem ?widok=mapa_punktow ma otwartą mapę", () => {
    stan.rola = "admin";
    render(<AdminDashboard />, {
      wrapper: ({ children }) => (
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter initialEntries={["/admin?widok=mapa_punktow"]}>{children}</MemoryRouter>
        </QueryClientProvider>
      ),
    });

    expect(document.querySelector('[data-widok="admin.mapa_punktow"]')).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("region", { name: NAZWA_MAPY })).toBeInTheDocument();
  });
});

describe("W-81/K2: filtr typu punktu", () => {
  test("domyślnie „Wszystkie”: pinezki POS i B2B ze współrzędnymi, bez mroźni, aut i punktów bez miejsca", () => {
    render(<MapaPunktow />, { wrapper: owijka });

    expect(screen.getByRole("radio", { name: "Wszystkie" })).toHaveAttribute("aria-checked", "true");
    expect(tytulyPinezek()).toEqual(["POS: Punkt Rynek", "POS: Punkt Kazimierz", "B2B: Hurt Nowa Huta"]);
    expect(screen.getAllByTestId("pinezka").map((p) => p.getAttribute("data-miejsce"))).toEqual([
      "50.061697,19.937116",
      "50.051849,19.944544",
      "50.07,20.03",
    ]);
  });

  test("kolor i litera pinezki według typu (POS, B2B) i legenda pod mapą", () => {
    render(<MapaPunktow />, { wrapper: owijka });

    const [pos, , b2b] = screen.getAllByTestId("pinezka").map((p) => p.getAttribute("data-ikona") ?? "");
    expect(pos).toContain("bg-primary");
    expect(pos).toContain(">P<");
    expect(b2b).toContain("bg-foreground");
    expect(b2b).toContain(">B<");
    const legenda = screen.getByRole("list", { name: "Legenda mapy" });
    expect(within(legenda).getAllByRole("listitem").map((el) => el.textContent)).toEqual([
      "Punkt sprzedaży (POS)",
      "Klient B2B",
    ]);
  });

  test("„B2B”: tylko pinezki punktów B2B; „POS”: tylko POS; „Wszystkie”: znowu wszystkie", () => {
    render(<MapaPunktow />, { wrapper: owijka });

    fireEvent.click(screen.getByRole("radio", { name: "B2B" }));
    expect(screen.getByRole("radio", { name: "B2B" })).toHaveAttribute("aria-checked", "true");
    expect(tytulyPinezek()).toEqual(["B2B: Hurt Nowa Huta"]);

    fireEvent.click(screen.getByRole("radio", { name: "POS" }));
    expect(tytulyPinezek()).toEqual(["POS: Punkt Rynek", "POS: Punkt Kazimierz"]);

    fireEvent.click(screen.getByRole("radio", { name: "Wszystkie" }));
    expect(tytulyPinezek()).toHaveLength(3);
  });

  test("widok dopasowany do wszystkich pinezek, a po zmianie filtra do pinezek filtra", () => {
    render(<MapaPunktow />, { wrapper: owijka });

    expect(stan.mapa.fitBounds).toHaveBeenCalledTimes(1);
    const [granice] = stan.mapa.fitBounds.mock.calls[0] as [{ getSouthWest(): object; getNorthEast(): object }];
    expect(granice.getSouthWest()).toMatchObject({ lat: 50.051849, lng: 19.937116 });
    expect(granice.getNorthEast()).toMatchObject({ lat: 50.07, lng: 20.03 });

    // Jedna pinezka (B2B): środek na niej, bez dopasowania granic.
    fireEvent.click(screen.getByRole("radio", { name: "B2B" }));
    expect(stan.mapa.setView).toHaveBeenLastCalledWith([50.07, 20.03], 15);
  });
});

describe("W-81/K3: dymek pinezki i „Szczegóły”", () => {
  test("dymek: nazwa, adres i „Szczegóły”, które otwierają szczegóły tej lokalizacji", () => {
    render(<MapaPunktow />, { wrapper: owijka });

    const pinezka = screen.getAllByTestId("pinezka").find((p) => p.getAttribute("title") === "B2B: Hurt Nowa Huta") as HTMLElement;
    const dymek = within(pinezka).getByTestId("dymek");
    expect(within(dymek).getByText("Hurt Nowa Huta")).toBeInTheDocument();
    expect(within(dymek).getByText("ul. Hurt Nowa Huta 1, Kraków")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(within(dymek).getByRole("button", { name: "Szczegóły: Hurt Nowa Huta" }));

    const szczegoly = screen.getByRole("dialog", { name: "Hurt Nowa Huta" });
    expect(within(szczegoly).getByText("ul. Hurt Nowa Huta 1, Kraków")).toBeInTheDocument();
  });
});

describe("W-81/K4: punkty bez miejsca, stan pusty i stany ekranu", () => {
  test("licznik „Bez miejsca na mapie: N” z listą nazw (POS i B2B, bez mroźni i aut)", () => {
    render(<MapaPunktow />, { wrapper: owijka });

    expect(screen.getByText("Bez miejsca na mapie: 2")).toBeInTheDocument();
    const lista = screen.getByRole("list", { name: "Punkty bez miejsca na mapie" });
    expect(within(lista).getAllByRole("listitem").map((el) => el.textContent)).toEqual(["Punkt Podgórze", "Hurt Bez Miejsca"]);
  });

  test("licznik liczy punkty wybranego typu", () => {
    render(<MapaPunktow />, { wrapper: owijka });

    fireEvent.click(screen.getByRole("radio", { name: "B2B" }));
    expect(screen.getByText("Bez miejsca na mapie: 1")).toBeInTheDocument();
    expect(
      within(screen.getByRole("list", { name: "Punkty bez miejsca na mapie" }))
        .getAllByRole("listitem")
        .map((el) => el.textContent),
    ).toEqual(["Hurt Bez Miejsca"]);
  });

  test("wszystkie punkty z miejscem: bez licznika", () => {
    ustawLokalizacje([RYNEK, HURT, MROZNIA]);
    render(<MapaPunktow />, { wrapper: owijka });

    expect(tytulyPinezek()).toHaveLength(2);
    expect(screen.queryByText(/Bez miejsca na mapie/)).toBeNull();
  });

  test("żaden punkt nie ma miejsca: stan pusty z karty zamiast mapy, licznik z listą", () => {
    ustawLokalizacje([PODGORZE, HURT_BEZ, MROZNIA]);
    render(<MapaPunktow />, { wrapper: owijka });

    expect(screen.getByText(PUSTY)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: NAZWA_MAPY })).toBeNull();
    expect(screen.getByText("Bez miejsca na mapie: 2")).toBeInTheDocument();
    expect(stan.geocode).not.toHaveBeenCalled();
  });

  test("brak punktów POS i B2B: stan pusty z karty", () => {
    ustawLokalizacje([MROZNIA, AUTO]);
    render(<MapaPunktow />, { wrapper: owijka });

    expect(screen.getByText(PUSTY)).toBeInTheDocument();
    expect(screen.queryByText(/Bez miejsca na mapie/)).toBeNull();
  });

  test("ładowanie: szary prostokąt w miejscu mapy", () => {
    stan.lokalizacje = { data: undefined, isLoading: true, isError: false };
    render(<MapaPunktow />, { wrapper: owijka });

    expect(screen.getByTestId("mapa-punktow-ladowanie")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: NAZWA_MAPY })).toBeNull();
  });

  test("błąd wczytania: komunikat z karty", () => {
    stan.lokalizacje = { data: undefined, isLoading: false, isError: true };
    render(<MapaPunktow />, { wrapper: owijka });

    expect(screen.getByRole("alert")).toHaveTextContent(BLAD);
    expect(screen.queryByRole("region", { name: NAZWA_MAPY })).toBeNull();
  });
});
