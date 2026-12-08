import { expect, type Locator, type Page } from "@playwright/test";

// Wspólna nawigacja e2e po widokach paneli (issue #116, T32; W-62/K6; ADR-032 pkt 8).
// Działa na obu wyglądach, więc panele przechodzą na v2 w dowolnej kolejności:
// - v2 (układ z src/components/uklad/, korzeń z [data-uklad]): klika widoczne [data-widok=klucz];
//   gdy pozycja jest ukryta, najpierw rozwija listę: „Menu” układu biurowego na wąskim ekranie albo
//   „Więcej” układu dotykowego;
// - dzisiejszy wygląd (bez [data-uklad]): klika zakładkę, kafelek albo przycisk z mapy DZISIAJ.
// Mapę dzisiejszych etykiet usuwa przyszły cykl, gdy wszystkie panele mają v2 (ADR-032 Konsekwencje).
// Jedyny właściciel pliku: zadanie fundamentu; zadania paneli go nie zmieniają.

/** Klucze widoków z rejestru src/lib/widoki.ts (ADR-031 pkt 1). */
export type KluczWidoku =
  | "admin.pulpit"
  | "admin.zamowienia_b2b"
  | "admin.zamowienia_pos"
  | "admin.trasy"
  | "admin.mroznia"
  | "admin.stan_pos"
  | "admin.stan_globalny"
  | "admin.magazyn_suchy"
  | "admin.produkty"
  | "admin.lokalizacje"
  | "admin.alokacje"
  | "admin.dziennik"
  | "admin.korekty"
  | "admin.bezpieczenstwo"
  | "admin.porzadkowanie"
  | "admin.uzytkownicy"
  | "admin.konfiguracja_pos"
  | "admin.uprawnienia"
  | "produkcja.zasilenie"
  | "produkcja.mroznia"
  | "produkcja.smaki"
  | "produkcja.historia"
  | "magazyn.stan"
  | "magazyn.wydanie"
  | "magazyn.zwroty"
  | "magazyn.straty"
  | "logistyka.pulpit"
  | "logistyka.kompletacja"
  | "logistyka.auto"
  | "logistyka.trasy"
  | "logistyka.zwroty"
  | "logistyka.mroznia"
  | "pos.start"
  | "pos.stan"
  | "pos.inwentaryzacja"
  | "pos.dostawy"
  | "pos.braki"
  | "pos.magazyn_suchy"
  | "pos.historia"
  | "b2b.start"
  | "b2b.katalog"
  | "b2b.zamowienia"
  | "b2b.dostawy";

/**
 * Dzisiejszy element prowadzący do widoku:
 * - `zakladka`: Radix Tabs (rola `tab`, po kliknięciu `aria-selected="true"`): /admin, /production,
 *   /warehouse, /b2b;
 * - `przycisk`: przycisk paska /logistics (pasek na komputerze i dolny na telefonie, klikany widoczny);
 * - `kafelek`: kafelek ActionGrid ekranu głównego /pos (karta z nagłówkiem h3);
 * - `ekran-glowny`: ekran główny /pos z kafelkami (pos.start; dziś nie ma przycisku, to widok startowy).
 */
type Dzisiejszy =
  | { rodzaj: "zakladka"; etykieta: string }
  | { rodzaj: "przycisk"; etykieta: string }
  | { rodzaj: "kafelek"; etykieta: string }
  | { rodzaj: "ekran-glowny" };

const zakladka = (etykieta: string): Dzisiejszy => ({ rodzaj: "zakladka", etykieta });
const przycisk = (etykieta: string): Dzisiejszy => ({ rodzaj: "przycisk", etykieta });
const kafelek = (etykieta: string): Dzisiejszy => ({ rodzaj: "kafelek", etykieta });

