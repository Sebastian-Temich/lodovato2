import { expect, test, type Page } from "@playwright/test";
import { otworzPanelAdmina, zakladka } from "./nawigacja";
import {
  pobierz,
  przywrocAlerty,
  unikalny,
  usun,
  usunZamowieniaB2B,
  zalozAlertTestowy,
  zalozZamowieniaZlozone,
  zamknijOtwarteAlerty,
} from "../fikstury/dane-admin";

// F-02 (docs/00-analiza/funkcje/F-02.md): pulpit panelu zarządzania, kryteria K1–K4
// z „Zachowania do zachowania”; issue #12 (E2E panelu admina).
// Kod: src/pages/AdminDashboard.tsx (zakładka „Pulpit”), src/components/admin/KPICards.tsx,
// src/components/admin/AlertsList.tsx, src/hooks/useAdmin.ts (useAdminKPIs, useAdminAlerts).

/** Kafelek KPI (Card z `onNavigate`: klasy `border-2 cursor-pointer`) po etykiecie z KPICards.tsx. */
function kafelek(page: Page, etykieta: string) {
  return page.locator("div.border-2.cursor-pointer").filter({ has: page.getByText(etykieta, { exact: true }) });
}

/** Wartość kafelka (akapit `font-black` pod etykietą). */
function wartoscKafelka(page: Page, etykieta: string) {
  return kafelek(page, etykieta).locator("p.font-black");
}

/** Liczba wierszy PostgREST (filtr jak w useAdminKPIs). */
async function policz(tabela: string, filtr: string): Promise<number> {
  return (await pobierz(tabela, `select=id&${filtr}`)).length;
}

test.describe("F-02: pulpit ze wskaźnikami i alertami", () => {
  test("F-02/K1: kafelek „B2B Złożone” pokazuje liczbę złożonych zamówień i jest wyróżniony", async ({ page }) => {
    // Given co najmniej 3 zamówienia `submitted`: seed ma 2, dokładamy 3 własne (liczba z bazy, nie stała).
    const zamowienia = await zalozZamowieniaZlozone(3, unikalny("E2E F-02/K1"));
    try {
      await otworzPanelAdmina(page, "Pulpit");

      const zlozone = await policz("b2b_orders", "status=eq.submitted");
      expect(zlozone).toBeGreaterThanOrEqual(3);
      const wartosc = wartoscKafelka(page, "B2B Złożone");
      await expect(wartosc).toHaveText(String(zlozone));
      // Wyróżnienie: KPICards.tsx daje `text-amber-700` i tło ikony `bg-amber-100`, gdy liczba > 0.
      await expect(wartosc).toHaveClass(/text-amber-700/);
      await expect(kafelek(page, "B2B Złożone").locator("div.bg-amber-100")).toBeVisible();
    } finally {
      await usunZamowieniaB2B(zamowienia);
    }
  });

  test("F-02/K2: kafelek „Alerty” zostaje na Pulpicie, a „Braki Suche” przechodzi do „Mag. Suchy”", async ({
    page,
  }) => {
    await otworzPanelAdmina(page, "Pulpit");

    await kafelek(page, "Alerty").click();
    await expect(zakladka(page, "Pulpit")).toHaveAttribute("data-state", "active");
    await expect(page.getByText("Aktywne Alerty", { exact: true })).toBeVisible();

    await kafelek(page, "Braki Suche").click();
    await expect(zakladka(page, "Mag. Suchy")).toHaveAttribute("data-state", "active");
    await expect(zakladka(page, "Pulpit")).toHaveAttribute("data-state", "inactive");
  });

  test("F-02/K3: zamknięcie alertu usuwa go z listy, zmniejsza licznik „Alerty” i daje „Alert usunięty”", async ({
    page,
  }) => {
    const tresc = unikalny("E2E F-02/K3 alert do zamknięcia");
    const alertId = await zalozAlertTestowy({ tresc });
    try {
      await otworzPanelAdmina(page, "Pulpit");

      const otwarte = await policz("alerts", "is_resolved=eq.false");
      const licznik = wartoscKafelka(page, "Alerty");
      await expect(licznik).toHaveText(String(otwarte));

      const tekstAlertu = page.getByText(tresc, { exact: true });
      await expect(tekstAlertu).toBeVisible();
      // Wiersz alertu: <div wiersz><div ikona/><div treść><p>{message}</p>…</div><Button X/></div>.
      const wiersz = tekstAlertu.locator("xpath=../..");
      await wiersz.getByRole("button").click();

      await expect(page.getByText("Alert usunięty", { exact: true })).toBeVisible();
      await expect(tekstAlertu).toHaveCount(0);
      await expect(licznik).toHaveText(String(otwarte - 1));
      await expect
        .poll(async () => (await pobierz<{ is_resolved: boolean }>("alerts", `select=is_resolved&id=eq.${alertId}`))[0]?.is_resolved)
        .toBe(true);
    } finally {
      await usun("alerts", `id=eq.${alertId}`);
    }
  });

  test("F-02/K4: bez nierozwiązanych alertów widać „Brak aktywnych alertów”", async ({ page }) => {
    // Zmiana wierszy seeda przywracana w finally: dokładnie te alerty wracają do is_resolved=false.
    const zamkniete = await zamknijOtwarteAlerty();
    try {
      await otworzPanelAdmina(page, "Pulpit");

      await expect(page.getByText("Brak aktywnych alertów", { exact: true })).toBeVisible();
      await expect(wartoscKafelka(page, "Alerty")).toHaveText("0");
    } finally {
      await przywrocAlerty(zamkniete);
    }
  });
});
