import type { Locator, Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import { atrapaMap, expect, karta, test } from "../fikstury/dane-operacje";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";
import { wybierzKierowceTras } from "../wspolne/trasy";

// W-65 (issue #123, T37; scenariusz O-8): Logistyk i kierowca wchodzą od logowania na /logistics i
// pracują w układzie biurowym v2.
// - K1 (1280×800): menu w grupach Dzień i Ruchy z designu (LogisticsV2.jsx groups), start na Pulpicie,
//   każda pozycja otwiera dzisiejszy komponent przez wspólny pomocnik otworzWidok; kierowca widzi tę samą
//   listę (matryca domyślna, W-65 Z1).
// - K4 (390×844): dolny pasek nawigacji z pozycjami menu; z paska przejście do Tras i szczegółu dostawy.
// K1 na kontach z seeda (tylko odczyt), K4 na koncie kierowcy testu z punktem trasy na dziś.

const MENU: [grupa: string, pozycje: [KluczWidoku, string][]][] = [
  [
    "Dzień",
    [
      ["logistyka.pulpit", "Pulpit"],
      ["logistyka.kompletacja", "Kompletacja"],
      ["logistyka.auto", "Auto"],
      ["logistyka.trasy", "Trasy"],
    ],
  ],
  [
    "Ruchy",
    [
      ["logistyka.zwroty", "Zwroty i puste"],
      ["logistyka.mroznia", "Stan mroźni"],
    ],
  ],
  // T58 (#205, W-82): „Instrukcja” ostatnia, w grupie „Pomoc”.
  ["Pomoc", [["logistyka.instrukcja", "Instrukcja"]]],
];
const POZYCJE = MENU.flatMap(([, p]) => p);

/** Dzisiejszy komponent widoku: element, który go wyróżnia. */
const DZISIEJSZY: Partial<Record<KluczWidoku, (page: Page) => Locator>> = {
  "logistyka.pulpit": (page) => page.getByText("Dostawy dziś", { exact: true }),
  "logistyka.kompletacja": (page) => page.getByRole("heading", { level: 2, name: "Do przyjęcia" }),
  "logistyka.auto": (page) => page.getByText("Stan na pace", { exact: true }),
  "logistyka.trasy": (page) => page.getByText(/^Punkty Dostawy \(/),
  "logistyka.zwroty": (page) => page.getByText("Zwroty / Straty", { exact: true }),
  "logistyka.mroznia": (page) => page.getByRole("heading", { level: 2, name: "Mroźnia", exact: true }),
  // Instrukcja roli zalogowanego konta (logistyk albo kierowca): nagłówek „Instrukcja: …”.
  "logistyka.instrukcja": (page) => page.getByRole("heading", { level: 1, name: /^Instrukcja: (Logistyka|Kierowca)$/ }),
};

function widokDzisiejszy(page: Page, klucz: KluczWidoku): Locator {
  const element = DZISIEJSZY[klucz];
  if (!element) throw new Error(`Brak dzisiejszego elementu dla ${klucz}`);
  return element(page);
}

test.describe("W-65 Logistyka v2 (komputer 1280×800)", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const konto of ["logistics", "driver"] as const) {
    test(`W-65/K1: ${konto} po logowaniu na /logistics ma menu Dzień, Ruchy i Pomoc z 7 pozycjami, start na Pulpicie, pozycje otwierają dzisiejsze komponenty`, async ({
      page,
    }) => {
      await atrapaMap(page);
      await zaloguj(page, konto);
      await expect(page).toHaveURL(/\/logistics(\?|$)/);

      // Start: Pulpit w układzie biurowym.
      await expect(page.locator('[data-uklad="biurowy"]')).toBeVisible();
      await expect(page.getByRole("heading", { level: 1, name: "Pulpit" })).toBeVisible();
      await expect(widokDzisiejszy(page, "logistyka.pulpit")).toBeVisible();

      // Menu boczne w grupach z designu.
      const menu = page.getByRole("navigation", { name: "Menu panelu" }).filter({ visible: true });
      await expect(menu).toHaveCount(1);
      await expect(menu.getByRole("heading", { level: 2 })).toHaveText(MENU.map(([grupa]) => grupa));
      expect(
        await menu.locator("[data-widok]").evaluateAll((el) => el.map((e) => [e.getAttribute("data-widok"), e.getAttribute("data-etykieta")])),
      ).toEqual(POZYCJE);

      // Każda pozycja otwiera dzisiejszy komponent (wspólny pomocnik nawigacji).
      for (const [klucz, etykieta] of [...POZYCJE.slice(1), POZYCJE[0]]) {
        await otworzWidok(page, klucz);
        await expect(page.getByRole("heading", { level: 1, name: etykieta })).toBeVisible();
        await expect(widokDzisiejszy(page, klucz)).toBeVisible();
      }
    });
  }
});

