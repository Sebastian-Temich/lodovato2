import { useRef, useState } from 'react';
import { CheckCircle, History, Loader2, Truck } from 'lucide-react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  KOMUNIKAT_DOSTAWY,
  rodzajBleduPotwierdzenia,
  useHistoriaDostawOdbiorcy,
  useIncomingDeliveries,
  usePotwierdzDostawe,
  type IncomingDelivery,
  type PozycjaDostawy,
} from '@/hooks/useIncomingDeliveries';

interface DostawyOdbiorcyProps {
  /** Lokalizacja odbiorcy: punkt B2B klienta albo punkt sprzedaży. */
  locationId: string;
}

interface Komunikat {
  tekst: string;
  rodzaj: 'sukces' | 'blad';
}

/**
 * „Dostawy” odbiorcy (W-85; ADR-039 pkt 7): sekcja „W drodze” z „Potwierdzam dostawę” i oknem
 * potwierdzenia (Z1) oraz „Historia” dostaw potwierdzonych w ostatnich 30 dniach. Ten sam widok dla
 * klienta B2B i punktu sprzedaży (każde konto odbiorcy, R1). Komunikaty w `aria-live="polite"`.
 */
export function DostawyOdbiorcy({ locationId }: DostawyOdbiorcyProps) {
  const { data: wDrodze = [], isLoading: wDrodzeLaduje } = useIncomingDeliveries(locationId);
  const { data: historia = [], isLoading: historiaLaduje } = useHistoriaDostawOdbiorcy(locationId);
  const potwierdz = usePotwierdzDostawe();
  const [doPotwierdzenia, ustawDoPotwierdzenia] = useState<IncomingDelivery | null>(null);
  const [komunikat, ustawKomunikat] = useState<Komunikat | null>(null);
  // Ref, bo drugie kliknięcie „Tak, potwierdzam” może przyjść przed renderem z `isPending`.
  const trwaRef = useRef(false);

  const potwierdzWybrana = async () => {
    const dostawa = doPotwierdzenia;
    if (!dostawa || trwaRef.current) return;
    trwaRef.current = true;
    ustawKomunikat(null);
    try {
      await potwierdz.mutateAsync({ id: dostawa.id, status: dostawa.status });
      ustawKomunikat({ tekst: KOMUNIKAT_DOSTAWY.sukces, rodzaj: 'sukces' });
    } catch (blad) {
      const rodzaj = rodzajBleduPotwierdzenia(blad);
      const kod = (blad as { code?: unknown } | null)?.code;
      // Log bez identyfikatorów kont i dostaw (karta W-85, „Odpowiedzi i błędy”).
      if (rodzaj === 'brakDostepu') console.warn('Potwierdzenie dostawy: brak dostępu', kod);
      else if (rodzaj === 'blad') console.error('Potwierdzenie dostawy: błąd zapisu', kod);
      ustawKomunikat({ tekst: KOMUNIKAT_DOSTAWY[rodzaj], rodzaj: 'blad' });
    } finally {
      trwaRef.current = false;
      ustawDoPotwierdzenia(null);
    }
  };

  if (wDrodzeLaduje || historiaLaduje) return <Skeleton className="h-60 rounded-xl" />;

  return (
    <div className="space-y-6">
      <p
        role="status"
        aria-live="polite"
        className={
          komunikat
            ? `rounded-lg border px-3 py-2 text-sm font-bold ${
                komunikat.rodzaj === 'sukces'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-destructive/40 bg-destructive/10 text-destructive'
              }`
            : 'sr-only'
        }
      >
        {komunikat?.tekst ?? ''}
      </p>

      <section aria-labelledby="dostawy-w-drodze" className="space-y-3">
        <div className="flex items-center gap-2">
          <Truck aria-hidden="true" className="h-5 w-5" />
          <h2 id="dostawy-w-drodze" className="text-lg font-black uppercase text-brand-black">
            W drodze
          </h2>
          {wDrodze.length > 0 && <Badge className="bg-brand-red text-white">{wDrodze.length}</Badge>}
        </div>
        {wDrodze.length === 0 ? (
          <p className="py-4 text-center text-muted-foreground">Brak dostaw w drodze.</p>
        ) : (
          wDrodze.map((dostawa) => (
            <Card key={dostawa.id} data-dostawa={dostawa.id} className="border-2">
              <CardHeader className="pb-2">
                <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
                  {/* #179 pkt 4: nadawca (auto dostawy), nie lokalizacja odbiorcy; bez danych „—”. */}
                  <span>Dostawa od: {dostawa.senderName ?? '—'}</span>
                  <span className="break-all font-mono text-xs font-normal text-muted-foreground">{dostawa.orderLabel}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <ListaPozycji pozycje={dostawa.items} />
                <Button
                  variant="brand"
                  className="min-h-11 w-full whitespace-normal"
                  onClick={() => {
                    ustawKomunikat(null);
                    ustawDoPotwierdzenia(dostawa);
                  }}
                  disabled={potwierdz.isPending}
                >
                  <CheckCircle aria-hidden="true" className="mr-2 h-4 w-4 shrink-0" />
                  Potwierdzam dostawę
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </section>

      <section aria-labelledby="dostawy-historia" className="space-y-3">
        <div className="flex items-center gap-2">
          <History aria-hidden="true" className="h-5 w-5" />
          <h2 id="dostawy-historia" className="text-lg font-black uppercase text-brand-black">
            Historia
          </h2>
        </div>
        {historia.length === 0 ? (
          <p className="py-4 text-center text-muted-foreground">Brak potwierdzonych dostaw z ostatnich 30 dni.</p>
        ) : (
          historia.map((dostawa) => (
            <Card key={dostawa.id} data-dostawa-historia={dostawa.id} className="border">
              <CardHeader className="pb-2">
                <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
                  <span>Dostawa od: {dostawa.senderName ?? '—'}</span>
                  <span className="break-all font-mono text-xs font-normal text-muted-foreground">{dostawa.orderLabel}</span>
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Potwierdzona{' '}
                  <time dateTime={dostawa.recipientConfirmedAt}>
                    {format(new Date(dostawa.recipientConfirmedAt), 'd MMM yyyy, HH:mm', { locale: pl })}
                  </time>
                </p>
              </CardHeader>
              <CardContent>
                <ListaPozycji pozycje={dostawa.items} />
              </CardContent>
            </Card>
          ))
        )}
      </section>

      <AlertDialog
        open={!!doPotwierdzenia}
        onOpenChange={(otwarte) => {
          if (!otwarte && !trwaRef.current) ustawDoPotwierdzenia(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Potwierdzenie dostawy</AlertDialogTitle>
            <AlertDialogDescription>
              Potwierdzić dostawę zamówienia {doPotwierdzenia?.orderLabel}? Tej operacji nie można cofnąć.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            {/* Fokus na „Anuluj” (karta W-85, „Dostępność”): pierwszy przycisk okna. */}
            <AlertDialogCancel disabled={potwierdz.isPending}>Anuluj</AlertDialogCancel>
            <Button
              type="button"
              variant="brand"
              disabled={potwierdz.isPending}
              aria-busy={potwierdz.isPending}
              onClick={() => void potwierdzWybrana()}
            >
              {potwierdz.isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              {potwierdz.isPending ? 'Potwierdzam…' : 'Tak, potwierdzam'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ListaPozycji({ pozycje }: { pozycje: PozycjaDostawy[] }) {
  return (
    <ul className="space-y-1">
      {pozycje.map((pozycja, idx) => (
        <li key={idx} className="flex justify-between text-sm">
          <span>{pozycja.flavorName}</span>
          <span className="font-bold">{pozycja.quantity} szt.</span>
        </li>
      ))}
    </ul>
  );
}
