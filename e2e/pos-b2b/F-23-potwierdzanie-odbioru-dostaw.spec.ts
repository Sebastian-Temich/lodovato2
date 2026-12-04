import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import {
  SEED,
  dodajDostawe,
  dodajRuch,
  dodajZamowienieB2B,
  dodajZapotrzebowanie,
  nowaScena,
  odczytajDostawe,
  odczytajZamowienie,
  sprzatnij,
  statusZapotrzebowania,
  ustawStatusZamowieniaSesja,
  zalozKierownikaZPunktem,
  zalozKonto,
  type KontoFikstury,
  type Punkt,
  type Scena,
} from "../fikstury/dane-pos-b2b";
import { kafelek, kierowcaPotwierdzaDostawe, komunikat, otworzKafelek, otworzZakladkeB2B } from "./nawigacja";

// F-23 (docs/00-analiza/funkcje/F-23.md), kryteria K1–K3 z „Zachowania do zachowania”; issue #14.
// Odbiorca: kierownik punktu (/pos › DOSTAWY) i klient hurtowy (/b2b › Dostawy). Rozbieżności z kartą
// (zamierzony przebieg „towar w drodze, dopóki odbiorca nie potwierdzi”) jako test.fail() z B-5NN.

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

/** Punkt z zapotrzebowaniem w trasie i dostawą kierowcy z seeda na dziś (status pending). */
async function dostawaKierowcyDoPunktu(): Promise<KontoFikstury & { punkt: Punkt; dostawaId: string }> {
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
  return { ...kierownik, dostawaId };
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

/** Karta dostawy na liście „Dostawy do potwierdzenia” w /pos. */
function kartaDostawy(page: Page, nazwa: string) {
  return page.locator("div.border-2").filter({ has: page.getByText(nazwa, { exact: true }) });
}

test.describe("F-23: potwierdzanie odbioru dostaw w punkcie i u klienta hurtowego", () => {
  test("F-23/K1: po potwierdzeniu dostawy przez kierowcę lista „Dostawy do potwierdzenia” punktu jest pusta, a dostawa ma recipient_confirmed=true", async ({
    page,
    browser,
  }) => {
    const kierownik = await dostawaKierowcyDoPunktu();

    await kierowcaPotwierdzaDostawe(browser, kierownik.punkt.nazwa);

    await zaloguj(page, kierownik.konto);
    await expect(kafelek(page, "DOSTAWY").getByText("Potwierdź odbiór dostaw", { exact: true })).toBeVisible();
    await otworzKafelek(page, "DOSTAWY");
    await expect(page.getByText("Brak dostaw do potwierdzenia", { exact: true })).toBeVisible();
    expect(await odczytajDostawe(scena, kierownik.dostawaId)).toEqual({
      status: "delivered",
      recipient_confirmed: true,
    });
  });

  test("F-23/K1 B-502: dostawa oznaczona przez kierowcę jako dostarczona czeka na potwierdzenie odbiorcy w punkcie", async ({
    page,
    browser,
  }) => {
    // B-502: potwierdzenie kierowcy (useConfirmDelivery, src/hooks/useDeliveries.ts) od razu ustawia
    // recipient_confirmed=true, więc odbiorca nie ma czego potwierdzić (karta F-23, „Stan faktyczny”).
    test.fail(true, "B-502");
    const kierownik = await dostawaKierowcyDoPunktu();

    await kierowcaPotwierdzaDostawe(browser, kierownik.punkt.nazwa);

    await zaloguj(page, kierownik.konto);
    await expect(kafelek(page, "DOSTAWY").getByText("1 do potwierdzenia", { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await otworzKafelek(page, "DOSTAWY");
    await expect(page.getByRole("heading", { name: "Dostawy do potwierdzenia" })).toBeVisible();
    await expect(kartaDostawy(page, kierownik.punkt.nazwa)).toBeVisible();
    expect((await odczytajDostawe(scena, kierownik.dostawaId)).recipient_confirmed).toBe(false);
  });

  test("F-23/K2: kierownik punktu potwierdza odbiór dostawy delivered: recipient_confirmed=true, dostawa znika z listy", async ({
    page,
  }) => {
    const kierownik = await dostawaDoPotwierdzeniaWPunkcie();

    await zaloguj(page, kierownik.konto);
    await expect(kafelek(page, "DOSTAWY").getByText("1 do potwierdzenia", { exact: true })).toBeVisible();
    await otworzKafelek(page, "DOSTAWY");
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
    // B-503: useConfirmReceipt aktualizuje pos_requests sesją kierownika punktu, a RLS pozwala na
    // UPDATE pos_requests tylko admin/ceo/logistics; aktualizacja nie zmienia wierszy i nie daje błędu.
    test.fail(true, "B-503");
    const kierownik = await dostawaDoPotwierdzeniaWPunkcie();

    await zaloguj(page, kierownik.konto);
    await otworzKafelek(page, "DOSTAWY");
    await kartaDostawy(page, kierownik.punkt.nazwa).getByRole("button", { name: "Potwierdź odbiór" }).click();
    await expect(komunikat(page, "Odbiór potwierdzony!")).toBeVisible();
    await expect.poll(() => odczytajDostawe(scena, kierownik.dostawaId)).toMatchObject({ recipient_confirmed: true });

    await expect
      .poll(() => statusZapotrzebowania(scena, kierownik.zapotrzebowanieId), { timeout: 5_000 })
      .toBe("delivered");
  });

  test("F-23/K2 B-504: klient hurtowy widzi dostawę do swojego punktu B2B i potwierdza odbiór", async ({ page }) => {
    // B-504: zakładka „Dostawy” szuka lokalizacji klienta z type='b2b' (useB2BLocation w
    // src/pages/B2BDashboard.tsx), a punkty klientów mają type='b2b_virtual' (seed: Kawiarnia Testowa,
    // migracja 20260428221143), więc klient widzi „Brak przypisanej lokalizacji B2B”.
    test.fail(true, "B-504");
    const zamowienieId = await dodajZamowienieB2B(
      scena,
      SEED.klientB2b,
      "in_route",
      "smietanka",
      1,
      "E2E F-23: zamówienie w dostawie",
    );
    const nazwa = `Kawiarnia Testowa E2E ${randomUUID().slice(0, 8)}`;
    const { dostawaId } = await dodajDostawe(scena, {
      punkt: { id: SEED.kawiarnia, nazwa, adres: "ul. Testowa 4, 00-001 Testowo" },
      typOdbiorcy: "b2b",
      zamowienieId,
      stan: "do_potwierdzenia",
      partiaId: SEED.partiaSmietanka,
      ilosc: 1,
    });

    await zaloguj(page, KONTA.b2b_client);
    await otworzZakladkeB2B(page, "Dostawy");

    const karta = page.locator("div.border-2").filter({ has: page.getByText(`Dostawa od: ${nazwa}`) });
    await expect(karta).toBeVisible({ timeout: 5_000 });
    await karta.getByRole("button", { name: "Potwierdź odbiór" }).click();
    await expect(komunikat(page, "Odbiór potwierdzony!")).toBeVisible();
    await expect.poll(() => odczytajDostawe(scena, dostawaId)).toMatchObject({ recipient_confirmed: true });
    // Status zamówienia po potwierdzeniu sprawdza osobny test B-505 (inna przyczyna: RLS).
  });

  test("F-23/K2 B-505: potwierdzenie odbioru przez klienta hurtowego zmienia jego zamówienie in_route na delivered", async ({
    page,
  }) => {
    // B-505: useConfirmReceipt ustawia b2b_orders.status='delivered' sesją klienta, a jedyna polityka
    // UPDATE dla klienta („Clients update submitted orders”, migracja 20260306000930) dopuszcza tylko
    // zamówienia pending/submitted; zmiana in_route → delivered nie zmienia wierszy i nie daje błędu.
    // Niezależnie od B-504 (widok „Dostawy”): ta sama aktualizacja co w hooku, sesją klienta z RLS.
    test.fail(true, "B-505");
    const klient = await zalozKonto(scena, "b2b_client");
    const zamowienieId = await dodajZamowienieB2B(
      scena,
      klient.userId,
      "in_route",
      "smietanka",
      1,
      "E2E F-23: zamówienie w dostawie",
    );
    // Klucz anon (publiczny, z buildu) z nagłówka żądania aplikacji do API po zalogowaniu.
    const zadanieApi = page.waitForRequest((r) => r.url().includes("/rest/v1/") && Boolean(r.headers()["apikey"]));

    await zaloguj(page, klient.konto);
    const kluczAnon = (await zadanieApi).headers()["apikey"];

    const zmienione = await ustawStatusZamowieniaSesja(kluczAnon, klient.konto, zamowienieId, "delivered");
    expect(await odczytajZamowienie(scena, zamowienieId)).toMatchObject({ status: "delivered" });
    expect(zmienione).toBe(1);
  });

  test("F-23/K3: punkt bez dostaw do potwierdzenia pokazuje „Brak dostaw do potwierdzenia” i „Wróć”", async ({
    page,
  }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);

    await zaloguj(page, kierownik.konto);
    await otworzKafelek(page, "DOSTAWY");

    await expect(page.getByText("Brak dostaw do potwierdzenia", { exact: true })).toBeVisible();
    await expect(page.getByText("Wszystkie dostawy zostały potwierdzone", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Wróć", exact: true }).click();
    await expect(kafelek(page, "DOSTAWY")).toBeVisible();
  });
});
