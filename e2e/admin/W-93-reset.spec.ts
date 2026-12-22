import { expect, test } from "@playwright/test";
import { HASLO_TESTOWE, KONTA, zaloguj } from "../fikstury/konta";
import { usunKonto, wzorzecDoslowny, zalozKonto } from "../fikstury/dane-admin";
import { otworzWidok } from "../wspolne/menu";

// W-93/K5 i W-92/K4 (issue #261, T76): „Resetuj” w „Użytkownikach” odcina konto zalogowane na drugim
// urządzeniu, a hasło z okna jest tymczasowe. Ekran „Ustaw własne hasło” po takim logowaniu: T77.

const SUKCES = "Hasło tymczasowe nadane. Przekaż je pracownikowi: przy logowaniu ustawi własne.";

test.use({ viewport: { width: 1280, height: 800 } });

test("W-93/K5: po „Resetuj” drugie urządzenie traci panel, a działa tylko hasło tymczasowe", async ({ page, browser, request }) => {
  const konto = await zalozKonto({ prefiks: "e2e-w93-reset", rola: "warehouse" });
  const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  try {
    const drugie = await ctx.newPage();
    await zaloguj(drugie, konto);

    await zaloguj(page, KONTA.admin);
    await otworzWidok(page, "admin.uzytkownicy");
    const wiersz = page.getByRole("table").getByRole("row").filter({ hasText: wzorzecDoslowny(konto.email) });
    await wiersz.getByRole("button", { name: "Resetuj" }).click();
    const okno = page.getByRole("dialog", { name: "Resetuj Hasło" });
    await expect(okno.getByText(konto.email, { exact: true })).toBeVisible();
    const pole = okno.getByLabel("Hasło tymczasowe");
    await okno.getByRole("button", { name: "Wygeneruj" }).click();
    await expect(pole).toHaveValue(/^[A-Za-z0-9]{12}$/);
    const haslo = await pole.inputValue();
    await okno.getByRole("button", { name: "Zapisz" }).click();
    await expect(okno.getByText(SUKCES, { exact: true })).toBeVisible();
    await expect(pole).toHaveValue(haslo);
    await okno.getByRole("button", { name: "Zamknij" }).click();
    await expect(okno).toBeHidden();

    // Drugie urządzenie ma jeszcze ważny token, ale baza odmawia mu danych, więc panel się nie otwiera.
    await drugie.reload();
    await drugie.waitForURL((url) => url.pathname !== konto.panel);
    await expect(drugie.locator("[data-uklad]")).toHaveCount(0);

    const klucz = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
    const loguj = (password: string) =>
      request.post(`${process.env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        headers: { apikey: klucz },
        data: { email: konto.email, password },
      });
    expect((await loguj(HASLO_TESTOWE)).status()).toBe(400);
    const logowanie = await loguj(haslo);
    expect(logowanie.status()).toBe(200);
    const { access_token } = await logowanie.json();
    const stan = await request.post(`${process.env.SUPABASE_URL}/rest/v1/rpc/stan_mojego_hasla`, {
      headers: { apikey: klucz, Authorization: `Bearer ${access_token}` },
      data: {},
    });
    expect(await stan.json()).toEqual([{ haslo_tymczasowe: true, token_aktualny: true }]);
  } finally {
    await ctx.close();
    await usunKonto(konto.id);
  }
});
