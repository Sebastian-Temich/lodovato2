// Panel Produkcji w układzie biurowym v2 (issue #120, T38; W-66/K1, K2, K4). Strona /production
// (src/pages/ProductionDashboard.tsx) z atrapami hooków danych i dzisiejszych widoków Mroźni, Smaków
// i Historii: menu z rejestru widoków, ?widok=, panel rejestracji obok listy (od 1024 px) albo
// w arkuszu od dołu (telefon) i ta sama logika zapisu partii co w dzisiejszym oknie.
// Pełne przejście od logowania: e2e/operacje/W-66-produkcja-v2.spec.ts i F-14-produkcja.spec.ts (CI).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import type { Flavor } from "@/hooks/useFlavors";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "produkcja@example.com", name: "Kierownik Testowy", role: "production_manager" },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/components/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock("@/components/production/FreezerDashboard", () => ({ FreezerDashboard: () => <p>atrapa: FreezerDashboard</p> }));
vi.mock("@/components/production/ProductionHistory", () => ({ ProductionHistory: () => <p>atrapa: ProductionHistory</p> }));
vi.mock("@/components/production/AddFlavorForm", () => ({ AddFlavorForm: () => <p>atrapa: AddFlavorForm</p> }));
vi.mock("@/components/instrukcja/WidokInstrukcji", () => ({ WidokInstrukcji: () => <p>atrapa: WidokInstrukcji</p> }));

