// Strona „Instrukcji” (issue #205, T58): W-82/K2 (nagłówek, spis, bez przełącznika), K3 (przełącznik
// administratora, bez zapisu), K4 (parametr adresu innej roli ignorowany), stany karty
// (Pusty, W trakcie, Błąd po naszej stronie); ADR-037 pkt 4, 6. N17 (issue #242, W-89/K6): przełącznik
// tylko administratora, bez pozycji „Prezes”.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import type { UserRole } from "@/types/auth";

const stan = vi.hoisted(() => ({ rola: "driver" as string, rzucWRendererze: false }));

vi.mock("@/hooks/useOdswiezanieNaZywo", () => ({ useOdswiezanieNaZywo: () => {} }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "u@example.com", name: "Użytkownik Testowy", role: stan.rola },
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("@/lib/markdown", async (oryginal) => {
  const modul = await oryginal<typeof import("@/lib/markdown")>();
  return {
    ...modul,
    renderujMarkdown: (...argumenty: Parameters<typeof modul.renderujMarkdown>) => {
      if (stan.rzucWRendererze) throw new Error("awaria renderera");
      return modul.renderujMarkdown(...argumenty);
    },
  };
});

import { naglowki } from "@/lib/markdown";
import { widokiPanelu } from "@/lib/widoki";
import { UkladBiurowy } from "@/components/uklad";
import StronaInstrukcji, { TrescInstrukcji } from "./StronaInstrukcji";
import { WidokInstrukcji } from "./WidokInstrukcji";
import { NAZWA_ROLI, trescRoli } from "./tresc";

function pokaz(ui: ReactNode, adres = "/logistics?widok=instrukcja") {
  return render(<MemoryRouter initialEntries={[adres]}>{ui}</MemoryRouter>);
}

/** Teksty linków spisu rozdziałów. */
function spis(): string[] {
  const nav = screen.getByRole("navigation", { name: "Spis rozdziałów" });
  return within(nav).getAllByRole("link").map((a) => a.textContent ?? "");
}

const PRZELACZNIK = "Pokaż instrukcję roli";

beforeEach(() => {
  stan.rola = "driver";
  stan.rzucWRendererze = false;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("W-82/K2 (część): kierowca", () => {
  test("nagłówek „Instrukcja: Kierowca” (h1), spis rozdziałów z nagłówków ## pliku, bez przełącznika ról", () => {
    pokaz(<StronaInstrukcji />);
    expect(screen.getByRole("heading", { level: 1, name: "Instrukcja: Kierowca" })).toBeInTheDocument();
    const oczekiwane = naglowki(trescRoli("driver") ?? "", 2);
    expect(oczekiwane.length).toBeGreaterThan(0);
    expect(spis()).toEqual(oczekiwane.map((n) => n.tekst));
    const nav = screen.getByRole("navigation", { name: "Spis rozdziałów" });
    for (const n of oczekiwane) {
      expect(within(nav).getByRole("link", { name: n.tekst })).toHaveAttribute("href", `#${n.id}`);
      expect(document.getElementById(n.id)?.tagName).toBe("H2");
    }
    expect(screen.queryByRole("group", { name: PRZELACZNIK })).toBeNull();
    expect(screen.queryByText(PRZELACZNIK)).toBeNull();
  });

  test("pierwszy nagłówek # pliku nie jest pokazywany (strona ma własny nagłówek, Z3); jeden h1 na stronie", () => {
    pokaz(<StronaInstrukcji />);
    const pierwszy = /^# (.+)$/m.exec(trescRoli("driver") ?? "")?.[1] ?? "";
    expect(pierwszy).not.toBe("");
    // Od T60 (#208) nagłówek # pliku ma ten sam tekst co nagłówek strony, więc liczy się jego brak w treści.
    expect(within(screen.getByRole("article")).queryByRole("heading", { name: pierwszy })).toBeNull();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
});

describe("W-82/K4: parametr adresu wskazujący inną rolę jest ignorowany", () => {
  test.each([
    "/logistics?widok=instrukcja&rola=warehouse",
    "/logistics?widok=instrukcja&rola=admin",
    "/logistics?widok=instrukcja&instrukcja=magazyn",
    "/logistics?widok=instrukcja#rola=warehouse",
  ])("kierowca z adresem %s widzi instrukcję kierowcy", (adres) => {
    pokaz(<StronaInstrukcji />, adres);
    expect(screen.getByRole("heading", { level: 1, name: "Instrukcja: Kierowca" })).toBeInTheDocument();
    expect(spis()).toEqual(naglowki(trescRoli("driver") ?? "", 2).map((n) => n.tekst));
    expect(screen.queryByRole("group", { name: PRZELACZNIK })).toBeNull();
  });

  test.each(["production_manager", "warehouse", "logistics", "pos_leader", "b2b_client"] satisfies UserRole[])(
    "rola %s: własna instrukcja, bez przełącznika, mimo ?rola=admin",
    (rola) => {
      stan.rola = rola;
      pokaz(<StronaInstrukcji />, "/x?widok=instrukcja&rola=admin");
      expect(screen.getByRole("heading", { level: 1, name: `Instrukcja: ${NAZWA_ROLI[rola]}` })).toBeInTheDocument();
      expect(screen.queryByRole("group", { name: PRZELACZNIK })).toBeNull();
    },
  );
});

describe("W-82/K3: przełącznik „Pokaż instrukcję roli” administratora", () => {
  test("admin: przełącznik bez „Prezes” (W-89/K6); wybór „Magazyn” pokazuje instrukcję magazynu; po ponownym wejściu znowu własna", () => {
    stan.rola = "admin";
    const { unmount } = pokaz(<StronaInstrukcji />);
    const wlasna = "Instrukcja: Administrator";
    expect(screen.getByRole("heading", { level: 1, name: wlasna })).toBeInTheDocument();

    const przelacznik = screen.getByRole("group", { name: PRZELACZNIK });
    const przyciski = within(przelacznik).getAllByRole("button");
    expect(przyciski.map((p) => p.textContent)).toEqual([
      "Administrator", "Produkcja", "Magazyn", "Logistyka", "Kierowca", "Punkt sprzedaży", "Klient B2B",
    ]);
    expect(within(przelacznik).queryByRole("button", { name: "Prezes" })).toBeNull();
    expect(within(przelacznik).getByRole("button", { name: "Administrator" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(within(przelacznik).getByRole("button", { name: "Magazyn" }));
    expect(screen.getByRole("heading", { level: 1, name: "Instrukcja: Magazyn" })).toBeInTheDocument();
    expect(within(przelacznik).getByRole("button", { name: "Magazyn" })).toHaveAttribute("aria-pressed", "true");
    expect(spis()).toEqual(naglowki(trescRoli("warehouse") ?? "", 2).map((n) => n.tekst));

    // R5: wybór nie jest zapisywany (ani w adresie, ani w pamięci przeglądarki): nowe wejście = własna rola.
    unmount();
    pokaz(<StronaInstrukcji />);
    expect(screen.getByRole("heading", { level: 1, name: wlasna })).toBeInTheDocument();
  });

  test("administrator z ?rola=warehouse w adresie widzi własną instrukcję (wybór tylko w przełączniku, Z2)", () => {
    stan.rola = "admin";
    pokaz(<StronaInstrukcji />, "/admin?widok=instrukcja&rola=warehouse");
    expect(screen.getByRole("heading", { level: 1, name: "Instrukcja: Administrator" })).toBeInTheDocument();
  });

  test("szybkie przełączanie ról: po każdym wyborze tylko treść wybranej roli, bez starej treści", () => {
    stan.rola = "admin";
    pokaz(<StronaInstrukcji />);
    const przelacznik = screen.getByRole("group", { name: PRZELACZNIK });
    for (const [nazwa, rola] of [
      ["Kierowca", "driver"],
      ["Klient B2B", "b2b_client"],
      ["Magazyn", "warehouse"],
    ] as const) {
      fireEvent.click(within(przelacznik).getByRole("button", { name: nazwa }));
      expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([`Instrukcja: ${nazwa}`]);
      expect(spis()).toEqual(naglowki(trescRoli(rola) ?? "", 2).map((n) => n.tekst));
    }
  });
});

describe("stany ekranu z karty W-82", () => {
  test("Pusty: rola bez pliku → „Instrukcja dla tej roli jest w przygotowaniu.”, bez spisu", () => {
    render(<TrescInstrukcji tresc={undefined} />);
    expect(screen.getByText("Instrukcja dla tej roli jest w przygotowaniu.")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Spis rozdziałów" })).toBeNull();
  });

  test("W trakcie: WidokInstrukcji pokazuje szkielet bez tekstu, potem stronę (ładowanie leniwe)", async () => {
    pokaz(<WidokInstrukcji />);
    const szkielet = screen.getByTestId("szkielet-instrukcji");
    expect(szkielet.textContent).toBe("");
    expect(await screen.findByRole("heading", { level: 1, name: "Instrukcja: Kierowca" })).toBeInTheDocument();
    expect(screen.queryByTestId("szkielet-instrukcji")).toBeNull();
  });

  test("Błąd po naszej stronie: awaria renderowania → „Coś poszło nie tak” w granicy układu, menu zostaje", async () => {
    stan.rzucWRendererze = true;
    const blad = vi.spyOn(console, "error").mockImplementation(() => {});
    pokaz(
      <UkladBiurowy widoki={widokiPanelu("logistyka")} aktywny="logistyka.instrukcja" onWybierz={() => {}}>
        <WidokInstrukcji />
      </UkladBiurowy>,
    );
    expect(await screen.findByRole("heading", { name: "Coś poszło nie tak" })).toBeInTheDocument();
    // jsdom bez matchMedia: układ biurowy w trybie przycisku „Menu” (nawigacja zostaje).
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByRole("dialog", { name: "Menu" }).querySelector('[data-widok="logistyka.instrukcja"]')).not.toBeNull();
    expect(blad).toHaveBeenCalledWith("[GranicaBledow] Błąd renderowania widoku", "Error");
  });
});
