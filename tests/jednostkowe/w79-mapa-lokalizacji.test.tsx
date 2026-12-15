// W-79 (issue #191, T54; ADR-035, ADR-036): miejsce punktu na mapie w oknach „Dodaj lokalizację” i
// edycji lokalizacji (AddLocationModal, EditLocationModal, LocationsList) oraz odczyt i zapis
// współrzędnych w useAdmin. Wyszukiwanie (`wyszukajAdres`) i kontener Leaflet to atrapy (ADR-036 pkt 4):
// atrapa mapy pokazuje bieżącą pinezkę i ma przycisk „kliknięcia w mapę” w stałe miejsce.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import type { WynikWyszukiwania } from "@/lib/geocode";

const stan = vi.hoisted(() => ({
  /** Wynik `from(tabela)` (lista albo wiersz dla maybeSingle). */
  tabele: {} as Record<string, unknown>,
  /** Stara baza bez kolumn lat/lng: select z `lat` daje błąd PostgREST 42703. */
  bezKolumnWspolrzednych: false,
  /** Błąd zwracany przez `update` (np. ograniczenie zakresu współrzędnych). */
  bladZapisu: null as null | { code: string; message: string },
  /** Błąd zwracany przez każdy odczyt `pos_locations`. */
  bladOdczytu: null as null | { code: string; message: string },
  zapytania: [] as { tabela: string; operacja: string; argument: unknown }[],
  uzytkownicy: [] as unknown[],
  toast: vi.fn(),
  wyszukaj: vi.fn<(adres: string, opcje?: { signal?: AbortSignal }) => Promise<WynikWyszukiwania>>(),
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    let kolumny = "";
    let zapis = false;
    const wynik = () => {
      if (zapis && stan.bladZapisu) return { data: null, error: stan.bladZapisu };
      if (!zapis && tabela === "pos_locations" && stan.bladOdczytu) return { data: null, error: stan.bladOdczytu };
      if (stan.bezKolumnWspolrzednych && /\blat\b/.test(kolumny)) {
        return { data: null, error: { code: "42703", message: `column ${tabela}.lat does not exist` } };
      }
      return { data: stan.tabele[tabela] ?? (zapis ? null : []), error: null };
    };
    const q: Record<string, unknown> = {};
    for (const metoda of ["in", "eq", "is", "order", "limit", "range", "or", "gt"]) q[metoda] = () => q;
    q.select = (k: string) => {
      kolumny = k;
      stan.zapytania.push({ tabela, operacja: "select", argument: k });
      return q;
    };
    q.insert = (dane: unknown) => {
      zapis = true;
      stan.zapytania.push({ tabela, operacja: "insert", argument: dane });
      return q;
    };
    q.update = (dane: unknown) => {
      zapis = true;
      stan.zapytania.push({ tabela, operacja: "update", argument: dane });
      return q;
    };
    q.maybeSingle = async () => wynik();
    q.single = async () => wynik();
    q.then = (ok: (w: unknown) => unknown, blad: (e: unknown) => unknown) => Promise.resolve(wynik()).then(ok, blad);
    return q;
  }
  return {
    supabase: {
      from: zapytanie,
      functions: { invoke: async () => ({ data: { users: stan.uzytkownicy }, error: null }) },
    },
  };
});
vi.mock("@/hooks/use-toast", () => ({ toast: stan.toast, useToast: () => ({ toast: stan.toast }) }));
vi.mock("@/lib/geocode", () => ({ wyszukajAdres: stan.wyszukaj }));
vi.mock("@/components/mapa/MapaWyboruMiejsca", () => ({
  MapaWyboruMiejsca: ({
    miejsce,
    onWskaz,
  }: {
    miejsce: { lat: number; lng: number } | null;
    onWskaz: (m: { lat: number; lng: number }) => void;
  }) => (
    <div data-testid="atrapa-mapy" data-pinezka={miejsce ? `${miejsce.lat},${miejsce.lng}` : ""}>
      <button type="button" onClick={() => onWskaz({ lat: 50.06145678, lng: 19.93658349 })}>
        atrapa: kliknięcie w mapę
      </button>
    </div>
  ),
}));
// Natywny <select>: Select zbiera SelectItem jako <option>, SelectTrigger i SelectValue pomija.
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value?: string; onValueChange: (v: string) => void; children: ReactNode }) => (
    <select aria-label="lista" value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">—</option>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));
vi.mock("@/hooks/useAdminLocationDetails", () => ({ useAdminLocationDetails: () => ({ data: {} }) }));
vi.mock("@/components/pos/POSContainersSummary", () => ({ POSContainersSummary: () => null }));
vi.mock("@/components/admin/AdminLocationDetailSheet", () => ({ AdminLocationDetailSheet: () => null }));

import { AddLocationModal } from "@/components/admin/AddLocationModal";
import { EditLocationModal } from "@/components/admin/EditLocationModal";
import { LocationsList } from "@/components/admin/LocationsList";
import { useAddLocation, useAdminLocations } from "@/hooks/useAdmin";
import { MapaOSM } from "@/components/mapa/MapaOSM";
import { useMap } from "react-leaflet";
import { ikonaDomyslna, ikonaNumerowana } from "@/components/mapa/ikony";
import { ADRES_KAFELKOW_OSM, czyTypZMapa, PRZYBLIZENIE_POLSKI, SRODEK_POLSKI } from "@/components/mapa/stale";

const ADRES = "ul. Floriańska 3, Kraków";
const ZNALEZIONE = { stan: "znaleziono", lat: 50.0624419, lng: 19.9393551 } as const;
/** Wynik wyszukiwania po zaokrągleniu do 6 miejsc po przecinku (karta W-79). */
const ZNALEZIONE_6 = { lat: 50.062442, lng: 19.939355 };
/** Miejsce „kliknięcia” atrapy mapy po zaokrągleniu do 6 miejsc (karta W-79, „Pola i walidacja”). */
const KLIKNIETE = { lat: 50.061457, lng: 19.936583 };

const TEKST = {
  pusty: "Nie wskazano miejsca na mapie. Wpisz adres i kliknij „Znajdź na mapie” albo kliknij na mapie.",
  sukces: "Miejsce wskazane. Możesz przeciągnąć pinezkę.",
  pustyAdres: "Wpisz adres, żeby wyszukać miejsce.",
  brak: "Nie znaleziono adresu. Kliknij na mapie, żeby wskazać miejsce ręcznie.",
  blad: "Wyszukiwanie adresu jest chwilowo niedostępne. Kliknij na mapie albo spróbuj za chwilę.",
  bladZapisu: "Nie udało się zapisać miejsca na mapie. Spróbuj ponownie.",
};

beforeEach(() => {
  stan.tabele = {};
  stan.bezKolumnWspolrzednych = false;
  stan.bladZapisu = null;
  stan.bladOdczytu = null;
  stan.zapytania = [];
  stan.uzytkownicy = [];
  stan.toast.mockReset();
  stan.wyszukaj.mockReset();
  stan.wyszukaj.mockResolvedValue(ZNALEZIONE);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function wrapper({ children }: { children: ReactNode }) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return createElement(QueryClientProvider, { client: klient }, children);
}

const przycisk = (nazwa: string) => screen.getByRole("button", { name: nazwa });
const pinezka = () => screen.getByTestId("atrapa-mapy").getAttribute("data-pinezka");

function otworzDodawanie(onAdd = vi.fn()) {
  render(<AddLocationModal open onOpenChange={() => {}} onAdd={onAdd} />);
  fireEvent.change(screen.getByPlaceholderText("np. Lodziarnia Rynek"), { target: { value: "Lodziarnia Floriańska" } });
  fireEvent.change(screen.getByPlaceholderText("np. ul. Rynek 5"), { target: { value: ADRES } });
  return onAdd;
}

function wybierzTyp(typ: string) {
  const [lista] = screen.getAllByRole("combobox", { name: "lista" });
  fireEvent.change(lista, { target: { value: typ } });
}

async function znajdzNaMapie() {
  fireEvent.click(przycisk("Znajdź na mapie"));
  await waitFor(() => expect(stan.wyszukaj).toHaveBeenCalled());
}

describe("W-79/K1, K2: „Dodaj lokalizację” z typem „Punkt sprzedaży” zapisuje miejsce z mapy", () => {
  test("K1: „Znajdź na mapie” (atrapa zwraca miejsce) i „Dodaj” zapisują te współrzędne", async () => {
    const onAdd = otworzDodawanie();
    expect(screen.getByRole("combobox", { name: "lista" })).toHaveValue("pos");

    await znajdzNaMapie();

    expect(stan.wyszukaj).toHaveBeenCalledWith(ADRES, expect.objectContaining({ signal: expect.any(AbortSignal) }));
    await waitFor(() => expect(pinezka()).toBe(`${ZNALEZIONE_6.lat},${ZNALEZIONE_6.lng}`));
    expect(screen.getByText(TEKST.sukces)).toBeInTheDocument();

    fireEvent.click(przycisk("Dodaj"));
    expect(onAdd).toHaveBeenCalledWith({
      name: "Lodziarnia Floriańska",
      address: ADRES,
      type: "pos",
      ...ZNALEZIONE_6,
    });
  });

  test("K2: przestawienie pinezki kliknięciem zapisuje nowe współrzędne, adres tekstowy bez zmian", async () => {
    const onAdd = otworzDodawanie();
    await znajdzNaMapie();
    await waitFor(() => expect(pinezka()).not.toBe(""));

    fireEvent.click(przycisk("atrapa: kliknięcie w mapę"));

    expect(pinezka()).toBe(`${KLIKNIETE.lat},${KLIKNIETE.lng}`);
    expect(screen.getByPlaceholderText("np. ul. Rynek 5")).toHaveValue(ADRES);
    fireEvent.click(przycisk("Dodaj"));
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ address: ADRES, ...KLIKNIETE }));
  });

  test("klient B2B też ma mapę (W-79 R1)", () => {
    otworzDodawanie();
    wybierzTyp("b2b_virtual");

    expect(screen.getByRole("button", { name: "Znajdź na mapie" })).toBeInTheDocument();
    expect(screen.getByTestId("atrapa-mapy")).toBeInTheDocument();
  });

  test("wyszukiwanie tylko po kliknięciu: wpisanie adresu nie woła usługi (W-79 R5)", () => {
    otworzDodawanie();
    fireEvent.change(screen.getByPlaceholderText("np. ul. Rynek 5"), { target: { value: `${ADRES} 2` } });

    expect(stan.wyszukaj).not.toHaveBeenCalled();
  });
});

