import { expect, test, type Locator, type Page } from "@playwright/test";
import { KONTA, zaloguj, type Konto } from "../fikstury/konta";
import { otworzWidok, type KluczWidoku } from "../wspolne/menu";

// W-63/K1, K4 i W-62/K3 (issue #122, T33; scenariusz O-5): Administrator i Prezes wchodzą od logowania
// na /admin i pracują w układzie biurowym v2: boczne menu w 5 grupach z designu (AdminV2.jsx NAV) i 19
// pozycjach (17 dzisiejszych zakładek + Uprawnienia, W-69 Z9, + Mapa punktów, W-81/T56) oraz grupa „Pomoc”
// z „Instrukcją” (W-82/T58, razem 20), każda pozycja otwiera
// komponent zakładki. Prezes ma to samo menu minus „Uprawnienia” (matryca domyślna). Na 390×844 menu
// jest za przyciskiem „Menu”. Konta z seeda; test tylko czyta (bez zapisów).

const MENU: [grupa: string, pozycje: [KluczWidoku, string][]][] = [
  [
    "Operacje",
    [
      ["admin.pulpit", "Pulpit"],
      ["admin.zamowienia_b2b", "Zamówienia B2B"],
      ["admin.zamowienia_pos", "Zamówienia POS"],
      ["admin.trasy", "Trasy"],
      ["admin.mroznia", "Mroźnia"],
    ],
  ],
  [
    "Stany",
    [
      ["admin.stan_pos", "Stan POS"],
      ["admin.stan_globalny", "Stan globalny"],
      ["admin.magazyn_suchy", "Magazyn suchy"],
    ],
  ],
  [
    "Katalog",
    [
      ["admin.produkty", "Produkty"],
      ["admin.lokalizacje", "Lokalizacje"],
      ["admin.mapa_punktow", "Mapa punktów"],
      ["admin.alokacje", "Alokacje"],
    ],
  ],
  [
    "Kontrola",
    [
      ["admin.dziennik", "Dziennik"],
      ["admin.korekty", "Korekty"],
      ["admin.bezpieczenstwo", "Bezpieczeństwo"],
      ["admin.porzadkowanie", "Porządkowanie"],
    ],
  ],
  [
    "System",
    [
      ["admin.uzytkownicy", "Użytkownicy"],
      ["admin.konfiguracja_pos", "Konfig. POS"],
      ["admin.uprawnienia", "Uprawnienia"],
    ],
  ],
  // T58 (#205, W-82): „Instrukcja” ostatnia, w grupie „Pomoc”.
  ["Pomoc", [["admin.instrukcja", "Instrukcja"]]],
];
const POZYCJE = MENU.flatMap(([, p]) => p);
const OPIS_UPRAWNIEN = "Kto widzi które widoki aplikacji. Nie zmienia dostępu do danych w bazie.";

/** Element dzisiejszego komponentu zakładki, który go wyróżnia (teksty z src/components/admin/*). */
const DZISIEJSZY: Record<KluczWidoku & `admin.${string}`, ((region: Locator) => Locator) | null> = {
  "admin.pulpit": (r) => r.locator('[data-karta="Wymaga uwagi"]'),
  "admin.zamowienia_b2b": (r) => r.getByText("Lista zamówień hurtowych z możliwością akceptacji, odrzucenia i anulowania."),
  "admin.zamowienia_pos": (r) => r.getByText("Zapotrzebowania POS", { exact: true }),
  "admin.trasy": (r) => r.getByRole("heading", { name: "Rejestr Dostaw" }),
  "admin.mroznia": (r) => r.getByText("Mroźnia Centralna", { exact: true }),
  "admin.stan_pos": (r) => r.getByPlaceholder("Nazwa lub adres punktu…"),
  "admin.stan_globalny": (r) => r.getByRole("columnheader", { name: "SUMA" }),
  "admin.magazyn_suchy": (r) => r.getByRole("tab", { name: /^Braki \(\d+\)$/ }),
  "admin.produkty": (r) => r.getByText("Słownik Produktów", { exact: true }),
  "admin.lokalizacje": (r) => r.getByText("Zarządzanie punktami, mroźniami, pojazdami i magazynami suchymi.", { exact: true }),
  // W-81 (T56): mapa albo stan pusty, zależnie od współrzędnych punktów w bazie testowej.
  "admin.mapa_punktow": (r) => r.locator("[data-mapa-punktow]"),
  // „Dodaj alokację” to tytuł okna; panel ma nagłówek karty (ten sam tekst co F-10/K3).
  "admin.alokacje": (r) => r.getByText("Pule Dostępności (Alokacje)", { exact: true }),
  "admin.dziennik": (r) => r.getByText("Dziennik operacji", { exact: true }),
  "admin.korekty": (r) => r.getByRole("tab", { name: "Inwentaryzacja" }).first(),
  "admin.bezpieczenstwo": (r) => r.getByText(/^Aktywne partie \(\d+\)$/).first(),
  "admin.porzadkowanie": (r) => r.getByRole("heading", { name: "Porządkowanie danych" }),
  "admin.uzytkownicy": (r) => r.getByText(/^Lista Użytkowników \(\d+\)/).first(),
  "admin.konfiguracja_pos": (r) => r.getByRole("heading", { name: "Konfiguracja POS", exact: true }),
  "admin.uprawnienia": null,
  // T58: strona instrukcji ma własny nagłówek „Instrukcja: ROLA” zamiast nagłówka z etykietą widoku.
  "admin.instrukcja": (r) => r.getByRole("heading", { level: 1, name: /^Instrukcja: (Administrator|Prezes)$/ }),
};

/** Treść aktywnego widoku: sekcja z nazwą widoku (AdminDashboard.tsx). */
function region(page: Page, etykieta: string): Locator {
  return page.getByRole("region", { name: etykieta, exact: true });
}

