import { expect, test, type Locator, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { nowaScena, sprzatnij, zalozKonto, type Scena } from "../fikstury/dane-pos-b2b";

// W-91 (issue #244, T71; ADR-042 pkt 1; scenariusz O-6): klient B2B ma w menu sześć pozycji bez „Więcej”
// (Start, Katalog, Koszyk, Zamówienia, Dostawy, Instrukcja; R2) na telefonie (dolny pasek) i na komputerze
// (szyna z boku); „Dostawy” otwiera się jednym kliknięciem. Punkt sprzedaży zostaje z „Więcej” (R5).
// Etykiety na 360 px zawijają się zamiast ucinania (R3, metoda W-88: scrollWidth ≤ clientWidth).
// Klient: własne konto z fikstury z domyślną matrycą (jak W-68); punkt sprzedaży: konto z seeda. Test nic
// nie zapisuje.

const ETYKIETY_B2B = ["Start", "Katalog", "Koszyk", "Zamówienia", "Dostawy", "Instrukcja"];
const KLUCZE_B2B = ["b2b.start", "b2b.katalog", "b2b.zamowienia", "b2b.dostawy", "b2b.instrukcja"];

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

test.describe("W-91/K3 punkt sprzedaży na telefonie 390 px (regresja)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("W-91/K3: /pos ma jak dziś 4 pozycje i „Więcej”", async ({ page }) => {
    await zaloguj(page, KONTA.pos_leader);
    const pasek = pasekNawigacji(page);
    await expect(pasek.getByRole("button")).toHaveCount(5);
    expect(await pasek.locator("[data-widok]").evaluateAll((el) => el.map((e) => e.getAttribute("data-widok")))).toEqual([
      "pos.start",
      "pos.stan",
      "pos.inwentaryzacja",
      "pos.dostawy",
    ]);
    await expect(pasek.getByRole("button").last()).toHaveAttribute("data-etykieta", "Więcej");
  });
});

test.describe("W-91/K4 etykiety klienta B2B na 360 px", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test("W-91/K4: żadna etykieta menu nie jest ucięta (scrollWidth ≤ clientWidth, cały napis w obrysie)", async ({ page }) => {
    await zalogujKlienta(page);
    const pasek = pasekNawigacji(page);
    await expect(pasek.getByRole("button")).toHaveCount(6);

    // Etykieta to ostatni <span> pozycji (PozycjaMenu, wariant „pasek”); przycisk też bez przepełnienia.
    const pomiary = await pasek.getByRole("button").evaluateAll((przyciski) =>
      przyciski.map((p) => {
        const etykieta = p.lastElementChild as HTMLElement;
        const wysokoscLinii = parseFloat(getComputedStyle(etykieta).lineHeight);
        return {
          napis: p.getAttribute("data-etykieta"),
          tekst: etykieta.textContent,
          etykieta: { sw: etykieta.scrollWidth, cw: etykieta.clientWidth, sh: etykieta.scrollHeight, ch: etykieta.clientHeight },
          przycisk: { sw: p.scrollWidth, cw: p.clientWidth },
          linie: Math.round(etykieta.clientHeight / wysokoscLinii),
        };
      }),
    );
    for (const m of pomiary) {
      expect(m.tekst, `${m.napis}: pełny napis`).toBe(m.napis);
      expect(m.etykieta.sw, `${m.napis}: szerokość etykiety`).toBeLessThanOrEqual(m.etykieta.cw);
      expect(m.etykieta.sh, `${m.napis}: wysokość etykiety`).toBeLessThanOrEqual(m.etykieta.ch);
      expect(m.przycisk.sw, `${m.napis}: szerokość przycisku`).toBeLessThanOrEqual(m.przycisk.cw);
      expect(m.linie, `${m.napis}: najwyżej dwie linie`).toBeLessThanOrEqual(2);
    }
  });
});
