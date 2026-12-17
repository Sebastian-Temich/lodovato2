import type { ReactNode } from 'react';
import { NaglowekStrony, UkladBiurowy } from '@/components/uklad';
import { WidokInstrukcji } from '@/components/instrukcja/WidokInstrukcji';
import { useAktywnyWidok } from '@/hooks/useWidokiRoli';
import { ZAKLADKA_INSTRUKCJI } from '@/lib/widoki';
import { InventoryList } from '@/components/warehouse/InventoryList';
import { TransferForm } from '@/components/warehouse/TransferForm';
import { ReportLossForm } from '@/components/warehouse/ReportLossForm';
import { ReturnForm } from '@/components/warehouse/ReturnForm';

// Panel Magazynu w designie v2 (W-64, ADR-032 pkt 6, 7): układ biurowy z menu z rejestru widoków
// (useWidokiRoli('magazyn') przez useAktywnyWidok), aktywny widok w ?widok=, pierwszy widok to Stan
// magazynu. Formularze wydania, zwrotu i straty bez zmian (W-64/K3).

interface Tresc {
  tytul: string;
  opis: string;
  widok: ReactNode;
}

const TRESC: Record<string, Tresc> = {
  stan: {
    tytul: 'Stan magazynu',
    opis: 'Wszystkie partie w mroźni, pogrupowane wg smaku. Wydawaj od najstarszej gotowej partii.',
    widok: <InventoryList />,
  },
  wydanie: {
    tytul: 'Wydanie do POS',
    opis: 'Wewnętrzny transfer z mroźni centralnej do punktu przez kierowcę. Zamówienia B2B obsługuje Logistyka.',
    widok: <TransferForm />,
  },
  zwroty: {
    tytul: 'Zwroty',
    opis: 'Przyjęcie towaru wracającego z aut i punktów sprzedaży do mroźni centralnej.',
    widok: <ReturnForm />,
  },
  straty: {
    tytul: 'Straty',
    opis: 'Zgłoś utratę towaru. Wybierz partię, ilość i powód.',
    widok: <ReportLossForm />,
  },
};

export default function WarehouseDashboard() {
  const { widoki, aktywny, ustawWidok } = useAktywnyWidok('magazyn');
  const tresc = aktywny ? TRESC[aktywny.zakladka] : undefined;

  return (
    <UkladBiurowy widoki={widoki} aktywny={aktywny?.klucz} onWybierz={ustawWidok}>
      {aktywny?.zakladka === ZAKLADKA_INSTRUKCJI ? (
        <WidokInstrukcji />
      ) : (
        tresc && (
          <>
            <NaglowekStrony tytul={tresc.tytul} opis={tresc.opis} />
            {/* key: zmiana widoku montuje formularz od nowa, jak przełączenie dzisiejszej zakładki. */}
            <div key={aktywny?.klucz}>{tresc.widok}</div>
          </>
        )
      )}
    </UkladBiurowy>
  );
}
