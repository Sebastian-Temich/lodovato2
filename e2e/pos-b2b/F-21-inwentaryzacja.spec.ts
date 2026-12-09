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
import { komunikat, otworzWidokPos } from "./nawigacja";

// F-21 (docs/00-analiza/funkcje/F-21.md), kryteria K1, K2 i K4 z „Zachowania do zachowania”; issue #14.
// F-21/K3 (idempotencja client_request_id) sprawdza T3 w pgTAP (#10), poza zakresem.
// Każdy test ma własny punkt i kierownika (fikstura), więc zapisy nie zmieniają punktu Rynek z seeda.
// Od #121 (W-67/K4, design v2) inwentaryzacja idzie smak po smaku (szafa przez DuzyLicznik, plus i minus),
// a zapis jest na kroku Podsumowanie; bez PIN-u (E-004, opcja A). Zmienione tylko kroki interakcji
// i selektory, oczekiwania danych bez zmian.

const NOTATKA_AUTOMATYCZNA = "Automatyczne zapotrzebowanie z inwentaryzacji";

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

/** Krok smaku w inwentaryzacji krok po kroku (sekcja z nagłówkiem smaku). */
function krokSmaku(page: Page, smak: string) {
  return page.locator("section[data-krok]").filter({ has: page.getByRole("heading", { name: smak, exact: true }) });
}

/**
 * W inwentaryzacji ustawia Śmietankę z szafą `szafa` kuwet (plus i minus DuzyLicznik) i przechodzi
 * „Dalej” do Podsumowania. Bez poprzedniej inwentaryzacji formularz jest pusty i smak dodaje się z listy;
 * z poprzednią jest wstępnie nią wypełniony (Śmietanka to jedyny smak, więc „Dalej” prowadzi do Podsumowania).
 */
async function ustawSmietanke(page: Page, szafa: number, poprzedniaInwentaryzacja: boolean): Promise<void> {
  await expect(page.getByRole("heading", { name: "Inwentaryzacja", exact: true })).toBeVisible();
  if (poprzedniaInwentaryzacja) {
    await expect(krokSmaku(page, "Śmietanka")).toBeVisible();
  } else {
    await expect(page.getByText("Wybierz smak z listy powyżej, aby dodać pozycję.")).toBeVisible();
    await page.getByRole("combobox").click();
    await page.getByRole("option", { name: "Śmietanka", exact: true }).click();
  }
  const krok = krokSmaku(page, "Śmietanka");
  await expect(krok).toBeVisible();
  const licznik = krok.getByRole("group", { name: "Śmietanka — szafa (kuwety)", exact: true });
  const wartosc = licznik.locator("output");
  let obecna = Number(await wartosc.textContent());
  while (obecna !== szafa) {
    const nazwa = obecna > szafa ? "Zmniejsz: Śmietanka — szafa (kuwety)" : "Zwiększ: Śmietanka — szafa (kuwety)";
    await licznik.getByRole("button", { name: nazwa, exact: true }).click();
    obecna += obecna > szafa ? -1 : 1;
    await expect(wartosc).toHaveText(String(obecna));
  }
  await page.getByRole("button", { name: "Dalej", exact: true }).click();
  await expect(page.locator('section[data-krok="podsumowanie"]')).toBeVisible();
}

/** Start /pos po zapisie (zadanie Inwentaryzacja; w dzisiejszym wyglądzie był to kafelek). */
function zadanieInwentaryzacji(page: Page) {
  return page.locator('[data-zadanie="inwentaryzacja"]');
}

test.describe("F-21: punkt sprzedaży – inwentaryzacja i automatyczne zapotrzebowanie", () => {
  test("F-21/K1: inwentaryzacja z brakiem względem optimum tworzy zapotrzebowanie submitted z notatką, a toast mówi o wysłaniu do logistyki", async ({
    page,
  }) => {
    const kierownik = await zalozKierownikaZPunktem(scena);
    await dodajOptimumKlasyka(scena, kierownik.punkt.id, "cream", 4);

    await zaloguj(page, kierownik.konto);
    await otworzWidokPos(page, "Inwentaryzacja");
    await ustawSmietanke(page, 1, false);
    await expect(page.getByText("Klasyki", { exact: true })).toBeVisible();
    await expect(page.getByText("Śmietanka: brak 3 (stan: 1/4)", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Zapisz inwentaryzację" }).click();

    await expect(komunikat(page, "Inwentaryzacja zapisana!")).toBeVisible();
    // W-75 B7 (#146): liczba braków z odmianą („1 brak”, „2 braki”, „5 braków”).
    await expect(komunikat(page, /^Wykryto \d+ (brak|braki|braków) — zapotrzebowanie wysłane do logistyki\.$/)).toBeVisible();
    await expect(zadanieInwentaryzacji(page)).toBeVisible();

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
    await otworzWidokPos(page, "Inwentaryzacja");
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
      await otworzWidokPos(page, "Inwentaryzacja");
      await ustawSmietanke(page, 1, zapis === 2);
      await page.getByRole("button", { name: "Zapisz inwentaryzację" }).click();
      await expect(komunikat(page, "Inwentaryzacja zapisana!")).toBeVisible();
      await expect(zadanieInwentaryzacji(page)).toBeVisible();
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
    await otworzWidokPos(page, "Inwentaryzacja");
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
    await otworzWidokPos(page, "Inwentaryzacja");
    await expect(krokSmaku(page, "Śmietanka")).toBeVisible();
    await krokSmaku(page, "Śmietanka").getByRole("button", { name: "Usuń Śmietanka" }).click();
    await expect(page.getByText("Wybierz smak z listy powyżej, aby dodać pozycję.")).toBeVisible();
    await page.getByRole("button", { name: "Zapisz inwentaryzację" }).click();

    await expect(komunikat(page, "Pusta inwentaryzacja")).toBeVisible({ timeout: 5_000 });
    expect(await liczbaInwentaryzacji(scena, kierownik.punkt.id)).toBe(1);
  });
});
