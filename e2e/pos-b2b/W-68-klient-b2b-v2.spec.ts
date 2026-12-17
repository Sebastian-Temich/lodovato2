import { expect, test, type Locator, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import { nowaScena, sprzatnij, zalozKonto, type Scena } from "../fikstury/dane-pos-b2b";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";

// W-68/K1 (issue #124, T40; scenariusz O-9): klient hurtowy wchodzi od logowania na /b2b i pracuje w
// układzie dotykowym v2: przy 390×844 dolny pasek Start, Katalog, Koszyk, Zamówienia, Więcej (od T58
// w „Więcej” Dostawy i Instrukcja), a z
// katalogu pasek „Przejdź do koszyka”; przy 1024×768 szyna z boku i katalog z koszykiem obok. „Koszyk” to
// pozycja pomocnicza widoku b2b.katalog (data-pozycja="koszyk", bez data-widok). Każda pozycja otwiera
// dzisiejszy widok. Własne konto klienta z fikstury; test nic nie zapisuje (koszyk jest po stronie
// przeglądarki, zamówienie składa F-25).

// T58 (#205, W-82, ADR-037 pkt 2): z „Instrukcją” pozycji jest 6 (z Koszykiem), więc Dostawy i
// Instrukcja przechodzą do „Więcej” (było: Dostawy w pasku, bez „Więcej”).
const PASEK: KluczWidoku[] = ["b2b.start", "b2b.katalog", "b2b.zamowienia"];
const WIECEJ: KluczWidoku[] = ["b2b.dostawy", "b2b.instrukcja"];

/** Dzisiejszy komponent widoku: element, który go wyróżnia. */
const DZISIEJSZY: Record<string, (page: Page) => Locator> = {
  "b2b.start": (page) => page.getByRole("heading", { name: "Ostatnie zamówienia", exact: true }),
  "b2b.katalog": (page) => page.getByPlaceholder("Szukaj smaku..."),
  "b2b.zamowienia": (page) => page.getByText("Nie masz jeszcze żadnych zamówień", { exact: true }),
  "b2b.dostawy": (page) => page.getByText("Brak przypisanej lokalizacji B2B", { exact: true }),
  "b2b.instrukcja": (page) => page.getByRole("heading", { level: 1, name: "Instrukcja: Klient B2B", exact: true }),
};

const EKRANY = [
  { nazwa: "telefon 390×844", viewport: { width: 390, height: 844 }, telefon: true },
  { nazwa: "tablet 1024×768", viewport: { width: 1024, height: 768 }, telefon: false },
];

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

/** Karta smaku w katalogu (nagłówek z nazwą smaku). */
function kartaSmaku(page: Page, nazwa: string): Locator {
  return page.locator("div.border-2").filter({ has: page.getByRole("heading", { name: nazwa, exact: true }) });
}

/** Szerokość i wysokość elementu co najmniej `min` px. */
async function oczekujRozmiaru(element: Locator, min: number): Promise<void> {
  await expect(element).toBeVisible();
  const ramka = await element.boundingBox();
  expect(ramka, "ramka elementu").not.toBeNull();
  expect(ramka!.width).toBeGreaterThanOrEqual(min);
  expect(ramka!.height).toBeGreaterThanOrEqual(min);
}

/** Dodaje 1 kuwetę smaku z katalogu (dzisiejsze „DODAJ” i okno „Wybierz ilość”); plus i minus ≥ 48 px. */
async function dodajKuwete(page: Page, nazwa: string): Promise<void> {
  await kartaSmaku(page, nazwa).getByRole("button", { name: /^DODAJ/ }).click();
  await expect(page.getByText("Wybierz ilość", { exact: true })).toBeVisible();
  await oczekujRozmiaru(page.getByRole("button", { name: `Zmniejsz: ${nazwa}` }), 48);
  await oczekujRozmiaru(page.getByRole("button", { name: `Zwiększ: ${nazwa}` }), 48);
  await page.getByRole("button", { name: "POTWIERDŹ", exact: true }).click();
  await expect(page.getByText("Wybierz ilość", { exact: true })).toHaveCount(0);
}

for (const ekran of EKRANY) {
  test.describe(`W-68 Klient B2B v2 (${ekran.nazwa})`, () => {
    test.use({ viewport: ekran.viewport });

    test("W-68/K1: po logowaniu /b2b ma pasek Start, Katalog, Koszyk, Zamówienia, Więcej (Dostawy, Instrukcja); pozycje otwierają dzisiejsze widoki, Koszyk otwiera koszyk", async ({
      page,
    }) => {
      const klient = await zalozKonto(scena, "b2b_client");

      await zaloguj(page, klient.konto);
      await expect(page).toHaveURL(/\/b2b(\?|$)/);
      await expect(page.locator('[data-uklad="dotykowy"]')).toBeVisible();

      // Pasek: 5 pozycji z „Więcej”; Koszyk (ten sam widok b2b.katalog) tylko z data-pozycja.
      const pasek = page.getByRole("navigation", { name: "Nawigacja panelu" });
      await expect(pasek.getByRole("button")).toHaveCount(5);
      expect(
        await pasek.getByRole("button").evaluateAll((el) => el.map((e) => e.getAttribute("data-etykieta"))),
      ).toEqual(["Start", "Katalog", "Koszyk", "Zamówienia", "Więcej"]);
      expect(await pasek.locator("[data-widok]").evaluateAll((el) => el.map((e) => e.getAttribute("data-widok")))).toEqual(
        PASEK,
      );
      await expect(page.locator('[data-widok="b2b.katalog"]')).toHaveCount(1);
      await expect(page.locator('[data-widok="b2b.katalog"]')).toHaveAttribute("data-etykieta", "Katalog");
      const koszykWPasku = pasek.locator('[data-pozycja="koszyk"]');
      await expect(koszykWPasku).toHaveCount(1);
      await expect(koszykWPasku).toHaveAttribute("data-etykieta", "Koszyk");
      expect(await koszykWPasku.getAttribute("data-widok")).toBeNull();
      await expect(pasek.getByRole("button", { name: "Więcej", exact: true })).toBeVisible();
      for (const klucz of WIECEJ) await expect(pasek.locator(`[data-widok="${klucz}"]`)).toHaveCount(0);

      // Położenie: na telefonie pasek na dole na całą szerokość, na tablecie wąska szyna z boku.
      const ramka = await pasek.boundingBox();
      expect(ramka, "ramka paska").not.toBeNull();
      if (ekran.telefon) {
        expect(Math.abs(ramka!.y + ramka!.height - ekran.viewport.height)).toBeLessThanOrEqual(1);
        expect(ramka!.width).toBeGreaterThanOrEqual(ekran.viewport.width - 1);
      } else {
        expect(ramka!.width).toBeLessThanOrEqual(120);
        expect(ramka!.height).toBeGreaterThan(ramka!.width);
        expect(ramka!.x).toBeLessThan(ekran.viewport.width / 2);
      }

      // Każda pozycja z kluczem otwiera dzisiejszy widok (wspólny pomocnik nawigacji).
      for (const klucz of [...PASEK.slice(1), ...WIECEJ, PASEK[0]]) {
        await otworzWidok(page, klucz);
        await expect(DZISIEJSZY[klucz](page)).toBeVisible();
      }

      // „Koszyk” otwiera koszyk (widok b2b.katalog, pozycja aktywna).
      await koszykWPasku.click();
      await expect(page).toHaveURL(/[?&]widok=katalog(&|$)/);
      const koszyk = page.getByRole("region", { name: /^Koszyk \(0\)$/ });
      await expect(koszyk).toBeVisible();
      await expect(koszyk.getByText("Koszyk jest pusty", { exact: true })).toBeVisible();
      await expect(koszykWPasku).toHaveAttribute("aria-current", "page");
      await expect(pasek.locator('[data-widok="b2b.katalog"]')).not.toHaveAttribute("aria-current", "page");

      if (ekran.telefon) {
        // Telefon: koszyk to osobny ekran; Katalog wraca do katalogu bez koszyka obok.
        await expect(DZISIEJSZY["b2b.katalog"](page)).toHaveCount(0);
        await otworzWidok(page, "b2b.katalog");
        await expect(DZISIEJSZY["b2b.katalog"](page)).toBeVisible();
        await expect(koszyk).toHaveCount(0);
      } else {
        // Tablet: katalog z koszykiem obok (koszyk po prawej, w tym samym pasie wysokości).
        await otworzWidok(page, "b2b.katalog");
        const szukaj = DZISIEJSZY["b2b.katalog"](page);
        await expect(szukaj).toBeVisible();
        await expect(koszyk).toBeVisible();
        const ramkaKatalogu = await szukaj.boundingBox();
        const ramkaKoszyka = await koszyk.boundingBox();
        expect(ramkaKatalogu && ramkaKoszyka, "ramki katalogu i koszyka").toBeTruthy();
        expect(ramkaKoszyka!.x).toBeGreaterThanOrEqual(ramkaKatalogu!.x + ramkaKatalogu!.width);
        expect(ramkaKoszyka!.y).toBeLessThan(ramkaKatalogu!.y + ramkaKatalogu!.height);
      }
    });

    test("W-68/K1, K2: kuweta z katalogu trafia do koszyka (licznik przy Koszyku), na telefonie przez pasek „Przejdź do koszyka”, na tablecie w koszyku obok", async ({
      page,
    }) => {
      const klient = await zalozKonto(scena, "b2b_client");

      await zaloguj(page, klient.konto);
      await otworzWidok(page, "b2b.katalog");
      const pasek = page.getByRole("navigation", { name: "Nawigacja panelu" });
      const przejdz = page.getByRole("button", { name: /^Przejdź do koszyka: / });
      await expect(przejdz).toHaveCount(0);

      await dodajKuwete(page, "Śmietanka");
      await expect(pasek.getByRole("button", { name: "Koszyk, 1" })).toBeVisible();

      if (ekran.telefon) {
        await expect(przejdz).toBeVisible();
        await expect(przejdz).toHaveAccessibleName(/^Przejdź do koszyka: 1 kuweta, \d+ zł$/);
        // Pasek koszyka nad dolnym paskiem nawigacji.
        const ramkaPrzejdz = await przejdz.boundingBox();
        const ramkaPaska = await pasek.boundingBox();
        expect(ramkaPrzejdz!.y + ramkaPrzejdz!.height).toBeLessThanOrEqual(ramkaPaska!.y);
        await przejdz.click();
      } else {
        await expect(przejdz).toHaveCount(0);
      }

      const koszyk = page.getByRole("region", { name: /^Koszyk \(1\)$/ });
      await expect(koszyk).toBeVisible();
      await expect(koszyk.getByRole("heading", { name: "Śmietanka", exact: true })).toBeVisible();
      await expect(koszyk.getByRole("button", { name: "ZŁÓŻ ZAMÓWIENIE" })).toBeVisible();
    });
  });
}
