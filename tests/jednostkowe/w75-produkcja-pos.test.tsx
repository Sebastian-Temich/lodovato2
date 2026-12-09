// W-75/K1 i K3 (issue #146): drobne błędy ekranów B5, B6, B7, B9. Hooki danych to atrapy; B10 w
// src/components/warehouse/StanWedlugSmaku.test.tsx. Szerokość okna przez atrapę window.matchMedia.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// --- atrapy hooków -------------------------------------------------------------------------------

const partieDzis: { lista: unknown[] } = { lista: [] };
vi.mock("@/hooks/useBatches", () => ({
  useTodayBatches: () => ({ data: partieDzis.lista, isLoading: false }),
  useUpdateBatchQuantity: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// Kanał na żywo z DashboardLayout (#149) sprawdza src/components/DashboardLayout.test.tsx.
vi.mock("@/hooks/useOdswiezanieNaZywo", () => ({ useOdswiezanieNaZywo: () => {} }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "u@example.com", name: "Użytkownik Testowy", role: "admin" },
    isLoading: false,
    logout: vi.fn(),
  }),
}));

const toast = vi.fn();
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));

const suche: { lista: { id: string; name: string; optimal_qty: number }[] } = { lista: [] };
const zapiszRaportSuchy = vi.fn();
vi.mock("@/hooks/useDryStorage", () => ({
  useDryProducts: () => ({ data: suche.lista, isLoading: false }),
  useSubmitDryReport: () => ({ mutateAsync: zapiszRaportSuchy, isPending: false }),
}));

const SMAKI = [{ id: "f-smietanka", name: "Śmietanka", color: "#FEF3C7", category: "mleczne" }];
vi.mock("@/hooks/useFlavors", () => ({ useFlavors: () => ({ data: SMAKI, isLoading: false }) }));

const zapiszInwentaryzacje = vi.fn();
let optimumKlasykow: { classic_type: string; optimal_qty: number }[] = [];
vi.mock("@/hooks/usePOSInventory", () => ({
  useIceClassics: () => ({ data: [{ flavor_id: "f-smietanka", classic_type: "cream" }] }),
  usePOSIceOptimalLevels: () => ({ data: [] }),
  usePOSClassicOptimalLevels: () => ({ data: optimumKlasykow }),
  usePOSDryOptimalLevels: () => ({ data: [] }),
  useLastInventoryValues: () => ({
    data: { flavors: { "f-smietanka": { top: 0, bottom: 0, freezer: 1 } }, dry: {}, emptyContainers: 0, inventoryId: "p" },
    isLoading: false,
  }),
  useSubmitInventory: () => ({ mutateAsync: zapiszInwentaryzacje, isPending: false }),
}));

// B9: zapytanie o dzisiejsze otwarte zapotrzebowanie punktu (łańcuch supabase-js zapisany jako lista wywołań).
const dzisiejsze: {
  wynik: { data: { id: string }[] | null; error: { message: string } | null };
  wywolania: unknown[][][];
  /** Gdy ustawione, zapytanie czeka na tę obietnicę (sprawdzenie „w trakcie”). */
  oczekiwanie: Promise<{ data: { id: string }[] | null; error: { message: string } | null }> | null;
} = { wynik: { data: [], error: null }, wywolania: [], oczekiwanie: null };
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (tabela: string) => {
      const lancuch: unknown[][] = [["from", tabela]];
      dzisiejsze.wywolania.push(lancuch);
      const zapytanie = {
        select: (...a: unknown[]) => (lancuch.push(["select", ...a]), zapytanie),
        eq: (...a: unknown[]) => (lancuch.push(["eq", ...a]), zapytanie),
        in: (...a: unknown[]) => (lancuch.push(["in", ...a]), zapytanie),
        gte: (...a: unknown[]) => (lancuch.push(["gte", ...a]), zapytanie),
        lt: (...a: unknown[]) => (lancuch.push(["lt", ...a]), zapytanie),
        limit: (...a: unknown[]) => (
          lancuch.push(["limit", ...a]), dzisiejsze.oczekiwanie ?? Promise.resolve(dzisiejsze.wynik)
        ),
      };
      return zapytanie;
    },
  },
}));

const punkty: { lista: unknown[] } = { lista: [] };
vi.mock("@/hooks/useAdminPOSOverview", () => ({
  useAdminPOSOverview: () => ({ data: punkty.lista, isLoading: false }),
}));
vi.mock("@/components/admin/AdminPOSDetailSheet", () => ({ AdminPOSDetailSheet: () => null }));

