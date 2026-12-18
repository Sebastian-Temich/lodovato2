import type { Page } from "@playwright/test";
import { dzisWarszawa } from "../../src/lib/dataLokalna";
import {
  dzienWarszawaZa,
  expect,
  ostatniaChwilaPoPolnocyWPolsce,
  otworzLogistyke,
  podpisz,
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

async function punktTrasy(dane: DaneOperacji, id: string) {
  return dane.wiersz<{
    status: string;
    signature_data: string | null;
    delivered_at: string | null;
    recipient_confirmed: boolean;
  }>("delivery_points", id, "status, signature_data, delivered_at, recipient_confirmed");
}

test.describe("F-17 Logistyka: auto i dostawy", () => {
  test("F-17/K1: „Dostarczono w całości” 4 szt.: ruch delivery auto → odbiorca, punkt i zapotrzebowanie delivered", async ({
    page,
    dane,
  }) => {
    test.fixme(true, "N16: stary przebieg dostawy wyłączony w T63, nowy przebieg w T64 #222");
    const odbiorca = await dane.lokalizacja("pos", "Punkt K1");
    const tworca = await dane.konto("pos_leader", "Lider punktu");
    const zapotrzebowanie = await dane.zapotrzebowanie(odbiorca, tworca.id, "in_route", []);
    const zlecenie = await dane.zlecenie("pos", odbiorca, zapotrzebowanie);
    const d = await przygotujDostawe(dane, odbiorca, zlecenie);
    await otworzDostawe(page, d);

    await expect(page.getByText("4 szt.", { exact: true })).toBeVisible();
    await podpisz(page);
    await page.getByRole("button", { name: "Dostarczono w całości" }).click();

    await expect(page.getByText("Dostawa potwierdzona")).toBeVisible();
    await expect.poll(async () => (await punktTrasy(dane, d.punkt)).status).toBe("delivered");
    const punkt = await punktTrasy(dane, d.punkt);
    expect(punkt.signature_data).toMatch(/^data:image\/png;base64,/);
    expect(punkt.delivered_at).not.toBeNull();
    // B-502 (W-29/K3): odbiór potwierdza odbiorca, nie logistyk.
    expect(punkt.recipient_confirmed).toBe(false);
    const dostawy = (await dane.ruchy(d.partia.id)).filter((r) => r.type === "delivery");
    expect(dostawy).toHaveLength(1);
    expect(dostawy[0]).toMatchObject({ from_location: d.auto.id, to_location: odbiorca.id, quantity: 4 });
    expect(await dane.stan(d.partia.id, d.auto.id)).toBe(0);
    await expect
      .poll(async () => (await dane.wiersz<{ status: string }>("pos_requests", zapotrzebowanie, "status")).status)
      .toBe("delivered");
  });

  test("F-17/K1 (zamówienie B2B): po dostawie w całości powiązane zamówienie B2B ma status delivered", async ({
    page,
    dane,
  }) => {
    test.fixme(true, "N16: stary przebieg dostawy wyłączony w T63, nowy przebieg w T64 #222");
    // B-406 naprawiony w N5 (issue #55, ADR-016/ADR-017): logistics zapisuje in_route → delivered.
    const klient = await dane.konto("b2b_client", "Klient K1");
    const odbiorca = await dane.lokalizacja("b2b_virtual", "Klient B2B K1", klient.id);
    const smakZamowienia = await dane.smak("Zamówienie K1");
    const zamowienie = await dane.zamowienieB2b(klient.id, "in_route", [{ smak: smakZamowienia, ilosc: 4 }]);
    const zlecenie = await dane.zlecenie("b2b", odbiorca, zamowienie);
    const d = await przygotujDostawe(dane, odbiorca, zlecenie);
    await otworzDostawe(page, d);

    await page.getByRole("button", { name: "Dostarczono w całości" }).click();

    await expect(page.getByText("Dostawa potwierdzona")).toBeVisible();
    await expect.poll(async () => (await punktTrasy(dane, d.punkt)).status).toBe("delivered");
    await expect
      .poll(async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status)
      .toBe("delivered");
  });

  test("F-17/K2: „Częściowa dostawa” 2 z 4: ruch 2 szt., punkt partial, zapotrzebowanie delivered, na aucie zostają 2 szt.", async ({
    page,
    dane,
  }) => {
    test.fixme(true, "N16: stary przebieg dostawy wyłączony w T63, nowy przebieg w T64 #222");
    // B-405 (N6, W-28/K1): stan partial zapisuje się.
    const odbiorca = await dane.lokalizacja("pos", "Punkt K2");
    const tworca = await dane.konto("pos_leader", "Lider punktu");
    const zapotrzebowanie = await dane.zapotrzebowanie(odbiorca, tworca.id, "in_route", []);
    const zlecenie = await dane.zlecenie("pos", odbiorca, zapotrzebowanie);
    const d = await przygotujDostawe(dane, odbiorca, zlecenie);
    await otworzDostawe(page, d);

    await page.getByRole("button", { name: "Częściowa dostawa" }).click();
    await page.getByRole("spinbutton").fill("2");
    await page.getByRole("button", { name: "Potwierdź" }).click();

    await expect(page.getByText("Częściowa dostawa zapisana")).toBeVisible();
    await expect.poll(async () => (await punktTrasy(dane, d.punkt)).status).toBe("partial");
    // B-502 (W-29/K3): częściowa dostawa też czeka na potwierdzenie odbiorcy.
    expect((await punktTrasy(dane, d.punkt)).recipient_confirmed).toBe(false);
    const dostawy = (await dane.ruchy(d.partia.id)).filter((r) => r.type === "delivery");
    expect(dostawy).toHaveLength(1);
    expect(dostawy[0]).toMatchObject({ from_location: d.auto.id, to_location: odbiorca.id, quantity: 2 });
    expect(await dane.stan(d.partia.id, d.auto.id)).toBe(2);
    await expect
      .poll(async () => (await dane.wiersz<{ status: string }>("pos_requests", zapotrzebowanie, "status")).status)
      .toBe("delivered");
  });

  test("F-17/K3: „Nie dostarczono”: punkt failed, brak ruchów, stan auta bez zmian", async ({ page, dane }) => {
    test.fixme(true, "N16: stary przebieg dostawy wyłączony w T63, nowy przebieg w T64 #222");
    // B-405 (N6, W-28/K2): stan failed zapisuje się.
    const odbiorca = await dane.lokalizacja("pos", "Punkt K3");
    const d = await przygotujDostawe(dane, odbiorca);
    await otworzDostawe(page, d);

    await page.getByRole("button", { name: "Nie dostarczono" }).click();
    // #181: okno „Czy na pewno?” przed zapisem.
    const okno = page.getByRole("alertdialog", { name: "Oznaczyć dostawę jako niedostarczoną?" });
    await expect(okno).toBeVisible();
    await okno.getByRole("button", { name: "Nie dostarczono" }).click();

    await expect(page.getByText("Dostawa odrzucona")).toBeVisible();
    await expect.poll(async () => (await punktTrasy(dane, d.punkt)).status).toBe("failed");
    expect((await punktTrasy(dane, d.punkt)).recipient_confirmed).toBe(false);
    expect((await dane.ruchy(d.partia.id)).filter((r) => r.type === "delivery")).toHaveLength(0);
    expect(await dane.stan(d.partia.id, d.auto.id)).toBe(4);
  });

  test("F-17/K4: bez podpisu „Dostarczono w całości” i tak zapisuje dostawę", async ({ page, dane }) => {
    test.fixme(true, "N16: stary przebieg dostawy wyłączony w T63, nowy przebieg w T64 #222");
    const odbiorca = await dane.lokalizacja("pos", "Punkt K4");
    const d = await przygotujDostawe(dane, odbiorca);
    await otworzDostawe(page, d);

    await expect(page.getByText("Podpis Klienta")).toBeVisible();
    await page.getByRole("button", { name: "Dostarczono w całości" }).click();

    await expect(page.getByText("Dostawa potwierdzona")).toBeVisible();
    await expect.poll(async () => (await punktTrasy(dane, d.punkt)).status).toBe("delivered");
    expect((await punktTrasy(dane, d.punkt)).signature_data).toBeNull();
    expect(await dane.stan(d.partia.id, odbiorca.id)).toBe(4);
    expect(await dane.stan(d.partia.id, d.auto.id)).toBe(0);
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
