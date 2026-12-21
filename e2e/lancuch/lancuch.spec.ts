import { rmSync } from "node:fs";
import path from "node:path";
import type { Browser, BrowserContext, Locator, Page } from "@playwright/test";
import { atrapaMap, karta, type KontoTestowe } from "../fikstury/dane-operacje";
import { BRAK_PUNKTU, ILOSCI, MROZNIA_ID, expect, test, type ScenaLancucha } from "../fikstury/dane-lancuch";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";
import { wybierzKierowceTras } from "../wspolne/trasy";
import { dzisWarszawa } from "../../src/lib/dataLokalna";

// W-76 (issue #151, T49): jeden test prowadzi towar od partii w produkcji przez mroźnię, zamówienie B2B,
// zapotrzebowanie punktu, kompletację, trasę i dostawę do analizy stanów administratora. Siedem kontekstów
// przeglądarki (R2) jest otwartych przez cały test, każdy zalogowany raz na własne konto z fikstury
// dane-lancuch (R4). Każdy widok, który sprawdza zmianę innej osoby, jest otwarty przed tą zmianą
// (osobna karta w kontekście tej samej osoby) i nie jest przeładowywany ani nawigowany ponownie: zmiana
// musi przyjść na żywo w ciągu 15 s (W-71 Z3, K2). Znacznik w `window` każdej karty potwierdza na końcu,
// że żadna nie została przeładowana.
// Zakres widoków karty W-71 (każdy wiersz co najmniej raz):
// 1. partia i ruch mroźni: magazyn.stan, logistyka.mroznia, admin.mroznia, admin.stan_globalny, admin.pulpit;
// 2. zamówienie B2B: logistyka.kompletacja, admin.zamowienia_b2b, b2b.zamowienia, b2b.katalog;
// 3. zapotrzebowanie punktu: logistyka.kompletacja, admin.zamowienia_pos, admin.stan_pos;
// 4. trasa i dostawa: logistyka.trasy (kierowca), logistyka.kompletacja („W trasie”), pos.start, b2b.dostawy;
// 5. stan punktu po dostawie: pos.stan, admin.stan_pos, admin.stan_globalny, admin.lokalizacje (Ł1, #167).

/** Zmiana innej osoby widoczna bez przeładowania (W-71 Z3: do 5 s, test z zapasem do 15 s). */
const NA_ZYWO = 15_000;
/** Limit całego testu (W-76/K7). */
const LIMIT_TESTU = 10 * 60_000;
const ZNACZNIK = "__lancuchBezPrzeladowania";

test.use({ timezoneId: "Europe/Warsaw" });

// ------------------------------------------------------------------------------------- czas (R5)

/** Minuty od północy czasu polskiego. */
function minutyWPolsce(teraz = new Date()): number {
  const [godzina, minuta] = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Warsaw",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(teraz)
    .split(":")
    .map(Number);
  return godzina * 60 + minuta;
}

/** W-76 R5: ±15 min wokół północy czasu polskiego (dzień „dziś” zmienia się w trakcie łańcucha). */
function oknoPolnocy(teraz = new Date()): boolean {
  const minuty = minutyWPolsce(teraz);
  return minuty < 15 || minuty >= 24 * 60 - 15;
}

// ------------------------------------------------------------------------------------- panele

interface Panel {
  konto: KontoTestowe;
  /** Rola w nazwie zrzutu ekranu (#173), np. „logistyka”. */
  rola: string;
  kontekst: BrowserContext;
  strony: Page[];
}

/** Ramki WebSocket strony (komunikat Realtime „Subscribed to PostgreSQL” po dołączeniu kanału). */
const ramki = new WeakMap<Page, string[]>();

async function nowaKarta(panel: Panel): Promise<Page> {
  const page = await panel.kontekst.newPage();
  const odebrane: string[] = [];
  ramki.set(page, odebrane);
  page.on("websocket", (ws) => {
    ws.on("framereceived", (ramka) => {
      if (typeof ramka.payload === "string" && ramka.payload.includes("postgres_changes")) odebrane.push(ramka.payload);
      else if (typeof ramka.payload === "string" && ramka.payload.includes("Subscribed to PostgreSQL")) odebrane.push(ramka.payload);
    });
  });
  await atrapaMap(page);
  panel.strony.push(page);
  return page;
}

/** Kontekst przeglądarki osoby, zalogowany raz (R2). */
async function otworzPanel(browser: Browser, konto: KontoTestowe, rola: string, panele: Panel[]): Promise<Panel> {
  const kontekst = await browser.newContext({ timezoneId: "Europe/Warsaw" });
  const panel: Panel = { konto, rola, kontekst, strony: [] };
  panele.push(panel);
  return panel;
}

/**
 * Karta z widokiem `klucz`: pierwsza karta kontekstu loguje się od /login, kolejne wchodzą na panel z
 * sesją kontekstu (bez ponownego logowania). Czeka na kanał na żywo i stawia znacznik „bez przeładowania”.
 */
async function kartaWidoku(panel: Panel, klucz: KluczWidoku): Promise<Page> {
  const pierwsza = panel.strony.length === 0;
  const page = await nowaKarta(panel);
  if (pierwsza) {
    await zaloguj(page, panel.konto);
  } else {
    await page.goto(panel.konto.panel);
    await expect(page.locator("header").getByText(panel.konto.etykieta ?? "", { exact: true })).toBeVisible();
  }
  await otworzWidok(page, klucz);
  opisyKart.set(page, { rola: panel.rola, klucz });
  await page.evaluate((z) => {
    (window as unknown as Record<string, boolean>)[z] = true;
  }, ZNACZNIK);
  await czekajNaKanal(page);
  return page;
}

