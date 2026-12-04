import { expect, test, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import {
  MROZNIA_ID,
  nazwaLokalizacji,
  pobierz,
  rpc,
  usunKonto,
  usunLokalizacjeF0609,
  usunSmakMrozni,
  usunZamowienieZRezerwacja,
  wydajZMrozni,
  zalozKonto,
  zalozLokalizacjeF0609,
  zalozSmakMrozni,
  zalozZamowienieZRezerwacja,
} from "../fikstury/dane-admin";
import { otworzPanelAdmina, przejdzDoZakladki } from "./nawigacja";

// F-07 (docs/00-analiza/funkcje/F-07.md): podgląd mroźni i macierz stanów; kryteria K1–K3 z
// „Zachowania do zachowania”; issue #12. Każdy test ma własny smak z partią w Mroźni Centralnej
// (i ewentualnie zamówienie B2B klienta testowego, auto testowe), sprzątane po teście.

/** Kolumny tabeli zakładki „Mroźnia” (AdminFreezerPanel). */
const KOLUMNA = { pelne: 1, resztki: 2, b2bWidoczne: 3, rezerwacje: 4, dostepne: 5 } as const;

function wierszSmaku(page: Page, nazwa: string) {
  return page.getByRole("row").filter({ hasText: nazwa });
}

/** Dostępność smaku z RPC get_b2b_availability (to samo źródło, co katalog klienta B2B). */
async function dostepnoscB2B(smakId: string): Promise<number | null> {
  const wiersze = await rpc<{ flavor_id: string; available_qty: number | string }[]>("get_b2b_availability");
  const wiersz = wiersze.find((w) => w.flavor_id === smakId);
  return wiersz ? Number(wiersz.available_qty) : null;
}

/** Indeks kolumny macierzy „Stan” o nagłówku `nazwa` (0 = „Smak”). */
async function indeksKolumny(page: Page, nazwa: string): Promise<number> {
  await expect(page.getByRole("columnheader", { name: nazwa, exact: true })).toBeVisible();
  const naglowki = (await page.getByRole("columnheader").allTextContents()).map((t) => t.trim());
  const indeks = naglowki.indexOf(nazwa);
  expect(indeks, `kolumna „${nazwa}” w macierzy`).toBeGreaterThan(0);
  return indeks;
}

test.describe("F-07: podgląd mroźni i macierz stanów", () => {
  test("F-07/K1: kolumna „Dostępne” = min(B2B Widoczne, PEŁNE) − rezerwacje (10 PEŁNE, 6 widoczne, 2 rez. → 4)", async ({
    page,
  }) => {
    const klient = await zalozKonto({ prefiks: "f07-k1", rola: "b2b_client" });
    const smak = await zalozSmakMrozni({ prefiks: "Smak E2E F07 K1", pelne: 10, b2bWidoczne: 6, b2b: true });
    const zamowienie = await zalozZamowienieZRezerwacja({
      klientId: klient.id,
      status: "submitted",
      pozycje: [{ smakId: smak.id, ilosc: 2 }],
    });
    try {
      await otworzPanelAdmina(page, "Mroźnia");
      await page.getByPlaceholder("Szukaj smaku...").fill(smak.nazwa);
      const wiersz = wierszSmaku(page, smak.nazwa);
      const komorki = wiersz.getByRole("cell");

      await expect(komorki.nth(KOLUMNA.pelne)).toHaveText("10");
      await expect(wiersz.getByRole("spinbutton")).toHaveValue("6");
      await expect(komorki.nth(KOLUMNA.rezerwacje)).toHaveText("2");
      await expect(komorki.nth(KOLUMNA.dostepne)).toHaveText("4");
    } finally {
      await usunZamowienieZRezerwacja(zamowienie);
      await usunSmakMrozni(smak);
      await usunKonto(klient.id);
    }
  });

  test("F-07/K1: „Dostępne” nie przekracza PEŁNE, gdy B2B Widoczne > PEŁNE (3 PEŁNE, 6 widoczne, 2 rez. → 1) (B-320)", async ({
    page,
  }) => {
    test.fail(true, "B-320: useAdminFreezerData liczy Dostępne = B2B Widoczne − rezerwacje, bez min(…, PEŁNE)");
    const klient = await zalozKonto({ prefiks: "f07-k1b", rola: "b2b_client" });
    const smak = await zalozSmakMrozni({ prefiks: "Smak E2E F07 K1b", pelne: 3, b2bWidoczne: 6, b2b: true });
    const zamowienie = await zalozZamowienieZRezerwacja({
      klientId: klient.id,
      status: "submitted",
      pozycje: [{ smakId: smak.id, ilosc: 2 }],
    });
    try {
      // Reguła z karty jest w RPC katalogu: min(6, 3) − 2 = 1.
      expect(await dostepnoscB2B(smak.id)).toBe(1);

      await otworzPanelAdmina(page, "Mroźnia");
      await page.getByPlaceholder("Szukaj smaku...").fill(smak.nazwa);
      const komorki = wierszSmaku(page, smak.nazwa).getByRole("cell");
      await expect(komorki.nth(KOLUMNA.pelne)).toHaveText("3");
      await expect(komorki.nth(KOLUMNA.rezerwacje)).toHaveText("2");

      await expect(komorki.nth(KOLUMNA.dostepne)).toHaveText("1");
    } finally {
      await usunZamowienieZRezerwacja(zamowienie);
      await usunSmakMrozni(smak);
      await usunKonto(klient.id);
    }
  });

  test("F-07/K2: „B2B Widoczne” = 0 daje dostępność 0 w katalogu B2B", async ({ page, browser }) => {
    const klient = await zalozKonto({ prefiks: "f07-k2", rola: "b2b_client" });
    const smak = await zalozSmakMrozni({ prefiks: "Smak E2E F07 K2", pelne: 10, b2bWidoczne: 6, b2b: true });
    const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    try {
      expect(await dostepnoscB2B(smak.id)).toBe(6);

      await otworzPanelAdmina(page, "Mroźnia");
      await page.getByPlaceholder("Szukaj smaku...").fill(smak.nazwa);
      const wiersz = wierszSmaku(page, smak.nazwa);
      const widoczne = wiersz.getByRole("spinbutton");
      await expect(widoczne).toHaveValue("6");
      await widoczne.fill("0");

      await expect
        .poll(async () => {
          const [f] = await pobierz<{ b2b_visible_qty: number }>("flavors", `select=b2b_visible_qty&id=eq.${smak.id}`);
          return f?.b2b_visible_qty;
        })
        .toBe(0);
      await expect(widoczne).toHaveValue("0");
      await expect(wiersz.getByRole("cell").nth(KOLUMNA.dostepne)).toHaveText("0");
      expect(await dostepnoscB2B(smak.id)).toBe(0);

      // Katalog klienta B2B (klient testowy bez alokacji widzi wszystkie aktywne smaki B2B).
      const p = await ctx.newPage();
      await zaloguj(p, klient);
      await p.getByRole("tab", { name: "Katalog" }).click();
      await p.getByPlaceholder("Szukaj smaku...").fill(smak.nazwa);
      const karta = p
        .locator("div")
        .filter({ has: p.getByRole("heading", { name: smak.nazwa, exact: true }) })
        .filter({ has: p.getByRole("button", { name: /DODAJ/ }) })
        .last();
      await expect(karta.getByText("Brak", { exact: true })).toBeVisible();
      await expect(karta.getByRole("button", { name: /DODAJ/ })).toBeDisabled();
    } finally {
      await ctx.close();
      await usunSmakMrozni(smak);
      await usunKonto(klient.id);
    }
  });

  test("F-07/K3: po wydaniu z mroźni na auto macierz pokazuje ilość w kolumnie auta i mniejszą w mroźni", async ({
    page,
  }) => {
    const smak = await zalozSmakMrozni({ prefiks: "Smak E2E F07 K3", pelne: 10 });
    const auto = await zalozLokalizacjeF0609({ prefiks: "Auto E2E F07", typ: "truck" });
    try {
      const mroznia = await nazwaLokalizacji(MROZNIA_ID);

      await otworzPanelAdmina(page, "Stan");
      let komorki = wierszSmaku(page, smak.nazwa).getByRole("cell");
      await expect(komorki.nth(await indeksKolumny(page, mroznia))).toHaveText("10");
      await expect(komorki.nth(await indeksKolumny(page, auto.nazwa))).toHaveText("0");

      // Wydanie 4 kuwet z mroźni na auto, potem ponowne wczytanie panelu.
      await wydajZMrozni(smak.partiaId as string, auto.id, 4);
      await page.reload();
      await expect(page.getByRole("heading", { name: "Panel Zarządzania" })).toBeVisible();
      await przejdzDoZakladki(page, "Stan");

      const kolSuma = await indeksKolumny(page, "SUMA");
      komorki = wierszSmaku(page, smak.nazwa).getByRole("cell");
      await expect(komorki.nth(await indeksKolumny(page, auto.nazwa))).toHaveText("4");
      await expect(komorki.nth(await indeksKolumny(page, mroznia))).toHaveText("6");
      await expect(komorki.nth(kolSuma)).toHaveText("10");
    } finally {
      await usunSmakMrozni(smak);
      await usunLokalizacjeF0609(auto.id);
    }
  });
});
