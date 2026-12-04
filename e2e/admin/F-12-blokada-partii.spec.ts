import { expect, test, type Page } from "@playwright/test";
import { KONTA, zaloguj } from "../fikstury/konta";
import {
  alertyPartii,
  dolozPartieSmaku,
  pobierz,
  usunKlientaB2BzDanymi,
  usunPartieDoBlokady,
  wstawZamowienieKlienta,
  zalozKonto,
  zalozPartieDoBlokady,
  type PartiaDoBlokady,
} from "../fikstury/dane-admin";
import { otworzPanelAdmina } from "./nawigacja";

// F-12 (docs/00-analiza/funkcje/F-12.md): bezpieczeństwo partii – blokada i odblokowanie, kryteria
// K1–K3 z „Zachowania do zachowania”; issue #12.
//
// Partie seeda (B1–B7, w tym zablokowana B6) zostają nietknięte: każdy test blokuje własną partię
// fikstury (własny smak testowy, partia i ruch `production` do Mroźni Centralnej), a po teście
// sprząta ją razem z alertem blokady.

/**
 * Wiersz partii (lista aktywnych albo zablokowanych) po numerze partii. Numer jest w osobnym `span`
 * („#NUMER”, BatchBlockingPanel.tsx, BlockedBatchesList.tsx), więc szukamy wiersza z elementem o
 * dokładnie tym tekście: „#E2E-X” nie łapie drugiej partii tego smaku „#E2E-X-B” (F-12/K2), a tekst
 * całego wiersza skleja numer z datą bez spacji, więc wzorzec na tekście wiersza nie działa.
 */
function wierszPartii(page: Page, numer: string) {
  return page
    .locator("div.p-3.rounded-lg.border")
    .filter({ has: page.getByText(`#${numer}`, { exact: true }) });
}

/** Status partii w bazie. */
async function statusPartii(partia: PartiaDoBlokady): Promise<string | undefined> {
  const [wiersz] = await pobierz<{ status: string }>("production_batches", `select=status&id=eq.${partia.partiaId}`);
  return wiersz?.status;
}

/** Blokuje partię w zakładce „Bezpieczeństwo” z podanym powodem. */
async function zablokujPartieWPanelu(page: Page, partia: PartiaDoBlokady, powod: string): Promise<void> {
  await wierszPartii(page, partia.numer).getByRole("button", { name: "Zablokuj", exact: true }).click();
  const okno = page.getByRole("dialog", { name: "Zablokuj partię" });
  await expect(okno).toBeVisible();
  await okno.getByLabel("Powód blokady *").fill(powod);
  await okno.getByRole("button", { name: "Potwierdź blokadę" }).click();
  await expect(okno).toBeHidden();
  await expect(page.getByText(`${partia.numer} została wycofana z obrotu.`).first()).toBeVisible();
}

