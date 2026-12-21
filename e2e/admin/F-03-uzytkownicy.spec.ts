import { expect, test, type Page } from "@playwright/test";
import { otworzPanelAdmina } from "./nawigacja";
import { KONTA, zaloguj } from "../fikstury/konta";
import {
  aktualizuj,
  pobierz,
  przywrocRole,
  UZYTKOWNICY_SEEDA,
  usunKonto,
  wzorzecDoslowny,
  zalozKonto,
  zostawJedynegoAdmina,
  type RolaUzytkownika,
} from "../fikstury/dane-admin";

// F-03 (docs/00-analiza/funkcje/F-03.md): użytkownicy i role, kryteria K1–K4 z „Zachowania do
// zachowania” (K5, wywołanie edge function bez tokenu, poza zakresem E2E); issue #12.
// Kod: src/components/admin/UsersList.tsx (lista z edge function admin-users),
// supabase/functions/admin-users/index.ts, src/pages/PendingApproval.tsx („SPRAWDŹ STATUS”).

/** Tabela użytkowników (widok desktop; karty mobilne są ukryte przy viewport Desktop Chrome/Safari). */
function tabela(page: Page) {
  return page.getByRole("table");
}

/** Wiersz użytkownika po e-mailu. */
function wierszUzytkownika(page: Page, email: string) {
  return tabela(page).getByRole("row").filter({ hasText: wzorzecDoslowny(email) });
}

/** Odpowiedź edge function admin-users dla danej akcji. */
function odpowiedzAdminUsers(page: Page, akcja: string) {
  return page.waitForResponse(
    (r) => r.url().includes("/functions/v1/admin-users") && (r.request().postData() ?? "").includes(`"${akcja}"`),
  );
}

async function rolaWBazie(userId: string): Promise<string | null> {
  const [wiersz] = await pobierz<{ role: string }>("user_roles", `select=role&user_id=eq.${userId}`);
  return wiersz?.role ?? null;
}