describe("W-79/K3, K4: zapis bez pinezki i błędy wyszukiwania", () => {
  test("K3: punkt bez pinezki zapisuje się z lat i lng NULL, bez błędu; pod mapą stan pusty", () => {
    const onAdd = otworzDodawanie();

    expect(screen.getByText(TEKST.pusty)).toBeInTheDocument();
    fireEvent.click(przycisk("Dodaj"));

    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ type: "pos", lat: null, lng: null }));
    expect(stan.toast).not.toHaveBeenCalled();
  });

  test("K4: pusty wynik wyszukiwania daje „Nie znaleziono adresu…”, a „Dodaj” dalej zapisuje", async () => {
    stan.wyszukaj.mockResolvedValue({ stan: "brak" });
    const onAdd = otworzDodawanie();

    await znajdzNaMapie();

    expect(await screen.findByText(TEKST.brak)).toBeInTheDocument();
    expect(pinezka()).toBe("");
    fireEvent.click(przycisk("Dodaj"));
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ address: ADRES, lat: null, lng: null }));
  });

  test.each([
    ["błąd usługi (429)", "http_429"],
    ["przekroczenie 8 s", "limit_czasu"],
    ["błąd sieci", "siec"],
  ])("K4: %s daje „Wyszukiwanie adresu jest chwilowo niedostępne…”, a zapis działa", async (_opis, kod) => {
    stan.wyszukaj.mockResolvedValue({ stan: "blad", kod });
    const onAdd = otworzDodawanie();

    await znajdzNaMapie();

    expect(await screen.findByText(TEKST.blad)).toBeInTheDocument();
    fireEvent.click(przycisk("Dodaj"));
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ lat: null, lng: null }));
  });

  test("puste pole adresu: „Wpisz adres, żeby wyszukać miejsce.” bez zapytania do usługi", () => {
    render(<AddLocationModal open onOpenChange={() => {}} onAdd={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText("np. ul. Rynek 5"), { target: { value: "   " } });

    fireEvent.click(przycisk("Znajdź na mapie"));

    expect(screen.getByText(TEKST.pustyAdres)).toBeInTheDocument();
    expect(stan.wyszukaj).not.toHaveBeenCalled();
  });

  test("przycisk zablokowany w trakcie wyszukiwania („Szukam…”) i 1 s po nim; podwójne kliknięcie = jedno zapytanie", async () => {
    let zakoncz: (w: WynikWyszukiwania) => void = () => {};
    stan.wyszukaj.mockImplementation(() => new Promise((ok) => (zakoncz = ok)));
    otworzDodawanie();

    fireEvent.click(przycisk("Znajdź na mapie"));
    const wTrakcie = przycisk("Szukam…");
    expect(wTrakcie).toBeDisabled();
    fireEvent.click(wTrakcie);
    expect(stan.wyszukaj).toHaveBeenCalledTimes(1);

    await act(async () => zakoncz({ stan: "brak" }));
    expect(przycisk("Znajdź na mapie")).toBeDisabled();
    await waitFor(() => expect(przycisk("Znajdź na mapie")).toBeEnabled(), { timeout: 2000 });
    expect(stan.wyszukaj).toHaveBeenCalledTimes(1);
  });

  // Review iteracji 1 (🟡, sh-kat-frontend pkt 6): okno z mapą na telefonie (375 px) nie wychodzi poza
  // ekran: wysokość ograniczona do 90% widoku i przewijanie w oknie.
  test("okno „Dodaj lokalizację” ma ograniczoną wysokość i przewijanie (telefon)", () => {
    otworzDodawanie();

    expect(screen.getByRole("dialog")).toHaveClass("max-h-[90dvh]", "overflow-y-auto");
  });

  test("okno edycji lokalizacji ma ograniczoną wysokość i przewijanie (telefon)", () => {
    stan.tabele.pos_locations = { leader_id: null };
    render(
      <EditLocationModal
        open
        onOpenChange={() => {}}
        locationId="lok-1"
        locationName="Punkt Floriańska"
        locationType="pos"
        locationAddress={ADRES}
        currentLeaderId={null}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByRole("dialog")).toHaveClass("max-h-[90dvh]", "overflow-y-auto");
  });

  test("komunikaty pod mapą są w regionie aria-live=polite", () => {
    otworzDodawanie();

    expect(screen.getByText(TEKST.pusty).closest("[aria-live]")).toHaveAttribute("aria-live", "polite");
  });

  test("zamknięcie okna w trakcie wyszukiwania: zapytanie przerwane, wynik ignorowany bez błędu w konsoli", async () => {
    let zakoncz: (w: WynikWyszukiwania) => void = () => {};
    let sygnal: AbortSignal | undefined;
    stan.wyszukaj.mockImplementation((_adres, opcje) => {
      sygnal = opcje?.signal;
      return new Promise((ok) => (zakoncz = ok));
    });
    const bledy = vi.spyOn(console, "error").mockImplementation(() => {});
    const onAdd = vi.fn();
    const { rerender } = render(<AddLocationModal open onOpenChange={() => {}} onAdd={onAdd} />);
    fireEvent.change(screen.getByPlaceholderText("np. ul. Rynek 5"), { target: { value: ADRES } });
    fireEvent.click(przycisk("Znajdź na mapie"));

    rerender(<AddLocationModal open={false} onOpenChange={() => {}} onAdd={onAdd} />);
    expect(sygnal?.aborted).toBe(true);
    await act(async () => zakoncz({ stan: "przerwano" }));

    expect(bledy).not.toHaveBeenCalled();
  });
});

