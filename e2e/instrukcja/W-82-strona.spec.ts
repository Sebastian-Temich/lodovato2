import { expect, test, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// W-82/K2, K3, K4 (issue #205, T58; ADR-037 pkt 4, ADR-038 pkt 1–3): strona „Instrukcja” pokazuje
// instrukcję roli zalogowanego konta (treść z docs/uzytkownik/<rola>.md) ze spisem rozdziałów.
// - K2: kierowca widzi „Instrukcja: Kierowca”, spis rozdziałów, bez przełącznika ról;
// - K4: parametr adresu z inną rolą jest ignorowany (wybór roli nie żyje w adresie);
// - K3: oba konta administratora z seeda (od N17, W-89/K6, także dawne konto prezesa) wybierają „Magazyn”
//   w „Pokaż instrukcję roli” bez pozycji dawnej roli, a po odświeżeniu widzą z powrotem własną instrukcję.
// Konta z seeda; test tylko czyta. Komputer 1280×800.

test.use({ viewport: { width: 1280, height: 800 } });

const PRZELACZNIK = "Pokaż instrukcję roli";

function spisRozdzialow(page: Page) {
  return page.getByRole("navigation", { name: "Spis rozdziałów" });
}

function naglowek(page: Page, rola: string) {
  return page.getByRole("heading", { level: 1, name: `Instrukcja: ${rola}`, exact: true });
}

test.describe("W-82 strona „Instrukcja”", () => {
  test("W-82/K2: kierowca widzi „Instrukcja: Kierowca” ze spisem rozdziałów i bez przełącznika ról", async ({ page }) => {
    await zaloguj(page, KONTA.driver);
    await otworzWidok(page, "logistyka.instrukcja");

    await expect(naglowek(page, "Kierowca")).toBeVisible();
    const spis = spisRozdzialow(page);
    await expect(spis).toBeVisible();
    // Rozdziały to nagłówki ## z docs/uzytkownik/kierowca.md, np. rozdział widoku „Trasy”.
    await expect(spis.getByRole("link", { name: "Trasy", exact: true })).toBeVisible();
    await expect(page.getByRole("article").getByRole("heading", { level: 2, name: "Trasy", exact: true })).toBeVisible();
    await expect(page.getByRole("group", { name: PRZELACZNIK })).toHaveCount(0);
    await expect(page.getByText(PRZELACZNIK)).toHaveCount(0);
  });

  for (const adres of [
    "/logistics?widok=instrukcja&rola=warehouse",
    "/logistics?widok=instrukcja&rola=admin",
    "/logistics?widok=instrukcja&instrukcja=magazyn",
    "/logistics?widok=instrukcja#rola=warehouse",
  ]) {
    test(`W-82/K4: kierowca pod adresem ${adres} widzi własną instrukcję`, async ({ page }) => {
      await zaloguj(page, KONTA.driver);
      await page.goto(adres);

      await expect(naglowek(page, "Kierowca")).toBeVisible();
      await expect(naglowek(page, "Magazyn")).toHaveCount(0);
      await expect(naglowek(page, "Administrator")).toHaveCount(0);
      await expect(page.getByRole("group", { name: PRZELACZNIK })).toHaveCount(0);
    });
  }

  for (const konto of [KONTA.admin, KONTA.drugi_admin]) {
    const rola = "Administrator";
    test(`W-82/K3: ${konto.email} wybiera „Magazyn” w „${PRZELACZNIK}”, a po odświeżeniu widzi własną instrukcję`, async ({
      page,
    }) => {
      await zaloguj(page, konto);
      await otworzWidok(page, "admin.instrukcja");
      await expect(naglowek(page, rola)).toBeVisible();

      const przelacznik = page.getByRole("group", { name: PRZELACZNIK });
      await expect(przelacznik).toBeVisible();
      await expect(przelacznik.getByRole("button", { name: rola, exact: true })).toHaveAttribute("aria-pressed", "true");
      // W-89/K6: przełącznik ma 7 ról aplikacji, bez dawnej roli prezesa.
      await expect(przelacznik.getByRole("button")).toHaveText([
        "Administrator", "Produkcja", "Magazyn", "Logistyka", "Kierowca", "Punkt sprzedaży", "Klient B2B",
      ]);

      await przelacznik.getByRole("button", { name: "Magazyn", exact: true }).click();
      await expect(naglowek(page, "Magazyn")).toBeVisible();
      await expect(przelacznik.getByRole("button", { name: "Magazyn", exact: true })).toHaveAttribute("aria-pressed", "true");
      await expect(spisRozdzialow(page).getByRole("link", { name: "Stan magazynu", exact: true })).toBeVisible();
      // Wybór nie trafia do adresu (R3, K4).
      await expect(page).toHaveURL(/\/admin\?widok=instrukcja$/);

      await page.reload();
      await expect(naglowek(page, rola)).toBeVisible();
      await expect(naglowek(page, "Magazyn")).toHaveCount(0);
    });
  }
});
