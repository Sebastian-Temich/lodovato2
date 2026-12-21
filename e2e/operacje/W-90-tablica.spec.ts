import type { Locator, Page } from "@playwright/test";
import { atrapaMap, expect, test, type DaneOperacji, type KontoTestowe } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// W-90 (issue #243, T70; ADR-042 pkt 2): tablica Kompletacji zawsze w jednym rzędzie, pięć kolumn w
// kontenerze „Tablica zamówień” przewijanym w bok. Logistyk wchodzi od logowania na /logistics i otwiera
// Kompletację wspólnym pomocnikiem (/logistics?widok=kompletacja). Dane testu kluczem service_role
// (fikstura dane-operacje): po jednej karcie B2B w każdej kolumnie, krótkie nazwy z unikalnym znacznikiem.
// - K1: na 390, 768, 1024, 1280, 1536 i 1920 px górne krawędzie pięciu kolumn na tej samej wysokości,
//   kolejność z R1 (od lewej).
// - K3: kolumny równej szerokości, nie węższe niż 280 px, poniżej 768 px 85% szerokości okna (±2 px);
//   kolumny wypełniają szerokość kontenera; tytuł karty, numer zamówienia i przyciski kart testu bez
//   ucięcia (metoda W-88: scrollWidth ≤ clientWidth elementu).
// - K2: na 1024 px kontener przewija się w bok, a nagłówek strony i menu zostają na miejscu.
// - K4: fokus na kontenerze i strzałka w prawo przewijają tablicę.

const KOLEJNOSC = ["Do przyjęcia", "Do spakowania", "Do załadunku", "W trasie", "Dostarczone"] as const;
const SZEROKOSCI = [390, 768, 1024, 1280, 1536, 1920] as const;
const WYSOKOSC_OKNA = 900;
/** Granica telefonu (md Tailwind, ADR-042 pkt 2): poniżej kolumna ma 85% szerokości okna. */
const OD_MD = 768;
const MIN_KOLUMNA = 280;
const DOBA_MS = 24 * 60 * 60 * 1000;

/** Karta testu w kolumnie: tytuł i numer zamówienia B2B. */
interface KartaTestu {
  kolumna: (typeof KOLEJNOSC)[number];
  tytul: string;
  numer: string;
}

/** Po jednej karcie B2B w każdej z pięciu kolumn (jak W-87: „Dostarczone” z potwierdzeniem odbiorcy). */
async function tablicaZKartami(dane: DaneOperacji): Promise<{ logistyk: KontoTestowe; karty: KartaTestu[] }> {
  const logistyk = await dane.konto("logistics", "W90 L");
  const { konto: kierowca } = await dane.kontoZAutem("driver", "W90 K");
  const klient = await dane.konto("b2b_client", "W90");
  const smak = await dane.smak("W90");
  const numer = async (id: string) =>
    (await dane.wiersz<{ order_number: string }>("b2b_orders", id, "order_number")).order_number;

  const karty: KartaTestu[] = [];
  for (const [kolumna, status] of [
    ["Do przyjęcia", "submitted"],
    ["Do spakowania", "accepted"],
    ["Do załadunku", "ready_for_dispatch"],
    ["W trasie", "in_route"],
  ] as const) {
    const id = await dane.zamowienieB2b(klient.id, status, [{ smak, ilosc: 1 }]);
    karty.push({ kolumna, tytul: klient.imie, numer: await numer(id) });
  }

  const odbiorca = await dane.lokalizacja("b2b_virtual", "W90 H", klient.id);
  const dostarczone = await dane.zamowienieB2b(klient.id, "delivered", [{ smak, ilosc: 1 }]);
  const zlecenie = await dane.zlecenie("b2b", odbiorca, dostarczone);
  const punkt = await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca, zlecenieId: zlecenie, pozycje: [] });
  const wczoraj = new Date(Date.now() - DOBA_MS).toISOString();
  const { error } = await dane.db
    .from("delivery_points")
    .update({ status: "delivered", delivered_at: wczoraj, recipient_confirmed: true, recipient_confirmed_at: wczoraj })
    .eq("id", punkt);
  if (error) throw new Error(`Potwierdzenie przystanku: ${error.message}`);
  karty.push({ kolumna: "Dostarczone", tytul: odbiorca.nazwa, numer: await numer(dostarczone) });

  return { logistyk, karty };
}

async function otworzKompletacje(page: Page, logistyk: KontoTestowe): Promise<void> {
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, logistyk);
  await otworzWidok(page, "logistyka.kompletacja");
  await expect(page).toHaveURL(/\/logistics\?(.*&)?widok=kompletacja(&|$)/);
}

function tablica(page: Page): Locator {
  return page.getByRole("region", { name: "Tablica zamówień" });
}

