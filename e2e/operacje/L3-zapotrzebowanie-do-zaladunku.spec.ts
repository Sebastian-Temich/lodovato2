import type { Page } from "@playwright/test";
import { atrapaMap, expect, karta, test, type KontoTestowe } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import { dzisWarszawa } from "../../src/lib/dataLokalna";

// Ł3 (issue #171): zapotrzebowanie punktu skompletowane na auto logistyka, którego okno przydziału
// zamknięto bez wyboru kierowcy, jest w kolumnie „Do załadunku” z przyciskiem „Przypisz kierowcę”.
// Przycisk otwiera to samo okno przydziału co po kompletacji; po przydziale (przypisz_trase) kafelek
// jest w „W trasie”. Logistyk wchodzi od logowania na /logistics i otwiera Kompletację wspólnym
// pomocnikiem. Dane testu kluczem service_role (fikstura dane-operacje), konta z unikalnym znacznikiem.

async function otworzKompletacje(page: Page, logistyk: KontoTestowe): Promise<void> {
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, logistyk);
  await otworzWidok(page, "logistyka.kompletacja");
  await expect(page).toHaveURL(/\/logistics\?(.*&)?widok=kompletacja(&|$)/);
}

/** Kafelek z tekstem w kolumnie Kompletacji. */
function kafelWKolumnie(page: Page, kolumna: string, tekst: string) {
  return page
    .getByRole("region", { name: kolumna })
    .locator("div.border-2")
    .filter({ has: page.getByText(tekst, { exact: true }) });
}

test.describe("Ł3 Kompletacja: skompletowane zapotrzebowanie punktu w „Do załadunku”", () => {
  test("Ł3: kompletacja, okno przydziału zamknięte bez wyboru, kafelek w „Do załadunku”, przydział z kafelka, kafelek w „W trasie”", async ({
    page,
    dane,
  }) => {
    const kategoria = dane.nazwa("Kategoria");
    const smak = await dane.smak("Do załadunku Ł3", { kategoria });
    await dane.partia(smak, { ilosc: 4, wiekGodzin: 72 });
    const punkt = await dane.lokalizacja("pos", "Punkt Ł3");
    const { konto: logistyk } = await dane.kontoZAutem("logistics", "Logistyk Ł3");
    const { konto: kierowca } = await dane.kontoZAutem("driver", "Kierowca Ł3");
    const zapotrzebowanie = await dane.zapotrzebowanie(punkt, logistyk.id, "accepted", [
      { typ: "category", klucz: kategoria, ilosc: 2 },
    ]);
    await otworzKompletacje(page, logistyk);

    // Kompletacja: 2 kuwety z mroźni na auto logistyka.
    await karta(page, punkt.nazwa).getByRole("button", { name: "Skompletuj" }).click();
    const kompletacja = page.getByRole("dialog", { name: `Kompletacja: ${punkt.nazwa}` });
    const wierszSmaku = kompletacja.locator("div.py-1").filter({ hasText: smak.nazwa });
    await wierszSmaku.locator("button:has(svg.lucide-plus)").click();
    await wierszSmaku.locator("button:has(svg.lucide-plus)").click();
    await kompletacja.getByRole("button", { name: "Załaduj na pojazd" }).click();
    await expect(page.getByText("Towar skompletowany i załadowany")).toBeVisible();

    // Okno przydziału zamknięte bez wyboru kierowcy.
    const przypisanie = page.getByRole("dialog", { name: "Przypisz do kierowcy" });
    await expect(przypisanie).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(przypisanie).toBeHidden();
    await expect
      .poll(async () => (await dane.wiersz<{ status: string }>("pos_requests", zapotrzebowanie, "status")).status)
      .toBe("ready_for_dispatch");

    // Kafelek w „Do załadunku” z przyciskiem „Przypisz kierowcę”; w innych kolumnach go nie ma.
    const doZaladunku = kafelWKolumnie(page, "Do załadunku", punkt.nazwa);
    await expect(doZaladunku).toHaveCount(1);
    await expect(doZaladunku.getByRole("button")).toHaveText(["Przypisz kierowcę"]);
    for (const inna of ["Do przyjęcia", "Do spakowania", "W trasie"]) {
      await expect(page.getByRole("region", { name: inna }).getByText(punkt.nazwa, { exact: true })).toHaveCount(0);
    }

    // Przydział z kafelka w tym samym oknie co po kompletacji.
    await doZaladunku.getByRole("button", { name: "Przypisz kierowcę" }).click();
    await expect(przypisanie).toBeVisible();
    await expect(przypisanie.getByText(smak.nazwa, { exact: true })).toBeVisible();
    await przypisanie.getByRole("combobox").click();
    await page.getByRole("option", { name: kierowca.imie }).click();
    await przypisanie.getByRole("button", { name: "Przypisz" }).click();

    await expect(page.getByText("Trasa przypisana do kierowcy")).toBeVisible();
    await expect(przypisanie).toBeHidden();
    await expect
      .poll(async () => (await dane.wiersz<{ status: string }>("pos_requests", zapotrzebowanie, "status")).status)
      .toBe("in_route");
    const [punktTrasy] = await dane.punktyKierowcy(kierowca.id);
    expect(punktTrasy).toMatchObject({ delivery_date: dzisWarszawa(), status: "pending", location_id: punkt.id });

    // Kafelek w „W trasie” z kierowcą, nie ma go już w „Do załadunku”.
    const wTrasie = kafelWKolumnie(page, "W trasie", punkt.nazwa);
    await expect(wTrasie).toHaveCount(1);
    await expect(wTrasie.getByText(`Kierowca: ${kierowca.imie}`, { exact: true })).toBeVisible();
    await expect(kafelWKolumnie(page, "Do załadunku", punkt.nazwa)).toHaveCount(0);
  });
});
