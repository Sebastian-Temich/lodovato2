// Ekran „Uprawnienia” administratora (issue #125, T35; W-69 stany ekranu, R2–R6; ADR-031 pkt 3–6).
// Supabase to atrapa tego pliku: odczyt matrycy, wersji i historii oraz funkcja zapisu. Przejście od
// /admin → System → „Uprawnienia” na bazie: e2e/admin/W-69-uprawnienia.spec.ts (CI).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

type Wynik = { data: unknown; error: { code?: string; message: string } | null };

const baza = vi.hoisted(() => ({
  wiersze: [] as { widok: string; rola: string; dozwolony: boolean }[],
  wersja: 0,
  historia: [] as Record<string, unknown>[],
  profile: [] as { user_id: string; name: string }[],
  /** Odczyt wersji: wynik albo obietnica bez końca (ładowanie). */
  odczyt: null as null | "blad" | "ladowanie",
  zapis: (async () => ({ data: null, error: null })) as (argumenty: unknown) => Promise<Wynik>,
  wywolaniaZapisu: [] as unknown[],
}));

vi.mock("@/integrations/supabase/client", () => {
  const wynik = (data: unknown): Promise<Wynik> => Promise.resolve({ data, error: null });
  return {
    supabase: {
      rpc: (funkcja: string, argumenty: unknown) => {
        if (funkcja === "wersja_uprawnien_widokow") {
          if (baza.odczyt === "ladowanie") return new Promise(() => undefined);
          if (baza.odczyt === "blad") {
            return Promise.resolve({ data: null, error: { code: "PGRST202", message: "brak funkcji" } });
          }
          return wynik(baza.wersja);
        }
        baza.wywolaniaZapisu.push(argumenty);
        return baza.zapis(argumenty);
      },
      from: (tabela: string) => {
        if (tabela === "uprawnienia_widokow") return { select: () => wynik(baza.wiersze) };
        if (tabela === "profiles") return { select: () => ({ in: () => wynik(baza.profile) }) };
        const zapytanie = { select: () => zapytanie, order: () => zapytanie, limit: () => wynik(baza.historia) };
        return zapytanie;
      },
    },
  };
});

import { AdminUprawnienia } from "@/components/admin/AdminUprawnienia";
import { WIDOKI, wMatrycy } from "@/lib/widoki";

// N17 (issue #242, W-89/K4): bez kolumny „Prezes”, 6 kolumn ról.
const ROLE_KOLUMN = ["Produkcja", "Magazyn", "Logistyka", "Kierowca", "Punkt sprzedaży", "Klient B2B"];
const KONFLIKT = "Uprawnienia zmienił w międzyczasie inny administrator. Odśwież i wprowadź zmiany ponownie.";
const BLAD_ZAPISU = "Nie udało się zapisać uprawnień. Spróbuj ponownie.";

/**
 * Pary z migracji n12 i n14 tak, jak zwraca je baza: 31 par rejestru i 43 pary roli ceo, które zostają w
 * bazie do kontrakcji (N17, ADR-041 pkt 4); wszystkie włączone (R5).
 */
function matrycaDomyslna() {
  // T58 (#205): widoki pozaMatryca („Instrukcja”) nie mają par w migracjach.
  const matryca = WIDOKI.filter(wMatrycy);
  return [
    ...matryca.flatMap((w) => w.role.map((rola) => ({ widok: w.klucz, rola: rola as string, dozwolony: true }))),
    ...matryca.map((w) => ({ widok: w.klucz, rola: "ceo", dozwolony: true })),
  ];
}

function renderuj() {
  const klient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={klient}>
      <AdminUprawnienia />
    </QueryClientProvider>,
  );
}

const przelacznik = (nazwa: string) => screen.getByRole("switch", { name: nazwa });

async function gotowy() {
  await screen.findByRole("table", { name: "Matryca uprawnień do widoków" });
}

