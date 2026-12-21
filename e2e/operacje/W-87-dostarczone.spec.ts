import type { Page } from "@playwright/test";
import { atrapaMap, expect, test, type KontoTestowe } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// W-87 (issue #224, T67): piąta kolumna „Dostarczone” na tablicy logistyki i znacznik czekania na
// potwierdzenie odbiorcy; W-88/K3: „Przyjmij zamówienie” czytelne przy pięciu kolumnach w 1280 px.
// Logistyk wchodzi od logowania na /logistics i otwiera Kompletację wspólnym pomocnikiem
// (/logistics?widok=kompletacja). Dane testu kluczem service_role (fikstura dane-operacje), konta z
// unikalnym znacznikiem. Chwile potwierdzenia i załadunku przestawiane kluczem service_role (straże
// przystanku działają tylko dla roli authenticated).
// - K1: dostawa potwierdzona 1 dzień temu jest w „Dostarczone” z „Potwierdzono DD.MM GG:MM”.
// - K2: dostawa potwierdzona 8 dni temu nie ma karty, zamówienie zostaje delivered.
// - K3: odbiorca potwierdza w drugim kontekście, karta przechodzi do „Dostarczone” bez przeładowania.
// - K4: karta „W trasie” załadowana 3 dni temu ma znacznik, załadowana dziś nie.

const DOBA_MS = 24 * 60 * 60 * 1000;
/** Odświeżanie kolumn co 30 s (zapas zmian na żywo) z zapasem na zapytanie i render. */
const CZAS_ODSWIEZENIA = 45_000;

function temu(dni: number, godzin = 0): string {
  return new Date(Date.now() - dni * DOBA_MS - godzin * 60 * 60 * 1000).toISOString();
}

/** „DD.MM GG:MM” w czasie polskim, liczone niezależnie od aplikacji. */
function dataGodzina(iso: string): string {
  const czesci = new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const cz = (typ: string) => czesci.find((c) => c.type === typ)?.value;
  return `${cz("day")}.${cz("month")} ${cz("hour")}:${cz("minute")}`;
}

async function otworzKompletacje(page: Page, logistyk: KontoTestowe): Promise<void> {
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, logistyk);
  await otworzWidok(page, "logistyka.kompletacja");
  await expect(page).toHaveURL(/\/logistics\?(.*&)?widok=kompletacja(&|$)/);
}

function kolumna(page: Page, nazwa: string) {
  return page.getByRole("region", { name: nazwa });
}

/** Kolumny tablicy: regiony w siatce, której pierwszą kolumną jest „Do przyjęcia”. */
function kolumnyTablicy(page: Page) {
  return kolumna(page, "Do przyjęcia").locator("xpath=..").getByRole("region");
}

function kafel(page: Page, nazwaKolumny: string, tekst: string) {
  return kolumna(page, nazwaKolumny).locator("div.border-2").filter({ has: page.getByText(tekst, { exact: true }) });
}

