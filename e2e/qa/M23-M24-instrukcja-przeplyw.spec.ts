import { expect, test, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// QA M23/M24 (N15): przepływ między funkcjami T58 (strona „Instrukcja”, renderer, przełącznik),
// T59 (zrzuty z CI w docs/uzytkownik/zrzuty/) i T60 (treść ról z kotwicami {#panel-zakladka}).
// Scenariusze odbioru O-1, O-2, O-3, O-6 z docs/04-plan/plan.md, sprawdzone razem w zbudowanej aplikacji:
// - kierownik punktu na telefonie otwiera „Instrukcję” (pasek bez „Więcej” od T74, #255), przechodzi ze spisu do
//   rozdziału i widzi wczytany zrzut telefonu;
// - administrator przełącza instrukcję na każdą z 8 ról i w żadnej nie ma brakującego zrzutu.
// Konta z seeda; test tylko czyta.

const PRZELACZNIK = "Pokaż instrukcję roli";

function naglowek(page: Page, rola: string) {
  return page.getByRole("heading", { level: 1, name: `Instrukcja: ${rola}`, exact: true });
}

test.describe("QA M23/M24: „Instrukcja” z treścią i zrzutami", () => {
  test("O-1, O-2, O-6: kierownik punktu na telefonie przechodzi ze spisu do rozdziału „Dostawy” ze zrzutem", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await zaloguj(page, KONTA.pos_leader);
    await otworzWidok(page, "pos.instrukcja");
    await expect(naglowek(page, "Punkt sprzedaży")).toBeVisible();
    await expect(page.getByRole("group", { name: PRZELACZNIK })).toHaveCount(0);

    const spis = page.getByRole("navigation", { name: "Spis rozdziałów" });
    await spis.getByRole("link", { name: "Dostawy", exact: true }).click();
    // Kotwica z klucza widoku (ADR-038 pkt 2), nie z etykiety: „Dostawy” jest też w panelu B2B.
    const rozdzial = page.locator("#pos-dostawy");
    await expect(rozdzial).toBeInViewport();
    await expect(page).toHaveURL(/\/pos\?widok=instrukcja/);
    await expect(naglowek(page, "Punkt sprzedaży")).toHaveCount(1);

    const tresc = page.getByRole("article");
    const zrzut = tresc.locator('img[src*="dostawy"]').first();
    await zrzut.scrollIntoViewIfNeeded();
    await expect(zrzut).toHaveAttribute("alt", /\S{3,}/);
    await expect.poll(() => zrzut.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test("O-3, O-6: administrator przełącza instrukcję na każdą rolę i każda ma wszystkie zrzuty", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await zaloguj(page, KONTA.admin);
    await otworzWidok(page, "admin.instrukcja");
    const przelacznik = page.getByRole("group", { name: PRZELACZNIK });
    await expect(przelacznik).toBeVisible();

    // N17 (issue #242, W-89/K6): 7 ról, bez dawnej instrukcji prezesa.
    await expect(przelacznik.getByRole("button")).toHaveCount(7);
    for (const rola of [
      "Administrator",
      "Produkcja",
      "Magazyn",
      "Logistyka",
      "Kierowca",
      "Punkt sprzedaży",
      "Klient B2B",
    ]) {
      await przelacznik.getByRole("button", { name: rola, exact: true }).click();
      await expect(naglowek(page, rola)).toBeVisible();
      const tresc = page.getByRole("article");
      // Każdy obraz z pliku roli jest w buildzie (glob zrzutów, ADR-038 pkt 1): brak zastępczego tekstu.
      await expect(tresc.getByRole("img").first()).toBeAttached();
      await expect(tresc.locator("[data-zrzut-niedostepny]")).toHaveCount(0);
      const pierwszy = tresc.getByRole("img").first();
      await pierwszy.scrollIntoViewIfNeeded();
      await expect.poll(() => pierwszy.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      await page.evaluate(() => window.scrollTo(0, 0));
    }
  });
});
