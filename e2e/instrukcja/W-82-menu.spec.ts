import { expect, test, type Page } from "@playwright/test";
import { KONTA, KONTA_ROL, zaloguj, type Konto } from "../fikstury/konta";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";

// W-82/K1 (issue #205, T58; ADR-037 pkt 1–2): „Instrukcja” jest ostatnią pozycją menu każdej roli i
// otwiera ?widok=instrukcja przez wspólny pomocnik otworzWidok (e2e/wspolne/menu.ts).
// - komputer 1280×800: menu boczne (układ biurowy) albo szyna (układ dotykowy: punkt, klient B2B);
// - telefon 390×844: dolny pasek kierowcy (układ biurowy, „Więcej” przy ponad 5 pozycjach) i pasek punktu
//   sprzedaży (układ dotykowy, „Instrukcja” na końcu listy „Więcej”).
// Konta z seeda; test tylko czyta.

/** Panel konta: klucz „Instrukcji” i nazwa roli w nagłówku strony (src/components/instrukcja/tresc.ts). */
const INSTRUKCJA: Record<NonNullable<Konto["rola"]>, [KluczWidoku, string]> = {
  admin: ["admin.instrukcja", "Administrator"],
  ceo: ["admin.instrukcja", "Prezes"],
  production_manager: ["produkcja.instrukcja", "Produkcja"],
  warehouse: ["magazyn.instrukcja", "Magazyn"],
  logistics: ["logistyka.instrukcja", "Logistyka"],
  driver: ["logistyka.instrukcja", "Kierowca"],
  pos_leader: ["pos.instrukcja", "Punkt sprzedaży"],
  b2b_client: ["b2b.instrukcja", "Klient B2B"],
};

/**
 * Klucz ostatniej pozycji nawigacji panelu: w menu bocznym ostatnia widoczna pozycja, a gdy nawigacja
 * ma „Więcej” (szyna układu dotykowego), ostatnia pozycja listy „Więcej” (lista zostaje zamknięta).
 */
async function ostatniaPozycja(page: Page): Promise<string | null> {
  const wiecej = page.getByRole("button", { name: "Więcej", exact: true }).filter({ visible: true });
  if ((await wiecej.count()) === 0) {
    return page.locator("[data-widok]").filter({ visible: true }).last().getAttribute("data-widok");
  }
  await wiecej.click();
  const lista = page.getByRole("dialog");
  await expect(lista).toBeVisible();
  const klucz = await lista.locator("[data-widok]").last().getAttribute("data-widok");
  await page.keyboard.press("Escape");
  await expect(lista).toBeHidden();
  return klucz;
}

async function sprawdzStroneInstrukcji(page: Page, klucz: KluczWidoku, rola: string): Promise<void> {
  await otworzWidok(page, klucz);
  await expect(page).toHaveURL(/[?&]widok=instrukcja(&|$)/);
  await expect(page.getByRole("heading", { level: 1, name: `Instrukcja: ${rola}`, exact: true })).toBeVisible();
}

test.describe("W-82/K1 „Instrukcja” w menu (komputer 1280×800)", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const konto of KONTA_ROL) {
    const [klucz, rola] = INSTRUKCJA[konto.rola!];
    test(`W-82/K1: ${konto.etykieta} ma „Instrukcję” jako ostatnią pozycję menu i otwiera ją przez ?widok=instrukcja`, async ({
      page,
    }) => {
      await zaloguj(page, konto);
      await expect(page.locator("[data-uklad]").first()).toBeVisible();

      await expect(page.locator("[data-widok]").filter({ visible: true }).first()).toBeVisible();
      // Menu boczne: ostatnia pozycja; szyna układu dotykowego: ostatnia na liście „Więcej”.
      expect(await ostatniaPozycja(page)).toBe(klucz);
      await sprawdzStroneInstrukcji(page, klucz, rola);
    });
  }
});

test.describe("W-82/K1 „Instrukcja” na pasku telefonu (390×844)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("W-82/K1: kierowca na telefonie ma pasek z 4 pozycjami i „Więcej”, a „Instrukcja” jest ostatnia na liście „Więcej”", async ({
    page,
  }) => {
    await zaloguj(page, KONTA.driver);
    const pasek = page.getByRole("navigation", { name: "Menu panelu" }).filter({ visible: true });
    await expect(pasek).toHaveCount(1);
    await expect(pasek.locator("[data-widok]")).toHaveCount(4);
    await pasek.getByRole("button", { name: "Więcej", exact: true }).click();
    const lista = page.getByRole("dialog", { name: "Więcej" });
    await expect(lista).toBeVisible();
    await expect(lista.locator("[data-widok]").last()).toHaveAttribute("data-widok", "logistyka.instrukcja");
    await page.keyboard.press("Escape");
    await expect(lista).toBeHidden();

    await sprawdzStroneInstrukcji(page, "logistyka.instrukcja", "Kierowca");
    // Aktywna pozycja ukryta w „Więcej”: „Więcej” oznaczone jako bieżące.
    await expect(pasek.getByRole("button", { name: "Więcej", exact: true })).toHaveAttribute("aria-current", "page");
  });

  test("W-82/K1: punkt sprzedaży na telefonie ma „Instrukcję” na końcu listy „Więcej”", async ({ page }) => {
    await zaloguj(page, KONTA.pos_leader);
    const pasek = page.getByRole("navigation", { name: "Nawigacja panelu" });
    await expect(pasek.getByRole("button")).toHaveCount(5);
    await expect(pasek.locator('[data-widok="pos.instrukcja"]')).toHaveCount(0);
    await pasek.getByRole("button", { name: "Więcej", exact: true }).click();
    const lista = page.getByRole("dialog");
    await expect(lista).toBeVisible();
    await expect(lista.locator("[data-widok]").last()).toHaveAttribute("data-widok", "pos.instrukcja");
    await page.keyboard.press("Escape");
    await expect(lista).toBeHidden();

    await sprawdzStroneInstrukcji(page, "pos.instrukcja", "Punkt sprzedaży");
  });
});