/**
 * Tytuł karty (CardTitle, h3). Po roli nagłówka, nie po tekście: smak testu ma tę samą nazwę co klient
 * („E2E W90 …”), więc getByText trafiał też w wiersz pozycji karty (strict mode, run 50788196526).
 */
function tytulKarty(miejsce: Page | Locator, tytul: string): Locator {
  return miejsce.getByRole("heading", { level: 3, name: tytul, exact: true });
}

function kafel(page: Page, karta: KartaTestu): Locator {
  return tablica(page)
    .getByRole("region", { name: karta.kolumna })
    .locator("div.border-2")
    .filter({ has: tytulKarty(page, karta.tytul) });
}

/** Tablica wczytana: każda karta testu w swojej kolumnie. */
async function czekajNaKarty(page: Page, karty: KartaTestu[]): Promise<void> {
  for (const karta of karty) await expect(kafel(page, karta)).toHaveCount(1);
}

/** Położenie kolumn (regiony w siatce kontenera) i wymiary kontenera, w kolejności DOM. */
async function zmierzTablice(page: Page) {
  return tablica(page).evaluate((el) => ({
    kolumny: Array.from(el.querySelectorAll<HTMLElement>(":scope > div > section")).map((s) => {
      const r = s.getBoundingClientRect();
      return { nazwa: s.querySelector("h2")?.textContent ?? "", lewo: r.left, gora: r.top, prawo: r.right, szerokosc: r.width };
    }),
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
  }));
}

/** Elementy karty z treścią szerszą niż element (scrollWidth > clientWidth), jako opisy (W-88). */
async function uciete(element: Locator, opis: string): Promise<string[]> {
  const { scrollWidth, clientWidth } = await element.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
  return scrollWidth > clientWidth ? [`${opis} (${scrollWidth} > ${clientWidth})`] : [];
}

for (const szerokosc of SZEROKOSCI) {
  test.describe(`W-90/K1 i K3 tablica Kompletacji na ${szerokosc} px`, () => {
    test.use({ viewport: { width: szerokosc, height: WYSOKOSC_OKNA } });

    test(`W-90/K1, K3: na ${szerokosc} px pięć kolumn w jednym rzędzie w kolejności R1, równej szerokości ${
      szerokosc < OD_MD ? "85% okna" : "co najmniej 280 px"
    }, wypełniają kontener, karty bez ucięcia`, async ({ page, dane }) => {
      const { logistyk, karty } = await tablicaZKartami(dane);

      await otworzKompletacje(page, logistyk);
      await czekajNaKarty(page, karty);

      const { kolumny, clientWidth } = await zmierzTablice(page);
      // K1: kolejność R1 od lewej i górne krawędzie na tej samej wysokości.
      expect(kolumny.map((k) => k.nazwa)).toEqual([...KOLEJNOSC]);
      for (let i = 1; i < kolumny.length; i += 1) {
        expect(kolumny[i].lewo, `${kolumny[i].nazwa} na prawo od ${kolumny[i - 1].nazwa}`).toBeGreaterThan(kolumny[i - 1].prawo - 1);
        expect(Math.abs(kolumny[i].gora - kolumny[0].gora), `górna krawędź ${kolumny[i].nazwa}`).toBeLessThanOrEqual(1);
      }

      // K3: równa szerokość, co najmniej 280 px; poniżej 768 px 85% szerokości okna (±2 px).
      const szerokosci = kolumny.map((k) => k.szerokosc);
      expect(Math.max(...szerokosci) - Math.min(...szerokosci), "różnica szerokości kolumn").toBeLessThanOrEqual(1);
      for (const s of szerokosci) expect(s).toBeGreaterThanOrEqual(MIN_KOLUMNA - 0.5);
      if (szerokosc < OD_MD) {
        for (const s of szerokosci) expect(Math.abs(s - 0.85 * szerokosc), "85% szerokości okna").toBeLessThanOrEqual(2);
      }
      // K3: kolumny wypełniają szerokość kontenera (od lewej krawędzi pierwszej do prawej ostatniej).
      const zajete = kolumny[kolumny.length - 1].prawo - kolumny[0].lewo;
      expect(zajete, "szerokość kolumn z odstępami a szerokość kontenera").toBeGreaterThanOrEqual(clientWidth - 1);

      // K3: tytuł karty, numer zamówienia i przyciski kart testu bez ucięcia.
      const problemy: string[] = [];
      for (const karta of karty) {
        const k = kafel(page, karta);
        problemy.push(...(await uciete(tytulKarty(k, karta.tytul), `${karta.kolumna}: tytuł`)));
        problemy.push(...(await uciete(k.getByText(karta.numer, { exact: true }), `${karta.kolumna}: numer`)));
        for (const przycisk of await k.getByRole("button").all()) {
          const napis = (await przycisk.textContent())?.trim() ?? "";
          problemy.push(...(await uciete(przycisk, `${karta.kolumna}: przycisk „${napis}”`)));
        }
      }
      expect(problemy, "elementy kart z treścią szerszą niż element").toEqual([]);
    });
  });
}

