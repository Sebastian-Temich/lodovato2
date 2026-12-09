import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { B2BOrderStatus } from '@/types/admin';
import { ETAPY_ZAMOWIENIA, ukonczoneEtapy } from './etapy';

/** Pasek etapów zamówienia (W-68/K4; `Orders` z B2BV2.jsx): kropki z ptaszkiem i łączniki. */
export function PasekEtapow({ status }: { status: B2BOrderStatus }) {
  const ukonczone = ukonczoneEtapy(status);
  if (ukonczone === null) return null;

  return (
    <ol aria-label={`Etap ${ukonczone} z ${ETAPY_ZAMOWIENIA.length}`} className="flex items-center">
      {ETAPY_ZAMOWIENIA.map((etap, i) => {
        const zrobiony = i < ukonczone;
        return (
          <li
            key={etap}
            data-etap={etap}
            data-ukonczony={zrobiony ? 'true' : 'false'}
            className={cn('flex items-center', i < ETAPY_ZAMOWIENIA.length - 1 && 'flex-1')}
          >
            <span
              aria-hidden="true"
              className={cn(
                'flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                zrobiony ? 'bg-brand-black text-white' : 'bg-border',
              )}
            >
              {zrobiony && <Check className="h-3 w-3 stroke-[3]" />}
            </span>
            {i < ETAPY_ZAMOWIENIA.length - 1 && (
              <span aria-hidden="true" className={cn('h-[3px] flex-1', i < ukonczone - 1 ? 'bg-brand-black' : 'bg-border')} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
