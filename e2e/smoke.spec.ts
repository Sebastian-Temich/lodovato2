import { expect, test } from "@playwright/test";

// Smoke M1 (issue #7): punkt wejścia aplikacji bez zmian, / przekierowuje na /login (F-01).
test("wejście na / kończy się na /login z widocznym formularzem logowania", async ({ page }) => {
  await page.goto("/");

  await page.waitForURL("**/login");
  expect(new URL(page.url()).pathname).toBe("/login");

  await expect(page.getByLabel("Adres Email")).toBeVisible();
  await expect(page.getByLabel("Hasło", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "ZALOGUJ SIĘ" })).toBeVisible();
});
