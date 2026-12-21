import { expect, test, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import {
  SEED,
  dodajDostawe,
  dodajInwentaryzacje,
  nowaScena,
  sprzatnij,
  zalozKierownikaZPunktem,
  zalozKonto,
  type Scena,
} from "../fikstury/dane-pos-b2b";
import { otworzWidokPos, przyciskWstecz } from "./nawigacja";

// F-20 (docs/00-analiza/funkcje/F-20.md), kryteria K1–K4 z „Zachowania do zachowania”; issue #14.
// Wejście: /login kontem pos_leader, potem /pos i kafelki. Dane spoza seeda: e2e/fikstury/dane-pos-b2b.ts.
// Od #121 (W-67, design v2) ekran główny to Start z zadaniami dnia, a kafelki to pozycje paska (od T74, #255, bez „Więcej”):
// zmienione tylko selektory (zadanie Startu zamiast kafelka), oczekiwania danych bez zmian.

/** Zadanie dnia na Starcie /pos (src/components/pos/StartPunktu.tsx, atrybut data-zadanie). */
function zadanieStartu(page: Page, nazwa: "inwentaryzacja" | "dostawy" | "braki") {
  return page.locator(`[data-zadanie="${nazwa}"]`);
}

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

test.describe("F-20: punkt sprzedaży – ekran główny, stan punktu i historia", () => {
  test("F-20/K1: pos_leader bez punktu z jego leader_id widzi „Brak przypisanej lokalizacji”", async ({ page }) => {
    const { konto } = await zalozKonto(scena, "pos_leader");

    await zaloguj(page, konto);

    await expect(page.getByRole("heading", { name: "Brak przypisanej lokalizacji" })).toBeVisible();
    await expect(
      page.getByText("Skontaktuj się z administratorem, aby przypisać Ci punkt sprzedaży."),
    ).toBeVisible();
    await expect(page.locator("[data-widok]")).toHaveCount(0);
  });

  test("F-20/K2: dwie dostawy czekające na potwierdzenie dają kafelek DOSTAWY „2 do potwierdzenia”, wyróżniony", async ({
    page,
  }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);
    for (let i = 0; i < 2; i += 1) {
      await dodajDostawe(scena, {
        punkt: kierownik.punkt,
        typOdbiorcy: "pos",
        zamowienieId: null,
        stan: "do_potwierdzenia",
        partiaId: SEED.partiaSmietanka,
        ilosc: 1,
      });
    }

    await zaloguj(page, kierownik.konto);
    await expect(page.getByRole("heading", { name: kierownik.punkt.nazwa, exact: true })).toBeVisible();

    const dostawy = zadanieStartu(page, "dostawy");
    await expect(dostawy.getByText("2 do potwierdzenia", { exact: true })).toBeVisible();
    await expect(dostawy).toHaveClass(/bg-brand-peach\/20/);
    // Kontrola: zadanie bez wyróżnienia (Braki) nie ma tła wyróżnienia.
    await expect(zadanieStartu(page, "braki")).not.toHaveClass(/bg-brand-peach\/20/);
  });

  test("F-20/K3: smak z ilością 2 lub mniej daje w nagłówku plakietkę „niski stan”", async ({ page }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);
    await dodajInwentaryzacje(scena, kierownik.punkt.id, kierownik.userId, [
      { smak: "czekolada", szafa: 1 },
      { smak: "smietanka", szafa: 5 },
    ]);

    await zaloguj(page, kierownik.konto);

    await expect(page.getByRole("heading", { name: kierownik.punkt.nazwa, exact: true })).toBeVisible();
    await expect(page.getByText("Stan: 6 szt", { exact: true })).toBeVisible();
    await expect(page.getByText("1 niski stan", { exact: true })).toBeVisible();
  });

  test("F-20/K4: kafelek HISTORIA pokazuje trzy sekcje i przycisk powrotu do ekranu głównego", async ({ page }) => {
    await zaloguj(page, KONTA.pos_leader);
    await expect(page.getByRole("heading", { name: "Punkt Testowy Rynek", exact: true })).toBeVisible();
    await expect(page.locator("[data-zadanie]")).toHaveCount(3);

    await otworzWidokPos(page, "Historia");

    await expect(page.getByText("Historia operacyjna POS", { exact: true })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Inwentaryzacje \(\d+\)$/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Zapotrzebowania \(\d+\)$/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Dostawy \(\d+\)$/ })).toBeVisible();

    await expect(page.getByRole("heading", { name: "Historia inwentaryzacji" })).toBeVisible();
    await page.getByRole("tab", { name: /^Zapotrzebowania/ }).click();
    await expect(page.getByRole("heading", { name: "Historia zapotrzebowań" })).toBeVisible();
    await page.getByRole("tab", { name: /^Dostawy/ }).click();
    await expect(page.getByRole("heading", { name: "Historia dostaw" })).toBeVisible();

    await przyciskWstecz(page, "Historia dostaw").click();

    await expect(page.getByRole("heading", { name: "Historia dostaw" })).toHaveCount(0);
    await expect(page).toHaveURL(/[?&]widok=start(&|$)/);
    await expect(zadanieStartu(page, "inwentaryzacja")).toBeVisible();
  });
});
