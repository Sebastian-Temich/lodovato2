import type { Browser, Page } from "@playwright/test";
import { atrapaMap, expect, karta, test, type KontoTestowe } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// W-85 (issue #222, T64; docs/00-intake/funkcje/W-85.md; ADR-039): dostawę potwierdza odbiorca.
// Każdy przebieg wchodzi od logowania przez wspólny pomocnik otworzWidok (e2e/wspolne/menu.ts):
// /logistics?widok=kompletacja (logistyk „Załaduj” z wyborem kierowcy), /logistics?widok=trasy
// (kierowca bez potwierdzenia), /b2b?widok=dostawy (klient) i /pos?widok=dostawy (kierownik punktu).
// - K1: „Załaduj” bez kierowcy zablokowane („Wybierz kierowcę.”), z kierowcą karta w „W trasie”.
// - K2, K3: klient widzi dostawę „W drodze”, potwierdza w oknie Z1, „Dostawa potwierdzona.”, towar u niego.
// - K4: kierownik punktu potwierdza dostawę w „Dostawach” punktu.
// - K6: drugie potwierdzenie (inne urządzenie odbiorcy) daje „Ta dostawa jest już potwierdzona.”.
// - K7: kierowca w „Trasach” nie ma przycisku potwierdzenia ani pola podpisu.
// Dane testu kluczem service_role (fikstura dane-operacje), konta i lokalizacje z unikalnym znacznikiem.

async function zalogujNaWidok(page: Page, konto: KontoTestowe, widok: Parameters<typeof otworzWidok>[1]): Promise<void> {
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, konto);
  await otworzWidok(page, widok);
}

/** Strona w osobnym kontekście przeglądarki (drugie urządzenie), zamykana po `krok`. */
async function naInnymUrzadzeniu(browser: Browser, krok: (strona: Page) => Promise<void>): Promise<void> {
  const kontekst = await browser.newContext();
  try {
    await krok(await kontekst.newPage());
  } finally {
    await kontekst.close();
  }
}

function wDrodze(page: Page) {
  return page.getByRole("region", { name: "W drodze" });
}

/** „Potwierdzam dostawę” na jedynej karcie „W drodze” i okno Z1 z fokusem na „Anuluj”. */
async function otworzOknoPotwierdzenia(page: Page) {
  await wDrodze(page).locator("[data-dostawa]").getByRole("button", { name: "Potwierdzam dostawę" }).click();
  const okno = page.getByRole("alertdialog", { name: "Potwierdzenie dostawy" });
  await expect(okno).toBeVisible();
  return okno;
}

