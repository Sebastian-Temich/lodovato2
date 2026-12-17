import { expect, test, type Locator, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";

// W-64/K1 (issue #119, T36; scenariusz O-8): Magazynier wchodzi od logowania na /warehouse i pracuje w
// układzie biurowym v2: menu w grupach z designu (WarehouseV2.jsx groups bez Pulpitu i Historii,
// W-64 Z1, Z3), start na Stanie magazynu, każda pozycja otwiera dzisiejszy formularz.
// Konto magazyniera z seeda; test tylko czyta (bez zapisów).

const MENU: [grupa: string, pozycje: [KluczWidoku, string][]][] = [
  ["Mroźnia", [["magazyn.stan", "Stan magazynu"]]],
  [
    "Ruchy",
    [
      ["magazyn.wydanie", "Wydanie do POS"],
      ["magazyn.zwroty", "Zwroty"],
      ["magazyn.straty", "Straty"],
    ],
  ],
  // T58 (#205, W-82): „Instrukcja” ostatnia, w grupie „Pomoc”.
  ["Pomoc", [["magazyn.instrukcja", "Instrukcja"]]],
];

/** Dzisiejszy formularz albo lista widoku: element, który go wyróżnia. */
const DZISIEJSZY: Partial<Record<KluczWidoku, (page: Page) => Locator>> = {
  "magazyn.stan": (page) => page.getByText("Stan wg smaku", { exact: true }),
  "magazyn.wydanie": (page) => page.getByRole("combobox").filter({ hasText: "Wybierz odbiorcę..." }),
  "magazyn.zwroty": (page) => page.getByText("Rejestracja Zwrotu do Mroźni Centralnej", { exact: true }),
  "magazyn.straty": (page) => page.getByText("Zgłoś stratę towaru", { exact: true }),
  "magazyn.instrukcja": (page) => page.getByRole("heading", { level: 1, name: "Instrukcja: Magazyn", exact: true }),
};

function widokDzisiejszy(page: Page, klucz: KluczWidoku): Locator {
  const element = DZISIEJSZY[klucz];
  if (!element) throw new Error(`Brak dzisiejszego elementu dla ${klucz}`);
  return element(page);
}

const EKRANY = [
  { nazwa: "komputer 1280×800", viewport: { width: 1280, height: 800 }, menuZaPrzyciskiem: false },
  { nazwa: "telefon 390×844", viewport: { width: 390, height: 844 }, menuZaPrzyciskiem: true },
];

for (const ekran of EKRANY) {
  test.describe(`W-64 Magazyn v2 (${ekran.nazwa})`, () => {
    test.use({ viewport: ekran.viewport });

    test("W-64/K1: po logowaniu /warehouse ma menu Mroźnia i Ruchy, start na Stanie magazynu, pozycje otwierają dzisiejsze formularze", async ({
      page,
    }) => {
      await zaloguj(page, "warehouse");
      await expect(page).toHaveURL(/\/warehouse(\?|$)/);

      // Start: Stan magazynu w układzie biurowym.
      await expect(page.locator('[data-uklad="biurowy"]')).toBeVisible();
      await expect(page.getByRole("heading", { level: 1, name: "Stan magazynu" })).toBeVisible();
      await expect(widokDzisiejszy(page, "magazyn.stan")).toBeVisible();

      // Menu w grupach z designu (na telefonie za przyciskiem „Menu”).
      if (ekran.menuZaPrzyciskiem) {
        await page.getByRole("button", { name: "Menu", exact: true }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
      }
      const menu = page.getByRole("navigation", { name: "Menu panelu" }).filter({ visible: true });
      await expect(menu).toHaveCount(1);
      await expect(menu.getByRole("heading", { level: 2 })).toHaveText(MENU.map(([grupa]) => grupa));
      const pozycje = MENU.flatMap(([, p]) => p);
      await expect(menu.locator("[data-widok]")).toHaveText(pozycje.map(([, etykieta]) => etykieta));
      expect(await menu.locator("[data-widok]").evaluateAll((el) => el.map((e) => e.getAttribute("data-widok")))).toEqual(
        pozycje.map(([klucz]) => klucz),
      );
      if (ekran.menuZaPrzyciskiem) {
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toBeHidden();
      }

      // Każda pozycja otwiera dzisiejszy formularz (wspólny pomocnik nawigacji).
      for (const [klucz, etykieta] of [...pozycje.slice(1), pozycje[0]]) {
        await otworzWidok(page, klucz);
        await expect(page.getByRole("heading", { level: 1, name: etykieta })).toBeVisible();
        await expect(widokDzisiejszy(page, klucz)).toBeVisible();
      }
    });
  });
}
