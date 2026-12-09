// Stan magazynu według smaku (issue #119, T36; W-64/K2; WarehouseV2.jsx StockByFlavor, BatchPill).
// InventoryList renderowany z atrapą dzisiejszego hooka useWarehouseStock (to samo zapytanie co dziś,
// bez nowych): partie dwóch smaków z datami produkcji liczonymi od bieżącej chwili.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { StockItem } from "@/hooks/useInventory";

const stan: { partie: StockItem[]; ladowanie: boolean } = { partie: [], ladowanie: false };
const useWarehouseStock = vi.fn(() => ({ data: stan.partie, isLoading: stan.ladowanie }));

vi.mock("@/hooks/useInventory", () => ({
  useWarehouseStock: () => useWarehouseStock(),
}));

import { InventoryList } from "./InventoryList";

const MROZNIA = "4e26573c-b007-4136-aea4-c2ba110dcda2";

function godzinTemu(godzin: number): string {
  return new Date(Date.now() - godzin * 3_600_000).toISOString();
}

function partia(smak: "pistacja" | "czekolada", numer: string, wiekGodzin: number, ilosc: number): StockItem {
  const smaki = {
    pistacja: { flavor_id: "f0000000-0000-4000-8000-000000000001", flavor_name: "Pistacja", flavor_color: "#D1FAE5" },
    czekolada: { flavor_id: "f0000000-0000-4000-8000-000000000002", flavor_name: "Czekolada", flavor_color: "#92400E" },
  };
  return {
    location_id: MROZNIA,
    batch_id: `ba-${numer}`,
    ...smaki[smak],
    production_date: godzinTemu(wiekGodzin),
    batch_number: numer,
    batch_status: "active",
    current_qty: ilosc,
  };
}

/** Numery partii w grupie smaku, w kolejności wyświetlania. */
function partieGrupy(smak: string): string[] {
  const grupa = screen.getByRole("region", { name: smak });
  return within(grupa)
    .getAllByRole("listitem")
    .map((el) => el.getAttribute("data-partia") ?? "");
}

