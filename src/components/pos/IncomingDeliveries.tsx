import { CheckCircle, Package, Truck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useIncomingDeliveries, useConfirmReceipt } from '@/hooks/useIncomingDeliveries';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

interface IncomingDeliveriesProps {
  locationId: string;
  onBack: () => void;
}

export function IncomingDeliveries({ locationId, onBack }: IncomingDeliveriesProps) {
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

  if (isLoading) return <Skeleton className="h-60 rounded-xl" />;

  if (deliveries.length === 0) {
    return (
      <div className="text-center py-12">
        <Package className="w-16 h-16 mx-auto mb-4 text-muted-foreground/40" />
        <h3 className="font-bold text-lg text-brand-black">Brak dostaw do potwierdzenia</h3>
        <p className="text-muted-foreground mt-1">Wszystkie dostawy zostały potwierdzone</p>
        <Button variant="outline" className="mt-4" onClick={onBack}>Wróć</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 mb-2">
        <Button variant="outline" size="icon" onClick={onBack}>
          <Truck className="w-5 h-5" />
        </Button>
        <h2 className="font-black text-xl text-brand-black uppercase">Dostawy do potwierdzenia</h2>
        <Badge className="bg-brand-red text-white">{deliveries.length}</Badge>
      </div>

      {deliveries.map((delivery) => (
        <Card key={delivery.id} className="border-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center justify-between">
              <span>{delivery.name}</span>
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
