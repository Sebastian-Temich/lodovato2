import path from "node:path";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { pobierz } from "../fikstury/dane-admin";
import { KONTA, wypelnijLogowanie, zaloguj, type Konto } from "../fikstury/konta";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";
import { MASKA_POL, MASKI, wymagana } from "./maski";
import { CHWILA, OKNO_ZALADUNKU, TABLICA_KOMPLETACJI, ZRZUTY, ZRZUTY_KONTA } from "./widoki";

// Zrzuty ekranu do dokumentacji użytkowej i „Instrukcji” (issue #206, T59; W-83, ADR-038 pkt 5, 6).
// Uruchamia je tylko workflow .github/workflows/zrzuty.yml (ZRZUTY=1, projekt `zrzuty`) na lokalnym
// Supabase z seedem i datami z e2e/zrzuty/przygotuj-dane.sql. Spec niczego nie zapisuje w bazie:
// okno „Załaduj na auto” (N16, issue #225) tylko się otwiera, bez wyboru kierowcy i bez zatwierdzenia.

/** Katalog artefaktu `zrzuty-dokumentacji`; w środku ścieżki jak w repo (docs/uzytkownik/zrzuty/…). */
const KATALOG_ARTEFAKTU = "zrzuty-dokumentacji";

/** Zastępczy kafelek mapy: jasne tło z siatką „ulic”, zawsze taki sam. */
const KAFELEK = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <rect width="256" height="256" fill="#eef0ea"/>
  <path d="M0 64H256M0 192H256M64 0V256M192 0V256" stroke="#ffffff" stroke-width="10"/>
  <path d="M0 128H256M128 0V256" stroke="#dfe3d8" stroke-width="4"/>
</svg>`;

/**
 * Zamyka sieć zewnętrzną: OSM dostaje atrapę (kafelki i puste wyszukiwanie), każdy inny adres spoza
 * komputera runnera jest przerywany i trafia na zwracaną listę.
 */
async function zamknijSiec(page: Page): Promise<string[]> {
  const obce: string[] = [];
  await page.route(
    (url) => /^https?:$/.test(url.protocol) && !["127.0.0.1", "localhost"].includes(url.hostname),
    async (trasa) => {
      const adres = new URL(trasa.request().url());
      if (adres.hostname === "tile.openstreetmap.org") {
        await trasa.fulfill({ contentType: "image/svg+xml", body: KAFELEK });
      } else if (adres.hostname === "nominatim.openstreetmap.org") {
        await trasa.fulfill({ json: [] });
      } else {
        obce.push(adres.href);
        await trasa.abort();
      }
    },
  );
  return obce;
}

/** Widok wczytany: bez trwających zapytań, szkieletów i kółek ładowania, z gotową czcionką. */
async function czekajNaWidok(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".animate-pulse, .animate-spin").filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText(/^Ładowanie/).filter({ visible: true })).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

test.beforeAll(async () => {
  const [partia] = await pobierz<{ created_at: string }>(
    "production_batches",
    "select=created_at&id=eq.d0000000-0000-4000-8000-000000000004",
  );
  expect(
    new Date(partia.created_at).toISOString(),
    "daty seeda przesunięte na CHWILA (e2e/zrzuty/przygotuj-dane.sql)",
  ).toBe(CHWILA.toISOString());
});

/**
 * Logowanie na prawdziwym zegarze, potem stała data i przeładowanie na adresie widoku (ADR-026 pkt 3);
 * na końcu widok wczytany, bez komunikatu błędu.
 */
async function przygotujWidok(page: Page, konto: Konto, klucz: string, zakladka: string): Promise<void> {
  await zaloguj(page, konto);
  await otworzWidok(page, klucz as KluczWidoku);
  await page.clock.setFixedTime(CHWILA);
  // Kursor po kliknięciu menu podświetlałby na zrzucie przypadkową pozycję.
  await page.mouse.move(0, 0);
  await page.reload();
  await expect(page.locator("header").getByText(konto.etykieta, { exact: true })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${konto.panel}\\?widok=${zakladka}$`));
  await czekajNaWidok(page);
  await expect(page.getByText(/Coś poszło nie tak|Nie udało się/)).toHaveCount(0);
}

/** Zrzut z maskami danych kont; maski wymagane dla widoku muszą trafić (maski.ts). */
async function zrobZrzut(
  page: Page,
  konto: Konto,
  klucz: string,
  plik: string,
  testInfo: TestInfo,
  calaStrona = false,
): Promise<void> {
  for (const maska of MASKI.filter((m) => wymagana(m, klucz))) {
    expect(await maska.lokator(page, konto).count(), `maska „${maska.nazwa}” na ${klucz}`).toBeGreaterThan(0);
  }

  await page.screenshot({
    path: path.join(testInfo.project.outputDir, KATALOG_ARTEFAKTU, plik),
    mask: MASKI.map((m) => m.lokator(page, konto)),
    maskColor: "#a3a3a3",
    animations: "disabled",
    fullPage: calaStrona,
  });
}

