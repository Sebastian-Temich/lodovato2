import type { Page } from "@playwright/test";
import { MROZNIA_ID, atrapaMap, expect, test, type DaneOperacji, type Partia } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// F-19: Logistyka – zakładka „Zwroty”: zwrot z auta do mroźni i strata na aucie
// (docs/00-analiza/funkcje/F-19.md, „Zachowanie do zachowania” K1–K3). Wejście: /logistics › Zwroty,
// konto logistyka z własnym autem, na którym leżą 3 szt. partii testu (2 zostają w mroźni).

async function przygotuj(page: Page, dane: DaneOperacji): Promise<{ partia: Partia; autoId: string }> {
  const { konto: logistyk, auto } = await dane.kontoZAutem("logistics", "Logistyk");
  const smak = await dane.smak("Zwroty");
  const partia = await dane.partia(smak, { ilosc: 5, wiekGodzin: 72 });
  await dane.naAuto(partia, auto, 3);
  // W-65 v2: zakładki „Zwroty” nie ma (pozycja „Zwroty i puste”); wspólny pomocnik (E-005).
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, logistyk);
  await otworzWidok(page, "logistyka.zwroty");
  await expect(page.getByText("Zwroty / Straty")).toBeVisible();
  await page.getByText(partia.numer, { exact: true }).click();
  await expect(page.getByRole("spinbutton")).toHaveValue("1");
  return { partia, autoId: auto.id };
}

async function bezNowychRuchow(dane: DaneOperacji, partia: Partia, autoId: string): Promise<void> {
  const ruchy = await dane.ruchy(partia.id);
  expect(ruchy.map((r) => r.type)).toEqual(["production", "transfer"]);
  expect(await dane.stan(partia.id, autoId)).toBe(3);
}

test.describe("F-19 Logistyka: zwroty i straty z auta", () => {
  test("F-19/K1: „Zwrot do mroźni” 2 z 3 szt. na aucie: auto 1 szt., mroźnia +2", async ({ page, dane }) => {
    const { partia, autoId } = await przygotuj(page, dane);
    expect(await dane.stan(partia.id, MROZNIA_ID)).toBe(2);

    await expect(page.getByRole("combobox")).toContainText("Zwrot do mroźni");
    await page.getByRole("spinbutton").fill("2");
    await page.getByRole("button", { name: "Zapisz zwrot" }).click();

    await expect(page.getByText("Zwrot zapisany", { exact: true })).toBeVisible();
    await expect.poll(() => dane.stan(partia.id, autoId)).toBe(1);
    expect(await dane.stan(partia.id, MROZNIA_ID)).toBe(4);
    const zwroty = (await dane.ruchy(partia.id)).filter((r) => r.type === "return");
    expect(zwroty).toHaveLength(1);
    expect(zwroty[0]).toMatchObject({ from_location: autoId, to_location: MROZNIA_ID, quantity: 2 });
  });

  test("F-19/K2: „Strata” bez powodu pokazuje „Podaj powód straty” i nic nie zapisuje", async ({ page, dane }) => {
    const { partia, autoId } = await przygotuj(page, dane);

    await page.getByRole("combobox").click();
    await page.getByRole("option", { name: "Strata" }).click();
    await expect(page.getByPlaceholder("Powód straty (wymagany)")).toBeVisible();
    await page.getByRole("button", { name: "Zapisz stratę" }).click();

    await expect(page.getByText("Podaj powód straty", { exact: true })).toBeVisible();
    await bezNowychRuchow(dane, partia, autoId);
  });

  test("F-19/K3: ilość 0 albo większa niż na aucie pokazuje „Nieprawidłowa ilość” i nic nie zapisuje", async ({
    page,
    dane,
  }) => {
    const { partia, autoId } = await przygotuj(page, dane);

    for (const [nr, ilosc] of ["0", "4"].entries()) {
      await page.getByRole("spinbutton").fill(ilosc);
      await page.getByRole("button", { name: "Zapisz zwrot" }).click();
      // Każda próba dokłada własny komunikat (sonner nie scala powtórzeń).
      await expect(page.getByText("Nieprawidłowa ilość", { exact: true })).toHaveCount(nr + 1);
    }
    await bezNowychRuchow(dane, partia, autoId);
  });
});
