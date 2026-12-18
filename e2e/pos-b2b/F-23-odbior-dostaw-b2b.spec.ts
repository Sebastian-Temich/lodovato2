import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import {
  SEED,
  dodajDostawe,
  dodajZamowienieB2B,
  nowaScena,
  odczytajDostawe,
  odczytajZamowienie,
  sprzatnij,
  zalozKonto,
  zalozPunkt,
  type Punkt,
  type Scena,
} from "../fikstury/dane-pos-b2b";
import { komunikat, otworzWidokB2B } from "./nawigacja";

// F-23 (docs/00-analiza/funkcje/F-23.md), część klienta hurtowego (/b2b › Dostawy), kryterium K2;
// issue #14, N6 (issue #61, ADR-019–ADR-021, karty W-30, W-31). Wydzielone bez zmian oczekiwań z
// F-23-potwierdzanie-odbioru-dostaw.spec.ts w #116 (T32, ADR-032 pkt 8): część punktu zostaje tam
// (zadanie panelu Punktu, T39), a ta część należy do zadania panelu Klienta B2B (T40).
// N16 (issue #222, T64; W-85, ADR-039): dostawy są w sekcji „W drodze”, a klient potwierdza je
// „Potwierdzam dostawę” i „Tak, potwierdzam” (komunikat „Dostawa potwierdzona.”); dostawa w trasie idzie
// przez potwierdz_dostawe_odbiorcy, dostarczona przed N16 przez potwierdz_odbior (ADR-039 pkt 5).

/** Auto kierowcy z seeda (SEED.kierowca jest liderem „Auto Testowe 1”, supabase/seed.sql). */
const AUTO_KIEROWCY_SEED = "Auto Testowe 1";

/** „Potwierdzam dostawę” na karcie dostawy i „Tak, potwierdzam” w oknie (W-85 Z1). */
async function potwierdzDostawe(page: Page, dostawaId: string): Promise<void> {
  await page.locator(`[data-dostawa="${dostawaId}"]`).getByRole("button", { name: "Potwierdzam dostawę" }).click();
  await page.getByRole("alertdialog", { name: "Potwierdzenie dostawy" }).getByRole("button", { name: "Tak, potwierdzam" }).click();
  await expect(komunikat(page, "Dostawa potwierdzona.")).toBeVisible();
}

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

