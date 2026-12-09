import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  ODSWIEZANIE_ZAPASOWE_MS,
  OKNO_LACZENIA_MS,
  TABELE_NA_ZYWO,
  kluczeDlaTabel,
  wszystkieKlucze,
  type KluczZapytania,
} from '@/lib/naZywo';

// Numer kanału w karcie: każde zamontowanie dostaje nowy temat, bo supabase-js zwraca istniejący kanał o
// tej samej nazwie, a stary jest zamykany asynchronicznie (StrictMode, zmiana roli).
let licznikKanalow = 0;

/**
 * Odświeżanie na żywo dla zalogowanej sesji (W-71; ADR-033 pkt 2..6). Jeden kanał Realtime z
 * `postgres_changes` na każdą tabelę z mapy `src/lib/naZywo.ts`. Zdarzenie tylko unieważnia klucze swojej
 * tabeli (łączone w oknie 300 ms), więc dane i uprawnienia dalej wyznacza zapytanie ekranu (RLS SELECT).
 * Gdy kanał nie jest SUBSCRIBED, co 30 s unieważnia wszystkie klucze mapy; po powrocie do SUBSCRIBED od
 * razu raz. Wylogowanie i zmiana roli zamykają kanał. Montowany w DashboardLayout.
 */
export function useOdswiezanieNaZywo(uzytkownikId: string | undefined, rola: string | undefined) {
  const klient = useQueryClient();

  useEffect(() => {
    if (!uzytkownikId) return;

    let zamkniety = false;
    let byloRozlaczenie = false;
    const oczekujace = new Set<string>();
    let timerLaczenia: ReturnType<typeof setTimeout> | undefined;
    let timerZapasu: ReturnType<typeof setInterval> | undefined;

    const uniewaznij = (klucze: KluczZapytania[]) => {
      for (const k of klucze) void klient.invalidateQueries({ queryKey: [...k] });
    };

    const wlaczZapas = () => {
      if (timerZapasu === undefined) {
        timerZapasu = setInterval(() => uniewaznij(wszystkieKlucze()), ODSWIEZANIE_ZAPASOWE_MS);
      }
    };
    const wylaczZapas = () => {
      if (timerZapasu !== undefined) clearInterval(timerZapasu);
      timerZapasu = undefined;
    };

    const naZdarzenie = (tabela: string) => {
      if (zamkniety) return;
      oczekujace.add(tabela);
      if (timerLaczenia !== undefined) return;
      timerLaczenia = setTimeout(() => {
        timerLaczenia = undefined;
        const tabele = [...oczekujace];
        oczekujace.clear();
        uniewaznij(kluczeDlaTabel(tabele));
      }, OKNO_LACZENIA_MS);
    };

    licznikKanalow += 1;
    const nazwa = `na-zywo:${uzytkownikId}:${licznikKanalow}`;
    let kanal = supabase.channel(nazwa);
    for (const tabela of TABELE_NA_ZYWO) {
      kanal = kanal.on('postgres_changes', { event: '*', schema: 'public', table: tabela }, () => naZdarzenie(tabela));
    }

    // Do pierwszego SUBSCRIBED działa zapas: kanał, który nigdy się nie połączy, też odświeża co 30 s.
    wlaczZapas();
    kanal.subscribe((status) => {
      if (zamkniety) return;
      if (status === 'SUBSCRIBED') {
        wylaczZapas();
        if (byloRozlaczenie) uniewaznij(wszystkieKlucze());
        byloRozlaczenie = false;
        return;
      }
      console.warn(`[na-zywo] kanał ${nazwa}: ${status}, odświeżanie co ${ODSWIEZANIE_ZAPASOWE_MS / 1000} s`);
      byloRozlaczenie = true;
      wlaczZapas();
    });

    return () => {
      zamkniety = true;
      if (timerLaczenia !== undefined) clearTimeout(timerLaczenia);
      wylaczZapas();
      void supabase.removeChannel(kanal);
    };
  }, [klient, uzytkownikId, rola]);
}