test.describe("W-87 Kompletacja: kolumna „Dostarczone” i znacznik czekania", () => {
  test("W-87/K1 i K2: potwierdzona 1 dzień temu jest w piątej kolumnie „Dostarczone” z czasem potwierdzenia; sprzed 8 dni nie ma karty, a zamówienie zostaje", async ({
    page,
    dane,
  }) => {
    const logistyk = await dane.konto("logistics", "Logistyk W87 K1");
    const { konto: kierowca } = await dane.kontoZAutem("driver", "Kierowca W87 K1");
    const klient = await dane.konto("b2b_client", "Klient W87 K1");
    const odbiorca = await dane.lokalizacja("b2b_virtual", "Hurt W87 K1", klient.id);
    const odbiorcaStary = await dane.lokalizacja("b2b_virtual", "Hurt W87 K2", klient.id);
    const smak = await dane.smak("Dostarczone K1");

    const potwierdzone = async (miejsce: typeof odbiorca, kiedy: string) => {
      const zamowienie = await dane.zamowienieB2b(klient.id, "delivered", [{ smak, ilosc: 2 }]);
      const zlecenie = await dane.zlecenie("b2b", miejsce, zamowienie);
      const punkt = await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: miejsce, zlecenieId: zlecenie, pozycje: [] });
      const { error } = await dane.db
        .from("delivery_points")
        .update({ status: "delivered", delivered_at: kiedy, recipient_confirmed: true, recipient_confirmed_at: kiedy })
        .eq("id", punkt);
      if (error) throw new Error(`Potwierdzenie przystanku: ${error.message}`);
      return zamowienie;
    };
    const wczoraj = temu(1);
    const zamowienie = await potwierdzone(odbiorca, wczoraj);
    const zamowienieStare = await potwierdzone(odbiorcaStary, temu(8));
    const { order_number: numer } = await dane.wiersz<{ order_number: string }>("b2b_orders", zamowienie, "order_number");

    await otworzKompletacje(page, logistyk);

    // Pięć kolumn, „Dostarczone” po „W trasie”.
    await expect(kolumnyTablicy(page)).toHaveText([/Do przyjęcia/, /Do spakowania/, /Do załadunku/, /W trasie/, /Dostarczone/]);
    const karta = kafel(page, "Dostarczone", odbiorca.nazwa);
    await expect(karta).toHaveCount(1);
    await expect(karta.getByText(`Potwierdzono ${dataGodzina(wczoraj)}`, { exact: true })).toBeVisible();
    await expect(karta.getByText(numer, { exact: true })).toBeVisible();
    await expect(karta.getByRole("button")).toHaveCount(0);

    // K2: sprzed 8 dni nie ma na tablicy, w bazie zostaje delivered (R3).
    await expect(page.getByText(odbiorcaStary.nazwa, { exact: true })).toHaveCount(0);
    expect((await dane.wiersz<{ status: string }>("b2b_orders", zamowienieStare, "status")).status).toBe("delivered");
  });

  test("W-87/K3: odbiorca potwierdza dostawę, a karta przechodzi z „W trasie” do „Dostarczone” bez przeładowania", async ({
    page,
    browser,
    dane,
  }) => {
    test.setTimeout(120_000);
    const logistyk = await dane.konto("logistics", "Logistyk W87 K3");
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca W87 K3");
    const klient = await dane.konto("b2b_client", "Klient W87 K3");
    const odbiorca = await dane.lokalizacja("b2b_virtual", "Hurt W87 K3", klient.id);
    const smak = await dane.smak("Dostarczone K3");
    const partia = await dane.partia(smak, { ilosc: 2, wiekGodzin: 72 });
    await dane.naAuto(partia, auto, 2);
    const zamowienie = await dane.zamowienieB2b(klient.id, "in_route", [{ smak, ilosc: 2 }]);
    const zlecenie = await dane.zlecenie("b2b", odbiorca, zamowienie);
    await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca, zlecenieId: zlecenie, pozycje: [{ partia, ilosc: 2 }] });

    await otworzKompletacje(page, logistyk);
    await expect(kafel(page, "W trasie", klient.imie)).toHaveCount(1);
    await expect(kafel(page, "Dostarczone", odbiorca.nazwa)).toHaveCount(0);
    await page.evaluate(() => {
      (window as unknown as { __w87BezPrzeladowania?: boolean }).__w87BezPrzeladowania = true;
    });

    const kontekstKlienta = await browser.newContext();
    try {
      const strona = await kontekstKlienta.newPage();
      await strona.goto("/login");
      await zaloguj(strona, klient);
      await otworzWidok(strona, "b2b.dostawy");
      const dostawa = strona.getByRole("region", { name: "W drodze" }).locator("[data-dostawa]");
      await expect(dostawa).toHaveCount(1);
      await dostawa.getByRole("button", { name: "Potwierdzam dostawę" }).click();
      await strona.getByRole("alertdialog", { name: "Potwierdzenie dostawy" }).getByRole("button", { name: "Tak, potwierdzam" }).click();
      await expect(strona.getByText("Dostawa potwierdzona.", { exact: true })).toBeVisible();
    } finally {
      await kontekstKlienta.close();
    }

    const karta = kafel(page, "Dostarczone", odbiorca.nazwa);
    await expect(karta).toHaveCount(1, { timeout: CZAS_ODSWIEZENIA });
    await expect(karta.getByText(/^Potwierdzono \d{2}\.\d{2} \d{2}:\d{2}$/)).toBeVisible();
    await expect(karta.getByText(smak.nazwa, { exact: true })).toBeVisible();
    await expect(kafel(page, "W trasie", klient.imie)).toHaveCount(0);
    await expect(page).toHaveURL(/[?&]widok=kompletacja(&|$)/);
    expect(
      await page.evaluate(() => (window as unknown as { __w87BezPrzeladowania?: boolean }).__w87BezPrzeladowania),
    ).toBe(true);
  });

  test("W-87/K4: karta „W trasie” załadowana 3 dni temu ma „Czeka na potwierdzenie odbiorcy od 3 dni”, załadowana dziś nie", async ({
    page,
    dane,
  }) => {
    const logistyk = await dane.konto("logistics", "Logistyk W87 K4");
    const { konto: kierowca } = await dane.kontoZAutem("driver", "Kierowca W87 K4");
    const klientStary = await dane.konto("b2b_client", "Klient W87 K4 stary");
    const klientNowy = await dane.konto("b2b_client", "Klient W87 K4 nowy");
    const smak = await dane.smak("Czeka K4");

    const wTrasie = async (klient: KontoTestowe, opis: string) => {
      const miejsce = await dane.lokalizacja("b2b_virtual", opis, klient.id);
      const zamowienie = await dane.zamowienieB2b(klient.id, "in_route", [{ smak, ilosc: 1 }]);
      const zlecenie = await dane.zlecenie("b2b", miejsce, zamowienie);
      return dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: miejsce, zlecenieId: zlecenie, pozycje: [] });
    };
    const punktStary = await wTrasie(klientStary, "Hurt W87 K4 stary");
    await wTrasie(klientNowy, "Hurt W87 K4 nowy");
    const { error } = await dane.db.from("delivery_points").update({ created_at: temu(3, 1) }).eq("id", punktStary);
    if (error) throw new Error(`Chwila załadunku: ${error.message}`);

    await otworzKompletacje(page, logistyk);

    const stary = kafel(page, "W trasie", klientStary.imie);
    await expect(stary).toHaveCount(1);
    await expect(stary.getByText("Czeka na potwierdzenie odbiorcy od 3 dni", { exact: true })).toBeVisible();
    const nowy = kafel(page, "W trasie", klientNowy.imie);
    await expect(nowy).toHaveCount(1);
    await expect(nowy.getByText(/Czeka na potwierdzenie odbiorcy/)).toHaveCount(0);
  });
});

