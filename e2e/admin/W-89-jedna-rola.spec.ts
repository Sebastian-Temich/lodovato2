import { expect, test, type Page } from "@playwright/test";
import { KONTA, zaloguj, type Konto } from "../fikstury/konta";
import { wzorzecDoslowny } from "../fikstury/dane-admin";
import { otworzWidok } from "../wspolne/menu";

// W-89/K2 (issue #242, T69; ADR-041 pkt 1, 5): jedna rola administratora. Oba konta administratora z
// seeda, w tym dawne konto prezesa (prezes@example.test, po migracji N17 z rolą admin), logują się, trafiają
// na /admin, otwierają „Uprawnienia” z menu (/admin?widok=uprawnienia) i w „Użytkownikach” widzą oba konta
// z rolą „ADMINISTRATOR”; lista ról do wyboru nie ma dawnej roli prezesa (W-89/K3). Test tylko czyta.

const OPIS_UPRAWNIEN = "Kto widzi które widoki aplikacji. Nie zmienia dostępu do danych w bazie.";
const KONTA_ADMINISTRATORA = [KONTA.admin, KONTA.drugi_admin] as const;

test.use({ viewport: { width: 1280, height: 800 } });

/** Wiersz tabeli „Użytkownicy” po e-mailu (widok desktop). */
function wierszUzytkownika(page: Page, email: string) {
  return page.getByRole("table").getByRole("row").filter({ hasText: wzorzecDoslowny(email) });
}

test.describe("W-89/K2: każde konto administratora ma pełny panel /admin", () => {
  for (const konto of KONTA_ADMINISTRATORA) {
    test(`${konto.email}: /admin z „Uprawnieniami”, a „Użytkownicy” pokazują oba konta jako ADMINISTRATOR`, async ({
      page,
    }) => {
      await zaloguj(page, konto as Konto);
      await expect(page).toHaveURL(/\/admin(\?|$)/);
      await expect(page.locator("header").getByText("ADMINISTRATOR", { exact: true })).toBeVisible();

      await otworzWidok(page, "admin.uprawnienia");
      await expect(page).toHaveURL(/\/admin\?widok=uprawnienia$/);
      const uprawnienia = page.getByRole("region", { name: "Uprawnienia", exact: true });
      await expect(uprawnienia.getByText(OPIS_UPRAWNIEN, { exact: true })).toBeVisible();
      await expect(page.getByRole("table", { name: "Matryca uprawnień do widoków" })).toBeVisible();

      await otworzWidok(page, "admin.uzytkownicy");
      await expect(page).toHaveURL(/\/admin\?widok=uzytkownicy$/);
      for (const inne of KONTA_ADMINISTRATORA) {
        const wiersz = wierszUzytkownika(page, inne.email);
        await expect(wiersz).toBeVisible();
        await expect(wiersz.getByRole("combobox")).toHaveText("ADMINISTRATOR");
      }

      // W-89/K3: lista ról do wyboru bez dawnej roli prezesa (kliknięcie tylko otwiera listę, bez zapisu).
      await wierszUzytkownika(page, KONTA.warehouse.email).getByRole("combobox").click();
      const opcje = page.getByRole("option");
      await expect(opcje.first()).toBeVisible();
      await expect(opcje).toHaveText([
        "ADMINISTRATOR",
        "PRODUKCJA",
        "MAGAZYN",
        "KIEROWCA",
        "PUNKT SPRZEDAŻY",
        "KLIENT B2B",
        "LOGISTYKA",
      ]);
      await page.keyboard.press("Escape");
      await expect(opcje).toHaveCount(0);
    });
  }
});
