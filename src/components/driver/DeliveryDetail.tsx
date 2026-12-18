import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useQuery } from '@tanstack/react-query';
import { LinkNawiguj } from './DeliveryMap';
import { miejsceZKolumn } from '@/components/mapa/stale';
import { DeliveryPoint, DeliveryItem } from '@/types/driver';
import { supabase } from '@/integrations/supabase/client';
import { getHoursSinceProduction, RIPENING_THRESHOLD_HOURS } from '@/types/production';

interface DeliveryDetailProps {
  point: DeliveryPoint;
  onBack: () => void;
}

interface RipeningBatchInfo {
  flavorName: string;
  hours: number;
}

function useRipeningBatchesForPoint(items: DeliveryItem[]) {
  const batchIds = useMemo(
    () => Array.from(new Set(items.map((i) => i.batchId).filter((id): id is string => !!id))),
    [items]
  );

  return useQuery({
    queryKey: ['driver-ripening', batchIds.sort().join(',')],
    enabled: batchIds.length > 0,
    queryFn: async (): Promise<RipeningBatchInfo[]> => {
      const { data, error } = await supabase
        .from('production_batches')
        .select('id, production_date')
        .in('id', batchIds);
      if (error) throw error;

      const ripening: RipeningBatchInfo[] = [];
      for (const row of data ?? []) {
        const hours = getHoursSinceProduction(row.production_date);
        if (hours !== null && hours < RIPENING_THRESHOLD_HOURS) {
          const item = items.find((i) => i.batchId === row.id);
          ripening.push({
            flavorName: item?.flavorName ?? 'Smak',
            hours,
          });
        }
      }
      return ripening;
    },
    staleTime: 60 * 1000,
  });
}

/**
 * Przystanek trasy kierowcy (W-85/K7, R5, R6; ADR-039 pkt 7): odbiorca, numer zamówienia, „Nawiguj” i
 * towar do wydania, bez przycisku potwierdzenia, bez zmiany ilości i bez pola podpisu. Dostawę potwierdza
 * odbiorca w swoich „Dostawach”.
 */
export function DeliveryDetail({ point, onBack }: DeliveryDetailProps) {
  const items = point.items;
  const [ripeningAcknowledged, setRipeningAcknowledged] = useState(false);

  const { data: ripeningBatches = [], isLoading: ripeningLoading } = useRipeningBatchesForPoint(point.items);

  // Reset acknowledgement when switching to a different delivery point
  useEffect(() => {
    setRipeningAcknowledged(false);
  }, [point.id]);

  const showRipeningAlert =
    !ripeningLoading && ripeningBatches.length > 0 && !ripeningAcknowledged;

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  // Unique flavor names for the alert (deduplicate when multiple batches of same flavor)
  const ripeningSummary = useMemo(() => {
    const map = new Map<string, number>(); // flavorName -> youngest hours
    for (const r of ripeningBatches) {
      const prev = map.get(r.flavorName);
      if (prev === undefined || r.hours < prev) map.set(r.flavorName, r.hours);
    }
    return Array.from(map.entries()).map(([flavorName, hours]) => ({ flavorName, hours }));
  }, [ripeningBatches]);

  return (
    <div className="flex flex-col min-h-[calc(100vh-200px)]">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="outline" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="min-w-0">
          <h2 className="font-black text-xl text-brand-black uppercase">{point.name}</h2>
          {/* N12 (W-61/K11, Z9): numer zamówienia dostawy B2B pod nazwą klienta; punkt sprzedaży bez numeru. */}
          {point.orderNumber && (
            <p className="text-sm font-mono font-bold text-brand-black break-all">{point.orderNumber}</p>
          )}
          <p className="text-sm text-muted-foreground">{point.address}</p>
          <LinkNawiguj
            nazwa={point.name}
            adres={point.address}
            miejsce={miejsceZKolumn(point.lat, point.lng)}
            className="mt-2"
          />
        </div>
      </div>

      {/* Items List */}
      <div className="space-y-3 flex-1">
        <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">
          Towar do wydania ({totalItems} szt)
        </h3>

        {items.map((item) => (
          <Card key={item.id} className="border-2">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl" style={{ backgroundColor: item.color }} />
                  <div>
                    <span className="font-bold text-lg text-brand-black">{item.flavorName}</span>
                    {item.batchId && (
                      <p className="text-xs text-muted-foreground">Partia: {item.batchId.slice(0, 8)}…</p>
                    )}
                  </div>
                </div>
                <span className="text-2xl font-black text-brand-black tabular-nums">{item.quantity} szt.</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Pop-up: ripening (informational, not a block) */}
      <AlertDialog
        open={showRipeningAlert}
        onOpenChange={(open) => {
          // Prevent silent dismiss — only "Potwierdzam" or "Anuluj" close it
          if (!open && !ripeningAcknowledged) return;
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              Produkt w fazie dojrzewania
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  Niektóre partie w tym zamówieniu są <strong>świeże (&lt;{RIPENING_THRESHOLD_HOURS}h od produkcji)</strong>:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  {ripeningSummary.map((r) => (
                    <li key={r.flavorName}>
                      <strong>{r.flavorName}</strong> — {Math.floor(r.hours)}h od produkcji
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-muted-foreground">
                  Potwierdź, aby kontynuować kompletację i dostawę. Klient został poinformowany o świeżości partii.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={onBack}>Anuluj</AlertDialogCancel>
            <AlertDialogAction onClick={() => setRipeningAcknowledged(true)}>
              Potwierdzam — kontynuuj
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
