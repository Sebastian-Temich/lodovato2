import { useState } from 'react';
import { MousePointerClick } from 'lucide-react';
import { ArkuszDolny } from '@/components/uklad';
import { OD_BIURKA, useZapytanieMedialne } from '@/components/uklad/useZapytanieMedialne';
import { Flavor } from '@/hooks/useFlavors';
import { FlavorGrid } from './FlavorGrid';
import { FormularzPartii, PanelRejestracji } from './PanelRejestracji';
import { dzisiejszaData } from './wyglad';
import { TodayProduction } from './TodayProduction';

// Widok Zasilenie panelu Produkcji v2 (W-66/K2, K4; ProductionV2.jsx widok `feed`): kafelki smaków
// z wyszukiwaniem i filtrem, a obok (od 1024 px) panel rejestracji partii i lista dzisiejszych
// partii. Poniżej 1024 px lista dzisiejszych jest pod kafelkami, a wybór smaku otwiera formularz
// partii w arkuszu od dołu (W-66 Z2).

export function Zasilenie() {
  const [wybrany, ustawWybrany] = useState<Flavor | null>(null);
  const obokListy = useZapytanieMedialne(OD_BIURKA);
  const zamknij = () => ustawWybrany(null);

  if (obokListy) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6">
        <FlavorGrid onFlavorSelect={ustawWybrany} wybranyId={wybrany?.id} />
        {/* Bez sticky z prototypu: przy długiej liście smaków dół kolumny (lista dzisiejszych) byłby
            nieosiągalny, bo kolumna jest wyższa niż okno. */}
        <div className="flex flex-col gap-4">
          {wybrany ? (
            // key: inny smak montuje formularz od nowa (jak dzisiejsze okno otwierane dla smaku).
            <PanelRejestracji key={wybrany.id} flavor={wybrany} onZamknij={zamknij} />
          ) : (
            <div className="rounded-xl border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              <MousePointerClick aria-hidden="true" className="mx-auto h-7 w-7" />
              <p className="mt-2">Wybierz smak, aby zarejestrować partię.</p>
            </div>
          )}
          <TodayProduction />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <FlavorGrid onFlavorSelect={ustawWybrany} wybranyId={wybrany?.id} />
      <TodayProduction />
      <ArkuszDolny
        otwarty={wybrany !== null}
        onZmianaOtwarcia={(otwarty) => {
          if (!otwarty) zamknij();
        }}
        tytul={wybrany?.name ?? ''}
        opis={dzisiejszaData()}
      >
        {wybrany && <FormularzPartii key={wybrany.id} flavor={wybrany} onZamknij={zamknij} />}
      </ArkuszDolny>
    </div>
  );
}
