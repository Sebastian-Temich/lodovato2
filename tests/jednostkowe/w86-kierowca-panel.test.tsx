// W-86 (issue #230, T66.1; karta docs/00-intake/funkcje/W-86.md; ADR-040 pkt 5, 6): kierowca z pełnym
// panelem logistyki na ekranie.
// - K1: kierowca i logistyk z domyślną matrycą mają w /logistics identyczne menu (rejestr src/lib/widoki.ts
//   i widokiRoli z src/types/auth.ts, ta sama funkcja co menu układu i trasy).
// - K3: administrator wyłącza kierowcy „Kompletację”: kierowca nie ma pozycji, logistyk ją ma.
// - K6: „Trasy” (LogisticsDriverRoute) pokazują trasy wszystkich kierowców dnia, filtr „Kierowca” zawęża
//   listę (domyślnie wszyscy). Prawdziwe hooki na atrapie Supabase z tabelami w pamięci.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { sciezkaStartowa, widokiRoli, type MatrycaRoli } from "@/types/auth";
import { widokiPanelu } from "@/lib/widoki";

type Wiersz = Record<string, unknown>;

const baza = vi.hoisted(() => ({
  tabele: {} as Record<string, Record<string, unknown>[]>,
  kierowcy: [] as Record<string, unknown>[],
  zapytaniaPunktow: [] as { kolumna: string; wartosc: unknown }[][],
  montowaniaMapy: 0,
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    let wiersze = [...(baza.tabele[tabela] ?? [])];
    const filtry: { kolumna: string; wartosc: unknown }[] = [];
    if (tabela === "delivery_points") baza.zapytaniaPunktow.push(filtry);
    const z = {
      select: () => z,
      in: (kolumna: string, wartosci: unknown[]) => {
        wiersze = wiersze.filter((w) => wartosci.includes(w[kolumna]));
        return z;
      },
      eq: (kolumna: string, wartosc: unknown) => {
        filtry.push({ kolumna, wartosc });
        wiersze = wiersze.filter((w) => w[kolumna] === wartosc);
        return z;
      },
      gt: (kolumna: string, wartosc: number) => {
        wiersze = wiersze.filter((w) => Number(w[kolumna]) > wartosc);
        return z;
      },
      order: () => z,
      maybeSingle: () => Promise.resolve({ data: wiersze[0] ?? null, error: null }),
      then: (ok: (w: { data: unknown; error: null }) => unknown) => Promise.resolve({ data: wiersze, error: null }).then(ok),
    };
    return z;
  }
  return {
    supabase: {
      auth: { getUser: () => Promise.resolve({ data: { user: { id: "kierowca-a" } } }) },
      from: zapytanie,
      rpc: (nazwa: string) =>
        Promise.resolve(nazwa === "lista_kierowcow" ? { data: baza.kierowcy, error: null } : { data: null, error: null }),
    },
  };
});
// Select v2 (Radix) jako natywny <select> z etykietą z aria-labelledby wyzwalacza (jsdom bez Pointer Events).
vi.mock("@/components/ui/select", async () => {
  const { Children, isValidElement } = await import("react");
  type Dzieci = { children?: ReactNode };
  function SelectTrigger(_: Dzieci & { "aria-labelledby"?: string }) {
    return null;
  }
  function SelectContent({ children }: Dzieci) {
    return <>{children}</>;
  }
  return {
    Select: ({ value, onValueChange, children }: Dzieci & { value: string; onValueChange: (v: string) => void }) => {
      let etykieta: string | undefined;
      Children.forEach(children, (dziecko) => {
        if (isValidElement<{ "aria-labelledby"?: string }>(dziecko) && dziecko.type === SelectTrigger) {
          etykieta = dziecko.props["aria-labelledby"];
        }
      });
      const opcje: ReactNode[] = [];
      Children.forEach(children, (dziecko) => {
        if (isValidElement<Dzieci>(dziecko) && dziecko.type === SelectContent) opcje.push(dziecko.props.children);
      });
      return (
        <select aria-labelledby={etykieta} value={value} onChange={(e) => onValueChange(e.target.value)}>
          {opcje}
        </select>
      );
    },
    SelectTrigger,
    SelectValue: () => null,
    SelectContent,
    SelectItem: ({ value, children }: Dzieci & { value: string }) => <option value={value}>{children}</option>,
  };
});
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/components/driver/TruckInventory", () => ({ TruckInventory: () => null }));
vi.mock("@/components/driver/DeliveryMap", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/driver/DeliveryMap")>()),
  DeliveryMap: function AtrapaMapy({ deliveryPoints }: { deliveryPoints: { id: string; name: string }[] }) {
    // Numer montowania: pinezki Leaflet nie zmieniają tytułu po utworzeniu, więc mapa po zmianie filtra
    // musi powstać od nowa (CI PR #234: W-80/K1 i QA M21 widziały „Punkt N” z listy wszystkich kierowców).
    const [montowanie] = useState(() => ++baza.montowaniaMapy);
    return (
      <ul aria-label="Mapa trasy dnia (atrapa)" data-montowanie={montowanie}>
        {deliveryPoints.map((p) => (
          <li key={p.id}>{p.name}</li>
        ))}
      </ul>
    );
  },
}));