describe("W-64/K2: stan magazynu według smaku", () => {
  beforeEach(() => {
    useWarehouseStock.mockClear();
    stan.ladowanie = false;
    // Kolejność z zapytania: production_date rosnąco (najstarsze pierwsze), smaki przemieszane.
    stan.partie = [
      partia("czekolada", "P-C-STARA", 51 * 24, 3),
      partia("pistacja", "P-P-STARA", 5 * 24, 3),
      partia("czekolada", "P-C-GOTOWA", 3 * 24, 12),
      partia("pistacja", "P-P-GOTOWA", 2 * 24, 4),
      partia("pistacja", "P-P-DOJRZEWA", 9, 6),
      partia("czekolada", "P-C-DOJRZEWA", 2, 5),
    ];
  });

  test("partie pogrupowane według smaku: jedna sekcja na smak, każda partia w grupie swojego smaku", () => {
    render(<InventoryList />);

    expect(screen.getAllByRole("region").map((r) => r.getAttribute("aria-label"))).toEqual(["Czekolada", "Pistacja"]);
    expect([...partieGrupy("Pistacja")].sort()).toEqual(["P-P-DOJRZEWA", "P-P-GOTOWA", "P-P-STARA"]);
    expect([...partieGrupy("Czekolada")].sort()).toEqual(["P-C-DOJRZEWA", "P-C-GOTOWA", "P-C-STARA"]);
  });

  test("w grupie od najstarszej gotowej partii, dojrzewające na końcu", () => {
    render(<InventoryList />);

    expect(partieGrupy("Pistacja")).toEqual(["P-P-STARA", "P-P-GOTOWA", "P-P-DOJRZEWA"]);
    expect(partieGrupy("Czekolada")).toEqual(["P-C-STARA", "P-C-GOTOWA", "P-C-DOJRZEWA"]);
  });

  test("najstarsza gotowa partia smaku oznaczona jako pierwsza do wydania, dojrzewająca nigdy", () => {
    // Pistacja: tylko partia dojrzewająca i jedna gotowa młodsza od niej w kolejności zapytania.
    stan.partie = [partia("pistacja", "P-P-DOJRZEWA", 3, 6), partia("pistacja", "P-P-GOTOWA", 30, 2)];
    render(<InventoryList />);

    const pierwsze = screen.getAllByText("wydawaj pierwszą").map((el) => el.closest("li")?.getAttribute("data-partia"));
    expect(pierwsze).toEqual(["P-P-GOTOWA"]);
    expect(partieGrupy("Pistacja")).toEqual(["P-P-GOTOWA", "P-P-DOJRZEWA"]);
  });

  test("partie dojrzewające oznaczone „Dojrzewa”, zalegające „Zalega”, gotowe bez oznaczenia statusu", () => {
    render(<InventoryList />);

    const pistacja = screen.getByRole("region", { name: "Pistacja" });
    const dojrzewa = within(pistacja).getByText(/Dojrzewa/).closest("li");
    expect(dojrzewa?.getAttribute("data-partia")).toBe("P-P-DOJRZEWA");
    expect(dojrzewa?.getAttribute("data-status")).toBe("ripening");
    expect(within(pistacja).queryByText(/Zalega/)).toBeNull();

    const czekolada = screen.getByRole("region", { name: "Czekolada" });
    expect(within(czekolada).getByText(/Zalega/).closest("li")?.getAttribute("data-partia")).toBe("P-C-STARA");
    expect(within(czekolada).getByText(/Dojrzewa/).closest("li")?.getAttribute("data-partia")).toBe("P-C-DOJRZEWA");
    const gotowa = within(czekolada).getByText("P-C-GOTOWA").closest("li");
    expect(gotowa?.getAttribute("data-status")).toBe("ok");
    expect(gotowa?.textContent).not.toMatch(/Dojrzewa|Zalega/);
  });

  test("suma sztuk smaku obok nazwy i suma całej mroźni w nagłówku", () => {
    render(<InventoryList />);

    expect(within(screen.getByRole("region", { name: "Pistacja" })).getByTestId("suma-smaku").textContent).toMatch(/^13\s*szt/);
    expect(within(screen.getByRole("region", { name: "Czekolada" })).getByTestId("suma-smaku").textContent).toMatch(/^20\s*szt/);
    expect(screen.getByText("33 szt. łącznie")).toBeTruthy();
  });

  test("wyszukiwanie smaku zawęża grupy", () => {
    render(<InventoryList />);

    fireEvent.change(screen.getByLabelText("Szukaj smaku"), { target: { value: "pist" } });

    expect(screen.getAllByRole("region").map((r) => r.getAttribute("aria-label"))).toEqual(["Pistacja"]);
  });

  test("W-75/K1 B10: wyszukiwanie bez wyników pokazuje „Brak smaków pasujących do wyszukiwania.”", () => {
    render(<InventoryList />);

    expect(screen.queryByText("Brak smaków pasujących do wyszukiwania.")).toBeNull();
    fireEvent.change(screen.getByLabelText("Szukaj smaku"), { target: { value: "mango" } });

    expect(screen.queryAllByRole("region")).toHaveLength(0);
    expect(screen.getByText("Brak smaków pasujących do wyszukiwania.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Szukaj smaku"), { target: { value: "czek" } });
    expect(screen.queryByText("Brak smaków pasujących do wyszukiwania.")).toBeNull();
  });

  test("pusta mroźnia: dzisiejszy pusty stan „Magazyn jest pusty”", () => {
    stan.partie = [];
    render(<InventoryList />);

    expect(screen.getByText("Magazyn jest pusty")).toBeTruthy();
    expect(screen.queryAllByRole("region")).toHaveLength(0);
  });

  test("dane z dzisiejszego hooka useWarehouseStock", () => {
    render(<InventoryList />);
    expect(useWarehouseStock).toHaveBeenCalled();
  });
});
