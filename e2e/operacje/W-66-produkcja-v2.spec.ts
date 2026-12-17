import { expect, test, type Locator, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";

// W-66 (issue #120, T38; scenariusz O-8): Kierownik produkcji wchodzi od logowania na /production
// i pracuje w układzie biurowym v2.
// - K1 (1280×800): menu w grupach z designu (ProductionV2.jsx groups), start na Zasileniu, każda
//   pozycja otwiera dzisiejszy komponent przez wspólny pomocnik otworzWidok.
// - K4: wybór smaku otwiera panel rejestracji obok listy smaków (1280×800), a na telefonie (390×844)
//   od dołu ekranu (ArkuszDolny).
// Konto kierownika produkcji i smak Pistacja z seeda; test tylko czyta (bez zapisu partii).

const MENU: [grupa: string, pozycje: [KluczWidoku, string][]][] = [
  [
    "Produkcja",
    [
      ["produkcja.zasilenie", "Zasilenie"],
      ["produkcja.mroznia", "Mroźnia"],
    ],
  ],
  ["Katalog", [["produkcja.smaki", "Smaki"]]],
  ["Historia", [["produkcja.historia", "Historia partii"]]],
  // T58 (#205, W-82): „Instrukcja” ostatnia, w grupie „Pomoc”.
  ["Pomoc", [["produkcja.instrukcja", "Instrukcja"]]],
];

/** Dzisiejszy komponent widoku: element, który go wyróżnia. */
const DZISIEJSZY: Partial<Record<KluczWidoku, (page: Page) => Locator>> = {
  "produkcja.zasilenie": (page) => page.getByPlaceholder("Znajdź smak..."),
  "produkcja.mroznia": (page) => page.getByText("Stan Mroźni Centralnej", { exact: true }),
  "produkcja.smaki": (page) => page.getByText("Dodaj Nowy Smak", { exact: true }),
  "produkcja.historia": (page) => page.getByText("Historia Zasileń", { exact: true }),
  "produkcja.instrukcja": (page) => page.getByRole("heading", { level: 1, name: "Instrukcja: Produkcja", exact: true }),
};

function widokDzisiejszy(page: Page, klucz: KluczWidoku): Locator {
  const element = DZISIEJSZY[klucz];
  if (!element) throw new Error(`Brak dzisiejszego elementu dla ${klucz}`);
  return element(page);
}

/** Smak z seeda (migracja katalogu smaków). */
const SMAK = "Pistacja";

async function wybierzSmak(page: Page): Promise<void> {
  await page.getByPlaceholder("Znajdź smak...").fill(SMAK);
  await page.getByRole("list", { name: "Smaki" }).getByRole("button", { name: SMAK, exact: true }).click();
}

test.describe("W-66 Produkcja v2 (komputer 1280×800)", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("W-66/K1: po logowaniu /production ma menu Produkcja, Katalog i Historia, start na Zasileniu, pozycje otwierają dzisiejsze komponenty", async ({
    page,
  }) => {
    await zaloguj(page, "production_manager");
    await expect(page).toHaveURL(/\/production(\?|$)/);

    // Start: Zasilenie w układzie biurowym.
    await expect(page.locator('[data-uklad="biurowy"]')).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Zasilenie" })).toBeVisible();
    await expect(widokDzisiejszy(page, "produkcja.zasilenie")).toBeVisible();

    // Menu boczne w grupach z designu.
    const menu = page.getByRole("navigation", { name: "Menu panelu" }).filter({ visible: true });
    await expect(menu).toHaveCount(1);
    await expect(menu.getByRole("heading", { level: 2 })).toHaveText(MENU.map(([grupa]) => grupa));
    const pozycje = MENU.flatMap(([, p]) => p);
    await expect(menu.locator("[data-widok]")).toHaveText(pozycje.map(([, etykieta]) => etykieta));
    expect(await menu.locator("[data-widok]").evaluateAll((el) => el.map((e) => e.getAttribute("data-widok")))).toEqual(
      pozycje.map(([klucz]) => klucz),
    );

    // Każda pozycja otwiera dzisiejszy komponent (wspólny pomocnik nawigacji).
    for (const [klucz, etykieta] of [...pozycje.slice(1), pozycje[0]]) {
      await otworzWidok(page, klucz);
      await expect(page.getByRole("heading", { level: 1, name: etykieta })).toBeVisible();
      await expect(widokDzisiejszy(page, klucz)).toBeVisible();
    }
  });

  test("W-66/K4: przy 1280×800 wybór smaku otwiera panel rejestracji obok listy smaków, bez okna", async ({ page }) => {
    await zaloguj(page, "production_manager");
    await expect(page.getByText("Wybierz smak, aby zarejestrować partię.")).toBeVisible();

    await wybierzSmak(page);

    const panel = page.getByRole("region", { name: SMAK });
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("button", { name: "Zapisz i zamknij" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Obok: panel na prawo od listy kafelków i na tej samej wysokości.
    const lista = await page.getByRole("list", { name: "Smaki" }).boundingBox();
    const ramka = await panel.boundingBox();
    expect(lista).not.toBeNull();
    expect(ramka).not.toBeNull();
    if (!lista || !ramka) return;
    expect(ramka.x).toBeGreaterThanOrEqual(lista.x + lista.width);
    expect(ramka.y).toBeLessThan(lista.y + lista.height);
    expect(ramka.x + ramka.width).toBeLessThanOrEqual(1280);
  });
});

test.describe("W-66 Produkcja v2 (telefon 390×844)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("W-66/K4: przy 390×844 wybór smaku otwiera panel rejestracji od dołu ekranu (ArkuszDolny)", async ({ page }) => {
    await zaloguj(page, "production_manager");
    await expect(page.getByRole("heading", { level: 1, name: "Zasilenie" })).toBeVisible();

    await wybierzSmak(page);

    const arkusz = page.getByRole("dialog", { name: SMAK });
    await expect(arkusz).toBeVisible();
    await expect(arkusz.getByRole("button", { name: "Zapisz i zamknij" })).toBeVisible();
    await expect(page.getByRole("region", { name: SMAK })).toHaveCount(0);

    // Od dołu: arkusz przylega do dolnej krawędzi ekranu i ma jego szerokość (po animacji wysunięcia).
    await expect
      .poll(async () => {
        const ramka = await arkusz.boundingBox();
        return ramka ? Math.round(ramka.y + ramka.height) : null;
      })
      .toBe(844);
    const ramka = await arkusz.boundingBox();
    expect(ramka).not.toBeNull();
    if (!ramka) return;
    expect(ramka.x).toBe(0);
    expect(Math.round(ramka.width)).toBe(390);
    expect(ramka.y).toBeGreaterThan(0);

    // Zamknięcie (Escape) wraca do listy smaków bez zapisu.
    await page.keyboard.press("Escape");
    await expect(arkusz).toBeHidden();
    await expect(page.getByPlaceholder("Znajdź smak...")).toBeVisible();
  });
});