import { LogisticsDriverRoute } from "@/components/logistics/LogisticsDriverRoute";
import { dzisWarszawa } from "@/lib/dataLokalna";

const KLUCZE_LOGISTYKI = widokiPanelu("logistyka").map((w) => w.klucz);

/** Menu panelu logistyki roli: klucze, etykiety i grupy w kolejności. */
function menuLogistyki(rola: "driver" | "logistics", matryca: MatrycaRoli | null) {
  return widokiRoli(rola, matryca)
    .filter((w) => w.panel === "logistyka")
    .map((w) => [w.klucz, w.etykieta, w.grupa]);
}

/** Domyślna matryca roli: każda para panelu logistyki włączona (migracja N16, ADR-040 pkt 5). */
function matrycaDomyslna(): Map<string, boolean> {
  return new Map(KLUCZE_LOGISTYKI.filter((k) => k !== "logistyka.instrukcja").map((k) => [k, true]));
}

describe("W-86/K1: kierowca i logistyk z domyślną matrycą mają identyczne menu /logistics", () => {
  test("ten sam rejestr: panel logistyki ma role logistics i driver na każdym widoku matrycy", () => {
    for (const w of widokiPanelu("logistyka").filter((x) => !x.pozaMatryca)) {
      expect(w.role, w.klucz).toEqual(expect.arrayContaining(["logistics", "driver"]));
    }
  });

  test("bez matrycy i z domyślną matrycą: te same pozycje, etykiety i grupy w tej samej kolejności, „Instrukcja” na końcu", () => {
    for (const matryca of [null, matrycaDomyslna()]) {
      const kierowca = menuLogistyki("driver", matryca);
      expect(kierowca).toEqual(menuLogistyki("logistics", matryca));
      expect(kierowca.map(([klucz]) => klucz)).toEqual([
        "logistyka.pulpit",
        "logistyka.kompletacja",
        "logistyka.auto",
        "logistyka.trasy",
        "logistyka.zwroty",
        "logistyka.mroznia",
        "logistyka.instrukcja",
      ]);
    }
  });

  test("obie role startują na /logistics", () => {
    expect(sciezkaStartowa("driver", matrycaDomyslna())).toBe("/logistics");
    expect(sciezkaStartowa("logistics", matrycaDomyslna())).toBe("/logistics");
  });
});

describe("W-86/K3: administrator wyłącza kierowcy „Kompletację” (matryca każdej roli osobno)", () => {
  test("kierowca nie ma pozycji „Kompletacja”, logistyk dalej ją ma; reszta menu kierowcy bez zmian", () => {
    const matrycaKierowcy = matrycaDomyslna();
    matrycaKierowcy.set("logistyka.kompletacja", false);

    const kierowca = menuLogistyki("driver", matrycaKierowcy).map(([klucz]) => klucz);
    const logistyk = menuLogistyki("logistics", matrycaDomyslna()).map(([klucz]) => klucz);

    expect(kierowca).not.toContain("logistyka.kompletacja");
    expect(logistyk).toContain("logistyka.kompletacja");
    expect(kierowca).toEqual(logistyk.filter((k) => k !== "logistyka.kompletacja"));
  });
});