/**
 * Czeka, aż kanał na żywo karty dołączy do zmian w bazie (ramka Realtime „Subscribed to PostgreSQL”),
 * żeby zmiana nie wyprzedziła subskrypcji. Brak ramki nie przerywa testu: wtedy zostaje zapas 30 s
 * hooka, a sprawdzenia na żywo pokażą opóźnienie.
 */
async function czekajNaKanal(page: Page): Promise<void> {
  try {
    await expect
      .poll(() => (ramki.get(page) ?? []).some((r) => r.includes("Subscribed to PostgreSQL")), { timeout: 20_000 })
      .toBe(true);
  } catch {
    console.warn(`[łańcuch] brak potwierdzenia subskrypcji Realtime na ${page.url()}`);
  }
}

/** Widok tej samej karty po zmianie widoku (przed zmianą, którą ma sprawdzić). */
async function przelaczWidok(page: Page, klucz: KluczWidoku): Promise<void> {
  await otworzWidok(page, klucz);
  const opis = opisyKart.get(page);
  if (opis) opisyKart.set(page, { ...opis, klucz });
}

// ------------------------------------------------------------------------------------- zrzuty (#173)

/** Rola i bieżący widok karty do nazwy zrzutu. */
const opisyKart = new WeakMap<Page, { rola: string; klucz: KluczWidoku }>();

/** Opis karty w nazwie zrzutu: rola i widok, np. „administrator-stan-globalny”. */
function opisKarty(page: Page): string {
  const opis = opisyKart.get(page);
  if (!opis) return "karta";
  return `${opis.rola}-${opis.klucz.slice(opis.klucz.indexOf(".") + 1).replaceAll("_", "-")}`;
}

/** Katalog artefaktu CI „lancuch-zrzuty” (job e2e, .github/workflows/ci.yml). */
const KATALOG_ZRZUTOW = "lancuch-zrzuty";

function katalogZrzutow(): string {
  return path.join(test.info().project.outputDir, KATALOG_ZRZUTOW);
}

/** Pusty katalog na starcie próby: po retry w artefakcie zostają tylko zrzuty ostatniej próby. */
function wyczyscZrzuty(): void {
  rmSync(katalogZrzutow(), { recursive: true, force: true });
}

/**
 * Pola haseł i PIN-ów zakryte na zrzucie (repo publiczne). Zrzuty powstają po zalogowaniu, więc ekranu
 * logowania na nich nie ma; maska to drugie zabezpieczenie.
 */
function polaTajne(page: Page): Locator {
  return page.locator('input[type="password"], input[id*="password" i], input[id*="pin" i], input[name*="pin" i]');
}

/**
 * Zrzut pełnej strony każdej karty po kroku: `NN-rola-widok.png`, NN = numer kroku w przebiegu.
 * Błąd zrzutu (np. zamknięta karta po porażce kroku) nie przesłania błędu testu.
 */
async function zrzuty(numer: number, strony: Page[]): Promise<void> {
  const nr = String(numer).padStart(2, "0");
  for (const strona of strony) {
    const plik = path.join(katalogZrzutow(), `${nr}-${opisKarty(strona)}.png`);
    try {
      await strona.screenshot({ path: plik, fullPage: true, mask: [polaTajne(strona)] });
    } catch (blad) {
      console.warn(`[łańcuch] brak zrzutu ${plik}: ${String(blad)}`);
    }
  }
}

// ------------------------------------------------------------------------------------- lokatory

function wiersz(page: Page, tekst: string): Locator {
  return page.getByRole("row").filter({ hasText: tekst });
}

function komorka(page: Page, tekst: string, indeks: number): Locator {
  return wiersz(page, tekst).getByRole("cell").nth(indeks);
}

/** Indeks kolumny tabeli o nagłówku `nazwa` (0 = pierwsza). */
async function indeksKolumny(page: Page, nazwa: string): Promise<number> {
  await expect(page.getByRole("columnheader", { name: nazwa, exact: true })).toBeVisible();
  const naglowki = (await page.getByRole("columnheader").allTextContents()).map((t) => t.trim());
  const indeks = naglowki.indexOf(nazwa);
  expect(indeks, `kolumna „${nazwa}”`).toBeGreaterThan(0);
  return indeks;
}

/** Wartość kafla KPI Pulpitu administratora („N szt”). */
function kafelKpi(page: Page, etykieta: string): Locator {
  return page.locator(`[data-kpi="${etykieta}"] [data-kpi-wartosc]`);
}

async function liczbaKpi(page: Page, etykieta: string): Promise<number> {
  await expect(kafelKpi(page, etykieta)).toHaveText(/^\d+ szt$/);
  return Number.parseInt((await kafelKpi(page, etykieta).textContent()) ?? "", 10);
}

/** Kolumna stanu lokalizacji na liście Lokalizacji administratora („N szt”, Ł1, #167). */
function stanNaLiscieLokalizacji(page: Page, lokalizacjaId: string): Locator {
  return page.locator(`[data-lokalizacja="${lokalizacjaId}"] [data-stan-lokalizacji]`);
}

/** Kafelek kolumny Kompletacji z nazwą klienta albo punktu. */
function kafelKompletacji(page: Page, kolumna: string, nazwa: string): Locator {
  return page
    .getByRole("region", { name: kolumna })
    .locator("div.border-2")
    .filter({ has: page.getByText(nazwa, { exact: true }) });
}

