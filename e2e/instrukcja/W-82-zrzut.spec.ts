import { expect, test } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// W-82/K2 (część „zrzuty”; issue #208, T60; ADR-038 pkt 1, 2): kierowca otwiera „Instrukcję” i widzi w
// treści zrzut ekranu z tekstem alternatywnym. Zrzuty mają loading="lazy", więc obraz trzeba przewinąć do
// widoku, a wczytanie sprawdza naturalWidth (sam znacznik <img> byłby widoczny też przy błędnym adresie).
// Konto z seeda; test tylko czyta. Komputer 1280×800.

test.use({ viewport: { width: 1280, height: 800 } });

test("W-82/K2: kierowca widzi w „Instrukcji” wczytany zrzut z tekstem alternatywnym", async ({ page }) => {
  await zaloguj(page, KONTA.driver);
  await otworzWidok(page, "logistyka.instrukcja");
  await expect(page.getByRole("heading", { level: 1, name: "Instrukcja: Kierowca", exact: true })).toBeVisible();

  const tresc = page.getByRole("article");
  const zrzut = tresc.getByRole("img").first();
  await zrzut.scrollIntoViewIfNeeded();
  await expect(zrzut).toBeVisible();
  await expect(zrzut).toHaveAttribute("alt", /\S{3,}/);
  await expect.poll(() => zrzut.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

  // Każdy zrzut z pliku roli jest w aplikacji: renderer nie pokazuje zastępczego tekstu brakującego obrazu.
  await expect(tresc.locator("[data-zrzut-niedostepny]")).toHaveCount(0);
});
