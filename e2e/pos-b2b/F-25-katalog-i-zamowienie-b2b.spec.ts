import { expect, test, type Locator, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import {
  SEED,
  nowaScena,
  odczytajZamowienie,
  sprzatajZamowieniaKlienta,
  sprzatnij,
  zalozKonto,
  zamowieniaKlienta,
  type Scena,
} from "../fikstury/dane-pos-b2b";
import { komunikat, otworzZakladkeB2B } from "./nawigacja";
import { dataKalendarza, dzisWarszawa } from "../../src/lib/dataLokalna";

// F-25 (docs/00-analiza/funkcje/F-25.md), kryteria K1, K3 i K4 z „Zachowania do zachowania”; issue #14.
// F-25/K2 (współbieżne zamówienia) sprawdza T4 w testach integracyjnych (#11), poza zakresem.
// Wejście: /login kontem b2b_client, potem /b2b › Katalog.

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

/** Karta smaku w katalogu (nagłówek z nazwą smaku). */
function kartaSmaku(page: Page, nazwa: string): Locator {
  return page.locator("div.border-2").filter({ has: page.getByRole("heading", { name: nazwa, exact: true }) });
}

/** Przycisk koszyka w nagłówku panelu (ikona koszyka, bez napisu „DODAJ”). */
function przyciskKoszyka(page: Page): Locator {
  return page
    .locator("button", { has: page.locator("svg.lucide-shopping-cart") })
    .filter({ hasNotText: "DODAJ" });
}

/** Dodaje do koszyka 1 kuwetę smaku z katalogu i otwiera koszyk. */
async function dodajDoKoszykaIOtworz(page: Page, nazwa: string): Promise<Locator> {
  await kartaSmaku(page, nazwa).getByRole("button", { name: "DODAJ DO ZAMÓWIENIA" }).click();
  await expect(page.getByText("Wybierz ilość", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "POTWIERDŹ", exact: true }).click();
  await przyciskKoszyka(page).click();
  const koszyk = page.getByRole("dialog", { name: /^Koszyk \(1\)$/ });
  await expect(koszyk).toBeVisible();
  await expect(koszyk.getByRole("heading", { name: nazwa, exact: true })).toBeVisible();
  return koszyk;
}

test.describe("F-25: klient hurtowy – katalog i składanie zamówienia", () => {
  test("F-25/K1: koszyk bez daty dostawy po „Złóż zamówienie” daje toast „Wybierz datę dostawy” i nie zapisuje zamówienia", async ({
    page,
  }) => {
    const przed = await zamowieniaKlienta(scena, SEED.klientB2b);

    await zaloguj(page, KONTA.b2b_client);
    await otworzZakladkeB2B(page, "Katalog");
    const koszyk = await dodajDoKoszykaIOtworz(page, "Śmietanka");
    await expect(koszyk.getByRole("button", { name: "Wybierz datę" })).toBeVisible();
    await koszyk.getByRole("button", { name: "ZŁÓŻ ZAMÓWIENIE" }).click();

    await expect(komunikat(page, "Wybierz datę dostawy")).toBeVisible();
    await expect(komunikat(page, "Data dostawy jest wymagana")).toBeVisible();
    await expect(page.getByText("Zamówienie złożone!")).toHaveCount(0);
    expect(await zamowieniaKlienta(scena, SEED.klientB2b)).toEqual(przed);
  });

  test("F-25/K3: złożone zamówienie ma status submitted, a aktywna rezerwacja zmniejsza dostępność w katalogu", async ({
    page,
  }) => {
    // Klient fikstury bez alokacji: katalog pokazuje wszystkie smaki B2B, dostępność = mroźnia/widoczność − rezerwacje.
    const klient = await zalozKonto(scena, "b2b_client");
    sprzatajZamowieniaKlienta(scena, klient.userId);

    await zaloguj(page, klient.konto);
    await otworzZakladkeB2B(page, "Katalog");
    const dostepnosc = kartaSmaku(page, "Śmietanka").getByText(/^\d+ szt$/);
    await expect(dostepnosc).toBeVisible();
    const przed = Number.parseInt((await dostepnosc.textContent()) ?? "", 10);
    expect(przed, "Śmietanka dostępna przed zamówieniem").toBeGreaterThan(1);

    const koszyk = await dodajDoKoszykaIOtworz(page, "Śmietanka");
    await koszyk.getByRole("button", { name: "Wybierz datę" }).click();
    await page.getByRole("button", { name: "Go to next month" }).click();
    await page.getByRole("gridcell", { name: "15", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(koszyk.getByRole("button", { name: "Wybierz datę" })).toHaveCount(0);
    await koszyk.getByRole("button", { name: "ZŁÓŻ ZAMÓWIENIE" }).click();

    const potwierdzenie = page.getByRole("dialog", { name: "Zamówienie złożone!" });
    await expect(potwierdzenie).toBeVisible();
    await expect(potwierdzenie.getByText("Numer zamówienia")).toBeVisible();

    await expect.poll(() => zamowieniaKlienta(scena, klient.userId)).toHaveLength(1);
    const [zamowienie] = await zamowieniaKlienta(scena, klient.userId);
    // N12 (W-61/K9, O-3): pełny numer zamówienia z bazy zamiast skrótu UUID, w potwierdzeniu i na liście.
    const { data: numer, error: bladNumeru } = await scena.db
      .from("b2b_orders")
      .select("order_number")
      .eq("id", zamowienie.id)
      .single();
    expect(bladNumeru).toBeNull();
    expect(numer?.order_number).toMatch(/^[0-9]{8}_[a-z0-9]{1,30}(_[0-9]+)?$/);
    await expect(potwierdzenie.getByText(numer!.order_number, { exact: true })).toBeVisible();
    expect(await odczytajZamowienie(scena, zamowienie.id)).toEqual({
      status: "submitted",
      rezerwacje: 1,
      rezerwacjeAktywne: 1,
    });

    await potwierdzenie.getByRole("button", { name: "Zamknij" }).click();
    await expect(kartaSmaku(page, "Śmietanka").getByText(`${przed - 1} szt`, { exact: true })).toBeVisible();

    await otworzZakladkeB2B(page, "Zamówienia");
    await expect(page.getByText(numer!.order_number, { exact: true })).toBeVisible();
  });

  test("F-25/K4: smak bez flagi B2B nie pojawia się w katalogu", async ({ page }) => {
    const { data: mango, error } = await scena.db
      .from("flavors")
      .select("name, is_active, is_b2b_available")
      .eq("slug", "mango")
      .single();
    expect(error).toBeNull();
    expect(mango, "seed: Mango aktywne, bez flagi B2B").toEqual({
      name: "Mango",
      is_active: true,
      is_b2b_available: false,
    });
    // Klient bez alokacji: katalog nie zawęża smaków do przydzielonych (F-10), decyduje flaga B2B.
    const klient = await zalozKonto(scena, "b2b_client");

    await zaloguj(page, klient.konto);
    await otworzZakladkeB2B(page, "Katalog");

    await expect(kartaSmaku(page, "Śmietanka")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Mango", exact: true })).toHaveCount(0);
    await page.getByPlaceholder("Szukaj smaku...").fill("Mango");
    await expect(page.getByText("Nie znaleziono smaków", { exact: true })).toBeVisible();
  });
});

/** 15. dzień następnego miesiąca względem dzisiejszego dnia polskiego (RRRR-MM-DD). */
function pietnastyNastepnegoMiesiaca(): string {
  const [rok, miesiac] = dzisWarszawa().split("-").map(Number);
  return dataKalendarza(new Date(rok, miesiac, 15));
}

test.describe("F-25: data dostawy w przeglądarce ze strefą polską (N8, W-44/K3)", () => {
  // Tylko ten blok: przeglądarka jak u klienta w Polsce (ADR-026 pkt 4); reszta testów bez zmian (UTC CI).
  test.use({ timezoneId: "Europe/Warsaw" });

  test("B-603: zamówienie w bazie ma dzień kliknięty w kalendarzu (15. następnego miesiąca), nie dzień wcześniej", async ({
    page,
  }) => {
    const klient = await zalozKonto(scena, "b2b_client");
    sprzatajZamowieniaKlienta(scena, klient.userId);
    const oczekiwanyDzien = pietnastyNastepnegoMiesiaca();

    await zaloguj(page, klient.konto);
    await otworzZakladkeB2B(page, "Katalog");
    const koszyk = await dodajDoKoszykaIOtworz(page, "Śmietanka");
    await koszyk.getByRole("button", { name: "Wybierz datę" }).click();
    await page.getByRole("button", { name: "Go to next month" }).click();
    await page.getByRole("gridcell", { name: "15", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(koszyk.getByRole("button", { name: "Wybierz datę" })).toHaveCount(0);
    await koszyk.getByRole("button", { name: "ZŁÓŻ ZAMÓWIENIE" }).click();

    await expect(page.getByRole("dialog", { name: "Zamówienie złożone!" })).toBeVisible();
    await expect.poll(() => zamowieniaKlienta(scena, klient.userId)).toHaveLength(1);
    const [zamowienie] = await zamowieniaKlienta(scena, klient.userId);
    const { data, error } = await scena.db.from("b2b_orders").select("delivery_date").eq("id", zamowienie.id).single();
    expect(error).toBeNull();
    expect(data?.delivery_date).toBe(oczekiwanyDzien);
  });
});
