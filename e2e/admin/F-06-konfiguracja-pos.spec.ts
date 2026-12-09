import { expect, test, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import {
  pobierz,
  usunKonto,
  usunLokalizacjeF0609,
  usunProduktSuchy,
  wstawInwentaryzacjeZPustymi,
  wstawRaportSuchy,
  zalozKonto,
  zalozLokalizacjeF0609,
  zalozProduktSuchy,
} from "../fikstury/dane-admin";
import { otworzWidok } from "../wspolne/menu";
import { otworzPanelAdmina, przejdzDoZakladki } from "./nawigacja";

// F-06 (docs/00-analiza/funkcje/F-06.md): konfiguracja punktów sprzedaży i magazyn suchy; kryteria
// K1–K3 z „Zachowania do zachowania”; issue #12. Dane spoza seeda: punkt `pos` z nowym kontem
// pos_leader, produkty suche i raporty suche testu (e2e/fikstury/dane-admin.ts), sprzątane po teście.

/** Toasty Radix (src/hooks/use-toast): region „Notifications (F8)”, bez kopii dla czytnika ekranu. */
function toasty(page: Page) {
  return page.getByRole("region", { name: "Notifications (F8)" });
}

test.describe("F-06: konfiguracja POS i magazyn suchy", () => {
  test("F-06/K1: zapis pojemności witryny daje „Zapisano pojemność”, a panel punktu pokazuje nową zajętość", async ({
    page,
    browser,
  }) => {
    const lider = await zalozKonto({ prefiks: "f06-lider", rola: "pos_leader" });
    const punkt = await zalozLokalizacjeF0609({
      prefiks: "Punkt E2E F06",
      typ: "pos",
      liderId: lider.id,
      witryna: 2,
      szafa: 4,
    });
    // 3 puste kuwety z inwentaryzacji: zajętość 3, pojemność 2 + 4 = 6.
    await wstawInwentaryzacjeZPustymi(punkt.id, lider.id, 3);
    const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    try {
      await otworzPanelAdmina(page, "Konfig. POS");
      await page.getByRole("combobox").click();
      await page.getByRole("option", { name: punkt.nazwa, exact: true }).click();
      await expect(page.getByText(`Pojemność punktu — ${punkt.nazwa}`)).toBeVisible();
      await expect(page.getByText("Razem: 6 miejsc", { exact: true })).toBeVisible();

      // Pole „Witryna (miejsca)” (Label bez htmlFor, więc input obok etykiety); zapis przy opuszczeniu pola.
      const witryna = page.getByText("Witryna (miejsca)", { exact: true }).locator("xpath=following-sibling::input");
      await witryna.fill("9");
      await witryna.press("Tab");

      await expect(toasty(page).getByText("Zapisano pojemność", { exact: true })).toBeVisible();
      await expect(page.getByText("Razem: 13 miejsc", { exact: true })).toBeVisible();
      await expect
        .poll(async () => {
          const [lok] = await pobierz<{ display_capacity: number; freezer_capacity: number }>(
            "pos_locations",
            `select=display_capacity,freezer_capacity&id=eq.${punkt.id}`,
          );
          return lok;
        })
        .toEqual({ display_capacity: 9, freezer_capacity: 4 });

      // Panel punktu (F-20): zajętość 3 / 13, witryna 0 / 9, wolne 10.
      const p = await ctx.newPage();
      await zaloguj(p, lider);
      await expect(p.getByRole("heading", { name: punkt.nazwa })).toBeVisible();
      const zajetosc = p.getByText("Zajętość", { exact: true }).locator("xpath=../..");
      await expect(zajetosc).toContainText("3 / 13");
      await expect(zajetosc).toContainText("Wolne: 10");
      await expect(p.getByText("Witryna", { exact: true }).locator("xpath=../..")).toContainText("0 / 9");
    } finally {
      await ctx.close();
      await usunLokalizacjeF0609(punkt.id);
      await usunKonto(lider.id);
    }
  });

  test("F-06/K2: produkt suchy oznaczony jako nieaktywny nie pojawia się w formularzu magazynu suchego punktu", async ({
    page,
    browser,
  }) => {
    const lider = await zalozKonto({ prefiks: "f06-suche", rola: "pos_leader" });
    const punkt = await zalozLokalizacjeF0609({ prefiks: "Punkt E2E F06 suche", typ: "pos", liderId: lider.id });
    const zostaje = await zalozProduktSuchy({ prefiks: "Suchy E2E aktywny", aktywny: true });
    const wylaczany = await zalozProduktSuchy({ prefiks: "Suchy E2E wylaczany", aktywny: true });
    const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    try {
      await otworzPanelAdmina(page, "Mag. Suchy");
      const wiersz = page.getByRole("row").filter({ hasText: wylaczany.nazwa });
      const przelacznik = wiersz.getByRole("switch");
      await expect(przelacznik).toHaveAttribute("aria-checked", "true");
      await przelacznik.click();
      await expect(przelacznik).toHaveAttribute("aria-checked", "false");
      await expect
        .poll(async () => {
          const [produkt] = await pobierz<{ is_active: boolean }>("dry_products", `select=is_active&id=eq.${wylaczany.id}`);
          return produkt?.is_active;
        })
        .toBe(false);

      // Formularz „Magazyn suchy” w panelu punktu (F-22).
      const p = await ctx.newPage();
      await zaloguj(p, lider);
      await otworzWidok(p, "pos.magazyn_suchy");
      await expect(p.getByRole("heading", { name: "Magazyn suchy", exact: true })).toBeVisible();
      await expect(p.getByText(zostaje.nazwa, { exact: true })).toBeVisible();
      await expect(p.getByText(wylaczany.nazwa, { exact: true })).toHaveCount(0);
      // Nieaktywny produkt z seeda („Łyżeczki”) też nie występuje.
      await expect(p.getByText("Łyżeczki", { exact: true })).toHaveCount(0);
    } finally {
      await ctx.close();
      await usunProduktSuchy(zostaje.id);
      await usunProduktSuchy(wylaczany.id);
      await usunLokalizacjeF0609(punkt.id);
      await usunKonto(lider.id);
    }
  });

  test("F-06/K3: bez raportów z brakami sekcja braków pokazuje „Brak braków”", async ({ page }) => {
    // Seed ma raport Rynku z brakiem (F-02), więc stan „brak raportów z brakami” daje odpowiedź
    // PostgREST bez raportów dla zapytania zakładki (useDryShortages); bazy nie zmieniamy. Od #93
    // (W-53) zakładka czyta widok braki_suche_najnowsze, a na starej bazie raporty punktów: oba puste.
    await page.route(/\/rest\/v1\/(dry_stock_reports|braki_suche_najnowsze)\?/, async (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });

    await otworzPanelAdmina(page, "Mag. Suchy");
    const braki = page.getByRole("tab", { name: /^Braki \(\d+\)$/ });
    await expect(braki).toHaveText("Braki (0)");
    await braki.click();

    await expect(page.getByText("Braki magazynu suchego", { exact: true })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Brak braków", exact: true })).toBeVisible();
  });

  test("F-06/K3: sekcja braków bierze tylko ostatni raport punktu, a kafelek „Braki Suche” ma tę samą liczbę (B-321)", async ({
    page,
  }) => {
    const lider = await zalozKonto({ prefiks: "f06-braki", rola: "pos_leader" });
    const punkt = await zalozLokalizacjeF0609({ prefiks: "Punkt E2E F06 braki", typ: "pos", liderId: lider.id });
    const produkt = await zalozProduktSuchy({ prefiks: "Suchy E2E braki", aktywny: true, optimum: 10 });
    try {
      // Starszy raport z brakiem 9, nowszy bez braku: aktualnie punkt nie ma braków.
      await wstawRaportSuchy({
        lokalizacjaId: punkt.id,
        autorId: lider.id,
        godzinTemu: 48,
        pozycje: [{ produktId: produkt.id, obecnie: 1, optimum: 10 }],
      });
      await wstawRaportSuchy({
        lokalizacjaId: punkt.id,
        autorId: lider.id,
        godzinTemu: 1,
        pozycje: [{ produktId: produkt.id, obecnie: 10, optimum: 10 }],
      });

      await otworzPanelAdmina(page, "Mag. Suchy");
      const zakladkaBrakow = page.getByRole("tab", { name: /^Braki \(\d+\)$/ });
      await zakladkaBrakow.click();
      await expect(page.getByText("Braki magazynu suchego", { exact: true })).toBeVisible();
      // Kontrola, że tabela się wczytała: brak z raportu Rynku z seeda jest widoczny.
      await expect(page.getByRole("row").filter({ hasText: "Punkt Testowy Rynek" }).first()).toBeVisible();

      await expect(page.getByRole("row").filter({ hasText: punkt.nazwa })).toHaveCount(0);

      // W-53/K2: liczba w „Braki (N)” = wiersze tabeli = kafelek „Braki Suche” na pulpicie.
      const wiersze = page.getByRole("row").filter({ has: page.getByRole("cell") });
      const n = await wiersze.count();
      expect(n).toBeGreaterThan(0);
      await expect(zakladkaBrakow).toHaveText(`Braki (${n})`);

      await przejdzDoZakladki(page, "Pulpit");
      // Kafelek KPI z KPICards.tsx (Card `border-2 cursor-pointer`), wartość w akapicie `font-black`.
      const kafelek = page
        .locator("div.border-2.cursor-pointer")
        .filter({ has: page.getByText("Braki Suche", { exact: true }) });
      await expect(kafelek.locator("p.font-black")).toHaveText(String(n));
    } finally {
      await usunLokalizacjeF0609(punkt.id);
      await usunProduktSuchy(produkt.id);
      await usunKonto(lider.id);
    }
  });
});