function smak(nazwa: string, kategoria: string, kolor: string): Flavor {
  const slug = nazwa.toLowerCase();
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

const PISTACJA = smak("Pistacja", "Orzechowe", "#D1FAE5");
const CZEKOLADA = smak("Czekolada", "Czekoladowe", "#92400E");

const zapis = vi.hoisted(() => ({ mutateAsync: vi.fn(), isPending: false }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/hooks/useFlavors", () => ({ useFlavors: () => ({ data: [CZEKOLADA, PISTACJA], isLoading: false }) }));
vi.mock("@/hooks/useBatches", () => ({
  useAddBatch: () => zapis,
  useTodayBatches: () => ({ data: [], isLoading: false }),
  useUpdateBatchQuantity: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock("sonner", () => ({ toast }));

import ProductionDashboard from "@/pages/ProductionDashboard";

const oryginalneMatchMedia = window.matchMedia;

/** Okno o szerokości `szerokosc` px dla zapytań min-width / max-width. */
function ustawSzerokosc(szerokosc: number) {
  window.matchMedia = ((q: string) => {
    const min = /min-width:\s*(\d+)px/.exec(q);
    const max = /max-width:\s*(\d+)px/.exec(q);
    const matches = (!min || szerokosc >= Number(min[1])) && (!max || szerokosc <= Number(max[1]));
    return {
      matches,
      media: q,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    };
  }) as unknown as typeof window.matchMedia;
}

function Adres() {
  const { search } = useLocation();
  return <output data-testid="adres">{search}</output>;
}

function renderuj(adres = "/production") {
  return render(
    <MemoryRouter initialEntries={[adres]}>
      <ProductionDashboard />
      <Adres />
    </MemoryRouter>,
  );
}

function panelRejestracji(nazwa: string) {
  return screen.getByRole("region", { name: nazwa });
}

beforeEach(() => {
  zapis.mutateAsync.mockReset();
  zapis.mutateAsync.mockResolvedValue({ mrozniaName: "Mroźnia Centralna", batch: { batch_number: "20261210-pistacja-01" } });
  toast.success.mockReset();
  toast.error.mockReset();
});
afterEach(() => {
  window.matchMedia = oryginalneMatchMedia;
});

describe("W-66/K1: panel Produkcji w układzie biurowym", () => {
  beforeEach(() => ustawSzerokosc(1280));

  // T58 (#205, W-82, ADR-037 pkt 2): + grupa „Pomoc” z „Instrukcją” na końcu menu.
  test("strona w układzie biurowym z menu w grupach Produkcja (Zasilenie, Mroźnia), Katalog (Smaki), Historia (Historia partii), Pomoc (Instrukcja)", () => {
    const { container } = renderuj();

    expect(container.querySelector('[data-uklad="biurowy"]')).not.toBeNull();
    const menu = screen.getByRole("navigation", { name: "Menu panelu" });
    const grupy = within(menu).getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(grupy).toEqual(["Produkcja", "Katalog", "Historia", "Pomoc"]);
    const pozycje = [...menu.querySelectorAll("[data-widok]")].map((el) => [el.getAttribute("data-widok"), el.textContent]);
    expect(pozycje).toEqual([
      ["produkcja.zasilenie", "Zasilenie"],
      ["produkcja.mroznia", "Mroźnia"],
      ["produkcja.smaki", "Smaki"],
      ["produkcja.historia", "Historia partii"],
      ["produkcja.instrukcja", "Instrukcja"],
    ]);
  });

  test("W-82/K1: pozycja produkcja.instrukcja ustawia ?widok=instrukcja i pokazuje stronę instrukcji", () => {
    renderuj();

    fireEvent.click(document.querySelector('[data-widok="produkcja.instrukcja"]') as HTMLElement);

    expect(screen.getByTestId("adres").textContent).toBe("?widok=instrukcja");
    expect(screen.getByText("atrapa: WidokInstrukcji")).toBeInTheDocument();
  });

  test("bez ?widok= panel otwiera się na Zasileniu z kafelkami smaków i pustym panelem rejestracji", () => {
    renderuj();

    expect(screen.getByRole("heading", { level: 1, name: "Zasilenie" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Znajdź smak...")).toBeInTheDocument();
    expect(screen.getByText("Wybierz smak, aby zarejestrować partię.")).toBeInTheDocument();
    expect(screen.getByText("Dziś Wyprodukowano")).toBeInTheDocument();
  });

  test.each([
    ["produkcja.mroznia", "mroznia", "Mroźnia", "atrapa: FreezerDashboard"],
    ["produkcja.smaki", "smaki", "Smaki", "atrapa: AddFlavorForm"],
    ["produkcja.historia", "historia", "Historia partii", "atrapa: ProductionHistory"],
  ])("pozycja %s ustawia ?widok=%s i pokazuje dzisiejszy komponent", (klucz, zakladka, tytul, komponent) => {
    renderuj("/production?widok=zasilenie");

    fireEvent.click(document.querySelector(`[data-widok="${klucz}"]`) as HTMLElement);

    expect(screen.getByTestId("adres").textContent).toBe(`?widok=${zakladka}`);
    expect(screen.getByRole("heading", { level: 1, name: tytul })).toBeInTheDocument();
    expect(screen.getByText(komponent)).toBeInTheDocument();
  });

  test("pozycja Zasilenie z innego widoku wraca do kafelków smaków", () => {
    renderuj("/production?widok=historia");

    fireEvent.click(document.querySelector('[data-widok="produkcja.zasilenie"]') as HTMLElement);

    expect(screen.getByTestId("adres").textContent).toBe("?widok=zasilenie");
    expect(screen.getByPlaceholderText("Znajdź smak...")).toBeInTheDocument();
  });

  test("nieznany ?widok= daje Zasilenie", () => {
    renderuj("/production?widok=pulpit");

    expect(screen.getByRole("heading", { level: 1, name: "Zasilenie" })).toBeInTheDocument();
  });
});

describe("W-66/K2, K4: panel rejestracji partii obok listy (komputer)", () => {
  beforeEach(() => ustawSzerokosc(1280));

  test("wybór smaku otwiera panel rejestracji obok listy (bez okna dialogowego), zamknięcie wraca do pustego panelu", () => {
    renderuj();

    fireEvent.click(screen.getByRole("button", { name: "Pistacja" }));

    const panel = panelRejestracji("Pistacja");
    expect(panel).toHaveAttribute("data-panel-rejestracji");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Pistacja" })).toHaveAttribute("aria-pressed", "true");
    expect(within(panel).getByRole("button", { name: "Zapisz i zamknij" })).toBeInTheDocument();

    fireEvent.click(within(panel).getByRole("button", { name: "Zamknij panel rejestracji" }));
    expect(screen.queryByRole("region", { name: "Pistacja" })).toBeNull();
    expect(screen.getByText("Wybierz smak, aby zarejestrować partię.")).toBeInTheDocument();
  });

  // #179 pkt 6: komunikat sukcesu z numerem partii nadanym przez bazę (karta W-66, „Sukces”).
  test("PEŁNA 3 kuwety: zapis jak w dzisiejszym oknie (12000 g), komunikat sukcesu z numerem partii i zamknięcie panelu", async () => {
    renderuj();
    fireEvent.click(screen.getByRole("button", { name: "Pistacja" }));
    const panel = panelRejestracji("Pistacja");

    fireEvent.click(within(panel).getByRole("button", { name: "PEŁNA" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Więcej kuwet" }));
    fireEvent.click(within(panel).getByRole("button", { name: "Więcej kuwet" }));
    expect(within(panel).getByText("12000 g")).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Zapisz i zamknij" }));
    });

    expect(zapis.mutateAsync).toHaveBeenCalledWith({
      flavorId: PISTACJA.id,
      quantity: 3,
      batchType: "full",
      weightNetTotal: 12000,
      notes: undefined,
    });
    expect(toast.success).toHaveBeenCalledWith("Zarejestrowano 3 szt. PEŁNA — Pistacja", {
      description: "Partia 20261210-pistacja-01 · Waga netto: 12000 g · ✅ Zapisano w Mroźnia Centralna",
    });
    expect(screen.queryByRole("region", { name: "Pistacja" })).toBeNull();
  });

  test("#179 pkt 6: zapis bez numeru w odpowiedzi (nie powinno się zdarzyć): komunikat bez pustego „Partia”", async () => {
    zapis.mutateAsync.mockResolvedValue({ mrozniaName: "Mroźnia Centralna", batch: { batch_number: null } });
    renderuj();
    fireEvent.click(screen.getByRole("button", { name: "Pistacja" }));

    await act(async () => {
      fireEvent.click(within(panelRejestracji("Pistacja")).getByRole("button", { name: "Zapisz i zamknij" }));
    });

    expect(toast.success).toHaveBeenCalledWith("Zarejestrowano 1 szt. PEŁNA — Pistacja", {
      description: "Waga netto: 4000 g · ✅ Zapisano w Mroźnia Centralna",
    });
  });

  test("RESZTKA bez wagi: dzisiejszy komunikat walidacji, bez zapisu, panel zostaje", async () => {
    renderuj();
    fireEvent.click(screen.getByRole("button", { name: "Pistacja" }));
    const panel = panelRejestracji("Pistacja");

    fireEvent.click(within(panel).getByRole("button", { name: "RESZTKA" }));
    expect(within(panel).getByPlaceholderText("np. 3500")).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Zapisz i zamknij" }));
    });

    expect(toast.error).toHaveBeenCalledWith("Podaj poprawną wagę netto (> 0)");
    expect(zapis.mutateAsync).not.toHaveBeenCalled();
    expect(panelRejestracji("Pistacja")).toBeInTheDocument();
  });

  test("„Zapisz i dodaj kolejną” zostawia panel i przełącza typ jak dziś (PEŁNA → RESZTKA)", async () => {
    renderuj();
    fireEvent.click(screen.getByRole("button", { name: "Pistacja" }));
    const panel = panelRejestracji("Pistacja");

    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Zapisz i dodaj kolejną" }));
    });

    expect(zapis.mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ flavorId: PISTACJA.id, quantity: 1, batchType: "full", weightNetTotal: 4000 }),
    );
    expect(panelRejestracji("Pistacja")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "RESZTKA" })).toHaveAttribute("aria-pressed", "true");
  });

  test("błąd zapisu: dzisiejszy komunikat błędu z opisem, panel zostaje", async () => {
    zapis.mutateAsync.mockRejectedValue(new Error("brak połączenia"));
    renderuj();
    fireEvent.click(screen.getByRole("button", { name: "Czekolada" }));

    await act(async () => {
      fireEvent.click(within(panelRejestracji("Czekolada")).getByRole("button", { name: "Zapisz i zamknij" }));
    });

    expect(toast.error).toHaveBeenCalledWith("Błąd podczas rejestracji partii", { description: "brak połączenia" });
    expect(panelRejestracji("Czekolada")).toBeInTheDocument();
  });
});

describe("W-66/K4: telefon 390 px, panel rejestracji od dołu", () => {
  beforeEach(() => ustawSzerokosc(390));

  test("wybór smaku otwiera formularz partii w arkuszu od dołu z nazwą smaku, a „Zapisz i zamknij” go zamyka", async () => {
    renderuj();
    expect(screen.queryByText("Wybierz smak, aby zarejestrować partię.")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Pistacja" }));

    const arkusz = screen.getByRole("dialog", { name: "Pistacja" });
    expect(screen.queryByRole("region", { name: "Pistacja" })).toBeNull();
    await act(async () => {
      fireEvent.click(within(arkusz).getByRole("button", { name: "Zapisz i zamknij" }));
    });

    expect(zapis.mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ flavorId: PISTACJA.id, quantity: 1 }));
    expect(screen.queryByRole("dialog", { name: "Pistacja" })).toBeNull();
  });
});
