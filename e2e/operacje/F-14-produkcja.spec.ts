import type { Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import { dzisWarszawa } from "../../src/lib/dataLokalna";
import {
  MROZNIA_ID,
  dzisiajNajwyzejGodzinTemu,
  expect,
  godzinTemu,
  ostatniaChwilaPoPolnocyWPolsce,
  test,
  zamrozZegarPanelu,
  type DaneOperacji,
  type Smak,
} from "../fikstury/dane-operacje";

// F-14: Produkcja – rejestracja partii, „Dziś Wyprodukowano” i korekta ilości
// (docs/00-analiza/funkcje/F-14.md, „Zachowanie do zachowania” K1–K4). Każdy test ma własne konto
// kierownika produkcji i własny smak, skutki w bazie czytane kluczem service_role.
// N8 (W-42, B-602, ADR-026 pkt 3): „dziś” to dzień polski; test nocnego okna z zamrożonym zegarem.

/** Wejście do /production › Zasilenie; z `chwila` zegar przeglądarki zamrożony po zalogowaniu. */
async function otworzZasilenie(page: Page, dane: DaneOperacji, chwila?: Date): Promise<void> {
  const kierownik = await dane.konto("production_manager", "Kierownik");
  await page.goto("/login");
  await zaloguj(page, kierownik);
  if (chwila) await zamrozZegarPanelu(page, kierownik, chwila);
  await otworzWidok(page, "produkcja.zasilenie");
}

/** Panel rejestracji partii obok listy smaków (W-66, N12; przed N12 okno dialogowe). */
function panelRejestracji(page: Page, smak: Smak) {
  return page.getByRole("region", { name: smak.nazwa });
}

async function otworzSmak(page: Page, smak: Smak): Promise<void> {
  await page.getByPlaceholder("Znajdź smak...").fill(smak.nazwa);
  await page.getByText(smak.nazwa, { exact: true }).click();
  await expect(panelRejestracji(page, smak)).toBeVisible();
}

/** Dzień polski bez myślników RRRRMMDD (część numeru partii od N7, ADR-023), wspólną funkcją ekranu. */
function dzienNumeruPartii(chwila = new Date()): string {
  return dzisWarszawa(chwila).replaceAll("-", "");
}

function wierszDzis(page: Page, numerPartii: string) {
  return page.locator("div.p-4.rounded-xl.border-2").filter({ hasText: numerPartii });
}

test.describe("F-14 Produkcja", () => {
  test("F-14/K1: PEŁNA 3 kuwety tworzy partię 3 szt. i ruch production 3 szt. 12000 g do Mroźni", async ({
    page,
    dane,
  }) => {
    const smak = await dane.smak("Produkcja K1");
    await otworzZasilenie(page, dane);
    await otworzSmak(page, smak);

    const okno = panelRejestracji(page, smak);
    await okno.getByRole("button", { name: "PEŁNA", exact: true }).click();
    const plus = okno.locator("button:has(svg.lucide-plus)");
    await plus.click();
    await plus.click();
    const dzienPrzed = dzienNumeruPartii();
    await okno.getByRole("button", { name: "Zapisz i zamknij" }).click();

    await expect(page.getByText(`Zarejestrowano 3 szt. PEŁNA — ${smak.nazwa}`)).toBeVisible();
    await expect(okno).toBeHidden();

    await expect.poll(async () => (await dane.partieSmaku(smak.id)).length).toBe(1);
    const [partia] = await dane.partieSmaku(smak.id);
    expect(partia.quantity).toBe(3);
    // N7, W-34/K4 (B-601): numer z licznika bazy RRRRMMDD-slug-01 (dzień w Europe/Warsaw).
    const mozliweNumery = new Set([dzienPrzed, dzienNumeruPartii()].map((d) => `${d}-${smak.slug}-01`));
    expect([...mozliweNumery]).toContain(partia.batch_number);
    // W-66/K2: partia z tym numerem na liście „Dziś Wyprodukowano” obok panelu.
    await expect(wierszDzis(page, partia.batch_number)).toBeVisible();
    await expect(wierszDzis(page, partia.batch_number).getByText(smak.nazwa, { exact: true })).toBeVisible();
    const ruchy = await dane.ruchy(partia.id);
    expect(ruchy).toHaveLength(1);
    expect(ruchy[0]).toMatchObject({
      type: "production",
      quantity: 3,
      from_location: null,
      to_location: MROZNIA_ID,
      batch_type: "full",
      weight_net_total: 12000,
    });
  });

  test("F-14/K2: RESZTKA bez wagi pokazuje „Podaj poprawną wagę netto (> 0)” i nic nie zapisuje", async ({
    page,
    dane,
  }) => {
    const smak = await dane.smak("Produkcja K2");
    await otworzZasilenie(page, dane);
    await otworzSmak(page, smak);

    const okno = panelRejestracji(page, smak);
    await okno.getByRole("button", { name: "RESZTKA", exact: true }).click();
    await expect(okno.getByPlaceholder("np. 3500")).toBeVisible();
    await okno.getByRole("button", { name: "Zapisz i zamknij" }).click();

    await expect(page.getByText("Podaj poprawną wagę netto (> 0)")).toBeVisible();
    await expect(okno).toBeVisible();
    expect(await dane.partieSmaku(smak.id)).toHaveLength(0);
  });

  test("F-14/K3: zmiana ilości dzisiejszej partii z 5 na 4 daje quantity 4 i korektę 1 szt. z Mroźni z wagą -4000 g", async ({
    page,
    dane,
  }) => {
    const smak = await dane.smak("Produkcja K3");
    const partia = await dane.partia(smak, { ilosc: 5, produkcja: dzisiajNajwyzejGodzinTemu(2) });
    const [ruchProdukcji] = await dane.ruchy(partia.id);
    await otworzZasilenie(page, dane);

    const wiersz = wierszDzis(page, partia.numer);
    await expect(wiersz).toBeVisible();
    await wiersz.locator("button:has(svg.lucide-pencil)").click();
    await wiersz.getByRole("spinbutton").fill("4");
    await wiersz.locator("button:has(svg.lucide-check)").click();

    await expect(page.getByText("Ilość zaktualizowana")).toBeVisible();
    await expect
      .poll(async () => (await dane.wiersz<{ quantity: number }>("production_batches", partia.id, "quantity")).quantity)
      .toBe(4);
    const ruchy = await dane.ruchy(partia.id);
    expect(ruchy).toHaveLength(2);
    expect(ruchy.find((r) => r.id === ruchProdukcji.id)).toEqual(ruchProdukcji);
    expect(ruchy.find((r) => r.type === "correction")).toMatchObject({
      quantity: 1,
      from_location: MROZNIA_ID,
      to_location: null,
      // N7, W-35 R3 (B-610): 20000 g / 5 szt. × 1 szt., ze znakiem zmniejszenia.
      weight_net_total: -4000,
    });
    expect(await dane.stan(partia.id, MROZNIA_ID)).toBe(4);
  });

  test("F-14/K4: partia wyprodukowana 2 h temu ma na liście dzisiejszej oznaczenie „DOJRZEWANIE”", async ({
    page,
    dane,
  }) => {
    const smak = await dane.smak("Produkcja K4");
    const partia = await dane.partia(smak, { ilosc: 2, produkcja: dzisiajNajwyzejGodzinTemu(2) });
    await otworzZasilenie(page, dane);

    const wiersz = wierszDzis(page, partia.numer);
    await expect(wiersz).toBeVisible();
    await expect(wiersz.getByText(smak.nazwa, { exact: true })).toBeVisible();
    await expect(wiersz.getByText("DOJRZEWANIE", { exact: true })).toBeVisible();
  });

  test("B-602 po północy w Polsce: „Dziś Wyprodukowano” pokazuje partię dnia polskiego, a partii z dnia UTC (wczoraj w Polsce) nie", async ({
    page,
    dane,
  }) => {
    // Ostatnia miniona 23:30 UTC: w Polsce już następny dzień (00:30 zimą, 01:30 latem).
    const chwila = ostatniaChwilaPoPolnocyWPolsce();
    const smak = await dane.smak("Produkcja noc");
    const smakKontroli = await dane.smak("Produkcja noc kontrola");
    // Partia tuż po północy polskiej, przed `chwila`: dziś w Polsce, ten sam dzień UTC co kontrola.
    const dzisiejsza = await dane.partia(smak, { ilosc: 2, produkcja: dzisiajNajwyzejGodzinTemu(2, chwila) });
    // Kontrola 12 h przed `chwila` (11:30 UTC): ten sam dzień UTC, ale wczoraj w Polsce.
    const kontrola = await dane.partia(smakKontroli, { ilosc: 2, produkcja: godzinTemu(12, chwila) });
    await otworzZasilenie(page, dane, chwila);

    await expect(wierszDzis(page, dzisiejsza.numer)).toBeVisible();
    await expect(wierszDzis(page, dzisiejsza.numer).getByText(smak.nazwa, { exact: true })).toBeVisible();
    // Nazwa smaku kontroli jest też w siatce smaków zakładki, więc sprawdzamy wiersz partii (numer).
    await expect(wierszDzis(page, kontrola.numer)).toHaveCount(0);
  });
});
