// Treść „Instrukcji” (W-82, ADR-038 pkt 1): pliki docs/uzytkownik/<rola>.md wczytane w buildzie, więc
// dokument w repo i strona w aplikacji mają ten sam tekst; zrzuty z docs/uzytkownik/zrzuty/ jako zasoby
// Vite (adres; obraz ładowany dopiero przy wyświetleniu, loading="lazy").
import type { UserRole } from "@/types/auth";

/**
 * Kolejność ról w przełączniku „Pokaż instrukcję roli” (jak kolumny matrycy, z administratorem na początku).
 * Od N17 bez dawnej roli prezesa: jej treść jest w instrukcji administratora (W-89/K6, R8).
 */
export const ROLE_INSTRUKCJI: readonly UserRole[] = [
  "admin",
  "production_manager",
  "warehouse",
  "logistics",
  "driver",
  "pos_leader",
  "b2b_client",
];

/** Plik instrukcji roli w docs/uzytkownik/ (ADR-038 pkt 1). */
export const PLIK_ROLI: Record<UserRole, string> = {
  admin: "administrator.md",
  production_manager: "produkcja.md",
  warehouse: "magazyn.md",
  logistics: "logistyka.md",
  driver: "kierowca.md",
  pos_leader: "punkt-sprzedazy.md",
  b2b_client: "klient-b2b.md",
};

/** Nazwa roli w nagłówku „Instrukcja: NAZWA ROLI” i w przełączniku (W-82 Z3). */
export const NAZWA_ROLI: Record<UserRole, string> = {
  admin: "Administrator",
  production_manager: "Produkcja",
  warehouse: "Magazyn",
  logistics: "Logistyka",
  driver: "Kierowca",
  pos_leader: "Punkt sprzedaży",
  b2b_client: "Klient B2B",
};

const KATALOG = "/docs/uzytkownik/";

const PLIKI = import.meta.glob<string>("/docs/uzytkownik/*.md", { query: "?raw", import: "default", eager: true });
const ZRZUTY = import.meta.glob<string>("/docs/uzytkownik/zrzuty/**/*.png", { query: "?url", import: "default", eager: true });

/** Treść instrukcji roli albo `undefined`, gdy pliku nie ma (stan „Pusty”). */
export function trescRoli(rola: UserRole): string | undefined {
  return PLIKI[`${KATALOG}${PLIK_ROLI[rola]}`];
}

/** Adres zrzutu dla ścieżki względnej z pliku roli (np. `zrzuty/logistyka/trasy.png`). */
export function adresZrzutu(sciezka: string): string | undefined {
  if (sciezka.includes("..")) return undefined;
  return ZRZUTY[`${KATALOG}${sciezka.replace(/^\.\//, "")}`];
}