describe("W-79/K5: typy bez mapy i edycja punktu z pinezką", () => {
  test.each([
    ["warehouse", "Mroźnia"],
    ["truck", "Auto"],
    ["dry_storage", "Magazyn suchy"],
  ])("K5: typ %s (%s) w oknie „Dodaj lokalizację”: mapy nie ma", (typ) => {
    otworzDodawanie();
    wybierzTyp(typ);

    expect(screen.queryByTestId("atrapa-mapy")).toBeNull();
    expect(screen.queryByRole("button", { name: "Znajdź na mapie" })).toBeNull();
  });

  test("zmiana typu na typ bez mapy czyści miejsce przy zapisie (W-79 R6)", async () => {
    const onAdd = otworzDodawanie();
    await znajdzNaMapie();
    await waitFor(() => expect(pinezka()).not.toBe(""));

    wybierzTyp("warehouse");
    fireEvent.click(przycisk("Dodaj"));

    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ type: "warehouse", lat: null, lng: null }));
  });

  function otworzEdycje(
    props: Partial<Parameters<typeof EditLocationModal>[0]> & { onSave?: ReturnType<typeof vi.fn> } = {},
  ) {
    stan.tabele.pos_locations = { leader_id: null };
    const onSave = props.onSave ?? vi.fn();
    render(
      <EditLocationModal
        open
        onOpenChange={() => {}}
        locationId="lok-1"
        locationName="Punkt Floriańska"
        locationType="pos"
        locationAddress={ADRES}
        currentLeaderId={null}
        currentLat={50.0624}
        currentLng={19.9393}
        {...props}
        onSave={onSave}
      />,
    );
    return onSave;
  }

  test.each([
    ["warehouse", "Mroźnia"],
    ["truck", "Auto"],
  ])("K5: edycja lokalizacji typu %s (%s): mapy nie ma", async (typ) => {
    otworzEdycje({ locationType: typ, currentLat: null, currentLng: null });
    await waitFor(() => expect(screen.queryByText("Ładowanie…")).toBeNull());

    expect(screen.queryByTestId("atrapa-mapy")).toBeNull();
    expect(screen.queryByRole("button", { name: "Znajdź na mapie" })).toBeNull();
  });

  test("edycja punktu z pinezką pokazuje zapisane miejsce; „Usuń pinezkę” czyści oba pola (Z3)", async () => {
    const onSave = otworzEdycje();
    await waitFor(() => expect(screen.queryByText("Ładowanie…")).toBeNull());

    expect(pinezka()).toBe("50.0624,19.9393");
    expect(screen.getByText(TEKST.sukces)).toBeInTheDocument();
    fireEvent.click(przycisk("Usuń pinezkę"));
    expect(pinezka()).toBe("");
    expect(screen.getByText(TEKST.pusty)).toBeInTheDocument();
    fireEvent.click(przycisk("Zapisz"));

    expect(onSave).toHaveBeenCalledWith("lok-1", null, null);
  });

  test("K2 (edycja): przestawienie pinezki kliknięciem i „Zapisz” przekazują nowe współrzędne", async () => {
    const onSave = otworzEdycje();
    await waitFor(() => expect(screen.queryByText("Ładowanie…")).toBeNull());

    fireEvent.click(przycisk("atrapa: kliknięcie w mapę"));
    fireEvent.click(przycisk("Zapisz"));

    expect(onSave).toHaveBeenCalledWith("lok-1", null, KLIKNIETE);
  });

  test("K1 (edycja): „Znajdź na mapie” szuka adresu punktu; zapis ma znalezione współrzędne", async () => {
    const onSave = otworzEdycje({ currentLat: null, currentLng: null });
    await waitFor(() => expect(screen.queryByText("Ładowanie…")).toBeNull());
    expect(screen.getByText(TEKST.pusty)).toBeInTheDocument();

    await znajdzNaMapie();
    await waitFor(() => expect(pinezka()).toBe(`${ZNALEZIONE_6.lat},${ZNALEZIONE_6.lng}`));
    fireEvent.click(przycisk("Zapisz"));

    expect(stan.wyszukaj).toHaveBeenCalledWith(ADRES, expect.anything());
    expect(onSave).toHaveBeenCalledWith("lok-1", null, ZNALEZIONE_6);
  });

  test("edycja bez zmiany pinezki: zapis bez współrzędnych (tylko lider, jak dotąd)", async () => {
    const onSave = otworzEdycje();
    await waitFor(() => expect(screen.queryByText("Ładowanie…")).toBeNull());

    fireEvent.click(przycisk("Zapisz"));

    expect(onSave).toHaveBeenCalledWith("lok-1", null);
  });
});

