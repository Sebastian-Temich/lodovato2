import { expect, test, type Page } from "@playwright/test";
import {
  idSmaku,
  momentDniTemu,
  pobierz,
  unikalny,
  usunKlientaB2BzDanymi,
  usunKonto,
  usunTrasyFikstury,
  wstawTraseFikstury,
  wstawZamowienieKlienta,
  zalozKonto,
} from "../fikstury/dane-admin";
import { otworzPanelAdmina } from "./nawigacja";

// F-13 (docs/00-analiza/funkcje/F-13.md): rejestr tras dostaw i porządkowanie danych, kryteria
// K1–K3 z „Zachowania do zachowania”; issue #12.
//
// Rekordy seeda (stare B2B O2, POS R3, dostawa DP4) zostają nietknięte: każdy test archiwizuje albo
// przywraca wyłącznie zamówienia i trasy założone przez fiksturę (unikalna notatka/nazwa), a po
// teście je usuwa.

/** Wiersz listy „Porządkowanie” z unikalną notatką zamówienia. */
function wierszPorzadkowania(page: Page, notatka: string) {
  return page.locator("div.p-3.rounded-lg.border").filter({ hasText: notatka });
}

/** Licznik z kafelka „Porządkowanie” albo „Trasy” (np. „Stare B2B”). */
function licznik(page: Page, etykieta: string) {
  return page.locator("div.p-4.text-center").filter({ hasText: etykieta }).locator("p").first();
}

/** Karta trasy w „Rejestrze Dostaw” (tekst „→ nazwa”). */
function kartaTrasy(page: Page, nazwa: string) {
  return page.locator("div.rounded-lg.border.bg-card").filter({ hasText: `→ ${nazwa}` }).last();
}

function napisTrasy(page: Page, nazwa: string) {
  return page.getByText(`→ ${nazwa}`, { exact: true });
}

/** Liczba zamówień B2B, które „Porządkowanie” uznaje za stare (submitted, bez archiwum, >14 dni). */
async function liczbaStarychB2B(): Promise<number> {
  const granica = momentDniTemu(14);
  const wiersze = await pobierz(
    "b2b_orders",
    `select=id&status=eq.submitted&archived_at=is.null&created_at=lt.${encodeURIComponent(granica)}`,
  );
  return wiersze.length;
}

/** Numer zamówienia nadany przez bazę (b2b_orders.order_number, N12). */
async function numerZamowienia(zamowienieId: string): Promise<string> {
  const [z] = await pobierz<{ order_number: string }>("b2b_orders", `select=order_number&id=eq.${zamowienieId}`);
  expect(z?.order_number).toMatch(/^[0-9]{8}_[a-z0-9]{1,30}(_[0-9]+)?$/);
  return z.order_number;
}

/** Zamówienie B2B fikstury w statusie submitted sprzed `dni` dni, z unikalną notatką. */
async function zalozStareZamowienie(klientId: string, notatka: string, dni: number): Promise<string> {
  return wstawZamowienieKlienta({
    klientId,
    status: "submitted",
    pozycje: [{ smakId: await idSmaku("czekolada"), ilosc: 1 }],
    notatka,
    utworzono: momentDniTemu(dni),
  });
}

/** Otwiera okno archiwizacji („Ukryj artefakt testowy”) dla wiersza „Porządkowania”. */
async function otworzArchiwizacje(page: Page, notatka: string) {
  await wierszPorzadkowania(page, notatka).getByRole("button").click();
  await page.getByRole("menuitem", { name: "Archiwizuj" }).click();
  const okno = page.getByRole("dialog", { name: "Ukryj artefakt testowy" });
  await expect(okno).toBeVisible();
  return okno;
}

