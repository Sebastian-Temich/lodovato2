// Odświeżanie na żywo zamontowane w DashboardLayout dla każdego panelu (issue #149, T48; W-71;
// ADR-033 pkt 2, 6). Każdy panel z src/lib/widoki.ts przechodzi przez DashboardLayout (UkladBiurowy,
// UkladDotykowy albo wprost), ma jeden kanał Realtime, a wylogowanie i zmiana roli go zamykają.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { realtime } from "../../tests/jednostkowe/pomocnicze/atrapa-realtime";
import zrodloApp from "@/App.tsx?raw";
import zrodloAdmin from "@/pages/AdminDashboard.tsx?raw";
import zrodloProdukcji from "@/pages/ProductionDashboard.tsx?raw";
import zrodloMagazynu from "@/pages/WarehouseDashboard.tsx?raw";
import zrodloLogistyki from "@/pages/LogisticsDashboard.tsx?raw";
import zrodloPunktu from "@/pages/POSDashboard.tsx?raw";
import zrodloB2B from "@/pages/B2BDashboard.tsx?raw";

type Uzytkownik = { id: string; email: string; name: string; role: string } | null;
const auth: { user: Uzytkownik; isLoading: boolean } = { user: null, isLoading: false };

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: auth.user, isLoading: auth.isLoading, logout: vi.fn() }),
}));
vi.mock("@/integrations/supabase/client", async () => {
  const { realtime: r } = await import("../../tests/jednostkowe/pomocnicze/atrapa-realtime");
  return { supabase: r.supabase };
});

import { DashboardLayout } from "./DashboardLayout";
import { UkladBiurowy } from "./uklad/UkladBiurowy";
import { UkladDotykowy } from "./uklad/UkladDotykowy";
import { PANELE, widokiPanelu, type PanelWidokow } from "@/lib/widoki";
import { TABELE_NA_ZYWO } from "@/lib/naZywo";

const klient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

function renderuj(element: ReactElement) {
  const k = klient();
  const wynik = render(
    <QueryClientProvider client={k}>
      <MemoryRouter>{element}</MemoryRouter>
    </QueryClientProvider>,
  );
  return {
    ...wynik,
    przerysuj: (nowy: ReactElement) =>
      wynik.rerender(
        <QueryClientProvider client={k}>
          <MemoryRouter>{nowy}</MemoryRouter>
        </QueryClientProvider>,
      ),
  };
}

/** Strona panelu z trasy w src/App.tsx (ProtectedRoute panel=…) i jej źródło. */
const STRONY: Record<PanelWidokow, { strona: string; zrodlo: string; uklad: "biurowy" | "dotykowy" }> = {
  admin: { strona: "AdminDashboard", zrodlo: zrodloAdmin, uklad: "biurowy" },
  produkcja: { strona: "ProductionDashboard", zrodlo: zrodloProdukcji, uklad: "biurowy" },
  magazyn: { strona: "WarehouseDashboard", zrodlo: zrodloMagazynu, uklad: "biurowy" },
  logistyka: { strona: "LogisticsDashboard", zrodlo: zrodloLogistyki, uklad: "biurowy" },
  pos: { strona: "POSDashboard", zrodlo: zrodloPunktu, uklad: "dotykowy" },
  b2b: { strona: "B2BDashboard", zrodlo: zrodloB2B, uklad: "dotykowy" },
};

