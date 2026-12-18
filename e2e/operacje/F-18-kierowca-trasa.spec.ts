import type { Page } from "@playwright/test";
import { dzisWarszawa } from "../../src/lib/dataLokalna";
import {
  MROZNIA_ID,
  atrapaMap,
  dzienWarszawaZa,
  expect,
  karta,
  ostatniaChwilaPoPolnocyWPolsce,
  test,
  zamrozZegarPanelu,
  type KontoTestowe,
} from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import { wybierzKierowceTras } from "../wspolne/trasy";

/**
 * /logistics od logowania i widok Trasy wspólnym pomocnikiem (W-65 v2: zakładki „Moja Trasa” nie ma; E-005).
 * Od N16 „Trasy” pokazują trasy wszystkich kierowców (W-86/K6, ADR-040 pkt 6), więc test zawęża je
 * filtrem „Kierowca” do trasy konta testu.
 */
async function otworzTrasy(page: Page, konto: KontoTestowe, opcje: { chwila?: Date } = {}): Promise<void> {
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, konto);
  if (opcje.chwila) await zamrozZegarPanelu(page, konto, opcje.chwila);
  await otworzWidok(page, "logistyka.trasy");
  await wybierzKierowceTras(page, konto.imie);
}

// F-18: Kierowca – „Moja Trasa”: punkty dostaw na dziś, przystanek i zwrot z auta
// (docs/00-analiza/funkcje/F-18.md, „Zachowanie do zachowania” K1–K4; od N16 przystanek bez potwierdzenia
// dostawy, W-85/K7). Wejście: /logistics › Trasy, konto kierowcy testu z własnym autem. Mapa jest
// atrapą: testy sprawdzają listę punktów.

