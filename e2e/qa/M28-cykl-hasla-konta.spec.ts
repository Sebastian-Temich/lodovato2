import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { HASLO_TESTOWE, KONTA, wypelnijLogowanie, zaloguj } from "../fikstury/konta";
import { pobierz, unikalny, usunKonto, wzorzecDoslowny, zalozKonto } from "../fikstury/dane-admin";
import { otworzWidok } from "../wspolne/menu";

// QA M28 (N18, W-92–W-96; scenariusze O-1–O-4, O-7, O-8 planu): przepływy przez kilka funkcji N18 naraz.
// Testy zadań sprawdzają każdą funkcję osobno; tu wynik jednej funkcji jest wejściem następnej:
//  1. „Dodaj użytkownika” z „Wygeneruj” → logowanie hasłem tymczasowym → „Ustaw własne hasło” → panel →
//     drugie urządzenie → „Zmień hasło” → drugie urządzenie traci dostęp, działa tylko najnowsze hasło.
//  2. „Zapomniałeś hasła?” → administrator „Resetuj” → logowanie hasłem tymczasowym → własne hasło → panel;
//     hasło sprzed resetu i hasło tymczasowe przestają działać.
// Konta zakłada test (unikalny adres @example.test) i usuwa je na końcu; konta seeda tylko czyta.

test.use({ viewport: { width: 1280, height: 800 } });

const ZASADA = "Hasło musi mieć co najmniej 8 znaków, literę i cyfrę";

async function nowyKontekst(browser: Browser) {
  return browser.newContext({ baseURL: test.info().project.use.baseURL, viewport: { width: 1280, height: 800 } });
}

