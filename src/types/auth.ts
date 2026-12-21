import { createContext, useContext } from 'react';
import { WIDOKI, rolaMaWidok, type Widok } from '@/lib/widoki';

// Role aplikacji. Od N17 (W-89 R1, ADR-041 pkt 7) jedna rola zarządcza `admin`: wartość dawnej roli
// prezesa zostaje tylko w typie bazy (src/integrations/supabase/types.ts) do kontrakcji, aplikacja jej nie
// pokazuje ani nie nadaje.
export type UserRole =
  | 'admin'
  | 'production_manager'
  | 'warehouse'
  | 'driver'
  | 'pos_leader'
  | 'b2b_client'
  | 'logistics';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'ADMINISTRATOR',
  production_manager: 'PRODUKCJA',
  warehouse: 'MAGAZYN',
  driver: 'KIEROWCA',
  pos_leader: 'PUNKT SPRZEDAŻY',
  b2b_client: 'KLIENT B2B',
  logistics: 'LOGISTYKA',
};

/** Konto bez roli (F-01). */
export const TRASA_OCZEKIWANIA = '/oczekiwanie';

/** Rola bez żadnego włączonego widoku w matrycy (W-69/K9, Z8). */
export const TRASA_BRAK_WIDOKOW = '/brak-widokow';

// ---------------------------------------------------------------------------------------------------
// Widoki roli według matrycy uprawnień (W-69, ADR-031 pkt 5, 6; issue #125, T35). Bez klienta Supabase:
// odczyt matrycy i jej dostawca są w src/hooks/useUprawnieniaWidokow.ts.
// ---------------------------------------------------------------------------------------------------

/** Matryca jednej roli: klucz `panel.zakladka` → czy włączony. */
export type MatrycaRoli = ReadonlyMap<string, boolean>;

/**
 * Widoki roli w kolejności menu (wszystkie panele). Administrator: wszystkie, z `admin.uprawnienia`.
 * Inna rola: pary dozwolone w rejestrze (R4) bez wyłączonych w matrycy; bez matrycy (`null`: stara baza,
 * błąd odczytu) dzisiejsze uprawnienia; klucz rejestru bez wiersza w bazie włączony (R7). Widok
 * `pozaMatryca` („Instrukcja”, ADR-037 pkt 1) dochodzi na końcu panelu, w którym rola ma co najmniej
 * jeden widok matrycy, niezależnie od wpisów matrycy (W-82 R2).
 */
export function widokiRoli(rola: UserRole | null | undefined, matryca: MatrycaRoli | null | undefined): Widok[] {
  if (!rola) return [];
  if (rola === 'admin') return [...WIDOKI];
  const zMatrycy = WIDOKI.filter((w) => !w.pozaMatryca && rolaMaWidok(rola, w) && (matryca?.get(w.klucz) ?? true));
  const panele = new Set(zMatrycy.map((w) => w.panel));
  return WIDOKI.filter((w) => (w.pozaMatryca ? panele.has(w.panel) : zMatrycy.includes(w)));
}

/**
 * Ścieżka po logowaniu (R8): trasa pierwszego włączonego widoku matrycy roli albo „Brak dostępnych
 * widoków”; widok `pozaMatryca` się nie liczy (ADR-037 pkt 5).
 */
export function sciezkaStartowa(rola: UserRole | null | undefined, matryca: MatrycaRoli | null | undefined): string {
  if (!rola) return TRASA_OCZEKIWANIA;
  const pierwszy = widokiRoli(rola, matryca).find((w) => !w.pozaMatryca);
  return pierwszy ? pierwszy.trasa : TRASA_BRAK_WIDOKOW;
}

export interface StanMatrycyRoli {
  /** Matryca roli albo `null` (brak dostawcy, administrator, błąd odczytu: dzisiejsze uprawnienia). */
  matryca: MatrycaRoli | null;
  /** Pierwszy odczyt w toku: trasy czekają, żeby nie pokazać na chwilę wyłączonego widoku. */
  ladowanie: boolean;
}

/** Ustawia MatrycaWidokowProvider (src/hooks/useUprawnieniaWidokow.ts); bez niego dzisiejsze uprawnienia. */
export const MatrycaRoliKontekst = createContext<StanMatrycyRoli>({ matryca: null, ladowanie: false });

/** Matryca roli zalogowanego użytkownika. */
export function useMatrycaRoli(): StanMatrycyRoli {
  return useContext(MatrycaRoliKontekst);
}
