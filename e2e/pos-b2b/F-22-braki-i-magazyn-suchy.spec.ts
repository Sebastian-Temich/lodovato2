import { expect, test, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import {
  SEED,
  aktywneProduktySuche,
  dodajInwentaryzacje,
  dodajOptimumKlasyka,
  dodajRuch,
  nowaScena,
  pozycjeOstatniegoRaportuSuchego,
  sprzatnij,
  zalozKierownikaZPunktem,
  type Scena,
} from "../fikstury/dane-pos-b2b";
import { komunikat, otworzWidokPos } from "./nawigacja";

// F-22 (docs/00-analiza/funkcje/F-22.md), kryteria K1–K3 z „Zachowania do zachowania”; issue #14.
// Każdy test ma własny punkt i kierownika (fikstura): braki i raporty suche nie dotykają Rynku z seeda.

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

/** Karta braku w widoku BRAKI (nazwa pozycji i plakietka „-N”). */
function kartaBraku(page: Page, nazwa: string) {
  return page.locator("div.p-3").filter({ has: page.getByText(nazwa, { exact: true }) });
}

test.describe("F-22: punkt sprzedaży – podgląd braków i raport magazynu suchego", () => {
  test("F-22/K1: punkt bez inwentaryzacji ma w widoku BRAKI „Brak danych”", async ({ page }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);

    await zaloguj(page, kierownik.konto);
    await otworzWidokPos(page, "Zgłoś brak");

    await expect(page.getByRole("heading", { name: "Braki", exact: true })).toBeVisible();
    await expect(page.getByText("Brak danych", { exact: true })).toBeVisible();
    await expect(page.getByText("Wykonaj pierwszą inwentaryzację, aby zobaczyć braki.")).toBeVisible();
  });

  test("F-22/K2: produkt suchy z optimum 10 i ilością 4 daje w raporcie brak 6, liczony w toaście", async ({ page }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);
    const produkty = await aktywneProduktySuche(scena);
    const wafle = produkty.find((p) => p.optimal_qty === 10);
    expect(wafle, "aktywny produkt suchy z optimum 10 (seed: Wafle)").toBeDefined();

    await zaloguj(page, kierownik.konto);
    await otworzWidokPos(page, "Magazyn suchy");
    await expect(page.getByRole("heading", { name: "Magazyn suchy", exact: true })).toBeVisible();

    // Badany produkt: 4 z optimum 10. Pozostałe: ilość równa optimum (bez braku), żeby toast liczył
    // dokładnie badaną pozycję.
    for (const p of produkty) {
      const pole = page
        .locator("div.p-3")
        .filter({ has: page.getByText(p.name, { exact: true }) })
        .getByRole("spinbutton");
      await pole.fill(String(p.id === wafle!.id ? 4 : p.optimal_qty));
    }
    await expect(page.getByText(`${wafle!.name}: brak 6 szt`, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Zapisz i wyślij raport" }).click();

    await expect(komunikat(page, "Raport zapisany")).toBeVisible();
    // W-75 B7 (#146): poprawna odmiana zamiast „1 braków zgłoszonych”.
    await expect(komunikat(page, "1 brak zgłoszony")).toBeVisible();
    // Po zapisie powrót na Start (#121, W-67; w dzisiejszym wyglądzie: ekran kafelków).
    await expect(page.locator('[data-zadanie="inwentaryzacja"]')).toBeVisible();

    await expect
      .poll(async () =>
        (await pozycjeOstatniegoRaportuSuchego(scena, kierownik.punkt.id)).find((i) => i.product_id === wafle!.id),
      )
      .toEqual({ product_id: wafle!.id, current_qty: 4, optimal_qty: 10, shortage_qty: 6 });
  });

  test("F-22/K3: dostawa uzupełniająca brak usuwa go z widoku BRAKI bez nowej inwentaryzacji", async ({ page }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);
    await dodajOptimumKlasyka(scena, kierownik.punkt.id, "strawberry", 2);
    await dodajInwentaryzacje(scena, kierownik.punkt.id, kierownik.userId, [{ smak: "smietanka", szafa: 1 }]);

    await zaloguj(page, kierownik.konto);
    await otworzWidokPos(page, "Zgłoś brak");
    await expect(page.getByText("Klasyki", { exact: true })).toBeVisible();
    await expect(kartaBraku(page, "Truskawka").getByText("-2", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Braki znikają automatycznie po dostawie lub korekcie, jeśli stan został już uzupełniony."),
    ).toBeVisible();

    // Dostawa 2 kuwet Truskawki do punktu (ruch `delivery`, jak po potwierdzeniu kierowcy).
    await dodajRuch(scena, {
      partiaId: SEED.partiaTruskawka,
      z: SEED.mroznia,
      do: kierownik.punkt.id,
      ilosc: 2,
      typ: "delivery",
      autorId: SEED.kierowca,
      uwagi: "E2E F-22/K3: dostawa uzupełniająca brak",
    });
    // Nowa nawigacja zamiast page.reload(): reload na webkit bywa przerywany („internal error”).
    await page.goto("/pos");
    await otworzWidokPos(page, "Zgłoś brak");

    await expect(page.getByText("Brak braków!", { exact: true })).toBeVisible();
    await expect(kartaBraku(page, "Truskawka")).toHaveCount(0);
  });
});