import { TodayProduction } from "@/components/production/TodayProduction";
import { UkladBiurowy } from "@/components/uklad/UkladBiurowy";
import { DryStorageForm } from "@/components/pos/DryStorageForm";
import { InventoryForm } from "@/components/pos/InventoryForm";
import { AdminPOSOverview } from "@/components/admin/AdminPOSOverview";
import { widokiPanelu } from "@/lib/widoki";
import { zakresDniaWarszawa } from "@/lib/dataLokalna";

function godzinTemu(godzin: number): string {
  return new Date(Date.now() - godzin * 3_600_000).toISOString();
}

beforeEach(() => {
  toast.mockReset();
  zapiszRaportSuchy.mockReset();
  zapiszRaportSuchy.mockResolvedValue(undefined);
  zapiszInwentaryzacje.mockReset();
  optimumKlasykow = [];
  suche.lista = [];
  dzisiejsze.wynik = { data: [], error: null };
  dzisiejsze.wywolania = [];
  dzisiejsze.oczekiwanie = null;
});

// --- B5 ------------------------------------------------------------------------------------------

describe("W-75/K1 B5: znacznik „DOJRZEWANIE” w Dzisiejszej produkcji", () => {
  function partia(numer: string, wiekGodzin: number) {
    return {
      id: `b-${numer}`,
      batch_number: numer,
      quantity: 4,
      production_date: godzinTemu(wiekGodzin),
      batch_type: "full",
      warehouse_ok: true,
      flavors: { name: `Smak ${numer}`, color: "#FEF3C7" },
    };
  }

  function wierszPartii(numer: string): HTMLElement {
    return screen.getByText(new RegExp(`^${numer} •`)).closest("div.flex.items-center") as HTMLElement;
  }

  test("znacznik tylko przy partii młodszej niż 18 h (2 h i 17,9 h tak; 18 h i 20 h nie)", () => {
    partieDzis.lista = [partia("P-2H", 2), partia("P-17H", 17.9), partia("P-18H", 18), partia("P-20H", 20)];
    render(<TodayProduction />);

    expect(wierszPartii("P-2H")).toHaveTextContent("DOJRZEWANIE");
    expect(wierszPartii("P-17H")).toHaveTextContent("DOJRZEWANIE");
    expect(wierszPartii("P-18H")).not.toHaveTextContent("DOJRZEWANIE");
    expect(wierszPartii("P-20H")).not.toHaveTextContent("DOJRZEWANIE");
    expect(screen.getAllByText("DOJRZEWANIE")).toHaveLength(2);
  });
});

// --- B6 ------------------------------------------------------------------------------------------

describe("W-75/K1 B6: menu boczne paneli biurowych po zmianie szerokości okna", () => {
  const oryginalneMatchMedia = window.matchMedia;
  const okno = { szerokosc: 1280, sluchacze: new Set<() => void>() };

  function ustawSzerokosc(px: number) {
    okno.szerokosc = px;
    window.matchMedia = ((zapytanie: string) => {
      const min = /min-width:\s*(\d+)px/.exec(zapytanie);
      const max = /max-width:\s*(\d+)px/.exec(zapytanie);
      return {
        get matches() {
          return (!min || okno.szerokosc >= Number(min[1])) && (!max || okno.szerokosc <= Number(max[1]));
        },
        media: zapytanie,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: (_typ: string, f: () => void) => okno.sluchacze.add(f),
        removeEventListener: (_typ: string, f: () => void) => okno.sluchacze.delete(f),
        dispatchEvent: () => false,
      };
    }) as unknown as typeof window.matchMedia;
  }

  function zmienSzerokosc(px: number) {
    okno.szerokosc = px;
    act(() => {
      for (const f of [...okno.sluchacze]) f();
    });
  }

  afterEach(() => {
    window.matchMedia = oryginalneMatchMedia;
    okno.sluchacze.clear();
  });

  function renderuj() {
    render(
      <MemoryRouter>
        <UkladBiurowy widoki={widokiPanelu("magazyn")} aktywny="magazyn.stan" onWybierz={() => {}}>
          <p>Treść</p>
        </UkladBiurowy>
      </MemoryRouter>,
    );
  }

  test("otwarte „Menu”, przejście do szerokości z bocznym menu i powrót: menu zamknięte, aria-expanded=false", () => {
    ustawSzerokosc(800);
    renderuj();
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByRole("dialog", { name: "Menu" })).toBeInTheDocument();

    zmienSzerokosc(1280);
    expect(screen.queryByRole("dialog")).toBeNull();
    zmienSzerokosc(800);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });

  test("zamknięte „Menu” zostaje zamknięte po zmianie szerokości tam i z powrotem", () => {
    ustawSzerokosc(800);
    renderuj();

    zmienSzerokosc(1280);
    zmienSzerokosc(390);
    zmienSzerokosc(800);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });
});

