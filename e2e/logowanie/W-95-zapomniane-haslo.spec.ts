import { expect, test } from "@playwright/test";

// W-95/K1, K2 (issue #262, T77): „Zapomniałeś hasła?” to sama informacja, bez pola adresu i bez e-maila.
test("W-95/K1, K2: informacja o administratorze bez pola adresu i żądań Auth, „Wróć do logowania” wraca", async ({ page }) => {
  const zadaniaAuth: string[] = [];
  page.on("request", (z) => {
    const { pathname } = new URL(z.url());
    if (pathname.startsWith("/auth/v1/")) zadaniaAuth.push(pathname);
  });

  await page.goto("/login");
  await page.getByRole("button", { name: "Zapomniałeś hasła?" }).click();

  await expect(
    page.getByText(
      "Hasło ustawi Ci administrator. Skontaktuj się z nim: nada Ci hasło tymczasowe, a po zalogowaniu ustawisz własne.",
    ),
  ).toBeVisible();
  await expect(page.locator("input")).toHaveCount(0);

  await page.getByRole("button", { name: "Wróć do logowania" }).click();
  await expect(page.getByLabel("Adres Email")).toBeVisible();
  await expect(page.getByRole("button", { name: "ZALOGUJ SIĘ" })).toBeVisible();
  expect(zadaniaAuth).toEqual([]);
});
