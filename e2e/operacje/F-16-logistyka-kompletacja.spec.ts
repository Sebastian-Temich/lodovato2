import type { Page } from "@playwright/test";
import { MROZNIA_ID, PRODUKT_SUCHY_SEED, atrapaMap, expect, karta, test, type KontoTestowe } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";
import { dzisWarszawa } from "../../src/lib/dataLokalna";

/** /logistics od logowania i widok Kompletacja wspólnym pomocnikiem (W-65 v2: zakładki „Zamówienia” nie ma; E-005). */
async function otworzKompletacje(page: Page, konto: KontoTestowe): Promise<void> {
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, konto);
  await otworzWidok(page, "logistyka.kompletacja");
}

// F-16: Logistyka – kolejka zamówień, kompletacja, załadunek na auto i przypisanie kierowcy
// (docs/00-analiza/funkcje/F-16.md, „Zachowanie do zachowania” K1–K4). Wejście: /logistics › Zamówienia,
// konto logistyka z własnym autem. Zamówienia B2B tworzy fikstura dla konta klienta B2B testu.
// N5 (issue #55, ADR-016/ADR-017): polityki logistyki naprawiają B-402, B-403 i B-404, więc K1–K4 nie mają
// już oznaczenia oczekiwanej porażki; oczekiwania bez zmian.