beforeEach(() => {
  baza.wiersze = matrycaDomyslna();
  baza.wersja = 0;
  baza.historia = [];
  baza.profile = [];
  baza.odczyt = null;
  baza.wywolaniaZapisu = [];
  baza.zapis = async () => ({ data: { wersja: 1, zmienione: 1 }, error: null });
});

describe("W-69: tabela matrycy", { timeout: 20_000 }, () => {
  test("ładowanie → szkielet tabeli", () => {
    baza.odczyt = "ladowanie";
    renderuj();

    expect(screen.getByTestId("szkielet-uprawnien")).toBeInTheDocument();
    expect(screen.queryByRole("switch")).toBeNull();
  });

  test("błąd odczytu → „Nie udało się wczytać uprawnień.” bez tabeli i bez zapisu", async () => {
    baza.odczyt = "blad";
    renderuj();

    expect(await screen.findByText("Nie udało się wczytać uprawnień.")).toBeInTheDocument();
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByRole("button", { name: "Zapisz" })).toBeNull();
  });

  // T56 (#193, ADR-036 pkt 6): admin.mapa_punktow dodaje 1 widok i 1 dozwoloną parę (42→43, 73→74).
  test("kolumny ról R2, grupy paneli, 43 widoki; pola spoza R4 wyszarzone z podpowiedzią", async () => {
    renderuj();
    await gotowy();

    const tabela = screen.getByRole("table", { name: "Matryca uprawnień do widoków" });
    const kolumny = within(tabela.querySelector("thead") as HTMLElement)
      .getAllByRole("columnheader")
      .map((el) => el.textContent);
    expect(kolumny).toEqual(["Widok", ...ROLE_KOLUMN]);
    for (const panel of ["Administracja", "Produkcja", "Magazyn", "Logistyka", "Punkt sprzedaży", "Klient B2B"]) {
      expect(within(tabela).getAllByText(panel, { selector: "th" }).length).toBeGreaterThan(0);
    }
    expect(tabela.querySelectorAll("[data-widok-matrycy]")).toHaveLength(43);
    expect(tabela.querySelector('[data-widok-matrycy="admin.uprawnienia"]')).toBeNull();
    expect(screen.getAllByRole("switch")).toHaveLength(43 * 6);

    const dozwolony = przelacznik("Rola Magazyn, widok Straty");
    expect(dozwolony).toBeEnabled();
    expect(dozwolony).toBeChecked();

    const wyszarzony = przelacznik("Rola Magazyn, widok Zasilenie");
    expect(wyszarzony).toBeDisabled();
    expect(wyszarzony).toHaveAccessibleDescription("Ta rola nie ma dostępu do danych tego panelu");
    expect(screen.getAllByRole("switch").filter((s) => !(s as HTMLButtonElement).disabled)).toHaveLength(31);
  });

  // N17 (issue #242, W-89/K4, ADR-041 pkt 4): pary ceo w bazie nie dają kolumny ani przełączników.
  test("W-89/K4: bez kolumny „Prezes” i bez przełączników roli Prezes, mimo par ceo w bazie", async () => {
    renderuj();
    await gotowy();

    const tabela = screen.getByRole("table", { name: "Matryca uprawnień do widoków" });
    expect(within(tabela).queryByRole("columnheader", { name: "Prezes" })).toBeNull();
    expect(screen.queryAllByRole("switch", { name: /^Rola Prezes,/ })).toEqual([]);
    expect(screen.queryByText(/prezes/i)).toBeNull();
  });

  // T58 (#205, W-82/K5, R2; ADR-037 pkt 1): „Instrukcja” jest poza matrycą, liczby bez zmian.
  // N17 (#242): 31 edytowalnych par zamiast 74 (bez 43 par dawnej roli prezesa).
  test("W-82/K5: na ekranie „Uprawnienia” nie ma wierszy „Instrukcja” (*.instrukcja), 43 widoki i 31 par", async () => {
    renderuj();
    await gotowy();

    const tabela = screen.getByRole("table", { name: "Matryca uprawnień do widoków" });
    expect(tabela.querySelectorAll('[data-widok-matrycy$=".instrukcja"]')).toHaveLength(0);
    expect(within(tabela).queryByText("Instrukcja")).toBeNull();
    expect(screen.queryAllByRole("switch", { name: /widok Instrukcja$/ })).toEqual([]);
    expect(tabela.querySelectorAll("[data-widok-matrycy]")).toHaveLength(43);
    expect(screen.getAllByRole("switch").filter((s) => !(s as HTMLButtonElement).disabled)).toHaveLength(31);
  });

  test("pusta historia → „Brak zmian uprawnień.”", async () => {
    renderuj();
    await gotowy();

    expect(screen.getByText("Brak zmian uprawnień.")).toBeInTheDocument();
  });
});

