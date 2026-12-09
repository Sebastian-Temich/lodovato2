import { expect, test, type Locator, type Page } from "@playwright/test";
import { zaloguj } from "../fikstury/konta";
import {
  dodajZamowienieB2B,
  nowaScena,
  odczytajZamowienie,
  sprzatnij,
  zalozKonto,
  type Scena,
  type StatusB2B,
} from "../fikstury/dane-pos-b2b";
import { komunikat, otworzZakladkeB2B } from "./nawigacja";

// F-26 (docs/00-analiza/funkcje/F-26.md), kryteria K1–K4 z „Zachowania do zachowania”; issue #14.
// Każdy test ma własnego klienta hurtowego (fikstura) z zamówieniami w potrzebnych statusach, więc
// anulowanie nie zmienia zamówień seeda, z których korzystają testy panelu admina.

let scena: Scena;

test.beforeEach(() => {
  scena = nowaScena();
});

test.afterEach(async () => {
  await sprzatnij(scena);
});

/** Numer zamówienia z bazy (N12, W-61/K9, ADR-030): `b2b_orders.order_number`. */
async function numerZamowienia(id: string): Promise<string> {
  const { data, error } = await scena.db.from("b2b_orders").select("order_number").eq("id", id).single();
  expect(error).toBeNull();
  expect(data?.order_number).toMatch(FORMAT_NUMERU);
  return data!.order_number as string;
}

/** Format numeru zamówienia z ADR-030: `RRRRMMDD_klient` z opcjonalnym `_N`. */
const FORMAT_NUMERU = /^[0-9]{8}_[a-z0-9]{1,30}(_[0-9]+)?$/;

/** Karta zamówienia na liście „Zamówienia” (tytuł: numer zamówienia). */
function kartaZamowienia(page: Page, numer: string): Locator {
  return page.locator("div.border-2").filter({ has: page.getByText(numer, { exact: true }) });
}

/** Numery zamówień widoczne na liście „Zamówienia” (tytuły kart). */
function numeryNaLiscie(page: Page): Locator {
  return page.getByText(FORMAT_NUMERU);
}

test.describe("F-26: klient hurtowy – pulpit, lista zamówień i anulowanie", () => {
  test("F-26/K1: anulowanie zamówienia submitted daje status cancelled, nieaktywne rezerwacje i toast „Zamówienie anulowane”", async ({
    page,
  }) => {
    const klient = await zalozKonto(scena, "b2b_client");
    const id = await dodajZamowienieB2B(scena, klient.userId, "submitted", "smietanka", 2, "E2E F-26/K1");
    expect(await odczytajZamowienie(scena, id)).toEqual({ status: "submitted", rezerwacje: 1, rezerwacjeAktywne: 1 });

    await zaloguj(page, klient.konto);
    await otworzZakladkeB2B(page, "Zamówienia");
    const numer = await numerZamowienia(id);
    const karta = kartaZamowienia(page, numer);
    await karta.getByText(numer, { exact: true }).click();
    await expect(karta.getByText("Pozycje", { exact: true })).toBeVisible();
    await karta.getByRole("button", { name: "Anuluj zamówienie" }).click();

    const pytanie = page.getByRole("alertdialog", { name: "Anulować zamówienie?" });
    await expect(pytanie).toBeVisible();
    await expect(pytanie.getByRole("button", { name: "Nie", exact: true })).toBeVisible();
    await pytanie.getByRole("button", { name: "Tak, anuluj" }).click();

    await expect(komunikat(page, "Zamówienie anulowane")).toBeVisible();
    await expect(komunikat(page, "Zarezerwowany towar został zwrócony do puli.")).toBeVisible();
    await expect.poll(() => odczytajZamowienie(scena, id)).toEqual({
      status: "cancelled",
      rezerwacje: 1,
      rezerwacjeAktywne: 0,
    });
  });

  test("F-26/K2: zamówienie accepted nie ma przycisku anulowania", async ({ page }) => {
    const klient = await zalozKonto(scena, "b2b_client");
    const id = await dodajZamowienieB2B(scena, klient.userId, "accepted", "smietanka", 1, "E2E F-26/K2");

    await zaloguj(page, klient.konto);
    await otworzZakladkeB2B(page, "Zamówienia");
    const numer = await numerZamowienia(id);
    const karta = kartaZamowienia(page, numer);
    await expect(karta.getByText("Przyjęte do realizacji")).toBeVisible();
    await karta.getByText(numer, { exact: true }).click();

    await expect(karta.getByText("Pozycje", { exact: true })).toBeVisible();
    await expect(karta.getByRole("button", { name: "Anuluj zamówienie" })).toHaveCount(0);
  });

  test("F-26/K3: filtr „Historia” pokazuje tylko zamówienia dostarczone, częściowe, anulowane i odrzucone", async ({
    page,
  }) => {
    const klient = await zalozKonto(scena, "b2b_client");
    const statusy: StatusB2B[] = [
      "submitted",
      "accepted",
      "ready_for_dispatch",
      "in_route",
      "delivered",
      "partial",
      "cancelled",
      "rejected",
    ];
    const zamowienia = new Map<StatusB2B, string>();
    for (const status of statusy) {
      zamowienia.set(status, await dodajZamowienieB2B(scena, klient.userId, status, "smietanka", 1, `E2E F-26/K3 ${status}`));
    }
    const numerStatusu = new Map<StatusB2B, string>();
    for (const [status, id] of zamowienia) numerStatusu.set(status, await numerZamowienia(id));
    const numery = (lista: StatusB2B[]) => lista.map((s) => numerStatusu.get(s)!).sort();

    await zaloguj(page, klient.konto);
    await otworzZakladkeB2B(page, "Zamówienia");
    await expect(numeryNaLiscie(page)).toHaveCount(4);
    expect((await numeryNaLiscie(page).allTextContents()).sort()).toEqual(
      numery(["submitted", "accepted", "ready_for_dispatch", "in_route"]),
    );

    await page.getByRole("button", { name: "Historia", exact: true }).click();

    await expect(numeryNaLiscie(page)).toHaveCount(4);
    expect((await numeryNaLiscie(page).allTextContents()).sort()).toEqual(
      numery(["delivered", "partial", "cancelled", "rejected"]),
    );
  });

  test("F-26/K4: klient bez zamówień widzi na pulpicie „Brak zamówień”", async ({ page }) => {
    const klient = await zalozKonto(scena, "b2b_client");

    await zaloguj(page, klient.konto);
    await otworzZakladkeB2B(page, "Pulpit");

    await expect(page.getByText("Złóż zamówienie", { exact: true })).toBeVisible();
    await expect(page.getByText("Historia zamówień", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ostatnie zamówienia" })).toBeVisible();
    await expect(page.getByText("Brak zamówień", { exact: true })).toBeVisible();
    await expect(page.getByText(/^Masz \d+ aktywn/)).toHaveCount(0);
  });
});
