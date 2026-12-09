// W-66/K3 (issue #120, T38): kafelki smaków Zasilenia z wyszukiwaniem i filtrem kategorii
// (ProductionV2.jsx: Input „Znajdź smak...”, przyciski kategorii, Tile). Dane testowe smaków,
// dzisiejszy hook useFlavors zastąpiony atrapą.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { Flavor } from "@/hooks/useFlavors";

function smak(nazwa: string, kategoria: string, kolor = "#FEF3C7"): Flavor {
  const slug = nazwa.toLowerCase().replace(/ /g, "-");
  return {
    id: `id-${slug}`,
    name: nazwa,
    slug,
    category: kategoria,
    color: kolor,
    b2b_visible_qty: 0,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    default_net_weight: 4000,
    is_active: true,
    is_b2b_available: true,
    is_returnable_packaging: false,
    price: 100,
  };
}

const SMAKI: Flavor[] = [
  smak("Czekolada", "Czekoladowe", "#92400E"),
  smak("Orzech laskowy", "Orzechowe", "#D1FAE5"),
  smak("Pistacja", "Orzechowe", "#D1FAE5"),
  smak("Pistacja z malinami", "Owocowe", "#FECACA"),
  smak("Śmietanka", "Klasyczne"),
  smak("Truskawka", "Owocowe", "#FECACA"),
];

const stanSmakow = vi.hoisted(() => ({ data: [] as unknown[], isLoading: false }));
vi.mock("@/hooks/useFlavors", () => ({ useFlavors: () => stanSmakow }));

import { FlavorGrid } from "@/components/production/FlavorGrid";

function kafelki(): string[] {
  return within(screen.getByRole("list", { name: "Smaki" }))
    .getAllByRole("button")
    .map((b) => b.textContent ?? "");
}

function kategoria(nazwa: string): HTMLElement {
  return within(screen.getByRole("group", { name: "Kategoria" })).getByRole("button", { name: nazwa });
}

describe("W-66/K3: wyszukiwanie i filtr kategorii kafelków smaków", () => {
  beforeEach(() => {
    stanSmakow.data = SMAKI;
    stanSmakow.isLoading = false;
  });

  test("bez filtrów są wszystkie smaki, a filtr ma „Wszystkie” i kategorie z danych", () => {
    render(<FlavorGrid onFlavorSelect={() => {}} />);

    expect(kafelki()).toEqual(SMAKI.map((s) => s.name));
    const przyciski = within(screen.getByRole("group", { name: "Kategoria" })).getAllByRole("button");
    expect(przyciski.map((b) => b.textContent)).toEqual(["Wszystkie", "Klasyczne", "Owocowe", "Czekoladowe", "Orzechowe"]);
    expect(kategoria("Wszystkie")).toHaveAttribute("aria-pressed", "true");
  });

  test("wyszukiwanie „pist” zostawia tylko kafelki z „pist” w nazwie (bez względu na wielkość liter)", () => {
    render(<FlavorGrid onFlavorSelect={() => {}} />);

    fireEvent.change(screen.getByPlaceholderText("Znajdź smak..."), { target: { value: "pist" } });

    expect(kafelki()).toEqual(["Pistacja", "Pistacja z malinami"]);
  });

  test("filtr kategorii Orzechowe zostawia tylko smaki tej kategorii", () => {
    render(<FlavorGrid onFlavorSelect={() => {}} />);

    fireEvent.click(kategoria("Orzechowe"));

    expect(kategoria("Orzechowe")).toHaveAttribute("aria-pressed", "true");
    expect(kategoria("Wszystkie")).toHaveAttribute("aria-pressed", "false");
    expect(kafelki()).toEqual(["Orzech laskowy", "Pistacja"]);
  });

  test("wyszukiwanie „pist” i filtr Owocowe razem zostawiają tylko kafelek pasujący do obu", () => {
    render(<FlavorGrid onFlavorSelect={() => {}} />);

    fireEvent.change(screen.getByPlaceholderText("Znajdź smak..."), { target: { value: "pist" } });
    fireEvent.click(kategoria("Owocowe"));

    expect(kafelki()).toEqual(["Pistacja z malinami"]);

    fireEvent.click(kategoria("Wszystkie"));
    expect(kafelki()).toEqual(["Pistacja", "Pistacja z malinami"]);
  });

  test("brak pasujących smaków pokazuje dzisiejszy komunikat", () => {
    render(<FlavorGrid onFlavorSelect={() => {}} />);

    fireEvent.change(screen.getByPlaceholderText("Znajdź smak..."), { target: { value: "mango" } });

    expect(screen.queryByRole("list", { name: "Smaki" })).toBeNull();
    expect(screen.getByText('Nie znaleziono smaku "mango"')).toBeInTheDocument();
  });

  test("kliknięcie kafelka przekazuje smak, a wybrany kafelek ma aria-pressed", () => {
    const wybor = vi.fn();
    const { rerender } = render(<FlavorGrid onFlavorSelect={wybor} />);

    fireEvent.click(screen.getByRole("button", { name: "Pistacja" }));
    expect(wybor).toHaveBeenCalledWith(SMAKI[2]);

    rerender(<FlavorGrid onFlavorSelect={wybor} wybranyId={SMAKI[2].id} />);
    expect(screen.getByRole("button", { name: "Pistacja" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Czekolada" })).toHaveAttribute("aria-pressed", "false");
  });
});
