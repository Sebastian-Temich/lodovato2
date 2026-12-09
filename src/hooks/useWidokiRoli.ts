// Widoki panelu dostępne dla zalogowanej roli i aktywny widok w `?widok=` (ADR-032 pkt 4, 5).
// Źródło w M15: dzisiejsze uprawnienia z rejestru src/lib/widoki.ts. Zadanie W-69 podmienia je na
// matrycę z bazy (ADR-031 pkt 5) bez zmiany interfejsu.
import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { rolaMaWidok, widokiPanelu, type PanelWidokow, type Widok } from "@/lib/widoki";

/** Widoki panelu dostępne dla roli zalogowanego użytkownika, w kolejności menu. */
export function useWidokiRoli(panel: PanelWidokow): Widok[] {
  const { user } = useAuth();
  const rola = user?.role;
  return useMemo(() => (rola ? widokiPanelu(panel).filter((w) => rolaMaWidok(rola, w)) : []), [panel, rola]);
}

export interface AktywnyWidok {
  /** Widoki panelu dostępne dla roli. */
  widoki: Widok[];
  /** Widok z `?widok=`; brak albo nieznany parametr → pierwszy dostępny widok. */
  aktywny: Widok | undefined;
  /** Ustawia `?widok=<zakladka>` dla klucza widoku dostępnego dla roli (inny klucz pomija). */
  ustawWidok: (klucz: string) => void;
}

export function useAktywnyWidok(panel: PanelWidokow): AktywnyWidok {
  const widoki = useWidokiRoli(panel);
  const [parametry, ustawParametry] = useSearchParams();
  const zakladka = parametry.get("widok");
  const aktywny = widoki.find((w) => w.zakladka === zakladka) ?? widoki[0];

  const ustawWidok = useCallback(
    (klucz: string) => {
      const cel = widoki.find((w) => w.klucz === klucz);
      if (!cel) return;
      ustawParametry((obecne) => {
        const nowe = new URLSearchParams(obecne);
        nowe.set("widok", cel.zakladka);
        return nowe;
      });
    },
    [widoki, ustawParametry],
  );

  return { widoki, aktywny, ustawWidok };
}
