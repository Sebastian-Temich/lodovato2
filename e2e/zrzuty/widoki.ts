import { PANELE, WIDOKI, type PanelWidokow, type Widok } from "../../src/lib/widoki";
import type { NazwaKonta } from "../fikstury/konta";

// Lista zrzutów dokumentacji (issue #206, T59; ADR-038 pkt 5) liczona z rejestru widoków
// src/lib/widoki.ts: nowy widok w rejestrze = nowy zrzut, bez zmiany tego pliku. Poza listą tylko
// „Instrukcja” (`pozaMatryca`), bo to ona pokazuje te zrzuty.

/**
 * Stała data przeglądarki (page.clock): wtorek 2026-12-15, 12:00 w Polsce. Ta sama chwila jest w
 * e2e/zrzuty/przygotuj-dane.sql (tam przesuwane są daty seeda). Musi być w przeszłości: zegar
 * przeglądarki po czasie serwera uznałby świeżą sesję logowania za wygasłą.
 */
export const CHWILA = new Date("2026-12-15T12:00:00+01:00");

export interface Wariant {
  /** Końcówka nazwy pliku: pusta dla komputera. */
  koncowka: "" | "-telefon" | "-tablet";
  okno: { width: number; height: number };
  konto: NazwaKonta;
}

const KOMPUTER = { koncowka: "", okno: { width: 1280, height: 800 } } as const;
const TELEFON = { koncowka: "-telefon", okno: { width: 390, height: 844 } } as const;
const TABLET = { koncowka: "-tablet", okno: { width: 900, height: 1200 } } as const;

/** Rozmiary i konta paneli; `Record` wymusza wpis dla nowego panelu (błąd typów). */
const WARIANTY: Record<PanelWidokow, Wariant[]> = {
  admin: [{ ...KOMPUTER, konto: "admin" }],
  produkcja: [{ ...KOMPUTER, konto: "production_manager" }],
  magazyn: [{ ...KOMPUTER, konto: "warehouse" }],
  logistyka: [
    { ...KOMPUTER, konto: "logistics" },
    { ...TELEFON, konto: "driver" },
  ],
  pos: [
    { ...TELEFON, konto: "pos_leader" },
    { ...TABLET, konto: "pos_leader" },
  ],
  b2b: [
    { ...TELEFON, konto: "b2b_client" },
    { ...TABLET, konto: "b2b_client" },
  ],
};

export interface Zrzut extends Wariant {
  widok: Widok;
  /** Ścieżka pliku w repo i w artefakcie `zrzuty-dokumentacji`. */
  plik: string;
}

export const ZRZUTY: Zrzut[] = (Object.keys(PANELE) as PanelWidokow[]).flatMap((panel) =>
  WARIANTY[panel].flatMap((wariant) =>
    WIDOKI.filter((w) => w.panel === panel && !w.pozaMatryca).map((widok) => ({
      ...wariant,
      widok,
      plik: `docs/uzytkownik/zrzuty/${panel}/${widok.zakladka}${wariant.koncowka}.png`,
    })),
  ),
);

/** Widok rejestru po kluczu `panel.zakladka`; brak wpisu to błąd listy zrzutów, nie pusty zrzut. */
function widokRejestru(klucz: string): Widok {
  const widok = WIDOKI.find((w) => w.klucz === klucz);
  if (!widok) throw new Error(`Brak widoku ${klucz} w src/lib/widoki.ts`);
  return widok;
}

/**
 * Dodatkowy zrzut okna „Załaduj na auto” w Kompletacji (N16, W-85/K1; issue #225): komputer, konto
 * logistyka. Nazwa pliku z „_”, bo instrukcja wymaga nazw `zakladka[_opis](-telefon|-tablet)?.png`.
 */
export const OKNO_ZALADUNKU: Zrzut = {
  ...KOMPUTER,
  konto: "logistics",
  widok: widokRejestru("logistyka.kompletacja"),
  plik: "docs/uzytkownik/zrzuty/logistyka/kompletacja_zaladuj.png",
};

/**
 * Zrzuty logowania i haseł (N18, W-92–W-95; issue #264). Ekrany spoza rejestru widoków i okno „Zmień hasło”
 * są w katalogu `konto/`, okna administratora przy widoku „Użytkownicy”.
 */
export const ZRZUTY_KONTA = {
  logowanie: { okno: KOMPUTER.okno, plik: "docs/uzytkownik/zrzuty/konto/logowanie.png" },
  zapomniane: { okno: KOMPUTER.okno, plik: "docs/uzytkownik/zrzuty/konto/logowanie_zapomniane.png" },
  ustawHaslo: [
    { okno: KOMPUTER.okno, plik: "docs/uzytkownik/zrzuty/konto/ustaw_haslo.png" },
    { okno: TELEFON.okno, plik: "docs/uzytkownik/zrzuty/konto/ustaw_haslo-telefon.png" },
  ],
  zmienHaslo: [
    { okno: KOMPUTER.okno, konto: "warehouse", widok: widokRejestru("magazyn.stan"), plik: "docs/uzytkownik/zrzuty/konto/zmien_haslo.png" },
    { okno: TELEFON.okno, konto: "pos_leader", widok: widokRejestru("pos.start"), plik: "docs/uzytkownik/zrzuty/konto/zmien_haslo-telefon.png" },
  ],
  uzytkownicy: { okno: KOMPUTER.okno, konto: "admin", widok: widokRejestru("admin.uzytkownicy") },
  dodajUzytkownika: "docs/uzytkownik/zrzuty/admin/uzytkownicy_dodaj.png",
  resetujHaslo: "docs/uzytkownik/zrzuty/admin/uzytkownicy_resetuj.png",
} as const;

/**
 * Dodatkowy zrzut całej tablicy Kompletacji (N16, W-87; issue #225): pięć kolumn w jednym rzędzie, w tym
 * „W trasie” ze znacznikiem czekania i „Dostarczone”. Konto logistyka. Okno 1920 px (N17, issue #245):
 * Kompletacja ma treść na całą szerokość (T73, issue #250), a kontener przestaje przewijać się w bok od
 * ok. 1720 px (5 × 280 px + odstępy + menu 232 px + marginesy); przy 1600 px „Dostarczone” byłoby ucięte.
 */
export const TABLICA_KOMPLETACJI: Zrzut = {
  koncowka: "",
  okno: { width: 1920, height: 1000 },
  konto: "logistics",
  widok: widokRejestru("logistyka.kompletacja"),
  plik: "docs/uzytkownik/zrzuty/logistyka/kompletacja_kolumny.png",
};
