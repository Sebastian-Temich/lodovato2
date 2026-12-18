import { expect, test, type Locator, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import { dodajInwentaryzacje, nowaScena, sprzatnij, zalozKierownikaZPunktem, type Scena } from "../fikstury/dane-pos-b2b";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";

// W-67/K1, W-62/K4 (issue #121, T39; scenariusz O-9): kierownik punktu wchodzi od logowania na /pos i
// pracuje w układzie dotykowym v2: przy 390×844 dolny pasek z 5 pozycjami (Start, Stan, Inwentaryzacja,
// Dostawy, Więcej), przy 1024×768 szyna nawigacji z boku; każda pozycja otwiera dzisiejszy widok, a
// Zgłoś brak, Magazyn suchy, Historia i (od T58) Instrukcja są w „Więcej”. Plus i minus inwentaryzacji mają co najmniej 48 px.
// Własny punkt z fikstury z jedną dzisiejszą inwentaryzacją (krok smaku w formularzu); test nic nie zapisuje.

const PASEK: KluczWidoku[] = ["pos.start", "pos.stan", "pos.inwentaryzacja", "pos.dostawy"];
// T58 (#205, W-82): „Instrukcja” ostatnia na liście „Więcej”.
const WIECEJ: KluczWidoku[] = ["pos.braki", "pos.magazyn_suchy", "pos.historia", "pos.instrukcja"];

/** Dzisiejszy komponent widoku: element, który go wyróżnia. */
const DZISIEJSZY: Record<string, (page: Page) => Locator> = {
  "pos.start": (page) => page.locator('[data-zadanie="inwentaryzacja"]'),
  "pos.stan": (page) => page.getByRole("heading", { name: "Stan punktu", exact: true }),
  "pos.inwentaryzacja": (page) => page.getByRole("heading", { name: "Inwentaryzacja", exact: true }),
  // N16 (issue #222, W-85): „Dostawy” z sekcją „W drodze” (pusty punkt: „Brak dostaw w drodze.”).
  "pos.dostawy": (page) => page.getByText("Brak dostaw w drodze.", { exact: true }),
  "pos.braki": (page) => page.getByRole("heading", { name: "Braki", exact: true }),
  "pos.magazyn_suchy": (page) => page.getByRole("heading", { name: "Magazyn suchy", exact: true }),
  "pos.historia": (page) => page.getByText("Historia operacyjna POS", { exact: true }),
  "pos.instrukcja": (page) => page.getByRole("heading", { level: 1, name: "Instrukcja: Punkt sprzedaży", exact: true }),
};

const EKRANY = [
  { nazwa: "telefon 390×844", viewport: { width: 390, height: 844 }, pasekNaDole: true },
  { nazwa: "tablet 1024×768", viewport: { width: 1024, height: 768 }, pasekNaDole: false },
];

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

/** Szerokość i wysokość elementu co najmniej `min` px. */
async function oczekujRozmiaru(element: Locator, min: number): Promise<void> {
  await expect(element).toBeVisible();
  const ramka = await element.boundingBox();
  expect(ramka, "ramka elementu").not.toBeNull();
  expect(ramka!.width).toBeGreaterThanOrEqual(min);
  expect(ramka!.height).toBeGreaterThanOrEqual(min);
}

for (const ekran of EKRANY) {
  test.describe(`W-67 Punkt sprzedaży v2 (${ekran.nazwa})`, () => {
    test.use({ viewport: ekran.viewport });

    test("W-67/K1: po logowaniu /pos ma pasek z 5 pozycjami, Start z zadaniami, pozycje otwierają dzisiejsze widoki, plus i minus ≥ 48 px", async ({
      page,
    }) => {
      const kierownik = await zalozKierownikaZPunktem(scena);
      await dodajInwentaryzacje(scena, kierownik.punkt.id, kierownik.userId, [{ smak: "smietanka", szafa: 2 }]);

      await zaloguj(page, kierownik.konto);
      await expect(page).toHaveURL(/\/pos(\?|$)/);
      await expect(page.locator('[data-uklad="dotykowy"]')).toBeVisible();
      await expect(page.getByRole("heading", { level: 1, name: kierownik.punkt.nazwa })).toBeVisible();

      // Pasek: 5 pozycji, w tym „Więcej”; Zgłoś brak, Magazyn suchy, Historia i Instrukcja poza paskiem.
      const pasek = page.getByRole("navigation", { name: "Nawigacja panelu" });
      await expect(pasek.getByRole("button")).toHaveCount(5);
      expect(await pasek.locator("[data-widok]").evaluateAll((el) => el.map((e) => e.getAttribute("data-widok")))).toEqual(
        PASEK,
      );
      await expect(pasek.getByRole("button", { name: "Więcej", exact: true })).toBeVisible();
      for (const klucz of WIECEJ) await expect(pasek.locator(`[data-widok="${klucz}"]`)).toHaveCount(0);

      // Położenie: na telefonie pasek na dole na całą szerokość, na tablecie wąska szyna z boku.
      const ramka = await pasek.boundingBox();
      expect(ramka, "ramka paska").not.toBeNull();
      if (ekran.pasekNaDole) {
        expect(Math.abs(ramka!.y + ramka!.height - ekran.viewport.height)).toBeLessThanOrEqual(1);
        expect(ramka!.width).toBeGreaterThanOrEqual(ekran.viewport.width - 1);
      } else {
        expect(ramka!.width).toBeLessThanOrEqual(120);
        expect(ramka!.height).toBeGreaterThan(ramka!.width);
        expect(ramka!.x).toBeLessThan(ekran.viewport.width / 2);
      }

      // Start: trzy zadania dnia (W-67 Z1).
      await expect(page.locator("[data-zadanie]")).toHaveCount(3);
      // Fikstura dodajInwentaryzacje zapisuje inwentaryzację z dzisiaj, więc zadanie jest zrobione
      // (stan „do zrobienia” sprawdza test komponentu StartPunktu.test.tsx, W-67/K2).
      await expect(page.locator('[data-zadanie="inwentaryzacja"]')).toHaveAttribute("data-stan", "zrobione");

      // Każda pozycja otwiera dzisiejszy widok (pasek i „Więcej”, wspólny pomocnik nawigacji).
      for (const klucz of [...PASEK.slice(1), ...WIECEJ, PASEK[0]]) {
        await otworzWidok(page, klucz);
        await expect(DZISIEJSZY[klucz](page)).toBeVisible();

        if (klucz === "pos.inwentaryzacja") {
          // Krok smaku z poprzedniej inwentaryzacji: plus i minus szafy co najmniej 48 px (DuzyLicznik).
          const krok = page.locator('section[data-krok]').filter({
            has: page.getByRole("heading", { name: "Śmietanka", exact: true }),
          });
          await expect(krok).toBeVisible();
          await oczekujRozmiaru(krok.getByRole("button", { name: "Zmniejsz: Śmietanka — szafa (kuwety)" }), 48);
          await oczekujRozmiaru(krok.getByRole("button", { name: "Zwiększ: Śmietanka — szafa (kuwety)" }), 48);
        }
      }
    });
  });
}
