import { expect, test, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import {
  SEED,
  dodajDostawe,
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
import { komunikat, otworzWidokPos } from "./nawigacja";

// F-23 (docs/00-analiza/funkcje/F-23.md), kryteria K1–K3 z „Zachowania do zachowania”; issue #14.
// Odbiorca: kierownik punktu (/pos › Dostawy). Część klienta hurtowego (/b2b › Dostawy) od #116
// (T32) w F-23-odbior-dostaw-b2b.spec.ts.
// N6 (issue #61, ADR-019–ADR-021, karty W-29–W-31): potwierdzenie odbiorcy domyka powiązane
// zapotrzebowanie albo zamówienie.
// N16 (issue #222, T64; W-85, ADR-039): kierowca nie potwierdza dostawy. Dostawa po „Załaduj” z kierowcą
// jest w sekcji „W drodze” u odbiorcy, a „Potwierdzam dostawę” i „Tak, potwierdzam” przenoszą towar z auta
// do punktu i domykają zapotrzebowanie (potwierdz_dostawe_odbiorcy). Dostawa oznaczona przez kierowcę jako
// dostarczona przed N16 też jest w „W drodze” i domyka ją potwierdz_odbior (ADR-039 pkt 5).

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

type DostawaPunktu = KontoFikstury & { punkt: Punkt; dostawaId: string; zapotrzebowanieId: string };

/** Punkt z zapotrzebowaniem w trasie i dostawą „w trasie” (status pending, towar na Auto Testowe 1). */
async function dostawaWTrasieDoPunktu(): Promise<DostawaPunktu> {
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
    stan: "w_trasie",
    partiaId: SEED.partiaSmietanka,
    ilosc: 1,
  });
  return { ...kierownik, dostawaId, zapotrzebowanieId };
}

