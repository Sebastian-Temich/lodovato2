import { CheckCircle, Package } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useIncomingDeliveries, useConfirmReceipt } from '@/hooks/useIncomingDeliveries';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

interface B2BIncomingDeliveriesProps {
  locationId: string;
}

export function B2BIncomingDeliveries({ locationId }: B2BIncomingDeliveriesProps) {
  const { data: deliveries = [], isLoading } = useIncomingDeliveries(locationId);
  const confirmReceipt = useConfirmReceipt();

  const handleConfirm = async (deliveryId: string) => {
    try {
      await confirmReceipt.mutateAsync(deliveryId);
      toast.success('Odbiór potwierdzony!');
    } catch (e: any) {
      toast.error('Błąd potwierdzania', { description: e.message });
    }
  };

  if (isLoading) return <Skeleton className="h-40 rounded-xl" />;

  if (deliveries.length === 0) {
    return (
      <div className="text-center py-8">
        <Package className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40" />
        <p className="text-muted-foreground">Brak dostaw do potwierdzenia</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {deliveries.map((delivery) => (
        <Card key={delivery.id} data-dostawa={delivery.id} className="border-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center justify-between">
              {/* #179 pkt 4: nadawca (auto kierowcy), nie lokalizacja klienta; bez danych „—”. */}
              <span>Dostawa od: {delivery.senderName ?? '—'}</span>
              {delivery.deliveredAt && (
                <span className="text-xs text-muted-foreground font-normal">
                  {format(new Date(delivery.deliveredAt), 'd MMM HH:mm', { locale: pl })}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              {delivery.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span>{item.flavorName}</span>
                  <span className="font-bold">{item.quantity} szt.</span>
                </div>
              ))}
            </div>
            <Button
              variant="brand"
              className="w-full"
              onClick={() => handleConfirm(delivery.id)}
              disabled={confirmReceipt.isPending}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Potwierdź odbiór
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