test.describe("F-03: użytkownicy i role", () => {
  test("F-03/K1: użytkownik bez roli jest na początku listy z plakietką „Brak roli”", async ({ page }) => {
    // Konto bez roli z seeda (bez-roli@example.test); tylko odczyt.
    await otworzPanelAdmina(page, "Użytkownicy");

    const wiersze = tabela(page).locator("tbody").getByRole("row");
    await expect(wierszUzytkownika(page, KONTA.bez_roli.email)).toBeVisible();
    await expect(wierszUzytkownika(page, KONTA.bez_roli.email).getByText("Brak roli", { exact: true })).toBeVisible();
    await expect(wiersze.first().getByText("Brak roli", { exact: true })).toBeVisible();

    // Wszystkie wiersze bez roli są przed wierszami z rolą, a konto bez roli jest w tej grupie.
    const teksty = await wiersze.allTextContents();
    const indeksKonta = teksty.findIndex((t) => t.includes(KONTA.bez_roli.email));
    const pierwszyZRola = teksty.findIndex((t) => !t.includes("Brak roli"));
    expect(indeksKonta).toBeGreaterThanOrEqual(0);
    expect(pierwszyZRola).toBeGreaterThan(indeksKonta);
    expect(teksty.slice(pierwszyZRola).some((t) => t.includes("Brak roli"))).toBe(false);
  });

  test("F-03/K2: rola „PUNKT SPRZEDAŻY” zapisuje pos_leader, a użytkownik po „SPRAWDŹ STATUS” trafia na /pos", async ({
    page,
    browser,
  }) => {
    const konto = await zalozKonto({ prefiks: "e2e-f03-k2", rola: null });
    const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    try {
      await otworzPanelAdmina(page, "Użytkownicy");

      // Użytkownik bez roli czeka na /oczekiwanie (drugi kontekst, zanim admin nada rolę).
      const p = await ctx.newPage();
      await zaloguj(p, konto);

      const wiersz = wierszUzytkownika(page, konto.email);
      await expect(wiersz.getByText("Brak roli", { exact: true })).toBeVisible();
      await wiersz.getByRole("combobox").click();
      await page.getByRole("option", { name: "PUNKT SPRZEDAŻY", exact: true }).click();
      // #181: okno „Czy na pewno?” przed zapisem roli.
      await page.getByRole("alertdialog", { name: "Przypisać rolę użytkownikowi?" }).getByRole("button", { name: "Przypisz rolę" }).click();

      await expect(page.getByText("Rola przypisana", { exact: true })).toBeVisible();
      await expect.poll(() => rolaWBazie(konto.id)).toBe("pos_leader");

      await p.getByRole("button", { name: "SPRAWDŹ STATUS" }).click();
      await p.waitForURL((url) => url.pathname === "/pos");
      await expect(p.locator("header").getByText("PUNKT SPRZEDAŻY", { exact: true })).toBeVisible();
    } finally {
      await ctx.close();
      await usunKonto(konto.id);
    }
  });

  test("F-03/K3: próba usunięcia własnego konta daje „Nie możesz usunąć swojego konta” (B-301)", async ({ page }) => {
    await otworzPanelAdmina(page, "Użytkownicy");

    const wiersz = wierszUzytkownika(page, KONTA.admin.email);
    // Przyciski wiersza: „Resetuj” i kosz (sama ikona), w tej kolejności.
    await wiersz.getByRole("button").last().click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByText("Czy na pewno chcesz usunąć użytkownika?")).toBeVisible();

    const odpowiedz = odpowiedzAdminUsers(page, "delete_user");
    await dialog.getByRole("button", { name: "Usuń", exact: true }).click();
    // Serwer odmawia (400) i konto zostaje; to sprawdzamy przed komunikatem w UI.
    expect((await odpowiedz).status()).toBe(400);
    expect(await rolaWBazie(UZYTKOWNICY_SEEDA.admin)).toBe("admin");

    // exact: treść toastu; kopia dla czytnika ekranu („Notification Błąd…”, aria-live) ma dłuższy tekst.
    await expect(page.getByText("Nie możesz usunąć swojego konta", { exact: true })).toBeVisible();
  });

  test("F-03/K4: zmiana roli jedynego administratora daje „Nie można usunąć ostatniego administratora” (B-301)", async ({
    page,
  }) => {
    // Given: admin z seeda jest jedynym kontem z rolą admin (od N17, W-89/K5, licznik ostatniego
    // administratora liczy tylko admin). Role admin innych kont (seed, w tym dawne konto prezesa, i konta
    // techniczne z migracji) odbieramy na czas testu i przywracamy w finally.
    let odebrane: RolaUzytkownika[] = [];
    try {
      odebrane = await zostawJedynegoAdmina(UZYTKOWNICY_SEEDA.admin);
      await otworzPanelAdmina(page, "Użytkownicy");

      const wiersz = wierszUzytkownika(page, KONTA.admin.email);
      await wiersz.getByRole("combobox").click();
      const odpowiedz = odpowiedzAdminUsers(page, "update_role");
      await page.getByRole("option", { name: "MAGAZYN", exact: true }).click();
      // #181: okno „Czy na pewno?” przed zapisem roli.
      await page.getByRole("alertdialog", { name: "Zmienić rolę użytkownika?" }).getByRole("button", { name: "Zmień rolę" }).click();
      // Serwer odmawia (400) i rola zostaje; to sprawdzamy przed komunikatem w UI.
      expect((await odpowiedz).status()).toBe(400);
      expect(await rolaWBazie(UZYTKOWNICY_SEEDA.admin)).toBe("admin");

      await expect(page.getByText("Nie można usunąć ostatniego administratora", { exact: true })).toBeVisible();
    } finally {
      await aktualizuj("user_roles", `user_id=eq.${UZYTKOWNICY_SEEDA.admin}`, { role: "admin" });
      await przywrocRole(odebrane);
    }
  });
});