test.describe("W-85 Dostawa potwierdzana przez odbiorcę", () => {
  test("W-85/K1, K2, K3, K7: logistyk ładuje zamówienie B2B z kierowcą, kierowca nie potwierdza, klient potwierdza dostawę", async ({
    page,
    browser,
    dane,
  }) => {
    test.setTimeout(120_000);
    const logistyk = await dane.konto("logistics", "Logistyk W85");
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca W85");
    const klient = await dane.konto("b2b_client", "Klient W85");
    const odbiorca = await dane.lokalizacja("b2b_virtual", "Hurt W85", klient.id);
    const smak = await dane.smak("Dostawa W85");
    const partia = await dane.partia(smak, { ilosc: 5, wiekGodzin: 72 });
    const zamowienie = await dane.zamowienieB2b(klient.id, "ready_for_dispatch", [{ smak, ilosc: 2 }]);
    const { order_number: numer } = await dane.wiersz<{ order_number: string }>("b2b_orders", zamowienie, "order_number");

    // K1: Kompletacja, „Załaduj na auto”: bez kierowcy zablokowane, po wyborze karta w „W trasie”.
    await zalogujNaWidok(page, logistyk, "logistyka.kompletacja");
    await expect(page).toHaveURL(/\/logistics\?(.*&)?widok=kompletacja(&|$)/);
    const doZaladunku = page.getByRole("region", { name: "Do załadunku" });
    const kafel = doZaladunku.locator("div.border-2").filter({ has: page.getByText(klient.imie, { exact: true }) });
    await kafel.getByRole("button", { name: "Załaduj na auto" }).click();
    const okno = page.getByRole("dialog", { name: "Załaduj na auto" });
    await expect(okno.getByText(smak.nazwa, { exact: true })).toBeVisible();
    await okno.getByRole("button", { name: "Załaduj", exact: true }).click();
    await expect(okno.getByRole("alert")).toHaveText("Wybierz kierowcę.");
    expect((await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status).toBe("ready_for_dispatch");

    await okno.getByRole("combobox", { name: "Kierowca" }).click();
    await page.getByRole("option").filter({ hasText: kierowca.imie }).click();
    await okno.getByRole("button", { name: "Załaduj", exact: true }).click();
    await expect(okno).toHaveCount(0);
    const wTrasie = page
      .getByRole("region", { name: "W trasie" })
      .locator("div.border-2")
      .filter({ has: page.getByText(klient.imie, { exact: true }) });
    await expect(wTrasie.getByText(`Kierowca: ${kierowca.imie}`, { exact: true })).toBeVisible();
    await expect.poll(async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status).toBe("in_route");
    expect(await dane.stan(partia.id, auto.id)).toBe(2);

    // K7: kierowca widzi przystanek z towarem, bez potwierdzenia i bez podpisu. Przystanek B2B z
    // zaladuj_z_kierowca nosi nazwę klienta (profiles.name), nie nazwę jego lokalizacji.
    await naInnymUrzadzeniu(browser, async (strona) => {
      await zalogujNaWidok(strona, kierowca, "logistyka.trasy");
      await karta(strona, klient.imie).getByRole("button", { name: "ROZPOCZNIJ" }).click();
      await expect(strona.getByText("Towar do wydania (2 szt)")).toBeVisible();
      await expect(strona.getByRole("link", { name: `Nawiguj do: ${klient.imie} (otwiera Google Maps)` })).toBeVisible();
      await expect(strona.getByRole("button", { name: /potwierd/i })).toHaveCount(0);
      await expect(strona.getByText(/podpis/i)).toHaveCount(0);
      await expect(strona.locator("canvas")).toHaveCount(0);
    });

    // K2, K3: klient w „Dostawach” (/b2b?widok=dostawy) widzi dostawę „W drodze” i ją potwierdza.
    await naInnymUrzadzeniu(browser, async (strona) => {
      await zalogujNaWidok(strona, klient, "b2b.dostawy");
      await expect(strona).toHaveURL(/\/b2b\?(.*&)?widok=dostawy(&|$)/);
      const dostawa = wDrodze(strona).locator("[data-dostawa]");
      await expect(dostawa).toHaveCount(1);
      await expect(dostawa.getByText(`Dostawa od: ${auto.nazwa}`, { exact: true })).toBeVisible();
      await expect(dostawa.getByText(numer, { exact: true })).toBeVisible();
      await expect(dostawa.getByText(smak.nazwa, { exact: true })).toBeVisible();
      await expect(dostawa.getByText("2 szt.", { exact: true })).toBeVisible();

      const oknoPotwierdzenia = await otworzOknoPotwierdzenia(strona);
      await expect(oknoPotwierdzenia).toContainText(`Potwierdzić dostawę zamówienia ${numer}? Tej operacji nie można cofnąć.`);
      await expect(oknoPotwierdzenia.getByRole("button", { name: "Anuluj" })).toBeFocused();
      await oknoPotwierdzenia.getByRole("button", { name: "Tak, potwierdzam" }).click();

      await expect(strona.getByText("Dostawa potwierdzona.", { exact: true })).toBeVisible();
      await expect(wDrodze(strona).getByText("Brak dostaw w drodze.", { exact: true })).toBeVisible();
      const historia = strona.getByRole("region", { name: "Historia" });
      await expect(historia.getByText(numer, { exact: true })).toBeVisible();
      await expect(historia.getByText(/^Potwierdzona/)).toBeVisible();
    });

    await expect.poll(async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status).toBe("delivered");
    expect(await dane.stan(partia.id, odbiorca.id)).toBe(2);
    expect(await dane.stan(partia.id, auto.id)).toBe(0);
    // Kompletacja logistyka: karta znika z „W trasie” bez przeładowania (zmiany na żywo, ADR-033).
    await expect(wTrasie).toHaveCount(0, { timeout: 45_000 });
  });

  test("W-85/K4, K6: kierownik punktu potwierdza dostawę w „Dostawach” punktu; drugie potwierdzenie z innego urządzenia jest odrzucone", async ({
    page,
    browser,
    dane,
  }) => {
    test.setTimeout(120_000);
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca W85 punkt");
    const kierownik = await dane.konto("pos_leader", "Kierownik W85");
    const punkt = await dane.lokalizacja("pos", "Punkt W85", kierownik.id);
    const smak = await dane.smak("Dostawa W85 punkt");
    const partia = await dane.partia(smak, { ilosc: 3, wiekGodzin: 72 });
    await dane.naAuto(partia, auto, 3);
    const zapotrzebowanie = await dane.zapotrzebowanie(punkt, kierownik.id, "in_route", []);
    const zlecenie = await dane.zlecenie("pos", punkt, zapotrzebowanie);
    const przystanek = await dane.punktDostawy({ kierowcaId: kierowca.id, odbiorca: punkt, zlecenieId: zlecenie, pozycje: [{ partia, ilosc: 3 }] });

    // To samo konto kierownika na dwóch urządzeniach: oba z otwartą listą „W drodze”.
    await zalogujNaWidok(page, kierownik, "pos.dostawy");
    await expect(page).toHaveURL(/\/pos\?(.*&)?widok=dostawy(&|$)/);
    await expect(wDrodze(page).locator(`[data-dostawa="${przystanek}"]`).getByText(smak.nazwa, { exact: true })).toBeVisible();
    const oknoPierwsze = await otworzOknoPotwierdzenia(page);

    await naInnymUrzadzeniu(browser, async (strona) => {
      await zalogujNaWidok(strona, kierownik, "pos.dostawy");
      const okno = await otworzOknoPotwierdzenia(strona);
      await okno.getByRole("button", { name: "Tak, potwierdzam" }).click();
      await expect(strona.getByText("Dostawa potwierdzona.", { exact: true })).toBeVisible();
    });
    await expect.poll(async () => (await dane.wiersz<{ status: string }>("pos_requests", zapotrzebowanie, "status")).status).toBe("delivered");

    // K6: pierwsze urządzenie potwierdza tę samą dostawę po raz drugi.
    await oknoPierwsze.getByRole("button", { name: "Tak, potwierdzam" }).click();
    await expect(page.getByText("Ta dostawa jest już potwierdzona.", { exact: true })).toBeVisible();
    await expect(wDrodze(page).getByText("Brak dostaw w drodze.", { exact: true })).toBeVisible();

    // Jedno potwierdzenie: jeden ruch dostawy auto → punkt, cały towar u odbiorcy.
    const dostawy = (await dane.ruchy(partia.id)).filter((r) => r.type === "delivery");
    expect(dostawy).toHaveLength(1);
    expect(dostawy[0]).toMatchObject({ from_location: auto.id, to_location: punkt.id, quantity: 3 });
    expect(await dane.stan(partia.id, punkt.id)).toBe(3);
    expect(
      await dane.wiersz<{ status: string; recipient_confirmed: boolean }>("delivery_points", przystanek, "status, recipient_confirmed"),
    ).toMatchObject({ status: "delivered", recipient_confirmed: true });
  });
});
