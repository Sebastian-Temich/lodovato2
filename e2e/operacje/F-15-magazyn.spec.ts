import type { Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";
import { dzisWarszawa } from "../../src/lib/dataLokalna";
import {
  MROZNIA_ID,
  expect,
  test,
  type DaneOperacji,
  type KontoTestowe,
  type Lokalizacja,
  type Partia,
  type Smak,
} from "../fikstury/dane-operacje";

// F-15: Magazyn – wydanie towaru do odbiorcy przez kierowcę i zgłoszenie straty
// (docs/00-analiza/funkcje/F-15.md, „Zachowanie do zachowania” K1–K4). Każdy test ma własne konto
// magazyniera, kierowcę z autem, punkt odbiorcy i smak z partią w Mroźni Centralnej.

interface Wydanie {
  smak: Smak;
  partia: Partia;
  odbiorca: Lokalizacja;
  kierowca: KontoTestowe;
  auto: Lokalizacja;
}

async function przygotujWydanie(dane: DaneOperacji, ilosc: number, wiekGodzin: number): Promise<Wydanie> {
  const smak = await dane.smak("Magazyn");
  const partia = await dane.partia(smak, { ilosc, wiekGodzin });
  const odbiorca = await dane.lokalizacja("pos", "Punkt odbiorcy");
  const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca");
  return { smak, partia, odbiorca, kierowca, auto };
}

async function zalogujMagazyn(page: Page, dane: DaneOperacji, widok: KluczWidoku): Promise<void> {
  const magazynier = await dane.konto("warehouse", "Magazynier");
  await page.goto("/login");
  await zaloguj(page, magazynier);
  await otworzWidok(page, widok);
}

/** Kroki 1–4 formularza „Wydanie Towaru”: odbiorca, smak, partia, kierowca. */
async function wypelnijWydanie(page: Page, w: Wydanie): Promise<void> {
  await page.getByRole("combobox").filter({ hasText: "Wybierz odbiorcę..." }).click();
  await page.getByRole("option", { name: w.odbiorca.nazwa }).click();
  await page.getByRole("button", { name: w.smak.nazwa }).click();
  await page.getByRole("button", { name: w.partia.numer }).click();
  await page.getByRole("combobox").filter({ hasText: "Wybierz kierowcę..." }).click();
  await page.getByRole("option", { name: w.kierowca.imie }).click();
}

async function sprawdzWydanieCalejPartii(dane: DaneOperacji, w: Wydanie, ilosc: number): Promise<void> {
  await expect.poll(() => dane.stan(w.partia.id, w.auto.id)).toBe(ilosc);
  expect(await dane.stan(w.partia.id, MROZNIA_ID)).toBe(0);
  const transfer = (await dane.ruchy(w.partia.id)).filter((r) => r.type === "transfer");
  expect(transfer).toHaveLength(1);
  expect(transfer[0]).toMatchObject({ from_location: MROZNIA_ID, to_location: w.auto.id, quantity: ilosc });
  const punkty = await dane.punktyKierowcy(w.kierowca.id);
  expect(punkty).toHaveLength(1);
  expect(punkty[0]).toMatchObject({ delivery_date: dzisWarszawa(), status: "pending", location_id: w.odbiorca.id });
}

test.describe("F-15 Magazyn", () => {
  test("F-15/K1: wydanie 4 z 10 szt. do punktu z kierowcą X: mroźnia 6, auto X 4, punkt trasy na dziś", async ({
    page,
    dane,
  }) => {
    // B-401 naprawiony w #92 (W-49/K1): pole „Ilość (szt.)” pod wybraną partią.
    const w = await przygotujWydanie(dane, 10, 72);
    await zalogujMagazyn(page, dane, "magazyn.wydanie");
    await wypelnijWydanie(page, w);

    await page.getByRole("spinbutton").fill("4", { timeout: 5_000 });
    await page.getByRole("button", { name: "Wydaj Towar (4 szt.)" }).click();

    await expect(page.getByText("Towar wydany!")).toBeVisible();
    await expect.poll(() => dane.stan(w.partia.id, MROZNIA_ID)).toBe(6);
    expect(await dane.stan(w.partia.id, w.auto.id)).toBe(4);
    const punkty = await dane.punktyKierowcy(w.kierowca.id);
    expect(punkty).toHaveLength(1);
    expect(punkty[0].delivery_date).toBe(dzisWarszawa());
  });

  test("F-15/K1 (stan obecny): wydanie całej partii 10 szt.: mroźnia 0, auto kierowcy 10, punkt trasy na dziś", async ({
    page,
    dane,
  }) => {
    const w = await przygotujWydanie(dane, 10, 72);
    await zalogujMagazyn(page, dane, "magazyn.wydanie");
    await wypelnijWydanie(page, w);

    await page.getByRole("button", { name: "Wydaj Towar (10 szt.)" }).click();

    await expect(page.getByText("Towar wydany!")).toBeVisible();
    await sprawdzWydanieCalejPartii(dane, w, 10);
  });

  test("F-15/K2: partia młodsza niż 18 h pokazuje „Świeża produkcja”, a „Tak, wydaj mimo to” wydaje towar", async ({
    page,
    dane,
  }) => {
    const w = await przygotujWydanie(dane, 3, 2);
    await zalogujMagazyn(page, dane, "magazyn.wydanie");
    await wypelnijWydanie(page, w);

    await page.getByRole("button", { name: "Wydaj Towar (3 szt.)" }).click();
    const ostrzezenie = page.getByRole("alertdialog", { name: "Świeża produkcja" });
    await expect(ostrzezenie).toBeVisible();
    expect(await dane.stan(w.partia.id, MROZNIA_ID)).toBe(3);
    await ostrzezenie.getByRole("button", { name: "Tak, wydaj mimo to" }).click();

    await expect(page.getByText("Towar wydany!")).toBeVisible();
    await sprawdzWydanieCalejPartii(dane, w, 3);
  });

  test("F-15/K2 (B-401, W-49/K4): świeża partia z 10 szt., ilość 3 i „Tak, wydaj mimo to” wydaje 3 szt.: mroźnia 7, auto 3", async ({
    page,
    dane,
  }) => {
    const w = await przygotujWydanie(dane, 10, 2);
    await zalogujMagazyn(page, dane, "magazyn.wydanie");
    await wypelnijWydanie(page, w);

    await page.getByRole("spinbutton", { name: "Ilość (szt.)" }).fill("3");
    await page.getByRole("button", { name: "Wydaj Towar (3 szt.)" }).click();
    const ostrzezenie = page.getByRole("alertdialog", { name: "Świeża produkcja" });
    await expect(ostrzezenie).toBeVisible();
    await ostrzezenie.getByRole("button", { name: "Tak, wydaj mimo to" }).click();

    await expect(page.getByText("Towar wydany!")).toBeVisible();
    await expect.poll(() => dane.stan(w.partia.id, w.auto.id)).toBe(3);
    expect(await dane.stan(w.partia.id, MROZNIA_ID)).toBe(7);
    const transfer = (await dane.ruchy(w.partia.id)).filter((r) => r.type === "transfer");
    expect(transfer).toHaveLength(1);
    expect(transfer[0]).toMatchObject({ from_location: MROZNIA_ID, to_location: w.auto.id, quantity: 3 });
  });

  test("F-15/K3: strata 2 szt. z partii daje ruch loss 2 szt. z powodem i stan mroźni mniejszy o 2", async ({
    page,
    dane,
  }) => {
    const smak = await dane.smak("Strata");
    const partia = await dane.partia(smak, { ilosc: 5, wiekGodzin: 72 });
    const powod = `Rozmrożona kuweta ${dane.znacznik}`;
    await zalogujMagazyn(page, dane, "magazyn.straty");

    await page.getByRole("combobox").filter({ hasText: "Wybierz partię..." }).click();
    await page.getByRole("option", { name: `${smak.nazwa} — #${partia.numer} (5 szt)` }).click();
    await page.getByPlaceholder("Podaj ilość...").fill("2");
    await page.getByPlaceholder("Opisz przyczynę straty...").fill(powod);
    await page.getByRole("button", { name: "Zgłoś stratę" }).click();

    // Lokator zawężony do regionu toastów: sam getByText trafiał też w kopię dla czytnika ekranu
    // (aria-live Radix Toast), co dawało strict mode w webkit (backlog 56, 112, 133, 136; #152).
    await expect(
      page.getByRole("region", { name: "Notifications (F8)" }).getByText("Odnotowano stratę 2 szt.", { exact: true }),
    ).toBeVisible();
    await expect.poll(() => dane.stan(partia.id, MROZNIA_ID)).toBe(3);
    const straty = (await dane.ruchy(partia.id)).filter((r) => r.type === "loss");
    expect(straty).toHaveLength(1);
    expect(straty[0]).toMatchObject({ from_location: MROZNIA_ID, to_location: null, quantity: 2, notes: powod });
  });

  test("F-15/K4: wydanie większej ilości niż stan (stan spadł po wyborze partii) zostaje odrzucone", async ({
    page,
    dane,
  }) => {
    // Pole ilości (od #92, W-49) nie dopuszcza ilości ponad stan widoczny przy wyborze partii, więc
    // ilość ponad stan powstaje tylko wtedy, gdy stan spadnie między wyborem partii a zapisem (np. strata
    // zgłoszona równolegle). Trigger block_negative_stock ma wtedy odrzucić ruch.
    const w = await przygotujWydanie(dane, 5, 72);
    await zalogujMagazyn(page, dane, "magazyn.wydanie");
    await wypelnijWydanie(page, w);
    await expect(page.getByRole("button", { name: "Wydaj Towar (5 szt.)" })).toBeEnabled();

    await dane.ruch({ batch_id: w.partia.id, from_location: MROZNIA_ID, to_location: null, quantity: 3, type: "loss" });
    await page.getByRole("button", { name: "Wydaj Towar (5 szt.)" }).click();

    await expect(page.getByText("Błąd podczas wydania towaru")).toBeVisible();
    expect(await dane.stan(w.partia.id, MROZNIA_ID)).toBe(2);
    expect(await dane.stan(w.partia.id, w.auto.id)).toBe(0);
    expect((await dane.ruchy(w.partia.id)).filter((r) => r.type === "transfer")).toHaveLength(0);
    expect(await dane.punktyKierowcy(w.kierowca.id)).toHaveLength(0);
  });
});