for (const { widok, konto: nazwaKonta, okno, plik } of ZRZUTY) {
  test.describe(() => {
    test.use({ viewport: okno });

    test(`zrzut ${plik}`, async ({ page }, testInfo) => {
      const konto = KONTA[nazwaKonta];
      const obce = await zamknijSiec(page);

      await przygotujWidok(page, konto, widok.klucz, widok.zakladka);
      await zrobZrzut(page, konto, widok.klucz, plik, testInfo);
      expect(obce, "połączenia poza runner").toEqual([]);
    });
  });
}

// Okno „Załaduj na auto” zamówienia B2B (N16, W-85/K1; issue #225): zamówienie seeda O3 w kolumnie
// „Do spakowania”, okno bez wybranego kierowcy. Bez kliknięcia „Załaduj”, więc bez zapisu w bazie.
test.describe(() => {
  const { widok, konto: nazwaKonta, okno, plik } = OKNO_ZALADUNKU;
  test.use({ viewport: okno });

  test(`zrzut ${plik}`, async ({ page }, testInfo) => {
    const konto = KONTA[nazwaKonta];
    const obce = await zamknijSiec(page);

    await przygotujWidok(page, konto, widok.klucz, widok.zakladka);
    await page
      .getByRole("region", { name: "Do spakowania" })
      .getByRole("button", { name: "Załaduj", exact: true })
      .first()
      .click();
    // Świeża partia otworzyłaby najpierw okno dojrzewania, a „Załaduj mimo to” zapisuje alert: tu go nie ma.
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    const oknoZaladunku = page.getByRole("dialog", { name: "Załaduj na auto" });
    await expect(oknoZaladunku.getByRole("combobox", { name: "Kierowca" })).toBeVisible();
    await expect(oknoZaladunku.getByText("Wczytywanie kierowców…")).toHaveCount(0);
    await czekajNaWidok(page);
    await page.mouse.move(0, 0);

    await zrobZrzut(page, konto, widok.klucz, plik, testInfo);
    expect(obce, "połączenia poza runner").toEqual([]);
  });
});

// Tablica Kompletacji z 5 kolumnami w jednym rzędzie (N16, W-87/K1, K3; issue #225): „W trasie” ze
// znacznikiem czekania (przystanek DP1 cofnięty w przygotuj-dane.sql) i „Dostarczone” z seeda.
test.describe(() => {
  const { widok, konto: nazwaKonta, okno, plik } = TABLICA_KOMPLETACJI;
  test.use({ viewport: okno });

  test(`zrzut ${plik}`, async ({ page }, testInfo) => {
    const konto = KONTA[nazwaKonta];
    const obce = await zamknijSiec(page);

    await przygotujWidok(page, konto, widok.klucz, widok.zakladka);
    // Pięć kolumn w jednym rzędzie kontenera „Tablica zamówień”: „Dostarczone” na tej samej wysokości co
    // „Do przyjęcia”. Na 1920 px kontener się nie przewija (T73, issue #250), więc zrzut pokazuje całą
    // tablicę, a „Dostarczone” jest w oknie (N17, issue #245).
    const tablica = page.getByRole("region", { name: "Tablica zamówień" });
    const doPrzyjecia = tablica.getByRole("region", { name: "Do przyjęcia" });
    const dostarczone = tablica.getByRole("region", { name: "Dostarczone" });
    await expect(doPrzyjecia).toBeVisible();
    await expect(dostarczone).toBeVisible();
    const przewijanie = await tablica.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(przewijanie, "tablica bez przewijania w bok na 1920 px").toBeLessThanOrEqual(0);
    await expect(dostarczone).toBeInViewport();
    const [gora1, gora5] = await Promise.all([doPrzyjecia.boundingBox(), dostarczone.boundingBox()]);
    expect(Math.abs((gora5?.y ?? NaN) - (gora1?.y ?? NaN)), "górne krawędzie kolumn w jednym rzędzie").toBeLessThanOrEqual(1);
    await expect(dostarczone.getByText(/^Potwierdzono/).first()).toBeVisible();
    await expect(page.getByText(/Czeka na potwierdzenie odbiorcy od \d+ dni/).first()).toBeVisible();

    // Cała strona: kolumna „Do przyjęcia” jest dłuższa niż okno, a znacznik może być niżej.
    await zrobZrzut(page, konto, widok.klucz, plik, testInfo, true);
    expect(obce, "połączenia poza runner").toEqual([]);
  });
});

// Logowanie i hasła (N18, W-92–W-95; issue #264). Formularze są puste i nic nie jest wysyłane, więc hasła kont
// się nie zmieniają.

/** Konto seeda z hasłem tymczasowym (supabase/seed.sql, tylko lokalna baza): prowadzi na „Ustaw własne hasło”. */
const KONTO_TYMCZASOWE = { email: "haslo-tymczasowe@example.test", haslo: "seed-tymczasowe-haslo-1" };

/**
 * Zrzut ekranu albo samego okna z pustymi polami. Okno bez tła, bo maska elementu pod oknem (np. kolumna
 * „Email”) rysuje się nad nim; maski działają wtedy tylko wewnątrz okna.
 */
