import { expect, test, type Locator, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { nowaScena, sprzatnij, zalozKonto, type Scena } from "../fikstury/dane-pos-b2b";

// W-91 (issue #244, T71; ADR-042 pkt 1; scenariusz O-6): klient B2B ma w menu sześć pozycji bez „Więcej”
// (Start, Katalog, Koszyk, Zamówienia, Dostawy, Instrukcja; R2) na telefonie (dolny pasek) i na komputerze
// (szyna z boku); „Dostawy” otwiera się jednym kliknięciem. Od T74 (#255) punkt sprzedaży też bez „Więcej”
// (było R5: „Więcej” zostaje). Etykiety na 360 px zawijają się zamiast ucinania (R3, metoda W-88:
// scrollWidth ≤ clientWidth), najwyżej do dwóch linii, a słowo łamie się tylko w miejscu z łącznikiem (T74).
// Klient: własne konto z fikstury z domyślną matrycą (jak W-68); punkt sprzedaży: konto z seeda. Test nic
// nie zapisuje.

const ETYKIETY_B2B = ["Start", "Katalog", "Koszyk", "Zamówienia", "Dostawy", "Instrukcja"];
const KLUCZE_B2B = ["b2b.start", "b2b.katalog", "b2b.zamowienia", "b2b.dostawy", "b2b.instrukcja"];
const KLUCZE_POS = [
  "pos.start",
  "pos.stan",
  "pos.inwentaryzacja",
  "pos.dostawy",
  "pos.braki",
  "pos.magazyn_suchy",
  "pos.historia",
  "pos.instrukcja",
];

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

function pasekNawigacji(page: Page): Locator {
  return page.getByRole("navigation", { name: "Nawigacja panelu" });
}

async function zalogujKlienta(page: Page): Promise<void> {
  const klient = await zalozKonto(scena, "b2b_client");
  await zaloguj(page, klient.konto);
  await expect(page).toHaveURL(/\/b2b(\?|$)/);
  await expect(page.locator('[data-uklad="dotykowy"]')).toBeVisible();
}

for (const szerokosc of [360, 390, 768, 1280]) {
  test.describe(`W-91/K1 klient B2B ${szerokosc} px`, () => {
    test.use({ viewport: { width: szerokosc, height: 844 } });

    test(`W-91/K1: /b2b na ${szerokosc} px ma menu z sześcioma pozycjami w kolejności R2, bez „Więcej”`, async ({ page }) => {
      await zalogujKlienta(page);
      const pasek = pasekNawigacji(page);
      await expect(pasek.getByRole("button")).toHaveCount(6);
      expect(
        await pasek.getByRole("button").evaluateAll((el) => el.map((e) => e.getAttribute("data-etykieta"))),
      ).toEqual(ETYKIETY_B2B);
      expect(await pasek.locator("[data-widok]").evaluateAll((el) => el.map((e) => e.getAttribute("data-widok")))).toEqual(
        KLUCZE_B2B,
      );
      for (const przycisk of await pasek.getByRole("button").all()) await expect(przycisk).toBeVisible();
      await expect(page.getByRole("button", { name: "Więcej", exact: true })).toHaveCount(0);

      // Telefon: dolny pasek na całą szerokość; od 768 px szyna z boku (ta sama nawigacja).
      const ramka = await pasek.boundingBox();
      expect(ramka, "ramka paska").not.toBeNull();
      if (szerokosc < 768) {
        expect(Math.abs(ramka!.y + ramka!.height - 844)).toBeLessThanOrEqual(1);
        expect(ramka!.width).toBeGreaterThanOrEqual(szerokosc - 1);
      } else {
        expect(ramka!.width).toBeLessThanOrEqual(120);
        expect(ramka!.height).toBeGreaterThan(ramka!.width);
      }
    });
  });
}

test.describe("W-91/K2 klient B2B na telefonie 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("W-91/K2: „Dostawy” w dolnym pasku otwiera /b2b?widok=dostawy jednym kliknięciem, bez arkusza", async ({ page }) => {
    await zalogujKlienta(page);
    const pasek = pasekNawigacji(page);
    const dostawy = pasek.locator('[data-widok="b2b.dostawy"]');
    await expect(dostawy).toBeVisible();

    await dostawy.click();

    await expect(page).toHaveURL(/\/b2b\?widok=dostawy$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(dostawy).toHaveAttribute("aria-current", "page");
    // Konto z fikstury nie ma punktu B2B: dzisiejszy stan widoku Dostaw.
    await expect(page.getByText("Brak przypisanej lokalizacji B2B", { exact: true })).toBeVisible();
  });
});

