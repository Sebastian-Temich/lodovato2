import type { ReactNode } from 'react';
import { NaglowekStrony, UkladBiurowy } from '@/components/uklad';
import { WidokInstrukcji } from '@/components/instrukcja/WidokInstrukcji';
import { useAktywnyWidok } from '@/hooks/useWidokiRoli';
import { ZAKLADKA_INSTRUKCJI } from '@/lib/widoki';
import { useAcceptedOrders, usePOSOrders } from '@/hooks/useLogistics';
import { LogisticsSummary } from '@/components/logistics/LogisticsSummary';
import { LogisticsFreezerView } from '@/components/logistics/LogisticsFreezerView';
import { LogisticsPickingQueue } from '@/components/logistics/LogisticsPickingQueue';
import { LogisticsVehicle } from '@/components/logistics/LogisticsVehicle';
import { LogisticsReturns } from '@/components/logistics/LogisticsReturns';
import { LogisticsDriverRoute } from '@/components/logistics/LogisticsDriverRoute';

// Panel Logistyki i Kierowcy w designie v2 (W-65, ADR-032 pkt 6, 7): układ biurowy z menu z rejestru
// widoków (useWidokiRoli('logistyka') przez useAktywnyWidok) w grupach Dzień i Ruchy, na telefonie dolny
// pasek (pasekNaTelefonie, W-65 Z3), aktywny widok w ?widok=, pierwszy widok to Pulpit. Kierowca używa
// tego samego panelu (W-65 Z1). Widoki to dzisiejsze komponenty; Kompletacja w kolumnach statusów (K2).

interface Tresc {
  tytul: string;
  opis: string;
  widok: (przejdz: (zakladka: string) => void) => ReactNode;
}

/** Dzisiejsze identyfikatory zakładek z kafelków Pulpitu (LogisticsSummary) → zakładki rejestru. */
const ZAKLADKA_Z_PULPITU: Record<string, string> = {
  panel: 'pulpit',
  picking: 'kompletacja',
  vehicle: 'auto',
  route: 'trasy',
  returns: 'zwroty',
  freezer: 'mroznia',
};

const TRESC: Record<string, Tresc> = {
  pulpit: {
    tytul: 'Pulpit',
    opis: 'Zamówienia do kompletacji, dostawy na dziś i stan auta.',
    widok: (przejdz) => <LogisticsSummary onNavigate={(t) => przejdz(ZAKLADKA_Z_PULPITU[t] ?? t)} />,
  },
  kompletacja: {
    tytul: 'Kompletacja',
    opis: 'Przesuwaj zamówienia przez kolejne etapy: przyjęcie, pakowanie, załadunek na auto.',
    widok: () => <LogisticsPickingQueue />,
  },
  auto: {
    tytul: 'Auto',
    opis: 'Stan na pace i dostawy na dziś.',
    widok: () => <LogisticsVehicle />,
  },
  trasy: {
    tytul: 'Trasy',
    opis: 'Punkty dostaw na dziś, mapa trasy i zwroty z auta.',
    widok: () => <LogisticsDriverRoute />,
  },
  zwroty: {
    tytul: 'Zwroty i puste',
    opis: 'Zwrot towaru z auta do mroźni i zgłoszenie straty na aucie.',
    widok: () => <LogisticsReturns />,
  },
  mroznia: {
    tytul: 'Stan mroźni',
    opis: 'Stan mroźni centralnej według smaku.',
    widok: () => <LogisticsFreezerView />,
  },
};

/** Statusy zamówień do obsłużenia w Kompletacji (licznik menu, LogisticsV2.jsx). */
const DO_OBSLUZENIA = new Set(['submitted', 'accepted', 'ready_for_dispatch']);

export default function LogisticsDashboard() {
  const { widoki, aktywny, ustawWidok } = useAktywnyWidok('logistyka');
  // Te same zapytania co Kompletacja (wspólna pamięć TanStack Query, bez nowych zapytań).
  const { data: b2b = [] } = useAcceptedOrders();
  const { data: pos = [] } = usePOSOrders();
  const doObsluzenia = [...b2b, ...pos].filter((o) => DO_OBSLUZENIA.has(o.status)).length;

  const tresc = aktywny ? TRESC[aktywny.zakladka] : undefined;
  const przejdz = (zakladka: string) => ustawWidok(`logistyka.${zakladka}`);

  return (
    <UkladBiurowy
      widoki={widoki}
      aktywny={aktywny?.klucz}
      onWybierz={ustawWidok}
      liczniki={{ 'logistyka.kompletacja': doObsluzenia }}
      pasekNaTelefonie
      // W-90/K3 (issue #250): tablica Kompletacji na całą szerokość okna; inne widoki z limitem jak dziś.
      pelnaSzerokosc={aktywny?.zakladka === 'kompletacja'}
    >
      {aktywny?.zakladka === ZAKLADKA_INSTRUKCJI ? (
        <WidokInstrukcji />
      ) : (
        tresc && (
          <>
            <NaglowekStrony tytul={tresc.tytul} opis={tresc.opis} />
            {/* key: zmiana widoku montuje widok od nowa, jak przełączenie dzisiejszej zakładki. */}
            <div key={aktywny?.klucz}>{tresc.widok(przejdz)}</div>
          </>
        )
      )}
    </UkladBiurowy>
  );
}
