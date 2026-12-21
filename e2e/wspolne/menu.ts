import { expect, type Locator, type Page } from "@playwright/test";

// Wspólna nawigacja e2e po widokach paneli (issue #116, T32; W-62/K6; ADR-032 pkt 8).
// Wszystkie panele są w układzie v2 (src/components/uklad/, korzeń z [data-uklad]): klika widoczne
// [data-widok=klucz]; gdy pozycja jest ukryta, najpierw rozwija listę: „Menu” układu biurowego na
// wąskim ekranie albo „Więcej” paska (układ biurowy logistyki; układ dotykowy /pos i /b2b od T71 i T74
// ma wszystkie pozycje bez „Więcej”). Mapę dzisiejszych etykiet (DZISIAJ) usunięto w #152
// (W-77, ADR-032 Konsekwencje).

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
  | "admin.mapa_punktow"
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
  | "b2b.dostawy"
  // T58 (#205, W-82, ADR-037 pkt 1): „Instrukcja” na końcu każdego panelu (poza matrycą).
  | "admin.instrukcja"
  | "produkcja.instrukcja"
  | "magazyn.instrukcja"
  | "logistyka.instrukcja"
  | "pos.instrukcja"
  | "b2b.instrukcja";

/** Czas na pojawienie się nawigacji panelu po wejściu na trasę (dane panelu ładują się po logowaniu). */
const CZAS_NAWIGACJI = 15_000;

/** Pozycja nawigacji v2 o kluczu (widoczna). */
function pozycjaV2(page: Page, klucz: KluczWidoku): Locator {
  return page.locator(`[data-widok="${klucz}"]`).filter({ visible: true });
}

/** Otwiera widok `klucz` w bieżącym panelu (układ v2). */
export async function otworzWidok(page: Page, klucz: KluczWidoku): Promise<void> {
  await expect(page.locator("[data-uklad]").first()).toBeVisible({ timeout: CZAS_NAWIGACJI });
  // Lista „Menu”/„Więcej” zamknięta poprzednim wyborem znika z animacją (Radix, data-state="closed"):
  // jej pozycje są jeszcze widoczne, ale za chwilę odpięte od DOM. Czekamy, aż zniknie (T58, #205).
  await expect(page.locator('[role="dialog"][data-state="closed"]')).toHaveCount(0);
  const pozycja = pozycjaV2(page, klucz);
  if ((await pozycja.count()) === 0) {
    // Pozycja ukryta: „Menu” (układ biurowy poniżej 1024 px) albo „Więcej” (pasek z ponad 5 pozycjami).
    const rozwin = page.getByRole("button", { name: /^(Menu|Więcej)$/ }).filter({ visible: true }).first();
    await rozwin.click();
    await expect(page.getByRole("dialog")).toBeVisible();
  }
  await pozycja.first().click();
  await expect(page).toHaveURL(new RegExp(`[?&]widok=${klucz.split(".")[1]}(&|$)`));
}
