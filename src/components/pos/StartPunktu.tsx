import type { ReactNode } from 'react';
import { AlertTriangle, Check, ChevronRight, ClipboardCheck, PackageCheck, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { STREFA_POLSKA } from '@/lib/dataLokalna';
import { inwentaryzacjaZDzisiaj } from './zadaniaDnia';

// Start punktu sprzedaży v2 (W-67/K2; POSV2.jsx StartView i TaskRow). Trzy zadania dnia z karty W-67
// (Z1): inwentaryzacja dnia, dostawy do potwierdzenia, niski stan. Liczby przychodzą od strony z danych
// już pobieranych (bez nowych zapytań).

// „Braki” prowadzi do „Zgłoś brak” (pos.braki), #179 pkt 5.
export type CelZadania = 'pos.inwentaryzacja' | 'pos.dostawy' | 'pos.braki';

export interface StartPunktuProps {
  /** `created_at` ostatniej inwentaryzacji punktu (useLatestShortages().inventoryDate) albo null. */
  ostatniaInwentaryzacja: string | null;
  /** Dostawy czekające na potwierdzenie odbioru (useIncomingDeliveries). */
  dostawyDoPotwierdzenia: number;
  /** Smaki z niskim stanem (ta sama reguła co plakietka „niski stan” w nagłówku). */
  niskiStan: number;
  onPrzejdz: (klucz: CelZadania) => void;
  /** Chwila „teraz” (testy); domyślnie bieżąca. */
  teraz?: Date;
  /** Stan punktu pod zadaniami (kuwety). */
  children?: ReactNode;
}

const godzinaWarszawa = new Intl.DateTimeFormat('pl-PL', {
  timeZone: STREFA_POLSKA,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Odmiana „smak” po liczbie: 1 smak, 2–4 smaki (bez 12–14), pozostałe smaków. */
function smaki(n: number): string {
  if (n === 1) return 'smak';
  const jednosci = n % 10;
  const dziesiatki = n % 100;
  if (jednosci >= 2 && jednosci <= 4 && (dziesiatki < 12 || dziesiatki > 14)) return 'smaki';
  return 'smaków';
}

interface WierszZadaniaProps {
  id: string;
  ikona: LucideIcon;
  tytul: string;
  opis: string;
  zrobione: boolean;
  wyroznione: boolean;
  onClick: () => void;
}

function WierszZadania({ id, ikona: Ikona, tytul, opis, zrobione, wyroznione, onClick }: WierszZadaniaProps) {
  return (
    <button
      type="button"
      data-zadanie={id}
      data-stan={zrobione ? 'zrobione' : 'do-zrobienia'}
      aria-label={`${tytul}: ${opis}`}
      onClick={onClick}
      className={cn(
        'flex min-h-[76px] w-full items-center gap-3.5 rounded-2xl border-2 p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none',
        zrobione
          ? 'border-border bg-muted'
          : wyroznione
            ? 'border-brand-black bg-brand-peach/20'
            : 'border-brand-black/10 bg-white',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px]',
          zrobione ? 'bg-green-100 text-green-600' : wyroznione ? 'bg-brand-black text-white' : 'bg-brand-peach text-brand-black',
        )}
      >
        {zrobione ? <Check className="h-6 w-6" /> : <Ikona className="h-6 w-6" />}
      </span>
      <span aria-hidden="true" className="min-w-0 flex-1">
        <span className={cn('block text-base font-black uppercase', zrobione ? 'text-muted-foreground' : 'text-brand-black')}>
          {tytul}
        </span>
        <span className="mt-0.5 block text-[13px] text-muted-foreground">{opis}</span>
      </span>
      {!zrobione && <ChevronRight aria-hidden="true" className="h-[22px] w-[22px] shrink-0" />}
    </button>
  );
}

export function StartPunktu({
  ostatniaInwentaryzacja,
  dostawyDoPotwierdzenia,
  niskiStan,
  onPrzejdz,
  teraz = new Date(),
  children,
}: StartPunktuProps) {
  const chwilaInwentaryzacji = ostatniaInwentaryzacja ? new Date(ostatniaInwentaryzacja) : null;
  const inwentaryzacjaDzis = inwentaryzacjaZDzisiaj(ostatniaInwentaryzacja, teraz);

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-start">
      <section aria-labelledby="start-zadania" className="flex flex-col gap-2.5">
        <h2 id="start-zadania" className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">
          Dziś do zrobienia
        </h2>
        <WierszZadania
          id="inwentaryzacja"
          ikona={ClipboardCheck}
          tytul="Inwentaryzacja"
          opis={
            inwentaryzacjaDzis && chwilaInwentaryzacji
              ? `Zrobione o ${godzinaWarszawa.format(chwilaInwentaryzacji)}`
              : 'Poranna — jeszcze nie zrobiona'
          }
          zrobione={inwentaryzacjaDzis}
          wyroznione={!inwentaryzacjaDzis}
          onClick={() => onPrzejdz('pos.inwentaryzacja')}
        />
        <WierszZadania
          id="dostawy"
          ikona={PackageCheck}
          tytul="Dostawy"
          opis={dostawyDoPotwierdzenia > 0 ? `${dostawyDoPotwierdzenia} do potwierdzenia` : 'Wszystko przyjęte'}
          zrobione={dostawyDoPotwierdzenia === 0}
          wyroznione={dostawyDoPotwierdzenia > 0}
          onClick={() => onPrzejdz('pos.dostawy')}
        />
        <WierszZadania
          id="braki"
          ikona={AlertTriangle}
          tytul="Braki"
          opis={`${niskiStan} ${smaki(niskiStan)} z niskim stanem`}
          zrobione={false}
          wyroznione={false}
          onClick={() => onPrzejdz('pos.braki')}
        />
      </section>
      {children && <div className="flex flex-col gap-2.5">{children}</div>}
    </div>
  );
}
