import type { Page } from "@playwright/test";
import { dzisWarszawa } from "../../src/lib/dataLokalna";
import {
  dzienWarszawaZa,
  expect,
  ostatniaChwilaPoPolnocyWPolsce,
  otworzLogistyke,
  test,
  type DaneOperacji,
  type KontoTestowe,
  type Lokalizacja,
  type Partia,
} from "../fikstury/dane-operacje";

// F-17: Logistyka – zakładka „Auto”: stan na pace i realizacja dostaw logistyka
// (docs/00-analiza/funkcje/F-17.md, „Zachowanie do zachowania” K1–K4). Wejście: /logistics › Auto,
// konto logistyka z własnym autem; punkt trasy na dziś z 4 kuwetami partii, która leży na aucie.
// N6 (issue #61, ADR-019, W-28, W-29): CHECK stanów punktu trasy dopuszcza partial i failed (B-405,
// test.fail zdjęte), a logistyk jako kierowca nie potwierdza odbioru za odbiorcę (B-502).
// N16 (issue #222, T64; W-85/K7, ADR-039 pkt 7): przystanek „Auto” tylko do podglądu (towar, „Nawiguj”).

interface Dostawa {
  logistyk: KontoTestowe;
  auto: Lokalizacja;
  odbiorca: Lokalizacja;
  partia: Partia;
  punkt: string;
}

/** Logistyk z autem, 4 szt. partii na aucie i punkt trasy na dziś do odbiorcy z 4 szt. */
async function przygotujDostawe(
  dane: DaneOperacji,
  odbiorca: Lokalizacja,
  zlecenieId: string | null = null,
): Promise<Dostawa> {
  const { konto: logistyk, auto } = await dane.kontoZAutem("logistics", "Logistyk");
  const smak = await dane.smak("Dostawa");
  const partia = await dane.partia(smak, { ilosc: 6, wiekGodzin: 72 });
  await dane.naAuto(partia, auto, 4);
  const punkt = await dane.punktDostawy({
    kierowcaId: logistyk.id,
    odbiorca,
    zlecenieId,
    pozycje: [{ partia, ilosc: 4 }],
  });
  return { logistyk, auto, odbiorca, partia, punkt };
}

async function otworzDostawe(page: Page, d: Dostawa): Promise<void> {
  await otworzLogistyke(page, d.logistyk, "Auto");
  await expect(page.getByText("Dostawy na dziś (1 oczekujących)")).toBeVisible();
  await page.getByRole("button", { name: d.odbiorca.nazwa }).click();
  await expect(page.getByRole("button", { name: "← Powrót" })).toBeVisible();
}

/** W-85/K7: na przystanku brak przycisków potwierdzenia (także dawnych „Częściowa”, „Nie dostarczono”) i pola podpisu. */
async function bezPotwierdzeniaIPodpisu(page: Page): Promise<void> {
  for (const nazwa of [/potwierd/i, "Dostarczono w całości", "Częściowa dostawa", "Nie dostarczono"]) {
    await expect(page.getByRole("button", { name: nazwa })).toHaveCount(0);
  }
  await expect(page.getByText(/podpis/i)).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(0);
}

async function punktTrasy(dane: DaneOperacji, id: string) {
  return dane.wiersz<{
    status: string;
    signature_data: string | null;
    delivered_at: string | null;
    recipient_confirmed: boolean;
  }>("delivery_points", id, "status, signature_data, delivered_at, recipient_confirmed");
}

