import { expect, test, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import { aktualizuj, usunLokalizacjeTestowa, zalozLokalizacjeTestowa, type LokalizacjaTestowa } from "../fikstury/dane-admin";

// W-81/K1 (issue #193, T56; ADR-036 pkt 4, 6): administrator wchodzi od logowania na /admin, otwiera
// „Mapa punktów” z menu (otworzWidok, admin.mapa_punktow) i widzi mapę z pinezkami punktu POS i klienta
// B2B założonych w teście (współrzędne zapisane kluczem service_role; wiersze seeda tylko czytane).
// Filtr „B2B” zostawia pinezkę B2B, „Szczegóły” w dymku otwierają szczegóły lokalizacji. Kafelki OSM
// i Nominatim są przechwycone (page.route): test nie zależy od sieci OSM, a wyświetlenie mapy nie
// wyszukuje adresów (ADR-036 pkt 3).

/** Kafelki puste; zapytania do Nominatim liczone (powinno ich nie być). */
async function przechwycOSM(page: Page): Promise<string[]> {
  const zapytania: string[] = [];
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: Buffer.alloc(0) }),
  );
  await page.route("https://nominatim.openstreetmap.org/**", async (route) => {
    zapytania.push(route.request().url());
    await route.fulfill({ status: 200, contentType: "application/json", json: [] });
  });
  return zapytania;
}

test.describe("W-81: „Mapa punktów” w panelu administracji", () => {
  let pos: LokalizacjaTestowa;
  let b2b: LokalizacjaTestowa;

  test.beforeEach(async () => {
    pos = await zalozLokalizacjeTestowa({ prefiks: "E2E Mapa POS" });
    b2b = await zalozLokalizacjeTestowa({ prefiks: "E2E Mapa B2B", typ: "b2b_virtual" });
    await aktualizuj("pos_locations", `id=eq.${pos.id}`, { lat: 50.061697, lng: 19.937116 });
    await aktualizuj("pos_locations", `id=eq.${b2b.id}`, { lat: 50.07, lng: 20.03 });
  });

  test.afterEach(async () => {
    await usunLokalizacjeTestowa(pos.id);
    await usunLokalizacjeTestowa(b2b.id);
  });

  test("K1: z menu „Mapa punktów” mapa z pinezkami POS i B2B; filtr „B2B”; „Szczegóły” otwierają lokalizację", async ({ page }) => {
    const nominatim = await przechwycOSM(page);
    await zaloguj(page, KONTA.admin);
    await otworzWidok(page, "admin.mapa_punktow");

    await expect(page.getByRole("heading", { level: 1, name: "Mapa punktów" })).toBeVisible();
    const mapa = page.getByRole("region", { name: "Mapa punktów POS i B2B" });
    await expect(mapa).toBeVisible();
    await expect(mapa.getByRole("link", { name: "autorzy OpenStreetMap" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Wszystkie" })).toHaveAttribute("aria-checked", "true");

    const pinezkaPos = mapa.locator(`[title="POS: ${pos.name}"]`);
    const pinezkaB2b = mapa.locator(`[title="B2B: ${b2b.name}"]`);
    await expect(pinezkaPos).toBeVisible();
    await expect(pinezkaB2b).toBeVisible();

    await page.getByRole("radio", { name: "B2B" }).click();
    await expect(pinezkaPos).toHaveCount(0);
    await expect(pinezkaB2b).toBeVisible();

    await pinezkaB2b.click();
    await page.getByRole("button", { name: `Szczegóły: ${b2b.name}` }).click();
    await expect(page.getByRole("dialog", { name: b2b.name })).toBeVisible();

    expect(nominatim).toEqual([]);
  });
});