// Tabela ma 294 przełączniki Radix: każde kliknięcie renderuje ją od nowa, więc dłuższy limit czasu.
describe("W-69: zmiany i zapis", { timeout: 20_000 }, () => {
  test("3 przełączenia → pasek „Niezapisane zmiany: 3” z „Zapisz” i „Anuluj”; Anuluj przywraca", async () => {
    renderuj();
    await gotowy();

    fireEvent.click(przelacznik("Rola Magazyn, widok Straty"));
    // N17 (#242, W-89/K4): zamiast pola Prezesa (kolumny już nie ma) pole Produkcji.
    fireEvent.click(przelacznik("Rola Produkcja, widok Smaki"));
    fireEvent.click(przelacznik("Rola Kierowca, widok Auto"));

    const pasek = screen.getByRole("region", { name: "Niezapisane zmiany" });
    expect(within(pasek).getByText("Niezapisane zmiany: 3")).toBeInTheDocument();
    expect(within(pasek).getByRole("button", { name: "Zapisz" })).toBeInTheDocument();
    expect(przelacznik("Rola Magazyn, widok Straty")).not.toBeChecked();

    fireEvent.click(within(pasek).getByRole("button", { name: "Anuluj" }));
    expect(screen.queryByRole("region", { name: "Niezapisane zmiany" })).toBeNull();
    expect(przelacznik("Rola Magazyn, widok Straty")).toBeChecked();
  });

  test("ponowne przełączenie pola do wartości z bazy zdejmuje je ze zmian", async () => {
    renderuj();
    await gotowy();

    fireEvent.click(przelacznik("Rola Magazyn, widok Straty"));
    fireEvent.click(przelacznik("Rola Magazyn, widok Straty"));

    expect(screen.queryByRole("region", { name: "Niezapisane zmiany" })).toBeNull();
  });

  test("zapis → funkcja bazy z wersją i zmianami, „Uprawnienia zapisane”, nowy wpis historii", async () => {
    baza.wersja = 7;
    baza.zapis = async () => {
      baza.wersja = 8;
      baza.wiersze = baza.wiersze.map((w) =>
        w.widok === "magazyn.straty" && w.rola === "warehouse" ? { ...w, dozwolony: false } : w,
      );
      baza.historia = [
        {
          id: 8,
          kiedy: "2026-12-09T09:30:00Z",
          kto: "a1",
          widok: "magazyn.straty",
          rola: "warehouse",
          stara: true,
          nowa: false,
        },
      ];
      baza.profile = [{ user_id: "a1", name: "Admin Testowy" }];
      return { data: { wersja: 8, zmienione: 1 }, error: null };
    };
    renderuj();
    await gotowy();

    fireEvent.click(przelacznik("Rola Magazyn, widok Straty"));
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    expect(await screen.findByText("Uprawnienia zapisane")).toBeInTheDocument();
    expect(baza.wywolaniaZapisu).toEqual([
      { _zmiany: [{ widok: "magazyn.straty", rola: "warehouse", dozwolony: false }], _wersja: 7 },
    ]);
    expect(screen.queryByRole("region", { name: "Niezapisane zmiany" })).toBeNull();

    const historia = await screen.findByRole("table", { name: "Historia zmian uprawnień" });
    const wiersz = within(historia).getAllByRole("row")[1];
    expect(within(wiersz).getByText("09.12.2026, 10:30")).toBeInTheDocument();
    expect(within(wiersz).getByText("Admin Testowy")).toBeInTheDocument();
    expect(within(wiersz).getByText("Magazyn · Straty")).toBeInTheDocument();
    expect(within(wiersz).getByText("Magazyn")).toBeInTheDocument();
    expect(within(wiersz).getByText("wyłączono")).toBeInTheDocument();
    expect(screen.queryByText("Brak zmian uprawnień.")).toBeNull();
    await waitFor(() => expect(przelacznik("Rola Magazyn, widok Straty")).not.toBeChecked());
  });

  test("w trakcie zapisu przycisk „ZAPISYWANIE...” jest zablokowany", async () => {
    baza.zapis = () => new Promise(() => undefined);
    renderuj();
    await gotowy();

    fireEvent.click(przelacznik("Rola Magazyn, widok Straty"));
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    const przycisk = await screen.findByRole("button", { name: "ZAPISYWANIE..." });
    expect(przycisk).toBeDisabled();
    expect(screen.getByRole("button", { name: "Anuluj" })).toBeDisabled();
    expect(baza.wywolaniaZapisu).toHaveLength(1);
  });

  test("KONFLIKT_WERSJI → komunikat o zmianie przez innego administratora, zmiany zostają", async () => {
    baza.zapis = async () => ({ data: null, error: { code: "P0001", message: "KONFLIKT_WERSJI" } });
    renderuj();
    await gotowy();

    fireEvent.click(przelacznik("Rola Magazyn, widok Straty"));
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(KONFLIKT);
    expect(screen.getByText("Niezapisane zmiany: 1")).toBeInTheDocument();
    expect(screen.queryByText("Uprawnienia zapisane")).toBeNull();
  });

  test("inny błąd zapisu → „Nie udało się zapisać uprawnień. Spróbuj ponownie.”, zmiany zostają na ekranie", async () => {
    baza.zapis = async () => ({ data: null, error: { code: "08006", message: "connection failure" } });
    renderuj();
    await gotowy();

    fireEvent.click(przelacznik("Rola Magazyn, widok Straty"));
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(BLAD_ZAPISU);
    expect(screen.getByText("Niezapisane zmiany: 1")).toBeInTheDocument();
    expect(przelacznik("Rola Magazyn, widok Straty")).not.toBeChecked();
  });
});

