// Układy design v2: boczne menu, układ biurowy, układ dotykowy, duży licznik
// (issue #116, T32; W-62/K2; ADR-032 pkt 6). Szerokość okna przez atrapę window.matchMedia.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useState, type ReactNode } from "react";
import { ShoppingCart } from "lucide-react";

// Kanał na żywo z DashboardLayout (#149) sprawdza src/components/DashboardLayout.test.tsx.
vi.mock("@/hooks/useOdswiezanieNaZywo", () => ({ useOdswiezanieNaZywo: () => {} }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u", email: "u@example.com", name: "Użytkownik Testowy", role: "admin" },
    isLoading: false,
    logout: vi.fn(),
  }),
}));

import { widokiPanelu } from "@/lib/widoki";
import { MenuBoczne } from "./MenuBoczne";
import { UkladBiurowy } from "./UkladBiurowy";
import { UkladDotykowy } from "./UkladDotykowy";
import { DuzyLicznik } from "./DuzyLicznik";
import { KartaZadania } from "./KartaZadania";

const oryginalneMatchMedia = window.matchMedia;

/** Bieżąca szerokość atrapy i słuchacze `change` zarejestrowane przez useZapytanieMedialne. */
const okno = { szerokosc: 1280, sluchacze: new Set<() => void>() };

/** Atrapa matchMedia dla okna o szerokości `px` (obsługuje min-width i max-width, zdarzenie change). */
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

/** Zmiana szerokości okna w trakcie testu (obrót tabletu, zmiana rozmiaru okna). */
function zmienSzerokosc(px: number) {
  okno.szerokosc = px;
  act(() => {
    for (const f of [...okno.sluchacze]) f();
  });
}

/** Treść panelu ze stanem (np. niezapisany formularz), który ginie przy odmontowaniu. */
function TrescZeStanem() {
  const [ile, ustawIle] = useState(0);
  return (
    <button type="button" data-testid="tresc" onClick={() => ustawIle(ile + 1)}>
      Kliknięcia: {ile}
    </button>
  );
}

