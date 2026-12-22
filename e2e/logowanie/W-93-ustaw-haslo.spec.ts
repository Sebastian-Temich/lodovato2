import { expect, test, type Page } from "@playwright/test";
import { KONTA, wypelnijLogowanie, zaloguj } from "../fikstury/konta";
import { usunKonto, wzorzecDoslowny, zalozKonto } from "../fikstury/dane-admin";
import { otworzWidok } from "../wspolne/menu";

// W-93/K1, K3, K4 i O-4 (issue #262, T77): ekran „Ustaw własne hasło”. Konto z hasłem tymczasowym z seeda
// tylko czyta (nie zmienia hasła), więc testy obu przeglądarek mogą go używać na tej samej bazie.
const KONTO_SEEDA = "haslo-tymczasowe@example.test";
const HASLO_SEEDA = "seed-tymczasowe-haslo-1"; // supabase/seed.sql, tylko lokalna baza

async function widziUstawHaslo(page: Page): Promise<void> {
  await page.waitForURL((url) => url.pathname === "/ustaw-haslo");
  await expect(page.getByRole("heading", { name: "Ustaw własne hasło" })).toBeVisible();
  await expect(page.locator("[data-uklad]")).toHaveCount(0);
}

async function ustawHaslo(page: Page, haslo: string, powtorzone = haslo): Promise<void> {
  await page.getByLabel("Nowe hasło", { exact: true }).fill(haslo);
  await page.getByLabel("Powtórz nowe hasło", { exact: true }).fill(powtorzone);
  await page.getByRole("button", { name: "Ustaw hasło", exact: true }).click();
}

test("W-93/K1: hasło tymczasowe prowadzi na „Ustaw własne hasło”, a adres każdego panelu wraca na ten ekran", async ({ page }) => {
  await wypelnijLogowanie(page, KONTO_SEEDA, HASLO_SEEDA);
  await widziUstawHaslo(page);

  for (const adres of ["/warehouse", "/admin?widok=uzytkownicy", "/production", "/pos", "/b2b", "/logistics", "/oczekiwanie", "/login"]) {
    await page.goto(adres);
    await widziUstawHaslo(page);
  }

  await page.getByRole("button", { name: "Wyloguj" }).click();
  await page.waitForURL((url) => url.pathname === "/login");
});

test("W-93/K3: hasło niezgodne z zasadą, różne w polach i równe tymczasowemu: komunikaty z karty; 360 px bez przewijania w bok", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await wypelnijLogowanie(page, KONTO_SEEDA, HASLO_SEEDA);
  await widziUstawHaslo(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  await ustawHaslo(page, "krotkie");
  await expect(page.getByText("Hasło musi mieć co najmniej 8 znaków, literę i cyfrę")).toBeVisible();
  await ustawHaslo(page, "wlasne-haslo-1", "wlasne-haslo-2");
  await expect(page.getByText("Hasła nie są takie same")).toBeVisible();
  await ustawHaslo(page, HASLO_SEEDA);
  await expect(page.getByText("Nowe hasło musi być inne niż tymczasowe")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/ustaw-haslo");
});

test("O-4, W-93/K4: po „Resetuj” logowanie hasłem tymczasowym, własne hasło, panel roli i kolejne logowanie prosto do panelu", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const konto = await zalozKonto({ prefiks: "e2e-w93-ustaw", rola: "warehouse" });
  const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  try {
    const pracownik = await ctx.newPage();
    await zaloguj(pracownik, konto);

    await zaloguj(page, KONTA.admin);
    await otworzWidok(page, "admin.uzytkownicy");
    const wiersz = page.getByRole("table").getByRole("row").filter({ hasText: wzorzecDoslowny(konto.email) });
    await wiersz.getByRole("button", { name: "Resetuj" }).click();
    const okno = page.getByRole("dialog", { name: "Resetuj Hasło" });
    await okno.getByRole("button", { name: "Wygeneruj" }).click();
    const tymczasowe = await okno.getByLabel("Hasło tymczasowe").inputValue();
    await okno.getByRole("button", { name: "Zapisz" }).click();
    await expect(okno.getByText(/^Hasło tymczasowe nadane\./)).toBeVisible();

    // Token pracownika jest sprzed „Resetuj”: odświeżenie widoku kończy się ekranem logowania.
    await pracownik.reload();
    await pracownik.waitForURL((url) => url.pathname === "/login");

    await wypelnijLogowanie(pracownik, konto.email, tymczasowe);
    await widziUstawHaslo(pracownik);
    const wlasne = `wlasne-${konto.id.slice(0, 8)}-1`;
    await ustawHaslo(pracownik, wlasne);
    await pracownik.waitForURL((url) => url.pathname === konto.panel);
    await expect(pracownik.getByText("Hasło ustawione")).toBeVisible();
    await expect(pracownik.locator("header").getByText(konto.etykieta!, { exact: true })).toBeVisible();

    // Kolejne logowanie na czystym urządzeniu: każda zmiana adresu po drodze jest zapisana.
    const nowe = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    try {
      const strona = await nowe.newPage();
      const sciezki: string[] = [];
      strona.on("framenavigated", (ramka) => sciezki.push(new URL(ramka.url()).pathname));
      await wypelnijLogowanie(strona, konto.email, wlasne);
      await strona.waitForURL((url) => url.pathname === konto.panel);
      await expect(strona.locator("header").getByText(konto.etykieta!, { exact: true })).toBeVisible();
      expect(sciezki).not.toContain("/ustaw-haslo");
    } finally {
      await nowe.close();
    }
  } finally {
    await ctx.close();
    await usunKonto(konto.id);
  }
});
