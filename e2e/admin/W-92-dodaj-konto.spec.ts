import { expect, test } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import { pobierz, unikalny, usunKonto, wzorzecDoslowny } from "../fikstury/dane-admin";
import { otworzWidok } from "../wspolne/menu";

// W-92/K3, K4 i W-96 (issue #261, T76): administrator zakłada konto w „Użytkownikach” z hasłem z „Wygeneruj”.
// Stan hasła jest w schemacie private, więc czytamy go jak aplikacja: logowaniem nowego konta i RPC
// stan_mojego_hasla (Auth i PostgREST lokalnego Supabase).

const ZASADA = "Hasło musi mieć co najmniej 8 znaków, literę i cyfrę";

test.use({ viewport: { width: 1280, height: 800 } });

test("W-92/K3: „Dodaj użytkownika” zakłada konto z rolą i wygenerowanym hasłem tymczasowym", async ({ page, request }) => {
  const imie = unikalny("E2E W92");
  const email = `${imie.toLowerCase().replace(/\s+/g, "-")}@example.test`;
  try {
    await zaloguj(page, KONTA.admin);
    await otworzWidok(page, "admin.uzytkownicy");
    await page.getByRole("button", { name: "DODAJ UŻYTKOWNIKA" }).click();
    const okno = page.getByRole("dialog", { name: "Nowy Użytkownik" });
    const pole = okno.getByLabel("Hasło tymczasowe");
    await okno.getByLabel("Email").fill(email);
    await okno.getByLabel("Imię i nazwisko").fill(imie);
    await okno.getByRole("combobox").click();
    await page.getByRole("option", { name: "MAGAZYN", exact: true }).click();

    // W-96: słabe hasło zatrzymuje okno.
    await pole.fill("abcdefgh");
    await okno.getByRole("button", { name: "Dodaj", exact: true }).click();
    await expect(okno.getByText(ZASADA, { exact: true })).toBeVisible();

    // W-92/K4: hasło z „Wygeneruj” jest widoczne w oknie.
    await okno.getByRole("button", { name: "Wygeneruj" }).click();
    await expect(pole).toHaveValue(/^[A-Za-z0-9]{12}$/);
    await expect(pole).toHaveAttribute("type", "text");
    const haslo = await pole.inputValue();
    await okno.getByRole("button", { name: "Dodaj", exact: true }).click();

    await expect(page.getByText("Użytkownik dodany", { exact: true })).toBeVisible();
    await expect(okno).toBeHidden();
    const wiersz = page.getByRole("table").getByRole("row").filter({ hasText: wzorzecDoslowny(email) });
    await expect(wiersz.getByRole("combobox")).toHaveText("MAGAZYN");

    const klucz = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
    const logowanie = await request.post(`${process.env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      headers: { apikey: klucz },
      data: { email, password: haslo },
    });
    expect(logowanie.status()).toBe(200);
    const { access_token } = await logowanie.json();
    const stan = await request.post(`${process.env.SUPABASE_URL}/rest/v1/rpc/stan_mojego_hasla`, {
      headers: { apikey: klucz, Authorization: `Bearer ${access_token}` },
      data: {},
    });
    expect(await stan.json()).toEqual([{ haslo_tymczasowe: true, token_aktualny: true }]);
  } finally {
    const [profil] = await pobierz<{ user_id: string }>("profiles", `select=user_id&email=eq.${encodeURIComponent(email)}`);
    if (profil) await usunKonto(profil.user_id);
  }
});