// ── K6: „Trasy” wszystkich kierowców ──

function punktTrasy(id: string, kierowca: string, nazwa: string, inne: Wiersz = {}): Wiersz {
  return {
    id,
    driver_id: kierowca,
    name: nazwa,
    address: `ul. ${nazwa} 1, Kraków`,
    location_id: null,
    delivery_date: dzisWarszawa(),
    status: "pending",
    transfer_order_id: null,
    delivered_at: null,
    created_at: "2026-12-18T08:00:00Z",
    lat: null,
    lng: null,
    ...inne,
  };
}

function ustawTrasy(punkty: Wiersz[]) {
  baza.tabele = {
    delivery_points: punkty,
    delivery_items: [],
    transfer_orders: [],
    pos_locations: [],
    current_stock: [],
  };
}

function owijka({ children }: { children: ReactNode }) {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={klient}>{children}</QueryClientProvider>;
}

const filtr = () => screen.getByRole("combobox", { name: "Kierowca" });
const nazwyNaLiscie = () => screen.queryAllByRole("button", { name: "ROZPOCZNIJ" }).length;

beforeEach(() => {
  baza.zapytaniaPunktow = [];
  baza.kierowcy = [
    { user_id: "kierowca-a", name: "Adam Kierowca", truck_id: "auto-a", truck_name: "Auto A" },
    { user_id: "kierowca-b", name: "Bogdan Kierowca", truck_id: "auto-b", truck_name: "Auto B" },
    { user_id: "kierowca-c", name: "Cezary Kierowca", truck_id: "auto-c", truck_name: "Auto C" },
  ];
});

