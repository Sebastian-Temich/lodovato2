import { expect, test, type Page } from "@playwright/test";
import {
  pobierz,
  usunKonto,
  usunSmakMrozni,
  usunZamowienieZRezerwacja,
  zalozKonto,
  zalozSmakMrozni,
  zalozZamowienieZRezerwacja,
  type KontoTestowe,
  type SmakMrozni,
} from "../fikstury/dane-admin";
import { otworzPanelAdmina, przejdzDoZakladki } from "./nawigacja";

// F-09 (docs/00-analiza/funkcje/F-09.md): obsługa zamówień hurtowych przez administratora; kryteria
// K1–K4 z „Zachowania do zachowania”; issue #12. Każdy test ma własnego klienta B2B, nieaktywny smak
// testowy (poza katalogami) i zamówienie z pozycjami i rezerwacjami jak seed (sekcja 6); wszystko
// usuwane po teście. Zamówień z seeda nie zmieniamy.

/** Toasty Radix (src/hooks/use-toast): region „Notifications (F8)”, bez kopii dla czytnika ekranu. */
function toasty(page: Page) {
  return page.getByRole("region", { name: "Notifications (F8)" });
}

/** Wiersz zamówienia na liście zakładki „B2B” (kolumna „Numer”: pełny numer zamówienia, N12 W-61/K9). */
function wierszZamowienia(page: Page, numer: string) {
  return page.getByRole("row").filter({ has: page.getByRole("cell", { name: numer, exact: true }) });
}

/** Numer zamówienia nadany przez bazę (b2b_orders.order_number, N12). */
async function numerZamowienia(zamowienieId: string): Promise<string> {
  const [z] = await pobierz<{ order_number: string }>("b2b_orders", `select=order_number&id=eq.${zamowienieId}`);
  expect(z?.order_number).toMatch(/^[0-9]{8}_[a-z0-9]{1,30}(_[0-9]+)?$/);
  return z.order_number;
}

/** Przełącznik widoku listy (LifecycleFilter: ToggleGroup, pozycje z rolą `radio`). */
function widok(page: Page, nazwa: "Aktywne" | "Historia" | "Archiwalne" | "Wszystkie") {
  return page.getByRole("radio", { name: nazwa, exact: true });
}

async function pozycje(zamowienieId: string) {
  return pobierz<{ quantity: number }>("b2b_order_items", `select=quantity&order_id=eq.${zamowienieId}`);
}

async function rezerwacje(zamowienieId: string) {
  return pobierz<{ quantity: number; is_active: boolean }>(
    "b2b_reservations",
    `select=quantity,is_active&order_id=eq.${zamowienieId}`,
  );
}

interface DaneZamowienia {
  klient: KontoTestowe;
  smak: SmakMrozni;
  zamowienieId: string;
  numer: string;
}

async function zalozDane(prefiks: string, status: string, ilosc: number): Promise<DaneZamowienia> {
  const klient = await zalozKonto({ prefiks, rola: "b2b_client" });
  const smak = await zalozSmakMrozni({ prefiks: `Smak E2E ${prefiks}`, aktywny: false });
  const zamowienieId = await zalozZamowienieZRezerwacja({
    klientId: klient.id,
    status,
    pozycje: [{ smakId: smak.id, ilosc }],
  });
  return { klient, smak, zamowienieId, numer: await numerZamowienia(zamowienieId) };
}

async function sprzatnij(dane: DaneZamowienia): Promise<void> {
  await usunZamowienieZRezerwacja(dane.zamowienieId);
  await usunSmakMrozni(dane.smak);
  await usunKonto(dane.klient.id);
}