function kartaKatalogu(page: Page, nazwa: string): Locator {
  return page.locator("div.border-2").filter({ has: page.getByRole("heading", { name: nazwa, exact: true }) });
}

/** Komunikat (toast); `first()`, bo toast ma też kopię dla czytnika ekranu. */
function toast(page: Page, tekst: string): Locator {
  return page.getByText(tekst).first();
}

// ------------------------------------------------------------------------------------- pomiar kroków

const czasyKrokow: { krok: string; ms: number }[] = [];
let numerKroku = 0;

/**
 * Krok testu (test.step) z pomiarem czasu i zrzutami (#173): po kroku, także nieudanym, zrzut karty, która
 * wykonała krok, i kart, w których krok sprawdza zmianę na żywo (`karty` czytane po kroku, bo krok je otwiera).
 */
async function krok(nazwa: string, cialo: () => Promise<void>, karty: () => Page[] = () => []): Promise<void> {
  numerKroku += 1;
  const start = Date.now();
  try {
    await test.step(nazwa, cialo);
  } finally {
    czasyKrokow.push({ krok: nazwa, ms: Date.now() - start });
    await zrzuty(numerKroku, karty().filter(Boolean));
  }
}

// ------------------------------------------------------------------------------------- test

test.describe.configure({ mode: "serial" });

