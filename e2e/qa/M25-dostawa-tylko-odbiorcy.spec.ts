import type { Page } from "@playwright/test";
import { atrapaMap, expect, test, type KontoTestowe } from "../fikstury/dane-operacje";
import { zaloguj } from "../fikstury/konta";
import { otworzWidok } from "../wspolne/menu";

// QA M25 (N16, W-85, ADR-039; scenariusze O-2 i O-4 planu): przepływ między dwoma odbiorcami tej
// samej trasy. Kierowca wiezie jednym autem towar do dwóch klientów hurtowych. Każdy klient widzi w
// „Dostawach” tylko swoją dostawę i potwierdza tylko ją: potwierdzenie klienta B przenosi z auta
// wyłącznie jego towar, a przystanek, zamówienie i towar klienta A czekają na A.
// Dane kluczem service_role (fikstura dane-operacje), konta i lokalizacje z unikalnym znacznikiem.

async function zalogujNaDostawy(page: Page, konto: KontoTestowe): Promise<void> {
  await atrapaMap(page);
  await page.goto("/login");
  await zaloguj(page, konto);
  await otworzWidok(page, "b2b.dostawy");
  await expect(page).toHaveURL(/\/b2b\?(.*&)?widok=dostawy(&|$)/);
}

function wDrodze(page: Page) {
  return page.getByRole("region", { name: "W drodze" });
}

test.describe("QA M25: dostawa widoczna i potwierdzana tylko przez swojego odbiorcę", () => {
  test("W-85/K2, K3, K5: dwóch klientów na jednej trasie; klient B widzi i potwierdza tylko swoją dostawę, towar A zostaje na aucie", async ({
    page,
    dane,
  }) => {
    test.setTimeout(120_000);
    const { konto: kierowca, auto } = await dane.kontoZAutem("driver", "Kierowca QA M25");
    const klientA = await dane.konto("b2b_client", "Klient A QA M25");
    const klientB = await dane.konto("b2b_client", "Klient B QA M25");
    const odbiorcaA = await dane.lokalizacja("b2b_virtual", "Hurt A QA M25", klientA.id);
    const odbiorcaB = await dane.lokalizacja("b2b_virtual", "Hurt B QA M25", klientB.id);
    const smakA = await dane.smak("QA M25 A");
    const smakB = await dane.smak("QA M25 B");
    const partiaA = await dane.partia(smakA, { ilosc: 2, wiekGodzin: 72 });
    const partiaB = await dane.partia(smakB, { ilosc: 3, wiekGodzin: 72 });
    await dane.naAuto(partiaA, auto, 2);
    await dane.naAuto(partiaB, auto, 3);

    const zamowienieA = await dane.zamowienieB2b(klientA.id, "in_route", [{ smak: smakA, ilosc: 2 }]);
    const zamowienieB = await dane.zamowienieB2b(klientB.id, "in_route", [{ smak: smakB, ilosc: 3 }]);
    const { order_number: numerA } = await dane.wiersz<{ order_number: string }>("b2b_orders", zamowienieA, "order_number");
    const { order_number: numerB } = await dane.wiersz<{ order_number: string }>("b2b_orders", zamowienieB, "order_number");
    const przystanekA = await dane.punktDostawy({
      kierowcaId: kierowca.id,
      odbiorca: odbiorcaA,
      zlecenieId: await dane.zlecenie("b2b", odbiorcaA, zamowienieA),
      pozycje: [{ partia: partiaA, ilosc: 2 }],
    });
    const przystanekB = await dane.punktDostawy({
      kierowcaId: kierowca.id,
      odbiorca: odbiorcaB,
      zlecenieId: await dane.zlecenie("b2b", odbiorcaB, zamowienieB),
      pozycje: [{ partia: partiaB, ilosc: 3 }],
    });

    // Klient B: w „W drodze” tylko jego dostawa; dostawy, numeru i smaku klienta A nie ma.
    await zalogujNaDostawy(page, klientB);
    const dostawyB = wDrodze(page).locator("[data-dostawa]");
    await expect(dostawyB).toHaveCount(1);
    await expect(wDrodze(page).locator(`[data-dostawa="${przystanekB}"]`).getByText(smakB.nazwa, { exact: true })).toBeVisible();
    await expect(page.locator(`[data-dostawa="${przystanekA}"]`)).toHaveCount(0);
    await expect(page.getByText(numerA, { exact: true })).toHaveCount(0);
    await expect(page.getByText(smakA.nazwa, { exact: true })).toHaveCount(0);

    // Klient B potwierdza swoją dostawę.
    await wDrodze(page).locator(`[data-dostawa="${przystanekB}"]`).getByRole("button", { name: "Potwierdzam dostawę" }).click();
    await page.getByRole("alertdialog", { name: "Potwierdzenie dostawy" }).getByRole("button", { name: "Tak, potwierdzam" }).click();
    await expect(page.getByText("Dostawa potwierdzona.", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Historia" }).getByText(numerB, { exact: true })).toBeVisible();

    // Skutek tylko po stronie B: jego zamówienie i przystanek dostarczone, towar B u niego.
    await expect.poll(async () => (await dane.wiersz<{ status: string }>("b2b_orders", zamowienieB, "status")).status).toBe("delivered");
    expect(await dane.stan(partiaB.id, odbiorcaB.id)).toBe(3);
    expect(await dane.stan(partiaB.id, auto.id)).toBe(0);

    // Strona A bez zmian: zamówienie w trasie, przystanek czeka, towar A nadal na aucie, nic u A.
    expect((await dane.wiersz<{ status: string }>("b2b_orders", zamowienieA, "status")).status).toBe("in_route");
    expect(
      await dane.wiersz<{ status: string; recipient_confirmed: boolean }>("delivery_points", przystanekA, "status, recipient_confirmed"),
    ).toMatchObject({ status: "pending", recipient_confirmed: false });
    expect(await dane.stan(partiaA.id, auto.id)).toBe(2);
    expect(await dane.stan(partiaA.id, odbiorcaA.id)).toBe(0);
    expect((await dane.ruchy(partiaA.id)).filter((r) => r.type === "delivery")).toHaveLength(0);
  });
});
