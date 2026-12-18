import type { Page } from "@playwright/test";
import { atrapaMap, expect, karta, test, type KontoTestowe } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// W-72 (issue #144, T44): kolumna „W trasie” w Kompletacji logistyki. Logistyk wchodzi od logowania na
// /logistics i otwiera Kompletację wspólnym pomocnikiem (/logistics?widok=kompletacja). Dane testu
// kluczem service_role (fikstura dane-operacje), konta testu z unikalnym znacznikiem.
// - K1: zamówienie B2B załadowane (in_route) jest w „W trasie”.
// - K2: zapotrzebowanie punktu na trasie kierowcy (punkt trasy pending) jest w „W trasie” z kierowcą.
// - K3: kierowca potwierdza dostawę na swoim urządzeniu (drugi kontekst przeglądarki, potwierdz_dostawe),
//   a kafelek znika z otwartej Kompletacji bez przeładowania (odświeżanie zapytania co 30 s, jak
//   dzisiejsza lista dostaw; zmiany na żywo W-71 to T48).

/** Odświeżanie kolumny co 30 s (useZamowieniaWTrasie) z zapasem na zapytanie i render. */
const CZAS_ODSWIEZENIA = 45_000;

async function otworzKompletacje(page: Page, logistyk: KontoTestowe): Promise<void> {
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, logistyk);
  await otworzWidok(page, "logistyka.kompletacja");
  await expect(page).toHaveURL(/\/logistics\?(.*&)?widok=kompletacja(&|$)/);
}

function kolumnaWTrasie(page: Page) {
  return page.getByRole("region", { name: "W trasie" });
}

test.describe("W-72 Kompletacja: kolumna „W trasie”", () => {
  test("W-72/K1: zamówienie B2B załadowane (in_route) jest w kolumnie „W trasie” z numerem zamówienia", async ({ page, dane }) => {
    const logistyk = await dane.konto("logistics", "Logistyk K1");
    const klient = await dane.konto("b2b_client", "Klient K1");
    const smak = await dane.smak("W trasie K1");
    const zamowienie = await dane.zamowienieB2b(klient.id, "in_route", [{ smak, ilosc: 2 }]);
    const { order_number: numer } = await dane.wiersz<{ order_number: string }>("b2b_orders", zamowienie, "order_number");

    await otworzKompletacje(page, logistyk);

    const kafel = kolumnaWTrasie(page).locator("div.border-2").filter({ has: page.getByText(klient.imie, { exact: true }) });
    await expect(kafel).toHaveCount(1);
    await expect(kafel.getByText(numer, { exact: true })).toBeVisible();
    await expect(kafel.getByText("Pozycje: 1", { exact: true })).toBeVisible();
    await expect(kafel.getByRole("button")).toHaveCount(0);
    // Pozostałe kolumny go nie mają.
    for (const inna of ["Do przyjęcia", "Do spakowania", "Do załadunku"]) {
      await expect(page.getByRole("region", { name: inna }).getByText(klient.imie, { exact: true })).toHaveCount(0);
    }
  });

  test("W-72/K2: zapotrzebowanie punktu na trasie kierowcy jest w „W trasie” z nazwą punktu i kierowcą", async ({ page, dane }) => {
    const logistyk = await dane.konto("logistics", "Logistyk K2");
    const { konto: kierowca } = await dane.kontoZAutem("driver", "Kierowca K2");
    const punkt = await dane.lokalizacja("pos", "Punkt K2");
    const zapotrzebowanie = await dane.zapotrzebowanie(punkt, logistyk.id, "in_route", [
      { typ: "category", klucz: "Owocowe", ilosc: 2 },
      { typ: "classic", klucz: "cream", ilosc: 1 },
    ]);
    const zlecenie = await dane.zlecenie("pos", punkt, zapotrzebowanie);
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: punkt, zlecenieId: zlecenie, pozycje: [] });

    await otworzKompletacje(page, logistyk);

    const kafel = kolumnaWTrasie(page).locator("div.border-2").filter({ has: page.getByText(punkt.nazwa, { exact: true }) });
    await expect(kafel).toHaveCount(1);
    await expect(kafel.getByText(`Kierowca: ${kierowca.imie}`, { exact: true })).toBeVisible();
    await expect(kafel.getByText("Pozycje: 2", { exact: true })).toBeVisible();
    await expect(kafel.getByRole("button")).toHaveCount(0);
  });

  test("W-72/K3: po potwierdzeniu dostawy przez kierowcę kafelek znika z „W trasie” bez przeładowania", async ({
    page,
    browser,
    dane,
  }) => {
    test.fixme(true, "N16: stary przebieg dostawy wyłączony w T63, nowy przebieg w T64 #222");
    test.setTimeout(120_000);
    const logistyk = await dane.konto("logistics", "Logistyk K3");
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca K3");
    const klient = await dane.konto("b2b_client", "Klient K3");
    const odbiorca = await dane.lokalizacja("b2b_virtual", "Hurt K3", klient.id);
    const smak = await dane.smak("W trasie K3");
    const partia = await dane.partia(smak, { ilosc: 2, wiekGodzin: 72 });
    await dane.naAuto(partia, auto, 2);
    const zamowienie = await dane.zamowienieB2b(klient.id, "in_route", [{ smak, ilosc: 2 }]);
    const zlecenie = await dane.zlecenie("b2b", odbiorca, zamowienie);
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca, zlecenieId: zlecenie, pozycje: [{ partia, ilosc: 2 }] });

    // Logistyk: kafelek w „W trasie”, znacznik strony do sprawdzenia, że nie było przeładowania.
    await otworzKompletacje(page, logistyk);
    const kafel = kolumnaWTrasie(page).locator("div.border-2").filter({ has: page.getByText(klient.imie, { exact: true }) });
    await expect(kafel).toHaveCount(1);
    await expect(kafel.getByText(`Kierowca: ${kierowca.imie}`, { exact: true })).toBeVisible();
    await page.evaluate(() => {
      (window as unknown as { __w72BezPrzeladowania?: boolean }).__w72BezPrzeladowania = true;
    });

    // Kierowca na swoim urządzeniu: Trasy, punkt dostawy, potwierdzenie (potwierdz_dostawe).
    const kontekstKierowcy = await browser.newContext();
    try {
      const strona = await kontekstKierowcy.newPage();
      await atrapaMap(strona);
      await strona.goto("/login");
      await zaloguj(strona, kierowca);
      await otworzWidok(strona, "logistyka.trasy");
      await karta(strona, odbiorca.nazwa).getByRole("button", { name: "ROZPOCZNIJ" }).click();
      await expect(strona.getByText("Towar do wydania (2 szt)")).toBeVisible();
      await strona.getByRole("button", { name: "POTWIERDŹ DOSTAWĘ" }).click();
      await expect(strona.getByText("Dostawa potwierdzona!", { exact: true })).toBeVisible();
    } finally {
      await kontekstKierowcy.close();
    }
    await expect
      .poll(async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status)
      .toBe("delivered");

    // Logistyk: kafelek znika z otwartej Kompletacji, ta sama strona (bez przeładowania).
    await expect(kafel).toHaveCount(0, { timeout: CZAS_ODSWIEZENIA });
    await expect(page).toHaveURL(/[?&]widok=kompletacja(&|$)/);
    expect(
      await page.evaluate(() => (window as unknown as { __w72BezPrzeladowania?: boolean }).__w72BezPrzeladowania),
    ).toBe(true);
  });
});
