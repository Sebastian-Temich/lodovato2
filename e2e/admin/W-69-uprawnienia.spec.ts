import { expect, test, type Browser, type Page } from "@playwright/test";
import { KONTA, zaloguj, type Konto } from "../fikstury/konta";
import { aktualizuj, pobierz } from "../fikstury/dane-admin";
import { otworzWidok } from "../wspolne/menu";

// W-69/K3, K4 i stany „brak dostępu” (issue #125, T35; scenariusz O-7; ADR-031 pkt 5): administrator
// wchodzi od /admin → System → „Uprawnienia”, przełącza pole i zapisuje; konto roli po odświeżeniu nie ma
// wyłączonej pozycji w menu, a link do niej kończy się na pierwszym dostępnym widoku. Matryca wraca do
// wartości startowych (wszystkie pary włączone, R5) przed i po każdym teście, kluczem service_role
// (e2e/fikstury/dane-admin.ts); historia zmian zostaje (tylko do dopisywania).

const OPIS_UPRAWNIEN = "Kto widzi które widoki aplikacji. Nie zmienia dostępu do danych w bazie.";

/** Wartości startowe matrycy (R5): każde wyłączone pole z powrotem włączone. */
async function przywrocMatryce(): Promise<void> {
  await aktualizuj("uprawnienia_widokow", "dozwolony=eq.false", { dozwolony: true });
  const wylaczone = await pobierz("uprawnienia_widokow", "select=widok&dozwolony=eq.false");
  expect(wylaczone, "matryca startowa: brak wyłączonych pól").toEqual([]);
}

test.use({ viewport: { width: 1280, height: 800 } });

test.beforeEach(przywrocMatryce);
test.afterEach(przywrocMatryce);

/** Administrator od logowania otwiera „Uprawnienia” z menu (System → „Uprawnienia”). */
async function otworzUprawnienia(page: Page): Promise<void> {
  await zaloguj(page, KONTA.admin);
  await otworzWidok(page, "admin.uprawnienia");
  await expect(page).toHaveURL(/\/admin\?widok=uprawnienia$/);
  const region = page.getByRole("region", { name: "Uprawnienia", exact: true });
  await expect(region.getByRole("heading", { level: 1, name: "Uprawnienia" })).toBeVisible();
  await expect(region.getByText(OPIS_UPRAWNIEN, { exact: true })).toBeVisible();
  const tabela = page.getByRole("table", { name: "Matryca uprawnień do widoków" });
  await expect(tabela).toBeVisible();
  // W-82/K5 (T58, ADR-037 pkt 3): „Instrukcja” jest poza matrycą, bez wiersza i bez przełączników.
  await expect(tabela.getByText("Instrukcja")).toHaveCount(0);
  await expect(page.getByRole("switch", { name: /widok Instrukcja$/ })).toHaveCount(0);
}

/** Wyłącza pole o nazwie „Rola X, widok Y” i zapisuje zmianę. */
async function wylaczIZapisz(page: Page, pole: string): Promise<void> {
  const przelacznik = page.getByRole("switch", { name: pole, exact: true });
  await expect(przelacznik).toBeChecked();
  await przelacznik.click();
  await expect(przelacznik).not.toBeChecked();
  await expect(page.getByText("Niezapisane zmiany: 1", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  await expect(page.getByText("Uprawnienia zapisane", { exact: true })).toBeVisible();
  await expect(page.getByText("Niezapisane zmiany: 1", { exact: true })).toHaveCount(0);
}

/** Osobna sesja konta roli (inna przeglądarka niż administrator). */
async function sesja(browser: Browser, konto: Konto): Promise<Page> {
  const kontekst = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const strona = await kontekst.newPage();
  await zaloguj(strona, konto);
  return strona;
}

test.describe("W-69: ekran Uprawnienia i egzekwowanie matrycy (O-7)", () => {
  test("W-69/K3: Magazyn bez „Straty” w menu po odświeżeniu; /warehouse?widok=straty kończy się na Stanie magazynu", async ({
    page,
    browser,
  }) => {
    test.setTimeout(90_000);
    await otworzUprawnienia(page);
    await wylaczIZapisz(page, "Rola Magazyn, widok Straty");

    const magazyn = await sesja(browser, KONTA.warehouse);
    try {
      await magazyn.reload();
      await expect(magazyn.locator('[data-widok="magazyn.stan"]')).toBeVisible();
      await expect(magazyn.locator('[data-widok="magazyn.straty"]')).toHaveCount(0);
      await expect(magazyn.locator('[data-widok="magazyn.zwroty"]')).toBeVisible();
      // T58 (W-82): „Instrukcja” zostaje ostatnią pozycją menu niezależnie od matrycy.
      await expect(magazyn.locator("[data-widok]").last()).toHaveAttribute("data-widok", "magazyn.instrukcja");

      await magazyn.goto("/warehouse?widok=straty");
      await expect(magazyn).toHaveURL(/\/warehouse\?widok=stan$/);
      await expect(magazyn.getByRole("heading", { level: 1, name: "Stan magazynu" })).toBeVisible();
      await expect(magazyn.getByRole("heading", { level: 1, name: "Straty" })).toHaveCount(0);
    } finally {
      await magazyn.context().close();
    }
  });

  // N17 (issue #242, W-89/K4): kolumny dawnej roli prezesa nie ma, pozostałe kolumny zapisują jak dotąd.
  // Zastępuje test „W-69/K4” dla Prezesa: ten sam przebieg na kolumnie Kierowcy.
  test("W-89/K4: bez kolumny „Prezes”; po wyłączeniu Kierowcy „Auto” kierowca nie widzi tej pozycji", async ({
    page,
    browser,
  }) => {
    test.setTimeout(90_000);
    await otworzUprawnienia(page);
    const tabela = page.getByRole("table", { name: "Matryca uprawnień do widoków" });
    await expect(tabela.locator("thead").getByRole("columnheader")).toHaveText([
      "Widok", "Produkcja", "Magazyn", "Logistyka", "Kierowca", "Punkt sprzedaży", "Klient B2B",
    ]);
    await expect(page.getByRole("switch", { name: /^Rola Prezes,/ })).toHaveCount(0);
    await wylaczIZapisz(page, "Rola Kierowca, widok Auto");

    const kierowca = await sesja(browser, KONTA.driver);
    try {
      await expect(kierowca.locator('[data-widok="logistyka.trasy"]').first()).toBeAttached();
      await expect(kierowca.locator('[data-widok="logistyka.auto"]')).toHaveCount(0);

      await kierowca.goto("/logistics?widok=auto");
      await expect(kierowca).not.toHaveURL(/[?&]widok=auto(&|$)/);
    } finally {
      await kierowca.context().close();
    }
  });

  test("brak dostępu: Logistyka nie ma pozycji „Uprawnienia”, a /admin?widok=uprawnienia kończy się w panelu logistyki", async ({
    page,
  }) => {
    await zaloguj(page, KONTA.logistics);
    await expect(page.locator('[data-widok="admin.uprawnienia"]')).toHaveCount(0);

    await page.goto("/admin?widok=uprawnienia");
    await expect(page).toHaveURL(/\/logistics(\?|$)/);
    await expect(page.getByText(OPIS_UPRAWNIEN, { exact: true })).toHaveCount(0);
    await expect(page.getByRole("table", { name: "Matryca uprawnień do widoków" })).toHaveCount(0);
  });
});
