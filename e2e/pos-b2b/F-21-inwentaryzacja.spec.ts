import { expect, test, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import {
  aktywneProduktySuche,
  dodajInwentaryzacje,
  dodajOptimumKlasyka,
  liczbaInwentaryzacji,
  nowaScena,
  pozycjeZapotrzebowaniaPunktu,
  sprzatnij,
  zalozKierownikaZPunktem,
  zapotrzebowaniaPunktu,
  type Scena,
} from "../fikstury/dane-pos-b2b";
import { kafelek, komunikat, otworzKafelek } from "./nawigacja";

// F-21 (docs/00-analiza/funkcje/F-21.md), kryteria K1, K2 i K4 z „Zachowania do zachowania”; issue #14.
// F-21/K3 (idempotencja client_request_id) sprawdza T3 w pgTAP (#10), poza zakresem.
// Każdy test ma własny punkt i kierownika (fikstura), więc zapisy nie zmieniają punktu Rynek z seeda.

const NOTATKA_AUTOMATYCZNA = "Automatyczne zapotrzebowanie z inwentaryzacji";

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

/** Wiersz smaku w formularzu inwentaryzacji (karta z przyciskiem „Usuń <smak>”). */
function wierszSmaku(page: Page, smak: string) {
  return page.locator("div.p-3").filter({ has: page.getByRole("button", { name: `Usuń ${smak}`, exact: true }) });
}

/**
 * Na formularzu inwentaryzacji ustawia Śmietankę z szafą `szafa` kuwet. Bez poprzedniej inwentaryzacji
 * formularz jest pusty i smak dodaje się z listy; z poprzednią jest wstępnie nią wypełniony.
 */
async function ustawSmietanke(page: Page, szafa: number, poprzedniaInwentaryzacja: boolean): Promise<void> {
  await expect(page.getByRole("heading", { name: "Inwentaryzacja", exact: true })).toBeVisible();
  if (poprzedniaInwentaryzacja) {
    await expect(wierszSmaku(page, "Śmietanka")).toBeVisible();
  } else {
    await expect(page.getByText("Wybierz smak z listy powyżej, aby dodać pozycję.")).toBeVisible();
    await page.getByRole("combobox").click();
    await page.getByRole("option", { name: "Śmietanka", exact: true }).click();
  }
  const wiersz = wierszSmaku(page, "Śmietanka");
  await expect(wiersz).toBeVisible();
  await wiersz.getByRole("button", { name: /^Szafa/ }).click();
  const klawiatura = page.getByRole("dialog", { name: "Śmietanka — szafa (kuwety)" });
  await klawiatura.getByRole("button", { name: "C", exact: true }).click();
  await klawiatura.getByRole("button", { name: String(szafa), exact: true }).click();
  await klawiatura.getByRole("button", { name: "OK", exact: true }).click();
  await expect(klawiatura).toHaveCount(0);
  await expect(wiersz.getByRole("button", { name: /^Szafa/ })).toContainText(`${szafa} kuw`);
}

test.describe("F-21: punkt sprzedaży – inwentaryzacja i automatyczne zapotrzebowanie", () => {
  test("F-21/K1: inwentaryzacja z brakiem względem optimum tworzy zapotrzebowanie submitted z notatką, a toast mówi o wysłaniu do logistyki", async ({
    page,
  }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);
    await dodajOptimumKlasyka(scena, kierownik.punkt.id, "cream", 4);

    await zaloguj(page, kierownik.konto);
    await otworzKafelek(page, "INWENTARYZACJA");
    await ustawSmietanke(page, 1, false);
    await expect(page.getByText("Klasyki", { exact: true })).toBeVisible();
    await expect(page.getByText("Śmietanka: brak 3 (stan: 1/4)", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Zapisz inwentaryzację" }).click();

    await expect(komunikat(page, "Inwentaryzacja zapisana!")).toBeVisible();
    await expect(komunikat(page, /^Wykryto \d+ braków — zapotrzebowanie wysłane do logistyki\.$/)).toBeVisible();
    await expect(kafelek(page, "INWENTARYZACJA")).toBeVisible();

    await expect
      .poll(() => zapotrzebowaniaPunktu(scena, kierownik.punkt.id))
      .toEqual([expect.objectContaining({ status: "submitted", notes: NOTATKA_AUTOMATYCZNA })]);
    expect(await liczbaInwentaryzacji(scena, kierownik.punkt.id)).toBe(1);
  });

  test("W-46/K7 B-121: pozycja zapotrzebowania po inwentaryzacji w przeglądarce ma ilość równą brakowi z podglądu (Śmietanka: brak 3)", async ({
    page,
  }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);
    await dodajOptimumKlasyka(scena, kierownik.punkt.id, "cream", 4);

    await zaloguj(page, kierownik.konto);
    await otworzKafelek(page, "INWENTARYZACJA");
    await ustawSmietanke(page, 1, false);
    await expect(page.getByText("Śmietanka: brak 3 (stan: 1/4)", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Zapisz inwentaryzację" }).click();

    await expect(komunikat(page, "Inwentaryzacja zapisana!")).toBeVisible();
    await expect
      .poll(async () =>
        (await pozycjeZapotrzebowaniaPunktu(scena, kierownik.punkt.id)).filter(
          (p) => p.shortage_type === "classic" && p.reference_key === "cream",
        ),
      )
      .toEqual([{ shortage_type: "classic", reference_key: "cream", quantity: 3 }]);
    const pozycje = await pozycjeZapotrzebowaniaPunktu(scena, kierownik.punkt.id);
    expect(pozycje.every((p) => p.quantity > 0), "każda pozycja zapotrzebowania z ilością > 0").toBe(true);
  });

  test("F-21/K2: drugie zapisanie inwentaryzacji tego samego dnia anuluje poprzednie dzisiejsze zapotrzebowanie submitted", async ({
    page,
  }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);
    await dodajOptimumKlasyka(scena, kierownik.punkt.id, "cream", 4);

    await zaloguj(page, kierownik.konto);
    for (let zapis = 1; zapis <= 2; zapis += 1) {
      if (zapis === 2) {
        // Świeże dane formularza z bazy (wstępne wypełnienie pierwszą inwentaryzacją), jak po wejściu
        // kierownika na panel; bez tego formularz bierze wartości z pamięci podręcznej zapytań.
        // Nowa nawigacja zamiast page.reload(): reload na webkit bywa przerywany („internal error”).
        await page.goto("/pos");
      }
      await otworzKafelek(page, "INWENTARYZACJA");
      await ustawSmietanke(page, 1, zapis === 2);
      await page.getByRole("button", { name: "Zapisz inwentaryzację" }).click();
      await expect(komunikat(page, "Inwentaryzacja zapisana!")).toBeVisible();
      await expect(kafelek(page, "INWENTARYZACJA")).toBeVisible();
      await expect.poll(() => liczbaInwentaryzacji(scena, kierownik.punkt.id)).toBe(zapis);
    }

    await expect
      .poll(async () => (await zapotrzebowaniaPunktu(scena, kierownik.punkt.id)).map((z) => z.status))
      .toEqual(["cancelled", "submitted"]);
  });

  test("F-21/K4: formularz bez żadnego smaku daje toast „Pusta inwentaryzacja” i niczego nie zapisuje", async ({
    page,
  }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);

    await zaloguj(page, kierownik.konto);
    await otworzKafelek(page, "INWENTARYZACJA");
    await expect(page.getByText("Wybierz smak z listy powyżej, aby dodać pozycję.")).toBeVisible();
    await page.getByRole("button", { name: "Zapisz inwentaryzację" }).click();

    await expect(komunikat(page, "Pusta inwentaryzacja")).toBeVisible();
    await expect(komunikat(page, "Dodaj przynajmniej jeden smak.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Inwentaryzacja", exact: true })).toBeVisible();
    expect(await liczbaInwentaryzacji(scena, kierownik.punkt.id)).toBe(0);
  });

  test("F-21/K4 B-501: formularz bez smaku, ale z produktami suchymi z poprzedniej inwentaryzacji, daje „Pusta inwentaryzacja”", async ({
    page,
  }) => {
    // B-501 (naprawione w N9, W-47/K1, ADR-027 pkt 5): warunek „pusta inwentaryzacja” sprawdzał smaki
    // ORAZ produkty suche, więc po usunięciu wszystkich smaków z formularza wstępnie wypełnionego
    // poprzednią inwentaryzacją (z produktami suchymi) zapis przechodził. Test zostaje jako regresja.
    const kierownik = await zalozKierownikaZPunktem(scena);
    const [produkt] = await aktywneProduktySuche(scena);
    expect(produkt, "aktywny produkt suchy z seeda").toBeDefined();
    await dodajInwentaryzacje(
      scena,
      kierownik.punkt.id,
      kierownik.userId,
      [{ smak: "smietanka", szafa: 2 }],
      [{ produktId: produkt.id, ilosc: 3 }],
    );

    await zaloguj(page, kierownik.konto);
    await otworzKafelek(page, "INWENTARYZACJA");
    await expect(wierszSmaku(page, "Śmietanka")).toBeVisible();
    await wierszSmaku(page, "Śmietanka").getByRole("button", { name: "Usuń Śmietanka" }).click();
    await expect(page.getByText("Wybierz smak z listy powyżej, aby dodać pozycję.")).toBeVisible();
    await page.getByRole("button", { name: "Zapisz inwentaryzację" }).click();

    await expect(komunikat(page, "Pusta inwentaryzacja")).toBeVisible({ timeout: 5_000 });
    expect(await liczbaInwentaryzacji(scena, kierownik.punkt.id)).toBe(1);
  });
});