// --- B7 ------------------------------------------------------------------------------------------

describe("W-75/K3 B7: odmiana „brak” na ekranach punktu i administratora", () => {
  test.each([
    [1, "1 brak do zgłoszenia", "1 brak zgłoszony"],
    [2, "2 braki do zgłoszenia", "2 braki zgłoszone"],
    [5, "5 braków do zgłoszenia", "5 braków zgłoszonych"],
  ])("DryStorageForm: %i produkty z brakiem → „%s” i po zapisie „%s”", async (n, podglad, komunikat) => {
    suche.lista = Array.from({ length: n }, (_, i) => ({ id: `d-${i}`, name: `Produkt ${i}`, optimal_qty: 3 }));
    render(<DryStorageForm locationId="punkt-1" onBack={() => {}} />);

    expect(screen.getByText(new RegExp(podglad))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Zapisz i wyślij raport/ }));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Raport zapisany", description: komunikat })),
    );
  });

  test("InventoryForm: podgląd „1 brak wykryty” i komunikat „Wykryto 1 brak — …”", async () => {
    optimumKlasykow = [{ classic_type: "cream", optimal_qty: 4 }];
    zapiszInwentaryzacje.mockResolvedValue({ inventoryId: "i", hasShortages: true, idempotent: false });
    render(<InventoryForm locationId="punkt-1" onBack={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /Dalej/ }));

    expect(screen.getByText("1 brak wykryty")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Zapisz inwentaryzację/ }));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ description: "Wykryto 1 brak — zapotrzebowanie wysłane do logistyki." }),
      ),
    );
  });

  test("InventoryForm: dwa braki → „2 braki wykryte”", () => {
    optimumKlasykow = [{ classic_type: "cream", optimal_qty: 4 }];
    suche.lista = [{ id: "d-wafle", name: "Wafle", optimal_qty: 2 }];
    render(<InventoryForm locationId="punkt-1" onBack={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /Dalej/ }));

    expect(screen.getByText("2 braki wykryte")).toBeInTheDocument();
  });

  test.each([
    [1, "1 brak"],
    [2, "2 braki"],
    [5, "5 braków"],
  ])("AdminPOSOverview: punkt z %i brakami → „%s”", (n, tekst) => {
    punkty.lista = [
      {
        location_id: "l-1",
        name: "Punkt Testowy",
        address: "ul. Przykładowa 1",
        status: "WARNING",
        inventory_at: null,
        author_name: null,
        hours_since_inventory: null,
        over_capacity: false,
        shortages_count: n,
        total_capacity: 0,
        occupied_capacity: 0,
        empty_containers: 0,
      },
    ];
    render(<AdminPOSOverview />);

    expect(screen.getByText(tekst)).toBeInTheDocument();
  });
});

// --- B9 ------------------------------------------------------------------------------------------