test.describe("F-09: zamówienia B2B w panelu admina", () => {
  test("F-09/K1: anulowanie zamówienia „Złożone” ustawia `cancelled`, zwalnia rezerwacje i daje toast", async ({
    page,
  }) => {
    const dane = await zalozDane("f09-k1", "submitted", 5);
    try {
      await otworzPanelAdmina(page, "B2B");
      await expect(widok(page, "Aktywne")).toHaveAttribute("aria-checked", "true");
      const wiersz = wierszZamowienia(page, dane.numer);
      await expect(wiersz).toContainText("Złożone");
      await expect(wiersz).toContainText(dane.klient.imie);

      await wiersz.getByRole("button", { name: "Anuluj" }).click();
      // #181: okno „Czy na pewno?” przed anulowaniem.
      const okno = page.getByRole("alertdialog", { name: "Anulować zamówienie?" });
      await expect(okno).toBeVisible();
      await okno.getByRole("button", { name: "Anuluj zamówienie" }).click();

      await expect(toasty(page).getByText("Zaktualizowano", { exact: true })).toBeVisible();
      await expect(toasty(page).getByText("Status zmieniony na: Anulowane", { exact: true })).toBeVisible();
      await expect
        .poll(async () => {
          const [z] = await pobierz<{ status: string }>("b2b_orders", `select=status&id=eq.${dane.zamowienieId}`);
          return z?.status;
        })
        .toBe("cancelled");
      await expect.poll(async () => (await rezerwacje(dane.zamowienieId)).map((r) => r.is_active)).toEqual([false]);
      // Anulowane zamówienie schodzi z widoku „Aktywne”.
      await expect(wiersz).toHaveCount(0);
    } finally {
      await sprzatnij(dane);
    }
  });

  test("F-09/K2: zamówienie „W dostawie” nie ma przycisku anulowania", async ({ page }) => {
    const dane = await zalozDane("f09-k2", "in_route", 3);
    try {
      await otworzPanelAdmina(page, "B2B");
      const wiersz = wierszZamowienia(page, dane.numer);
      await expect(wiersz).toContainText("W dostawie");
      // Wiersz wczytany razem z akcjami: menu archiwizacji jest, „Anuluj” nie.
      await expect(wiersz.locator('button[aria-haspopup="menu"]')).toBeVisible();
      await expect(wiersz.getByRole("button", { name: "Anuluj" })).toHaveCount(0);
    } finally {
      await sprzatnij(dane);
    }
  });

  test("F-09/K3: zmiana ilości pozycji zamówienia „Złożone” z 5 na 3 zmienia pozycję i rezerwację", async ({ page }) => {
    const dane = await zalozDane("f09-k3", "submitted", 5);
    try {
      await otworzPanelAdmina(page, "B2B");
      const wiersz = wierszZamowienia(page, dane.numer);
      await wiersz.getByRole("cell").first().click();
      await expect(page.getByText(`${dane.smak.nazwa}`, { exact: true })).toBeVisible();
      await expect(page.getByText("5 szt × 40.00 PLN", { exact: true })).toBeVisible();

      await page.getByRole("button", { name: "Edytuj" }).click();
      const okno = page.getByRole("dialog", { name: "Edycja zamówienia B2B" });
      await expect(okno).toContainText(dane.smak.nazwa);
      const ilosc = okno.getByRole("spinbutton");
      await expect(ilosc).toHaveValue("5");
      await ilosc.fill("3");
      await okno.getByRole("button", { name: "Zapisz Zmiany" }).click();

      await expect(page.getByText("Zaktualizowano ilości w zamówieniu", { exact: true })).toBeVisible();
      await expect(okno).toBeHidden();
      await expect.poll(async () => (await pozycje(dane.zamowienieId)).map((p) => p.quantity)).toEqual([3]);
      await expect
        .poll(async () => (await rezerwacje(dane.zamowienieId)).map((r) => [r.quantity, r.is_active]))
        .toEqual([[3, true]]);
    } finally {
      await sprzatnij(dane);
    }
  });

  test("F-09/K3: po zapisie rozwinięte zamówienie pokazuje nową ilość „3 szt” (B-322)", async ({ page }) => {
    const dane = await zalozDane("f09-k3b", "submitted", 5);
    try {
      await otworzPanelAdmina(page, "B2B");
      await wierszZamowienia(page, dane.numer).getByRole("cell").first().click();
      await expect(page.getByText("5 szt × 40.00 PLN", { exact: true })).toBeVisible();

      await page.getByRole("button", { name: "Edytuj" }).click();
      const okno = page.getByRole("dialog", { name: "Edycja zamówienia B2B" });
      await okno.getByRole("spinbutton").fill("3");
      await okno.getByRole("button", { name: "Zapisz Zmiany" }).click();
      await expect(okno).toBeHidden();
      await expect.poll(async () => (await pozycje(dane.zamowienieId)).map((p) => p.quantity)).toEqual([3]);

      await expect(page.getByText("3 szt × 40.00 PLN", { exact: true })).toBeVisible();
    } finally {
      await sprzatnij(dane);
    }
  });

  test("F-09/K4: zarchiwizowane zamówienie znika z widoku „Aktywne” i jest w „Archiwalne”", async ({ page }) => {
    const dane = await zalozDane("f09-k4", "submitted", 2);
    try {
      await otworzPanelAdmina(page, "B2B");
      const wiersz = wierszZamowienia(page, dane.numer);
      await expect(wiersz).toContainText("Złożone");

      // Menu archiwizacji (ArchiveActionMenu) z powodem min. 3 znaki.
      await wiersz.locator('button[aria-haspopup="menu"]').click();
      await page.getByRole("menuitem", { name: "Archiwizuj" }).click();
      const okno = page.getByRole("dialog", { name: "Archiwizacja rekordu" });
      await okno.getByLabel("Powód archiwizacji").fill("E2E: archiwizacja testowa");
      await okno.getByRole("button", { name: "Archiwizuj" }).click();
      await expect(toasty(page).getByText("Zarchiwizowano", { exact: true })).toBeVisible();
      await expect
        .poll(async () => {
          const [z] = await pobierz<{ archived_at: string | null }>(
            "b2b_orders",
            `select=archived_at&id=eq.${dane.zamowienieId}`,
          );
          return z?.archived_at != null;
        })
        .toBe(true);
      await expect(wiersz).toHaveCount(0);

      // Świeże wczytanie panelu (bez stanu menu i okna): „Aktywne” bez zamówienia, „Archiwalne” z nim.
      await page.reload();
      await expect(page.locator('[data-uklad="biurowy"]')).toBeVisible();
      await przejdzDoZakladki(page, "B2B");
      await expect(widok(page, "Aktywne")).toHaveAttribute("aria-checked", "true");
      await expect(page.getByRole("columnheader", { name: "Klient" })).toBeVisible();
      await expect(wiersz).toHaveCount(0);

      await widok(page, "Archiwalne").click();
      await expect(widok(page, "Archiwalne")).toHaveAttribute("aria-checked", "true");
      await expect(wiersz).toContainText("Archiwalne");
      await expect(wiersz).toContainText("Złożone");
    } finally {
      await sprzatnij(dane);
    }
  });
});
