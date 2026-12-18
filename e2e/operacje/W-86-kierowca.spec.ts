import type { Browser, Page } from "@playwright/test";
import { atrapaMap, expect, karta, test } from "../fikstury/dane-operacje";
import { aktualizuj, pobierz } from "../fikstury/dane-admin";
import { KONTA, zaloguj, type Konto } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import { filtrKierowcyTras, wybierzKierowceTras } from "../wspolne/trasy";

// W-86 (issue #230, T66.1; docs/00-intake/funkcje/W-86.md; ADR-040 pkt 5, 6): kierowca z pełnym panelem
// logistyki na ekranie. Każdy przebieg wchodzi od logowania przez wspólny pomocnik otworzWidok
// (e2e/wspolne/menu.ts), układ biurowy 1280×800.
// - K1: kierowca i logistyk z domyślną matrycą mają w /logistics identyczne menu.
// - K2: kierowca na tablicy przyjmuje zamówienie B2B, oznacza je jako spakowane i ładuje z wyborem
//   kierowcy: „Do przyjęcia” → „Do spakowania” → „Do załadunku” → „W trasie”.
// - K3: administrator wyłącza kierowcy „Kompletację” na ekranie „Uprawnienia”: kierowca nie ma pozycji
//   (adres przekierowuje na pierwszy dostępny widok), logistyk ją ma.
// - K6: kierowca A (i logistyk) w „Trasach” widzi trasy kierowców A i B; filtr „Kierowca” zawęża listę.
// Matryca wraca do wartości startowych (wszystkie pary włączone) przed i po każdym teście, jak w
// e2e/admin/W-69-uprawnienia.spec.ts.

/** Wartości startowe matrycy: każde wyłączone pole z powrotem włączone. */
async function przywrocMatryce(): Promise<void> {
  await aktualizuj("uprawnienia_widokow", "dozwolony=eq.false", { dozwolony: true });
  expect(await pobierz("uprawnienia_widokow", "select=widok&dozwolony=eq.false"), "matryca startowa").toEqual([]);
}

/** Pozycje widocznego menu panelu: [klucz, etykieta] w kolejności. */
async function pozycjeMenu(page: Page): Promise<(string | null)[][]> {
  const menu = page.getByRole("navigation", { name: "Menu panelu" }).filter({ visible: true });
  await expect(menu).toHaveCount(1);
  return menu
    .locator("[data-widok]")
    .evaluateAll((el) => el.map((e) => [e.getAttribute("data-widok"), e.getAttribute("data-etykieta")]));
}

/** Strona w osobnym kontekście przeglądarki (drugi użytkownik), zalogowana kontem `konto`. */
async function sesja(browser: Browser, konto: Konto): Promise<Page> {
  const kontekst = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const strona = await kontekst.newPage();
  await atrapaMap(strona);
  await strona.goto("/login");
  await zaloguj(strona, konto);
  return strona;
}

test.use({ viewport: { width: 1280, height: 800 } });
test.beforeEach(przywrocMatryce);
test.afterEach(przywrocMatryce);

