import { expect, test } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { KLUCZ_WIDOKU_POS, WIDOKI_POS } from "./nawigacja";

// F-24 (docs/00-analiza/funkcje/F-24.md), kryteria K1–K2 z „Zachowania do zachowania”; issue #14.
// F-24 nie ma punktu wejścia (martwy kod DailyReportForm, SalesPanel, PinPadModal, ReportShortageForm i
// DriverDashboard usunięty w #152, W-77), więc testy sprawdzają brak tych ekranów od strony użytkownika.
// Wejście: /login kontem pos_leader z seeda (tylko odczyt).

/** Adresy, pod którymi mógłby być osobny panel kierowcy (nie ma takiej trasy). */
const ADRESY_PANELU_KIEROWCY = ["/driver", "/kierowca", "/driver-dashboard", "/trasa", "/index"];

test.describe("F-24: punkt sprzedaży – raport dzienny, sprzedaż z PIN-em i ręczne zgłoszenia (brak ekranów)", () => {
  test("F-24/K1: ekran główny /pos ma dokładnie sześć kafelków, bez raportu dziennego i sprzedaży", async ({
    page,
  }) => {
    await zaloguj(page, KONTA.pos_leader);
    await expect(page.getByRole("heading", { name: "Punkt Testowy Rynek", exact: true })).toBeVisible();

    // Od #121 (W-67, design v2) kafelki to pozycje paska i „Więcej” (+ Start): dokładnie widoki sześciu
    // dzisiejszych kafelków, bez raportu dziennego i sprzedaży.
    await page.getByRole("button", { name: "Więcej", exact: true }).filter({ visible: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const widoki = await page.locator("[data-widok]").evaluateAll((el) => el.map((e) => e.getAttribute("data-widok")));
    // T58 (#205, W-82): „Instrukcja” to pomoc poza kafelkami ekranu (ADR-037), ostatnia w „Więcej”.
    expect(widoki.at(-1)).toBe("pos.instrukcja");
    const kafelki = widoki.filter((w) => w !== "pos.instrukcja");
    expect([...kafelki].sort()).toEqual(["pos.start", ...WIDOKI_POS.map((k) => KLUCZ_WIDOKU_POS[k])].sort());
    await expect(page.getByRole("heading", { name: /raport dzienny|sprzedaż|zgłoś braki|zamów lody/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /raport dzienny|sprzedaż|zgłoś braki|zamów lody/i })).toHaveCount(0);
  });

  test("F-24/K2: żadna trasa aplikacji nie prowadzi do panelu kierowcy innego niż /logistics", async ({ page }) => {
    await zaloguj(page, KONTA.pos_leader);
    await expect(page.locator('a[href*="driver"], a[href*="kierowc"]')).toHaveCount(0);

    for (const adres of ADRESY_PANELU_KIEROWCY) {
      await page.goto(adres);
      await expect(page.getByRole("heading", { name: "404", exact: true }), adres).toBeVisible();
      await expect(page.getByText("Nie znaleziono strony"), adres).toBeVisible();
    }
  });
});