describe("W-86/K6: „Trasy” pokazują trasy wszystkich kierowców z filtrem „Kierowca”", () => {
  test("kierowca A widzi przystanki tras A i B; zapytanie tras bez filtra driver_id (ADR-040 pkt 6)", async () => {
    ustawTrasy([punktTrasy("p-a", "kierowca-a", "Punkt Adama"), punktTrasy("p-b", "kierowca-b", "Punkt Bogdana")]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });

    expect(await screen.findByRole("heading", { name: "Punkt Adama" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Punkt Bogdana" })).toBeInTheDocument();
    expect(screen.getByText("Punkty Dostawy (2 pozostało)")).toBeInTheDocument();
    const mapa = screen.getByRole("list", { name: "Mapa trasy dnia (atrapa)" });
    expect(within(mapa).getAllByRole("listitem").map((l) => l.textContent)).toEqual(["Punkt Adama", "Punkt Bogdana"]);
    for (const filtry of baza.zapytaniaPunktow) {
      expect(filtry.map((f) => f.kolumna)).not.toContain("driver_id");
      expect(filtry).toContainEqual({ kolumna: "delivery_date", wartosc: dzisWarszawa() });
    }
    expect(baza.zapytaniaPunktow.length).toBeGreaterThan(0);
  });

  test("filtr „Kierowca” domyślnie „Wszyscy kierowcy”; wybór kierowcy B zawęża listę, licznik i mapę do jego trasy", async () => {
    ustawTrasy([
      punktTrasy("p-a1", "kierowca-a", "Punkt Adama 1"),
      punktTrasy("p-b1", "kierowca-b", "Punkt Bogdana 1"),
      punktTrasy("p-b2", "kierowca-b", "Punkt Bogdana 2", { status: "delivered" }),
    ]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });

    await screen.findByRole("heading", { name: "Punkt Adama 1" });
    expect(filtr()).toHaveValue("wszyscy");
    expect(within(filtr()).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Wszyscy kierowcy",
      "Adam Kierowca",
      "Bogdan Kierowca",
      "Cezary Kierowca",
    ]);

    fireEvent.change(filtr(), { target: { value: "kierowca-b" } });

    expect(screen.queryByRole("heading", { name: "Punkt Adama 1" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Punkt Bogdana 1" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Punkt Bogdana 2" })).toBeInTheDocument();
    expect(screen.getByText("Punkty Dostawy (1 pozostało)")).toBeInTheDocument();
    const mapa = screen.getByRole("list", { name: "Mapa trasy dnia (atrapa)" });
    expect(within(mapa).getAllByRole("listitem").map((l) => l.textContent)).toEqual(["Punkt Bogdana 1", "Punkt Bogdana 2"]);

    fireEvent.change(filtr(), { target: { value: "wszyscy" } });
    expect(nazwyNaLiscie()).toBe(2);
    expect(screen.getByRole("heading", { name: "Punkt Adama 1" })).toBeInTheDocument();
  });

  test("kierowca bez trasy dnia w filtrze: „Brak dostaw na dziś” i licznik 0", async () => {
    ustawTrasy([punktTrasy("p-a", "kierowca-a", "Punkt Adama")]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });
    await screen.findByRole("heading", { name: "Punkt Adama" });

    fireEvent.change(filtr(), { target: { value: "kierowca-c" } });

    expect(screen.getByText("Brak dostaw na dziś")).toBeInTheDocument();
    expect(screen.getByText("Punkty Dostawy (0 pozostało)")).toBeInTheDocument();
    expect(nazwyNaLiscie()).toBe(0);
  });

  test("kierowca trasy spoza listy kierowców z autem: w filtrze jako „Kierowca”, jego trasa na liście", async () => {
    baza.kierowcy = [{ user_id: "kierowca-a", name: "Adam Kierowca", truck_id: "auto-a", truck_name: "Auto A" }];
    ustawTrasy([punktTrasy("p-a", "kierowca-a", "Punkt Adama"), punktTrasy("p-x", "kierowca-x", "Punkt bez auta")]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });
    await screen.findByRole("heading", { name: "Punkt bez auta" });

    expect(within(filtr()).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Wszyscy kierowcy",
      "Adam Kierowca",
      "Kierowca",
    ]);
    fireEvent.change(filtr(), { target: { value: "kierowca-x" } });
    expect(screen.getByRole("heading", { name: "Punkt bez auta" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Punkt Adama" })).toBeNull();
  });

  test("zmiana filtra odtwarza mapę (pinezki z numerem trasy po filtrze), odświeżenie danych bez zmiany filtra nie", async () => {
    ustawTrasy([punktTrasy("p-a", "kierowca-a", "Punkt Adama"), punktTrasy("p-b", "kierowca-b", "Punkt Bogdana")]);

    const { rerender } = render(<LogisticsDriverRoute />, { wrapper: owijka });
    await screen.findByRole("heading", { name: "Punkt Bogdana" });
    const montowanie = () => screen.getByRole("list", { name: "Mapa trasy dnia (atrapa)" }).getAttribute("data-montowanie");
    const przed = montowanie();

    rerender(<LogisticsDriverRoute />);
    expect(montowanie()).toBe(przed);

    fireEvent.change(filtr(), { target: { value: "kierowca-b" } });
    const poFiltrze = montowanie();
    expect(poFiltrze).not.toBe(przed);

    fireEvent.change(filtr(), { target: { value: "wszyscy" } });
    expect(montowanie()).not.toBe(poFiltrze);
  });

  test("filtr zostaje po powrocie ze szczegółu przystanku", async () => {
    ustawTrasy([punktTrasy("p-a", "kierowca-a", "Punkt Adama"), punktTrasy("p-b", "kierowca-b", "Punkt Bogdana")]);

    render(<LogisticsDriverRoute />, { wrapper: owijka });
    await screen.findByRole("heading", { name: "Punkt Bogdana" });
    fireEvent.change(filtr(), { target: { value: "kierowca-b" } });

    fireEvent.click(screen.getByRole("button", { name: "ROZPOCZNIJ" }));
    expect(screen.queryByRole("combobox", { name: "Kierowca" })).toBeNull();
    fireEvent.click(document.querySelector("button:has(svg.lucide-arrow-left)") as HTMLElement);

    expect(filtr()).toHaveValue("kierowca-b");
    expect(screen.queryByRole("heading", { name: "Punkt Adama" })).toBeNull();
  });
});
