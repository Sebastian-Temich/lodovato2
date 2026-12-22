import type { Locator, Page } from "@playwright/test";
import type { Konto } from "../fikstury/konta";

// Maski danych kont na zrzutach dokumentacji (issue #206, T59; W-83, ADR-038 pkt 6). Repo jest
// publiczne: na zrzutach nie ma adresów e-mail (login), telefonów, PIN-ów ani nazwy zalogowanego konta.
// Każda maska działa na każdym zrzucie. `widoki` wymienia widoki, na których dane na pewno są: spec
// wymaga tam co najmniej jednego trafienia, więc zmiana ekranu, po której lokator przestaje trafiać,
// czerwieni zrzuty zamiast odsłonić dane.

const EMAIL = /[^\s@()]+@[^\s@()]+\.[^\s@()]+/;
/** Dziewięć cyfr w grupach po trzy, opcjonalnie z +48. */
const TELEFON = /(\+48[\s-]?)?\b\d{3}[\s-]\d{3}[\s-]\d{3}\b/;

/**
 * Maska pól formularza. Na zrzutach logowania i haseł (issue #264) jest wyłączona, żeby było widać pola: spec
 * wymaga tam pustych pól, więc nie ma czego zasłaniać.
 */
export const MASKA_POL = "pola e-mail, telefonu, hasła i PIN-u";

export interface Maska {
  nazwa: string;
  lokator: (page: Page, konto: Konto) => Locator;
  /** Klucze widoków, na których maska musi trafić; „wszystkie” = każdy zrzut. */
  widoki: readonly string[] | "wszystkie";
}

export const MASKI: readonly Maska[] = [
  {
    nazwa: "profil: nazwa zalogowanego konta w nagłówku",
    lokator: (page, konto) => page.locator("header").getByText(konto.imie, { exact: true }),
    widoki: "wszystkie",
  },
  {
    nazwa: "adres e-mail w dowolnym tekście",
    lokator: (page) => page.getByText(EMAIL),
    // Pulpit: alert „Nowa rejestracja” z adresem konta bez roli.
    widoki: ["admin.pulpit", "admin.uzytkownicy"],
  },
  {
    nazwa: "Użytkownicy: kolumna Email",
    lokator: (page) =>
      page
        .locator("table")
        .filter({ has: page.getByRole("columnheader", { name: "Email", exact: true }) })
        .locator("tbody tr > td:first-child"),
    widoki: ["admin.uzytkownicy"],
  },
  {
    nazwa: "Bezpieczeństwo: konto, które zablokowało partię",
    lokator: (page) => page.getByText(/^Zablokował: /),
    widoki: ["admin.bezpieczenstwo"],
  },
  {
    nazwa: "numer telefonu",
    // Tylko elementy bez dzieci: liczby z sąsiednich komórek nie złożą się na „telefon”.
    lokator: (page) => page.locator(":not(:has(*))").filter({ hasText: TELEFON }).or(page.locator('a[href^="tel:"]')),
    widoki: [],
  },
  {
    nazwa: MASKA_POL,
    lokator: (page) =>
      page.locator(
        'input[type="email"], input[type="tel"], input[type="password"], input[id*="pin" i], input[name*="pin" i], input[autocomplete="one-time-code"]',
      ),
    widoki: [],
  },
];

/** Czy maska musi trafić na widoku o kluczu `panel.zakladka`. */
export function wymagana(maska: Maska, klucz: string): boolean {
  return maska.widoki === "wszystkie" || maska.widoki.includes(klucz);
}
