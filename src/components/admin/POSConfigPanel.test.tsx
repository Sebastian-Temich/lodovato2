// Pojemność punktu w „Konfig. POS” (W-74/K1–K4; issue #145, T45). POSConfigPanel renderowany jak w
// /admin?widok=konfiguracja_pos (AdminDashboard wpina go bez propsów) z atrapą bazy: tabela
// pos_locations w pamięci, zapisy `update` zapisywane w `baza.zapisy`. Radix Select podmieniony na
// natywny <select> (jsdom nie obsługuje pointer capture), jak w tests/jednostkowe/wydanie-ilosc.test.tsx.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

interface Punkt {
  id: string;
  name: string;
  type: string;
  has_display_case: boolean;
  has_pos_freezer: boolean;
  display_capacity: number;
  freezer_capacity: number;
}

const baza = vi.hoisted(() => ({
  punkty: [] as Punkt[],
  zapisy: [] as { id: unknown; zmiany: Record<string, unknown> }[],
  bladZapisu: null as { message: string } | null,
  toast: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => {
  function zapytanie(tabela: string) {
    const filtry: Record<string, unknown> = {};
    let zmiany: Record<string, unknown> | null = null;
    const wykonaj = () => {
      if (tabela !== "pos_locations") return { data: [], error: null };
      if (zmiany) {
        if (baza.bladZapisu) return { data: null, error: baza.bladZapisu };
        baza.zapisy.push({ id: filtry.id, zmiany });
        const punkt = baza.punkty.find((p) => p.id === filtry.id);
        if (punkt) Object.assign(punkt, zmiany);
        return { data: null, error: null };
      }
      return { data: baza.punkty.map((p) => ({ ...p })), error: null };
    };
    const q: Record<string, unknown> = {
      select: () => q,
      order: () => q,
      eq: (kolumna: string, wartosc: unknown) => {
        filtry[kolumna] = wartosc;
        return q;
      },
      update: (z: Record<string, unknown>) => {
        zmiany = z;
        return q;
      },
      maybeSingle: async () => ({ data: null, error: null }),
      then: (ok: (w: unknown) => unknown, blad: (e: unknown) => unknown) => Promise.resolve(wykonaj()).then(ok, blad),
    };
    return q;
  }
  return { supabase: { from: zapytanie } };
});
vi.mock("@/hooks/useFlavors", () => ({ useFlavors: () => ({ data: [] }) }));
vi.mock("@/hooks/useDryStorage", () => ({ useDryProducts: () => ({ data: [] }) }));
vi.mock("@/hooks/use-toast", () => ({ toast: baza.toast, useToast: () => ({ toast: baza.toast }) }));
// Natywny <select>: Select zbiera SelectItem jako <option>, SelectTrigger i SelectValue pomija.
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value?: string; onValueChange: (v: string) => void; children: ReactNode }) => (
    <select aria-label="Punkt POS" value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">—</option>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));

import { POSConfigPanel } from "./POSConfigPanel";

function renderuj() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <POSConfigPanel />
    </QueryClientProvider>,
  );
}

async function poleWitryny(): Promise<HTMLInputElement> {
  return (await screen.findByLabelText("Witryna (miejsca)")) as HTMLInputElement;
}

async function wybierzPunkt(nazwa: string) {
  const lista = await screen.findByRole("combobox", { name: "Punkt POS" });
  const opcja = screen.getByRole("option", { name: nazwa }) as HTMLOptionElement;
  fireEvent.change(lista, { target: { value: opcja.value } });
  await screen.findByText(`Pojemność punktu — ${nazwa}`);
}

beforeEach(() => {
  baza.punkty = [
    { id: "pa", name: "Punkt A", type: "pos", has_display_case: true, has_pos_freezer: true, display_capacity: 10, freezer_capacity: 4 },
    { id: "pb", name: "Punkt B", type: "pos", has_display_case: true, has_pos_freezer: true, display_capacity: 20, freezer_capacity: 6 },
  ];
  baza.zapisy = [];
  baza.bladZapisu = null;
  baza.toast.mockReset();
});

describe("W-74: pojemność punktu w Konfig. POS (/admin?widok=konfiguracja_pos)", () => {
  test("W-74/K1: wybór A, potem B → pole pokazuje 20, a A i B bez zmian (brak zapisu)", async () => {
    renderuj();
    await wybierzPunkt("Punkt A");
    expect((await poleWitryny()).value).toBe("10");

    await wybierzPunkt("Punkt B");
    const pole = await poleWitryny();
    expect(pole.value).toBe("20");

    // Wyjście z pola po zmianie punktu nie zapisuje wartości poprzedniego punktu.
    fireEvent.focus(pole);
    fireEvent.blur(pole);
    await new Promise((r) => setTimeout(r, 0));
    expect(baza.zapisy).toEqual([]);
    expect(baza.punkty.map((p) => [p.id, p.display_capacity, p.freezer_capacity])).toEqual([
      ["pa", 10, 4],
      ["pb", 20, 6],
    ]);
  });

  test("W-74/K2: przy wybranym B wpisanie 25 i wyjście z pola zapisuje tylko B; A bez zmian", async () => {
    renderuj();
    await wybierzPunkt("Punkt A");
    await wybierzPunkt("Punkt B");
    const pole = await poleWitryny();

    fireEvent.change(pole, { target: { value: "25" } });
    fireEvent.blur(pole);

    await waitFor(() => expect(baza.toast).toHaveBeenCalledWith({ title: "Zapisano pojemność" }));
    expect(baza.zapisy).toEqual([{ id: "pb", zmiany: { display_capacity: 25, freezer_capacity: 6 } }]);
    expect(baza.punkty.find((p) => p.id === "pa")).toMatchObject({ display_capacity: 10, freezer_capacity: 4 });
    expect(baza.punkty.find((p) => p.id === "pb")).toMatchObject({ display_capacity: 25, freezer_capacity: 6 });
    await waitFor(() => expect(screen.getByText("Razem: 31 miejsc")).toBeInTheDocument());
  });

  test("W-74/K3: wyjście z pola bez zmiany wartości nie zapisuje", async () => {
    renderuj();
    const pole = await poleWitryny();
    expect(pole.value).toBe("10");

    fireEvent.change(pole, { target: { value: "10" } });
    fireEvent.blur(pole);
    await new Promise((r) => setTimeout(r, 0));

    expect(baza.zapisy).toEqual([]);
    expect(baza.toast).not.toHaveBeenCalled();
  });

  test("W-74, błąd po naszej stronie: zapis się nie udał → komunikat błędu jak dziś i pole wraca do zapisanej wartości", async () => {
    baza.bladZapisu = { message: "brak połączenia" };
    renderuj();
    const pole = await poleWitryny();

    fireEvent.change(pole, { target: { value: "15" } });
    fireEvent.blur(pole);

    await waitFor(() =>
      expect(baza.toast).toHaveBeenCalledWith({ title: "Błąd", description: "brak połączenia", variant: "destructive" }),
    );
    await waitFor(() => expect(pole.value).toBe("10"));
  });

  test("W-74/K4: etykieta „Witryna (miejsca)” jest powiązana z polem (getByLabelText)", async () => {
    renderuj();
    const pole = await poleWitryny();

    expect(pole.tagName).toBe("INPUT");
    expect(pole).toHaveAttribute("type", "number");
    expect(screen.getByLabelText("Szafa (miejsca)")).toHaveValue(4);
  });
});