/** Status logowania hasłem przez Auth lokalnego Supabase (200 albo 400). */
async function statusLogowania(request: APIRequestContext, email: string, haslo: string): Promise<number> {
  const odpowiedz = await request.post(`${process.env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "" },
    data: { email, password: haslo },
  });
  return odpowiedz.status();
}

async function widziUstawHaslo(page: Page): Promise<void> {
  await page.waitForURL((url) => url.pathname === "/ustaw-haslo");
  await expect(page.getByRole("heading", { name: "Ustaw własne hasło" })).toBeVisible();
  await expect(page.locator("[data-uklad]")).toHaveCount(0);
}

async function ustawHaslo(page: Page, haslo: string): Promise<void> {
  await page.getByLabel("Nowe hasło", { exact: true }).fill(haslo);
  await page.getByLabel("Powtórz nowe hasło", { exact: true }).fill(haslo);
  await page.getByRole("button", { name: "Ustaw hasło", exact: true }).click();
}

async function widziPanel(page: Page, panel: string, etykieta: string): Promise<void> {
  await page.waitForURL((url) => url.pathname === panel);
  await expect(page.locator("header").getByText(etykieta, { exact: true })).toBeVisible();
}

test.describe("QA M28: hasła i konta w jednym przepływie", () => {
  test("O-1, O-2, O-3, O-7: konto klienta B2B od „Dodaj użytkownika” przez własne hasło do „Zmień hasło” z drugim urządzeniem", async ({
    page,
    browser,
    request,
  }) => {
    test.setTimeout(120_000);
    const imie = unikalny("QA M28 B2B");
    const email = `${imie.toLowerCase().replace(/\s+/g, "-")}@example.test`;
    const wlasne = `wlasne-${Date.now().toString(36)}-1`;
    const najnowsze = `najnowsze-${Date.now().toString(36)}-2`;
    const pracownik = await nowyKontekst(browser);
    const drugie = await nowyKontekst(browser);
    try {
      // O-1: ekran logowania bez rejestracji.
      await page.goto("/login");
      await expect(page.getByRole("button", { name: "ZALOGUJ SIĘ" })).toBeVisible();
      await expect(page.getByText("Zarejestruj się")).toHaveCount(0);

      // O-2: administrator zakłada konto; słabe hasło zatrzymuje okno, „Wygeneruj” daje hasło tymczasowe.
      await zaloguj(page, KONTA.admin);
      await otworzWidok(page, "admin.uzytkownicy");
      await page.getByRole("button", { name: "DODAJ UŻYTKOWNIKA" }).click();
      const okno = page.getByRole("dialog", { name: "Nowy Użytkownik" });
      await okno.getByLabel("Email").fill(email);
      await okno.getByLabel("Imię i nazwisko").fill(imie);
      await okno.getByRole("combobox").click();
      await page.getByRole("option", { name: "KLIENT B2B", exact: true }).click();
      const pole = okno.getByLabel("Hasło tymczasowe");
      await pole.fill("bezcyfry");
      await okno.getByRole("button", { name: "Dodaj", exact: true }).click();
      await expect(okno.getByText(ZASADA, { exact: true })).toBeVisible();
      await okno.getByRole("button", { name: "Wygeneruj" }).click();
      await expect(pole).toHaveValue(/^[A-Za-z0-9]{12}$/);
      const tymczasowe = await pole.inputValue();
      await okno.getByRole("button", { name: "Dodaj", exact: true }).click();
      await expect(page.getByText("Użytkownik dodany", { exact: true })).toBeVisible();
      const wiersz = page.getByRole("table").getByRole("row").filter({ hasText: wzorzecDoslowny(email) });
      await expect(wiersz.getByRole("combobox")).toHaveText("KLIENT B2B");

      // O-3: pierwsze logowanie prowadzi tylko na „Ustaw własne hasło”, także po wpisaniu adresu panelu.
      const strona = await pracownik.newPage();
      await wypelnijLogowanie(strona, email, tymczasowe);
      await widziUstawHaslo(strona);
      await strona.goto("/b2b");
      await widziUstawHaslo(strona);
      await ustawHaslo(strona, wlasne);
      await widziPanel(strona, "/b2b", "KLIENT B2B");
      await expect(strona.getByText("Hasło ustawione")).toBeVisible();
      expect(await statusLogowania(request, email, tymczasowe)).toBe(400);

      // Drugie urządzenie loguje się własnym hasłem prosto do panelu.
      const inne = await drugie.newPage();
      await wypelnijLogowanie(inne, email, wlasne);
      await widziPanel(inne, "/b2b", "KLIENT B2B");

      // O-7: „Zmień hasło” na pierwszym urządzeniu; to urządzenie zostaje w panelu, drugie traci dostęp.
      await strona.getByRole("button", { name: "Zmień hasło", exact: true }).click();
      const zmiana = strona.getByRole("dialog", { name: "Zmień hasło" });
      await zmiana.getByLabel("Obecne hasło", { exact: true }).fill(wlasne);
      await zmiana.getByLabel("Nowe hasło", { exact: true }).fill(najnowsze);
      await zmiana.getByLabel("Powtórz nowe hasło", { exact: true }).fill(najnowsze);
      await zmiana.getByRole("button", { name: "Zmień hasło", exact: true }).click();
      await expect(strona.getByText("Hasło zmienione", { exact: true })).toBeVisible();
      await strona.reload();
      await widziPanel(strona, "/b2b", "KLIENT B2B");

      await inne.reload();
      await inne.waitForURL((url) => url.pathname !== "/b2b");
      await expect(inne.locator("[data-uklad]")).toHaveCount(0);

      expect(await statusLogowania(request, email, wlasne)).toBe(400);
      await wypelnijLogowanie(inne, email, najnowsze);
      await widziPanel(inne, "/b2b", "KLIENT B2B");
    } finally {
      await pracownik.close();
      await drugie.close();
      const [profil] = await pobierz<{ user_id: string }>("profiles", `select=user_id&email=eq.${encodeURIComponent(email)}`);
      if (profil) await usunKonto(profil.user_id);
    }
  });

  test("O-8, O-4: „Zapomniałeś hasła?”, „Resetuj” administratora, hasło tymczasowe i własne hasło; stare hasła nie działają", async ({
    page,
    browser,
    request,
  }) => {
    test.setTimeout(120_000);
    const konto = await zalozKonto({ prefiks: "qa-m28-reset", rola: "logistics" });
    const pracownik = await nowyKontekst(browser);
    try {
      // O-8: pracownik nie pamięta hasła; ekran informuje o administratorze i nie wysyła nic do Auth.
      const strona = await pracownik.newPage();
      const zadaniaAuth: string[] = [];
      strona.on("request", (z) => {
        const { pathname } = new URL(z.url());
        if (pathname.startsWith("/auth/v1/")) zadaniaAuth.push(pathname);
      });
      await strona.goto("/login");
      await strona.getByRole("button", { name: "Zapomniałeś hasła?" }).click();
      await expect(strona.getByText(/^Hasło ustawi Ci administrator\./)).toBeVisible();
      await expect(strona.locator("input")).toHaveCount(0);
      await strona.getByRole("button", { name: "Wróć do logowania" }).click();
      await expect(strona.getByLabel("Adres Email")).toBeVisible();
      expect(zadaniaAuth).toEqual([]);

      // O-4: administrator nadaje hasło tymczasowe przez „Resetuj”.
      await zaloguj(page, KONTA.admin);
      await otworzWidok(page, "admin.uzytkownicy");
      const wiersz = page.getByRole("table").getByRole("row").filter({ hasText: wzorzecDoslowny(konto.email) });
      await wiersz.getByRole("button", { name: "Resetuj" }).click();
      const okno = page.getByRole("dialog", { name: "Resetuj Hasło" });
      await okno.getByRole("button", { name: "Wygeneruj" }).click();
      const pole = okno.getByLabel("Hasło tymczasowe");
      await expect(pole).toHaveValue(/^[A-Za-z0-9]{12}$/);
      const tymczasowe = await pole.inputValue();
      await okno.getByRole("button", { name: "Zapisz" }).click();
      await expect(okno.getByText(/^Hasło tymczasowe nadane\./)).toBeVisible();
      await okno.getByRole("button", { name: "Zamknij" }).click();

      // Pracownik loguje się hasłem tymczasowym, ustawia własne i trafia do panelu swojej roli.
      await wypelnijLogowanie(strona, konto.email, tymczasowe);
      await widziUstawHaslo(strona);
      const wlasne = `wlasne-${konto.id.slice(0, 8)}-7`;
      await ustawHaslo(strona, wlasne);
      await widziPanel(strona, konto.panel, konto.etykieta!);

      // Hasło sprzed resetu i hasło tymczasowe nie działają; działa tylko własne.
      expect(await statusLogowania(request, konto.email, HASLO_TESTOWE)).toBe(400);
      expect(await statusLogowania(request, konto.email, tymczasowe)).toBe(400);
      expect(await statusLogowania(request, konto.email, wlasne)).toBe(200);
    } finally {
      await pracownik.close();
      await usunKonto(konto.id);
    }
  });
});
