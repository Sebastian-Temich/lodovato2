import { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { usePOSRequestHistory } from '@/hooks/usePOSRequests';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

interface POSOrderHistoryProps {
  locationId: string;
  onBack: () => void;
}

const statusLabels: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  submitted: { label: 'Złożone', variant: 'secondary' },
  accepted: { label: 'Przyjęte', variant: 'default' },
  ready_for_dispatch: { label: 'Gotowe', variant: 'default' },
  in_route: { label: 'W trasie', variant: 'default' },
  delivered: { label: 'Dostarczone', variant: 'outline' },
  partial: { label: 'Częściowe', variant: 'secondary' },
  cancelled: { label: 'Anulowane', variant: 'destructive' },
};

export function POSOrderHistory({ locationId, onBack }: POSOrderHistoryProps) {
  const { data: requests = [], isLoading } = usePOSRequestHistory(locationId);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="outline" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h2 className="font-black text-xl text-brand-black uppercase">Historia zapotrzebowań</h2>
          <p className="text-xs text-muted-foreground">Zgłoszenia POS i ich bieżący status realizacji.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
        </div>
      ) : requests.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">Brak zamówień</p>
      ) : (
        <div className="space-y-2">
          {requests.map((req: any) => {
            const isExpanded = expandedId === req.id;
            const st = statusLabels[req.status] || { label: req.status, variant: 'outline' as const };
            const totalQty = req.pos_request_items?.reduce((s: number, i: any) => s + i.quantity, 0) || 0;

            return (
              <Card
                key={req.id}
                className="border border-brand-black/10 cursor-pointer"
                onClick={() => setExpandedId(isExpanded ? null : req.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm">
                        {format(new Date(req.created_at), 'd MMM yyyy, HH:mm', { locale: pl })}
                      </p>
                      <p className="text-xs text-muted-foreground">{totalQty} kuwet</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={st.variant}>{st.label}</Badge>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t space-y-1">
                      {req.pos_request_items?.map((item: any) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full border"
                              style={{ backgroundColor: item.flavors?.color || '#ccc' }}
                            />
                            <span>{item.flavors?.name || '—'}</span>
                          </div>
                          <span className="font-bold">{item.quantity}</span>
                        </div>
                      ))}
                      {req.notes && (
                        <p className="text-xs text-muted-foreground italic mt-2">📝 {req.notes}</p>
                      )}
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
