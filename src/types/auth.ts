import { createContext, useContext } from 'react';
import { WIDOKI, rolaMaWidok, type Widok } from '@/lib/widoki';

export type UserRole =
  | 'ceo'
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
  ceo: 'PREZES',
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

/**
 * Panel roli według dostępu do danych (ADR-031 pkt 1). Przekierowanie po logowaniu idzie na pierwszy
 * włączony widok roli w kolejności menu (`sciezkaStartowa` niżej; R8); przy matrycy domyślnej to ta sama
 * trasa.
 */
export const ROLE_ROUTES: Record<UserRole, string> = {
  ceo: '/admin',
  admin: '/admin',
  production_manager: '/production',
  warehouse: '/warehouse',
  driver: '/logistics',
  pos_leader: '/pos',
  b2b_client: '/b2b',
  logistics: '/logistics',
};

// ---------------------------------------------------------------------------------------------------
// Widoki roli według matrycy uprawnień (W-69, ADR-031 pkt 5, 6; issue #125, T35). Bez klienta Supabase:
// odczyt matrycy i jej dostawca są w src/hooks/useUprawnieniaWidokow.ts.
// ---------------------------------------------------------------------------------------------------

/** Matryca jednej roli: klucz `panel.zakladka` → czy włączony. */
export type MatrycaRoli = ReadonlyMap<string, boolean>;

/**
 * Widoki roli w kolejności menu (wszystkie panele). Administrator: wszystkie, z `admin.uprawnienia`.
 * Inna rola: pary dozwolone w rejestrze (R4) bez wyłączonych w matrycy; bez matrycy (`null`: stara baza,
 * błąd odczytu) dzisiejsze uprawnienia; klucz rejestru bez wiersza w bazie włączony (R7).
 */
export function widokiRoli(rola: UserRole | null | undefined, matryca: MatrycaRoli | null | undefined): Widok[] {
  if (!rola) return [];
  if (rola === 'admin') return [...WIDOKI];
  return WIDOKI.filter((w) => rolaMaWidok(rola, w) && (matryca?.get(w.klucz) ?? true));
}

/** Ścieżka po logowaniu (R8): trasa pierwszego włączonego widoku roli albo „Brak dostępnych widoków”. */
export function sciezkaStartowa(rola: UserRole | null | undefined, matryca: MatrycaRoli | null | undefined): string {
  if (!rola) return TRASA_OCZEKIWANIA;
  const pierwszy = widokiRoli(rola, matryca)[0];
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
