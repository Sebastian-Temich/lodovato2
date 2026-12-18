import type { Page } from "@playwright/test";
import { atrapaMap, expect, test, type DaneOperacji, type KontoTestowe, type Lokalizacja } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import { wybierzKierowceTras } from "../wspolne/trasy";

// W-80 (issue #192, T55; ADR-035 pkt 2, ADR-036 pkt 4–5): mapy trasy osiągalne z /logistics przez menu
// („Trasy” i „Auto”), pinezki z miejsca lokalizacji odbiorcy i zero zapytań do Nominatim przy wyświetleniu
// trasy (W-80/K1, K5, część e2e). Kafelki OSM i Nominatim przechwycone (`atrapaMap`): test nie zależy od
// sieci. Szczegóły stanów, „Nawiguj” i mapki w „Kompletacji”: tests/jednostkowe/w80-mapa-trasy.test.tsx.

const RYNEK = { lat: 50.061697, lng: 19.937116 };
const KAZIMIERZ = { lat: 50.051849, lng: 19.944544 };

/** Wskazanie miejsca lokalizacji (jak administrator w W-79): pos_locations.lat/lng. */
async function ustawMiejsce(dane: DaneOperacji, lokalizacja: Lokalizacja, miejsce: { lat: number; lng: number }): Promise<void> {
  const { error } = await dane.db.from("pos_locations").update(miejsce).eq("id", lokalizacja.id);
  if (error) throw new Error(`miejsce lokalizacji: ${error.message}`);
}

/** Trasa dnia konta: dwa punkty z miejscem lokalizacji i jeden bez. */
async function trasaDnia(dane: DaneOperacji, konto: KontoTestowe): Promise<Lokalizacja[]> {
  const rynek = await dane.lokalizacja("pos", "Mapa Rynek");
  const bezMiejsca = await dane.lokalizacja("pos", "Mapa bez miejsca");
  const kazimierz = await dane.lokalizacja("b2b_virtual", "Mapa Kazimierz");
  await ustawMiejsce(dane, rynek, RYNEK);
  await ustawMiejsce(dane, kazimierz, KAZIMIERZ);
  for (const odbiorca of [rynek, bezMiejsca, kazimierz]) {
    await dane.punktDostawy({ kierowcaId: konto.id, odbiorca, pozycje: [] });
  }
  return [rynek, bezMiejsca, kazimierz];
}

/** Logowanie z atrapą map i licznikiem zapytań do Nominatim (W-80 R4). */
async function zalogujZLicznikiem(page: Page, konto: KontoTestowe): Promise<{ wyszukiwania: string[] }> {
  const licznik = { wyszukiwania: [] as string[] };
  page.on("request", (zadanie) => {
    if (/nominatim\.openstreetmap\.org/.test(zadanie.url())) licznik.wyszukiwania.push(zadanie.url());
  });
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, konto);
  return licznik;
}

test.describe("W-80 Mapa trasy w panelu logistyki", () => {
  test("W-80/K1: kierowca w „Trasy” widzi ponumerowane pinezki z miejsca lokalizacji, bez zapytań do Nominatim", async ({
    page,
    dane,
  }) => {
    const { konto: kierowca } = await dane.kontoZAutem("driver", "Kierowca mapa");
    const [rynek, bezMiejsca, kazimierz] = await trasaDnia(dane, kierowca);
    const licznik = await zalogujZLicznikiem(page, kierowca);

    await otworzWidok(page, "logistyka.trasy");
    // N16 (W-86/K6, ADR-040 pkt 6): trasy wszystkich kierowców; numeracja pinezek dotyczy trasy konta testu.
    await wybierzKierowceTras(page, kierowca.imie);

    const mapa = page.getByRole("region", { name: "Mapa trasy dnia" });
    await expect(mapa).toBeVisible();
    await expect(mapa.getByTitle(`Punkt 1: ${rynek.nazwa}`, { exact: true })).toBeVisible();
    await expect(mapa.getByTitle(`Punkt 3: ${kazimierz.nazwa}`, { exact: true })).toBeVisible();
    await expect(mapa.getByTitle(`Punkt 2: ${bezMiejsca.nazwa}`, { exact: true })).toHaveCount(0);
    await expect(page.getByText("Bez lokalizacji na mapie: 1 punkt", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: `Nawiguj do: ${rynek.nazwa} (otwiera Google Maps)` })).toHaveAttribute(
      "href",
      `https://www.google.com/maps/dir/?api=1&destination=${RYNEK.lat.toFixed(6)},${RYNEK.lng.toFixed(6)}`,
    );
    await expect(page.getByRole("link", { name: `Nawiguj do: ${bezMiejsca.nazwa} (otwiera Google Maps)` })).toHaveAttribute(
      "href",
      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(bezMiejsca.adres)}`,
    );
    expect(licznik.wyszukiwania).toEqual([]);
  });

  test("W-80/K5: logistyk w „Auto” widzi mapę trasy swojego auta, bez zapytań do Nominatim", async ({ page, dane }) => {
    const { konto: logistyk } = await dane.kontoZAutem("logistics", "Logistyk mapa");
    const [rynek, , kazimierz] = await trasaDnia(dane, logistyk);
    const licznik = await zalogujZLicznikiem(page, logistyk);

    await otworzWidok(page, "logistyka.auto");

    const mapa = page.getByRole("region", { name: "Mapa trasy dnia" });
    await expect(mapa).toBeVisible();
    await expect(mapa.getByTitle(`Punkt 1: ${rynek.nazwa}`, { exact: true })).toBeVisible();
    await expect(mapa.getByTitle(`Punkt 3: ${kazimierz.nazwa}`, { exact: true })).toBeVisible();
    await expect(page.getByText("Bez lokalizacji na mapie: 1 punkt", { exact: true })).toBeVisible();
    expect(licznik.wyszukiwania).toEqual([]);
  });
});
