import { expect, test, type Page } from "@playwright/test";
import { otworzPanelAdmina } from "./nawigacja";
import { KONTA, zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import {
  pobierz,
  unikalny,
  usunKonto,
  usunSmakiONazwie,
  usunSmakTestowy,
  wzorzecDoslowny,
  zalozKonto,
  zalozPartieTestowa,
  zalozSmakTestowy,
} from "../fikstury/dane-admin";

// F-04 (docs/00-analiza/funkcje/F-04.md): katalog smaków, kryteria K1–K4 z „Zachowania do
// zachowania”; issue #12.
// Kod: src/components/admin/ProductsTable.tsx, AddFlavorModal.tsx, src/hooks/useAdmin.ts,
// src/components/b2b/ProductCatalog.tsx (katalog klienta B2B), src/components/production/AddFlavorForm.tsx.

/** Wiersz tabeli „Słownik Produktów” (desktop; karty mobilne ukryte przy viewport Desktop). */
function wierszSmaku(page: Page, nazwa: string) {
  return page.getByRole("table").getByRole("row").filter({ hasText: wzorzecDoslowny(nazwa) });
}

async function smakiONazwie(nazwa: string, operator: "eq" | "ilike" = "eq") {
  return pobierz<{ id: string; is_b2b_available: boolean }>(
    "flavors",
    `select=id,is_b2b_available&name=${operator}.${encodeURIComponent(nazwa)}`,
  );
}

test.describe("F-04: katalog smaków", () => {
  test("F-04/K1: dodanie istniejącej nazwy „Pistacja” daje „Smak już istnieje” i rekord nie powstaje", async ({
    page,
  }) => {
    // Smak „Pistacja” z migracji (seed), tylko odczyt.
    const przed = await smakiONazwie("pistacja", "ilike");
    expect(przed).toHaveLength(1);

    await otworzPanelAdmina(page, "Produkty");
    await page.getByRole("button", { name: "DODAJ SMAK", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Nowy Smak", { exact: true })).toBeVisible();

    await dialog.getByLabel("Nazwa smaku").fill("Pistacja");
    await dialog.getByRole("combobox").click();
    await page.getByRole("option", { name: "Premium", exact: true }).click();
    await dialog.getByRole("button", { name: "DODAJ SMAK", exact: true }).click();

    await expect(page.getByText("Smak już istnieje", { exact: true })).toBeVisible();
    await expect(dialog).toBeVisible();
    expect(await smakiONazwie("pistacja", "ilike")).toHaveLength(1);
  });

  test("F-04/K2: usunięcie smaku z partią produkcyjną daje „Zablokowano usunięcie”, a smak zostaje", async ({
    page,
  }) => {
    const smak = await zalozSmakTestowy({ prefiks: "E2E Smak K2" });
    try {
      await zalozPartieTestowa(smak.id);
      await otworzPanelAdmina(page, "Produkty");

      const wiersz = wierszSmaku(page, smak.name);
      await wiersz.getByRole("button", { name: "Otwórz menu" }).click();
      // Potwierdzenie to window.confirm (ProductsTable.tsx, handleDelete).
      page.once("dialog", (d) => void d.accept());
      await page.getByRole("menuitem", { name: "Usuń" }).click();

      await expect(page.getByText("Zablokowano usunięcie", { exact: true })).toBeVisible();
      await expect(wierszSmaku(page, smak.name)).toBeVisible();
      expect(await pobierz("flavors", `select=id&id=eq.${smak.id}`)).toHaveLength(1);
    } finally {
      await usunSmakTestowy(smak.id);
    }
  });

  test("F-04/K3: wyłączenie „Dostępny B2B” usuwa smak z katalogu klienta B2B", async ({ page, browser }) => {
    const smak = await zalozSmakTestowy({ prefiks: "E2E Smak K3", b2b: true });
    // Klient B2B spoza seeda, bez alokacji: katalog pokazuje wszystkie aktywne smaki B2B (ProductCatalog.tsx).
    const klient = await zalozKonto({ prefiks: "e2e-f04-k3", rola: "b2b_client" });
    const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    try {
      await otworzPanelAdmina(page, "Produkty");

      const przelacznikB2B = wierszSmaku(page, smak.name).getByRole("checkbox");
      await expect(przelacznikB2B).toHaveAttribute("data-state", "checked");
      await przelacznikB2B.click();
      await expect(przelacznikB2B).toHaveAttribute("data-state", "unchecked");
      await expect.poll(async () => (await smakiONazwie(smak.name))[0]?.is_b2b_available).toBe(false);

      const p = await ctx.newPage();
      await zaloguj(p, klient);
      await p.getByRole("tab", { name: "Katalog" }).click();
      // Kontrola: katalog się wczytał (Śmietanka z seeda jest aktywna i dostępna B2B).
      await expect(p.getByRole("heading", { name: "Śmietanka", exact: true })).toBeVisible();
      await expect(p.getByRole("heading", { name: smak.name, exact: true })).toHaveCount(0);
      await p.getByPlaceholder("Szukaj smaku...").fill(smak.name);
      await expect(p.getByText("Nie znaleziono smaków", { exact: true })).toBeVisible();
    } finally {
      await ctx.close();
      await usunKonto(klient.id);
      await usunSmakTestowy(smak.id);
    }
  });

  test("F-04/K4: formularz produkcji bez kategorii daje toast „Wybierz kategorię”", async ({ page, browser }) => {
    // Decyzja: /production jest dostępne dla admina (App.tsx), ale panel admina nie ma do niego
    // linku ani nawigacji, a adresu nie wpisujemy. Formularz „Smaki” sprawdza więc kierownik
    // produkcji z seeda (KONTA.production_manager) w nowym kontekście, po wejściu admina do „Produkty”.
    const nazwa = unikalny("E2E Smak K4");
    const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    try {
      await otworzPanelAdmina(page, "Produkty");
      await expect(page.getByText("Słownik Produktów", { exact: true })).toBeVisible();

      const p = await ctx.newPage();
      await zaloguj(p, KONTA.production_manager);
      await otworzWidok(p, "produkcja.smaki");
      await p.getByPlaceholder("np. Pistacja z malinami").fill(nazwa);
      await p.getByRole("button", { name: "Dodaj Smak", exact: true }).click();

      // Toast sonner (AddFlavorForm.tsx: toast.error); placeholder selecta ma ten sam napis.
      await expect(p.locator("[data-sonner-toast]").filter({ hasText: "Wybierz kategorię" })).toBeVisible();
      expect(await smakiONazwie(nazwa)).toHaveLength(0);
    } finally {
      await ctx.close();
      await usunSmakiONazwie(nazwa);
    }
  });
});