test.describe("F-18 Kierowca: Moja Trasa", () => {
  test("F-18/K1: kierowca z dwoma punktami na dziś widzi oba z przyciskiem „ROZPOCZNIJ”", async ({ page, dane }) => {
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca");
    const smak = await dane.smak("Trasa K1");
    const partia = await dane.partia(smak, { ilosc: 4, wiekGodzin: 72 });
    await dane.naAuto(partia, auto, 4);
    const punktA = await dane.lokalizacja("pos", "Punkt A");
    const punktB = await dane.lokalizacja("pos", "Punkt B");
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: punktA, pozycje: [{ partia, ilosc: 2 }] });
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: punktB, pozycje: [{ partia, ilosc: 2 }] });
    await otworzTrasy(page, kierowca);

    await expect(page.getByText("Punkty Dostawy (2 pozostało)")).toBeVisible();
    for (const punkt of [punktA, punktB]) {
      await expect(karta(page, punkt.nazwa).getByRole("button", { name: "ROZPOCZNIJ" })).toBeVisible();
    }
    await expect(page.getByRole("button", { name: "ROZPOCZNIJ" })).toHaveCount(2);
  });

  // F-18/K2 (zmniejszenie ilości i „POTWIERDŹ DOSTAWĘ” kierowcy) zastąpione w N16 (issue #222, T64; karta
  // W-85 „było → ma być”, R5, R6; ADR-039 pkt 7): kierowca nie potwierdza dostawy i nie zbiera podpisu,
  // dostawę potwierdza odbiorca (e2e/dostawy/W-85-dostawy-odbiorcy.spec.ts).
  test("F-18/K2 W-85/K7: przystanek kierowcy w „Trasach” ma towar i „Nawiguj”, bez potwierdzenia, zmiany ilości i podpisu; punkt zostaje pending", async ({
    page,
    dane,
  }) => {
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca");
    const smak = await dane.smak("Trasa K2");
    const partia = await dane.partia(smak, { ilosc: 4, wiekGodzin: 72 });
    await dane.naAuto(partia, auto, 4);
    const odbiorca = await dane.lokalizacja("pos", "Punkt K2");
    const punkt = await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca, pozycje: [{ partia, ilosc: 4 }] });
    await otworzTrasy(page, kierowca);

    await karta(page, odbiorca.nazwa).getByRole("button", { name: "ROZPOCZNIJ" }).click();
    await expect(page.getByText("Towar do wydania (4 szt)")).toBeVisible();
    await expect(karta(page, smak.nazwa).getByText("4 szt.", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: `Nawiguj do: ${odbiorca.nazwa} (otwiera Google Maps)` })).toBeVisible();

    await expect(page.getByRole("button", { name: /potwierd/i })).toHaveCount(0);
    await expect(page.locator("button:has(svg.lucide-minus), button:has(svg.lucide-plus)")).toHaveCount(0);
    await expect(page.getByText(/podpis/i)).toHaveCount(0);
    await expect(page.locator("canvas")).toHaveCount(0);

    expect((await dane.wiersz<{ status: string }>("delivery_points", punkt, "status")).status).toBe("pending");
    expect((await dane.ruchy(partia.id)).filter((r) => r.type === "delivery")).toHaveLength(0);
    expect(await dane.stan(partia.id, auto.id)).toBe(4);
  });

  test("F-18/K3: zwrot 2 szt. z auta daje ruch return 2 szt. auto → Mroźnia Centralna", async ({ page, dane }) => {
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca");
    const smak = await dane.smak("Trasa K3");
    const partia = await dane.partia(smak, { ilosc: 5, wiekGodzin: 72 });
    await dane.naAuto(partia, auto, 3);
    await otworzTrasy(page, kierowca);

    // Przełącznik „Trasa / Zwroty” widoku trasy (pozycja menu v2 to „Zwroty i puste”, więc nazwa „Zwroty”
    // z `exact` jej nie łapie; `.last()` zostaje jako zabezpieczenie przed drugim przyciskiem o tej nazwie).
    await page.getByRole("button", { name: "Zwroty", exact: true }).last().click();
    await page.getByRole("button", { name: partia.numer }).click();
    await page.locator("button:has(svg.lucide-plus)").click();
    await expect(page.getByText("/ 3", { exact: true })).toBeVisible();
    await page.getByPlaceholder("np. uszkodzone opakowanie, nadwyżka...").fill(`Nadwyżka ${dane.znacznik}`);
    await page.getByRole("button", { name: "Zarejestruj zwrot" }).click();

    await expect(page.getByText("Zwrot zarejestrowany", { exact: true })).toBeVisible();
    await expect.poll(() => dane.stan(partia.id, auto.id)).toBe(1);
    const zwroty = (await dane.ruchy(partia.id)).filter((r) => r.type === "return");
    expect(zwroty).toHaveLength(1);
    expect(zwroty[0]).toMatchObject({ from_location: auto.id, to_location: MROZNIA_ID, quantity: 2 });
    expect(await dane.stan(partia.id, MROZNIA_ID)).toBe(4);
  });

  test("F-18/K4: kierowca bez punktów na dziś widzi „Brak dostaw na dziś”", async ({ page, dane }) => {
    const { konto: kierowca } = await dane.kontoZAutem("driver", "Kierowca");
    const odbiorca = await dane.lokalizacja("pos", "Punkt jutro");
    // N8 (W-45/K4): „jutro” to dzień polski + 1 (dzisWarszawa + 1 dzień kalendarza).
    const jutro = dzienWarszawaZa(1);
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca, pozycje: [], data: jutro });
    await otworzTrasy(page, kierowca);

    await expect(page.getByText("Brak dostaw na dziś")).toBeVisible();
    await expect(page.getByText("Punkty Dostawy (0 pozostało)")).toBeVisible();
    await expect(page.getByRole("button", { name: "ROZPOCZNIJ" })).toHaveCount(0);
  });

  test("W-61/K11: szczegół dostawy B2B pokazuje numer swojego zamówienia pod nazwą klienta, dostawa do punktu bez numeru", async ({
    page,
    dane,
  }) => {
    // N12 (issue #117, O-3, Z9): dostawa → zlecenie wydania typu b2b → zamówienie → order_number.
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca numer");
    const smak = await dane.smak("Trasa numer");
    const partia = await dane.partia(smak, { ilosc: 6, wiekGodzin: 72 });
    await dane.naAuto(partia, auto, 6);
    const klient = await dane.konto("b2b_client", "Klient numer");
    const odbiorcaB2b = await dane.lokalizacja("b2b_virtual", "Hurt numer", klient.id);
    const punktSprzedazy = await dane.lokalizacja("pos", "Punkt bez numeru");
    const numery: string[] = [];
    for (let i = 0; i < 2; i++) {
      const zamowienie = await dane.zamowienieB2b(klient.id, "in_route", [{ smak, ilosc: 1 }]);
      const zlecenie = await dane.zlecenie("b2b", odbiorcaB2b, zamowienie);
      await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: odbiorcaB2b, zlecenieId: zlecenie, pozycje: [{ partia, ilosc: 1 }] });
      numery.push((await dane.wiersz<{ order_number: string }>("b2b_orders", zamowienie, "order_number")).order_number);
    }
    expect(new Set(numery).size).toBe(2);
    const zleceniePos = await dane.zlecenie("pos", punktSprzedazy, null);
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: punktSprzedazy, zlecenieId: zleceniePos, pozycje: [{ partia, ilosc: 1 }] });
    await otworzTrasy(page, kierowca);
    await expect(page.getByText("Punkty Dostawy (3 pozostało)")).toBeVisible();

    const kartyB2b = page.locator("div.border-2").filter({ has: page.getByRole("heading", { name: odbiorcaB2b.nazwa, exact: true }) });
    const wsteczSzczegolu = page.locator("button:has(svg.lucide-arrow-left)");
    const pokazane: string[] = [];
    for (let i = 0; i < 2; i++) {
      await kartyB2b.nth(i).getByRole("button", { name: "ROZPOCZNIJ" }).click();
      const naglowek = page.getByRole("heading", { level: 2, name: odbiorcaB2b.nazwa, exact: true });
      await expect(naglowek).toBeVisible();
      // Numer bezpośrednio pod nazwą klienta; każda dostawa pokazuje tylko numer swojego zamówienia.
      const podNazwa = naglowek.locator("xpath=following-sibling::*[1]");
      await expect(podNazwa).toHaveText(/^[0-9]{8}_[a-z0-9]{1,30}(_[0-9]+)?$/);
      const numer = (await podNazwa.textContent()) ?? "";
      expect(numery).toContain(numer);
      await expect(page.getByText(numery.find((n) => n !== numer)!, { exact: true })).toHaveCount(0);
      pokazane.push(numer);
      await wsteczSzczegolu.click();
    }
    expect([...pokazane].sort()).toEqual([...numery].sort());

    await karta(page, punktSprzedazy.nazwa).getByRole("button", { name: "ROZPOCZNIJ" }).click();
    const naglowekPunktu = page.getByRole("heading", { level: 2, name: punktSprzedazy.nazwa, exact: true });
    await expect(naglowekPunktu).toBeVisible();
    await expect(naglowekPunktu.locator("xpath=following-sibling::*[1]")).toHaveText(punktSprzedazy.adres);
    await expect(page.getByText(/^[0-9]{8}_/)).toHaveCount(0);
  });

  test("B-602 po północy w Polsce: „Moja Trasa” pokazuje punkt dnia polskiego, a punktu z dniem UTC (wczoraj w Polsce) nie", async ({
    page,
    dane,
  }) => {
    // N8 (W-42/K6, ADR-026 pkt 3): ostatnia miniona 23:30 UTC, w Polsce już następny dzień.
    const chwila = ostatniaChwilaPoPolnocyWPolsce();
    const { konto: kierowca } = await dane.kontoZAutem("driver", "Kierowca noc");
    const dzisiejszy = await dane.lokalizacja("pos", "Punkt dziś PL");
    const kontrola = await dane.lokalizacja("pos", "Punkt dzień UTC");
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: dzisiejszy, pozycje: [], data: dzisWarszawa(chwila) });
    // Dzień UTC chwili `chwila` to wczoraj w Polsce.
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: kontrola, pozycje: [], data: dzienWarszawaZa(-1, chwila) });
    await otworzTrasy(page, kierowca, { chwila });

    await expect(page.getByText("Punkty Dostawy (1 pozostało)")).toBeVisible();
    await expect(karta(page, dzisiejszy.nazwa).getByRole("button", { name: "ROZPOCZNIJ" })).toBeVisible();
    await expect(page.getByText(kontrola.nazwa, { exact: true })).toHaveCount(0);
  });
});
