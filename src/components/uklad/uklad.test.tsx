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

  test("menu z 3 grupami i licznikiem: grupy i pozycje w kolejności z rejestru", () => {
    render(
      <MenuBoczne
        widoki={widoki}
        aktywny="produkcja.mroznia"
        onWybierz={() => {}}
        liczniki={{ "produkcja.zasilenie": 3, "produkcja.smaki": 0 }}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Menu panelu" });
    expect(within(nav).getAllByRole("heading").map((h) => h.textContent)).toEqual(["Produkcja", "Katalog", "Historia"]);
    expect(kluczeNawigacji(nav)).toEqual(widoki.map((w) => w.klucz));
    const etykiety = within(nav).getAllByRole("button").map((b) => b.getAttribute("data-etykieta"));
    expect(etykiety).toEqual(["Zasilenie", "Mroźnia", "Smaki", "Historia partii"]);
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

  test("wariant pasekNaTelefonie: do 767 px dolny pasek z pozycjami menu, bez przycisku „Menu”", () => {
    ustawSzerokosc(390);
    const logistyka = widokiPanelu("logistyka");
    zRouterem(
      <UkladBiurowy widoki={logistyka} aktywny="logistyka.trasy" onWybierz={() => {}} pasekNaTelefonie>
        <p>Treść</p>
      </UkladBiurowy>,
    );
    const pasek = screen.getByRole("navigation", { name: "Menu panelu" });
    expect(kluczeNawigacji(pasek)).toEqual(logistyka.map((w) => w.klucz));
    expect(within(pasek).getByRole("button", { name: "Trasy" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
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

  test("7 widoków Punktu: w pasku 4 widoki i „Więcej”", () => {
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
    expect(kluczeNawigacji(lista)).toEqual(["pos.braki", "pos.magazyn_suchy", "pos.historia"]);
    const wszystkie = kluczeNawigacji();
    expect(new Set(wszystkie).size).toBe(wszystkie.length);
    expect(wszystkie).toHaveLength(7);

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

  test("bez widoków poza paskiem nie ma „Więcej”; pozycja pomocnicza ma data-pozycja i liczy się do 5 pozycji", () => {
    const b2b = widokiPanelu("b2b");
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
    const b2b = widokiPanelu("b2b");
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
