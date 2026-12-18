import { expect, test, type Locator, type Page } from "@playwright/test";
import { PANELE, WIDOKI, rolaMaWidok, type PanelWidokow } from "../../src/lib/widoki";
import { KONTA, KONTA_ROL, zaloguj, type Konto } from "../fikstury/konta";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";

// W-88 (issue #221, T65): napis przycisku nigdy nie jest ucięty (R1, Z8: zawijanie do drugiej linii).
// - K1: każdy widok z rejestru src/lib/widoki.ts każdej z 8 ról (konta z seeda, dane syntetyczne),
//   otwarty od logowania przez wspólny pomocnik otworzWidok (e2e/wspolne/menu.ts), w szerokościach
//   390, 900 i 1280 px: żaden widoczny przycisk nie ma scrollWidth większego niż clientWidth.
//   Widok jest otwierany raz i mierzony w trzech szerokościach po zmianie rozmiaru okna (układ
//   przelicza się z CSS i matchMedia): trzykrotne otwieranie ~140 widoków w dwóch przeglądarkach
//   nie zmieściłoby się w limicie czasu joba e2e (decyzja w raporcie T-221).
// - K2: panel produkcji na 390 px, rejestracja partii (arkusz od dołu): „Zapisz i dodaj kolejną”
//   i „Zapisz i zamknij” mają cały napis w obrysie przycisku (przypadek ze zrzutu właściciela).
// Test tylko czyta; sieć zewnętrzna map (OSM) dostaje atrapę jak w innych testach map.

const SZEROKOSCI = [1280, 900, 390] as const;
const WYSOKOSC_OKNA = 900;

/** Atrapa kafelków i wyszukiwania OpenStreetMap (ADR-035: testy z atrapą OSM). */
async function atrapaMap(page: Page): Promise<void> {
  await page.route(/^https:\/\/tile\.openstreetmap\.org\//, (trasa) =>
    trasa.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
    }),
  );
  await page.route(/^https:\/\/nominatim\.openstreetmap\.org\//, (trasa) => trasa.fulfill({ json: [] }));
}

/** Widok wczytany: bez trwających zapytań, szkieletów, kółek i napisów ładowania. */
async function czekajNaWidok(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".animate-pulse, .animate-spin").filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText(/^Ładowanie/).filter({ visible: true })).toHaveCount(0);
}

/**
 * Dwie klatki animacji (układ i render Reacta po zmianie rozmiaru okna), potem koniec przejść CSS
 * uruchomionych zmianą szerokości: np. `transition-all` zakładek animuje czcionkę 14 → 12 px przez 150 ms,
 * a pomiar w trakcie widział wartość pośrednią (13,93 px, run 50292683738). Tylko przejścia (CSSTransition),
 * bo animacje nieskończone (szkielety, kółka) nigdy się nie kończą; limit 2 s na wypadek przerwanego przejścia.
 */
async function poPrzeliczeniu(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await new Promise<void>((gotowe) => requestAnimationFrame(() => requestAnimationFrame(() => gotowe())));
    const przejscia = document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished);
    await Promise.race([Promise.allSettled(przejscia), new Promise((gotowe) => setTimeout(gotowe, 2_000))]);
  });
}

/**
 * Widoczne przyciski (`button`, `[role=button]`), których treść jest szersza niż przycisk
 * (scrollWidth > clientWidth), jako opis „napis (scrollWidth > clientWidth)”. Pomija elementy
 * niewidoczne i tylko dla czytnika ekranu (sr-only, szerokość 1 px).
 */
async function przyciskiZaWaskie(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('button, [role="button"]'))
      .filter((el) => {
        if (el.getClientRects().length === 0 || el.offsetWidth <= 1) return false;
        return getComputedStyle(el).visibility !== "hidden";
      })
      .filter((el) => el.scrollWidth > el.clientWidth)
      .map((el) => {
        const napis = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim();
        // Diagnostyka do logu CI: czcionka, odstęp i szerokości dzieci (przyczyna bez uruchamiania przeglądarki).
        const styl = getComputedStyle(el);
        const dzieci = Array.from(el.childNodes)
          .map((wezel) => {
            const zakres = document.createRange();
            zakres.selectNodeContents(wezel);
            return Math.round(zakres.getBoundingClientRect().width);
          })
          .join("+");
        return `„${napis.slice(0, 60)}” (${el.scrollWidth} > ${el.clientWidth}; czcionka ${styl.fontSize}, odstęp ${styl.paddingLeft}, treść ${dzieci})`;
      }),
  );
}

