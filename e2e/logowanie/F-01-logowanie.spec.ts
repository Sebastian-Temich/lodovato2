import { expect, test } from "@playwright/test";
import { KONTA, wypelnijLogowanie, zaloguj } from "../fikstury/konta";

// F-01 (docs/00-analiza/funkcje/F-01.md), kryteria K1–K4 z „Zachowania do zachowania”; issue #8.
// K5 (rejestracja) zastąpiło w N18 W-92/K1: ekran bez rejestracji (issue #262). Odmowa serwera dla signUp:
// tests/integracja/n18-blokada.test.ts.

test.describe("F-01: logowanie i oczekiwanie na rolę", () => {
  test("F-01/K1: pos_leader po zalogowaniu poprawnymi danymi trafia na /pos", async ({ page }) => {
    await zaloguj(page, KONTA.pos_leader);

    expect(new URL(page.url()).pathname).toBe("/pos");
  });

  test("F-01/K2, W-92/K6: konto bez roli wchodzące na trasę chronioną trafia na /oczekiwanie z tekstem bez rejestracji", async ({ page }) => {
    await zaloguj(page, KONTA.bez_roli);

    await page.goto("/production");

    await page.waitForURL((url) => url.pathname === "/oczekiwanie");
    await expect(page.getByText("Oczekiwanie na nadanie roli")).toBeVisible();
    await expect(page.getByText("Twoje konto nie ma jeszcze roli. Skontaktuj się z administratorem.")).toBeVisible();
    await expect(page.getByText(/rejestracj/i)).toHaveCount(0);
  });

  test("F-01/K3: warehouse otwierający /admin trafia na /warehouse", async ({ page }) => {
    await zaloguj(page, KONTA.warehouse);

    await page.goto("/admin");

    await page.waitForURL((url) => url.pathname === "/warehouse");
    await expect(page.locator("header").getByText("MAGAZYN", { exact: true })).toBeVisible();
  });

  test("F-01/K4: błędne hasło daje „Nieprawidłowy email lub hasło” i zostaje na /login", async ({ page }) => {
    await wypelnijLogowanie(page, KONTA.pos_leader.email, "zle-haslo-testowe");

    await expect(page.getByText("Nieprawidłowy email lub hasło")).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/login");
    await expect(page.getByRole("button", { name: "ZALOGUJ SIĘ" })).toBeVisible();
  });

  test("W-92/K1: ekran logowania nie ma „Zarejestruj się” ani formularza rejestracji", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByLabel("Adres Email")).toBeVisible();
    await expect(page.getByLabel("Hasło", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Zapomniałeś hasła?" })).toBeVisible();
    await expect(page.getByText(/zarejestruj|rejestracja|nie masz konta/i)).toHaveCount(0);
    await expect(page.getByLabel(/imię i nazwisko|powtórz hasło/i)).toHaveCount(0);
  });
});