test.describe("W-86 Kierowca z pełnym panelem logistyki", () => {
  test("W-86/K1: kierowca i logistyk z domyślną matrycą mają w /logistics identyczne menu", async ({ page, browser }) => {
    const menu: Record<string, (string | null)[][]> = {};
    for (const konto of [KONTA.logistics, KONTA.driver]) {
      const strona = konto === KONTA.logistics ? page : await sesja(browser, konto);
      try {
        if (strona === page) {
          await atrapaMap(page);
          await page.goto("/login");
          await zaloguj(page, konto);
        }
        await otworzWidok(strona, "logistyka.trasy");
        await expect(strona).toHaveURL(/\/logistics\?(.*&)?widok=trasy(&|$)/);
        menu[konto.rola] = await pozycjeMenu(strona);
      } finally {
        if (strona !== page) await strona.context().close();
      }
    }

    expect(menu.driver).toEqual(menu.logistics);
    expect(menu.driver).toEqual([
      ["logistyka.pulpit", "Pulpit"],
      ["logistyka.kompletacja", "Kompletacja"],
      ["logistyka.auto", "Auto"],
      ["logistyka.trasy", "Trasy"],
      ["logistyka.zwroty", "Zwroty i puste"],
      ["logistyka.mroznia", "Stan mroźni"],
      ["logistyka.instrukcja", "Instrukcja"],
    ]);
  });

  test("W-86/K2: kierowca przyjmuje zamówienie B2B, oznacza jako spakowane i ładuje z wyborem kierowcy: Do spakowania → Do załadunku → W trasie", async ({
    page,
    dane,
  }) => {
    test.setTimeout(90_000);
    const { konto: kierowca } = await dane.kontoZAutem("driver", "Kierowca W86 tablica");
    const { konto: drugiKierowca, auto: autoDrugiego } = await dane.kontoZAutem("driver", "Kierowca W86 trasa");
    const klient = await dane.konto("b2b_client", "Klient W86");
    // Lokalizacja dostawy klienta: bez niej zaladuj_z_kierowca odmawia („Klient nie ma lokalizacji dostawy.”).
    await dane.lokalizacja("b2b_virtual", "Hurt W86", klient.id);
    const smak = await dane.smak("Tablica W86");
    const partia = await dane.partia(smak, { ilosc: 4, wiekGodzin: 72 });
    const zamowienie = await dane.zamowienieB2b(klient.id, "submitted", [{ smak, ilosc: 2 }]);
    const status = async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status;

    await atrapaMap(page);
    await page.goto("/login");
    await zaloguj(page, kierowca);
    await otworzWidok(page, "logistyka.kompletacja");
    await expect(page).toHaveURL(/\/logistics\?(.*&)?widok=kompletacja(&|$)/);
    const kafel = (kolumna: string) =>
      page
        .getByRole("region", { name: kolumna })
        .locator("div.border-2")
        .filter({ has: page.getByText(klient.imie, { exact: true }) });

    // Przyjęcie: „Do przyjęcia” → „Do spakowania”.
    await kafel("Do przyjęcia").getByRole("button", { name: "Przyjmij zamówienie" }).click();
    await expect(page.getByText("Zamówienie przyjęte do realizacji")).toBeVisible();
    await expect(kafel("Do spakowania")).toHaveCount(1);
    await expect.poll(status).toBe("accepted");

    // Spakowane: „Do spakowania” → „Do załadunku”.
    await kafel("Do spakowania").getByRole("button", { name: "Spakowane" }).click();
    await expect(page.getByText("Zamówienie oznaczone jako spakowane")).toBeVisible();
    await expect(kafel("Do załadunku")).toHaveCount(1);
    await expect.poll(status).toBe("ready_for_dispatch");

    // Załaduj z wyborem kierowcy (W-85 R7): „Do załadunku” → „W trasie”.
    await kafel("Do załadunku").getByRole("button", { name: "Załaduj na auto" }).click();
    const okno = page.getByRole("dialog", { name: "Załaduj na auto" });
    await okno.getByRole("combobox", { name: "Kierowca" }).click();
    await page.getByRole("option").filter({ hasText: drugiKierowca.imie }).click();
    await okno.getByRole("button", { name: "Załaduj", exact: true }).click();
    await expect(okno).toHaveCount(0);
    await expect(kafel("W trasie").getByText(`Kierowca: ${drugiKierowca.imie}`, { exact: true })).toBeVisible();
    await expect(kafel("Do załadunku")).toHaveCount(0);
    await expect.poll(status).toBe("in_route");
    expect(await dane.stan(partia.id, autoDrugiego.id)).toBe(2);
  });

  test("W-86/K3: po wyłączeniu kierowcy „Kompletacji” na ekranie „Uprawnienia” kierowca nie ma pozycji, a logistyk ją ma", async ({
    page,
    browser,
  }) => {
    test.setTimeout(90_000);
    await zaloguj(page, KONTA.admin);
    await otworzWidok(page, "admin.uprawnienia");
    const przelacznik = page.getByRole("switch", { name: "Rola Kierowca, widok Kompletacja", exact: true });
    await expect(przelacznik).toBeChecked();
    await przelacznik.click();
    await expect(przelacznik).not.toBeChecked();
    await page.getByRole("button", { name: "Zapisz", exact: true }).click();
    await expect(page.getByText("Uprawnienia zapisane", { exact: true })).toBeVisible();

    const kierowca = await sesja(browser, KONTA.driver);
    try {
      await expect(kierowca.locator('[data-widok="logistyka.pulpit"]')).toBeVisible();
      await expect(kierowca.locator('[data-widok="logistyka.kompletacja"]')).toHaveCount(0);
      await expect(kierowca.locator('[data-widok="logistyka.trasy"]')).toBeVisible();
      await kierowca.goto("/logistics?widok=kompletacja");
      await expect(kierowca).toHaveURL(/\/logistics\?widok=pulpit$/);
      await expect(kierowca.getByRole("heading", { level: 1, name: "Kompletacja" })).toHaveCount(0);
    } finally {
      await kierowca.context().close();
    }

    const logistyk = await sesja(browser, KONTA.logistics);
    try {
      await otworzWidok(logistyk, "logistyka.kompletacja");
      await expect(logistyk.getByRole("heading", { level: 1, name: "Kompletacja" })).toBeVisible();
    } finally {
      await logistyk.context().close();
    }
  });

  test("W-86/K6: kierowca A i logistyk w „Trasach” widzą trasy kierowców A i B; filtr „Kierowca” zawęża listę", async ({
    page,
    browser,
    dane,
  }) => {
    test.setTimeout(90_000);
    const { konto: kierowcaA } = await dane.kontoZAutem("driver", "Kierowca W86 A");
    const { konto: kierowcaB } = await dane.kontoZAutem("driver", "Kierowca W86 B");
    const logistyk = await dane.konto("logistics", "Logistyk W86");
    const punktA = await dane.lokalizacja("pos", "Punkt trasy A");
    const punktB = await dane.lokalizacja("pos", "Punkt trasy B");
    await dane.punktDostawy({ kierowcaId: kierowcaA.id, odbiorca: punktA, pozycje: [] });
    await dane.punktDostawy({ kierowcaId: kierowcaB.id, odbiorca: punktB, pozycje: [] });

    for (const konto of [kierowcaA, logistyk]) {
      const strona = konto === kierowcaA ? page : await sesja(browser, konto);
      try {
        if (strona === page) {
          await atrapaMap(page);
          await page.goto("/login");
          await zaloguj(page, konto);
        }
        await otworzWidok(strona, "logistyka.trasy");

        // Domyślnie wszyscy kierowcy: przystanki tras A i B.
        await expect(filtrKierowcyTras(strona)).toHaveText("Wszyscy kierowcy");
        for (const punkt of [punktA, punktB]) {
          await expect(karta(strona, punkt.nazwa).getByRole("button", { name: "ROZPOCZNIJ" })).toBeVisible();
        }

        // Filtr „Kierowca”: tylko trasa B, potem tylko trasa A.
        await wybierzKierowceTras(strona, kierowcaB.imie);
        await expect(karta(strona, punktB.nazwa).getByRole("button", { name: "ROZPOCZNIJ" })).toBeVisible();
        await expect(strona.getByText(punktA.nazwa, { exact: true })).toHaveCount(0);
        await expect(strona.getByText("Punkty Dostawy (1 pozostało)")).toBeVisible();

        await wybierzKierowceTras(strona, kierowcaA.imie);
        await expect(karta(strona, punktA.nazwa).getByRole("button", { name: "ROZPOCZNIJ" })).toBeVisible();
        await expect(strona.getByText(punktB.nazwa, { exact: true })).toHaveCount(0);
      } finally {
        if (strona !== page) await strona.context().close();
      }
    }
  });
});