test.describe("F-23: potwierdzanie odbioru dostaw u klienta hurtowego", () => {
  test("F-23/K2 B-504: klient hurtowy widzi dostawę sprzed N16 do swojego punktu B2B w „W drodze” i ją potwierdza", async ({ page }) => {
    // B-504 (N6, W-31/K1): useB2BLocation szuka punktu klienta typu b2b albo b2b_virtual (seed:
    // Kawiarnia Testowa, b2b_virtual).
    const zamowienieId = await dodajZamowienieB2B(
      scena,
      SEED.klientB2b,
      "in_route",
      "smietanka",
      1,
      "E2E F-23: zamówienie w dostawie",
    );
    const nazwa = `Kawiarnia Testowa E2E ${randomUUID().slice(0, 8)}`;
    const { dostawaId } = await dodajDostawe(scena, {
      punkt: { id: SEED.kawiarnia, nazwa, adres: "ul. Testowa 4, 00-001 Testowo" },
      typOdbiorcy: "b2b",
      zamowienieId,
      stan: "do_potwierdzenia",
      partiaId: SEED.partiaSmietanka,
      ilosc: 1,
    });

    await zaloguj(page, KONTA.b2b_client);
    await otworzWidokB2B(page, "Dostawy");

    // #179 pkt 4: „Dostawa od:” to nadawca (auto kierowcy z seeda), karta po id dostawy.
    const karta = page.locator(`[data-dostawa="${dostawaId}"]`);
    await expect(karta).toBeVisible({ timeout: 5_000 });
    await expect(karta.getByText(`Dostawa od: ${AUTO_KIEROWCY_SEED}`, { exact: true })).toBeVisible();
    await expect(karta.getByText(`Dostawa od: ${nazwa}`)).toHaveCount(0);
    await potwierdzDostawe(page, dostawaId);
    await expect.poll(() => odczytajDostawe(scena, dostawaId)).toMatchObject({ recipient_confirmed: true });
    // Status zamówienia po potwierdzeniu sprawdza osobny test B-505 (własne konto i punkt klienta).
  });

  test("F-23/K2 B-505 W-85/K2: potwierdzenie dostawy w trasie przez klienta hurtowego zmienia jego zamówienie in_route na delivered", async ({
    page,
  }) => {
    // B-505 (N6, W-30/K2) → N16: przez widok „Dostawy” (usePotwierdzDostawe, potwierdz_dostawe_odbiorcy),
    // bez obejścia hooka; dostawa po „Załaduj” z kierowcą (towar na Auto Testowe 1).
    const klient = await zalozKonto(scena, "b2b_client");
    const punkt = await zalozPunkt(scena, klient.userId, "b2b_virtual");
    const zamowienieId = await dodajZamowienieB2B(
      scena,
      klient.userId,
      "in_route",
      "smietanka",
      1,
      "E2E F-23: zamówienie w dostawie",
    );
    const { dostawaId } = await dodajDostawe(scena, {
      punkt,
      typOdbiorcy: "b2b",
      zamowienieId,
      stan: "w_trasie",
      partiaId: SEED.partiaSmietanka,
      ilosc: 1,
    });

    await zaloguj(page, klient.konto);
    await otworzWidokB2B(page, "Dostawy");
    await expect(
      page.getByRole("region", { name: "W drodze" }).locator(`[data-dostawa="${dostawaId}"]`).getByText(`Dostawa od: ${AUTO_KIEROWCY_SEED}`),
    ).toBeVisible({ timeout: 5_000 });
    await potwierdzDostawe(page, dostawaId);

    await expect.poll(() => odczytajDostawe(scena, dostawaId)).toEqual({ status: "delivered", recipient_confirmed: true });
    await expect.poll(() => odczytajZamowienie(scena, zamowienieId)).toMatchObject({ status: "delivered" });
  });

  test("F-23/K2 B-505 W-30 Z2: potwierdzenie dostawy bez powiązania nie domyka otwartego zamówienia klienta z innej dostawy", async ({
    page,
  }) => {
    const klient = await zalozKonto(scena, "b2b_client");
    const punkt = await zalozPunkt(scena, klient.userId, "b2b_virtual");
    const zamowienieId = await dodajZamowienieB2B(
      scena,
      klient.userId,
      "in_route",
      "smietanka",
      1,
      "E2E F-23: zamówienie w dostawie",
    );
    await dodajDostawe(scena, {
      punkt,
      typOdbiorcy: "b2b",
      zamowienieId,
      stan: "do_potwierdzenia",
      partiaId: SEED.partiaSmietanka,
      ilosc: 1,
    });
    const bezPowiazania: Punkt = { ...punkt, nazwa: `Bez powiązania ${punkt.nazwa}` };
    const { dostawaId } = await dodajDostawe(scena, {
      punkt: bezPowiazania,
      typOdbiorcy: "b2b",
      zamowienieId: null,
      stan: "do_potwierdzenia",
      partiaId: SEED.partiaSmietanka,
      ilosc: 1,
    });

    await zaloguj(page, klient.konto);
    await otworzWidokB2B(page, "Dostawy");
    await potwierdzDostawe(page, dostawaId);
    await expect.poll(() => odczytajDostawe(scena, dostawaId)).toMatchObject({ recipient_confirmed: true });

    expect(await odczytajZamowienie(scena, zamowienieId)).toMatchObject({ status: "in_route" });
  });

  test("F-23/K2 W-31/K2: klient hurtowy bez punktu widzi w „Dostawy” „Brak przypisanej lokalizacji B2B”", async ({
    page,
  }) => {
    const klient = await zalozKonto(scena, "b2b_client");

    await zaloguj(page, klient.konto);
    await otworzWidokB2B(page, "Dostawy");
    await expect(page.getByText("Brak przypisanej lokalizacji B2B", { exact: true })).toBeVisible();
  });
});
