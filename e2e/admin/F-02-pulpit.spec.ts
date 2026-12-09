import { expect, test, type Page } from "@playwright/test";
import { otworzPanelAdmina } from "./nawigacja";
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
// Kod: src/pages/AdminDashboard.tsx (widok „Pulpit”), src/components/admin/pulpit/PulpitAdmina.tsx,
// src/components/admin/KPICards.tsx, src/components/admin/AlertsList.tsx („Wymaga uwagi”),
// src/hooks/useAdmin.ts (useAdminKPIs, useAdminAlerts). Od #122 (W-63, design v2) selektory układu
// v2: kafel KPI `[data-kpi]`, aktywna pozycja menu `[data-widok][aria-current=page]`.

/** Kafelek KPI po etykiecie z KPICards.tsx (przycisk z `data-kpi`). */
function kafelek(page: Page, etykieta: string) {
  return page.locator(`[data-kpi="${etykieta}"]`);
}

/** Wartość kafelka (`data-kpi-wartosc` pod etykietą). */
function wartoscKafelka(page: Page, etykieta: string) {
  return kafelek(page, etykieta).locator("[data-kpi-wartosc]");
}

/** Pozycja bocznego menu panelu o kluczu widoku z rejestru. */
function pozycjaMenu(page: Page, klucz: string) {
  return page.locator(`[data-widok="${klucz}"]`);
}

/** Lista „Wymaga uwagi” pulpitu v2. */
function wymagaUwagi(page: Page) {
  return page.locator('[data-karta="Wymaga uwagi"]');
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
      // Wyróżnienie: KPICards.tsx daje kolor wartości i tło ikony tonu amber (v2: `text-status-amber-700`,
      // `bg-status-amber-100`), gdy liczba > 0.
      await expect(wartosc).toHaveClass(/text-status-amber-700/);
      await expect(kafelek(page, "B2B Złożone").locator("[data-kpi-ikona]")).toHaveClass(/bg-status-amber-100/);
    } finally {
      await usunZamowieniaB2B(zamowienia);
    }
  });

  test("F-02/K2: kafelek „Alerty” zostaje na Pulpicie, a „Braki Suche” przechodzi do „Mag. Suchy”", async ({
    page,
  }) => {
    await otworzPanelAdmina(page, "Pulpit");

    await kafelek(page, "Alerty").click();
    await expect(pozycjaMenu(page, "admin.pulpit")).toHaveAttribute("aria-current", "page");
    await expect(wymagaUwagi(page)).toBeVisible();

    await kafelek(page, "Braki Suche").click();
    await expect(pozycjaMenu(page, "admin.magazyn_suchy")).toHaveAttribute("aria-current", "page");
    await expect(pozycjaMenu(page, "admin.pulpit")).not.toHaveAttribute("aria-current", "page");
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
      // Wiersz alertu: <li wiersz><div ikona/><div treść><p>{message}</p>…</div><Button ptaszek/></li>.
      const wiersz = tekstAlertu.locator("xpath=../..");
      await wiersz.getByRole("button", { name: "Oznacz jako załatwione" }).click();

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

test.describe("W-63: lista „Wymaga uwagi” na pulpicie v2 (issue #122)", () => {
  test("W-63/K2: przy 2 zamówieniach B2B złożonych i 1 alercie lista ma pozycję zamówień z przejściem do Zamówień B2B i pozycję alertu; odrzucenie alertu jak dziś", async ({
    page,
  }) => {
    // Given: seed ma 2 zamówienia `submitted` (O1, O2); otwarte alerty seeda zamknięte, 1 alert testu.
    const zamkniete = await zamknijOtwarteAlerty();
    const tresc = unikalny("E2E W-63/K2 alert");
    const alertId = await zalozAlertTestowy({ tresc });
    try {
      expect(await policz("b2b_orders", "status=eq.submitted")).toBe(2);
      expect(await policz("alerts", "is_resolved=eq.false")).toBe(1);

      await otworzPanelAdmina(page, "Pulpit");
      const lista = wymagaUwagi(page);
      // Seed ma też aktywne zamówienia POS (osobna pozycja); tu liczą się pozycje B2B i alertu.
      await expect(lista.locator('[data-sprawa="zamowienia_b2b"]')).toHaveCount(1);
      await expect(lista.locator('[data-sprawa="alert"]')).toHaveCount(1);

      const zamowienia = lista.locator('[data-sprawa="zamowienia_b2b"]');
      await expect(zamowienia).toContainText("2 zamówienia B2B czekają na akceptację");
      const alert = lista.locator('[data-sprawa="alert"]');
      await expect(alert).toContainText(tresc);

      // Odrzucenie alertu jak dziś: komunikat, alert znika z listy, w bazie is_resolved = true.
      await alert.getByRole("button", { name: "Oznacz jako załatwione" }).click();
      await expect(page.getByText("Alert usunięty", { exact: true })).toBeVisible();
      await expect(lista.locator('[data-sprawa="alert"]')).toHaveCount(0);
      await expect
        .poll(async () => (await pobierz<{ is_resolved: boolean }>("alerts", `select=is_resolved&id=eq.${alertId}`))[0]?.is_resolved)
        .toBe(true);

      // „Przejrzyj” przy zamówieniach prowadzi do Zamówień B2B.
      await zamowienia.getByRole("button", { name: /^Przejrzyj/ }).click();
      await expect(page).toHaveURL(/[?&]widok=zamowienia_b2b(&|$)/);
      await expect(pozycjaMenu(page, "admin.zamowienia_b2b")).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("heading", { level: 1, name: "Zamówienia B2B" })).toBeVisible();
      await expect(page.getByRole("columnheader", { name: "Klient" })).toBeVisible();
    } finally {
      await usun("alerts", `id=eq.${alertId}`);
      await przywrocAlerty(zamkniete);
    }
  });
});
