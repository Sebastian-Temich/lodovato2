import { expect, test, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import {
  SEED,
  dodajDostawe,
  dodajRuch,
  dodajZapotrzebowanie,
  nowaScena,
  odczytajDostawe,
  sprzatnij,
  statusZapotrzebowania,
  zalozKierownikaZPunktem,
  type KontoFikstury,
  type Punkt,
  type Scena,
} from "../fikstury/dane-pos-b2b";
import { kierowcaPotwierdzaDostawe, komunikat, otworzWidokPos } from "./nawigacja";

// F-23 (docs/00-analiza/funkcje/F-23.md), kryteria K1–K3 z „Zachowania do zachowania”; issue #14.
// Odbiorca: kierownik punktu (/pos › DOSTAWY). Część klienta hurtowego (/b2b › Dostawy) od #116
// (T32) w F-23-odbior-dostaw-b2b.spec.ts, bez zmian oczekiwań.
// N6 (issue #61, ADR-019–ADR-021, karty W-29–W-31): dostawa czeka na potwierdzenie odbiorcy, a
// potwierdzenie domyka powiązane zapotrzebowanie albo zamówienie. Oznaczenia test.fail() z B-502–B-505
// zdjęte; test „F-23/K1” stanu faktycznego (lista pusta po dostawie kierowcy) zastąpiony nowym przebiegiem.

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

/** Punkt z zapotrzebowaniem w trasie i dostawą kierowcy z seeda na dziś (status pending). */
async function dostawaKierowcyDoPunktu(): Promise<
  KontoFikstury & { punkt: Punkt; dostawaId: string; zapotrzebowanieId: string }
> {
  const kierownik = await zalozKierownikaZPunktem(scena);
  const zapotrzebowanie = await dodajZapotrzebowanie(
    scena,
    kierownik.punkt.id,
    kierownik.userId,
    "in_route",
    "E2E F-23: zapotrzebowanie w trasie",
  );
  // Towar na aucie kierowcy (Auto Testowe 1) pod tę dostawę: wydanie 1 kuwety z mroźni.
  await dodajRuch(scena, {
    partiaId: SEED.partiaSmietanka,
    z: SEED.mroznia,
    do: SEED.auto1,
    ilosc: 1,
    typ: "transfer",
    autorId: SEED.logistyk,
    uwagi: "E2E F-23: wydanie na auto",
  });
  const { dostawaId } = await dodajDostawe(scena, {
    punkt: kierownik.punkt,
    typOdbiorcy: "pos",
    zamowienieId: zapotrzebowanie,
    stan: "w_trasie",
    partiaId: SEED.partiaSmietanka,
    ilosc: 1,
  });
  return { ...kierownik, dostawaId, zapotrzebowanieId: zapotrzebowanie };
}

/** Punkt z dostawą oznaczoną przez kierowcę jako dostarczona i niepotwierdzoną przez odbiorcę. */
async function dostawaDoPotwierdzeniaWPunkcie(): Promise<
  KontoFikstury & { punkt: Punkt; dostawaId: string; zapotrzebowanieId: string }
> {
  const kierownik = await zalozKierownikaZPunktem(scena);
  const zapotrzebowanieId = await dodajZapotrzebowanie(
    scena,
    kierownik.punkt.id,
    kierownik.userId,
    "in_route",
    "E2E F-23: zapotrzebowanie w trasie",
  );
  const { dostawaId } = await dodajDostawe(scena, {
    punkt: kierownik.punkt,
    typOdbiorcy: "pos",
    zamowienieId: zapotrzebowanieId,
    stan: "do_potwierdzenia",
    partiaId: SEED.partiaSmietanka,
    ilosc: 1,
  });
  return { ...kierownik, dostawaId, zapotrzebowanieId };
}

/** Zadanie „Dostawy” na Starcie /pos (#121, W-67; w dzisiejszym wyglądzie: kafelek DOSTAWY). */
function zadanieDostawy(page: Page) {
  return page.locator('[data-zadanie="dostawy"]');
}

/** Karta dostawy na liście „Dostawy do potwierdzenia” w /pos. */
function kartaDostawy(page: Page, nazwa: string) {
  return page.locator("div.border-2").filter({ has: page.getByText(nazwa, { exact: true }) });
}

test.describe("F-23: potwierdzanie odbioru dostaw w punkcie", () => {
  test("F-23/K1: dostawa potwierdzona przez kierowcę czeka na odbiorcę, a po „Potwierdź odbiór” w punkcie zapotrzebowanie jest delivered (W-29/K2, zamiast testu stanu faktycznego)", async ({
    page,
    browser,
  }) => {
    test.fixme(true, "N16: stary przebieg dostawy wyłączony w T63, nowy przebieg w T64 #222");
    const kierownik = await dostawaKierowcyDoPunktu();

    await kierowcaPotwierdzaDostawe(browser, kierownik.punkt.nazwa);
    expect(await odczytajDostawe(scena, kierownik.dostawaId)).toEqual({
      status: "delivered",
      recipient_confirmed: false,
    });

    await zaloguj(page, kierownik.konto);
    await otworzWidokPos(page, "Dostawy");
    await kartaDostawy(page, kierownik.punkt.nazwa).getByRole("button", { name: "Potwierdź odbiór" }).click();
    await expect(komunikat(page, "Odbiór potwierdzony!")).toBeVisible();
    await expect(page.getByText("Brak dostaw do potwierdzenia", { exact: true })).toBeVisible();
    await expect.poll(() => odczytajDostawe(scena, kierownik.dostawaId)).toEqual({
      status: "delivered",
      recipient_confirmed: true,
    });
    await expect.poll(() => statusZapotrzebowania(scena, kierownik.zapotrzebowanieId)).toBe("delivered");
  });

  test("F-23/K1 B-502: dostawa oznaczona przez kierowcę jako dostarczona czeka na potwierdzenie odbiorcy w punkcie", async ({
    page,
    browser,
  }) => {
    test.fixme(true, "N16: stary przebieg dostawy wyłączony w T63, nowy przebieg w T64 #222");
    // B-502 (N6, W-29/K1): kierowca nie potwierdza odbioru za odbiorcę; dostawa jest na liście punktu.
    const kierownik = await dostawaKierowcyDoPunktu();

    await kierowcaPotwierdzaDostawe(browser, kierownik.punkt.nazwa);

    await zaloguj(page, kierownik.konto);
    await expect(zadanieDostawy(page).getByText("1 do potwierdzenia", { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await otworzWidokPos(page, "Dostawy");
    await expect(page.getByRole("heading", { name: "Dostawy do potwierdzenia" })).toBeVisible();
    await expect(kartaDostawy(page, kierownik.punkt.nazwa)).toBeVisible();
    expect((await odczytajDostawe(scena, kierownik.dostawaId)).recipient_confirmed).toBe(false);
  });

  test("F-23/K2: kierownik punktu potwierdza odbiór dostawy delivered: recipient_confirmed=true, dostawa znika z listy", async ({
    page,
  }) => {
    const kierownik = await dostawaDoPotwierdzeniaWPunkcie();

    await zaloguj(page, kierownik.konto);
    await expect(zadanieDostawy(page).getByText("1 do potwierdzenia", { exact: true })).toBeVisible();
    await otworzWidokPos(page, "Dostawy");
    await expect(page.getByRole("heading", { name: "Dostawy do potwierdzenia" })).toBeVisible();
    const karta = kartaDostawy(page, kierownik.punkt.nazwa);
    await expect(karta.getByText("Śmietanka", { exact: true })).toBeVisible();
    await expect(karta.getByText("1 szt.", { exact: true })).toBeVisible();
    await karta.getByRole("button", { name: "Potwierdź odbiór" }).click();

    await expect(komunikat(page, "Odbiór potwierdzony!")).toBeVisible();
    await expect(page.getByText("Brak dostaw do potwierdzenia", { exact: true })).toBeVisible();
    await expect.poll(() => odczytajDostawe(scena, kierownik.dostawaId)).toEqual({
      status: "delivered",
      recipient_confirmed: true,
    });
  });

  test("F-23/K2 B-503: potwierdzenie odbioru w punkcie zmienia powiązane zapotrzebowanie na delivered", async ({
    page,
  }) => {
    // B-503 (N6, W-30/K1): polityka „POS leaders close delivered requests (N6)” i strażnik
    // zapotrzebowań pozwalają kierownikowi domknąć zapotrzebowanie powiązane z dostawą.
    const kierownik = await dostawaDoPotwierdzeniaWPunkcie();

    await zaloguj(page, kierownik.konto);
    await otworzWidokPos(page, "Dostawy");
    await kartaDostawy(page, kierownik.punkt.nazwa).getByRole("button", { name: "Potwierdź odbiór" }).click();
    await expect(komunikat(page, "Odbiór potwierdzony!")).toBeVisible();
    await expect.poll(() => odczytajDostawe(scena, kierownik.dostawaId)).toMatchObject({ recipient_confirmed: true });

    await expect
      .poll(() => statusZapotrzebowania(scena, kierownik.zapotrzebowanieId), { timeout: 5_000 })
      .toBe("delivered");
  });

  test("F-23/K2 B-503 W-30 Z2: potwierdzenie dostawy bez powiązania nie domyka otwartego zapotrzebowania innej dostawy punktu", async ({
    page,
  }) => {
    // O-5 (ADR-021 pkt 2): dwie dostawy do tego samego punktu, obie dostarczone; pierwsza bez order_id,
    // druga powiązana z zapotrzebowaniem w trasie. Potwierdzenie pierwszej nie zmienia zapotrzebowania.
    const kierownik = await dostawaDoPotwierdzeniaWPunkcie();
    const bezPowiazania: Punkt = { ...kierownik.punkt, nazwa: `Bez powiązania ${kierownik.punkt.nazwa}` };
    const { dostawaId } = await dodajDostawe(scena, {
      punkt: bezPowiazania,
      typOdbiorcy: "pos",
      zamowienieId: null,
      stan: "do_potwierdzenia",
      partiaId: SEED.partiaSmietanka,
      ilosc: 1,
    });

    await zaloguj(page, kierownik.konto);
    await expect(zadanieDostawy(page).getByText("2 do potwierdzenia", { exact: true })).toBeVisible();
    await otworzWidokPos(page, "Dostawy");
    await kartaDostawy(page, bezPowiazania.nazwa).getByRole("button", { name: "Potwierdź odbiór" }).click();
    await expect(komunikat(page, "Odbiór potwierdzony!")).toBeVisible();
    await expect.poll(() => odczytajDostawe(scena, dostawaId)).toMatchObject({ recipient_confirmed: true });

    await expect(kartaDostawy(page, kierownik.punkt.nazwa)).toBeVisible();
    expect(await statusZapotrzebowania(scena, kierownik.zapotrzebowanieId)).toBe("in_route");
    expect((await odczytajDostawe(scena, kierownik.dostawaId)).recipient_confirmed).toBe(false);
  });

  test("F-23/K3: punkt bez dostaw do potwierdzenia pokazuje „Brak dostaw do potwierdzenia” i „Wróć”", async ({
    page,
  }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);

    await zaloguj(page, kierownik.konto);
    await otworzWidokPos(page, "Dostawy");

    await expect(page.getByText("Brak dostaw do potwierdzenia", { exact: true })).toBeVisible();
    await expect(page.getByText("Wszystkie dostawy zostały potwierdzone", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Wróć", exact: true }).click();
    await expect(zadanieDostawy(page)).toBeVisible();
  });
});
