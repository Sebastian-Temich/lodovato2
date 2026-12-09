import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Minus, Plus, Clock } from 'lucide-react';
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
import { SignatureCanvas } from './SignatureCanvas';
import { DeliveryPoint, DeliveryItem } from '@/types/driver';
import { supabase } from '@/integrations/supabase/client';
import { getHoursSinceProduction, RIPENING_THRESHOLD_HOURS } from '@/types/production';

interface DeliveryDetailProps {
  point: DeliveryPoint;
  onBack: () => void;
  onConfirm: (pointId: string, items: DeliveryItem[], signatureData: string | null) => void;
  isConfirming?: boolean;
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

export function DeliveryDetail({ point, onBack, onConfirm, isConfirming }: DeliveryDetailProps) {
  const [items, setItems] = useState<DeliveryItem[]>(point.items);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [ripeningAcknowledged, setRipeningAcknowledged] = useState(false);

  const { data: ripeningBatches = [], isLoading: ripeningLoading } = useRipeningBatchesForPoint(point.items);

  // Reset acknowledgement when switching to a different delivery point
  useEffect(() => {
    setRipeningAcknowledged(false);
  }, [point.id]);

  const showRipeningAlert =
    !ripeningLoading && ripeningBatches.length > 0 && !ripeningAcknowledged;

  const updateQuantity = (flavorId: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.flavorId !== flavorId) return item;
        const original = point.items.find((i) => i.flavorId === flavorId);
        const maxQty = original?.quantity ?? item.quantity;
        const newQty = Math.max(0, Math.min(maxQty, item.quantity + delta));
        return { ...item, quantity: newQty };
      })
    );
  };

  const handleConfirm = () => {
    onConfirm(point.id, items, signatureData);
  };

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
        </div>
      </div>

      {/* Items List */}
      <div className="space-y-3 flex-1">
        <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">
          Towar do wydania ({totalItems} szt)
        </h3>

        {items.map((item) => (
          <Card key={item.flavorId} className="border-2">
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
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-14 h-14 rounded-xl text-xl font-bold"
                    onClick={() => updateQuantity(item.flavorId, -1)}
                    disabled={item.quantity === 0}
                  >
                    <Minus className="w-6 h-6" />
                  </Button>
                  <span className="w-12 text-center text-2xl font-black text-brand-black">
                    {item.quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-14 h-14 rounded-xl text-xl font-bold"
                    onClick={() => updateQuantity(item.flavorId, 1)}
                    disabled={item.quantity >= (point.items.find((i) => i.flavorId === item.flavorId)?.quantity ?? 0)}
                  >
                    <Plus className="w-6 h-6" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Signature Canvas */}
        <div className="mt-6">
          <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-3">
            Podpis Odbiorcy
          </h3>
          <SignatureCanvas onSignatureChange={setSignatureData} />
        </div>
      </div>

      {/* Sticky Footer; na telefonie nad dolnym paskiem panelu (UkladBiurowy pasekNaTelefonie, W-65/K4). */}
      <div className="sticky bottom-[86px] md:bottom-0 left-0 right-0 bg-background pt-4 pb-6 -mx-4 px-4 border-t mt-6">
        <Button
          variant="brand"
          size="lg"
          className="w-full h-14 text-lg"
          onClick={handleConfirm}
          disabled={isConfirming}
        >
          {isConfirming ? 'POTWIERDZANIE...' : 'POTWIERDŹ DOSTAWĘ'}
        </Button>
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