async function zrobZrzutFormularza(page: Page, okno: Locator | null, konto: Konto, plik: string, testInfo: TestInfo): Promise<void> {
  await czekajNaWidok(page);
  await page.mouse.move(0, 0);
  const pola = await (okno ?? page).locator("input").all();
  for (const pole of pola) await expect(pole).toHaveValue("");

  const maski = MASKI.filter((m) => m.nazwa !== MASKA_POL).map((m) => m.lokator(page, konto));
  const opcje = {
    path: path.join(testInfo.project.outputDir, KATALOG_ARTEFAKTU, plik),
    maskColor: "#a3a3a3",
    animations: "disabled" as const,
  };
  if (!okno) {
    await page.screenshot({ ...opcje, mask: maski });
    return;
  }
  // Koniec animacji otwarcia: inaczej kadr miałby rozmiar powiększającego się okna.
  await okno.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)).then(() => undefined));
  await okno.screenshot({ ...opcje, mask: maski.map((m) => okno.locator(m)) });
}

test.describe(() => {
  const { logowanie, zapomniane } = ZRZUTY_KONTA;
  test.use({ viewport: logowanie.okno });

  test(`zrzut ${logowanie.plik} i ${zapomniane.plik}`, async ({ page }, testInfo) => {
    const obce = await zamknijSiec(page);
    await page.goto("/login");
    await expect(page.getByRole("button", { name: "ZALOGUJ SIĘ" })).toBeVisible();
    await zrobZrzutFormularza(page, null, KONTA.admin, logowanie.plik, testInfo);

    await page.getByRole("button", { name: "Zapomniałeś hasła?" }).click();
    await expect(page.getByText(/^Hasło ustawi Ci administrator\./)).toBeVisible();
    await zrobZrzutFormularza(page, null, KONTA.admin, zapomniane.plik, testInfo);
    expect(obce, "połączenia poza runner").toEqual([]);
  });
});

for (const { okno, plik } of ZRZUTY_KONTA.ustawHaslo) {
  test.describe(() => {
    test.use({ viewport: okno });

    test(`zrzut ${plik}`, async ({ page }, testInfo) => {
      const obce = await zamknijSiec(page);
      await wypelnijLogowanie(page, KONTO_TYMCZASOWE.email, KONTO_TYMCZASOWE.haslo);
      await page.waitForURL((url) => url.pathname === "/ustaw-haslo");
      await expect(page.getByRole("heading", { name: "Ustaw własne hasło" })).toBeVisible();
      await zrobZrzutFormularza(page, null, KONTA.warehouse, plik, testInfo);
      expect(obce, "połączenia poza runner").toEqual([]);
    });
  });
}

for (const { okno, konto: nazwaKonta, widok, plik } of ZRZUTY_KONTA.zmienHaslo) {
  test.describe(() => {
    test.use({ viewport: okno });

    test(`zrzut ${plik}`, async ({ page }, testInfo) => {
      const konto = KONTA[nazwaKonta];
      const obce = await zamknijSiec(page);
      await przygotujWidok(page, konto, widok.klucz, widok.zakladka);
      await page.locator("header").getByRole("button", { name: "Zmień hasło", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Zmień hasło" });
      await expect(dialog.getByLabel("Obecne hasło")).toBeVisible();
      await zrobZrzutFormularza(page, dialog, konto, plik, testInfo);
      expect(obce, "połączenia poza runner").toEqual([]);
    });
  });
}

test.describe(() => {
  const { uzytkownicy, dodajUzytkownika, resetujHaslo } = ZRZUTY_KONTA;
  test.use({ viewport: uzytkownicy.okno });

  test(`zrzut ${dodajUzytkownika} i ${resetujHaslo}`, async ({ page }, testInfo) => {
    const konto = KONTA[uzytkownicy.konto];
    const obce = await zamknijSiec(page);
    await przygotujWidok(page, konto, uzytkownicy.widok.klucz, uzytkownicy.widok.zakladka);

    await page.getByRole("button", { name: "DODAJ UŻYTKOWNIKA" }).click();
    const dodawanie = page.getByRole("dialog", { name: "Nowy Użytkownik" });
    await expect(dodawanie.getByRole("button", { name: "Wygeneruj" })).toBeVisible();
    await zrobZrzutFormularza(page, dodawanie, konto, dodajUzytkownika, testInfo);
    await dodawanie.getByRole("button", { name: "Anuluj" }).click();
    await expect(dodawanie).toBeHidden();

    const wiersz = page.getByRole("table").getByRole("row").filter({ hasText: KONTA.warehouse.imie });
    await wiersz.getByRole("button", { name: "Resetuj" }).click();
    const reset = page.getByRole("dialog", { name: "Resetuj Hasło" });
    // Okno pokazuje adres konta: maska adresu musi w nim trafić.
    const adres = MASKI.find((m) => m.nazwa === "adres e-mail w dowolnym tekście")!;
    await expect(reset.locator(adres.lokator(page, konto))).toHaveCount(1);
    await zrobZrzutFormularza(page, reset, konto, resetujHaslo, testInfo);
    expect(obce, "połączenia poza runner").toEqual([]);
  });
});