/** Panele z widokami roli, w kolejności rejestru; klucze widoków roli w każdym panelu. */
function widokiRoli(konto: Konto): [PanelWidokow, KluczWidoku[]][] {
  const panele = new Map<PanelWidokow, KluczWidoku[]>();
  for (const w of WIDOKI) {
    if (!konto.rola || !rolaMaWidok(konto.rola, w)) continue;
    panele.set(w.panel, [...(panele.get(w.panel) ?? []), w.klucz as KluczWidoku]);
  }
  return [...panele.entries()];
}

/** Zgłasza problem od razu na stdout (widoczny w logu CI także przy przerwanym jobie) i zapisuje go. */
function zglos(lista: string[], wpis: string): void {
  console.log(`W-88/K1 ✘ ${wpis}`);
  lista.push(wpis);
}

/** Początek komunikatu błędu z dziennikiem wywołania (przyczyna zablokowanego kliknięcia). */
function krotko(blad: unknown): string {
  return (blad instanceof Error ? blad.message : String(blad)).split("\n").slice(0, 8).join(" | ");
}

/** Ekran panelu punktu bez przypisanego punktu (administrator, prezes na danych z seeda; POSDashboard.tsx). */
function ekranBezPunktu(page: Page): Locator {
  return page.getByText("Brak przypisanej lokalizacji", { exact: true });
}

/**
 * Przejście na trasę innego panelu (aplikacja nie ma przełącznika paneli, więc pełna nawigacja jak w F-21,
 * F-22). Webkit w CI bywa, że:
 * - przerywa nawigację („WebKit encountered an internal error”): jedna ponowna próba `goto`;
 * - po pełnym przeładowaniu pokazuje ekran logowania zamiast panelu (sesja utracona, run 50295944417:
 *   administrator, /warehouse; ten sam przypadek zielony u prezesa i w chromium): zgłoszenie na stdout,
 *   ponowne logowanie i jeszcze jedno przejście. Pomiar przycisków dotyczy panelu, nie logowania.
 */
async function przejdzDoPanelu(page: Page, konto: Konto, trasa: string): Promise<void> {
  const logowanie = page.getByRole("button", { name: "ZALOGUJ SIĘ" });
  for (let proba = 1; proba <= 2; proba += 1) {
    try {
      await page.goto(trasa);
    } catch (blad) {
      if (!krotko(blad).includes("internal error")) throw blad;
      await page.goto(trasa);
    }
    await expect(page.locator("[data-uklad]").or(ekranBezPunktu(page)).or(logowanie).first()).toBeVisible({
      timeout: 15_000,
    });
    if (!(await logowanie.isVisible())) return;
    console.log(`W-88/K1 ℹ ${konto.etykieta}, ${trasa}: ekran logowania po przejściu (próba ${proba}), ponowne logowanie`);
    await zaloguj(page, konto);
  }
}

/**
 * Mierzy bieżący ekran w trzech szerokościach; okno wraca do pierwszej szerokości. Po powrocie czeka,
 * aż układ biurowy przełączy się z wąskiego (przycisk „Menu”) na szeroki (boczna nawigacja): inaczej
 * otworzWidok następnego widoku klika „Menu”, które React za chwilę odpina od DOM (webkit w CI).
 */
async function zmierz(page: Page, miejsce: string, zaWaskie: string[]): Promise<void> {
  for (const szerokosc of SZEROKOSCI) {
    await page.setViewportSize({ width: szerokosc, height: WYSOKOSC_OKNA });
    await poPrzeliczeniu(page);
    for (const opis of await przyciskiZaWaskie(page)) zglos(zaWaskie, `${miejsce} @${szerokosc}px: ${opis}`);
  }
  await page.setViewportSize({ width: SZEROKOSCI[0], height: WYSOKOSC_OKNA });
  await expect(page.getByRole("button", { name: "Menu", exact: true }).filter({ visible: true })).toHaveCount(0);
  await poPrzeliczeniu(page);
}