// Issue #250 (T73): na szerokim ekranie treść Kompletacji nie ma limitu klasy container (1400 px), więc
// pięć kolumn po co najmniej 280 px mieści się w kontenerze bez przewijania i rozciąga się równo (Z3).
test.describe("W-90/K3 tablica na szerokim ekranie (1920 px)", () => {
  test.use({ viewport: { width: 1920, height: WYSOKOSC_OKNA } });

  test("W-90/K3: na 1920 px kontener „Tablica zamówień” nie przewija się w bok, pięć kolumn równej szerokości ponad 280 px wypełnia kontener", async ({
    page,
    dane,
  }) => {
    const { logistyk, karty } = await tablicaZKartami(dane);
    await otworzKompletacje(page, logistyk);
    await czekajNaKarty(page, karty);

    const { kolumny, scrollWidth, clientWidth } = await zmierzTablice(page);
    expect(scrollWidth, "scrollWidth kontenera nie większy niż clientWidth").toBeLessThanOrEqual(clientWidth);

    expect(kolumny.map((k) => k.nazwa)).toEqual([...KOLEJNOSC]);
    const szerokosci = kolumny.map((k) => k.szerokosc);
    expect(Math.max(...szerokosci) - Math.min(...szerokosci), "różnica szerokości kolumn").toBeLessThanOrEqual(1);
    for (const s of szerokosci) expect(s, "kolumna szersza niż 280 px").toBeGreaterThan(MIN_KOLUMNA);
    const zajete = kolumny[kolumny.length - 1].prawo - kolumny[0].lewo;
    expect(zajete, "szerokość kolumn z odstępami a szerokość kontenera").toBeGreaterThanOrEqual(clientWidth - 1);

    // Wszystkie kolumny w oknie bez przewijania; strona bez nadmiaru w poziomie.
    await expect(tablica(page).getByRole("region", { name: "Dostarczone" })).toBeInViewport();
    const nadmiar = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(nadmiar, "nadmiar strony w poziomie").toBe(0);
  });
});

test.describe("W-90/K2 i K4 tablica przewijana w bok na 1024 px", () => {
  test.use({ viewport: { width: 1024, height: WYSOKOSC_OKNA } });

  test("W-90/K2: kontener „Tablica zamówień” przewija się w bok, a nagłówek strony i menu zostają na miejscu", async ({
    page,
    dane,
  }) => {
    const { logistyk, karty } = await tablicaZKartami(dane);
    await otworzKompletacje(page, logistyk);
    await czekajNaKarty(page, karty);

    const naglowek = page.getByRole("heading", { level: 1, name: "Kompletacja" });
    const menu = page.getByRole("navigation", { name: "Menu panelu" }).filter({ visible: true });
    await expect(naglowek).toBeVisible();
    await expect(menu).toHaveCount(1);
    const naglowekPrzed = await naglowek.boundingBox();
    const menuPrzed = await menu.boundingBox();

    const { scrollWidth, clientWidth } = await zmierzTablice(page);
    expect(scrollWidth, "scrollWidth kontenera większy niż clientWidth").toBeGreaterThan(clientWidth);

    await tablica(page).evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
    await expect.poll(() => tablica(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await expect(tablica(page).getByRole("region", { name: "Dostarczone" })).toBeInViewport();

    // Przesuwa się sama tablica: strona bez przewinięcia i bez nadmiaru w poziomie (R3).
    const strona = await page.evaluate(() => ({
      scrollX: window.scrollX,
      nadmiar: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    expect(strona).toEqual({ scrollX: 0, nadmiar: 0 });
    expect(await naglowek.boundingBox()).toEqual(naglowekPrzed);
    expect(await menu.boundingBox()).toEqual(menuPrzed);
  });

  test("W-90/K4: fokus na kontenerze „Tablica zamówień” i strzałka w prawo zwiększają scrollLeft", async ({ page, dane }) => {
    const { logistyk, karty } = await tablicaZKartami(dane);
    await otworzKompletacje(page, logistyk);
    await czekajNaKarty(page, karty);

    const kontener = tablica(page);
    await kontener.focus();
    await expect(kontener).toBeFocused();
    expect(await kontener.evaluate((el) => el.scrollLeft)).toBe(0);

    await page.keyboard.press("ArrowRight");

    await expect.poll(() => kontener.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });
});
