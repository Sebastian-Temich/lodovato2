import { expect, test, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import { pobierz, unikalny, usunLokalizacjeONazwie } from "../fikstury/dane-admin";

// W-79/K1, K5 (issue #191, T54; ADR-036 pkt 4): administrator wchodzi od logowania na /admin, otwiera
// „Lokalizacje” z menu (otworzWidok, admin.lokalizacje), w oknie „Dodaj lokalizację” szuka adresu na
// mapie i zapisuje punkt. Nominatim i kafelki OSM są przechwycone (page.route): test nie zależy od sieci
// OSM. Sprawdzenie w bazie: zapisane współrzędne punktu (zaokrąglone do 6 miejsc, karta W-79).

const ADRES = "ul. Floriańska 3, 31-019 Kraków";
const WYNIK_NOMINATIM = [{ lat: "50.0624419", lon: "19.9393551", display_name: "Floriańska 3, Kraków" }];
const ZAPISANE = { lat: 50.062442, lng: 19.939355 };

const NAGLOWKI_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

/** Atrapy OSM: Nominatim zwraca jedno miejsce, kafelki puste. Zwraca listę adresów zapytań do Nominatim. */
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

async function otworzDodawanie(page: Page) {
  await zaloguj(page, KONTA.admin);
  await otworzWidok(page, "admin.lokalizacje");
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Dodaj lokalizację", { exact: true })).toBeVisible();
  return dialog;
}

test.describe("W-79: miejsce punktu na mapie w oknie „Dodaj lokalizację”", () => {
  test("K1: „Znajdź na mapie” (atrapa Nominatim) i „Dodaj” zapisują współrzędne punktu w bazie", async ({ page }) => {
    const nazwa = unikalny("E2E Punkt W79");
    const zapytania = await przechwycOSM(page);
    try {
      const dialog = await otworzDodawanie(page);
      await dialog.getByPlaceholder("np. Lodziarnia Rynek").fill(nazwa);
      await dialog.getByPlaceholder("np. ul. Rynek 5").fill(ADRES);

      // Typ domyślny „Punkt Sprzedaży”: mapa pod adresem, Polska bez pinezki (W-79 Z1, Z2, R7).
      const mapa = dialog.getByRole("region", { name: "Mapa miejsca punktu" });
      await expect(mapa).toBeVisible();
      await expect(mapa.getByRole("link", { name: "autorzy OpenStreetMap" })).toBeVisible();
      await expect(dialog.getByText(/^Nie wskazano miejsca na mapie\./)).toBeVisible();
      expect(zapytania).toHaveLength(0);

      await dialog.getByRole("button", { name: "Znajdź na mapie" }).click();

      await expect(dialog.getByText("Miejsce wskazane. Możesz przeciągnąć pinezkę.", { exact: true })).toBeVisible();
      await expect(mapa.getByRole("button", { name: /Pinezka miejsca punktu/ })).toBeVisible();
      expect(zapytania).toHaveLength(1);
      const url = new URL(zapytania[0]);
      expect(url.searchParams.get("q")).toBe(ADRES);
      expect(url.searchParams.get("countrycodes")).toBe("pl");

      await dialog.getByRole("button", { name: "Dodaj", exact: true }).click();
      await expect(page.getByText("Dodano lokalizację", { exact: true })).toBeVisible();

      await expect
        .poll(async () =>
          pobierz<{ lat: number | null; lng: number | null; address: string }>(
            "pos_locations",
            `select=lat,lng,address&name=eq.${encodeURIComponent(nazwa)}`,
          ),
        )
        .toEqual([{ ...ZAPISANE, address: ADRES }]);
    } finally {
      await usunLokalizacjeONazwie(nazwa);
    }
  });

  test("K5: typ „Mroźnia” nie ma mapy w oknie", async ({ page }) => {
    await przechwycOSM(page);
    const dialog = await otworzDodawanie(page);

    await dialog.getByRole("combobox").click();
    await page.getByRole("option", { name: "Mroźnia", exact: true }).click();

    await expect(dialog.getByRole("region", { name: "Mapa miejsca punktu" })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Znajdź na mapie" })).toHaveCount(0);
  });
});
