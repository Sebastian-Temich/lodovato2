import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { pobierz } from "../fikstury/dane-admin";
import { KONTA, zaloguj } from "../fikstury/konta";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";
import { MASKI, wymagana } from "./maski";
import { CHWILA, ZRZUTY } from "./widoki";

// Zrzuty ekranu do dokumentacji użytkowej i „Instrukcji” (issue #206, T59; W-83, ADR-038 pkt 5, 6).
// Uruchamia je tylko workflow .github/workflows/zrzuty.yml (ZRZUTY=1, projekt `zrzuty`) na lokalnym
// Supabase z seedem i datami z e2e/zrzuty/przygotuj-dane.sql. Spec niczego nie zapisuje w bazie.

/** Katalog artefaktu `zrzuty-dokumentacji`; w środku ścieżki jak w repo (docs/uzytkownik/zrzuty/…). */
const KATALOG_ARTEFAKTU = "zrzuty-dokumentacji";

/** Zastępczy kafelek mapy: jasne tło z siatką „ulic”, zawsze taki sam. */
const KAFELEK = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <rect width="256" height="256" fill="#eef0ea"/>
  <path d="M0 64H256M0 192H256M64 0V256M192 0V256" stroke="#ffffff" stroke-width="10"/>
  <path d="M0 128H256M128 0V256" stroke="#dfe3d8" stroke-width="4"/>
</svg>`;

/**
 * Zamyka sieć zewnętrzną: OSM dostaje atrapę (kafelki i puste wyszukiwanie), każdy inny adres spoza
 * komputera runnera jest przerywany i trafia na zwracaną listę.
 */
async function zamknijSiec(page: Page): Promise<string[]> {
  const obce: string[] = [];
  await page.route(
    (url) => /^https?:$/.test(url.protocol) && !["127.0.0.1", "localhost"].includes(url.hostname),
    async (trasa) => {
      const adres = new URL(trasa.request().url());
      if (adres.hostname === "tile.openstreetmap.org") {
        await trasa.fulfill({ contentType: "image/svg+xml", body: KAFELEK });
      } else if (adres.hostname === "nominatim.openstreetmap.org") {
        await trasa.fulfill({ json: [] });
      } else {
        obce.push(adres.href);
        await trasa.abort();
      }
    },
  );
  return obce;
}

/** Widok wczytany: bez trwających zapytań, szkieletów i kółek ładowania, z gotową czcionką. */
async function czekajNaWidok(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".animate-pulse, .animate-spin").filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText(/^Ładowanie/).filter({ visible: true })).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

test.beforeAll(async () => {
  const [partia] = await pobierz<{ created_at: string }>(
    "production_batches",
    "select=created_at&id=eq.d0000000-0000-4000-8000-000000000004",
  );
  expect(
    new Date(partia.created_at).toISOString(),
    "daty seeda przesunięte na CHWILA (e2e/zrzuty/przygotuj-dane.sql)",
  ).toBe(CHWILA.toISOString());
});

for (const { widok, konto: nazwaKonta, okno, plik } of ZRZUTY) {
  test.describe(() => {
    test.use({ viewport: okno });

    test(`zrzut ${plik}`, async ({ page }, testInfo) => {
      const konto = KONTA[nazwaKonta];
      const obce = await zamknijSiec(page);

      // Logowanie na prawdziwym zegarze, potem stała data i przeładowanie na adresie widoku (ADR-026 pkt 3).
      await zaloguj(page, konto);
      await otworzWidok(page, widok.klucz as KluczWidoku);
      await page.clock.setFixedTime(CHWILA);
      // Kursor po kliknięciu menu podświetlałby na zrzucie przypadkową pozycję.
      await page.mouse.move(0, 0);
      await page.reload();
      await expect(page.locator("header").getByText(konto.etykieta, { exact: true })).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${konto.panel}\\?widok=${widok.zakladka}$`));
      await czekajNaWidok(page);
      await expect(page.getByText(/Coś poszło nie tak|Nie udało się/)).toHaveCount(0);

      for (const maska of MASKI.filter((m) => wymagana(m, widok.klucz))) {
        expect(await maska.lokator(page, konto).count(), `maska „${maska.nazwa}” na ${widok.klucz}`).toBeGreaterThan(0);
      }

      await page.screenshot({
        path: path.join(testInfo.project.outputDir, KATALOG_ARTEFAKTU, plik),
        mask: MASKI.map((m) => m.lokator(page, konto)),
        maskColor: "#a3a3a3",
        animations: "disabled",
      });
      expect(obce, "połączenia poza runner").toEqual([]);
    });
  });
}