test.describe("W-88/K3: „Przyjmij zamówienie” przy pięciu kolumnach", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("W-88/K3: w 1280 px z pięcioma kolumnami „Przyjmij zamówienie” na karcie „Do przyjęcia” jest czytelne w całości", async ({
    page,
    dane,
  }) => {
    const logistyk = await dane.konto("logistics", "Logistyk W88 K3");
    const klient = await dane.konto("b2b_client", "Klient W88 K3");
    const smak = await dane.smak("Przyjmij K3");
    await dane.zamowienieB2b(klient.id, "submitted", [{ smak, ilosc: 1 }]);

    await otworzKompletacje(page, logistyk);

    await expect(kolumnyTablicy(page)).toHaveCount(5);
    const przycisk = kafel(page, "Do przyjęcia", klient.imie).getByRole("button", { name: "Przyjmij zamówienie" });
    await expect(przycisk).toBeVisible();
    // #243 (W-90): tytuły kart zawijają się, więc karty są wyższe i karta testu może być poniżej okna.
    await przycisk.scrollIntoViewIfNeeded();
    await expect(przycisk).toBeInViewport();
    // Tekst nie wychodzi poza przycisk, a żadne słowo nie jest przełamane w środku (każde w jednej linii).
    const pomiar = await przycisk.evaluate((el) => {
      const slowa: { slowo: string; linie: number }[] = [];
      for (const wezel of Array.from(el.childNodes)) {
        if (wezel.nodeType !== Node.TEXT_NODE || !wezel.textContent?.trim()) continue;
        const tekst = wezel.textContent;
        let poczatek = 0;
        for (const czesc of tekst.split(/(\s+)/)) {
          if (czesc.trim()) {
            const zakres = document.createRange();
            zakres.setStart(wezel, poczatek);
            zakres.setEnd(wezel, poczatek + czesc.length);
            const linie = new Set(Array.from(zakres.getClientRects()).map((r) => Math.round(r.top)));
            slowa.push({ slowo: czesc, linie: linie.size });
          }
          poczatek += czesc.length;
        }
      }
      return { nadmiarSzerokosci: el.scrollWidth - el.clientWidth, nadmiarWysokosci: el.scrollHeight - el.clientHeight, slowa };
    });
    expect(pomiar.nadmiarSzerokosci).toBeLessThanOrEqual(0);
    expect(pomiar.nadmiarWysokosci).toBeLessThanOrEqual(0);
    expect(pomiar.slowa).toEqual([
      { slowo: "Przyjmij", linie: 1 },
      { slowo: "zamówienie", linie: 1 },
    ]);
  });
});
