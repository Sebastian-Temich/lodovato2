import { expect, test, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import { unikalny, usunLokalizacjeONazwie } from "../fikstury/dane-admin";

// QA M22 (cykl N14): przepływ W-79 → W-81. Administrator dodaje punkt sprzedaży w „Lokalizacje”,
// wskazuje miejsce przyciskiem „Znajdź na mapie” (atrapa Nominatim), zapisuje, a potem z menu otwiera
// „Mapa punktów” i widzi pinezkę tego punktu; filtr „B2B” ją ukrywa, „POS” pokazuje. Wyświetlenie mapy
// punktów nie wysyła zapytań do Nominatim (ADR-036 pkt 3). Kafelki OSM przechwycone.

const ADRES = "ul. Szewska 10, 31-009 Kraków";
const WYNIK_NOMINATIM = [{ lat: "50.0617", lon: "19.9349", display_name: "Szewska 10, Kraków" }];
const NAGLOWKI_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

async function przechwycOSM(page: Page): Promise<string[]> {
  const zapytania: string[] = [];
  await page.route("https://nominatim.openstreetmap.org/**", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: NAGLOWKI_CORS });
      return;
    }
    zapytania.push(route.request().url());
    await route.fulfill({ status: 200, contentType: "application/json", headers: NAGLOWKI_CORS, json: WYNIK_NOMINATIM });
  });
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: Buffer.alloc(0) }),
  );
  return zapytania;
}

test.describe("QA M22: pinezka z okna lokalizacji na „Mapie punktów”", () => {
  test("punkt dodany z pinezką w „Lokalizacje” jest na „Mapie punktów” z filtrem POS", async ({ page }) => {
    const nazwa = unikalny("E2E QA M22");
    const zapytania = await przechwycOSM(page);
    try {
      await zaloguj(page, KONTA.admin);
      await otworzWidok(page, "admin.lokalizacje");
      await page.getByRole("button", { name: "Dodaj", exact: true }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByPlaceholder("np. Lodziarnia Rynek").fill(nazwa);
      await dialog.getByPlaceholder("np. ul. Rynek 5").fill(ADRES);
      await dialog.getByRole("button", { name: "Znajdź na mapie" }).click();
      await expect(dialog.getByText("Miejsce wskazane. Możesz przeciągnąć pinezkę.", { exact: true })).toBeVisible();
      await dialog.getByRole("button", { name: "Dodaj", exact: true }).click();
      await expect(page.getByText("Dodano lokalizację", { exact: true })).toBeVisible();
      const poDodaniu = zapytania.length;

      await otworzWidok(page, "admin.mapa_punktow");
      const mapa = page.getByRole("region", { name: "Mapa punktów POS i B2B" });
      const pinezka = mapa.locator(`[title="POS: ${nazwa}"]`);
      await expect(pinezka).toBeVisible();

      await page.getByRole("radio", { name: "B2B" }).click();
      await expect(pinezka).toHaveCount(0);
      await page.getByRole("radio", { name: "POS" }).click();
      await expect(pinezka).toBeVisible();

      expect(zapytania.length).toBe(poDodaniu);
    } finally {
      await usunLokalizacjeONazwie(nazwa);
    }
  });
});