test.describe("W-76 Test całego łańcucha z 7 panelami", () => {
  test("W-76/K1–K7, W-71/K2: partia → mroźnia → zamówienie B2B i zapotrzebowanie → kompletacja → trasa → dostawa → stany administratora, bez przeładowania", async ({
    browser,
    dane,
  }) => {
    test.skip(oknoPolnocy(), "W-76 R5: ±15 min wokół północy czasu polskiego");
    test.setTimeout(LIMIT_TESTU);
    const startTestu = Date.now();
    numerKroku = 0;
    wyczyscZrzuty();
    const panele: Panel[] = [];
    let s!: ScenaLancucha;

    try {
      await krok("Dane łańcucha (fikstura)", async () => {
        s = await dane.scena();
      });

      // Karty: każda otwarta przed zmianą, którą sprawdza.
      let produkcja!: Page;
      let magazyn!: Page;
      let kompletacja!: Page;
      let mrozniaLogistyki!: Page;
      let trasaKierowcy!: Page;
      let punkt!: Page;
      let katalog!: Page;
      let zamowieniaKlienta!: Page;
      let pulpit!: Page;
      let mrozniaAdministratora!: Page;
      let stanGlobalny!: Page;
      let zamowieniaB2bAdministratora!: Page;
      let zamowieniaPosAdministratora!: Page;
      let bazaPelne = 0;
      let bazaCalkowity = 0;
      let kolumnaMrozni = 0;
      let kolumnaPunktu = 0;
      let kolumnaHurtowni = 0;

      await krok("Siedem paneli otwartych", async () => {
        const pProdukcja = await otworzPanel(browser, s.produkcja, "produkcja", panele);
        const pMagazyn = await otworzPanel(browser, s.magazyn, "magazyn", panele);
        const pLogistyka = await otworzPanel(browser, s.logistyk, "logistyka", panele);
        const pKierowca = await otworzPanel(browser, s.kierowca, "kierowca", panele);
        const pPunkt = await otworzPanel(browser, s.kierownik, "kierownik", panele);
        const pKlient = await otworzPanel(browser, s.klient, "klient", panele);
        // N17 (issue #242, W-89): liczby firmy obserwuje konto administratora (rola prezesa nie istnieje).
        const pAdministrator = await otworzPanel(browser, s.administrator, "administrator", panele);

        produkcja = await kartaWidoku(pProdukcja, "produkcja.zasilenie");
        magazyn = await kartaWidoku(pMagazyn, "magazyn.stan");
        kompletacja = await kartaWidoku(pLogistyka, "logistyka.kompletacja");
        mrozniaLogistyki = await kartaWidoku(pLogistyka, "logistyka.mroznia");
        trasaKierowcy = await kartaWidoku(pKierowca, "logistyka.trasy");
        // N16 (W-86/K6, ADR-040 pkt 6): „Trasy” wszystkich kierowców; filtr zawęża do kierowcy scenariusza.
        await wybierzKierowceTras(trasaKierowcy, s.kierowca.imie);
        punkt = await kartaWidoku(pPunkt, "pos.inwentaryzacja");
        katalog = await kartaWidoku(pKlient, "b2b.katalog");
        zamowieniaKlienta = await kartaWidoku(pKlient, "b2b.zamowienia");
        pulpit = await kartaWidoku(pAdministrator, "admin.pulpit");
        mrozniaAdministratora = await kartaWidoku(pAdministrator, "admin.mroznia");
        stanGlobalny = await kartaWidoku(pAdministrator, "admin.stan_globalny");
        zamowieniaB2bAdministratora = await kartaWidoku(pAdministrator, "admin.zamowienia_b2b");
        zamowieniaPosAdministratora = await kartaWidoku(pAdministrator, "admin.zamowienia_pos");

        // Stan wyjściowy: smak hurtowy bez partii, kierowca bez trasy, liczby administratora przed łańcuchem.
        await expect(kartaKatalogu(katalog, s.smakHurt.nazwa).getByText("Brak", { exact: true })).toBeVisible();
        await expect(trasaKierowcy.getByText("Brak dostaw na dziś")).toBeVisible();
        bazaPelne = await liczbaKpi(pulpit, "Mroźnia PEŁNE");
        bazaCalkowity = await liczbaKpi(pulpit, "Całkowity Stan");
        kolumnaMrozni = await indeksKolumny(stanGlobalny, s.nazwaMrozni);
        kolumnaPunktu = await indeksKolumny(stanGlobalny, s.punkt.nazwa);
        kolumnaHurtowni = await indeksKolumny(stanGlobalny, s.hurtownia.nazwa);
        await expect(komorka(stanGlobalny, s.smakPunkt.nazwa, kolumnaMrozni)).toHaveText(String(ILOSCI.dojrzala));
      }, () => panele.flatMap((p) => p.strony));

      await krok("K1: produkcja rejestruje partię", async () => {
        await produkcja.getByPlaceholder("Znajdź smak...").fill(s.smakHurt.nazwa);
        await produkcja.getByText(s.smakHurt.nazwa, { exact: true }).click();
        const rejestracja = produkcja.getByRole("region", { name: s.smakHurt.nazwa });
        await expect(rejestracja).toBeVisible();
        await rejestracja.getByRole("button", { name: "PEŁNA", exact: true }).click();
        const plus = rejestracja.locator("button:has(svg.lucide-plus)");
        for (let i = 1; i < ILOSCI.nowaPartia; i += 1) await plus.click();
        await rejestracja.getByRole("button", { name: "Zapisz i zamknij" }).click();
        await expect(toast(produkcja, `Zarejestrowano ${ILOSCI.nowaPartia} szt. PEŁNA — ${s.smakHurt.nazwa}`)).toBeVisible();

        const n = String(ILOSCI.nowaPartia);
        await expect(magazyn.getByRole("region", { name: s.smakHurt.nazwa }).getByTestId("suma-smaku")).toHaveText(`${n} szt`, {
          timeout: NA_ZYWO,
        });
        await expect(komorka(mrozniaLogistyki, s.smakHurt.nazwa, 1)).toHaveText(n, { timeout: NA_ZYWO });
        await expect(komorka(mrozniaAdministratora, s.smakHurt.nazwa, 1)).toHaveText(n, { timeout: NA_ZYWO });
        await expect(komorka(stanGlobalny, s.smakHurt.nazwa, kolumnaMrozni)).toHaveText(n, { timeout: NA_ZYWO });
        await expect(kafelKpi(pulpit, "Mroźnia PEŁNE")).toHaveText(`${bazaPelne + ILOSCI.nowaPartia} szt`, { timeout: NA_ZYWO });
        await expect(kartaKatalogu(katalog, s.smakHurt.nazwa).getByText(`${n} szt`, { exact: true })).toBeVisible({
          timeout: NA_ZYWO,
        });
      }, () => [produkcja, magazyn, mrozniaLogistyki, mrozniaAdministratora, stanGlobalny, pulpit, katalog]);

      let numer = "";
      let zamowienieId = "";
      await krok("K2: klient składa zamówienie z dostawą na dziś", async () => {
        await kartaKatalogu(katalog, s.smakHurt.nazwa).getByRole("button", { name: "DODAJ DO ZAMÓWIENIA" }).click();
        await expect(katalog.getByText("Wybierz ilość", { exact: true })).toBeVisible();
        for (let i = 1; i < ILOSCI.zamowienie; i += 1) {
          await katalog.getByRole("button", { name: `Zwiększ: ${s.smakHurt.nazwa}`, exact: true }).click();
        }
        await katalog.getByRole("button", { name: "POTWIERDŹ", exact: true }).click();
        await katalog.locator('[data-pozycja="koszyk"]').filter({ visible: true }).click();
        const koszyk = katalog.getByRole("region", { name: `Koszyk (${ILOSCI.zamowienie})` });
        await expect(koszyk.getByRole("heading", { name: s.smakHurt.nazwa, exact: true })).toBeVisible();
        await koszyk.getByRole("button", { name: "Wybierz datę" }).click();
        const dzien = String(Number(dzisWarszawa().split("-")[2]));
        await katalog.getByRole("gridcell", { name: dzien, exact: true }).and(katalog.locator(":not(.day-outside)")).click();
        await katalog.keyboard.press("Escape");
        await expect(koszyk.getByRole("button", { name: "Wybierz datę" })).toHaveCount(0);
        await koszyk.getByRole("button", { name: "ZŁÓŻ ZAMÓWIENIE" }).click();
        // Świeża partia (< 18 h): klient potwierdza „mimo to” (R5).
        const potwierdzenie = katalog.getByRole("dialog", { name: "Zamówienie złożone!" });
        const mimoTo = katalog.getByRole("alertdialog", { name: "Świeże partie w zamówieniu" });
        await expect(potwierdzenie.or(mimoTo)).toBeVisible();
        if (await mimoTo.isVisible()) await mimoTo.getByRole("button", { name: "Złóż zamówienie mimo to" }).click();
        await expect(potwierdzenie).toBeVisible();

        await expect.poll(async () => (await dane.zamowieniaKlienta(s.klient.id)).length).toBe(1);
        const [zamowienie] = await dane.zamowieniaKlienta(s.klient.id);
        zamowienieId = zamowienie.id;
        numer = zamowienie.order_number;
        expect(zamowienie.delivery_date).toBe(dzisWarszawa());
        expect(numer).toMatch(new RegExp(`^${dzisWarszawa().replaceAll("-", "")}_[a-z0-9]{1,30}(_[0-9]+)?$`));
        await expect(potwierdzenie.getByText(numer, { exact: true })).toBeVisible();
        await potwierdzenie.getByRole("button", { name: "Zamknij" }).click();

        const doPrzyjecia = kafelKompletacji(kompletacja, "Do przyjęcia", s.klient.imie);
        await expect(doPrzyjecia.getByText(numer, { exact: true })).toBeVisible({ timeout: NA_ZYWO });
        await expect(
          zamowieniaB2bAdministratora.getByRole("row").filter({ has: zamowieniaB2bAdministratora.getByRole("cell", { name: numer, exact: true }) }),
        ).toBeVisible({ timeout: NA_ZYWO });
        const zostalo = String(ILOSCI.nowaPartia - ILOSCI.zamowienie);
        await expect(kartaKatalogu(katalog, s.smakHurt.nazwa).getByText(`${zostalo} szt`, { exact: true })).toBeVisible({
          timeout: NA_ZYWO,
        });
        const naLiscie = zamowieniaKlienta.locator(`[data-zamowienie="${zamowienieId}"]`);
        await expect(naLiscie.getByRole("list", { name: "Etap 1 z 5" })).toBeVisible({ timeout: NA_ZYWO });
      }, () => [katalog, kompletacja, zamowieniaB2bAdministratora, zamowieniaKlienta]);

      // Administrator: karta Zamówień B2B przechodzi na Stan POS przed inwentaryzacją (zmiana widoku przed zmianą).
      const stanPos = zamowieniaB2bAdministratora;
      await krok("K3: kierownik punktu wysyła inwentaryzację z brakiem", async () => {
        await przelaczWidok(stanPos, "admin.stan_pos");
        await expect(wiersz(stanPos, s.punkt.nazwa).getByText("ERROR", { exact: true })).toBeVisible();
        await expect(wiersz(zamowieniaPosAdministratora, s.punkt.nazwa)).toHaveCount(0);

        await expect(punkt.getByRole("heading", { name: "Inwentaryzacja", exact: true })).toBeVisible();
        await punkt.getByRole("combobox").click();
        await punkt.getByRole("option", { name: s.smakPunkt.nazwa, exact: true }).click();
        const etykieta = `${s.smakPunkt.nazwa} — szafa (kuwety)`;
        const licznik = punkt.getByRole("group", { name: etykieta, exact: true });
        for (let i = 0; i < ILOSCI.szafaPunktu; i += 1) {
          await licznik.getByRole("button", { name: `Zwiększ: ${etykieta}`, exact: true }).click();
        }
        await expect(licznik.locator("output")).toHaveText(String(ILOSCI.szafaPunktu));
        await punkt.getByRole("button", { name: "Dalej", exact: true }).click();
        await expect(punkt.locator('section[data-krok="podsumowanie"]')).toBeVisible();
        await expect(
          punkt.getByText(`${s.kategoria}: brak ${BRAK_PUNKTU} (stan: ${ILOSCI.szafaPunktu}/${ILOSCI.optimumKategorii})`, { exact: true }),
        ).toBeVisible();
        await punkt.getByRole("button", { name: "Zapisz inwentaryzację" }).click();
        await expect(toast(punkt, "Inwentaryzacja zapisana!")).toBeVisible();
        await expect.poll(async () => (await dane.zapotrzebowaniaPunktu(s.punkt.id)).map((z) => z.status)).toEqual(["submitted"]);

        const kafel = kafelKompletacji(kompletacja, "Do przyjęcia", s.punkt.nazwa);
        await expect(kafel.locator("div.text-sm").filter({ hasText: s.kategoria })).toContainText(`brak ${BRAK_PUNKTU} szt.`, {
          timeout: NA_ZYWO,
        });
        await expect(wiersz(zamowieniaPosAdministratora, s.punkt.nazwa)).toBeVisible({ timeout: NA_ZYWO });
        await expect(wiersz(stanPos, s.punkt.nazwa).getByText("OK", { exact: true })).toBeVisible({ timeout: NA_ZYWO });
        await expect(wiersz(stanPos, s.punkt.nazwa).getByText(/^\d+ brak(i|ów)?$/)).toBeVisible({ timeout: NA_ZYWO });
      }, () => [punkt, kompletacja, zamowieniaPosAdministratora, stanPos]);

      await krok("K4: logistyk przyjmuje, kompletuje, ładuje i przydziela trasę", async () => {
        const naLiscie = zamowieniaKlienta.locator(`[data-zamowienie="${zamowienieId}"]`);
        const przypisanie = kompletacja.getByRole("dialog", { name: "Przypisz do kierowcy" });
        const zaladunek = kompletacja.getByRole("dialog", { name: "Załaduj na auto" });

        // Zamówienie hurtowe: przyjęcie, spakowanie, załadunek świeżej partii „mimo to” z wyborem kierowcy
        // w oknie „Załaduj” (N16, W-85/K1: zaladuj_z_kierowca, przystanek od razu na trasie kierowcy).
        await kafelKompletacji(kompletacja, "Do przyjęcia", s.klient.imie).getByRole("button", { name: "Przyjmij zamówienie" }).click();
        await expect(naLiscie.getByRole("list", { name: "Etap 2 z 5" })).toBeVisible({ timeout: NA_ZYWO });
        await kafelKompletacji(kompletacja, "Do spakowania", s.klient.imie).getByRole("button", { name: "Spakowane" }).click();
        await expect(naLiscie.getByRole("list", { name: "Etap 3 z 5" })).toBeVisible({ timeout: NA_ZYWO });
        await kafelKompletacji(kompletacja, "Do załadunku", s.klient.imie).getByRole("button", { name: "Załaduj na auto" }).click();
        const dojrzewanie = kompletacja.getByRole("alertdialog", { name: "Towar w fazie dojrzewania" });
        await expect(dojrzewanie).toBeVisible();
        await dojrzewanie.getByRole("button", { name: "Załaduj mimo to" }).click();
        await expect(zaladunek).toBeVisible();
        await zaladunek.getByRole("button", { name: "Załaduj", exact: true }).click();
        await expect(zaladunek.getByRole("alert")).toHaveText("Wybierz kierowcę.");
        await zaladunek.getByRole("combobox", { name: "Kierowca" }).click();
        await kompletacja.getByRole("option", { name: s.kierowca.imie }).click();
        await zaladunek.getByRole("button", { name: "Załaduj", exact: true }).click();
        await expect(zaladunek).toBeHidden();
        await expect(naLiscie.getByRole("list", { name: "Etap 4 z 5" })).toBeVisible({ timeout: NA_ZYWO });

        // Zapotrzebowanie punktu: przyjęcie, kompletacja kuwet smaku z kategorii, trasa kierowcy.
        await kafelKompletacji(kompletacja, "Do przyjęcia", s.punkt.nazwa).getByRole("button", { name: "Przyjmij zamówienie" }).click();
        await kafelKompletacji(kompletacja, "Do spakowania", s.punkt.nazwa).getByRole("button", { name: "Skompletuj" }).click();
        const okno = kompletacja.getByRole("dialog", { name: `Kompletacja: ${s.punkt.nazwa}` });
        const wierszSmaku = okno.locator("div.py-1").filter({ hasText: s.smakPunkt.nazwa });
        for (let i = 0; i < BRAK_PUNKTU; i += 1) await wierszSmaku.locator("button:has(svg.lucide-plus)").click();
        await okno.getByRole("button", { name: "Załaduj na pojazd" }).click();
        await expect(przypisanie).toBeVisible();
        await przypisanie.getByRole("combobox").click();
        await kompletacja.getByRole("option", { name: s.kierowca.imie }).click();
        await przypisanie.getByRole("button", { name: "Przypisz" }).click();
        await expect(przypisanie).toBeHidden();
        // Ł2 (#168): zapotrzebowanie po kompletacji i przydziale trasy w stanie in_route.
        await expect.poll(async () => (await dane.zapotrzebowaniaPunktu(s.punkt.id)).map((z) => z.status)).toEqual(["in_route"]);

        // Kierowca: oba punkty na trasie; logistyk: oba kafelki w „W trasie” (W-72).
        await expect(trasaKierowcy.getByText("Punkty Dostawy (2 pozostało)")).toBeVisible({ timeout: NA_ZYWO });
        for (const nazwa of [s.punkt.nazwa, s.klient.imie]) {
          await expect(karta(trasaKierowcy, nazwa).getByRole("button", { name: "ROZPOCZNIJ" })).toBeVisible({ timeout: NA_ZYWO });
          await expect(kafelKompletacji(kompletacja, "W trasie", nazwa)).toHaveCount(1, { timeout: NA_ZYWO });
        }
        // Mroźnia po wydaniach: −zamówienie (smak hurtowy), −brak punktu (smak punktu).
        await expect(magazyn.getByRole("region", { name: s.smakHurt.nazwa }).getByTestId("suma-smaku")).toHaveText(
          `${ILOSCI.nowaPartia - ILOSCI.zamowienie} szt`,
          { timeout: NA_ZYWO },
        );
      }, () => [kompletacja, zamowieniaKlienta, trasaKierowcy, magazyn]);

      // Klient: karta katalogu przechodzi na Dostawy, kierownik otwiera Stan punktu (przed dostawą).
      const dostawyKlienta = katalog;
      let stanPunktu!: Page;
      let lokalizacje!: Page;
      // N16 (issue #222, T64; W-85, ADR-039): kierowca dowozi bez potwierdzenia i podpisu, dostawy
      // potwierdzają odbiorcy („Potwierdzam dostawę”, „Tak, potwierdzam”); towar przechodzi z auta do
      // odbiorcy dopiero przy potwierdzeniu.
      await krok("K5: kierowca dowozi bez potwierdzenia, odbiorcy potwierdzają dostawy", async () => {
        await przelaczWidok(dostawyKlienta, "b2b.dostawy");
        // #179 pkt 4: „Dostawa od:” to nadawca, czyli auto kierowcy (było: nazwa klienta).
        const dostawaKlienta = dostawyKlienta
          .getByRole("region", { name: "W drodze" })
          .locator("[data-dostawa]")
          .filter({ hasText: `Dostawa od: ${s.autoKierowcy.nazwa}` });
        await expect(dostawaKlienta.getByText(numer, { exact: true })).toBeVisible();
        await expect(dostawaKlienta.getByRole("button", { name: "Potwierdzam dostawę" })).toBeVisible();
        stanPunktu = await kartaWidoku(panele[4], "pos.stan");
        await expect(komorka(stanPunktu, s.smakPunkt.nazwa, 3)).toHaveText(String(ILOSCI.szafaPunktu));
        // Ł1 (#167): lista Lokalizacji administratora otwarta przed dostawą; stan punktu z inwentaryzacji.
        lokalizacje = await kartaWidoku(panele[6], "admin.lokalizacje");
        await expect(stanNaLiscieLokalizacji(lokalizacje, s.punkt.id)).toHaveText(`${ILOSCI.szafaPunktu} szt`);
        await expect(punkt.locator('[data-zadanie="dostawy"]')).toBeVisible();

        // Kierowca: przystanek z towarem, bez potwierdzenia i bez podpisu (W-85/K7). Punkt: partia dojrzała,
        // bez ostrzeżenia. Klient: partia świeża (R5), kierowca potwierdza ostrzeżenie „Produkt w fazie
        // dojrzewania” (DeliveryDetail).
        for (const [nazwa, ilosc, swieza] of [
          [s.punkt.nazwa, BRAK_PUNKTU, false],
          [s.klient.imie, ILOSCI.zamowienie, true],
        ] as const) {
          await karta(trasaKierowcy, nazwa).getByRole("button", { name: "ROZPOCZNIJ" }).click();
          if (swieza) {
            const dojrzewanieKierowcy = trasaKierowcy.getByRole("alertdialog", { name: "Produkt w fazie dojrzewania" });
            await expect(dojrzewanieKierowcy.getByText(s.smakHurt.nazwa, { exact: true })).toBeVisible();
            await dojrzewanieKierowcy.getByRole("button", { name: "Potwierdzam — kontynuuj" }).click();
            await expect(dojrzewanieKierowcy).toBeHidden();
          }
          await expect(trasaKierowcy.getByRole("heading", { level: 2, name: nazwa, exact: true })).toBeVisible();
          await expect(trasaKierowcy.getByText(`Towar do wydania (${ilosc} szt)`)).toBeVisible();
          await expect(trasaKierowcy.getByRole("button", { name: /potwierdź dostawę|POTWIERDŹ/ })).toHaveCount(0);
          await expect(trasaKierowcy.locator("canvas")).toHaveCount(0);
          await trasaKierowcy.locator("button:has(svg.lucide-arrow-left)").click();
          await expect(trasaKierowcy.getByText("Punkty Dostawy (2 pozostało)")).toBeVisible();
        }
        // Ł2 (#168), W-30: zapotrzebowanie czeka na potwierdzenie w punkcie; stan punktu bez dostawy.
        expect((await dane.zapotrzebowaniaPunktu(s.punkt.id)).map((z) => z.status)).toEqual(["in_route"]);
        await expect(komorka(stanPunktu, s.smakPunkt.nazwa, 3)).toHaveText(String(ILOSCI.szafaPunktu));

        // Dostawa w drodze do punktu (Start, W-85/K4).
        await expect(punkt.locator('[data-zadanie="dostawy"]').getByText("1 do potwierdzenia", { exact: true })).toBeVisible({
          timeout: NA_ZYWO,
        });

        // Potwierdzenie: kierownik (Dostawy) i klient; okno Z1 „Tak, potwierdzam”.
        await przelaczWidok(punkt, "pos.dostawy");
        await punkt.getByRole("region", { name: "W drodze" }).locator("[data-dostawa]").getByRole("button", { name: "Potwierdzam dostawę" }).click();
        await punkt.getByRole("alertdialog", { name: "Potwierdzenie dostawy" }).getByRole("button", { name: "Tak, potwierdzam" }).click();
        await expect(punkt.getByText("Dostawa potwierdzona.", { exact: true })).toBeVisible();
        // Ł2 (#168): zapotrzebowanie dostarczone po potwierdzeniu w punkcie.
        await expect.poll(async () => (await dane.zapotrzebowaniaPunktu(s.punkt.id)).map((z) => z.status)).toEqual(["delivered"]);
        // Stan punktu rośnie o dostarczoną ilość na żywo.
        const poDostawie = String(ILOSCI.szafaPunktu + BRAK_PUNKTU);
        await expect(komorka(stanPunktu, s.smakPunkt.nazwa, 3)).toHaveText(poDostawie, { timeout: NA_ZYWO });
        // Ł1 (#167): kolumna stanu na liście Lokalizacji = inwentaryzacja + dostawa (ruch po inwentaryzacji).
        await expect(stanNaLiscieLokalizacji(lokalizacje, s.punkt.id)).toHaveText(`${poDostawie} szt`, { timeout: NA_ZYWO });

        await dostawaKlienta.getByRole("button", { name: "Potwierdzam dostawę" }).click();
        await dostawyKlienta.getByRole("alertdialog", { name: "Potwierdzenie dostawy" }).getByRole("button", { name: "Tak, potwierdzam" }).click();
        await expect(dostawyKlienta.getByText("Dostawa potwierdzona.", { exact: true })).toBeVisible();
        await expect(dostawyKlienta.getByRole("region", { name: "Historia" }).getByText(numer, { exact: true })).toBeVisible();
        // Kierowca: oba przystanki dostarczone, trasa pusta na żywo.
        await expect(trasaKierowcy.getByText("Punkty Dostawy (0 pozostało)")).toBeVisible({ timeout: NA_ZYWO });
        // Zamówienie dostarczone schodzi z filtra „Aktywne” (domyślny, B2BOrderList) na żywo; pasek
        // „Etap 5 z 5” jest w „Historii” (przełączenie filtra na tej samej karcie, bez nawigacji).
        await expect(zamowieniaKlienta.locator(`[data-zamowienie="${zamowienieId}"]`)).toHaveCount(0, { timeout: NA_ZYWO });
        expect((await dane.wiersz<{ status: string }>("b2b_orders", zamowienieId, "status")).status).toBe("delivered");
        await zamowieniaKlienta.getByRole("button", { name: "Historia", exact: true }).click();
        await expect(naListeEtap(zamowieniaKlienta, zamowienieId, 5)).toBeVisible();

        await expect(komorka(stanPunktu, s.smakPunkt.nazwa, 3)).toHaveText(poDostawie, { timeout: NA_ZYWO });
        await expect(wiersz(stanPos, s.punkt.nazwa).getByText(`${poDostawie} / 20`, { exact: true })).toBeVisible({
          timeout: NA_ZYWO,
        });
      }, () => [trasaKierowcy, punkt, dostawyKlienta, stanPunktu, lokalizacje, zamowieniaKlienta, stanPos]);

      await krok("K6: liczby administratora zgodne z sumą ruchów testu", async () => {
        // Suma ruchów testu z ledgera: mroźnia +partia −wydania, punkt +inwentaryzacja +dostawa, klient +dostawa.
        const hurtMroznia = ILOSCI.nowaPartia - ILOSCI.zamowienie;
        const punktMroznia = ILOSCI.dojrzala - BRAK_PUNKTU;
        const punktStan = ILOSCI.szafaPunktu + BRAK_PUNKTU;
        expect(await dane.stanSmaku(s.smakHurt, MROZNIA_ID)).toBe(hurtMroznia);
        expect(await dane.stanSmaku(s.smakHurt, s.hurtownia.id)).toBe(ILOSCI.zamowienie);
        expect(await dane.stanSmaku(s.smakPunkt, MROZNIA_ID)).toBe(punktMroznia);
        expect(await dane.stanSmaku(s.smakPunkt, s.punkt.id)).toBe(punktStan);

        await expect(komorka(mrozniaAdministratora, s.smakHurt.nazwa, 1)).toHaveText(String(hurtMroznia), { timeout: NA_ZYWO });
        await expect(komorka(mrozniaAdministratora, s.smakPunkt.nazwa, 1)).toHaveText(String(punktMroznia), { timeout: NA_ZYWO });

        await expect(komorka(stanGlobalny, s.smakHurt.nazwa, kolumnaMrozni)).toHaveText(String(hurtMroznia), { timeout: NA_ZYWO });
        await expect(komorka(stanGlobalny, s.smakHurt.nazwa, kolumnaHurtowni)).toHaveText(String(ILOSCI.zamowienie), {
          timeout: NA_ZYWO,
        });
        await expect(komorka(stanGlobalny, s.smakPunkt.nazwa, kolumnaMrozni)).toHaveText(String(punktMroznia), { timeout: NA_ZYWO });
        await expect(komorka(stanGlobalny, s.smakPunkt.nazwa, kolumnaPunktu)).toHaveText(String(punktStan), { timeout: NA_ZYWO });
        // Ł1 (#167): lista Lokalizacji i „Stan globalny” dają tę samą liczbę dla punktu (jedyny smak punktu).
        await expect(stanNaLiscieLokalizacji(lokalizacje, s.punkt.id)).toHaveText(`${punktStan} szt`, { timeout: NA_ZYWO });
        await expect(wiersz(stanGlobalny, s.smakHurt.nazwa).getByRole("cell").last()).toHaveText(String(ILOSCI.nowaPartia), {
          timeout: NA_ZYWO,
        });
        await expect(wiersz(stanGlobalny, s.smakPunkt.nazwa).getByRole("cell").last()).toHaveText(String(punktMroznia + punktStan), {
          timeout: NA_ZYWO,
        });

        // Pulpit: mroźnia +partia −wydania; stan całkowity +partia +korekta inwentaryzacji punktu (wydania,
        // załadunki i dostawy przesuwają towar między lokalizacjami, suma się nie zmienia).
        await expect(kafelKpi(pulpit, "Mroźnia PEŁNE")).toHaveText(
          `${bazaPelne + ILOSCI.nowaPartia - ILOSCI.zamowienie - BRAK_PUNKTU} szt`,
          { timeout: NA_ZYWO },
        );
        await expect(kafelKpi(pulpit, "Całkowity Stan")).toHaveText(`${bazaCalkowity + ILOSCI.nowaPartia + ILOSCI.szafaPunktu} szt`, {
          timeout: NA_ZYWO,
        });
      }, () => [mrozniaAdministratora, stanGlobalny, lokalizacje, pulpit]);

      await krok("K7: żadna karta nie była przeładowana", async () => {
        for (const panel of panele) {
          for (const strona of panel.strony) {
            const znacznik = await strona.evaluate((z) => (window as unknown as Record<string, boolean>)[z], ZNACZNIK);
            expect(znacznik, `${panel.konto.imie}: ${strona.url()} bez przeładowania`).toBe(true);
          }
        }
        expect(Date.now() - startTestu).toBeLessThan(LIMIT_TESTU);
      }, () => panele.flatMap((p) => p.strony));
    } finally {
      console.log(
        `[łańcuch] czasy kroków: ${czasyKrokow.map((c) => `${c.krok}: ${(c.ms / 1000).toFixed(1)} s`).join("; ")}; razem ${((Date.now() - startTestu) / 1000).toFixed(1)} s`,
      );
      for (const panel of panele) await panel.kontekst.close();
    }
  });
});

/** Pasek etapów zamówienia klienta „Etap N z 5”. */
function naListeEtap(page: Page, zamowienieId: string, etap: number): Locator {
  return page.locator(`[data-zamowienie="${zamowienieId}"]`).getByRole("list", { name: `Etap ${etap} z 5` });
}