test.describe("F-13: rejestr tras i porządkowanie danych", () => {
  test("F-13/K1: zamówienie B2B submitted starsze niż 14 dni pojawia się w „Stare B2B”", async ({ page }) => {
    const klient = await zalozKonto({ prefiks: "e2e-f13-k1", rola: "b2b_client" });
    const notatkaStara = unikalny("E2E F-13/K1 stare 15 dni");
    const notatkaMloda = unikalny("E2E F-13/K1 13 dni");
    try {
      const stare = await zalozStareZamowienie(klient.id, notatkaStara, 15);
      await zalozStareZamowienie(klient.id, notatkaMloda, 13);

      await otworzPanelAdmina(page, "Porządkowanie");
      await expect(page.getByRole("heading", { name: "Porządkowanie danych" })).toBeVisible();

      const wiersz = wierszPorzadkowania(page, notatkaStara);
      await expect(wiersz).toHaveCount(1);
      // N12 (W-61/K9): pełny numer zamówienia bez wielokropka zamiast skrótu UUID.
      await expect(wiersz.getByText(await numerZamowienia(stare), { exact: true })).toBeVisible();
      await expect(wiersz).toContainText("submitted");
      // Próg 14 dni: zamówienie sprzed 13 dni nie jest „stare”.
      await expect(wierszPorzadkowania(page, notatkaMloda)).toHaveCount(0);

      await expect(licznik(page, "Stare B2B")).toHaveText(String(await liczbaStarychB2B()));
    } finally {
      await usunKlientaB2BzDanymi(klient.id);
    }
  });

  // B-340, W-55 wariant A (odp. 7): karta F-13/K2 opisuje zachowanie ekranu — przycisk nieaktywny,
  // dopóki powód po trim ma mniej niż 3 znaki; komunikatu pod polem nie ma (wariant B poza zakresem).
  test("F-13/K2 B-340: w oknie „Archiwizacja rekordu” przycisk jest nieaktywny dla powodu „ab” i „  ab  ”, a „abc” archiwizuje", async ({
    page,
  }) => {
    const klient = await zalozKonto({ prefiks: "e2e-f13-b340", rola: "b2b_client" });
    try {
      const id = await wstawZamowienieKlienta({
        klientId: klient.id,
        status: "submitted",
        pozycje: [{ smakId: await idSmaku("czekolada"), ilosc: 1 }],
        notatka: unikalny("E2E F-13/K2 B-340"),
      });
      const archiwum = async () =>
        (
          await pobierz<{ archived_at: string | null; archive_reason: string | null }>(
            "b2b_orders",
            `select=archived_at,archive_reason&id=eq.${id}`,
          )
        )[0];

      // Punkt wejścia z kryterium: /admin › „B2B” › menu wiersza › „Archiwizuj” › „Archiwizacja rekordu”.
      await otworzPanelAdmina(page, "B2B");
      // N12 (W-61/K9): wiersz po pełnym numerze w kolumnie „Numer”.
      const numer = await numerZamowienia(id);
      const wiersz = page.getByRole("row").filter({ has: page.getByRole("cell", { name: numer, exact: true }) });
      await expect(wiersz).toContainText("Złożone");
      await wiersz.locator('button[aria-haspopup="menu"]').click();
      await page.getByRole("menuitem", { name: "Archiwizuj" }).click();
      const okno = page.getByRole("dialog", { name: "Archiwizacja rekordu" });
      await expect(okno).toBeVisible();
      const powod = okno.getByLabel("Powód archiwizacji");
      const archiwizuj = okno.getByRole("button", { name: "Archiwizuj" });

      await expect(archiwizuj).toBeDisabled();
      for (const zaKrotki of ["ab", "  ab  "]) {
        await powod.fill(zaKrotki);
        await expect(archiwizuj).toBeDisabled();
        // Wymuszone kliknięcie nieaktywnego przycisku niczego nie zapisuje.
        await archiwizuj.click({ force: true });
        await expect(okno).toBeVisible();
        expect((await archiwum()).archived_at).toBeNull();
      }

      await powod.fill("abc");
      await expect(archiwizuj).toBeEnabled();
      await archiwizuj.click();
      await expect(okno).toBeHidden();
      await expect
        .poll(async () => {
          const z = await archiwum();
          return [z.archived_at != null, z.archive_reason];
        })
        .toEqual([true, "abc"]);
      await expect(wiersz).toHaveCount(0);
    } finally {
      await usunKlientaB2BzDanymi(klient.id);
    }
  });

  test("F-13/K2: powód „ab” nie archiwizuje rekordu (przycisk nieaktywny), powód z 3 znaków archiwizuje", async ({
    page,
  }) => {
    const klient = await zalozKonto({ prefiks: "e2e-f13-k2b", rola: "b2b_client" });
    const notatka = unikalny("E2E F-13/K2 blokada zapisu");
    try {
      const id = await zalozStareZamowienie(klient.id, notatka, 20);

      await otworzPanelAdmina(page, "Porządkowanie");
      const okno = await otworzArchiwizacje(page, notatka);
      const powod = okno.getByLabel("Powód archiwizacji");
      const zapisz = okno.getByRole("button", { name: "Usuń artefakt" });

      await powod.fill("ab");
      await expect(zapisz).toBeDisabled();
      await powod.fill("  ab  ");
      await expect(zapisz).toBeDisabled();
      const [przed] = await pobierz<{ archived_at: string | null }>("b2b_orders", `select=archived_at&id=eq.${id}`);
      expect(przed.archived_at).toBeNull();

      await powod.fill("abc");
      await expect(zapisz).toBeEnabled();
      await zapisz.click();
      await expect(okno).toBeHidden();
      await expect(wierszPorzadkowania(page, notatka)).toHaveCount(0);
      await expect
        .poll(async () =>
          (await pobierz<{ archive_reason: string | null }>("b2b_orders", `select=archive_reason&id=eq.${id}`))[0]
            ?.archive_reason,
        )
        .toBe("ARTEFAKT: abc");
    } finally {
      await usunKlientaB2BzDanymi(klient.id);
    }
  });

  // W-73/K1 (issue #147, ADR-034 pkt 2): trasa kierowcy A (konto testowe z rolą driver, nie admin, którym
  // test się loguje); archiwizacja z /admin?widok=trasy przez menu ArchiveActionMenu idzie przez RPC
  // archiwizuj_rekord. Przed N13 zapis zarządu zmieniał 0 wierszy, a ekran pokazywał „Zarchiwizowano”.
  test("W-73/K1: administrator archiwizuje w „Trasach” punkt trasy innego kierowcy; punkt ma znacznik archiwum w bazie i znika z widoku", async ({
    page,
  }) => {
    const kierowca = await zalozKonto({ prefiks: "e2e-w73-k1-kierowca", rola: "driver" });
    const nazwa = unikalny("E2E W73 K1 trasa kierowcy A");
    const trasy: string[] = [];
    try {
      trasy.push(await wstawTraseFikstury({ nazwa, status: "pending", kierowcaId: kierowca.id }));
      const stan = async () =>
        (
          await pobierz<{ driver_id: string; status: string; archived_at: string | null; archive_reason: string | null }>(
            "delivery_points",
            `select=driver_id,status,archived_at,archive_reason&id=eq.${trasy[0]}`,
          )
        )[0];

      // Punkt wejścia z kryterium: /admin › „Trasy” (otworzWidok admin.trasy) › menu karty › „Archiwizuj”.
      await otworzPanelAdmina(page, "Trasy");
      await expect(page.getByRole("heading", { name: "Rejestr Dostaw" })).toBeVisible();
      const karta = kartaTrasy(page, nazwa);
      await expect(karta).toContainText(kierowca.imie);
      await expect(karta).toContainText("W drodze");

      await karta.getByRole("button").press("Enter");
      await page.getByRole("menuitem", { name: "Archiwizuj" }).press("Enter");
      const okno = page.getByRole("dialog", { name: "Archiwizacja rekordu" });
      await expect(okno).toBeVisible();
      await okno.getByLabel("Powód archiwizacji").fill("E2E W-73/K1 stara trasa");
      await okno.getByRole("button", { name: "Archiwizuj" }).click();

      await expect(okno).toBeHidden();
      await expect(page.getByText("Zarchiwizowano", { exact: true }).first()).toBeVisible();
      await expect(page.getByText("Błąd archiwizacji", { exact: true })).toHaveCount(0);
      await expect
        .poll(async () => {
          const t = await stan();
          return [t.archived_at != null, t.archive_reason, t.driver_id, t.status];
        })
        .toEqual([true, "E2E W-73/K1 stara trasa", kierowca.id, "pending"]);
      await expect(napisTrasy(page, nazwa)).toHaveCount(0);

      // Zarchiwizowany punkt jest w „Archiwalne” ze znacznikiem „Archiwum”.
      await page.getByRole("radio", { name: "Archiwalne" }).click();
      await expect(kartaTrasy(page, nazwa)).toContainText("Archiwum");
    } finally {
      await usunTrasyFikstury(trasy);
      await usunKonto(kierowca.id);
    }
  });

  test("F-13/K3: przywrócona trasa wraca do „Aktywne” albo „Historia” zależnie od statusu", async ({ page }) => {
    const nazwaOczekujaca = unikalny("E2E F13 K3 trasa oczekująca");
    const nazwaDostarczona = unikalny("E2E F13 K3 trasa dostarczona");
    const trasy: string[] = [];
    // W-73/K6 (issue #147): trasy kierowcy innego niż konto admina testu.
    const kierowca = await zalozKonto({ prefiks: "e2e-f13-k3-kierowca", rola: "driver" });
    try {
      trasy.push(
        await wstawTraseFikstury({ nazwa: nazwaOczekujaca, status: "pending", archiwalna: true, kierowcaId: kierowca.id }),
      );
      trasy.push(
        await wstawTraseFikstury({ nazwa: nazwaDostarczona, status: "delivered", archiwalna: true, kierowcaId: kierowca.id }),
      );

      await otworzPanelAdmina(page, "Trasy");
      await expect(page.getByRole("heading", { name: "Rejestr Dostaw" })).toBeVisible();
      // Przed przywróceniem trasy są tylko w „Archiwalne”.
      await expect(napisTrasy(page, nazwaOczekujaca)).toHaveCount(0);

      await page.getByRole("radio", { name: "Archiwalne" }).click();
      for (const nazwa of [nazwaOczekujaca, nazwaDostarczona]) {
        const karta = kartaTrasy(page, nazwa);
        await expect(karta).toContainText("Archiwum");
        // Klawiatura zamiast kliknięcia: toast po poprzednim przywróceniu może zasłaniać przycisk
        // menu (webkit), a Radix otwiera menu i wybiera pozycję także klawiszem Enter.
        await karta.getByRole("button").press("Enter");
        await page.getByRole("menuitem", { name: "Przywróć" }).press("Enter");
        await expect(napisTrasy(page, nazwa)).toHaveCount(0);
      }
      await expect
        .poll(async () =>
          (await pobierz<{ archived_at: string | null }>("delivery_points", `select=archived_at&id=in.(${trasy.join(",")})`))
            .map((t) => t.archived_at),
        )
        .toEqual([null, null]);

      await page.getByRole("radio", { name: "Aktywne" }).click();
      await expect(kartaTrasy(page, nazwaOczekujaca)).toContainText("W drodze");
      await expect(kartaTrasy(page, nazwaOczekujaca)).not.toContainText("Archiwum");
      await expect(napisTrasy(page, nazwaDostarczona)).toHaveCount(0);

      await page.getByRole("radio", { name: "Historia" }).click();
      await expect(kartaTrasy(page, nazwaDostarczona)).toContainText("Dost.");
      await expect(kartaTrasy(page, nazwaDostarczona)).not.toContainText("Archiwum");
      await expect(napisTrasy(page, nazwaOczekujaca)).toHaveCount(0);
    } finally {
      await usunTrasyFikstury(trasy);
      await usunKonto(kierowca.id);
    }
  });
});