test.describe("F-17 Logistyka: auto i dostawy", () => {
  // F-17/K1–K4 („Dostarczono w całości”, „Częściowa dostawa”, „Nie dostarczono”, podpis) zastąpione w N16
  // (issue #222, T64; karta W-85 „było → ma być”, R5, R6; ADR-039 pkt 7): logistyk nie potwierdza dostawy
  // i nie zbiera podpisu; dostawę potwierdza odbiorca (e2e/dostawy/W-85-dostawy-odbiorcy.spec.ts).
  test("F-17/K1 W-85/K7: przystanek „Auto” do punktu ma towar i „Nawiguj”, bez potwierdzenia i podpisu; punkt i zapotrzebowanie bez zmian", async ({
    page,
    dane,
  }) => {
    const odbiorca = await dane.lokalizacja("pos", "Punkt K1");
    const tworca = await dane.konto("pos_leader", "Lider punktu");
    const zapotrzebowanie = await dane.zapotrzebowanie(odbiorca, tworca.id, "in_route", []);
    const zlecenie = await dane.zlecenie("pos", odbiorca, zapotrzebowanie);
    const d = await przygotujDostawe(dane, odbiorca, zlecenie);
    await otworzDostawe(page, d);

    await expect(page.getByText("4 szt.", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: `Nawiguj do: ${odbiorca.nazwa} (otwiera Google Maps)` })).toBeVisible();
    await bezPotwierdzeniaIPodpisu(page);

    expect(await punktTrasy(dane, d.punkt)).toMatchObject({ status: "pending", delivered_at: null, recipient_confirmed: false });
    expect((await dane.ruchy(d.partia.id)).filter((r) => r.type === "delivery")).toHaveLength(0);
    expect(await dane.stan(d.partia.id, d.auto.id)).toBe(4);
    expect((await dane.wiersz<{ status: string }>("pos_requests", zapotrzebowanie, "status")).status).toBe("in_route");
  });

  test("F-17/K1 W-85/K7 (zamówienie B2B): przystanek „Auto” do klienta bez potwierdzenia; zamówienie zostaje in_route", async ({
    page,
    dane,
  }) => {
    const klient = await dane.konto("b2b_client", "Klient K1");
    const odbiorca = await dane.lokalizacja("b2b_virtual", "Klient B2B K1", klient.id);
    const smakZamowienia = await dane.smak("Zamówienie K1");
    const zamowienie = await dane.zamowienieB2b(klient.id, "in_route", [{ smak: smakZamowienia, ilosc: 4 }]);
    const zlecenie = await dane.zlecenie("b2b", odbiorca, zamowienie);
    const d = await przygotujDostawe(dane, odbiorca, zlecenie);
    await otworzDostawe(page, d);

    await bezPotwierdzeniaIPodpisu(page);

    expect((await punktTrasy(dane, d.punkt)).status).toBe("pending");
    expect((await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status).toBe("in_route");
  });

  test("B-602 po północy w Polsce: „Auto” pokazuje punkt trasy dnia polskiego, a punktu z dniem UTC (wczoraj w Polsce) nie", async ({
    page,
    dane,
  }) => {
    // N8 (W-42/K6, ADR-026 pkt 3): ostatnia miniona 23:30 UTC, w Polsce już następny dzień.
    const chwila = ostatniaChwilaPoPolnocyWPolsce();
    const { konto: logistyk, auto } = await dane.kontoZAutem("logistics", "Logistyk noc");
    const smak = await dane.smak("Dostawa noc");
    const partia = await dane.partia(smak, { ilosc: 4, wiekGodzin: 72 });
    await dane.naAuto(partia, auto, 4);
    const dzisiejszy = await dane.lokalizacja("pos", "Punkt dziś PL");
    const kontrola = await dane.lokalizacja("pos", "Punkt dzień UTC");
    await dane.punktDostawy({ kierowcaId: logistyk.id, odbiorca: dzisiejszy, pozycje: [{ partia, ilosc: 2 }], data: dzisWarszawa(chwila) });
    // Dzień UTC chwili `chwila` to wczoraj w Polsce.
    await dane.punktDostawy({ kierowcaId: logistyk.id, odbiorca: kontrola, pozycje: [{ partia, ilosc: 2 }], data: dzienWarszawaZa(-1, chwila) });
    await otworzLogistyke(page, logistyk, "Auto", { chwila });

    await expect(page.getByText("Dostawy na dziś (1 oczekujących)")).toBeVisible();
    await expect(page.getByRole("button", { name: dzisiejszy.nazwa })).toBeVisible();
    await expect(page.getByRole("button", { name: kontrola.nazwa })).toHaveCount(0);
  });
});
