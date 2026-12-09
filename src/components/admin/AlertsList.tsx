import { Check, ListTodo } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TytulSekcji } from '@/components/uklad';
import { TON_TEKSTU, TON_TLA } from '@/components/uklad/ton';
import { cn } from '@/lib/utils';
import type { Alert } from '@/types/admin';
import { useResolveAlert } from '@/hooks/useAdmin';
import { toast } from '@/hooks/use-toast';
import type { Sprawa } from './pulpit/sprawy';

// Lista „Wymaga uwagi” pulpitu v2 (W-63/K2, K3; AttentionCard z AdminV2.jsx; issue #122, T33):
// zamówienia do przejrzenia i nierozwiązane alerty. Odrzucenie alertu jak dziś: useResolveAlert i
// komunikat „Alert usunięty”.

interface AlertsListProps {
  sprawy: Sprawa[];
  /** Otwiera widok o kluczu z rejestru (przycisk „Przejrzyj”). */
  onPrzejdz: (klucz: string) => void;
}

const ZNACZNIK_ALERTU: Record<Alert['type'], { tekst: string; klasa: string }> = {
  error: { tekst: 'Błąd', klasa: 'bg-brand-red text-white' },
  warning: { tekst: 'Ostrzeżenie', klasa: 'bg-amber-500 text-white' },
  info: { tekst: 'Informacja', klasa: 'bg-secondary text-secondary-foreground' },
};

export function AlertsList({ sprawy, onPrzejdz }: AlertsListProps) {
  const resolveAlert = useResolveAlert();

  const handleResolve = (id: string) => {
    resolveAlert.mutate(id, {
      onSuccess: () => toast({ title: 'Alert usunięty' }),
    });
  };

  return (
    <Card className="border-2 border-brand-black" data-karta="Wymaga uwagi">
      <div className="px-6 pb-2 pt-5">
        <TytulSekcji
          ikona={ListTodo}
          prawa={
            <Badge className="bg-brand-black text-white" aria-label={`Liczba spraw: ${sprawy.length}`}>
              {sprawy.length}
            </Badge>
          }
        >
          Wymaga uwagi
        </TytulSekcji>
      </div>
      <div className="px-3 pb-3 pt-1">
        {sprawy.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">Wszystko zrobione. Nic nie czeka.</p>
        ) : (
          <ul>
            {sprawy.map((s, i) => {
              const Ikona = s.ikona;
              const znacznik = s.typAlertu ? ZNACZNIK_ALERTU[s.typAlertu] : undefined;
              return (
                <li
                  key={s.id}
                  data-sprawa={s.rodzaj}
                  className={cn('flex items-center gap-3 p-3', i > 0 && 'border-t border-border')}
                >
                  <div
                    aria-hidden="true"
                    className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', TON_TLA[s.ton])}
                  >
                    <Ikona className={cn('h-5 w-5', TON_TEKSTU[s.ton])} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{s.tytul}</p>
                    {(znacznik || s.opis) && (
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        {znacznik && <Badge className={znacznik.klasa}>{znacznik.tekst}</Badge>}
                        {s.opis && <span className="text-xs text-muted-foreground">{s.opis}</span>}
                      </div>
                    )}
                  </div>
                  {s.cel && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label={`Przejrzyj: ${s.tytul}`}
                      onClick={() => onPrzejdz(s.cel as string)}
                    >
                      Przejrzyj
                    </Button>
                  )}
                  {s.alertId && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label="Oznacz jako załatwione"
                      title="Oznacz jako załatwione"
                      disabled={resolveAlert.isPending}
                      onClick={() => handleResolve(s.alertId as string)}
                    >
                      <Check aria-hidden="true" />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
