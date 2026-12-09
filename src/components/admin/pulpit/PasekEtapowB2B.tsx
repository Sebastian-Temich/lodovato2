import { ShoppingCart } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { TytulSekcji } from '@/components/uklad';
import type { B2BOrderStatus } from '@/types/admin';
import type { EtapB2B } from './sprawy';

// Pasek etapów zamówień B2B (Pipeline z AdminV2.jsx; W-63/K5). Liczby z policzEtapyB2B na danych
// listy Zamówień B2B; kliknięcie etapu otwiera Zamówienia B2B.

const KOLOR_ETAPU: Partial<Record<B2BOrderStatus, string>> = {
  submitted: 'bg-status-amber',
  accepted: 'bg-status-blue',
  ready_for_dispatch: 'bg-status-indigo',
  in_route: 'bg-status-violet',
};

export interface PasekEtapowB2BProps {
  etapy: EtapB2B[];
  onPrzejdz: (klucz: string) => void;
}

export function PasekEtapowB2B({ etapy, onPrzejdz }: PasekEtapowB2BProps) {
  return (
    <Card className="flex flex-col gap-3 border-2 p-5" data-karta="Zamówienia B2B — etapy">
      <TytulSekcji ikona={ShoppingCart}>Zamówienia B2B — etapy</TytulSekcji>
      <ol className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {etapy.map((e) => (
          <li key={e.status}>
            <button
              type="button"
              data-etap={e.status}
              aria-label={`${e.etykieta}: ${e.liczba}`}
              onClick={() => onPrzejdz('admin.zamowienia_b2b')}
              className="flex w-full flex-col gap-2 rounded-xl border border-brand-black/10 bg-white p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span aria-hidden="true" className={`h-1.5 rounded-full ${KOLOR_ETAPU[e.status] ?? 'bg-muted'}`} />
              <span className="text-[10px] font-bold uppercase tracking-[.05em] text-muted-foreground">{e.etykieta}</span>
              <span data-etap-liczba className="text-[28px] font-black tabular-nums">
                {e.liczba}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </Card>
  );
}
