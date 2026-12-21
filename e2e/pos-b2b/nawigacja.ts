import { type Locator, type Page } from "@playwright/test";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";

// Nawigacja po panelu punktu sprzedaży (/pos) i panelu klienta hurtowego (/b2b), wspólna dla
// specyfikacji e2e/pos-b2b/ (issue #14). Przejścia delegują do wspólnego otworzWidok
// (e2e/wspolne/menu.ts): układ dotykowy v2, pasek i szyna (ADR-032 pkt 8; /pos i /b2b bez „Więcej”
// od T71 i T74). Etykiety to nazwy
// pozycji menu v2 z rejestru src/lib/widoki.ts (dawne kafelki /pos i zakładki /b2b usunięto w #152).

/** Widoki panelu /pos poza Start, w kolejności rejestru src/lib/widoki.ts (F-20, F-24). */
export const WIDOKI_POS = ["Stan", "Inwentaryzacja", "Dostawy", "Zgłoś brak", "Magazyn suchy", "Historia"] as const;

export type WidokPos = (typeof WIDOKI_POS)[number];

/** Pozycja menu /pos → klucz widoku z rejestru (src/lib/widoki.ts). */
export const KLUCZ_WIDOKU_POS: Record<WidokPos, KluczWidoku> = {
  Stan: "pos.stan",
  Inwentaryzacja: "pos.inwentaryzacja",
  Dostawy: "pos.dostawy",
  "Zgłoś brak": "pos.braki",
  "Magazyn suchy": "pos.magazyn_suchy",
  Historia: "pos.historia",
};

/** Otwiera widok panelu /pos: pozycja paska albo szyny (od T74, #255, wszystkie bez „Więcej”). */
export async function otworzWidokPos(page: Page, nazwa: WidokPos): Promise<void> {
  await otworzWidok(page, KLUCZ_WIDOKU_POS[nazwa]);
}

/** Przycisk „wstecz” (ikona strzałki) w nagłówku widoku z tytułem `tytul`. */
export function przyciskWstecz(page: Page, tytul: string): Locator {
  return page
    .getByRole("heading", { name: tytul, exact: true })
    .locator("xpath=ancestor::div[.//button][1]")
    .getByRole("button")
    .first();
}

export type WidokB2B = "Start" | "Katalog" | "Zamówienia" | "Dostawy";

/** Pozycja paska /b2b → klucz widoku z rejestru (src/lib/widoki.ts). */
export const KLUCZ_WIDOKU_B2B: Record<WidokB2B, KluczWidoku> = {
  Start: "b2b.start",
  Katalog: "b2b.katalog",
  Zamówienia: "b2b.zamowienia",
  Dostawy: "b2b.dostawy",
};

/** Otwiera widok panelu /b2b (pasek v2). */
export async function otworzWidokB2B(page: Page, nazwa: WidokB2B): Promise<void> {
  await otworzWidok(page, KLUCZ_WIDOKU_B2B[nazwa]);
}

/** Komunikat (toast) albo tekst na ekranie; `first()`, bo toast ma też kopię dla czytnika ekranu. */
export function komunikat(page: Page, tekst: string | RegExp): Locator {
  return page.getByText(tekst).first();
}

// kierowcaPotwierdzaDostawe usunięta w N16 (issue #222, T64; W-85 R5, ADR-039 pkt 7): kierowca nie
// potwierdza dostawy, potwierdza odbiorca w „Dostawach”.