// T74 (#255, decyzja właściciela 2026-12-21; zmienia W-91 R5 i K3/K4 „POS z »Więcej«”): punkt sprzedaży ma
// wszystkie 8 pozycji w pasku i w szynie, bez „Więcej”.
for (const szerokosc of [360, 390, 768, 1280]) {
  test.describe(`T74 punkt sprzedaży ${szerokosc} px`, () => {
    test.use({ viewport: { width: szerokosc, height: 844 } });

    test(`T74: /pos na ${szerokosc} px ma menu z ośmioma pozycjami w kolejności z widoki.ts, bez „Więcej”`, async ({ page }) => {
      await zaloguj(page, KONTA.pos_leader);
      await expect(page.locator('[data-uklad="dotykowy"]')).toBeVisible();
      const pasek = pasekNawigacji(page);
      await expect(pasek.getByRole("button")).toHaveCount(8);
      expect(await pasek.locator("[data-widok]").evaluateAll((el) => el.map((e) => e.getAttribute("data-widok")))).toEqual(
        KLUCZE_POS,
      );
      for (const przycisk of await pasek.getByRole("button").all()) await expect(przycisk).toBeVisible();
      await expect(page.getByRole("button", { name: "Więcej", exact: true })).toHaveCount(0);

      const ramka = await pasek.boundingBox();
      expect(ramka, "ramka paska").not.toBeNull();
      if (szerokosc < 768) {
        expect(Math.abs(ramka!.y + ramka!.height - 844)).toBeLessThanOrEqual(1);
        expect(ramka!.width).toBeGreaterThanOrEqual(szerokosc - 1);
        // Jeden rząd bez przewijania: wszystkie pozycje na tej samej wysokości i w obrysie ekranu.
        const ramki = await pasek.getByRole("button").evaluateAll((el) => el.map((e) => e.getBoundingClientRect().toJSON()));
        for (const r of ramki) {
          expect(Math.abs(r.top - ramki[0].top)).toBeLessThanOrEqual(1);
          expect(r.right).toBeLessThanOrEqual(szerokosc + 0.5);
        }
        expect(await pasek.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      } else {
        expect(ramka!.width).toBeLessThanOrEqual(120);
        expect(ramka!.height).toBeGreaterThan(ramka!.width);
      }
    });
  });
}

test.describe("T74 punkt sprzedaży na telefonie 390 px: „Historia” jednym kliknięciem", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("T74: „Historia” w dolnym pasku otwiera /pos?widok=historia jednym kliknięciem, bez arkusza", async ({ page }) => {
    await zaloguj(page, KONTA.pos_leader);
    const historia = pasekNawigacji(page).locator('[data-widok="pos.historia"]');
    await expect(historia).toBeVisible();

    await historia.click();

    await expect(page).toHaveURL(/\/pos\?widok=historia$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(historia).toHaveAttribute("aria-current", "page");
    await expect(page.getByText("Historia operacyjna POS", { exact: true })).toBeVisible();
  });
});

/**
 * Pomiar napisów pozycji menu (metoda W-88): napis to ostatni <span> pozycji (PozycjaMenu, wariant „pasek”).
 * Linie liczone z położenia kolejnych znaków (ostatni niepusty prostokąt znaku). Złamanie między dwoma
 * widocznymi znakami jest dobre tylko na spacji albo na miękkim łączniku (U+00AD), który jest wtedy
 * narysowany; inne złamanie to złamanie w dowolnym miejscu słowa.
 */
async function zmierzNapisy(pasek: Locator) {
  return pasek.getByRole("button").evaluateAll((przyciski) =>
    przyciski.map((p) => {
      const etykieta = p.lastElementChild as HTMLElement;
      const tekst = etykieta.firstChild as Text | null;
      const znaki: { i: number; top: number }[] = [];
      const zakres = document.createRange();
      const tresc = tekst?.data ?? "";
      for (let i = 0; i < tresc.length; i++) {
        if (/\s|\u00AD/.test(tresc[i])) continue;
        zakres.setStart(tekst!, i);
        zakres.setEnd(tekst!, i + 1);
        // Znak zaraz po złamaniu linii ma w Chromium także pusty prostokąt (szerokość 0) na końcu poprzedniej
        // linii, więc getBoundingClientRect daje górę poprzedniej linii (CI run 50889290352). Liczy się
        // ostatni prostokąt z niezerową szerokością, czyli miejsce, gdzie znak jest narysowany.
        const prostokaty = [...zakres.getClientRects()].filter((r) => r.width > 0);
        const top = prostokaty.length > 0 ? prostokaty[prostokaty.length - 1].top : zakres.getBoundingClientRect().top;
        znaki.push({ i, top });
      }
      /** Czy miękki łącznik na pozycji `i` jest narysowany (przeglądarka złamała linię w tym miejscu). */
      const lacznikNarysowany = (i: number) => {
        zakres.setStart(tekst!, i);
        zakres.setEnd(tekst!, i + 1);
        return [...zakres.getClientRects()].some((r) => r.width > 0);
      };
      const gorneKrawedzie: number[] = [];
      const zleZlamania: string[] = [];
      for (let k = 0; k < znaki.length; k++) {
        const z = znaki[k];
        if (!gorneKrawedzie.some((t) => Math.abs(t - z.top) <= 2)) gorneKrawedzie.push(z.top);
        const poprzedni = znaki[k - 1];
        if (!poprzedni || z.top <= poprzedni.top + 2) continue;
        // Złamanie linii między dwoma widocznymi znakami: dozwolone tylko na spacji albo na miękkim łączniku,
        // który wtedy musi być widoczny (narysowany łącznik). Złamanie w środku słowa bez łącznika
        // (np. „Inwentar|yzacja”) zostawia U+00AD nienarysowany albo nie ma między znakami separatora.
        const miedzy = tresc.slice(poprzedni.i + 1, z.i);
        const spacja = /\s/.test(miedzy);
        const lacznik = miedzy.indexOf("\u00AD");
        const dobre = spacja || (lacznik >= 0 && lacznikNarysowany(poprzedni.i + 1 + lacznik));
        if (!dobre) zleZlamania.push(`${tresc.slice(0, z.i)}|${tresc.slice(z.i)}`);
      }
      // Narysowany miękki łącznik bez złamania linii w tym miejscu też jest błędem (łącznik w środku linii).
      for (let i = 0; i < tresc.length; i++) {
        if (tresc[i] !== "\u00AD" || !lacznikNarysowany(i)) continue;
        const przed = znaki.filter((z) => z.i < i).at(-1);
        const po = znaki.find((z) => z.i > i);
        if (przed && po && po.top <= przed.top + 2) zleZlamania.push(`łącznik bez złamania: ${tresc}`);
      }
      return {
        napis: p.getAttribute("data-etykieta"),
        tekst: (etykieta.textContent ?? "").replace(/\u00AD/g, ""),
        etykieta: { sw: etykieta.scrollWidth, cw: etykieta.clientWidth, sh: etykieta.scrollHeight, ch: etykieta.clientHeight },
        przycisk: { sw: p.scrollWidth, cw: p.clientWidth },
        linie: gorneKrawedzie.length,
        zleZlamania,
        przepelnienie: getComputedStyle(etykieta).textOverflow,
      };
    }),
  );
}

async function oczekujPelnychNapisow(pasek: Locator, liczba: number): Promise<void> {
  await expect(pasek.getByRole("button")).toHaveCount(liczba);
  for (const m of await zmierzNapisy(pasek)) {
    expect(m.tekst, `${m.napis}: pełny napis`).toBe(m.napis);
    expect(m.przepelnienie, `${m.napis}: bez wielokropka`).not.toBe("ellipsis");
    expect(m.etykieta.sw, `${m.napis}: szerokość etykiety`).toBeLessThanOrEqual(m.etykieta.cw);
    expect(m.etykieta.sh, `${m.napis}: wysokość etykiety`).toBeLessThanOrEqual(m.etykieta.ch);
    expect(m.przycisk.sw, `${m.napis}: szerokość przycisku`).toBeLessThanOrEqual(m.przycisk.cw);
    expect(m.linie, `${m.napis}: najwyżej dwie linie`).toBeLessThanOrEqual(2);
    expect(m.zleZlamania, `${m.napis}: słowo złamane bez łącznika`).toEqual([]);
  }
}

test.describe("W-91/K4 etykiety klienta B2B na 360 px", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test("W-91/K4: żadna etykieta menu nie jest ucięta, najwyżej dwie linie, słowo łamie się tylko w miejscu z łącznikiem", async ({
    page,
  }) => {
    await zalogujKlienta(page);
    await oczekujPelnychNapisow(pasekNawigacji(page), 6);
  });
});

for (const { szerokosc, uklad } of [
  { szerokosc: 360, uklad: "pasek" },
  { szerokosc: 1024, uklad: "szyna" },
]) {
  test.describe(`T74 napisy punktu sprzedaży ${szerokosc} px (${uklad})`, () => {
    test.use({ viewport: { width: szerokosc, height: 800 } });

    test(`T74: /pos ${uklad} ${szerokosc} px: żaden napis nie jest ucięty, najwyżej dwie linie, słowo łamie się tylko w miejscu z łącznikiem`, async ({
      page,
    }) => {
      await zaloguj(page, KONTA.pos_leader);
      await oczekujPelnychNapisow(pasekNawigacji(page), 8);
    });
  });
}