describe("W-75/K1 B9: ponowna wysyłka inwentaryzacji tego samego dnia (odpowiedź E-009, wariant A)", () => {
  async function zapisz() {
    render(<InventoryForm locationId="punkt-1" onBack={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /Dalej/ }));
    fireEvent.click(screen.getByRole("button", { name: /Zapisz inwentaryzację/ }));
    await waitFor(() => expect(toast).toHaveBeenCalled());
  }

  test("ta sama inwentaryzacja wysłana drugi raz (idempotent): „Ta inwentaryzacja była już zapisana. …”, bez „Brak braków”", async () => {
    dzisiejsze.wynik = { data: [{ id: "z-1" }], error: null };
    zapiszInwentaryzacje.mockResolvedValue({ inventoryId: "i", hasShortages: false, idempotent: true });
    await zapisz();

    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ description: "Ta inwentaryzacja była już zapisana. Dzisiejsze zapotrzebowanie bez zmian." }),
    );
    expect(toast).not.toHaveBeenCalledWith(
      expect.objectContaining({ description: expect.stringMatching(/^Brak braków/) }),
    );
  });

  test.each([
    [1, "Wykryto 1 brak. Poprzednie dzisiejsze zapotrzebowanie zastąpione nowym i wysłane do logistyki."],
    [2, "Wykryto 2 braki. Poprzednie dzisiejsze zapotrzebowanie zastąpione nowym i wysłane do logistyki."],
  ])(
    "nowa inwentaryzacja przy dzisiejszym otwartym zapotrzebowaniu, %i brak(i): „%s”",
    async (n, komunikat) => {
      optimumKlasykow = [{ classic_type: "cream", optimal_qty: 4 }];
      if (n === 2) suche.lista = [{ id: "d-wafle", name: "Wafle", optimal_qty: 2 }];
      dzisiejsze.wynik = { data: [{ id: "z-1" }], error: null };
      zapiszInwentaryzacje.mockResolvedValue({ inventoryId: "i", hasShortages: true, idempotent: false });
      await zapisz();

      expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Inwentaryzacja zapisana!", description: komunikat }));
    },
  );

  test("nowa inwentaryzacja bez braków przy dzisiejszym otwartym zapotrzebowaniu: „Brak braków. Poprzednie dzisiejsze zapotrzebowanie anulowane.”", async () => {
    dzisiejsze.wynik = { data: [{ id: "z-1" }], error: null };
    zapiszInwentaryzacje.mockResolvedValue({ inventoryId: "i", hasShortages: false, idempotent: false });
    await zapisz();

    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ description: "Brak braków. Poprzednie dzisiejsze zapotrzebowanie anulowane." }),
    );
  });

  test("pierwsza inwentaryzacja dnia (brak otwartego zapotrzebowania): komunikaty jak dziś", async () => {
    optimumKlasykow = [{ classic_type: "cream", optimal_qty: 4 }];
    dzisiejsze.wynik = { data: [], error: null };
    zapiszInwentaryzacje.mockResolvedValue({ inventoryId: "i", hasShortages: true, idempotent: false });
    await zapisz();

    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ description: "Wykryto 1 brak — zapotrzebowanie wysłane do logistyki." }),
    );
  });

  test("sprawdzenie przed zapisem: otwarte (złożone albo przyjęte) zapotrzebowanie tego punktu z dzisiejszego dnia w Polsce", async () => {
    dzisiejsze.wynik = { data: [], error: null };
    zapiszInwentaryzacje.mockImplementation(async () => {
      // Zapis anuluje poprzednie zapotrzebowanie, więc sprawdzenie musi być wcześniej.
      expect(dzisiejsze.wywolania.length).toBe(1);
      return { inventoryId: "i", hasShortages: false, idempotent: false };
    });
    await zapisz();

    const { od, do: doChwili } = zakresDniaWarszawa();
    expect(dzisiejsze.wywolania[0]).toEqual([
      ["from", "pos_requests"],
      ["select", "id"],
      ["eq", "location_id", "punkt-1"],
      ["in", "status", ["submitted", "accepted"]],
      ["gte", "created_at", od],
      ["lt", "created_at", doChwili],
      ["limit", 1],
    ]);
  });

  test("review iter. 1: w trakcie sprawdzenia przed zapisem przycisk zablokowany, podwójne kliknięcie daje jeden zapis", async () => {
    let zwolnij: (w: typeof dzisiejsze.wynik) => void = () => {};
    dzisiejsze.oczekiwanie = new Promise((r) => {
      zwolnij = r;
    });
    zapiszInwentaryzacje.mockResolvedValue({ inventoryId: "i", hasShortages: false, idempotent: false });
    const onBack = vi.fn();
    render(<InventoryForm locationId="punkt-1" onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: /Dalej/ }));
    const zapisz = screen.getByRole("button", { name: /Zapisz inwentaryzację/ });

    fireEvent.click(zapisz);
    await waitFor(() => expect(zapisz).toBeDisabled());
    fireEvent.click(zapisz);
    expect(dzisiejsze.wywolania).toHaveLength(1);

    zwolnij({ data: [{ id: "z-1" }], error: null });
    await waitFor(() => expect(onBack).toHaveBeenCalledTimes(1));
    expect(zapiszInwentaryzacje).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  test("błąd sprawdzenia nie blokuje zapisu: komunikaty jak dziś", async () => {
    dzisiejsze.wynik = { data: null, error: { message: "błąd sieci" } };
    zapiszInwentaryzacje.mockResolvedValue({ inventoryId: "i", hasShortages: false, idempotent: false });
    await zapisz();

    expect(zapiszInwentaryzacje).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ description: "Brak braków — zapotrzebowanie nie zostało wygenerowane." }),
    );
  });
});