describe("W-79: LocationsList zapisuje miejsce z okna edycji", () => {
  const PUNKT = {
    id: "lok-1",
    name: "Punkt Floriańska",
    address: ADRES,
    leader: "—",
    currentStock: 0,
    type: "pos" as const,
    lat: 50.0624,
    lng: 19.9393,
  };

  async function edytujIPrzestawPinezke() {
    stan.tabele.pos_locations = { leader_id: null };
    render(<LocationsList locations={[PUNKT]} onSelectLocation={vi.fn()} />, { wrapper });
    fireEvent.click(screen.getByRole("button", { name: `Edytuj lokalizację: ${PUNKT.name}` }));
    await waitFor(() => expect(screen.queryByText("Ładowanie…")).toBeNull());
    expect(pinezka()).toBe("50.0624,19.9393");
    fireEvent.click(przycisk("atrapa: kliknięcie w mapę"));
    fireEvent.click(przycisk("Zapisz"));
  }

  test("okno edycji dostaje zapisane miejsce z listy; zapis aktualizuje lat i lng w pos_locations", async () => {
    await edytujIPrzestawPinezke();

    await waitFor(() =>
      expect(stan.zapytania).toContainEqual({
        tabela: "pos_locations",
        operacja: "update",
        argument: { leader_id: null, ...KLIKNIETE },
      }),
    );
    await waitFor(() => expect(stan.toast).toHaveBeenCalledWith({ title: "Zapisano lokalizację" }));
  });

  test("zapis odrzucony przez bazę: toast „Nie udało się zapisać miejsca na mapie. Spróbuj ponownie.”, w konsoli tylko kod", async () => {
    stan.bladZapisu = { code: "23514", message: "violates check constraint" };
    const ostrzezenia = vi.spyOn(console, "warn").mockImplementation(() => {});

    await edytujIPrzestawPinezke();

    await waitFor(() =>
      expect(stan.toast).toHaveBeenCalledWith(expect.objectContaining({ title: TEKST.bladZapisu, variant: "destructive" })),
    );
    expect(ostrzezenia.mock.calls.flat().join(" ")).toContain("23514");
  });
});

