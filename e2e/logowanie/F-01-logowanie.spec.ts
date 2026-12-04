import { expect, test, type APIRequestContext } from "@playwright/test";
import { KONTA, wypelnijLogowanie, zaloguj } from "../fikstury/konta";

// F-01 (docs/00-analiza/funkcje/F-01.md), kryteria K1–K5 z „Zachowania do zachowania”; issue #8.

/**
 * Adresy e-mail kont w lokalnym Auth, odczytane kluczem service_role (Auth admin API).
 * Klucz i adres daje job CI e2e z `supabase status` (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
 * klucz zostaje w procesie testów, nie trafia do przeglądarki.
 */
async function emaileKontAuth(request: APIRequestContext): Promise<string[]> {
  const url = process.env.SUPABASE_URL;
  const klucz = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !klucz) {
    throw new Error("Brak SUPABASE_URL albo SUPABASE_SERVICE_ROLE_KEY (lokalny Supabase, job CI e2e)");
  }
  const odpowiedz = await request.get(`${url}/auth/v1/admin/users?page=1&per_page=1000`, {
    headers: { apikey: klucz, Authorization: `Bearer ${klucz}` },
  });
  expect(odpowiedz.status(), "Auth admin API (service_role) odpowiada 200").toBe(200);
  const dane = (await odpowiedz.json()) as { users: { email?: string }[] };
  return dane.users.map((u) => (u.email ?? "").toLowerCase());
}

test.describe("F-01: logowanie i oczekiwanie na rolę", () => {
  test("F-01/K1: pos_leader po zalogowaniu poprawnymi danymi trafia na /pos", async ({ page }) => {
    await zaloguj(page, KONTA.pos_leader);

    expect(new URL(page.url()).pathname).toBe("/pos");
  });

  test("F-01/K2: konto bez roli wchodzące na trasę chronioną trafia na /oczekiwanie", async ({ page }) => {
    await zaloguj(page, KONTA.bez_roli);

    await page.goto("/production");

    await page.waitForURL((url) => url.pathname === "/oczekiwanie");
    await expect(page.getByText("Oczekiwanie na nadanie roli")).toBeVisible();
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

  test("F-01/K5: rejestracja z hasłem krótszym niż 6 znaków daje komunikat i konto nie powstaje", async ({
    page,
    request,
  }) => {
    const email = `rejestracja-k5-${Date.now()}@example.test`;
    await page.goto("/login");
    await page.getByRole("button", { name: "Zarejestruj się" }).click();

    await page.getByLabel("Imię i Nazwisko").fill("Seed Rejestracja");
    await page.getByLabel("Adres Email").fill(email);
    await page.getByLabel("Hasło", { exact: true }).fill("12345");
    await page.getByLabel("Powtórz Hasło").fill("12345");
    await page.getByRole("button", { name: "ZAREJESTRUJ SIĘ" }).click();

    await expect(page.getByText("Hasło musi mieć minimum 6 znaków")).toBeVisible();

    const emaile = await emaileKontAuth(request);
    // Kontrola odczytu: konto z seeda jest widoczne, więc brak nowego konta nie wynika z pustej listy.
    expect(emaile).toContain(KONTA.admin.email);
    expect(emaile).not.toContain(email);
  });
});