test.describe("F-16 Logistyka: kompletacja", () => {
  test("F-16/K1: logistyk przyjmuje zamówienie B2B submitted → status accepted i „Zamówienie przyjęte do realizacji”", async ({
    page,
    dane,
  }) => {
    const smak = await dane.smak("Kompletacja K1");
    const klient = await dane.konto("b2b_client", "Klient K1");
    const zamowienie = await dane.zamowienieB2b(klient.id, "submitted", [{ smak, ilosc: 2 }]);
    const { konto: logistyk } = await dane.kontoZAutem("logistics", "Logistyk");
    await otworzKompletacje(page, logistyk);

    const zam = karta(page, klient.imie);
    await expect(zam).toBeVisible();
    await zam.getByRole("button", { name: "Przyjmij zamówienie" }).click();

    await expect(page.getByText("Zamówienie przyjęte do realizacji")).toBeVisible();
    await expect
      .poll(async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienie, "status")).status)
      .toBe("accepted");
  });

  test("F-16/K2: zamówienie 5 kuwet przy 3 pełnych w mroźni → „Brakuje 2 szt. (Dostępne: 3)” i brak ruchów", async ({
    page,
    dane,
  }) => {
    const smak = await dane.smak("Kompletacja K2");
    const partia = await dane.partia(smak, { ilosc: 3, wiekGodzin: 72 });
    const klient = await dane.konto("b2b_client", "Klient K2");
    await dane.zamowienieB2b(klient.id, "accepted", [{ smak, ilosc: 5 }]);
    const { konto: logistyk } = await dane.kontoZAutem("logistics", "Logistyk");
    await otworzKompletacje(page, logistyk);

    const zam = karta(page, klient.imie);
    await expect(zam).toBeVisible();
    await zam.getByRole("button", { name: "Załaduj", exact: true }).click();

    await expect(
      page.getByText(`Brak wystarczającego stanu dla ${smak.nazwa}. Brakuje 2 szt. (Dostępne: 3)`),
    ).toBeVisible();
    const ruchy = await dane.ruchy(partia.id);
    expect(ruchy).toHaveLength(1);
    expect(ruchy[0].type).toBe("production");
  });

  test("F-16/K3: załadunek B2B smaku z partią < 18 h i „Załaduj mimo to” zapisuje alert warning o dojrzewaniu", async ({
    page,
    dane,
  }) => {
    const smak = await dane.smak("Kompletacja K3");
    await dane.partia(smak, { ilosc: 4, wiekGodzin: 2 });
    const klient = await dane.konto("b2b_client", "Klient K3");
    const zamowienie = await dane.zamowienieB2b(klient.id, "accepted", [{ smak, ilosc: 2 }]);
    const { konto: logistyk } = await dane.kontoZAutem("logistics", "Logistyk");
    await otworzKompletacje(page, logistyk);

    // N12 (W-61/K9, O-3): pełny numer zamówienia na kafelku i w alercie dojrzewania zamiast skrótu UUID.
    const { order_number: numer } = await dane.wiersz<{ order_number: string }>("b2b_orders", zamowienie, "order_number");
    expect(numer).toMatch(/^[0-9]{8}_[a-z0-9]{1,30}(_[0-9]+)?$/);
    const zam = karta(page, klient.imie);
    await expect(zam).toBeVisible();
    await expect(zam.getByText(numer, { exact: true })).toBeVisible();
    await zam.getByRole("button", { name: "Załaduj", exact: true }).click();
    const ostrzezenie = page.getByRole("alertdialog", { name: "Towar w fazie dojrzewania" });
    await expect(ostrzezenie).toBeVisible();
    await ostrzezenie.getByRole("button", { name: "Załaduj mimo to" }).click();

    await expect
      .poll(async () => (await dane.alerty(smak.nazwa)).length, { timeout: 10_000 })
      .toBe(1);
    const [alert] = await dane.alerty(smak.nazwa);
    expect(alert.type).toBe("warning");
    expect(alert.message).toContain("DOJRZEWANIA");
    expect(alert.message).toContain(`zamówienie ${numer} (`);
  });

  test("F-16/K4: przypisanie kierowcy po kompletacji tworzy punkt trasy kierowcy na dziś, zamówienie in_route", async ({
    page,
    dane,
  }) => {
    const kategoria = dane.nazwa("Kategoria");
    const smak = await dane.smak("Kompletacja K4", { kategoria });
    const partia = await dane.partia(smak, { ilosc: 4, wiekGodzin: 72 });
    const punkt = await dane.lokalizacja("pos", "Punkt K4");
    const { konto: logistyk, auto: autoLogistyka } = await dane.kontoZAutem("logistics", "Logistyk");
    const { konto: kierowca } = await dane.kontoZAutem("driver", "Kierowca");
    const zapotrzebowanie = await dane.zapotrzebowanie(punkt, logistyk.id, "accepted", [
      { typ: "category", klucz: kategoria, ilosc: 2 },
    ]);
    await otworzKompletacje(page, logistyk);

    await karta(page, punkt.nazwa).getByRole("button", { name: "Skompletuj" }).click();
    const kompletacja = page.getByRole("dialog", { name: `Kompletacja: ${punkt.nazwa}` });
    const wierszSmaku = kompletacja.locator("div.py-1").filter({ hasText: smak.nazwa });
    await wierszSmaku.locator("button:has(svg.lucide-plus)").click();
    await wierszSmaku.locator("button:has(svg.lucide-plus)").click();
    await kompletacja.getByRole("button", { name: "Załaduj na pojazd" }).click();
    await expect(page.getByText("Towar skompletowany i załadowany")).toBeVisible();
    await expect.poll(() => dane.stan(partia.id, autoLogistyka.id)).toBe(2);
    expect(await dane.stan(partia.id, MROZNIA_ID)).toBe(2);

    const przypisanie = page.getByRole("dialog", { name: "Przypisz do kierowcy" });
    await przypisanie.getByRole("combobox").click();
    await page.getByRole("option", { name: kierowca.imie }).click();
    await przypisanie.getByRole("button", { name: "Przypisz" }).click();

    await expect(page.getByText("Trasa przypisana do kierowcy")).toBeVisible();
    await expect.poll(async () => (await dane.punktyKierowcy(kierowca.id)).length).toBe(1);
    const [punktTrasy] = await dane.punktyKierowcy(kierowca.id);
    expect(punktTrasy).toMatchObject({ delivery_date: dzisWarszawa(), status: "pending", location_id: punkt.id });
    expect((await dane.wiersz<{ status: string }>("pos_requests", zapotrzebowanie, "status")).status).toBe("in_route");
  });

  test("F-16/K4 (stan obecny): kompletacja zapotrzebowania punktu ładuje wybrane kuwety z mroźni na auto logistyka", async ({
    page,
    dane,
  }) => {
    const kategoria = dane.nazwa("Kategoria");
    const smak = await dane.smak("Kompletacja K4b", { kategoria });
    const partia = await dane.partia(smak, { ilosc: 4, wiekGodzin: 72 });
    const punkt = await dane.lokalizacja("pos", "Punkt K4b");
    const { konto: logistyk, auto: autoLogistyka } = await dane.kontoZAutem("logistics", "Logistyk");
    const zapotrzebowanie = await dane.zapotrzebowanie(punkt, logistyk.id, "accepted", [
      { typ: "category", klucz: kategoria, ilosc: 2 },
    ]);
    await otworzKompletacje(page, logistyk);

    await karta(page, punkt.nazwa).getByRole("button", { name: "Skompletuj" }).click();
    const kompletacja = page.getByRole("dialog", { name: `Kompletacja: ${punkt.nazwa}` });
    const wierszSmaku = kompletacja.locator("div.py-1").filter({ hasText: smak.nazwa });
    await expect(kompletacja.getByRole("button", { name: "Załaduj na pojazd" })).toBeDisabled();
    await wierszSmaku.locator("button:has(svg.lucide-plus)").click();
    await wierszSmaku.locator("button:has(svg.lucide-plus)").click();
    await kompletacja.getByRole("button", { name: "Załaduj na pojazd" }).click();

    await expect(page.getByText("Towar skompletowany i załadowany")).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Przypisz do kierowcy" })).toBeVisible();
    await expect.poll(() => dane.stan(partia.id, autoLogistyka.id)).toBe(2);
    expect(await dane.stan(partia.id, MROZNIA_ID)).toBe(2);
    const zaladunek = (await dane.ruchy(partia.id)).filter((r) => r.type === "dispatch");
    expect(zaladunek).toHaveLength(1);
    expect(zaladunek[0]).toMatchObject({ from_location: MROZNIA_ID, to_location: autoLogistyka.id, quantity: 2 });
    await expect
      .poll(async () => (await dane.wiersz<{ status: string }>("pos_requests", zapotrzebowanie, "status")).status)
      .toBe("ready_for_dispatch");
  });

  // N9 (issue #85, ADR-027 pkt 4; W-46/K6, R6, R7): braki lodów w kompletacji, produkt suchy tylko jako
  // informacja, załadunek od jednej kuwety.
  test("W-46/K6: kompletacja od jednej kuwety, produkt suchy jako informacja „Brakuje 1 szt. — produkt suchy, poza kompletacją z mroźni”", async ({
    page,
    dane,
  }) => {
    const kategoria = dane.nazwa("Kategoria");
    const smak = await dane.smak("Kompletacja N9", { kategoria });
    const partia = await dane.partia(smak, { ilosc: 4, wiekGodzin: 72 });
    const punkt = await dane.lokalizacja("pos", "Punkt N9");
    const { konto: logistyk, auto: autoLogistyka } = await dane.kontoZAutem("logistics", "Logistyk");
    const zapotrzebowanie = await dane.zapotrzebowanie(punkt, logistyk.id, "accepted", [
      { typ: "category", klucz: kategoria, ilosc: 2 },
      { typ: "dry", klucz: PRODUKT_SUCHY_SEED.id, ilosc: 1 },
    ]);
    await otworzKompletacje(page, logistyk);

    await karta(page, punkt.nazwa).getByRole("button", { name: "Skompletuj" }).click();
    const kompletacja = page.getByRole("dialog", { name: `Kompletacja: ${punkt.nazwa}` });
    const przycisk = kompletacja.getByRole("button", { name: "Załaduj na pojazd" });

    await expect(kompletacja.getByText("0/2", { exact: true })).toBeVisible();
    await expect(kompletacja.getByText(PRODUKT_SUCHY_SEED.nazwa, { exact: true })).toBeVisible();
    await expect(
      kompletacja.getByText("Brakuje 1 szt. — produkt suchy, poza kompletacją z mroźni", { exact: true }),
    ).toBeVisible();
    await expect(kompletacja.getByText("0/2 szt.", { exact: true })).toBeVisible();
    await expect(przycisk).toBeDisabled();

    const wierszSmaku = kompletacja.locator("div.py-1").filter({ hasText: smak.nazwa });
    await wierszSmaku.locator("button:has(svg.lucide-plus)").click();
    await expect(kompletacja.getByText("1/2", { exact: true })).toBeVisible();
    await expect(kompletacja.getByText("1/2 szt.", { exact: true })).toBeVisible();
    await expect(przycisk).toBeEnabled();
    await przycisk.click();

    await expect(page.getByText("Towar skompletowany i załadowany")).toBeVisible();
    await expect.poll(() => dane.stan(partia.id, autoLogistyka.id)).toBe(1);
    expect(await dane.stan(partia.id, MROZNIA_ID)).toBe(3);
    await expect
      .poll(async () => (await dane.wiersz<{ status: string }>("pos_requests", zapotrzebowanie, "status")).status)
      .toBe("ready_for_dispatch");
  });
});
