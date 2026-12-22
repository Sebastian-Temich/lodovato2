import { expect, test, type Page } from "@playwright/test";
import { HASLO_TESTOWE, KONTA, wypelnijLogowanie, zaloguj } from "../fikstury/konta";
import { usunKonto, zalozKonto } from "../fikstury/dane-admin";

// W-94/K1–K3 (issue #263, T78): „Zmień hasło” obok „Wyloguj”. Konta z seeda test tylko ogląda; hasło
// zmienia wyłącznie na koncie założonym w teście.

const SZEROKOSCI = [390, 1280] as const;

const przycisk = (page: Page) => page.getByRole("button", { name: "Zmień hasło", exact: true });
const okno = (page: Page) => page.getByRole("dialog", { name: "Zmień hasło" });

/**
 * Zmienia szerokość okna i czeka na koniec przejść CSS: `transition-all` przycisku animuje wysokość 36 → 44 px,
 * a pomiar w trakcie widział wartość pośrednią (run 51002114175). Wzór: W-88-przyciski.spec.ts.
 */
async function ustawSzerokosc(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 844 });
  await page.evaluate(async () => {
    await new Promise<void>((gotowe) => requestAnimationFrame(() => requestAnimationFrame(() => gotowe())));
    const przejscia = document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished);
    await Promise.race([Promise.allSettled(przejscia), new Promise((gotowe) => setTimeout(gotowe, 2_000))]);
  });
}

async function zmien(page: Page, obecne: string, nowe: string, powtorzone = nowe): Promise<void> {
  await okno(page).getByLabel("Obecne hasło", { exact: true }).fill(obecne);
  await okno(page).getByLabel("Nowe hasło", { exact: true }).fill(nowe);
  await okno(page).getByLabel("Powtórz nowe hasło", { exact: true }).fill(powtorzone);
  await okno(page).getByRole("button", { name: "Zmień hasło", exact: true }).click();
}

for (const nazwa of ["admin", "logistics", "pos_leader", "b2b_client"] as const) {
  test(`W-94/K1: ${KONTA[nazwa].etykieta}: dokładnie jeden „Zmień hasło” obok „Wyloguj” w nagłówku na 390 i 1280 px`, async ({ page }) => {
    await zaloguj(page, nazwa);
    for (const width of SZEROKOSCI) {
      await ustawSzerokosc(page, width);
      await expect(przycisk(page)).toHaveCount(1);
      const wNaglowku = page.locator("header").getByRole("button", { name: "Zmień hasło", exact: true });
      await expect(wNaglowku).toBeInViewport({ ratio: 1 });
      const wyloguj = page.locator("header").getByRole("button", { name: "Wyloguj", exact: true });
      await expect(wyloguj).toBeInViewport({ ratio: 1 });

      const a = (await wNaglowku.boundingBox())!;
      const b = (await wyloguj.boundingBox())!;
      // Obok siebie: ten sam rząd, „Wyloguj” zaraz po prawej, bez nachodzenia.
      expect(Math.abs(a.y + a.height / 2 - (b.y + b.height / 2))).toBeLessThanOrEqual(2);
      expect(b.x - (a.x + a.width)).toBeGreaterThanOrEqual(0);
      expect(b.x - (a.x + a.width)).toBeLessThanOrEqual(24);
      if (width === 390) {
        expect(a.width).toBeGreaterThanOrEqual(44);
        expect(a.height).toBeGreaterThanOrEqual(44);
      }
    }
  });
}

test("W-94/K1: /oczekiwanie (konto bez roli) nie ma „Zmień hasło”", async ({ page }) => {
  await zaloguj(page, "bez_roli");
  for (const width of SZEROKOSCI) {
    await page.setViewportSize({ width, height: 844 });
    await expect(page.getByRole("button", { name: "WYLOGUJ SIĘ" })).toBeVisible();
    await expect(przycisk(page)).toHaveCount(0);
  }
});

test("W-94/K2, K3: błędy zostawiają stare hasło; po zmianie użytkownik zostaje w panelu, a loguje się tylko nowym hasłem", async ({ page, browser }) => {
  const konto = await zalozKonto({ prefiks: "e2e-w94", rola: "warehouse" });
  const nowe = `nowe-${konto.id.slice(0, 8)}-1`;
  try {
    await page.setViewportSize({ width: 360, height: 640 });
    await zaloguj(page, konto);
    await przycisk(page).click();
    await expect(okno(page).getByLabel("Obecne hasło", { exact: true })).toBeFocused();
    // Telefon 360 px: okno mieści się w oknie przeglądarki, reszta przez przewijanie w środku.
    await expect(okno(page)).toBeInViewport({ ratio: 1 });

    await zmien(page, "zle-obecne-haslo-1", nowe);
    await expect(okno(page).getByText("Obecne hasło jest nieprawidłowe")).toBeVisible();
    await zmien(page, HASLO_TESTOWE, "krotkie");
    await expect(okno(page).getByText("Hasło musi mieć co najmniej 8 znaków, literę i cyfrę")).toBeVisible();
    await zmien(page, HASLO_TESTOWE, nowe, `${nowe}x`);
    await expect(okno(page).getByText("Hasła nie są takie same")).toBeVisible();

    const adres = page.url();
    await zmien(page, HASLO_TESTOWE, nowe);
    await expect(page.getByText("Hasło zmienione", { exact: true })).toBeVisible();
    await expect(okno(page)).toHaveCount(0);
    expect(page.url()).toBe(adres);

    // Bieżące urządzenie ma nową sesję: przeładowanie zostaje w panelu.
    await page.reload();
    await expect(page.locator("header").getByText(konto.etykieta!, { exact: true })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(konto.panel);

    const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    try {
      const inne = await ctx.newPage();
      await wypelnijLogowanie(inne, konto.email, HASLO_TESTOWE);
      await expect(inne.getByText("Nieprawidłowy email lub hasło")).toBeVisible();
      await wypelnijLogowanie(inne, konto.email, nowe);
      await inne.waitForURL((url) => url.pathname === konto.panel);
    } finally {
      await ctx.close();
    }
  } finally {
    await usunKonto(konto.id);
  }
});
