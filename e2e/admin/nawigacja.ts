import { expect, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";

// Punkt wejścia testów panelu admina (issue #12, kryterium 1): logowanie kontem admin od /login
// (fikstura kont z seeda), potem zakładka panelu wybrana kliknięciem w nawigację /admin, bez
// wpisywania adresu zakładki. Od #116 (ADR-032 pkt 8) nawigacja przez wspólne otworzWidok
// (e2e/wspolne/menu.ts): działa na dzisiejszym pasku zakładek i na bocznym menu v2.

/** Etykiety zakładek /admin w kolejności z AdminDashboard.tsx (API specyfikacji bez zmian). */
export type ZakladkaAdmina =
  | "Pulpit"
  | "Mroźnia"
  | "B2B"
  | "POS"
  | "Stan POS"
  | "Produkty"
  | "Lokalizacje"
  | "Stan"
  | "Mag. Suchy"
  | "Dziennik"
  | "Korekty"
  | "Bezpieczeństwo"
  | "Użytkownicy"
  | "Alokacje"
  | "Trasy"
  | "Porządkowanie"
  | "Konfig. POS";

/** Dzisiejsza etykieta zakładki → klucz widoku z rejestru (src/lib/widoki.ts). */
export const KLUCZ_ZAKLADKI_ADMINA: Record<ZakladkaAdmina, KluczWidoku> = {
  Pulpit: "admin.pulpit",
  Mroźnia: "admin.mroznia",
  B2B: "admin.zamowienia_b2b",
  POS: "admin.zamowienia_pos",
  "Stan POS": "admin.stan_pos",
  Produkty: "admin.produkty",
  Lokalizacje: "admin.lokalizacje",
  Stan: "admin.stan_globalny",
  "Mag. Suchy": "admin.magazyn_suchy",
  Dziennik: "admin.dziennik",
  Korekty: "admin.korekty",
  Bezpieczeństwo: "admin.bezpieczenstwo",
  Użytkownicy: "admin.uzytkownicy",
  Alokacje: "admin.alokacje",
  Trasy: "admin.trasy",
  Porządkowanie: "admin.porzadkowanie",
  "Konfig. POS": "admin.konfiguracja_pos",
};

/** Przycisk zakładki panelu admina na dzisiejszym wyglądzie (Radix Tabs: rola `tab`, nazwa z etykiety). */
export function zakladka(page: Page, nazwa: ZakladkaAdmina) {
  return page.getByRole("tab", { name: nazwa, exact: true });
}

/** Otwiera zakładkę panelu admina (dzisiejszy pasek albo menu v2) i czeka, aż będzie aktywna. */
export async function przejdzDoZakladki(page: Page, nazwa: ZakladkaAdmina): Promise<void> {
  await otworzWidok(page, KLUCZ_ZAKLADKI_ADMINA[nazwa]);
}

/**
 * Loguje kontem admin od /login, czeka na panel (dziś nagłówek „Panel Zarządzania”, w v2 układ z
 * [data-uklad]) i otwiera zakładkę z nawigacji /admin.
 */
export async function otworzPanelAdmina(page: Page, nazwa: ZakladkaAdmina = "Pulpit"): Promise<void> {
  await zaloguj(page, KONTA.admin);
  await expect(
    page.getByRole("heading", { name: "Panel Zarządzania" }).or(page.locator("[data-uklad]")).first(),
  ).toBeVisible();
  await przejdzDoZakladki(page, nazwa);
}
