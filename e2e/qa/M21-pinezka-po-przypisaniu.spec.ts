import { atrapaMap, expect, test } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import { wybierzKierowceTras } from "../wspolne/trasy";

// QA M21 (cykl N14): przepływ W-79 → W-80. Trasa kierowcy powstaje, gdy lokalizacja odbiorcy nie ma
// jeszcze miejsca na mapie; administrator ustawia pinezkę później (zapis pos_locations.lat/lng jak w
// oknie lokalizacji). Kierowca z otwartym widokiem „Trasy” widzi pinezkę bez przeładowania strony
// (ADR-035 pkt 2: trasa czyta aktualne miejsce lokalizacji; ADR-033: zmiana pos_locations unieważnia
// zapytania tras), a „Nawiguj” prowadzi już do współrzędnych zamiast adresu. Mapy OSM przechwycone.

const RYNEK = { lat: 50.061697, lng: 19.937116 };
const MIEJSCE = { lat: 50.064651, lng: 19.94498 };

test.describe("QA M21: pinezka dodana po przypisaniu trasy", () => {
  test("kierowca widzi nową pinezkę punktu na otwartej trasie bez przeładowania, bez zapytań do Nominatim", async ({
    page,
    dane,
  }) => {
    const { konto: kierowca } = await dane.kontoZAutem("driver", "Kierowca QA M21");
    // Pierwszy punkt ma miejsce od początku: bez żadnej pinezki mapa pokazuje inny stan pusty (bez licznika).
    const zMiejscem = await dane.lokalizacja("pos", "QA M21 z pinezką");
    const { error: bladMiejsca } = await dane.db.from("pos_locations").update(RYNEK).eq("id", zMiejscem.id);
    expect(bladMiejsca).toBeNull();
    const punkt = await dane.lokalizacja("pos", "QA M21 bez pinezki");
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: zMiejscem, pozycje: [] });
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: punkt, pozycje: [] });

    const wyszukiwania: string[] = [];
    page.on("request", (zadanie) => {
      if (/nominatim\.openstreetmap\.org/.test(zadanie.url())) wyszukiwania.push(zadanie.url());
    });
    await atrapaMap(page);
    await page.goto("/login");
    await zaloguj(page, kierowca);
    await otworzWidok(page, "logistyka.trasy");
    // N16 (W-86/K6, ADR-040 pkt 6): trasy wszystkich kierowców; numeracja pinezek dotyczy trasy konta testu.
    await wybierzKierowceTras(page, kierowca.imie);

    const mapa = page.getByRole("region", { name: "Mapa trasy dnia" });
    const nawiguj = page.getByRole("link", { name: `Nawiguj do: ${punkt.nazwa} (otwiera Google Maps)` });
    await expect(mapa.getByTitle(`Punkt 1: ${zMiejscem.nazwa}`, { exact: true })).toBeVisible();
    await expect(page.getByText("Bez lokalizacji na mapie: 1 punkt", { exact: true })).toBeVisible();
    await expect(nawiguj).toHaveAttribute(
      "href",
      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(punkt.adres)}`,
    );

    const { error } = await dane.db.from("pos_locations").update(MIEJSCE).eq("id", punkt.id);
    expect(error).toBeNull();

    await expect(mapa.getByTitle(`Punkt 2: ${punkt.nazwa}`, { exact: true })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Bez lokalizacji na mapie: 1 punkt", { exact: true })).toHaveCount(0);
    await expect(nawiguj).toHaveAttribute(
      "href",
      `https://www.google.com/maps/dir/?api=1&destination=${MIEJSCE.lat.toFixed(6)},${MIEJSCE.lng.toFixed(6)}`,
    );
    expect(wyszukiwania).toEqual([]);
  });
});
