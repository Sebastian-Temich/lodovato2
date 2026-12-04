import { expect, test, type Page } from "@playwright/test";
import {
  MROZNIA_ID,
  nazwaLokalizacji,
  pelneWMrozni,
  pobierz,
  ruchyPartii,
  unikalny,
  usunKonto,
  usunSmakMrozni,
  usunZamowienieZRezerwacja,
  zalozKonto,
  zalozSmakMrozni,
  zalozZamowienieZRezerwacja,
} from "../fikstury/dane-admin";
import { otworzPanelAdmina, przejdzDoZakladki } from "./nawigacja";

// F-08 (docs/00-analiza/funkcje/F-08.md): korekty stanów mroźni i dziennik operacji; kryteria K1–K3
// z „Zachowania do zachowania”; issue #12. Korekty dotyczą wyłącznie smaku testowego z partią w
// Mroźni Centralnej (rezerwacje: zamówienie klienta testowego); smak, ruchy i alerty korekty są
// sprzątane po teście.

/** Toasty Radix (src/hooks/use-toast): region „Notifications (F8)”, bez kopii dla czytnika ekranu. */
function toasty(page: Page) {
  return page.getByRole("region", { name: "Notifications (F8)" });
}

/** Ruch korekty z seeda („Korekta testowa (seed)”, sekcja 9): kontrola, że stare wpisy się nie zmieniają. */
const KOREKTA_SEEDA = "select=*&type=eq.correction&notes=like.Korekta%20testowa*";

/** Ruchy `correction` partii testowej. */
async function korektyPartii(partiaId: string) {
  return pobierz<{ id: string; quantity: number; notes: string | null; from_location: string | null }>(
    "inventory_moves",
    `select=id,quantity,notes,from_location&batch_id=eq.${partiaId}&type=eq.correction`,
  );
}

/** Szybka korekta: smak z listy, tryb SET (domyślny), typ PEŁNE (domyślny), wartość i powód. */
async function wypelnijSzybkaKorekte(page: Page, smak: string, wartosc: number, powod: string) {
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: smak, exact: true }).click();
  await expect(page.getByRole("radio", { name: "PEŁNE" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "SET (nowa wartość)" })).toBeChecked();
  await page.getByRole("spinbutton").fill(String(wartosc));
  await page.getByPlaceholder("np. inwentaryzacja, zwrot z punktu").fill(powod);
}

