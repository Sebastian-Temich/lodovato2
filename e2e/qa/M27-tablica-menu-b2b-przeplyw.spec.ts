import type { Locator, Page } from "@playwright/test";
import { atrapaMap, expect, test } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// QA M27 (N17, W-90, W-91, regresja N16 W-85/W-87; scenariusze O-5 i O-6 planu): przepływ przez dwie
// funkcje M27. Logistyk na 1024 px (tablica w jednym rzędzie z przewijaniem w bok, W-90/K2) ładuje
// zamówienie B2B z kolumny „Do załadunku” na auto kierowcy; klient B2B na telefonie 390 px otwiera
// „Dostawy” jednym kliknięciem z dolnego paska bez „Więcej” (W-91/K2) i potwierdza dostawę; u logistyka
// karta trafia do ostatniej kolumny „Dostarczone”, do której przewija się kontener tablicy.
// Dane kluczem service_role (fikstura dane-operacje), konta i lokalizacje z unikalnym znacznikiem.

/** Odświeżanie kolumn co 30 s (zapas zmian na żywo) z zapasem na zapytanie i render. */
const CZAS_ODSWIEZENIA = 45_000;

function tablica(page: Page): Locator {
  return page.getByRole("region", { name: "Tablica zamówień" });
}

function kafel(page: Page, kolumna: string, tekst: string): Locator {
  return tablica(page)
    .getByRole("region", { name: kolumna })
    .locator("div.border-2")
    .filter({ has: page.getByRole("heading", { level: 3, name: tekst, exact: true }) });
}

test.describe("QA M27: tablica w jednym rzędzie i menu klienta B2B w jednym przepływie dostawy", () => {
  test("W-90/K1–K2, W-91/K1–K2, W-85, W-87: logistyk ładuje na 1024 px, klient potwierdza z dolnego paska, karta w „Dostarczone”", async ({
    page,
    browser,
    dane,
  }) => {
    test.setTimeout(150_000);
    const logistyk = await dane.konto("logistics", "Logistyk QA M27");
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca QA M27");
    const klient = await dane.konto("b2b_client", "Klient QA M27");
    const odbiorca = await dane.lokalizacja("b2b_virtual", "Hurt QA M27", klient.id);
    const smak = await dane.smak("QA M27");
    const partia = await dane.partia(smak, { ilosc: 3, wiekGodzin: 72 });
    const zamowienie = await dane.zamowienieB2b(klient.id, "ready_for_dispatch", [{ smak, ilosc: 1 }]);
    const { order_number: numer } = await dane.wiersz<{ order_number: string }>("b2b_orders", zamowienie, "order_number");

    // Logistyk na 1024 px: pięć kolumn w jednym rzędzie, kontener przewija się w bok.
    await page.setViewportSize({ width: 1024, height: 900 });
    await atrapaMap(page);
    await page.goto("/login");
    await zaloguj(page, logistyk);
    await otworzWidok(page, "logistyka.kompletacja");
    await expect(page).toHaveURL(/\/logistics\?(.*&)?widok=kompletacja(&|$)/);
    const kontener = tablica(page);
    await expect(kontener).toBeVisible();
    expect(await kontener.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    // Kolumny jak w W-90: sekcje siatki kontenera, w kolejności DOM.
    const gory = await kontener.evaluate((el) =>
      Array.from(el.querySelectorAll<HTMLElement>(":scope > div > section")).map((s) => Math.round(s.getBoundingClientRect().top)),
    );
    expect(gory).toHaveLength(5);
    expect(new Set(gory).size).toBe(1);

    // „Załaduj na auto” z kolumny „Do załadunku” z wyborem kierowcy.
    const doZaladunku = kafel(page, "Do załadunku", klient.imie);
    const przycisk = doZaladunku.getByRole("button", { name: "Załaduj na auto" });
    await przycisk.scrollIntoViewIfNeeded();
    await przycisk.click();
    const okno = page.getByRole("dialog", { name: "Załaduj na auto" });
    await okno.getByRole("combobox", { name: "Kierowca" }).click();
    await page.getByRole("option").filter({ hasText: kierowca.imie }).click();
    await okno.getByRole("button", { name: "Załaduj", exact: true }).click();
    await expect(okno).toHaveCount(0);
    await expect(kafel(page, "W trasie", klient.imie)).toHaveCount(1);
    await expect.poll(async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status).toBe("in_route");
    expect(await dane.stan(partia.id, auto.id)).toBe(1);

    // Klient B2B na telefonie: „Dostawy” w dolnym pasku, bez „Więcej”.
    const kontekstKlienta = await browser.newContext({ viewport: { width: 390, height: 844 } });
    try {
      const strona = await kontekstKlienta.newPage();
      await atrapaMap(strona);
      await strona.goto("/login");
      await zaloguj(strona, klient);
      await expect(strona).toHaveURL(/\/b2b(\?|$)/);
      const pasek = strona.getByRole("navigation", { name: "Nawigacja panelu" });
      await expect(pasek.getByRole("button")).toHaveCount(6);
      await expect(strona.getByRole("button", { name: "Więcej", exact: true })).toHaveCount(0);
      await pasek.locator('[data-widok="b2b.dostawy"]').click();
      await expect(strona).toHaveURL(/\/b2b\?widok=dostawy$/);
      await expect(strona.getByRole("dialog")).toHaveCount(0);

      const dostawa = strona.getByRole("region", { name: "W drodze" }).locator("[data-dostawa]");
      await expect(dostawa).toHaveCount(1);
      await expect(dostawa.getByText(numer, { exact: true })).toBeVisible();
      await dostawa.getByRole("button", { name: "Potwierdzam dostawę" }).click();
      await strona.getByRole("alertdialog", { name: "Potwierdzenie dostawy" }).getByRole("button", { name: "Tak, potwierdzam" }).click();
      await expect(strona.getByText("Dostawa potwierdzona.", { exact: true })).toBeVisible();
    } finally {
      await kontekstKlienta.close();
    }

    // U logistyka karta w ostatniej kolumnie; kontener przewija się do niej, nagłówek strony zostaje.
    const dostarczone = kafel(page, "Dostarczone", klient.imie);
    await expect(dostarczone).toHaveCount(1, { timeout: CZAS_ODSWIEZENIA });
    await dostarczone.scrollIntoViewIfNeeded();
    await expect(dostarczone).toBeInViewport();
    await expect(dostarczone.getByText(numer, { exact: true })).toBeVisible();
    expect(await kontener.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await expect(page.locator("header").first()).toBeInViewport();
    await expect.poll(async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status).toBe("delivered");
    expect(await dane.stan(partia.id, odbiorca.id)).toBe(1);
    expect(await dane.stan(partia.id, auto.id)).toBe(0);
  });
});