/** Punkt z dostawą sprzed N16 oznaczoną przez kierowcę jako dostarczona i niepotwierdzoną przez odbiorcę. */
async function dostawaSprzedN16WPunkcie(): Promise<DostawaPunktu> {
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

/** Zadanie „Dostawy” na Starcie /pos (#121, W-67). */
function zadanieDostawy(page: Page) {
  return page.locator('[data-zadanie="dostawy"]');
}

/** Sekcja „W drodze” w „Dostawach” odbiorcy (W-85). */
function wDrodze(page: Page) {
  return page.getByRole("region", { name: "W drodze" });
}

/** Karta dostawy w „W drodze” (data-dostawa = id przystanku). */
function kartaDostawy(page: Page, dostawaId: string) {
  return wDrodze(page).locator(`[data-dostawa="${dostawaId}"]`);
}

/** „Potwierdzam dostawę” na karcie i „Tak, potwierdzam” w oknie (W-85 Z1). */
async function potwierdzDostawe(page: Page, dostawaId: string): Promise<void> {
  await kartaDostawy(page, dostawaId).getByRole("button", { name: "Potwierdzam dostawę" }).click();
  const okno = page.getByRole("alertdialog", { name: "Potwierdzenie dostawy" });
  await expect(okno).toContainText("Tej operacji nie można cofnąć.");
  await okno.getByRole("button", { name: "Tak, potwierdzam" }).click();
  await expect(komunikat(page, "Dostawa potwierdzona.")).toBeVisible();
}

test.describe("F-23: potwierdzanie dostaw w punkcie (N16: potwierdza odbiorca)", () => {
  test("F-23/K1 W-85/K4: dostawa w trasie czeka w „W drodze”, a po „Potwierdzam dostawę” w punkcie przystanek i zapotrzebowanie są delivered", async ({
    page,
  }) => {
    const kierownik = await dostawaWTrasieDoPunktu();

    await zaloguj(page, kierownik.konto);
    await expect(zadanieDostawy(page).getByText("1 do potwierdzenia", { exact: true })).toBeVisible({ timeout: 5_000 });
    await otworzWidokPos(page, "Dostawy");
    await expect(kartaDostawy(page, kierownik.dostawaId).getByText("Śmietanka", { exact: true })).toBeVisible();
    expect(await odczytajDostawe(scena, kierownik.dostawaId)).toEqual({ status: "pending", recipient_confirmed: false });

    await potwierdzDostawe(page, kierownik.dostawaId);

    await expect(wDrodze(page).getByText("Brak dostaw w drodze.", { exact: true })).toBeVisible();
    await expect.poll(() => odczytajDostawe(scena, kierownik.dostawaId)).toEqual({
      status: "delivered",
      recipient_confirmed: true,
    });
    await expect.poll(() => statusZapotrzebowania(scena, kierownik.zapotrzebowanieId)).toBe("delivered");
    await expect(
      page.getByRole("region", { name: "Historia" }).locator(`[data-dostawa-historia="${kierownik.dostawaId}"]`),
    ).toBeVisible();
  });

  test("F-23/K1 B-502 W-85 R5: dostawa w trasie czeka na odbiorcę; bez jego potwierdzenia przystanek zostaje pending", async ({
    page,
  }) => {
    // B-502 (N6, W-29/K1) → W-85 R5: nikt poza odbiorcą nie potwierdza dostawy.
    const kierownik = await dostawaWTrasieDoPunktu();

    await zaloguj(page, kierownik.konto);
    await otworzWidokPos(page, "Dostawy");
    await expect(kartaDostawy(page, kierownik.dostawaId)).toBeVisible();
    await kartaDostawy(page, kierownik.dostawaId).getByRole("button", { name: "Potwierdzam dostawę" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Anuluj" }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);

    expect(await odczytajDostawe(scena, kierownik.dostawaId)).toEqual({ status: "pending", recipient_confirmed: false });
    expect(await statusZapotrzebowania(scena, kierownik.zapotrzebowanieId)).toBe("in_route");
  });

  test("F-23/K2 ADR-039 pkt 5: dostawa sprzed N16 (delivered, niepotwierdzona) jest w „W drodze” i po potwierdzeniu znika z listy", async ({
    page,
  }) => {
    const kierownik = await dostawaSprzedN16WPunkcie();

    await zaloguj(page, kierownik.konto);
    await expect(zadanieDostawy(page).getByText("1 do potwierdzenia", { exact: true })).toBeVisible();
    await otworzWidokPos(page, "Dostawy");
    const karta = kartaDostawy(page, kierownik.dostawaId);
    await expect(karta.getByText("Śmietanka", { exact: true })).toBeVisible();
    await expect(karta.getByText("1 szt.", { exact: true })).toBeVisible();

    await potwierdzDostawe(page, kierownik.dostawaId);

    await expect(wDrodze(page).getByText("Brak dostaw w drodze.", { exact: true })).toBeVisible();
    await expect.poll(() => odczytajDostawe(scena, kierownik.dostawaId)).toEqual({
      status: "delivered",
      recipient_confirmed: true,
    });
  });

  test("F-23/K2 B-503: potwierdzenie dostawy sprzed N16 w punkcie zmienia powiązane zapotrzebowanie na delivered", async ({
    page,
  }) => {
    // B-503 (N6, W-30/K1): potwierdz_odbior domyka zapotrzebowanie powiązane z dostawą.
    const kierownik = await dostawaSprzedN16WPunkcie();

    await zaloguj(page, kierownik.konto);
    await otworzWidokPos(page, "Dostawy");
    await potwierdzDostawe(page, kierownik.dostawaId);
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
    const kierownik = await dostawaSprzedN16WPunkcie();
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
    await potwierdzDostawe(page, dostawaId);
    await expect.poll(() => odczytajDostawe(scena, dostawaId)).toMatchObject({ recipient_confirmed: true });

    await expect(kartaDostawy(page, kierownik.dostawaId)).toBeVisible();
    expect(await statusZapotrzebowania(scena, kierownik.zapotrzebowanieId)).toBe("in_route");
    expect((await odczytajDostawe(scena, kierownik.dostawaId)).recipient_confirmed).toBe(false);
  });

  test("F-23/K3: punkt bez dostaw pokazuje „Brak dostaw w drodze.”, pustą „Historię” i „Wróć”", async ({ page }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);

    await zaloguj(page, kierownik.konto);
    await otworzWidokPos(page, "Dostawy");

    await expect(wDrodze(page).getByText("Brak dostaw w drodze.", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Historia" }).getByText("Brak potwierdzonych dostaw z ostatnich 30 dni.", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Wróć", exact: true }).click();
    await expect(zadanieDostawy(page)).toBeVisible();
  });
});
