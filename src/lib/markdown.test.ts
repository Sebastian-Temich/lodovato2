// Wbudowany renderer Markdown instrukcji (issue #205, T58; ADR-038 pkt 3; W-82 stany „Częściowy sukces”).
import { describe, expect, test } from "vitest";
import { createElement } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { naglowki, renderujMarkdown, type OpcjeMarkdown } from "./markdown";

function pokaz(md: string, opcje?: OpcjeMarkdown) {
  return render(createElement("div", { "data-testid": "tresc" }, renderujMarkdown(md, opcje)));
}

const PRZYKLAD = [
  "# Instrukcja: Kierowca",
  "",
  "Wstęp z **pogrubieniem**, `kodem` i [odnośnikiem](https://example.com/strona).",
  "",
  "## Trasy {#logistyka-trasy}",
  "",
  "- pierwszy punkt",
  "- drugi punkt z [przejściem](#logistyka-auto)",
  "  dalej ten sam punkt",
  "",
  "1. Krok pierwszy",
  "2. Krok drugi",
  "",
  "![Widok Trasy na telefonie](zrzuty/logistyka/trasy-telefon.png)",
  "",
  "### Mapa trasy",
  "",
  "| Komunikat | Co zrobić |",
  "|---|---|",
  "| „Brak dostaw” | Zapytaj **Logistykę** |",
  "",
  "## Auto {#logistyka-auto}",
  "",
  "Tekst.",
].join("\n");

const adresObrazu = (src: string) => (src === "zrzuty/logistyka/trasy-telefon.png" ? "/assets/trasy-telefon-abc.png" : undefined);

