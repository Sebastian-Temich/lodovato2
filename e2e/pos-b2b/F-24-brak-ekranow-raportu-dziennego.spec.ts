import { expect, test } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { KAFELKI_POS } from "./nawigacja";

// F-24 (docs/00-analiza/funkcje/F-24.md), kryteria K1–K2 z „Zachowania do zachowania”; issue #14.
// F-24 nie ma punktu wejścia (martwy kod: DailyReportForm, SalesPanel, PinPadModal, ReportShortageForm,
// POSOrderForm, DriverDashboard), więc testy sprawdzają brak tych ekranów od strony użytkownika.
// Wejście: /login kontem pos_leader z seeda (tylko odczyt).

/** Adresy, pod którymi mógłby być osobny panel kierowcy (strona DriverDashboard nie ma trasy). */
const ADRESY_PANELU_KIEROWCY = ["/driver", "/kierowca", "/driver-dashboard", "/trasa", "/index"];

test.describe("F-24: punkt sprzedaży – raport dzienny, sprzedaż z PIN-em i ręczne zgłoszenia (brak ekranów)", () => {
  test("F-24/K1: ekran główny /pos ma dokładnie sześć kafelków, bez raportu dziennego i sprzedaży", async ({
    page,
  }) => {
    await zaloguj(page, KONTA.pos_leader);
    await expect(page.getByRole("heading", { name: "Punkt Testowy Rynek", exact: true })).toBeVisible();

    await expect(page.locator("div.cursor-pointer h3")).toHaveText([...KAFELKI_POS]);
    await expect(page.getByRole("heading", { name: /raport dzienny|sprzedaż|zgłoś braki|zamów lody/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /raport dzienny|sprzedaż|zgłoś braki|zamów lody/i })).toHaveCount(0);
  });

  test("F-24/K2: żadna trasa aplikacji nie prowadzi do panelu kierowcy innego niż /logistics", async ({ page }) => {
    await zaloguj(page, KONTA.pos_leader);
    await expect(page.locator('a[href*="driver"], a[href*="kierowc"]')).toHaveCount(0);

    for (const adres of ADRESY_PANELU_KIEROWCY) {
      await page.goto(adres);
      await expect(page.getByRole("heading", { name: "404", exact: true }), adres).toBeVisible();
      await expect(page.getByText("Oops! Page not found"), adres).toBeVisible();
    }
  });
});
