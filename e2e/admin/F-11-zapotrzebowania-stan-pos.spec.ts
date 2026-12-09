import { expect, test, type Page } from "@playwright/test";
import {
  idSmaku,
  momentDniTemu,
  unikalny,
  usunPunktStanuPos,
  wstawInwentaryzacjePunktu,
  wstawZapotrzebowaniePunktu,
  zalozPunktStanuPos,
} from "../fikstury/dane-admin";
import { otworzPanelAdmina } from "./nawigacja";

// F-11 (docs/00-analiza/funkcje/F-11.md): zapotrzebowania punktów i stan punktów sprzedaży w panelu
// admina, kryteria K1–K3 z „Zachowania do zachowania”; issue #12.
//
// Punkty sprzedaży i zapotrzebowania zakłada fikstura (unikalne nazwy, sprzątane po teście), więc
// inwentaryzacje i zapotrzebowania z seeda (Rynek, Dworzec, Park; R1–R5) zostają nietknięte.

/** Wiersz tabeli „Stan POS” albo „POS” z nazwą punktu. */
function wierszePunktu(page: Page, nazwa: string) {
  return page.getByRole("row").filter({ hasText: nazwa });
}

test.describe("F-11: zapotrzebowania punktów i stan POS", () => {
  test("F-11/K1: punkt bez inwentaryzacji – szczegóły pokazują „Brak danych” i „Punkt nie wykonał jeszcze inwentaryzacji.”", async ({
    page,
  }) => {
    const nazwa = unikalny("E2E F11 K1 Punkt");
    const punktId = await zalozPunktStanuPos(nazwa);
    try {
      await otworzPanelAdmina(page, "Stan POS");
      await page.getByPlaceholder("Nazwa lub adres punktu…").fill(nazwa);
      const wiersz = wierszePunktu(page, nazwa);
      await expect(wiersz).toHaveCount(1);
      await expect(wiersz).toContainText("ERROR");
      await expect(wiersz).toContainText("Brak");

      await wiersz.getByRole("button", { name: "Szczegóły" }).click();

      const szczegoly = page.getByRole("dialog", { name: nazwa });
      await expect(szczegoly).toBeVisible();
      await expect(szczegoly.getByText("Brak danych", { exact: true })).toBeVisible();
      await expect(szczegoly.getByText("Punkt nie wykonał jeszcze inwentaryzacji.")).toBeVisible();
    } finally {
      await usunPunktStanuPos(punktId);
    }
  });

  test("F-11/K2: filtr „Starsze niż 7 dni” zostawia tylko punkty z ostatnią inwentaryzacją starszą niż 7 dni", async ({
    page,
  }) => {
    const prefiks = unikalny("E2E F11 K2");
    const nazwaStara = `${prefiks} stara`;
    const nazwaSwieza = `${prefiks} swieza`;
    const nazwaBez = `${prefiks} bez inwentaryzacji`;
    const punkty: string[] = [];
    try {
      const stara = await zalozPunktStanuPos(nazwaStara);
      punkty.push(stara);
      const swieza = await zalozPunktStanuPos(nazwaSwieza);
      punkty.push(swieza);
      punkty.push(await zalozPunktStanuPos(nazwaBez));
      // Punkt „stara”: ostatnia inwentaryzacja 10 dni temu (wcześniejsza 12 dni temu).
      await wstawInwentaryzacjePunktu(stara, momentDniTemu(12));
      await wstawInwentaryzacjePunktu(stara, momentDniTemu(10));
      // Punkt „swieza”: stara inwentaryzacja 9 dni temu, ale ostatnia 2 dni temu.
      await wstawInwentaryzacjePunktu(swieza, momentDniTemu(9));
      await wstawInwentaryzacjePunktu(swieza, momentDniTemu(2));

      await otworzPanelAdmina(page, "Stan POS");
      await page.getByPlaceholder("Nazwa lub adres punktu…").fill(prefiks);
      await expect(wierszePunktu(page, prefiks)).toHaveCount(3);

      // Druga lista wyboru w filtrach: „Inwentaryzacja” (pierwsza to „Status”).
      await page.getByRole("region", { name: "Stan POS" }).getByRole("combobox").nth(1).click();
      await page.getByRole("option", { name: "Starsze niż 7 dni", exact: true }).click();

      await expect(wierszePunktu(page, nazwaStara)).toHaveCount(1);
      await expect(wierszePunktu(page, nazwaSwieza)).toHaveCount(0);
      await expect(wierszePunktu(page, nazwaBez)).toHaveCount(0);
      await expect(wierszePunktu(page, prefiks)).toHaveCount(1);
      await expect(wierszePunktu(page, nazwaStara)).toContainText("10 dni temu");
    } finally {
      for (const id of punkty) {
        await usunPunktStanuPos(id);
      }
    }
  });

  test("F-11/K3: zapotrzebowanie dostarczone nie jest w widoku „Aktywne”, jest w „Historia”", async ({ page }) => {
    const nazwa = unikalny("E2E F11 K3 Punkt");
    const punktId = await zalozPunktStanuPos(nazwa);
    try {
      const smak = await idSmaku("smietanka");
      await wstawZapotrzebowaniePunktu({ lokalizacjaId: punktId, status: "submitted", smakId: smak, ilosc: 2 });
      await wstawZapotrzebowaniePunktu({ lokalizacjaId: punktId, status: "delivered", smakId: smak, ilosc: 5 });

      await otworzPanelAdmina(page, "POS");
      await expect(page.getByRole("radio", { name: "Aktywne" })).toHaveAttribute("data-state", "on");

      // „Aktywne”: złożone zapotrzebowanie punktu jest, dostarczonego nie ma.
      await expect(wierszePunktu(page, nazwa).filter({ hasText: "Złożone" })).toHaveCount(1);
      await expect(wierszePunktu(page, nazwa).filter({ hasText: "Dostarczone" })).toHaveCount(0);
      await expect(wierszePunktu(page, nazwa)).toHaveCount(1);

      await page.getByRole("radio", { name: "Historia" }).click();
      await expect(page.getByRole("radio", { name: "Historia" })).toHaveAttribute("data-state", "on");

      const dostarczone = wierszePunktu(page, nazwa).filter({ hasText: "Dostarczone" });
      await expect(dostarczone).toHaveCount(1);
      await expect(dostarczone).toContainText("Śmietanka: 5");
      await expect(wierszePunktu(page, nazwa).filter({ hasText: "Złożone" })).toHaveCount(0);
    } finally {
      await usunPunktStanuPos(punktId);
    }
  });
});
