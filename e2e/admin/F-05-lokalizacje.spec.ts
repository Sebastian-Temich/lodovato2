import { expect, test, type Page } from "@playwright/test";
import { otworzPanelAdmina } from "./nawigacja";
import { zaloguj } from "../fikstury/konta";
import {
  pobierz,
  unikalny,
  usunKonto,
  usunLokalizacjeONazwie,
  usunLokalizacjeTestowa,
  usunSmakTestowy,
  wzorzecDoslowny,
  zalozKonto,
  zalozLokalizacjeTestowa,
  zalozPartieTestowa,
  zalozRuchPrzyjecia,
  zalozSmakTestowy,
} from "../fikstury/dane-admin";

// F-05 (docs/00-analiza/funkcje/F-05.md): lokalizacje i zespoły punktów, kryteria K1–K3
// z „Zachowania do zachowania”; issue #12.
// Kod: src/components/admin/LocationsList.tsx, AddLocationModal.tsx, EditLocationModal.tsx,
// src/hooks/useAdmin.ts (useDeleteLocation), src/pages/POSDashboard.tsx, src/hooks/usePOS.ts.

/**
 * Karta lokalizacji (AccordionItem `rounded-lg mb-3`) po nazwie z jej h3. Szukamy po tekście,
 * nie po roli: h3 z nazwą leży w przycisku AccordionTrigger, który sam jest w h3 nagłówka Radix.
 */
function kartaLokalizacji(page: Page, nazwa: string) {
  return page.locator("div.rounded-lg.mb-3").filter({ has: page.getByText(nazwa, { exact: true }) });
}

/** Odpowiedź edge function admin-users dla danej akcji. */
function odpowiedzAdminUsers(page: Page, akcja: string) {
  return page.waitForResponse(
    (r) => r.url().includes("/functions/v1/admin-users") && (r.request().postData() ?? "").includes(`"${akcja}"`),
  );
}

/** Wyzwalacz akordeonu karty (przycisk z `data-state`), w nim przyciski ołówka i kosza. */
function wyzwalaczKarty(page: Page, nazwa: string) {
  return kartaLokalizacji(page, nazwa).locator("button[data-state]").first();
}

async function lokalizacja(id: string) {
  return pobierz<{ id: string; leader_id: string | null }>("pos_locations", `select=id,leader_id&id=eq.${id}`);
}

test.describe("F-05: lokalizacje i zespoły punktów", () => {
  test("F-05/K1: usunięcie lokalizacji z ruchem magazynowym daje „Nie można usunąć lokalizacji” z listą blokad", async ({
    page,
  }) => {
    const lok = await zalozLokalizacjeTestowa({ prefiks: "E2E Punkt K1" });
    const smak = await zalozSmakTestowy({ prefiks: "E2E Smak F05 K1", b2b: false });
    try {
      const partia = await zalozPartieTestowa(smak.id);
      await zalozRuchPrzyjecia(lok.id, partia);
      await otworzPanelAdmina(page, "Lokalizacje");

      // Kosz: przycisk z klasą `text-destructive` w wyzwalaczu karty (LocationsList.tsx).
      await wyzwalaczKarty(page, lok.name).locator("button.text-destructive").click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog.getByText("Usunąć lokalizację?", { exact: true })).toBeVisible();
      await dialog.getByRole("button", { name: "Usuń", exact: true }).click();

      await expect(page.getByText("Nie można usunąć lokalizacji", { exact: true })).toBeVisible();
      // Toast Radix ma kopię treści dla czytnika ekranu poza regionem: szukamy w samym regionie.
      await expect(
        page.getByRole("region", { name: "Notifications (F8)" }).getByText(/ruchy magazynowe przyjęcia \(1\)/),
      ).toBeVisible();
      await expect(kartaLokalizacji(page, lok.name)).toBeVisible();
      expect(await lokalizacja(lok.id)).toHaveLength(1);
    } finally {
      await usunLokalizacjeTestowa(lok.id);
      await usunSmakTestowy(smak.id);
    }
  });

  test("F-05/K2: nowa lokalizacja typu Punkt B2B bez klienta daje „Wybierz klienta B2B”", async ({ page }) => {
    const nazwa = unikalny("E2E Punkt B2B K2");
    try {
      await otworzPanelAdmina(page, "Lokalizacje");
      await page.getByRole("button", { name: "Dodaj", exact: true }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByText("Dodaj lokalizację", { exact: true })).toBeVisible();

      await dialog.getByPlaceholder("np. Lodziarnia Rynek").fill(nazwa);
      await dialog.getByPlaceholder("np. ul. Rynek 5").fill("ul. Testowa E2E 2, 00-001 Testowo");
      await dialog.getByRole("combobox").click();
      await page.getByRole("option", { name: "Punkt B2B", exact: true }).click();
      // Klienci B2B z seeda są, więc pojawia się drugi select („Wybierz klienta”); zostaje pusty.
      await expect(dialog.getByText("Wybierz klienta", { exact: true })).toBeVisible();
      await dialog.getByRole("button", { name: "Dodaj", exact: true }).click();

      await expect(page.getByText("Wybierz klienta B2B", { exact: true })).toBeVisible();
      await expect(dialog).toBeVisible();
      expect(await pobierz("pos_locations", `select=id&name=eq.${encodeURIComponent(nazwa)}`)).toHaveLength(0);
    } finally {
      await usunLokalizacjeONazwie(nazwa);
    }
  });

  test("F-05/K3: lider przypisany do punktu pos widzi po zalogowaniu nazwę punktu na /pos", async ({
    page,
    browser,
  }) => {
    const lider = await zalozKonto({ prefiks: "e2e-f05-k3", rola: "pos_leader" });
    const lok = await zalozLokalizacjeTestowa({ prefiks: "E2E Punkt K3" });
    const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    try {
      await otworzPanelAdmina(page, "Lokalizacje");

      // Ołówek: pierwszy przycisk w wyzwalaczu karty (przed koszem). Okno pobiera listę osób
      // z edge function admin-users (list_users); czekamy na odpowiedź i zniknięcie „Ładowanie…”.
      const listaOsob = odpowiedzAdminUsers(page, "list_users");
      await wyzwalaczKarty(page, lok.name).locator("button").first().click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByText("Edytuj lokalizację", { exact: true })).toBeVisible();
      expect((await listaOsob).status()).toBe(200);
      await expect(dialog.getByText("Ładowanie…")).toHaveCount(0);
      await dialog.getByRole("combobox").click();
      await page.getByRole("option", { name: wzorzecDoslowny(lider.email) }).click();
      await dialog.getByRole("button", { name: "Zapisz", exact: true }).click();

      await expect(page.getByText("Zapisano lidera lokalizacji", { exact: true })).toBeVisible();
      await expect.poll(async () => (await lokalizacja(lok.id))[0]?.leader_id).toBe(lider.id);

      const p = await ctx.newPage();
      await zaloguj(p, lider);
      // Nagłówek punktu (POSDashboard.tsx: <h1>{location.name}</h1>, wielkie litery tylko z CSS).
      await expect(p.locator("main h1")).toHaveText(wzorzecDoslowny(lok.name, "i"));
    } finally {
      await ctx.close();
      await usunLokalizacjeTestowa(lok.id);
      await usunKonto(lider.id);
    }
  });
});
