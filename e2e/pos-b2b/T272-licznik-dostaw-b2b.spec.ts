import { expect, test, type Locator, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import {
  SEED,
  dodajDostawe,
  dodajZamowienieB2B,
  nowaScena,
  sprzatnij,
  zalozKonto,
  zalozPunkt,
  type KontoFikstury,
  type Punkt,
  type Scena,
} from "../fikstury/dane-pos-b2b";
import { komunikat, otworzWidokB2B } from "./nawigacja";

// #272: licznik dostaw w drodze na pozycji „Dostawy” klienta B2B (dolny pasek telefonu i szyna), jak w
// punkcie sprzedaży. Liczy to samo co lista „W drodze”: dostawy w trasie i dostarczone przed N16, które
// czekają na potwierdzenie. Własne konto i punkt klienta, więc liczby nie zależą od innych testów.

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

function pozycjaDostawy(page: Page): Locator {
  return page.getByRole("navigation", { name: "Nawigacja panelu" }).locator('[data-widok="b2b.dostawy"]');
}

async function zalozKlientaZPunktem(): Promise<KontoFikstury & { punkt: Punkt }> {
  const klient = await zalozKonto(scena, "b2b_client");
  const punkt = await zalozPunkt(scena, klient.userId, "b2b_virtual");
  return { ...klient, punkt };
}

async function dodajDostaweKlienta(
  klient: KontoFikstury & { punkt: Punkt },
  stan: "w_trasie" | "do_potwierdzenia",
): Promise<string> {
  const zamowienieId = await dodajZamowienieB2B(scena, klient.userId, "in_route", "smietanka", 1, "E2E #272: licznik dostaw");
  const { dostawaId } = await dodajDostawe(scena, {
    punkt: klient.punkt,
    typOdbiorcy: "b2b",
    zamowienieId,
    stan,
    partiaId: SEED.partiaSmietanka,
    ilosc: 1,
  });
  return dostawaId;
}

for (const szerokosc of [390, 1280]) {
  test.describe(`#272 klient B2B ${szerokosc} px`, () => {
    test.use({ viewport: { width: szerokosc, height: 844 } });

    test(`#272: 2 dostawy w drodze → pozycja „Dostawy, 2” w menu na ${szerokosc} px`, async ({ page }) => {
      const klient = await zalozKlientaZPunktem();
      await dodajDostaweKlienta(klient, "w_trasie");
      await dodajDostaweKlienta(klient, "do_potwierdzenia");

      await zaloguj(page, klient.konto);

      await expect(pozycjaDostawy(page)).toBeVisible();
      await expect(pozycjaDostawy(page)).toHaveAccessibleName("Dostawy, 2");
      await expect(pozycjaDostawy(page).getByText("2", { exact: true })).toBeVisible();
    });
  });
}

test.describe("#272 klient B2B na telefonie 390 px: potwierdzenie", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("#272: licznik 1 znika po potwierdzeniu dostawy bez przeładowania strony", async ({ page }) => {
    const klient = await zalozKlientaZPunktem();
    const dostawaId = await dodajDostaweKlienta(klient, "w_trasie");

    await zaloguj(page, klient.konto);
    await expect(pozycjaDostawy(page)).toHaveAccessibleName("Dostawy, 1");
    await otworzWidokB2B(page, "Dostawy");
    // Znacznik w oknie strony: przeładowanie by go usunęło.
    await page.evaluate(() => document.documentElement.setAttribute("data-e2e-bez-przeladowania", ""));

    await page.locator(`[data-dostawa="${dostawaId}"]`).getByRole("button", { name: "Potwierdzam dostawę" }).click();
    await page
      .getByRole("alertdialog", { name: "Potwierdzenie dostawy" })
      .getByRole("button", { name: "Tak, potwierdzam" })
      .click();
    await expect(komunikat(page, "Dostawa potwierdzona.")).toBeVisible();

    await expect(pozycjaDostawy(page)).toHaveAccessibleName("Dostawy");
    await expect(page.locator("html[data-e2e-bez-przeladowania]")).toHaveCount(1);
  });
});