describe("W-79: wspólny moduł mapy (src/components/mapa/, ADR-036 pkt 1–2)", () => {
  test("kontener mapy: region „Mapa miejsca punktu”, kafelki OSM i atrybucja „© autorzy OpenStreetMap”", async () => {
    render(<MapaOSM srodek={SRODEK_POLSKI} przyblizenie={PRZYBLIZENIE_POLSKI} etykieta="Mapa miejsca punktu" />);

    const region = screen.getByRole("region", { name: "Mapa miejsca punktu" });
    const link = await screen.findByRole("link", { name: "autorzy OpenStreetMap" });
    expect(link).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
    expect(link.parentElement?.textContent).toContain("© autorzy OpenStreetMap");
    expect(region.contains(link)).toBe(true);
    expect(ADRES_KAFELKOW_OSM).toBe("https://tile.openstreetmap.org/{z}/{x}/{y}.png");
  });

  // Review iteracji 1 (🟡, sh-kat-frontend pkt 8): animacje Leaflet wyłączone przy prefers-reduced-motion.
  function opcjeMapy(zredukowanyRuch: boolean) {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (zapytanie: string) =>
        ({
          matches: zredukowanyRuch && zapytanie === "(prefers-reduced-motion: reduce)",
          media: zapytanie,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    );
    let opcje: Record<string, unknown> = {};
    function OdczytOpcji() {
      opcje = useMap().options as Record<string, unknown>;
      return null;
    }
    render(
      <MapaOSM srodek={SRODEK_POLSKI} przyblizenie={PRZYBLIZENIE_POLSKI} etykieta="Mapa miejsca punktu">
        <OdczytOpcji />
      </MapaOSM>,
    );
    return opcje;
  }

  test("prefers-reduced-motion: reduce wyłącza animacje mapy (przybliżanie, zanikanie, pinezki, bezwładność)", () => {
    expect(opcjeMapy(true)).toMatchObject({
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
      inertia: false,
    });
  });

  test("bez prefers-reduced-motion animacje mapy zostają domyślne", () => {
    expect(opcjeMapy(false)).toMatchObject({ zoomAnimation: true, fadeAnimation: true, markerZoomAnimation: true });
  });

  test("ikony pinezek z bundla, nie z CDN", () => {
    const adresy = [ikonaDomyslna.options.iconUrl, ikonaDomyslna.options.iconRetinaUrl, ikonaDomyslna.options.shadowUrl];

    for (const adres of adresy) {
      expect(adres).toMatch(/marker-(icon|icon-2x|shadow)\.png$/);
      expect(adres).not.toMatch(/^https?:/);
    }
  });

  test("pinezka numerowana bez stylów inline, z numerem", () => {
    const html = String(ikonaNumerowana(3).options.html);

    expect(html).toContain(">3<");
    expect(html).not.toContain("style=");
  });

  test("mapa tylko dla punktu sprzedaży i klienta B2B (W-79 R1)", () => {
    expect(["pos", "b2b_virtual", "warehouse", "dry_storage", "truck"].map(czyTypZMapa)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
  });
});

describe("W-79: useAdmin czyta i zapisuje współrzędne lokalizacji", () => {
  test("lista lokalizacji czyta lat i lng", async () => {
    stan.tabele.pos_locations = [
      { id: "lok-1", name: "Punkt", address: ADRES, leader_id: null, type: "pos", lat: 50.0624, lng: 19.9393 },
      { id: "lok-2", name: "Mroźnia", address: "ul. Zimna 1", leader_id: null, type: "warehouse", lat: null, lng: null },
    ];

    const { result } = renderHook(() => useAdminLocations(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual([
      expect.objectContaining({ id: "lok-1", lat: 50.0624, lng: 19.9393 }),
      expect.objectContaining({ id: "lok-2", lat: null, lng: null }),
    ]);
  });

  test("stara baza bez kolumn (błąd PostgREST 42703): lista działa, lokalizacje bez współrzędnych", async () => {
    stan.bezKolumnWspolrzednych = true;
    stan.tabele.pos_locations = [{ id: "lok-1", name: "Punkt", address: ADRES, leader_id: null, type: "pos" }];

    const { result } = renderHook(() => useAdminLocations(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual([expect.objectContaining({ id: "lok-1", name: "Punkt", lat: null, lng: null })]);
    const odczyty = stan.zapytania.filter((z) => z.tabela === "pos_locations" && z.operacja === "select");
    expect(odczyty.map((z) => /\blat\b/.test(String(z.argument)))).toEqual([true, false]);
  });

  test("inny błąd odczytu listy (np. 42501) dalej jest błędem zapytania, bez ponownego odczytu", async () => {
    stan.bladOdczytu = { code: "42501", message: "permission denied" };

    const { result } = renderHook(() => useAdminLocations(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(stan.zapytania.filter((z) => z.tabela === "pos_locations" && z.operacja === "select")).toHaveLength(1);
  });

  test("dodanie lokalizacji z miejscem wstawia lat i lng; bez miejsca nie wysyła kolumn (zgodność wstecz)", async () => {
    const { result } = renderHook(() => useAddLocation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ name: "Punkt", address: ADRES, type: "pos", lat: 50.0624, lng: 19.9393 });
    });
    await act(async () => {
      await result.current.mutateAsync({ name: "Mroźnia", address: "ul. Zimna 1", type: "warehouse", lat: null, lng: null });
    });

    const wstawienia = stan.zapytania.filter((z) => z.operacja === "insert").map((z) => z.argument);
    expect(wstawienia).toEqual([
      { name: "Punkt", address: ADRES, type: "pos", lat: 50.0624, lng: 19.9393 },
      { name: "Mroźnia", address: "ul. Zimna 1", type: "warehouse" },
    ]);
  });
});
