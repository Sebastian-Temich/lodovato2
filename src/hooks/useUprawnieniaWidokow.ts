// Matryca uprawnień do widoków (W-69; ADR-031 pkt 3–6; issue #125, T35).
//
// - Nawigacja roli: wiersze `uprawnienia_widokow` własnej roli, czytane raz w MatrycaWidokowProvider
//   (TanStack Query, odświeżanie co 60 s i przy powrocie do karty, Z7) i podawane przez kontekst do
//   useWidokiRoli, ProtectedRoute i przekierowań po logowaniu. Bez dostawcy, przed odpowiedzią po
//   błędzie odczytu (stara baza: PGRST205, 42P01) i dla administratora: dzisiejsze uprawnienia z
//   rejestru (ADR-031 pkt 6). Klucz rejestru bez wiersza w bazie jest włączony (R7).
// - Ekran „Uprawnienia” administratora: cała matryca, wersja i 50 ostatnich wpisów historii; zapis
//   wyłącznie funkcją `zapisz_uprawnienia_widokow` (blokada wersji, ADR-031 pkt 3).
// Czyste funkcje (widokiRoli, sciezkaStartowa) i kontekst są w src/types/auth.ts, bez klienta Supabase.
import { createElement, useMemo, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { RolaMatrycy } from '@/lib/widoki';
import { MatrycaRoliKontekst, sciezkaStartowa, type MatrycaRoli, type UserRole } from '@/types/auth';

export const KLUCZ_UPRAWNIEN = 'uprawnienia-widokow';
export const ODSWIEZANIE_MATRYCY_MS = 60_000;

/** Kody braku tabeli na starej bazie: PostgREST (PGRST205) i Postgres (42P01). */
const KODY_BRAKU_TABELI = new Set(['PGRST205', '42P01']);

export function brakTabeliMatrycy(blad: unknown): boolean {
  const kod = (blad as { code?: unknown } | null)?.code;
  return typeof kod === 'string' && KODY_BRAKU_TABELI.has(kod);
}

/** Wiersze matrycy roli z bazy; błąd odczytu rzuca (wywołujący wraca do rejestru). */
export async function pobierzMatryceRoli(rola: UserRole): Promise<MatrycaRoli> {
  const { data, error } = await supabase
    .from('uprawnienia_widokow')
    .select('widok, dozwolony')
    .eq('rola', rola);
  if (error) throw error;
  return new Map((data ?? []).map((w) => [w.widok, w.dozwolony]));
}

/** Ścieżka po logowaniu z odczytem matrycy; błąd odczytu → dzisiejsze uprawnienia (ADR-031 pkt 6). */
export async function pobierzSciezkeStartowa(rola: UserRole | null): Promise<string> {
  if (!rola || rola === 'admin') return sciezkaStartowa(rola, null);
  try {
    return sciezkaStartowa(rola, await pobierzMatryceRoli(rola));
  } catch {
    return sciezkaStartowa(rola, null);
  }
}

/** Dostawca matrycy roli zalogowanego (App.tsx); czytają ją useMatrycaRoli i useWidokiRoli. */
export function MatrycaWidokowProvider({ rola, children }: { rola: UserRole | null; children: ReactNode }) {
  const czyta = !!rola && rola !== 'admin';
  const zapytanie = useQuery({
    queryKey: [KLUCZ_UPRAWNIEN, 'rola', rola],
    queryFn: () => pobierzMatryceRoli(rola as UserRole),
    enabled: czyta,
    staleTime: 0,
    refetchInterval: ODSWIEZANIE_MATRYCY_MS,
    refetchOnWindowFocus: true,
    // Stara baza bez tabeli: od razu dzisiejsze uprawnienia; inny błąd: jedna ponowna próba.
    retry: (proba, blad) => !brakTabeliMatrycy(blad) && proba < 1,
  });
  const matryca = czyta ? (zapytanie.data ?? null) : null;
  const ladowanie = czyta && zapytanie.isLoading;
  const wartosc = useMemo(() => ({ matryca, ladowanie }), [matryca, ladowanie]);
  return createElement(MatrycaRoliKontekst.Provider, { value: wartosc }, children);
}

// ---------------------------------------------------------------------------------------------------
// Ekran „Uprawnienia” (tylko administrator).
// ---------------------------------------------------------------------------------------------------

export interface WierszMatrycy {
  widok: string;
  rola: RolaMatrycy;
  dozwolony: boolean;
}

export interface WpisHistorii {
  id: number;
  kiedy: string;
  /** Imię z profiles.name; `null`, gdy konta już nie ma. */
  kto: string | null;
  widok: string;
  rola: RolaMatrycy;
  stara: boolean;
  nowa: boolean;
}

export interface DaneUprawnien {
  wiersze: WierszMatrycy[];
  wersja: number;
  historia: WpisHistorii[];
}

export const LIMIT_HISTORII = 50;

async function pobierzDaneUprawnien(): Promise<DaneUprawnien> {
  // Najpierw wersja, potem wiersze: zapis innego administratora w międzyczasie daje konflikt wersji,
  // a nie zapis na nieaktualnym obrazie matrycy.
  const wersja = await supabase.rpc('wersja_uprawnien_widokow');
  if (wersja.error) throw wersja.error;

  const [wiersze, historia] = await Promise.all([
    supabase.from('uprawnienia_widokow').select('widok, rola, dozwolony'),
    supabase
      .from('uprawnienia_widokow_historia')
      .select('id, kiedy, kto, widok, rola, stara, nowa')
      .order('id', { ascending: false })
      .limit(LIMIT_HISTORII),
  ]);
  if (wiersze.error) throw wiersze.error;
  if (historia.error) throw historia.error;

  const idKont = [...new Set((historia.data ?? []).map((h) => h.kto).filter((k): k is string => !!k))];
  const imiona = new Map<string, string>();
  if (idKont.length > 0) {
    const profile = await supabase.from('profiles').select('user_id, name').in('user_id', idKont);
    if (profile.error) throw profile.error;
    for (const p of profile.data ?? []) imiona.set(p.user_id, p.name);
  }

  return {
    wersja: Number(wersja.data ?? 0),
    wiersze: (wiersze.data ?? []).filter((w) => w.rola !== 'admin') as WierszMatrycy[],
    historia: (historia.data ?? []).map((h) => ({
      id: h.id,
      kiedy: h.kiedy,
      kto: h.kto ? (imiona.get(h.kto) ?? null) : null,
      widok: h.widok,
      rola: h.rola as RolaMatrycy,
      stara: h.stara,
      nowa: h.nowa,
    })),
  };
}

/**
 * Matryca, wersja i historia dla ekranu „Uprawnienia”. `wstrzymajOdswiezanie` (niezapisane zmiany na
 * ekranie): powrót do karty i ponowne połączenie nie odświeżają danych po cichu, więc wersja i wiersze
 * pod niezapisanymi zmianami zostają (W-75 B4); bez zmian odświeżenie przy powrocie jak dziś.
 */
export function useUprawnieniaWidokow({ wstrzymajOdswiezanie = false }: { wstrzymajOdswiezanie?: boolean } = {}) {
  return useQuery({
    queryKey: [KLUCZ_UPRAWNIEN, 'admin'],
    queryFn: pobierzDaneUprawnien,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: !wstrzymajOdswiezanie,
    refetchOnReconnect: !wstrzymajOdswiezanie,
  });
}

export type RodzajBleduZapisu = 'konflikt' | 'inny';

export class BladZapisuUprawnien extends Error {
  constructor(public readonly rodzaj: RodzajBleduZapisu) {
    super(rodzaj === 'konflikt' ? 'KONFLIKT_WERSJI' : 'ZAPIS_UPRAWNIEN');
    this.name = 'BladZapisuUprawnien';
  }
}

export interface ZmianaUprawnienia {
  widok: string;
  rola: RolaMatrycy;
  dozwolony: boolean;
}

/** Zapis zmian jedną funkcją bazy (cała zmiana albo nic); po zapisie odświeża matrycę i nawigację. */
export function useZapiszUprawnienia() {
  const klient = useQueryClient();
  return useMutation({
    mutationFn: async ({ zmiany, wersja }: { zmiany: ZmianaUprawnienia[]; wersja: number }) => {
      const { data, error } = await supabase.rpc('zapisz_uprawnienia_widokow', {
        _zmiany: zmiany as unknown as never,
        _wersja: wersja,
      });
      if (error) {
        throw new BladZapisuUprawnien(error.message?.includes('KONFLIKT_WERSJI') ? 'konflikt' : 'inny');
      }
      return data as { wersja: number; zmienione: number } | null;
    },
    // Tylko po zapisie: po konflikcie wersji administrator odświeża sam (komunikat W-69).
    onSuccess: () => klient.invalidateQueries({ queryKey: [KLUCZ_UPRAWNIEN] }),
  });
}