describe("W-69: ostrzeżenie, gdy roli nie zostaje żaden widok", { timeout: 20_000 }, () => {
  const WIDOKI_KIEROWCY = ["Pulpit (Logistyka)", "Kompletacja", "Auto", "Trasy (Logistyka)", "Zwroty i puste", "Stan mroźni"];

  test("wyłączenie Kierowcy wszystkich widoków → okno z „Zapisz” i „Wróć”; Wróć nie zapisuje, Zapisz zapisuje", async () => {
    renderuj();
    await gotowy();

    for (const widok of WIDOKI_KIEROWCY) fireEvent.click(przelacznik(`Rola Kierowca, widok ${widok}`));
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    const okno = await screen.findByRole("alertdialog");
    expect(okno).toHaveTextContent("Rola Kierowca nie będzie miała żadnego widoku. Zapisać mimo to?");
    fireEvent.click(within(okno).getByRole("button", { name: "Wróć" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(baza.wywolaniaZapisu).toHaveLength(0);
    expect(screen.getByText("Niezapisane zmiany: 6")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));
    fireEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Zapisz" }));

    expect(await screen.findByText("Uprawnienia zapisane")).toBeInTheDocument();
    expect(baza.wywolaniaZapisu).toHaveLength(1);
  });

  test("rola z pozostałym widokiem → zapis bez okna", async () => {
    renderuj();
    await gotowy();

    for (const widok of WIDOKI_KIEROWCY.slice(1)) fireEvent.click(przelacznik(`Rola Kierowca, widok ${widok}`));
    fireEvent.click(screen.getByRole("button", { name: "Zapisz" }));

    expect(await screen.findByText("Uprawnienia zapisane")).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
