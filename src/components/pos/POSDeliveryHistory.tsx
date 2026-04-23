import { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, CircleCheck, Clock3, Truck } from 'lucide-react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { usePOSDeliveryHistory } from '@/hooks/useIncomingDeliveries';

interface POSDeliveryHistoryProps {
  locationId: string;
  onBack: () => void;
}

const statusMeta: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  pending: { label: 'Zaplanowana', variant: 'secondary' },
  delivered: { label: 'Dostarczona', variant: 'outline' },
};

export function POSDeliveryHistory({ locationId, onBack }: POSDeliveryHistoryProps) {
  const { data: deliveries = [], isLoading } = usePOSDeliveryHistory(locationId);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="outline" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="font-black text-xl text-brand-black uppercase">Historia dostaw</h2>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
        </div>
      ) : deliveries.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">Brak historii dostaw</p>
      ) : (
        <div className="space-y-2">
          {deliveries.map((delivery) => {
            const isExpanded = expandedId === delivery.id;
            const status = statusMeta[delivery.status] ?? { label: delivery.status, variant: 'outline' as const };

            return (
              <Card
                key={delivery.id}
                className="border border-brand-black/10 cursor-pointer"
                onClick={() => setExpandedId(isExpanded ? null : delivery.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm">{delivery.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(delivery.deliveryDate), 'd MMM yyyy', { locale: pl })}
                        {delivery.deliveredAt ? ` · ${format(new Date(delivery.deliveredAt), 'HH:mm', { locale: pl })}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={status.variant}>{status.label}</Badge>
                      {delivery.recipientConfirmed ? (
                        <Badge variant="outline" className="gap-1">
                          <CircleCheck className="w-3 h-3" /> Potwierdzona
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1">
                          <Clock3 className="w-3 h-3" /> Oczekuje
                        </Badge>
                      )}
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t space-y-3">
                      <div className="flex items-start gap-2 text-xs text-muted-foreground">
                        <Truck className="w-4 h-4 mt-0.5" />
                        <div>
                          <p>{delivery.address}</p>
                          <p>
                            {delivery.recipientConfirmed && delivery.recipientConfirmedAt
                              ? `Potwierdzono ${format(new Date(delivery.recipientConfirmedAt), 'd MMM yyyy, HH:mm', { locale: pl })}`
                              : 'Dostawa oczekuje na potwierdzenie odbioru'}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        {delivery.items.map((item, index) => (
                          <div key={`${delivery.id}-${index}`} className="flex justify-between text-sm gap-3">
                            <span className="min-w-0 truncate">{item.flavorName}</span>
                            <span className="font-bold shrink-0">{item.quantity} szt.</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}