test.describe("W-65 Logistyka v2 (telefon 390×844)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("W-65/K4: przy 390×844 panel ma dolny pasek z pozycjami menu, a z paska Trasy i szczegół dostawy", async ({
    page,
    dane,
  }) => {
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca telefon");
    const smak = await dane.smak("Trasa telefon");
    const partia = await dane.partia(smak, { ilosc: 2, wiekGodzin: 72 });
    await dane.naAuto(partia, auto, 2);
    const odbiorca = await dane.lokalizacja("pos", "Punkt telefon");
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca, pozycje: [{ partia, ilosc: 2 }] });

    await atrapaMap(page);
    await zaloguj(page, kierowca);
    await expect(page.getByRole("heading", { level: 1, name: "Pulpit" })).toBeVisible();

    // Dolny pasek: jedna widoczna nawigacja, przy dolnej krawędzi; bez przycisku „Menu”.
    // T58 (#205, W-82, ADR-037 pkt 2): 7 pozycji z „Instrukcją” → 4 pierwsze i „Więcej” z resztą.
    const pasek = page.getByRole("navigation", { name: "Menu panelu" }).filter({ visible: true });
    await expect(pasek).toHaveCount(1);
    expect(await pasek.locator("[data-widok]").evaluateAll((el) => el.map((e) => e.getAttribute("data-widok")))).toEqual(
      POZYCJE.slice(0, 4).map(([klucz]) => klucz),
    );
    await expect(pasek.getByRole("button", { name: "Więcej", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Menu", exact: true })).toHaveCount(0);
    const ramka = await pasek.boundingBox();
    expect(ramka).not.toBeNull();
    if (!ramka) return;
    expect(Math.round(ramka.y + ramka.height)).toBe(844);
    expect(Math.round(ramka.width)).toBe(390);

    // Z paska: Trasy, potem szczegół dostawy punktu trasy.
    await pasek.locator('[data-widok="logistyka.trasy"]').click();
    await expect(page).toHaveURL(/[?&]widok=trasy(&|$)/);
    await expect(page.getByRole("heading", { level: 1, name: "Trasy" })).toBeVisible();
    // N16 (W-86/K6, ADR-040 pkt 6): trasy wszystkich kierowców; filtr „Kierowca” zawęża do konta testu.
    await wybierzKierowceTras(page, kierowca.imie);
    await expect(page.getByText("Punkty Dostawy (1 pozostało)")).toBeVisible();
    await karta(page, odbiorca.nazwa).getByRole("button", { name: "ROZPOCZNIJ" }).click();

    await expect(page.getByRole("heading", { level: 2, name: odbiorca.nazwa, exact: true })).toBeVisible();
    await expect(page.getByText("Towar do wydania (2 szt)")).toBeVisible();
    // N16 (issue #222, W-85/K7): przystanek bez przycisku potwierdzenia dostawy (dawniej przyklejony nad
    // dolnym paskiem); „Nawiguj” widoczny nad dolnym paskiem, nie pod nim.
    await expect(page.getByRole("button", { name: "POTWIERDŹ DOSTAWĘ" })).toHaveCount(0);
    const nawiguj = page.getByRole("link", { name: `Nawiguj do: ${odbiorca.nazwa} (otwiera Google Maps)` });
    await expect(nawiguj).toBeInViewport();
    const link = await nawiguj.boundingBox();
    expect(link).not.toBeNull();
    if (!link) return;
    expect(link.y + link.height).toBeLessThanOrEqual(ramka.y);
  });
});