test.describe("F-12: blokada i odblokowanie partii", () => {
  test("F-12/K1: blokada aktywnej partii z powodem przenosi ją do zablokowanych i dodaje alert", async ({ page }) => {
    const partia = await zalozPartieDoBlokady("E2E F12 K1");
    const powod = `E2E F-12/K1: podejrzenie wady ${partia.numer}`;
    try {
      expect(await alertyPartii(partia.numer)).toHaveLength(0);

      await otworzPanelAdmina(page, "Bezpieczeństwo");
      const wiersz = wierszPartii(page, partia.numer);
      await expect(wiersz).toHaveCount(1);
      await expect(wiersz).toContainText(partia.smakNazwa);
      await expect(wiersz.getByRole("button", { name: "Zablokuj", exact: true })).toBeVisible();

      await zablokujPartieWPanelu(page, partia, powod);

      // Partia jest tylko na liście zablokowanych, z oznaczeniem i autorem blokady.
      await expect(wiersz).toHaveCount(1);
      await expect(wiersz.getByRole("button", { name: "Odblokuj", exact: true })).toBeVisible();
      await expect(wiersz.getByRole("button", { name: "Zablokuj", exact: true })).toHaveCount(0);
      await expect(wiersz).toContainText("Zablokowana");
      await expect(wiersz).toContainText(`Zablokował: ${KONTA.admin.imie}`);

      await expect.poll(() => statusPartii(partia)).toBe("blocked");
      await expect
        .poll(async () => (await alertyPartii(partia.numer)).map((a) => a.message))
        .toEqual([expect.stringContaining(powod)]);
    } finally {
      await usunPartieDoBlokady(partia);
    }
  });

  test("F-12/K2: zablokowana partia w mroźni nie jest brana pod uwagę przy kompletacji zamówienia w logistyce (B-341)", async ({
    page,
    browser,
  }) => {
    test.fail(
      true,
      "B-341: RLS b2b_orders/b2b_order_items nie daje roli logistics odczytu, więc /logistics › „Zamówienia” nie pokazuje zamówień B2B",
    );
    // Smak testowy w mroźni: partia do zablokowania (3 kuwety) i druga, aktywna partia (1 kuweta).
    const partia = await zalozPartieDoBlokady("E2E F12 K2", 3);
    const klient = await zalozKonto({ prefiks: "e2e-f12-k2", rola: "b2b_client" });
    try {
      await dolozPartieSmaku(partia, 1, 4);
      await wstawZamowienieKlienta({
        klientId: klient.id,
        status: "accepted",
        pozycje: [{ smakId: partia.smakId, ilosc: 3 }],
        notatka: "E2E F-12/K2: zamówienie z partii zablokowanej",
      });

      // Admin blokuje partię z 3 kuwetami.
      await otworzPanelAdmina(page, "Bezpieczeństwo");
      await zablokujPartieWPanelu(page, partia, `E2E F-12/K2: blokada ${partia.numer}`);
      await expect.poll(() => statusPartii(partia)).toBe("blocked");

      // Logistyka: przy kompletacji (załadunek) zamówienia na 3 kuwety liczy się tylko aktywna partia
      // (1 kuweta), a 3 kuwety zablokowanej partii nie. Komunikat z „Dostępne: 1” potwierdza też, że
      // stan mroźni był już wczytany (przed wczytaniem byłoby „Dostępne: 0”), dlatego klik powtarzamy
      // do skutku: odrzucona kompletacja niczego nie zapisuje.
      const kontekst = await browser.newContext({ baseURL: test.info().project.use.baseURL });
      try {
        const logistyka = await kontekst.newPage();
        await zaloguj(logistyka, KONTA.logistics);
        await logistyka.getByRole("button", { name: "Zamówienia", exact: true }).click();

        const karta = logistyka.locator("div.rounded-lg.border-2").filter({ hasText: klient.imie });
        await expect(karta).toHaveCount(1);
        await expect(karta).toContainText(partia.smakNazwa);
        const komunikat = logistyka.getByText(
          `Brak wystarczającego stanu dla ${partia.smakNazwa}. Brakuje 2 szt. (Dostępne: 1)`,
        );
        await expect(async () => {
          await karta.getByRole("button", { name: "Załaduj", exact: true }).click();
          await expect(komunikat.first()).toBeVisible({ timeout: 2_000 });
        }).toPass({ timeout: 20_000 });
      } finally {
        await kontekst.close();
      }

      // Z zablokowanej partii nie wyszedł żaden ruch poza produkcją, a zamówienie nie ruszyło.
      const ruchy = await pobierz<{ type: string }>("inventory_moves", `select=type&batch_id=eq.${partia.partiaId}`);
      expect(ruchy.map((r) => r.type)).toEqual(["production"]);
      const zamowienia = await pobierz<{ status: string }>("b2b_orders", `select=status&client_id=eq.${klient.id}`);
      expect(zamowienia.map((z) => z.status)).toEqual(["accepted"]);
    } finally {
      await usunKlientaB2BzDanymi(klient.id);
      await usunPartieDoBlokady(partia);
    }
  });

  test("F-12/K3: przy pustym powodzie przycisk blokady nie zapisuje zmiany", async ({ page }) => {
    const partia = await zalozPartieDoBlokady("E2E F12 K3");
    try {
      await otworzPanelAdmina(page, "Bezpieczeństwo");
      await wierszPartii(page, partia.numer).getByRole("button", { name: "Zablokuj", exact: true }).click();
      const okno = page.getByRole("dialog", { name: "Zablokuj partię" });
      await expect(okno).toBeVisible();

      const powod = okno.getByLabel("Powód blokady *");
      const potwierdz = okno.getByRole("button", { name: "Potwierdź blokadę" });
      await expect(powod).toHaveValue("");
      await expect(potwierdz).toBeDisabled();
      // Same spacje to też pusty powód.
      await powod.fill("   ");
      await expect(potwierdz).toBeDisabled();

      await okno.getByRole("button", { name: "Anuluj" }).click();
      await expect(okno).toBeHidden();

      await expect(wierszPartii(page, partia.numer).getByRole("button", { name: "Zablokuj", exact: true })).toBeVisible();
      expect(await statusPartii(partia)).toBe("active");
      expect(await alertyPartii(partia.numer)).toHaveLength(0);
    } finally {
      await usunPartieDoBlokady(partia);
    }
  });
});
