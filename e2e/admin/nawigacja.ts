import { expect, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";

// Punkt wejścia testów panelu admina (issue #12, kryterium 1): logowanie kontem admin od /login
// (fikstura kont z seeda), potem zakładka panelu „Panel Zarządzania” wybrana kliknięciem w pasek
// zakładek /admin (src/pages/AdminDashboard.tsx), bez wpisywania adresu zakładki.

/** Etykiety zakładek /admin w kolejności z AdminDashboard.tsx. */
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

/** Przycisk zakładki panelu admina (Radix Tabs: rola `tab`, nazwa z etykiety). */
export function zakladka(page: Page, nazwa: ZakladkaAdmina) {
  return page.getByRole("tab", { name: nazwa, exact: true });
}

/** Klika zakładkę panelu admina i czeka, aż będzie aktywna. */
export async function przejdzDoZakladki(page: Page, nazwa: ZakladkaAdmina): Promise<void> {
  const przycisk = zakladka(page, nazwa);
  await przycisk.click();
  await expect(przycisk).toHaveAttribute("data-state", "active");
}

/** Loguje kontem admin od /login, czeka na „Panel Zarządzania” i otwiera zakładkę z paska /admin. */
export async function otworzPanelAdmina(page: Page, nazwa: ZakladkaAdmina = "Pulpit"): Promise<void> {
  await zaloguj(page, KONTA.admin);
  await expect(page.getByRole("heading", { name: "Panel Zarządzania" })).toBeVisible();
  await przejdzDoZakladki(page, nazwa);
}
