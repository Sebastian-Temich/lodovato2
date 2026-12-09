import { expect, test } from "@playwright/test";
import { KONTA, KONTA_ROL, zaloguj } from "../fikstury/konta";

// Scenariusz odbioru O-2 (plan M1, issue #8): każde konto z seeda loguje się na /login i trafia do
// swojego panelu (pierwszy widok roli, `sciezkaStartowa` w src/types/auth.ts), konto bez roli na
// /oczekiwanie.
test.describe("O-2: logowanie każdej roli z seeda", () => {
  for (const konto of KONTA_ROL) {
    test(`${konto.rola} (${konto.email}) po zalogowaniu na /login jest w panelu ${konto.panel}`, async ({ page }) => {
      await zaloguj(page, konto);

      expect(new URL(page.url()).pathname).toBe(konto.panel);
      await expect(page.locator("header").getByText(konto.etykieta!, { exact: true })).toBeVisible();
      await expect(page.locator("header").getByText(konto.imie, { exact: true })).toBeVisible();
    });
  }

  test(`konto bez roli (${KONTA.bez_roli.email}) po zalogowaniu na /login jest na /oczekiwanie`, async ({ page }) => {
    await zaloguj(page, KONTA.bez_roli);

    expect(new URL(page.url()).pathname).toBe("/oczekiwanie");
    await expect(page.getByText("Oczekiwanie na nadanie roli")).toBeVisible();
    await expect(page.getByText(KONTA.bez_roli.email)).toBeVisible();
  });
});