function zRouterem(ui: ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

/** Klucze [data-widok] w kolejności dokumentu. */
function kluczeNawigacji(korzen: HTMLElement = document.body): string[] {
  return [...korzen.querySelectorAll("[data-widok]")].map((el) => el.getAttribute("data-widok") ?? "");
}

afterEach(() => {
  window.matchMedia = oryginalneMatchMedia;
  okno.sluchacze.clear();
});

describe("MenuBoczne (W-62/K2)", () => {
  const widoki = widokiPanelu("produkcja");

  // T58 (#205): + grupa „Pomoc” z „Instrukcją” na końcu (oczekiwanie zmienione z 3 grup).
  test("menu z 3 grupami, grupą „Pomoc” i licznikiem: grupy i pozycje w kolejności z rejestru", () => {
    render(
      <MenuBoczne
        widoki={widoki}
        aktywny="produkcja.mroznia"
        onWybierz={() => {}}
        liczniki={{ "produkcja.zasilenie": 3, "produkcja.smaki": 0 }}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Menu panelu" });
    expect(within(nav).getAllByRole("heading").map((h) => h.textContent)).toEqual(["Produkcja", "Katalog", "Historia", "Pomoc"]);
    expect(kluczeNawigacji(nav)).toEqual(widoki.map((w) => w.klucz));
    const etykiety = within(nav).getAllByRole("button").map((b) => b.getAttribute("data-etykieta"));
    expect(etykiety).toEqual(["Zasilenie", "Mroźnia", "Smaki", "Historia partii", "Instrukcja"]);
  });

  test("aktywna pozycja ma aria-current=\"page\", pozostałe nie", () => {
    render(<MenuBoczne widoki={widoki} aktywny="produkcja.mroznia" onWybierz={() => {}} />);
    const aktywne = document.querySelectorAll('[aria-current="page"]');
    expect(aktywne).toHaveLength(1);
    expect(aktywne[0].getAttribute("data-widok")).toBe("produkcja.mroznia");
  });

  test("licznik większy od zera widoczny, licznik 0 pominięty", () => {
    render(
      <MenuBoczne
        widoki={widoki}
        aktywny="produkcja.mroznia"
        onWybierz={() => {}}
        liczniki={{ "produkcja.zasilenie": 3, "produkcja.smaki": 0 }}
      />,
    );
    const zasilenie = document.querySelector('[data-widok="produkcja.zasilenie"]') as HTMLElement;
    const smaki = document.querySelector('[data-widok="produkcja.smaki"]') as HTMLElement;
    expect(within(zasilenie).getByText("3")).toBeInTheDocument();
    expect(zasilenie).toHaveAccessibleName("Zasilenie, 3");
    expect(within(smaki).queryByText("0")).toBeNull();
    expect(smaki).toHaveAccessibleName("Smaki");
  });

  test("kliknięcie pozycji wybiera jej klucz", () => {
    const onWybierz = vi.fn();
    render(<MenuBoczne widoki={widoki} aktywny="produkcja.zasilenie" onWybierz={onWybierz} />);
    fireEvent.click(screen.getByRole("button", { name: "Smaki" }));
    expect(onWybierz).toHaveBeenCalledWith("produkcja.smaki");
  });
});

describe("UkladBiurowy (ADR-032 pkt 6)", () => {
  const widoki = widokiPanelu("magazyn");

  test("od 1024 px boczne menu widoczne, bez przycisku „Menu”, nagłówek jak dziś", () => {
    ustawSzerokosc(1280);
    zRouterem(
      <UkladBiurowy widoki={widoki} aktywny="magazyn.stan" onWybierz={() => {}}>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    expect(screen.getByRole("navigation", { name: "Menu panelu" })).toBeInTheDocument();
    expect(kluczeNawigacji()).toEqual(widoki.map((w) => w.klucz));
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
    expect(screen.getByText("LODOWATO")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Wyloguj/ })).toBeInTheDocument();
    expect(screen.getByText("Treść")).toBeInTheDocument();
    expect(document.querySelector('[data-uklad="biurowy"]')).not.toBeNull();
  });

  test("poniżej 1024 px przycisk „Menu” z etykietą otwiera listę od dołu; wybór zamyka listę", () => {
    ustawSzerokosc(390);
    const onWybierz = vi.fn();
    zRouterem(
      <UkladBiurowy widoki={widoki} aktywny="magazyn.stan" onWybierz={onWybierz}>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    expect(kluczeNawigacji()).toEqual([]);
    const menu = screen.getByRole("button", { name: "Menu" });
    expect(menu).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(menu);
    const lista = screen.getByRole("dialog", { name: "Menu" });
    expect(kluczeNawigacji(lista)).toEqual(widoki.map((w) => w.klucz));
    fireEvent.click(within(lista).getByRole("button", { name: "Straty" }));
    expect(onWybierz).toHaveBeenCalledWith("magazyn.straty");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  // T58 (#205, ADR-037 pkt 3): 7 widoków logistyki z „Instrukcją” → w pasku 4 widoki i „Więcej”
  // (oczekiwanie zmienione z „wszystkie widoki w pasku”).
  test("wariant pasekNaTelefonie: do 767 px dolny pasek z pozycjami menu, bez przycisku „Menu”", () => {
    ustawSzerokosc(390);
    const logistyka = widokiPanelu("logistyka");
    zRouterem(
      <UkladBiurowy widoki={logistyka} aktywny="logistyka.trasy" onWybierz={() => {}} pasekNaTelefonie>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Menu panelu" });
    expect(kluczeNawigacji(pasek)).toEqual(logistyka.slice(0, 4).map((w) => w.klucz));
    expect(within(pasek).getAllByRole("button")[4]).toHaveAccessibleName("Więcej");
    expect(within(pasek).getByRole("button", { name: "Trasy" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
  });

  test("pasek UkladBiurowy z ponad 5 pozycjami (ADR-037 pkt 3): „Więcej” otwiera listę reszty widoków, wybór zamyka listę, aktywny widok z listy zaznacza „Więcej”", () => {
    ustawSzerokosc(390);
    const logistyka = widokiPanelu("logistyka");
    const onWybierz = vi.fn();
    const { rerender } = zRouterem(
      <UkladBiurowy widoki={logistyka} aktywny="logistyka.pulpit" onWybierz={onWybierz} pasekNaTelefonie>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Menu panelu" });
    expect(within(pasek).getAllByRole("button")).toHaveLength(5);
    const wiecej = screen.getByRole("button", { name: "Więcej" });
    expect(wiecej).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(wiecej);
    const lista = screen.getByRole("dialog", { name: "Więcej" });
    expect(kluczeNawigacji(lista)).toEqual(["logistyka.zwroty", "logistyka.mroznia", "logistyka.instrukcja"]);
    const wszystkie = kluczeNawigacji();
    expect(new Set(wszystkie).size).toBe(wszystkie.length);
    expect(wszystkie).toHaveLength(7);
    fireEvent.click(lista.querySelector('[data-widok="logistyka.instrukcja"]') as HTMLElement);
    expect(onWybierz).toHaveBeenCalledWith("logistyka.instrukcja");
    expect(screen.queryByRole("dialog")).toBeNull();

    rerender(
      <MemoryRouter>
        <UkladBiurowy widoki={logistyka} aktywny="logistyka.instrukcja" onWybierz={onWybierz} pasekNaTelefonie>
          <p>Treść</p>
        </UkladBiurowy>
      </MemoryRouter>,
    );
    expect(screen.getByRole("button", { name: "Więcej" })).toHaveAttribute("aria-current", "page");
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  test("arkusz „Więcej” paska znika po przejściu na szerszy ekran i nie otwiera się sam po powrocie", () => {
    ustawSzerokosc(390);
    zRouterem(
      <UkladBiurowy widoki={widokiPanelu("logistyka")} aktywny="logistyka.pulpit" onWybierz={() => {}} pasekNaTelefonie>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Więcej" }));
    expect(screen.getByRole("dialog", { name: "Więcej" })).toBeInTheDocument();
    zmienSzerokosc(1280);
    expect(screen.queryByRole("dialog")).toBeNull();
    zmienSzerokosc(390);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Więcej" })).toHaveAttribute("aria-expanded", "false");
  });

  test("zmiana szerokości przez progi 1024 px i 768 px nie odmontowuje treści panelu (stan zostaje)", () => {
    ustawSzerokosc(390);
    zRouterem(
      <UkladBiurowy widoki={widokiPanelu("logistyka")} aktywny="logistyka.pulpit" onWybierz={() => {}} pasekNaTelefonie>
        <TrescZeStanem />
      </UkladBiurowy>,
    );
    const tresc = screen.getByTestId("tresc");
    fireEvent.click(tresc);
    fireEvent.click(tresc);
    expect(tresc).toHaveTextContent("Kliknięcia: 2");

    for (const [px, nawigacja] of [
      [1280, "boczne menu"],
      [800, "przycisk Menu"],
      [390, "dolny pasek"],
      [1024, "boczne menu"],
    ] as const) {
      zmienSzerokosc(px);
      if (nawigacja === "przycisk Menu") expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument();
      else expect(screen.getByRole("navigation", { name: "Menu panelu" })).toBeInTheDocument();
      expect(screen.getByTestId("tresc"), `${px} px`).toBe(tresc);
      expect(tresc).toHaveTextContent("Kliknięcia: 2");
    }
  });

  test("wariant pasekNaTelefonie od 768 px do 1023 px: przycisk „Menu”", () => {
    ustawSzerokosc(800);
    zRouterem(
      <UkladBiurowy widoki={widokiPanelu("logistyka")} aktywny="logistyka.pulpit" onWybierz={() => {}} pasekNaTelefonie>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument();
  });
});

describe("UkladDotykowy (ADR-032 pkt 6, W-67, W-68)", () => {
  const pos = widokiPanelu("pos");

  beforeEach(() => ustawSzerokosc(390));

  // T58 (#205): 8 widoków przy domyślnym limicie 5: 4 widoki i „Więcej”. Mechanizm „Więcej” układu; od T74
  // (#255) panel punktu podaje limit 8 i nie ma „Więcej” (test „T74” niżej i PanelPunktu.test.tsx).
  test("8 widoków przy domyślnym limicie 5: w pasku 4 widoki i „Więcej”", () => {
    zRouterem(
      <UkladDotykowy widoki={pos} aktywny="pos.start" onWybierz={() => {}}>
        <p>Treść</p>
      </UkladDotykowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
    expect(kluczeNawigacji(pasek)).toEqual(["pos.start", "pos.stan", "pos.inwentaryzacja", "pos.dostawy"]);
    const przyciski = within(pasek).getAllByRole("button");
    expect(przyciski).toHaveLength(5);
    expect(przyciski[4]).toHaveAccessibleName("Więcej");
    expect(przyciski[0]).toHaveAttribute("aria-current", "page");
    expect(document.querySelector('[data-uklad="dotykowy"]')).not.toBeNull();
  });

  test("„Więcej” otwiera listę z pozostałymi widokami; [data-widok=\"pos.braki\"] otwiera ten widok", () => {
    const onWybierz = vi.fn();
    const { rerender } = zRouterem(
      <UkladDotykowy widoki={pos} aktywny="pos.start" onWybierz={onWybierz}>
        <p>Treść</p>
      </UkladDotykowy>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Więcej" }));
    const lista = screen.getByRole("dialog", { name: "Więcej" });
    // T58 (#205): lista „Więcej” kończy się „Instrukcją” (8 widoków zamiast 7).
    expect(kluczeNawigacji(lista)).toEqual(["pos.braki", "pos.magazyn_suchy", "pos.historia", "pos.instrukcja"]);
    const wszystkie = kluczeNawigacji();
    expect(new Set(wszystkie).size).toBe(wszystkie.length);
    expect(wszystkie).toHaveLength(8);

    fireEvent.click(lista.querySelector('[data-widok="pos.braki"]') as HTMLElement);
    expect(onWybierz).toHaveBeenCalledWith("pos.braki");
    expect(screen.queryByRole("dialog")).toBeNull();

    rerender(
      <MemoryRouter>
        <UkladDotykowy widoki={pos} aktywny="pos.braki" onWybierz={onWybierz}>
          <p>Treść</p>
        </UkladDotykowy>
      </MemoryRouter>,
    );
    expect(screen.getByRole("button", { name: "Więcej" })).toHaveAttribute("aria-current", "page");
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  // T58 (#205): reguła paska sprawdzana na 4 widokach matrycy B2B (bez „Instrukcji”), jak przed T58.
  test("bez widoków poza paskiem nie ma „Więcej”; pozycja pomocnicza ma data-pozycja i liczy się do 5 pozycji", () => {
    const b2b = widokiPanelu("b2b").filter((w) => !w.pozaMatryca);
    const onKoszyk = vi.fn();
    zRouterem(
      <UkladDotykowy
        widoki={b2b}
        aktywny="b2b.katalog"
        onWybierz={() => {}}
        pozycjePomocnicze={[
          { nazwa: "koszyk", etykieta: "Koszyk", ikona: ShoppingCart, po: "b2b.katalog", licznik: 3, onClick: onKoszyk },
        ]}
      >
        <p>Treść</p>
      </UkladDotykowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
    expect(within(pasek).getAllByRole("button").map((b) => b.getAttribute("data-etykieta"))).toEqual([
      "Start",
      "Katalog",
      "Koszyk",
      "Zamówienia",
      "Dostawy",
    ]);
    expect(screen.queryByRole("button", { name: "Więcej" })).toBeNull();
    expect(document.querySelectorAll('[data-widok="b2b.katalog"]')).toHaveLength(1);
    const koszyk = pasek.querySelector('[data-pozycja="koszyk"]') as HTMLElement;
    expect(koszyk).not.toHaveAttribute("data-widok");
    fireEvent.click(koszyk);
    expect(onKoszyk).toHaveBeenCalled();
  });

  test("pozycja pomocnicza przy 4 widokach i 2 pomocniczych przesuwa ostatni widok do „Więcej”", () => {
    const b2b = widokiPanelu("b2b").filter((w) => !w.pozaMatryca);
    zRouterem(
      <UkladDotykowy
        widoki={b2b}
        aktywny="b2b.start"
        onWybierz={() => {}}
        pozycjePomocnicze={[
          { nazwa: "koszyk", etykieta: "Koszyk", ikona: ShoppingCart, po: "b2b.katalog", onClick: () => {} },
          { nazwa: "inna", etykieta: "Inna", ikona: ShoppingCart, onClick: () => {} },
        ]}
      >
        <p>Treść</p>
      </UkladDotykowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
    expect(within(pasek).getAllByRole("button")).toHaveLength(5);
    expect(kluczeNawigacji(pasek)).toEqual(["b2b.start", "b2b.katalog", "b2b.zamowienia"]);
    fireEvent.click(screen.getByRole("button", { name: "Więcej" }));
    const lista = screen.getByRole("dialog", { name: "Więcej" });
    expect(kluczeNawigacji(lista)).toEqual(["b2b.dostawy"]);
    expect(lista.querySelector('[data-pozycja="inna"]')).not.toBeNull();
  });
});

/**
 * Ostatnia pozycja nawigacji (PozycjaMenu, [data-etykieta]) w kontenerze: klucz widoku albo etykieta
 * pozycji bez klucza (np. „Więcej”); przycisk zamknięcia arkusza nie jest pozycją.
 */
function ostatniaPozycja(korzen: HTMLElement): string {
  const pozycje = [...korzen.querySelectorAll("[data-etykieta]")];
  const ostatni = pozycje[pozycje.length - 1];
  return ostatni.getAttribute("data-widok") ?? ostatni.getAttribute("data-etykieta") ?? "";
}

describe("W-82/K1: „Instrukcja” ostatnią pozycją w każdym wariancie nawigacji (ADR-037 pkt 2, 3)", () => {
  const BIUROWE = ["admin", "produkcja", "magazyn", "logistyka"] as const;

  test.each(BIUROWE)("menu boczne 1280 px, panel %s: „Instrukcja” ostatnia, w grupie „Pomoc” na końcu", (panel) => {
    ustawSzerokosc(1280);
    zRouterem(
      <UkladBiurowy widoki={widokiPanelu(panel)} aktywny={widokiPanelu(panel)[0].klucz} onWybierz={() => {}} pasekNaTelefonie={panel === "logistyka"}>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    const nav = screen.getByRole("navigation", { name: "Menu panelu" });
    expect(ostatniaPozycja(nav)).toBe(`${panel}.instrukcja`);
    const naglowki = within(nav).getAllByRole("heading").map((h) => h.textContent);
    expect(naglowki[naglowki.length - 1]).toBe("Pomoc");
    expect(within(nav).getByRole("button", { name: "Instrukcja" })).toBeInTheDocument();
  });

  test.each(BIUROWE)("arkusz „Menu” 900 px, panel %s: „Instrukcja” ostatnia na liście", (panel) => {
    ustawSzerokosc(900);
    zRouterem(
      <UkladBiurowy widoki={widokiPanelu(panel)} aktywny={widokiPanelu(panel)[0].klucz} onWybierz={() => {}} pasekNaTelefonie={panel === "logistyka"}>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(ostatniaPozycja(screen.getByRole("dialog", { name: "Menu" }))).toBe(`${panel}.instrukcja`);
  });

  test("arkusz „Menu” na telefonie (admin, produkcja, magazyn bez paska): „Instrukcja” ostatnia", () => {
    ustawSzerokosc(390);
    zRouterem(
      <UkladBiurowy widoki={widokiPanelu("admin")} aktywny="admin.pulpit" onWybierz={() => {}}>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(ostatniaPozycja(screen.getByRole("dialog", { name: "Menu" }))).toBe("admin.instrukcja");
  });

  test("pasek logistyki 390 px (7 widoków): 4 pozycje i „Więcej”, „Instrukcja” ostatnia na liście „Więcej”", () => {
    ustawSzerokosc(390);
    zRouterem(
      <UkladBiurowy widoki={widokiPanelu("logistyka")} aktywny="logistyka.pulpit" onWybierz={() => {}} pasekNaTelefonie>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Menu panelu" });
    expect(within(pasek).getAllByRole("button")).toHaveLength(5);
    expect(ostatniaPozycja(pasek)).toBe("Więcej");
    fireEvent.click(screen.getByRole("button", { name: "Więcej" }));
    expect(ostatniaPozycja(screen.getByRole("dialog", { name: "Więcej" }))).toBe("logistyka.instrukcja");
  });

  test("pasek kierowcy 390 px z 3 widokami z matrycy: bez „Więcej”, „Instrukcja” ostatnia pozycja paska", () => {
    ustawSzerokosc(390);
    const kierowca = widokiPanelu("logistyka").filter((w) => ["auto", "trasy", "zwroty", "instrukcja"].includes(w.zakladka));
    zRouterem(
      <UkladBiurowy widoki={kierowca} aktywny="logistyka.trasy" onWybierz={() => {}} pasekNaTelefonie>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Menu panelu" });
    expect(within(pasek).getAllByRole("button")).toHaveLength(4);
    expect(screen.queryByRole("button", { name: "Więcej" })).toBeNull();
    expect(ostatniaPozycja(pasek)).toBe("logistyka.instrukcja");
  });

  // T74 (#255): punkt sprzedaży z limitem równym liczbie widoków; „Instrukcja” ostatnia pozycja paska i szyny
  // (było: ostatnia na liście „Więcej”).
  test.each([390, 900])("punkt sprzedaży %i px: „Instrukcja” ostatnia pozycja paska lub szyny, bez „Więcej”", (px) => {
    ustawSzerokosc(px);
    zRouterem(
      <UkladDotykowy widoki={widokiPanelu("pos")} aktywny="pos.start" onWybierz={() => {}} limitPozycji={8}>
        <p>Treść</p>
      </UkladDotykowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
    expect(ostatniaPozycja(pasek)).toBe("pos.instrukcja");
    expect(screen.queryByRole("button", { name: "Więcej" })).toBeNull();
  });

  test.each([390, 900])("klient B2B %i px bez koszyka (5 pozycji): „Instrukcja” ostatnia pozycja paska lub szyny", (px) => {
    ustawSzerokosc(px);
    zRouterem(
      <UkladDotykowy widoki={widokiPanelu("b2b")} aktywny="b2b.start" onWybierz={() => {}}>
        <p>Treść</p>
      </UkladDotykowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
    expect(screen.queryByRole("button", { name: "Więcej" })).toBeNull();
    expect(ostatniaPozycja(pasek)).toBe("b2b.instrukcja");
  });

  test.each([390, 900])("klient B2B %i px z koszykiem (6 pozycji): „Instrukcja” ostatnia na liście „Więcej”", (px) => {
    ustawSzerokosc(px);
    zRouterem(
      <UkladDotykowy
        widoki={widokiPanelu("b2b")}
        aktywny="b2b.katalog"
        onWybierz={() => {}}
        pozycjePomocnicze={[{ nazwa: "koszyk", etykieta: "Koszyk", ikona: ShoppingCart, po: "b2b.katalog", onClick: () => {} }]}
      >
        <p>Treść</p>
      </UkladDotykowy>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Więcej" }));
    expect(ostatniaPozycja(screen.getByRole("dialog", { name: "Więcej" }))).toBe("b2b.instrukcja");
  });
});

describe("W-91: limit pozycji paska układu dotykowego (ADR-042 pkt 1)", () => {
  const KOSZYK = { nazwa: "koszyk", etykieta: "Koszyk", ikona: ShoppingCart, po: "b2b.katalog", onClick: () => {} };

  test.each([360, 390, 768, 1280])(
    "W-91/K1: klient B2B %i px z limitem 6: sześć pozycji w kolejności z R2, bez „Więcej” i bez listy",
    (px) => {
      ustawSzerokosc(px);
      zRouterem(
        <UkladDotykowy widoki={widokiPanelu("b2b")} aktywny="b2b.start" onWybierz={() => {}} pozycjePomocnicze={[KOSZYK]} limitPozycji={6}>
          <p>Treść</p>
        </UkladDotykowy>,
      );
      const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
      expect(within(pasek).getAllByRole("button").map((b) => b.getAttribute("data-etykieta"))).toEqual([
        "Start",
        "Katalog",
        "Koszyk",
        "Zamówienia",
        "Dostawy",
        "Instrukcja",
      ]);
      expect(screen.queryByRole("button", { name: "Więcej" })).toBeNull();
      expect(screen.queryByRole("dialog")).toBeNull();
    },
  );

  test("W-91/K2: „Dostawy” w pasku z limitem 6 wybiera b2b.dostawy jednym kliknięciem", () => {
    ustawSzerokosc(390);
    const onWybierz = vi.fn();
    zRouterem(
      <UkladDotykowy widoki={widokiPanelu("b2b")} aktywny="b2b.start" onWybierz={onWybierz} pozycjePomocnicze={[KOSZYK]} limitPozycji={6}>
        <p>Treść</p>
      </UkladDotykowy>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Dostawy" }));
    expect(onWybierz).toHaveBeenCalledWith("b2b.dostawy");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  // T74 (#255, decyzja właściciela 2026-12-21): zmienia W-91 R5 i K3 („POS z »Więcej« jak dziś”).
  test.each([360, 390, 768, 1280])(
    "T74: punkt sprzedaży %i px z limitem 8: osiem pozycji w kolejności z widoki.ts, bez „Więcej” i bez listy",
    (px) => {
      ustawSzerokosc(px);
      zRouterem(
        <UkladDotykowy widoki={widokiPanelu("pos")} aktywny="pos.start" onWybierz={() => {}} limitPozycji={8}>
          <p>Treść</p>
        </UkladDotykowy>,
      );
      const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
      expect(within(pasek).getAllByRole("button").map((b) => b.getAttribute("data-etykieta"))).toEqual([
        "Start",
        "Stan",
        "Inwentaryzacja",
        "Dostawy",
        "Zgłoś brak",
        "Magazyn suchy",
        "Historia",
        "Instrukcja",
      ]);
      expect(screen.queryByRole("button", { name: "Więcej" })).toBeNull();
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(pasek).toHaveAttribute("data-zawijanie");
    },
  );

  test("T74: „Historia” w pasku punktu z limitem 8 wybiera pos.historia jednym kliknięciem", () => {
    ustawSzerokosc(390);
    const onWybierz = vi.fn();
    zRouterem(
      <UkladDotykowy widoki={widokiPanelu("pos")} aktywny="pos.start" onWybierz={onWybierz} limitPozycji={8}>
        <p>Treść</p>
      </UkladDotykowy>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Historia" }));
    expect(onWybierz).toHaveBeenCalledWith("pos.historia");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

/** Napis pozycji paska: ostatni <span> przycisku (PozycjaMenu, wariant „pasek”). */
function napisPozycji(przycisk: HTMLElement): HTMLElement {
  return przycisk.lastElementChild as HTMLElement;
}

describe("T74: napisy paska i szyny układu dotykowego (W-91 R3, uwaga T-245)", () => {
  const KOSZYK = { nazwa: "koszyk", etykieta: "Koszyk", ikona: ShoppingCart, po: "b2b.katalog", onClick: () => {} };
  const ZAKAZANE = [/\btruncate\b/, /overflow-wrap:anywhere/, /break-all/, /hyphens-auto/, /text-ellipsis/];

  test.each([
    ["punkt sprzedaży (8 pozycji)", () => <UkladDotykowy widoki={widokiPanelu("pos")} aktywny="pos.start" onWybierz={() => {}} limitPozycji={8}><p>Treść</p></UkladDotykowy>],
    ["klient B2B (6 pozycji)", () => <UkladDotykowy widoki={widokiPanelu("b2b")} aktywny="b2b.start" onWybierz={() => {}} pozycjePomocnicze={[KOSZYK]} limitPozycji={6}><p>Treść</p></UkladDotykowy>],
    ["domyślny limit z „Więcej” (5 pozycji)", () => <UkladDotykowy widoki={widokiPanelu("pos")} aktywny="pos.start" onWybierz={() => {}}><p>Treść</p></UkladDotykowy>],
  ])("%s: napis bez ucinania, łamany tylko między wyrazami albo w miejscu miękkiego łącznika", (_nazwa, uklad) => {
    ustawSzerokosc(360);
    zRouterem(uklad());
    const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
    expect(pasek.className).not.toMatch(/overflow-wrap:anywhere|hyphens-auto/);
    for (const przycisk of within(pasek).getAllByRole("button")) {
      const napis = napisPozycji(przycisk);
      for (const zakaz of ZAKAZANE) expect(napis.className, `${przycisk.dataset.etykieta}: ${zakaz}`).not.toMatch(zakaz);
      expect(napis.className).toMatch(/\bwhitespace-normal\b/);
      expect(napis.className).toMatch(/\[overflow-wrap:normal\]/);
      expect(napis.className).toMatch(/\[word-break:normal\]/);
      expect(napis.className).toMatch(/\bhyphens-manual\b/);
      expect(napis.className).toMatch(/\btext-center\b/);
      // Bez miękkich łączników napis jest dokładnie etykietą (pełny napis, bez skrótów).
      expect(napis.textContent?.replace(/\u00AD/g, "")).toBe(przycisk.dataset.etykieta);
    }
  });

  test("długie słowa mają miękki łącznik w ustalonym miejscu, a nazwa dostępna zostaje bez łącznika", () => {
    ustawSzerokosc(360);
    zRouterem(
      <UkladDotykowy widoki={widokiPanelu("pos")} aktywny="pos.start" onWybierz={() => {}} limitPozycji={8}>
        <p>Treść</p>
      </UkladDotykowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
    const napis = (klucz: string) => napisPozycji(pasek.querySelector(`[data-widok="${klucz}"]`) as HTMLElement).textContent;
    expect(napis("pos.inwentaryzacja")).toBe("Inwenta\u00ADryzacja");
    expect(napis("pos.instrukcja")).toBe("Instruk\u00ADcja");
    expect(napis("pos.magazyn_suchy")).toBe("Magazyn suchy");
    expect(within(pasek).getByRole("button", { name: "Inwentaryzacja" })).toHaveAttribute("data-etykieta", "Inwentaryzacja");
  });

  test("pasek z ponad 5 pozycjami: mniejszy napis (9,5 px, jedna grubość) bez wersalików na telefonie, od 768 px (szyna) jak dziś", () => {
    ustawSzerokosc(360);
    zRouterem(
      <UkladDotykowy widoki={widokiPanelu("pos")} aktywny="pos.start" onWybierz={() => {}} limitPozycji={8}>
        <p>Treść</p>
      </UkladDotykowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
    for (const przycisk of within(pasek).getAllByRole("button")) {
      const klasy = napisPozycji(przycisk).className.split(/\s+/);
      expect(klasy).toContain("text-[9.5px]");
      expect(klasy).not.toContain("uppercase");
      // Ta sama grubość dla aktywnej (Start) i zwykłej pozycji na telefonie: aktywna nie jest szersza.
      expect(klasy).toContain("font-semibold");
      expect(klasy).not.toContain("font-bold");
      expect(klasy).not.toContain("font-black");
      expect(klasy).toEqual(expect.arrayContaining(["md:text-[11px]", "md:uppercase"]));
      // Ikona mieści się w węższej pozycji (8 × 45 px przy 360 px).
      expect((przycisk.firstElementChild as HTMLElement).className).toMatch(/\bmax-w-full\b/);
    }
  });

  test("pasek z najwyżej 5 pozycjami: napis jak dziś (wersaliki 11 px), ale bez ucinania", () => {
    ustawSzerokosc(390);
    zRouterem(
      <UkladDotykowy widoki={widokiPanelu("pos")} aktywny="pos.start" onWybierz={() => {}}>
        <p>Treść</p>
      </UkladDotykowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
    expect(pasek).not.toHaveAttribute("data-zawijanie");
    for (const przycisk of within(pasek).getAllByRole("button")) {
      const klasy = napisPozycji(przycisk).className.split(/\s+/);
      expect(klasy).toEqual(expect.arrayContaining(["text-[11px]", "uppercase", "whitespace-normal"]));
      expect(klasy).not.toContain("truncate");
    }
  });

  test("limit 6 przy 7 pozycjach: 5 pozycji i „Więcej” z resztą", () => {
    ustawSzerokosc(390);
    zRouterem(
      <UkladDotykowy
        widoki={widokiPanelu("b2b")}
        aktywny="b2b.start"
        onWybierz={() => {}}
        pozycjePomocnicze={[KOSZYK, { nazwa: "inna", etykieta: "Inna", ikona: ShoppingCart, onClick: () => {} }]}
        limitPozycji={6}
      >
        <p>Treść</p>
      </UkladDotykowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Nawigacja panelu" });
    expect(within(pasek).getAllByRole("button")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Więcej" }));
    const lista = screen.getByRole("dialog", { name: "Więcej" });
    expect(kluczeNawigacji(lista)).toEqual(["b2b.instrukcja"]);
    expect(lista.querySelector('[data-pozycja="inna"]')).not.toBeNull();
  });
});

describe("DuzyLicznik (ADR-032 pkt 6)", () => {
  test("plus i minus z etykietami i celem co najmniej 48 px; granice min i max", () => {
    const onZmiana = vi.fn();
    render(<DuzyLicznik wartosc={0} onZmiana={onZmiana} max={2} etykieta="Wanilia" />);
    const minus = screen.getByRole("button", { name: "Zmniejsz: Wanilia" });
    const plus = screen.getByRole("button", { name: "Zwiększ: Wanilia" });
    for (const przycisk of [minus, plus]) {
      expect(przycisk.className).toMatch(/\bh-14\b/);
      expect(przycisk.className).toMatch(/\bw-14\b/);
    }
    expect(minus).toBeDisabled();
    fireEvent.click(plus);
    expect(onZmiana).toHaveBeenCalledWith(1);
  });
});

describe("KartaZadania", () => {
  test("bez spraw pokazuje „Wszystko zrobione. Nic nie czeka.”", () => {
    render(<KartaZadania pozycje={[]} />);
    expect(screen.getByText("Wszystko zrobione. Nic nie czeka.")).toBeInTheDocument();
  });
});