test.describe("W-88/K1 przyciski bez uciętego napisu w każdym widoku każdej roli (390, 900, 1280 px)", () => {
  test.use({ viewport: { width: SZEROKOSCI[0], height: WYSOKOSC_OKNA } });
  // Pomiar jest deterministyczny, a test zbiera wszystkie problemy panelu; powtórka podwaja tylko czas joba.
  test.describe.configure({ retries: 0 });

  for (const konto of KONTA_ROL) {
    for (const [panel, klucze] of widokiRoli(konto)) {
      test(`W-88/K1: ${konto.etykieta}, panel ${PANELE[panel].trasa}: żaden przycisk w ${klucze.length} widokach nie ma scrollWidth > clientWidth`, async ({
        page,
      }) => {
        test.setTimeout(240_000);
        // Zablokowana akcja (np. kliknięcie) kończy się po 20 s z przyczyną, zamiast zużyć limit testu.
        page.setDefaultTimeout(20_000);
        await atrapaMap(page);
        await zaloguj(page, konto);
        if (PANELE[panel].trasa !== konto.panel) await przejdzDoPanelu(page, konto, PANELE[panel].trasa);

        const zaWaskie: string[] = [];
        // Panel punktu bez przypisanego punktu (administrator, prezes na danych z seeda) nie ma menu ani
        // widoków, tylko ekran „Brak przypisanej lokalizacji” (POSDashboard.tsx): mierzony jest ten ekran.
        const bezPunktu = ekranBezPunktu(page);
        await expect(page.locator("[data-uklad]").or(bezPunktu).first()).toBeVisible({ timeout: 15_000 });
        if (await bezPunktu.isVisible()) {
          await czekajNaWidok(page);
          await zmierz(page, `${PANELE[panel].trasa} (brak przypisanej lokalizacji)`, zaWaskie);
          expect(zaWaskie, "przyciski z treścią szerszą niż przycisk").toEqual([]);
          return;
        }

        for (const klucz of klucze) {
          try {
            await otworzWidok(page, klucz);
            await czekajNaWidok(page);
          } catch (blad) {
            // Widok nie otworzył się albo nie wczytał: zgłoszenie i dalej, żeby jeden przebieg pokazał wszystko.
            zglos(zaWaskie, `${klucz}: nie otwarto widoku: ${krotko(blad)}`);
            await page.keyboard.press("Escape");
            continue;
          }
          await zmierz(page, klucz, zaWaskie);
        }
        expect(zaWaskie, "przyciski z treścią szerszą niż przycisk").toEqual([]);
      });
    }
  }
});

/** Cały napis przycisku mieści się w jego obrysie: w poziomie i w pionie. */
async function napisWCalosci(przycisk: Locator): Promise<void> {
  await expect(przycisk).toBeVisible();
  const wymiary = await przycisk.evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
    scrollHeight: el.scrollHeight,
    clientHeight: el.clientHeight,
  }));
  expect(wymiary.scrollWidth, "szerokość treści").toBeLessThanOrEqual(wymiary.clientWidth);
  expect(wymiary.scrollHeight, "wysokość treści").toBeLessThanOrEqual(wymiary.clientHeight);
}

test.describe("W-88/K2 rejestracja partii na telefonie (390 px)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("W-88/K2: „Zapisz i dodaj kolejną” i „Zapisz i zamknij” mają cały napis w obrysie przycisku", async ({ page }) => {
    await zaloguj(page, KONTA.production_manager);
    await otworzWidok(page, "produkcja.zasilenie");
    // Smak z seeda (jak w e2e/operacje/W-66-produkcja-v2.spec.ts); wybór otwiera arkusz rejestracji.
    await page.getByPlaceholder("Znajdź smak...").fill("Pistacja");
    await page.getByRole("list", { name: "Smaki" }).getByRole("button", { name: "Pistacja", exact: true }).click();
    const arkusz = page.getByRole("dialog", { name: "Pistacja" });
    await expect(arkusz).toBeVisible();

    const dodaj = arkusz.getByRole("button", { name: "Zapisz i dodaj kolejną", exact: true });
    const zamknij = arkusz.getByRole("button", { name: "Zapisz i zamknij", exact: true });
    await expect(dodaj).toHaveText("Zapisz i dodaj kolejną");
    await expect(zamknij).toHaveText("Zapisz i zamknij");
    await napisWCalosci(dodaj);
    await napisWCalosci(zamknij);
  });
});