test.describe("F-08: korekty mroźni i dziennik operacji", () => {
  test("F-08/K1: inwentaryzacja z powodem krótszym niż 3 znaki daje „Powód wymagany” i nic nie zapisuje", async ({
    page,
  }) => {
    const smak = await zalozSmakMrozni({ prefiks: "Smak E2E F08 K1", pelne: 10 });
    try {
      await otworzPanelAdmina(page, "Korekty");
      await page.getByRole("tab", { name: "Inwentaryzacja" }).click();
      await page.getByPlaceholder("np. wanilia").fill(smak.nazwa);
      const wiersz = page.getByRole("row").filter({ hasText: smak.nazwa });
      await expect(wiersz.getByRole("cell").nth(1)).toHaveText("10");
      await wiersz.getByRole("spinbutton").first().fill("7");
      await page.getByPlaceholder("np. Inwentaryzacja miesięczna 04/2026").fill("ab");

      await page.getByRole("button", { name: "Zatwierdź inwentaryzację" }).click();
      const okno = page.getByRole("alertdialog", { name: "Potwierdź inwentaryzację" });
      await expect(okno).toContainText("Zostanie zastosowanych 1 korekt.");
      await okno.getByRole("button", { name: "Zatwierdź", exact: true }).click();

      await expect(toasty(page).getByText("Powód wymagany", { exact: true })).toBeVisible();
      expect(await korektyPartii(smak.partiaId as string)).toEqual([]);
      expect(await pelneWMrozni(smak.id)).toBe(10);
    } finally {
      await usunSmakMrozni(smak);
    }
  });

  test("F-08/K2: PEŁNE poniżej rezerwacji B2B bez „Wymuś” nie zapisuje korekty i pokazuje konflikt", async ({ page }) => {
    const klient = await zalozKonto({ prefiks: "f08-k2", rola: "b2b_client" });
    const smak = await zalozSmakMrozni({ prefiks: "Smak E2E F08 K2", pelne: 10, b2bWidoczne: 10, b2b: true });
    const zamowienie = await zalozZamowienieZRezerwacja({
      klientId: klient.id,
      status: "submitted",
      pozycje: [{ smakId: smak.id, ilosc: 5 }],
    });
    try {
      await otworzPanelAdmina(page, "Korekty");
      await wypelnijSzybkaKorekte(page, smak.nazwa, 3, "E2E konflikt z rezerwacją");
      await expect(page.getByText("Rezerwacje B2B:")).toContainText("5");
      await expect(page.getByText("Konflikt!")).toBeVisible();

      await page.getByRole("button", { name: "Zapisz korektę" }).click();
      const okno = page.getByRole("alertdialog", { name: "Potwierdź korektę" });
      await expect(okno).toContainText("Było 10 → będzie 3");
      await expect(okno.getByText("Konflikt z rezerwacjami B2B")).toBeVisible();
      await expect(okno.getByRole("checkbox")).not.toBeChecked();
      await expect(okno.getByRole("button", { name: "Zatwierdź", exact: true })).toBeDisabled();
      await okno.getByRole("button", { name: "Anuluj", exact: true }).click();
      await expect(okno).toBeHidden();

      expect(await korektyPartii(smak.partiaId as string)).toEqual([]);
      expect(await pelneWMrozni(smak.id)).toBe(10);
    } finally {
      await usunZamowienieZRezerwacja(zamowienie);
      await usunSmakMrozni(smak);
      await usunKonto(klient.id);
    }
  });

  test("F-08/K3: zapisana korekta trafia do dziennika jako „Korekta” z powodem, a istniejące wpisy się nie zmieniają", async ({
    page,
  }) => {
    const smak = await zalozSmakMrozni({ prefiks: "Smak E2E F08 K3", pelne: 10 });
    const powod = unikalny("E2E korekta");
    try {
      const mroznia = await nazwaLokalizacji(MROZNIA_ID);
      const ruchyPrzed = await ruchyPartii(smak.partiaId as string);
      const korektaSeeda = await pobierz("inventory_moves", KOREKTA_SEEDA);
      expect(korektaSeeda).toHaveLength(1);
      expect(ruchyPrzed).toHaveLength(1);

      await otworzPanelAdmina(page, "Korekty");
      await wypelnijSzybkaKorekte(page, smak.nazwa, 8, powod);
      await page.getByRole("button", { name: "Zapisz korektę" }).click();
      const okno = page.getByRole("alertdialog", { name: "Potwierdź korektę" });
      await expect(okno).toContainText("Było 10 → będzie 8");
      await okno.getByRole("button", { name: "Zatwierdź", exact: true }).click();
      await expect(toasty(page).getByText("Korekta zapisana", { exact: true })).toBeVisible();

      // Dziennik (inventory_moves): jeden nowy ruch `correction` z powodem; stare wiersze bez zmian.
      await expect.poll(async () => (await korektyPartii(smak.partiaId as string)).length).toBe(1);
      const [korekta] = await korektyPartii(smak.partiaId as string);
      expect(korekta).toMatchObject({ quantity: 2, notes: `ADJ: ${powod}`, from_location: MROZNIA_ID });
      const ruchyPo = await ruchyPartii(smak.partiaId as string);
      expect(ruchyPo).toHaveLength(2);
      expect(ruchyPo).toContainEqual(ruchyPrzed[0]);
      expect(await pobierz("inventory_moves", KOREKTA_SEEDA)).toEqual(korektaSeeda);
      expect(await pelneWMrozni(smak.id)).toBe(8);

      // „Historia” korekt pokazuje powód.
      await page.getByRole("tab", { name: "Historia" }).click();
      const wpisHistorii = page.getByRole("row").filter({ hasText: smak.nazwa });
      await expect(wpisHistorii).toHaveCount(1);
      await expect(wpisHistorii).toContainText(powod);
      await expect(wpisHistorii).toContainText("−2");

      // Zakładka „Dziennik”: wpis „Korekta” smaku obok niezmienionego wpisu „Produkcja”.
      await przejdzDoZakladki(page, "Dziennik");
      const wpisy = page.getByRole("row").filter({ hasText: smak.nazwa });
      await expect(wpisy).toHaveCount(2);
      const wpisKorekty = wpisy.filter({ hasText: "Korekta" });
      await expect(wpisKorekty).toHaveCount(1);
      const komorkiKorekty = wpisKorekty.getByRole("cell");
      await expect(komorkiKorekty.nth(1)).toHaveText("Seed Administrator");
      await expect(komorkiKorekty.nth(4)).toHaveText(smak.numerPartii as string);
      await expect(komorkiKorekty.nth(5)).toHaveText("2");
      await expect(komorkiKorekty.nth(6)).toHaveText(mroznia);
      const komorkiProdukcji = wpisy.filter({ hasText: "Produkcja" }).getByRole("cell");
      await expect(komorkiProdukcji.nth(5)).toHaveText("10");
      await expect(komorkiProdukcji.nth(7)).toHaveText(mroznia);
    } finally {
      await usunSmakMrozni(smak);
    }
  });
});
