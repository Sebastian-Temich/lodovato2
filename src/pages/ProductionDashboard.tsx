import type { ReactNode } from 'react';
import { NaglowekStrony, UkladBiurowy } from '@/components/uklad';
import { WidokInstrukcji } from '@/components/instrukcja/WidokInstrukcji';
import { useAktywnyWidok } from '@/hooks/useWidokiRoli';
import { ZAKLADKA_INSTRUKCJI } from '@/lib/widoki';
import { Zasilenie } from '@/components/production/Zasilenie';
import { FreezerDashboard } from '@/components/production/FreezerDashboard';
import { ProductionHistory } from '@/components/production/ProductionHistory';
import { AddFlavorForm } from '@/components/production/AddFlavorForm';

// Panel Produkcji w designie v2 (W-66, ADR-032 pkt 6, 7): układ biurowy z menu z rejestru widoków
// (useWidokiRoli('produkcja') przez useAktywnyWidok) w grupach Produkcja, Katalog i Historia, aktywny
// widok w ?widok=, pierwszy widok to Zasilenie. Mroźnia, Smaki i Historia partii to dzisiejsze
// komponenty (W-66/K1).

interface Tresc {
  tytul: string;
  opis: string;
  widok: ReactNode;
}

const TRESC: Record<string, Tresc> = {
  zasilenie: {
    tytul: 'Zasilenie',
    opis: 'Rejestruj wyprodukowane partie lodów. Wybierz smak, aby dodać nową partię.',
    widok: <Zasilenie />,
  },
  mroznia: {
    tytul: 'Mroźnia',
    opis: 'Stan mroźni centralnej według smaku.',
    widok: <FreezerDashboard />,
  },
  smaki: {
    tytul: 'Smaki',
    opis: 'Katalog smaków: dodawanie nowego smaku z kategorią.',
    widok: <AddFlavorForm />,
  },
  historia: {
    tytul: 'Historia partii',
    opis: 'Wszystkie zarejestrowane zasilenia mroźni, z filtrem dat.',
    widok: <ProductionHistory />,
  },
};

export default function ProductionDashboard() {
  const { widoki, aktywny, ustawWidok } = useAktywnyWidok('produkcja');
  const tresc = aktywny ? TRESC[aktywny.zakladka] : undefined;

  return (
    <UkladBiurowy widoki={widoki} aktywny={aktywny?.klucz} onWybierz={ustawWidok}>
      {aktywny?.zakladka === ZAKLADKA_INSTRUKCJI ? (
        <WidokInstrukcji />
      ) : (
        tresc && (
          <>
            <NaglowekStrony tytul={tresc.tytul} opis={tresc.opis} />
            {/* key: zmiana widoku montuje widok od nowa, jak przełączenie dzisiejszej zakładki. */}
            <div key={aktywny?.klucz}>{tresc.widok}</div>
          </>
        )
      )}
    </UkladBiurowy>
  );
}
