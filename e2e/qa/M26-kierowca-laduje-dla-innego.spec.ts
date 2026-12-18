import type { Page } from "@playwright/test";
import { atrapaMap, expect, test, type KontoTestowe } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// QA M26 (N16, W-85, W-86, W-87; scenariusze O-6 i O-7 planu): przepływ przez trzy funkcje N16.
// Kierowca A na tablicy (W-86: panel jak logistyk) ładuje zamówienie B2B na auto kierowcy B
// (W-85/K1), klient potwierdza dostawę (W-85/K2, K3), a u kierowcy A karta przechodzi z „W trasie”
// do „Dostarczone” bez przeładowania (W-87/K3). Towar przechodzi z auta B do klienta.
// Dane kluczem service_role (fikstura dane-operacje), konta i lokalizacje z unikalnym znacznikiem.

/** Odświeżanie kolumn co 30 s (zapas zmian na żywo) z zapasem na zapytanie i render. */
const CZAS_ODSWIEZENIA = 45_000;

async function zalogujNaWidok(page: Page, konto: KontoTestowe, widok: Parameters<typeof otworzWidok>[1]): Promise<void> {
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, konto);
  await otworzWidok(page, widok);
}

function kafel(page: Page, kolumna: string, tekst: string) {
  return page
    .getByRole("region", { name: kolumna })
    .locator("div.border-2")
    .filter({ has: page.getByText(tekst, { exact: true }) });
}

test.describe("QA M26: kierowca ładuje dla innego kierowcy, odbiorca potwierdza, karta w „Dostarczone”", () => {
  test("W-86/K2, W-85/K1–K3, W-87/K3: kierowca A ładuje zamówienie na auto kierowcy B; po potwierdzeniu klienta karta u A przechodzi do „Dostarczone”", async ({
    page,
    browser,
    dane,
  }) => {
    test.setTimeout(150_000);
    const kierowcaA = await dane.konto("driver", "Kierowca A QA M26");
    const { konto: kierowcaB, auto: autoB } = await dane.kontoZAutem("driver", "Kierowca B QA M26");
    const klient = await dane.konto("b2b_client", "Klient QA M26");
    const odbiorca = await dane.lokalizacja("b2b_virtual", "Hurt QA M26", klient.id);
    const smak = await dane.smak("QA M26");
    const partia = await dane.partia(smak, { ilosc: 4, wiekGodzin: 72 });
    const zamowienie = await dane.zamowienieB2b(klient.id, "ready_for_dispatch", [{ smak, ilosc: 2 }]);
    const { order_number: numer } = await dane.wiersz<{ order_number: string }>("b2b_orders", zamowienie, "order_number");

    // Kierowca A w Kompletacji: „Załaduj na auto” z wyborem kierowcy B.
    await zalogujNaWidok(page, kierowcaA, "logistyka.kompletacja");
    await expect(page).toHaveURL(/\/logistics\?(.*&)?widok=kompletacja(&|$)/);
    await kafel(page, "Do załadunku", klient.imie).getByRole("button", { name: "Załaduj na auto" }).click();
    const okno = page.getByRole("dialog", { name: "Załaduj na auto" });
    await okno.getByRole("combobox", { name: "Kierowca" }).click();
    await page.getByRole("option").filter({ hasText: kierowcaB.imie }).click();
    await okno.getByRole("button", { name: "Załaduj", exact: true }).click();
    await expect(okno).toHaveCount(0);

    const wTrasie = kafel(page, "W trasie", klient.imie);
    await expect(wTrasie.getByText(`Kierowca: ${kierowcaB.imie}`, { exact: true })).toBeVisible();
    await expect.poll(async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status).toBe("in_route");
    expect(await dane.stan(partia.id, autoB.id)).toBe(2);
    await page.evaluate(() => {
      (window as unknown as { __qaM26BezPrzeladowania?: boolean }).__qaM26BezPrzeladowania = true;
    });

    // Klient potwierdza dostawę w drugim kontekście.
    const kontekstKlienta = await browser.newContext();
    try {
      const strona = await kontekstKlienta.newPage();
      await zalogujNaWidok(strona, klient, "b2b.dostawy");
      const dostawa = strona.getByRole("region", { name: "W drodze" }).locator("[data-dostawa]");
      await expect(dostawa).toHaveCount(1);
      await expect(dostawa.getByText(`Dostawa od: ${autoB.nazwa}`, { exact: true })).toBeVisible();
      await expect(dostawa.getByText(numer, { exact: true })).toBeVisible();
      await dostawa.getByRole("button", { name: "Potwierdzam dostawę" }).click();
      await strona.getByRole("alertdialog", { name: "Potwierdzenie dostawy" }).getByRole("button", { name: "Tak, potwierdzam" }).click();
      await expect(strona.getByText("Dostawa potwierdzona.", { exact: true })).toBeVisible();
    } finally {
      await kontekstKlienta.close();
    }

    // U kierowcy A karta przechodzi do „Dostarczone” bez przeładowania; towar u klienta. Przystanek z
    // zaladuj_z_kierowca nosi nazwę klienta (profiles.name), jak karta „W trasie”, nie nazwę lokalizacji.
    const dostarczone = kafel(page, "Dostarczone", klient.imie);
    await expect(dostarczone).toHaveCount(1, { timeout: CZAS_ODSWIEZENIA });
    await expect(dostarczone.getByText(numer, { exact: true })).toBeVisible();
    await expect(dostarczone.getByText(/^Potwierdzono \d{2}\.\d{2} \d{2}:\d{2}$/)).toBeVisible();
    await expect(wTrasie).toHaveCount(0);
    expect(
      await page.evaluate(() => (window as unknown as { __qaM26BezPrzeladowania?: boolean }).__qaM26BezPrzeladowania),
    ).toBe(true);
    await expect.poll(async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status).toBe("delivered");
    expect(await dane.stan(partia.id, odbiorca.id)).toBe(2);
    expect(await dane.stan(partia.id, autoB.id)).toBe(0);
  });
});
