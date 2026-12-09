import { expect, type Browser, type Locator, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { kafelekPos, otworzWidok, type KluczWidoku } from "../wspolne/menu";

// Nawigacja po panelu punktu sprzedaży (/pos: kafelki ActionGrid) i panelu klienta hurtowego
// (/b2b: zakładki), wspólna dla specyfikacji e2e/pos-b2b/ (issue #14). Od #116 (ADR-032 pkt 8)
// przejścia delegują do wspólnego otworzWidok (e2e/wspolne/menu.ts) z tym samym API: działa na
// dzisiejszych kafelkach i zakładkach oraz na układzie dotykowym v2 (pasek i „Więcej”).

/** Kafelki ekranu głównego /pos w kolejności z src/components/pos/ActionGrid.tsx (F-20, F-24). */
export const KAFELKI_POS = [
  "STAN PUNKTU",
  "INWENTARYZACJA",
  "BRAKI",
  "DOSTAWY",
  "MAGAZYN SUCHY",
  "HISTORIA",
] as const;

export type KafelekPos = (typeof KAFELKI_POS)[number];

/** Dzisiejszy kafelek /pos → klucz widoku z rejestru (src/lib/widoki.ts). */
export const KLUCZ_KAFELKA_POS: Record<KafelekPos, KluczWidoku> = {
  "STAN PUNKTU": "pos.stan",
  INWENTARYZACJA: "pos.inwentaryzacja",
  BRAKI: "pos.braki",
  DOSTAWY: "pos.dostawy",
  "MAGAZYN SUCHY": "pos.magazyn_suchy",
  HISTORIA: "pos.historia",
};

/** Kafelek ekranu głównego /pos (karta z nagłówkiem o tej nazwie). */
export function kafelek(page: Page, nazwa: KafelekPos): Locator {
  return kafelekPos(page, nazwa);
}

/** Otwiera widok kafelka /pos: dziś kafelek ekranu głównego, w v2 pozycja paska albo „Więcej”. */
export async function otworzKafelek(page: Page, nazwa: KafelekPos): Promise<void> {
  await otworzWidok(page, KLUCZ_KAFELKA_POS[nazwa]);
}

/** Przycisk „wstecz” (ikona strzałki) w nagłówku widoku z tytułem `tytul`. */
export function przyciskWstecz(page: Page, tytul: string): Locator {
  return page
    .getByRole("heading", { name: tytul, exact: true })
    .locator("xpath=ancestor::div[.//button][1]")
    .getByRole("button")
    .first();
}

export type ZakladkaB2B = "Pulpit" | "Katalog" | "Zamówienia" | "Dostawy";

/** Dzisiejsza zakładka /b2b → klucz widoku z rejestru (Pulpit to w v2 Start). */
export const KLUCZ_ZAKLADKI_B2B: Record<ZakladkaB2B, KluczWidoku> = {
  Pulpit: "b2b.start",
  Katalog: "b2b.katalog",
  Zamówienia: "b2b.zamowienia",
  Dostawy: "b2b.dostawy",
};

/** Przełącza zakładkę panelu /b2b (dzisiejsze zakładki albo pasek v2). */
export async function otworzZakladkeB2B(page: Page, nazwa: ZakladkaB2B): Promise<void> {
  await otworzWidok(page, KLUCZ_ZAKLADKI_B2B[nazwa]);
}

/** Komunikat (toast) albo tekst na ekranie; `first()`, bo toast ma też kopię dla czytnika ekranu. */
export function komunikat(page: Page, tekst: string | RegExp): Locator {
  return page.getByText(tekst).first();
}

/**
 * Kierowca z seeda (rola `driver`, Auto Testowe 1) w osobnym kontekście przeglądarki potwierdza
 * dostawę do punktu `nazwaPunktu` w /logistics › Moja Trasa (w v2: Trasy, logistyka.trasy; bez
 * podpisu), tak jak w F-18.
 */
export async function kierowcaPotwierdzaDostawe(browser: Browser, nazwaPunktu: string): Promise<void> {
  const kontekst = await browser.newContext();
  try {
    const strona = await kontekst.newPage();
    await zaloguj(strona, KONTA.driver);
    await otworzWidok(strona, "logistyka.trasy");
    const punkt = strona
      .getByRole("heading", { name: nazwaPunktu, exact: true })
      .locator("xpath=ancestor::div[contains(@class, 'border-2')][1]");
    await punkt.getByRole("button", { name: "ROZPOCZNIJ" }).click();
    await expect(strona.getByRole("heading", { name: nazwaPunktu, exact: true })).toBeVisible();
    await strona.getByRole("button", { name: "POTWIERDŹ DOSTAWĘ" }).click();
    await expect(komunikat(strona, "Dostawa potwierdzona!")).toBeVisible();
  } finally {
    await kontekst.close();
  }
}