describe("renderujMarkdown (ADR-038 pkt 3)", () => {
  test("nagłówki z jawną kotwicą {#…}: kotwica usunięta z tekstu i użyta jako id; nagłówek bez kotwicy dostaje id z tekstu", () => {
    pokaz(PRZYKLAD, { adresObrazu });
    const trasy = screen.getByRole("heading", { level: 2, name: "Trasy" });
    expect(trasy).toHaveAttribute("id", "logistyka-trasy");
    expect(trasy.textContent).toBe("Trasy");
    expect(screen.getByRole("heading", { level: 1, name: "Instrukcja: Kierowca" })).toHaveAttribute("id", "instrukcja-kierowca");
    expect(screen.getByRole("heading", { level: 3, name: "Mapa trasy" })).toHaveAttribute("id", "mapa-trasy");
    expect(screen.getByTestId("tresc").textContent).not.toContain("{#");
  });

  test("pominNaglowek1: pierwszy nagłówek # pliku nie jest renderowany", () => {
    pokaz(PRZYKLAD, { adresObrazu, pominNaglowek1: true });
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Trasy" })).toBeInTheDocument();
  });

  test("listy punktowane i numerowane, linia z wcięciem to ciąg punktu", () => {
    pokaz(PRZYKLAD, { adresObrazu });
    const listy = screen.getAllByRole("list");
    expect(listy.map((l) => l.tagName)).toEqual(["UL", "OL"]);
    const punkty = within(listy[0]).getAllByRole("listitem");
    expect(punkty).toHaveLength(2);
    expect(punkty[1].textContent).toBe("drugi punkt z przejściem dalej ten sam punkt");
    expect(within(listy[1]).getAllByRole("listitem").map((p) => p.textContent)).toEqual(["Krok pierwszy", "Krok drugi"]);
  });

  test("pogrubienie, kod w linii, odnośnik zewnętrzny z rel=\"noopener noreferrer\" i nowa karta, odnośnik do kotwicy", () => {
    pokaz(PRZYKLAD, { adresObrazu });
    expect(screen.getByText("pogrubieniem").tagName).toBe("STRONG");
    expect(screen.getByText("kodem").tagName).toBe("CODE");
    const zewnetrzny = screen.getByRole("link", { name: "odnośnikiem" });
    expect(zewnetrzny).toHaveAttribute("href", "https://example.com/strona");
    expect(zewnetrzny).toHaveAttribute("rel", "noopener noreferrer");
    expect(zewnetrzny).toHaveAttribute("target", "_blank");
    const kotwica = screen.getByRole("link", { name: "przejściem" });
    expect(kotwica).toHaveAttribute("href", "#logistyka-auto");
    expect(kotwica).not.toHaveAttribute("target");
  });

  test("odnośnik względny do pliku: bez adresu z opcji zwykły tekst, z adresem odnośnik; adres javascript: nie jest odnośnikiem", () => {
    const md = "[Logistyka](logistyka.md) i [zły](javascript:alert%281%29)";
    const { unmount } = pokaz(md);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByTestId("tresc").textContent).toBe("Logistyka i zły");
    unmount();

    pokaz(md, { adresOdnosnika: (s) => `/plik/${s}` });
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Logistyka" })).toHaveAttribute("href", "/plik/logistyka.md");
  });

  test("obraz z alt i loading=\"lazy\" z adresem z opcji adresObrazu", () => {
    pokaz(PRZYKLAD, { adresObrazu });
    const obraz = screen.getByRole("img", { name: "Widok Trasy na telefonie" });
    expect(obraz).toHaveAttribute("src", "/assets/trasy-telefon-abc.png");
    expect(obraz).toHaveAttribute("loading", "lazy");
    expect(obraz).toHaveAttribute("alt", "Widok Trasy na telefonie");
  });

  test("stan „Częściowy sukces”: obraz 404 (zdarzenie error) → tekst alternatywny w miejscu zrzutu", () => {
    pokaz(PRZYKLAD, { adresObrazu });
    fireEvent.error(screen.getByRole("img", { name: "Widok Trasy na telefonie" }));
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText("Widok Trasy na telefonie")).toHaveAttribute("data-zrzut-niedostepny");
  });

  test("obraz bez pliku (adresObrazu nie zna ścieżki) → tekst alternatywny, bez <img>", () => {
    pokaz("![Ekran startowy](zrzuty/pos/start.png)");
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByText("Ekran startowy")).toHaveAttribute("data-zrzut-niedostepny");
  });

  test("tabela: nagłówek i wiersze, składnia w komórkach", () => {
    pokaz(PRZYKLAD, { adresObrazu });
    const tabela = screen.getByRole("table");
    expect(within(tabela).getAllByRole("columnheader").map((k) => k.textContent)).toEqual(["Komunikat", "Co zrobić"]);
    const komorki = within(tabela).getAllByRole("cell");
    expect(komorki.map((k) => k.textContent)).toEqual(["„Brak dostaw”", "Zapytaj Logistykę"]);
    expect(within(komorki[1]).getByText("Logistykę").tagName).toBe("STRONG");
  });

  test("znacznik HTML z pliku wyświetlany jako tekst (bez elementów script, img, b)", () => {
    pokaz('Tekst <script>alert(1)</script> i <img src=x onerror="alert(2)"> oraz <b>gruby</b>\n\n<div>blok</div>');
    expect(document.querySelector("script")).toBeNull();
    expect(document.querySelector("img")).toBeNull();
    expect(document.querySelector("b")).toBeNull();
    expect(document.querySelector("div[data-testid=tresc] div")).toBeNull();
    const tekst = screen.getByTestId("tresc").textContent ?? "";
    expect(tekst).toContain("<script>alert(1)</script>");
    expect(tekst).toContain("<b>gruby</b>");
    expect(tekst).toContain("<div>blok</div>");
  });

  test("nieznana składnia (cytat >) trafia jako zwykły tekst", () => {
    pokaz("> Szkic, stan na dziś");
    expect(screen.getByText("> Szkic, stan na dziś").tagName).toBe("P");
  });

  test("powtórzony nagłówek bez kotwicy dostaje unikalne id", () => {
    pokaz("## Zwroty\n\n## Zwroty");
    const ids = screen.getAllByRole("heading", { level: 2 }).map((h) => h.id);
    expect(ids).toEqual(["zwroty", "zwroty-2"]);
  });
});

describe("naglowki: spis rozdziałów z nagłówków ##", () => {
  test("nagłówki ## z tekstem bez kotwicy i id zgodnym z renderem", () => {
    expect(naglowki(PRZYKLAD, 2)).toEqual([
      { poziom: 2, tekst: "Trasy", id: "logistyka-trasy" },
      { poziom: 2, tekst: "Auto", id: "logistyka-auto" },
    ]);
  });

  test("polskie znaki w id z tekstu zamienione na litery łacińskie", () => {
    expect(naglowki("## Zgłoś brak — ważne", 2)).toEqual([{ poziom: 2, tekst: "Zgłoś brak — ważne", id: "zglos-brak-wazne" }]);
  });

  test("linia z # bez spacji nie jest nagłówkiem", () => {
    expect(naglowki("#hashtag\n\n## Prawdziwy", 2).map((n) => n.tekst)).toEqual(["Prawdziwy"]);
  });
});
