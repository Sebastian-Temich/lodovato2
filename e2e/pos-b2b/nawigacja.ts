import { expect, type Browser, type Locator, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";

// Nawigacja po panelu punktu sprzedaży (/pos: kafelki ActionGrid) i panelu klienta hurtowego
// (/b2b: zakładki), wspólna dla specyfikacji e2e/pos-b2b/ (issue #14). Bez zmian w src/.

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

/** Kafelek ekranu głównego /pos (karta z nagłówkiem o tej nazwie). */
export function kafelek(page: Page, nazwa: KafelekPos): Locator {
  return page.locator("div.cursor-pointer").filter({
    has: page.getByRole("heading", { name: nazwa, exact: true }),
  });
}

/** Klika kafelek na ekranie głównym /pos (widok `main`). */
export async function otworzKafelek(page: Page, nazwa: KafelekPos): Promise<void> {
  await expect(kafelek(page, nazwa)).toBeVisible();
  await kafelek(page, nazwa).click();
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

/** Przełącza zakładkę panelu /b2b. */
export async function otworzZakladkeB2B(page: Page, nazwa: ZakladkaB2B): Promise<void> {
  const zakladka = page.getByRole("tab", { name: nazwa, exact: true });
  await zakladka.click();
  await expect(zakladka).toHaveAttribute("aria-selected", "true");
}

/** Komunikat (toast) albo tekst na ekranie; `first()`, bo toast ma też kopię dla czytnika ekranu. */
export function komunikat(page: Page, tekst: string | RegExp): Locator {
  return page.getByText(tekst).first();
}

/**
 * Kierowca z seeda (rola `driver`, Auto Testowe 1) w osobnym kontekście przeglądarki potwierdza
 * dostawę do punktu `nazwaPunktu` w /logistics › Moja Trasa (bez podpisu), tak jak w F-18.
 */
export async function kierowcaPotwierdzaDostawe(browser: Browser, nazwaPunktu: string): Promise<void> {
  const kontekst = await browser.newContext();
  try {
    const strona = await kontekst.newPage();
    await zaloguj(strona, KONTA.driver);
    await strona.getByRole("button", { name: "Moja Trasa", exact: true }).click();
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