/** Boczne menu (widoczne) albo lista „Menu” na wąskim ekranie. */
function menuPanelu(page: Page): Locator {
  return page.getByRole("navigation", { name: "Menu panelu" }).filter({ visible: true });
}

async function sprawdzMenu(page: Page, oczekiwane: typeof MENU): Promise<void> {
  const menu = menuPanelu(page);
  await expect(menu).toHaveCount(1);
  await expect(menu.getByRole("heading", { level: 2 })).toHaveText(oczekiwane.map(([grupa]) => grupa));
  const pozycje = oczekiwane.flatMap(([, p]) => p);
  const elementy = menu.locator("[data-widok]");
  await expect(elementy).toHaveCount(pozycje.length);
  expect(
    await elementy.evaluateAll((el) => el.map((e) => [e.getAttribute("data-widok"), e.getAttribute("data-etykieta")])),
  ).toEqual(pozycje.map(([klucz, etykieta]) => [klucz, etykieta]));
}

async function zalogujDoPanelu(page: Page, konto: Konto): Promise<void> {
  await zaloguj(page, konto);
  await expect(page).toHaveURL(/\/admin(\?|$)/);
  await expect(page.locator('[data-uklad="biurowy"]')).toBeVisible();
  // Start: Pulpit.
  await expect(page.getByRole("heading", { level: 1, name: "Pulpit" })).toBeVisible();
  await expect(page.locator('[data-karta="Wymaga uwagi"]')).toBeVisible();
}

test.describe("W-63 Panel Administratora v2 (komputer 1280×800)", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("W-63/K1: po logowaniu /admin ma boczne menu w 5 grupach z designu i „Pomoc” (20 pozycji); każda pozycja otwiera dzisiejszy komponent", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await zalogujDoPanelu(page, KONTA.admin);

    // W-62/K3: przy 1280×800 boczne menu widoczne, bez przycisku „Menu”.
    await sprawdzMenu(page, MENU);
    await expect(page.getByRole("button", { name: "Menu", exact: true })).toHaveCount(0);

    for (const [klucz, etykieta] of [...POZYCJE.slice(1), POZYCJE[0]]) {
      await otworzWidok(page, klucz);
      await expect(page.locator(`[data-widok="${klucz}"]`)).toHaveAttribute("aria-current", "page");
      const tresc = region(page, etykieta);
      if (klucz !== "admin.instrukcja") {
        await expect(tresc.getByRole("heading", { level: 1, name: etykieta, exact: true })).toBeVisible();
      }
      const dzisiejszy = DZISIEJSZY[klucz as keyof typeof DZISIEJSZY];
      if (dzisiejszy) {
        await expect(dzisiejszy(tresc)).toBeVisible();
      } else {
        // Uprawnienia: sam nagłówek z opisem (tabelę matrycy wpina T35).
        await expect(tresc.getByText(OPIS_UPRAWNIEN, { exact: true })).toBeVisible();
      }
    }
  });

  test("W-63/K4: Prezes po zalogowaniu widzi ten sam panel i menu co administrator minus „Uprawnienia”", async ({ page }) => {
    await zalogujDoPanelu(page, KONTA.ceo);

    const bezUprawnien = MENU.map(
      ([grupa, pozycje]) => [grupa, pozycje.filter(([klucz]) => klucz !== "admin.uprawnienia")] as (typeof MENU)[number],
    );
    await sprawdzMenu(page, bezUprawnien);
    await expect(page.locator('[data-widok="admin.uprawnienia"]')).toHaveCount(0);

    // Ten sam panel: przykładowe widoki z dzisiejszymi komponentami.
    for (const [klucz, etykieta] of [
      ["admin.zamowienia_b2b", "Zamówienia B2B"],
      ["admin.uzytkownicy", "Użytkownicy"],
    ] as [KluczWidoku & keyof typeof DZISIEJSZY, string][]) {
      await otworzWidok(page, klucz);
      const dzisiejszy = DZISIEJSZY[klucz];
      if (dzisiejszy) await expect(dzisiejszy(region(page, etykieta))).toBeVisible();
    }

    // Link do „Uprawnień” prowadzi Prezesa na pierwszy dostępny widok (Pulpit).
    await page.goto("/admin?widok=uprawnienia");
    await expect(page.getByRole("heading", { level: 1, name: "Pulpit" })).toBeVisible();
    await expect(page.getByText(OPIS_UPRAWNIEN, { exact: true })).toHaveCount(0);
  });
});

test.describe("W-62/K3 Panel Administratora v2 (telefon 390×844)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const konto of [KONTA.admin, KONTA.ceo]) {
    test(`W-62/K3: ${konto.etykieta} — menu ukryte za przyciskiem „Menu”, który otwiera listę; wybór pozycji otwiera widok`, async ({
      page,
    }) => {
      await zalogujDoPanelu(page, konto);

      await expect(page.locator("[data-widok]").filter({ visible: true })).toHaveCount(0);
      const przycisk = page.getByRole("button", { name: "Menu", exact: true });
      await expect(przycisk).toBeVisible();
      await przycisk.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      const oczekiwane =
        konto.rola === "admin"
          ? MENU
          : MENU.map(
              ([g, p]) => [g, p.filter(([k]) => k !== "admin.uprawnienia")] as (typeof MENU)[number],
            );
      await sprawdzMenu(page, oczekiwane);

      await page.getByRole("dialog").locator('[data-widok="admin.korekty"]').click();
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(page).toHaveURL(/[?&]widok=korekty(&|$)/);
      await expect(DZISIEJSZY["admin.korekty"]!(region(page, "Korekty"))).toBeVisible();
    });
  }
});