beforeEach(() => {
  realtime.wyczysc();
  auth.user = { id: "u-1", email: "u@example.com", name: "Użytkownik Testowy", role: "admin" };
  auth.isLoading = false;
  vi.stubGlobal("matchMedia", (zapytanie: string) => ({
    matches: false,
    media: zapytanie,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("DashboardLayout montuje useOdswiezanieNaZywo", () => {
  test("zalogowany: jeden kanał z subskrypcją każdej tabeli mapy", () => {
    renderuj(<DashboardLayout>treść</DashboardLayout>);

    expect(realtime.channel).toHaveBeenCalledTimes(1);
    expect(realtime.kanaly[0].sluchacze.map((s) => s.filtr.table).sort()).toEqual([...TABELE_NA_ZYWO].sort());
    expect(realtime.kanaly[0].naStatus).toBeTypeOf("function");
  });

  test("ponowne renderowanie panelu nie zakłada drugiego kanału", () => {
    const { przerysuj } = renderuj(<DashboardLayout>treść 1</DashboardLayout>);
    przerysuj(<DashboardLayout>treść 2</DashboardLayout>);

    expect(realtime.channel).toHaveBeenCalledTimes(1);
    expect(realtime.otwarte()).toHaveLength(1);
  });

  test("wylogowanie zamyka kanał (removeChannel), bez nowego kanału", () => {
    const { przerysuj } = renderuj(<DashboardLayout>treść</DashboardLayout>);
    const [kanal] = realtime.kanaly;

    auth.user = null;
    przerysuj(<DashboardLayout>treść</DashboardLayout>);

    expect(realtime.removeChannel).toHaveBeenCalledWith(kanal);
    expect(realtime.otwarte()).toEqual([]);
    expect(realtime.channel).toHaveBeenCalledTimes(1);
  });

  test("zmiana roli zamyka stary kanał i otwiera nowy", () => {
    const { przerysuj } = renderuj(<DashboardLayout>treść</DashboardLayout>);
    const [stary] = realtime.kanaly;

    auth.user = { ...auth.user!, role: "logistics" };
    przerysuj(<DashboardLayout>treść</DashboardLayout>);

    expect(realtime.removeChannel).toHaveBeenCalledWith(stary);
    expect(realtime.otwarte()).toHaveLength(1);
    expect(realtime.otwarte()[0]).not.toBe(stary);
  });

  test("odmontowanie panelu zamyka kanał", () => {
    const { unmount } = renderuj(<DashboardLayout>treść</DashboardLayout>);
    unmount();
    expect(realtime.otwarte()).toEqual([]);
  });

  test("bez zalogowanego użytkownika i w trakcie ładowania sesji kanału nie ma", () => {
    auth.user = null;
    renderuj(<DashboardLayout>treść</DashboardLayout>);
    auth.user = { id: "u-2", email: "u2@example.com", name: "Drugi", role: "admin" };
    auth.isLoading = true;
    renderuj(<DashboardLayout>treść</DashboardLayout>);

    expect(realtime.channel).not.toHaveBeenCalled();
  });
});

// Issue #250 (T73; W-90/K3, decyzja właściciela 2026-12-21): pełna szerokość treści tylko na żądanie.
describe("DashboardLayout: limit szerokości treści", () => {
  test("bez parametru treść ma limit klasy container (jak dotąd, każdy panel i widok)", () => {
    const { container } = renderuj(<DashboardLayout>treść</DashboardLayout>);

    const main = container.querySelector("main") as HTMLElement;
    expect(main.className.split(" ")).toContain("container");
    expect(main.className.split(" ")).not.toContain("w-full");
  });

  test("pelnaSzerokosc: treść bez klasy container, na całą szerokość okna; nagłówek bez zmian", () => {
    const { container } = renderuj(<DashboardLayout pelnaSzerokosc>treść</DashboardLayout>);

    const main = container.querySelector("main") as HTMLElement;
    expect(main.className.split(" ")).not.toContain("container");
    expect(main.className.split(" ")).toContain("w-full");
    expect((container.querySelector("header > div") as HTMLElement).className.split(" ")).toContain("container");
  });

  test("UkladBiurowy przekazuje pelnaSzerokosc do DashboardLayout, a bez niego zostaje container", () => {
    const widoki = widokiPanelu("admin");
    const { container, unmount } = renderuj(
      <UkladBiurowy widoki={widoki} aktywny={widoki[0]?.klucz} onWybierz={() => {}}>
        treść
      </UkladBiurowy>,
    );
    expect((container.querySelector("main") as HTMLElement).className.split(" ")).toContain("container");
    unmount();

    const pelny = renderuj(
      <UkladBiurowy widoki={widoki} aktywny={widoki[0]?.klucz} onWybierz={() => {}} pelnaSzerokosc>
        treść
      </UkladBiurowy>,
    );
    expect((pelny.container.querySelector("main") as HTMLElement).className.split(" ")).not.toContain("container");
  });
});

// Issue #263 (T78; W-94/K1, ADR-043 pkt 9): UkladDotykowy jest wewnątrz DashboardLayout, więc przycisk jest jeden.
describe("W-94/K1: „Zmień hasło” obok „Wyloguj” w nagłówku", () => {
  test.each(Object.keys(PANELE) as PanelWidokow[])("panel %s: dokładnie jeden przycisk, otwiera okno", (panel) => {
    const Uklad = STRONY[panel].uklad === "biurowy" ? UkladBiurowy : UkladDotykowy;
    renderuj(
      <Uklad widoki={widokiPanelu(panel)} aktywny={widokiPanelu(panel)[0]?.klucz} onWybierz={() => {}}>
        treść panelu
      </Uklad>,
    );

    const przyciski = screen.getAllByRole("button", { name: "Zmień hasło" });
    expect(przyciski).toHaveLength(1);
    expect(przyciski[0].closest("header")).not.toBeNull();
    expect(przyciski[0].nextElementSibling).toBe(screen.getByRole("button", { name: "Wyloguj" }));

    fireEvent.click(przyciski[0]);
    expect(screen.getByRole("dialog", { name: "Zmień hasło" })).toBeInTheDocument();
  });
});

describe("każdy panel z src/lib/widoki.ts przechodzi przez DashboardLayout: jeden kanał na panel", () => {
  test.each(Object.keys(PANELE) as PanelWidokow[])("panel %s", (panel) => {
    const { strona, zrodlo, uklad } = STRONY[panel];
    // Trasa panelu w App.tsx prowadzi do tej strony, a strona używa układu z DashboardLayout.
    expect(zrodloApp).toMatch(new RegExp(`<ProtectedRoute panel="${panel}">\\s*<${strona} />`));
    expect(zrodlo).toContain(uklad === "biurowy" ? "<UkladBiurowy" : "<UkladDotykowy");

    const Uklad = uklad === "biurowy" ? UkladBiurowy : UkladDotykowy;
    const { unmount } = renderuj(
      <Uklad widoki={widokiPanelu(panel)} aktywny={widokiPanelu(panel)[0]?.klucz} onWybierz={() => {}}>
        treść panelu
      </Uklad>,
    );

    expect(realtime.channel).toHaveBeenCalledTimes(1);
    expect(realtime.otwarte()).toHaveLength(1);
    unmount();
    expect(realtime.otwarte()).toEqual([]);
  });

  test("ekrany ładowania i braku punktu w panelu punktu używają DashboardLayout wprost", () => {
    expect(zrodloPunktu.match(/<DashboardLayout>/g)).toHaveLength(2);
  });
});
