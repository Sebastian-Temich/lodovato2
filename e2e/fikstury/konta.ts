import { expect, type Page } from "@playwright/test";

// Konta z supabase/seed.sql (issue #8, T2). Jedyny właściciel pliku: T2; zadania T5–T7 używają go
// bez zmian. Dane wyłącznie syntetyczne, domena zarezerwowana @example.test.

// Hasło testowe wspólne dla wszystkich kont seeda, jawne i tylko dla lokalnej bazy (ADR-003 pkt 5);
// ta sama wartość jest w supabase/seed.sql.
export const HASLO_TESTOWE = "seed-lokalne-haslo-testowe";

// N17 (issue #242, W-89, ADR-041): aplikacja ma 7 ról; konto prezes@example.test z seeda ma rolę admin
// i jest w KONTA jako drugie konto administratora (`drugi_admin`).
export type Rola =
  | "admin"
  | "production_manager"
  | "warehouse"
  | "logistics"
  | "driver"
  | "pos_leader"
  | "b2b_client";

export interface Konto {
  /** Rola z app_role albo null dla konta bez roli. */
  rola: Rola | null;
  email: string;
  /** Imię i nazwisko w profilu (raw_user_meta_data.name). */
  imie: string;
  /** Ścieżka, na którą aplikacja przenosi po zalogowaniu (`sciezkaStartowa` albo /oczekiwanie). */
  panel: string;
  /** Napis roli w górnym pasku panelu (ROLE_LABELS); null dla konta bez roli. */
  etykieta: string | null;
}

export const KONTA = {
  admin: {
    rola: "admin",
    email: "admin@example.test",
    imie: "Seed Administrator",
    panel: "/admin",
    etykieta: "ADMINISTRATOR",
  },
  drugi_admin: {
    rola: "admin",
    email: "prezes@example.test",
    imie: "Seed Prezes",
    panel: "/admin",
    etykieta: "ADMINISTRATOR",
  },
  production_manager: {
    rola: "production_manager",
    email: "produkcja@example.test",
    imie: "Seed Produkcja",
    panel: "/production",
    etykieta: "PRODUKCJA",
  },
  warehouse: {
    rola: "warehouse",
    email: "magazyn@example.test",
    imie: "Seed Magazyn",
    panel: "/warehouse",
    etykieta: "MAGAZYN",
  },
  logistics: {
    rola: "logistics",
    email: "logistyka@example.test",
    imie: "Seed Logistyka",
    panel: "/logistics",
    etykieta: "LOGISTYKA",
  },
  driver: {
    rola: "driver",
    email: "kierowca@example.test",
    imie: "Seed Kierowca",
    panel: "/logistics",
    etykieta: "KIEROWCA",
  },
  pos_leader: {
    rola: "pos_leader",
    email: "punkt@example.test",
    imie: "Seed Kierownik Punktu",
    panel: "/pos",
    etykieta: "PUNKT SPRZEDAŻY",
  },
  b2b_client: {
    rola: "b2b_client",
    email: "klient-b2b@example.test",
    imie: "Seed Klient Hurtowy",
    panel: "/b2b",
    etykieta: "KLIENT B2B",
  },
  bez_roli: {
    rola: null,
    email: "bez-roli@example.test",
    imie: "Seed Bez Roli",
    panel: "/oczekiwanie",
    etykieta: null,
  },
} as const satisfies Record<Rola | "drugi_admin" | "bez_roli", Konto>;

export type NazwaKonta = keyof typeof KONTA;

/**
 * Konta z rolą, po jednym na każdą rolę aplikacji, w kolejności z ADR-003. Od N17 (W-89) bez konta dawnej
 * roli prezesa: drugie konto administratora (`drugi_admin`) sprawdza e2e/admin/W-89-jedna-rola.spec.ts.
 */
export const KONTA_ROL: readonly Konto[] = [
  KONTA.admin,
  KONTA.production_manager,
  KONTA.warehouse,
  KONTA.logistics,
  KONTA.driver,
  KONTA.pos_leader,
  KONTA.b2b_client,
];

/**
 * Otwiera /login, wpisuje e-mail i hasło i klika „ZALOGUJ SIĘ”. Nie czeka na przekierowanie:
 * do testów złych danych (F-01/K4). Zwykłe logowanie: `zaloguj`.
 */
export async function wypelnijLogowanie(page: Page, email: string, haslo: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Adres Email").fill(email);
  await page.getByLabel("Hasło", { exact: true }).fill(haslo);
  await page.getByRole("button", { name: "ZALOGUJ SIĘ" }).click();
}

/**
 * Loguje kontem z seeda od /login i czeka, aż aplikacja przeniesie do jego panelu
 * (`konto.panel`); dla konta z rolą sprawdza też napis roli w górnym pasku.
 */
export async function zaloguj(page: Page, konto: Konto | NazwaKonta): Promise<void> {
  const k: Konto = typeof konto === "string" ? KONTA[konto] : konto;
  await wypelnijLogowanie(page, k.email, HASLO_TESTOWE);
  await page.waitForURL((url) => url.pathname === k.panel);
  if (k.etykieta) {
    await expect(page.locator("header").getByText(k.etykieta, { exact: true })).toBeVisible();
  } else {
    await expect(page.getByText("Oczekiwanie na nadanie roli")).toBeVisible();
  }
}