/** Mapa dzisiejszych etykiet (src/pages/*Dashboard.tsx, src/components/pos/ActionGrid.tsx). */
export const DZISIAJ: Record<KluczWidoku, Dzisiejszy | null> = {
  "admin.pulpit": zakladka("Pulpit"),
  "admin.zamowienia_b2b": zakladka("B2B"),
  "admin.zamowienia_pos": zakladka("POS"),
  "admin.trasy": zakladka("Trasy"),
  "admin.mroznia": zakladka("Mroźnia"),
  "admin.stan_pos": zakladka("Stan POS"),
  "admin.stan_globalny": zakladka("Stan"),
  "admin.magazyn_suchy": zakladka("Mag. Suchy"),
  "admin.produkty": zakladka("Produkty"),
  "admin.lokalizacje": zakladka("Lokalizacje"),
  "admin.alokacje": zakladka("Alokacje"),
  "admin.dziennik": zakladka("Dziennik"),
  "admin.korekty": zakladka("Korekty"),
  "admin.bezpieczenstwo": zakladka("Bezpieczeństwo"),
  "admin.porzadkowanie": zakladka("Porządkowanie"),
  "admin.uzytkownicy": zakladka("Użytkownicy"),
  "admin.konfiguracja_pos": zakladka("Konfig. POS"),
  // Dziś nie istnieje (powstaje w W-69, T35, już w układzie v2).
  "admin.uprawnienia": null,
  "produkcja.zasilenie": zakladka("Zasilenie"),
  "produkcja.mroznia": zakladka("Mroźnia"),
  "produkcja.smaki": zakladka("Smaki"),
  "produkcja.historia": zakladka("Historia"),
  "magazyn.stan": zakladka("Stan Magazynu"),
  "magazyn.wydanie": zakladka("Wydanie Towaru"),
  "magazyn.zwroty": zakladka("Zwroty"),
  "magazyn.straty": zakladka("Straty"),
  "logistyka.pulpit": przycisk("Panel"),
  "logistyka.kompletacja": przycisk("Zamówienia"),
  "logistyka.auto": przycisk("Auto"),
  "logistyka.trasy": przycisk("Moja Trasa"),
  "logistyka.zwroty": przycisk("Zwroty"),
  "logistyka.mroznia": przycisk("Mroźnia"),
  "pos.start": { rodzaj: "ekran-glowny" },
  "pos.stan": kafelek("STAN PUNKTU"),
  "pos.inwentaryzacja": kafelek("INWENTARYZACJA"),
  "pos.dostawy": kafelek("DOSTAWY"),
  "pos.braki": kafelek("BRAKI"),
  "pos.magazyn_suchy": kafelek("MAGAZYN SUCHY"),
  "pos.historia": kafelek("HISTORIA"),
  "b2b.start": zakladka("Pulpit"),
  "b2b.katalog": zakladka("Katalog"),
  "b2b.zamowienia": zakladka("Zamówienia"),
  "b2b.dostawy": zakladka("Dostawy"),
};

/** Czas na pojawienie się nawigacji panelu po wejściu na trasę (dane panelu ładują się po logowaniu). */
const CZAS_NAWIGACJI = 15_000;

/** Kafelek ActionGrid ekranu głównego /pos (karta z nagłówkiem o tej nazwie). */
export function kafelekPos(page: Page, etykieta: string): Locator {
  return page.locator("div.cursor-pointer").filter({
    has: page.getByRole("heading", { name: etykieta, exact: true }),
  });
}

/** Dzisiejszy element widoku (widoczny); `null`, gdy widoku dziś nie ma. */
function elementDzisiejszy(page: Page, cel: Dzisiejszy | null): Locator | null {
  if (!cel) return null;
  switch (cel.rodzaj) {
    case "zakladka":
      return page.getByRole("tab", { name: cel.etykieta, exact: true }).filter({ visible: true });
    case "przycisk":
      return page.getByRole("button", { name: cel.etykieta, exact: true }).filter({ visible: true });
    case "kafelek":
      return kafelekPos(page, cel.etykieta);
    case "ekran-glowny":
      return kafelekPos(page, "STAN PUNKTU");
  }
}

/** Pozycja nawigacji v2 o kluczu (widoczna). */
function pozycjaV2(page: Page, klucz: KluczWidoku): Locator {
  return page.locator(`[data-widok="${klucz}"]`).filter({ visible: true });
}

/** Otwiera widok `klucz` w bieżącym panelu, na wyglądzie v2 albo dzisiejszym. */
export async function otworzWidok(page: Page, klucz: KluczWidoku): Promise<void> {
  const uklad = page.locator("[data-uklad]");
  const dzis = elementDzisiejszy(page, DZISIAJ[klucz]);
  await expect(dzis ? uklad.or(dzis).first() : uklad).toBeVisible({ timeout: CZAS_NAWIGACJI });

  if ((await uklad.count()) > 0) {
    await otworzWidokV2(page, klucz);
    return;
  }
  if (!dzis) throw new Error(`Widok ${klucz} nie istnieje na dzisiejszym wyglądzie panelu`);
  await otworzWidokDzis(page, DZISIAJ[klucz] as Dzisiejszy, dzis);
}

async function otworzWidokV2(page: Page, klucz: KluczWidoku): Promise<void> {
  const pozycja = pozycjaV2(page, klucz);
  if ((await pozycja.count()) === 0) {
    // Pozycja ukryta: „Menu” (układ biurowy poniżej 1024 px) albo „Więcej” (układ dotykowy).
    const rozwin = page.getByRole("button", { name: /^(Menu|Więcej)$/ }).filter({ visible: true }).first();
    await rozwin.click();
    await expect(page.getByRole("dialog")).toBeVisible();
  }
  await pozycja.first().click();
  await expect(page).toHaveURL(new RegExp(`[?&]widok=${klucz.split(".")[1]}(&|$)`));
}

async function otworzWidokDzis(page: Page, cel: Dzisiejszy, element: Locator): Promise<void> {
  switch (cel.rodzaj) {
    case "zakladka":
      await element.first().click();
      await expect(element.first()).toHaveAttribute("aria-selected", "true");
      return;
    case "przycisk":
    case "kafelek":
      await element.first().click();
      return;
    case "ekran-glowny":
      // Ekran główny /pos to widok startowy; czekamy na jego kafelki.
      await expect(element).toBeVisible();
      return;
  }
}
