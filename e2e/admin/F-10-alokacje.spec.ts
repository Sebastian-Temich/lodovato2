import { expect, test, type Browser, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import {
  dostepnaIloscB2B,
  idSmaku,
  pobierz,
  usunKlientaB2BzDanymi,
  wstawAlokacjeKlienta,
  wstawZamowienieKlienta,
  zalozKonto,
  type KontoTestowe,
} from "../fikstury/dane-admin";
import { otworzPanelAdmina } from "./nawigacja";

// F-10 (docs/00-analiza/funkcje/F-10.md): alokacje smaków dla klientów hurtowych, kryteria K1–K3
// z „Zachowania do zachowania”; issue #12.
//
// Każdy test zakłada własnego klienta B2B (zalozKonto), więc alokacje klienta-b2b z seeda
// (Śmietanka 10/tydz., Pistacja 4/mies.) zostają nietknięte. Część admina: zakładka „Alokacje”;
// skutek u klienta: zakładka „Katalog” na /b2b w osobnym kontekście przeglądarki.

/** Loguje klienta testowego w nowym kontekście i otwiera zakładkę „Katalog” na /b2b. */
async function otworzKatalogKlienta(browser: Browser, klient: KontoTestowe): Promise<{ strona: Page; zamknij: () => Promise<void> }> {
  const kontekst = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const strona = await kontekst.newPage();
  await zaloguj(strona, klient);
  const katalog = strona.getByRole("tab", { name: "Katalog", exact: true });
  await katalog.click();
  await expect(katalog).toHaveAttribute("data-state", "active");
  return { strona, zamknij: () => kontekst.close() };
}

/** Karta smaku w katalogu klienta (Card z nagłówkiem h3 o nazwie smaku). */
function kartaSmaku(strona: Page, nazwa: string) {
  return strona
    .getByRole("tabpanel")
    .locator("div.rounded-lg.border-2")
    .filter({ has: strona.getByRole("heading", { name: nazwa, exact: true }) });
}

/** Wiersz tabeli alokacji w panelu admina dla klienta o danej nazwie. */
function wierszeAlokacji(page: Page, klient: KontoTestowe) {
  return page.getByRole("row").filter({ hasText: klient.imie });
}

test.describe("F-10: alokacje smaków dla klientów hurtowych", () => {
  test("F-10/K1: alokacja 10 kuwet na tydzień i zamówione 4 – katalog pokazuje dostępne maksymalnie 6", async ({
    page,
    browser,
  }) => {
    const klient = await zalozKonto({ prefiks: "e2e-f10-k1", rola: "b2b_client" });
    try {
      const smietanka = await idSmaku("smietanka");
      await wstawZamowienieKlienta({
        klientId: klient.id,
        status: "delivered",
        pozycje: [{ smakId: smietanka, ilosc: 4 }],
        notatka: "E2E F-10/K1: zamówione 4 kuwety w tym tygodniu",
      });

      await otworzPanelAdmina(page, "Alokacje");
      await page.getByRole("button", { name: "Dodaj", exact: true }).click();
      const okno = page.getByRole("dialog", { name: "Dodaj alokację" });
      await expect(okno).toBeVisible();
      await okno.getByRole("combobox").filter({ hasText: "Wybierz klienta" }).click();
      await page.getByRole("option", { name: `${klient.imie} (${klient.email})`, exact: true }).click();
      await okno.getByRole("combobox").filter({ hasText: "Wybierz smak" }).click();
      await page.getByRole("option", { name: "Śmietanka", exact: true }).click();
      await okno.getByPlaceholder("np. 10").fill("10");
      await okno.getByRole("combobox").filter({ hasText: "Tygodniowy" }).click();
      await page.getByRole("option", { name: "Tygodniowy", exact: true }).click();
      await okno.getByRole("button", { name: "Dodaj alokację" }).click();

      await expect(okno).toBeHidden();
      const wiersz = wierszeAlokacji(page, klient);
      await expect(wiersz).toHaveCount(1);
      await expect(wiersz).toContainText("Śmietanka");
      await expect(wiersz.getByRole("cell").nth(2)).toHaveText("10");
      await expect(wiersz).toContainText("Tydzień");
      await expect
        .poll(async () =>
          (await pobierz("b2b_allocations", `select=max_quantity,period&client_id=eq.${klient.id}`)).map(
            (a) => `${String(a.max_quantity)}/${String(a.period)}`,
          ),
        )
        .toEqual(["10/weekly"]);

      // Oczekiwane: limit 10 minus zamówione 4 w okresie, ale nie więcej niż dostępność mroźni.
      const oczekiwane = Math.min(10 - 4, await dostepnaIloscB2B(smietanka));
      expect(oczekiwane).toBeLessThanOrEqual(6);

      const { strona, zamknij } = await otworzKatalogKlienta(browser, klient);
      try {
        const karta = kartaSmaku(strona, "Śmietanka");
        await expect(karta).toHaveCount(1);
        await expect(karta.getByText(new RegExp(`^Limit:\\s*${oczekiwane}\\s*/\\s*10 kuwet`))).toBeVisible();
      } finally {
        await zamknij();
      }
    } finally {
      await usunKlientaB2BzDanymi(klient.id);
    }
  });

  // N10 (issue #91, W-50/K7, R3, R7; B-114): anulowane zamówienie nie zmniejsza limitu w katalogu.
  // Wejście od /b2b → zakładka „Katalog” (useB2BAllocations); oczekiwana wartość liczona jak w F-10/K1,
  // żeby wynik nie zależał od stanu mroźni.
  test("W-50/K7 (B-114): alokacja 10 kuwet na tydzień i anulowane 4 w tym tygodniu – katalog pokazuje dostępne bez odliczenia anulowanych", async ({
    browser,
  }) => {
    const klient = await zalozKonto({ prefiks: "e2e-w50-k7", rola: "b2b_client" });
    try {
      const smietanka = await idSmaku("smietanka");
      await wstawAlokacjeKlienta(klient.id, smietanka, 10, "weekly");
      await wstawZamowienieKlienta({
        klientId: klient.id,
        status: "cancelled",
        pozycje: [{ smakId: smietanka, ilosc: 4 }],
        notatka: "E2E W-50/K7: anulowane 4 kuwety w tym tygodniu",
      });

      // Oczekiwane: pełny limit 10 (anulowane się nie liczą), ale nie więcej niż dostępność mroźni.
      const oczekiwane = Math.min(10, await dostepnaIloscB2B(smietanka));

      const { strona, zamknij } = await otworzKatalogKlienta(browser, klient);
      try {
        await expect(strona).toHaveURL(/\/b2b/);
        const karta = kartaSmaku(strona, "Śmietanka");
        await expect(karta).toHaveCount(1);
        await expect(karta.getByText(new RegExp(`^Limit:\\s*${oczekiwane}\\s*/\\s*10 kuwet`))).toBeVisible();
      } finally {
        await zamknij();
      }
    } finally {
      await usunKlientaB2BzDanymi(klient.id);
    }
  });

  test("F-10/K2: klient z alokacjami tylko na 2 smaki widzi w katalogu tylko te 2 smaki", async ({
    page,
    browser,
  }) => {
    const klient = await zalozKonto({ prefiks: "e2e-f10-k2", rola: "b2b_client" });
    try {
      await wstawAlokacjeKlienta(klient.id, await idSmaku("czekolada"), 5, "weekly");
      await wstawAlokacjeKlienta(klient.id, await idSmaku("truskawka"), 3, "monthly");

      await otworzPanelAdmina(page, "Alokacje");
      const wiersze = wierszeAlokacji(page, klient);
      await expect(wiersze).toHaveCount(2);
      await expect(wiersze.filter({ hasText: "Czekolada" })).toContainText("Tydzień");
      await expect(wiersze.filter({ hasText: "Truskawka" })).toContainText("Miesiąc");

      const { strona, zamknij } = await otworzKatalogKlienta(browser, klient);
      try {
        const nazwySmakow = strona.getByRole("tabpanel").getByRole("heading", { level: 3 });
        await expect(nazwySmakow).toHaveCount(2);
        await expect(kartaSmaku(strona, "Czekolada")).toHaveCount(1);
        await expect(kartaSmaku(strona, "Truskawka")).toHaveCount(1);
        await expect(kartaSmaku(strona, "Śmietanka")).toHaveCount(0);
        await expect(kartaSmaku(strona, "Pistacja")).toHaveCount(0);
      } finally {
        await zamknij();
      }
    } finally {
      await usunKlientaB2BzDanymi(klient.id);
    }
  });

  test("F-10/K3: klient bez alokacji widzi w katalogu wszystkie aktywne smaki z flagą B2B", async ({
    page,
    browser,
  }) => {
    const klient = await zalozKonto({ prefiks: "e2e-f10-k3", rola: "b2b_client" });
    try {
      await otworzPanelAdmina(page, "Alokacje");
      // Klient jest na liście klientów B2B formularza, ale nie ma żadnej alokacji w tabeli.
      await page.getByRole("button", { name: "Dodaj", exact: true }).click();
      const okno = page.getByRole("dialog", { name: "Dodaj alokację" });
      await okno.getByRole("combobox").filter({ hasText: "Wybierz klienta" }).click();
      await expect(page.getByRole("option", { name: `${klient.imie} (${klient.email})`, exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await expect(okno).toBeHidden();
      await expect(page.getByText("Pule Dostępności (Alokacje)")).toBeVisible();
      await expect(wierszeAlokacji(page, klient)).toHaveCount(0);

      const smakiB2B = await pobierz<{ name: string }>(
        "flavors",
        "select=name&is_active=eq.true&is_b2b_available=eq.true",
      );
      expect(smakiB2B.length).toBeGreaterThan(0);
      const nieB2B = await pobierz<{ name: string }>("flavors", "select=name&is_b2b_available=eq.false");

      const { strona, zamknij } = await otworzKatalogKlienta(browser, klient);
      try {
        await expect(strona.getByRole("tabpanel").getByRole("heading", { level: 3 })).toHaveCount(smakiB2B.length);
        for (const smak of smakiB2B) {
          await expect(kartaSmaku(strona, smak.name)).toHaveCount(1);
        }
        for (const smak of nieB2B) {
          await expect(kartaSmaku(strona, smak.name)).toHaveCount(0);
        }
      } finally {
        await zamknij();
      }
    } finally {
      await usunKlientaB2BzDanymi(klient.id);
    }
  });
});
