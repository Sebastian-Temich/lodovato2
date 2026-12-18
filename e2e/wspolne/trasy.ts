import { expect, type Page } from "@playwright/test";

// Filtr „Kierowca” w /logistics › Trasy (issue #230, T66.1; W-86/K6, ADR-040 pkt 6): „Trasy” pokazują
// trasy wszystkich kierowców dnia (domyślnie „Wszyscy kierowcy”), więc test trasy jednego kierowca
// zawęża listę do niego. Lista opcji to kierowcy z autem (lista_kierowcow) i kierowcy tras dnia.

/** Select v2 „Kierowca” nad listą tras. */
export function filtrKierowcyTras(page: Page) {
  return page.getByRole("combobox", { name: "Kierowca", exact: true });
}

/** Zawęża „Trasy” do trasy kierowcy o nazwie `imie` (profiles.name konta testu). */
export async function wybierzKierowceTras(page: Page, imie: string): Promise<void> {
  const filtr = filtrKierowcyTras(page);
  await filtr.click();
  await page.getByRole("option", { name: imie, exact: true }).click();
  await expect(filtr).toHaveText(imie);
}
