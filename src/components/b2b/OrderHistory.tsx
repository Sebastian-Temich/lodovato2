import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Package, Clock, Truck, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { B2BOrder, B2B_STATUS_LABELS, B2B_STATUS_COLORS, B2BOrderStatus } from '@/types/admin';
import { numerZamowienia } from '@/lib/numerZamowienia';

// @deprecated - Use B2BOrderList instead
interface OrderHistoryProps {
  orders: B2BOrder[];
}

const STATUS_ICONS: Partial<Record<B2BOrderStatus, React.ElementType>> = {
  submitted: Clock,
  accepted: CheckCircle,
  in_route: Truck,
  delivered: CheckCircle,
};

export function OrderHistory({ orders }: OrderHistoryProps) {
  if (orders.length === 0) {
    return (
      <Card className="border-2 border-dashed">
        <CardContent className="py-12">
          <p className="text-center text-muted-foreground">
            Nie masz jeszcze żadnych zamówień
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3 md:space-y-4">
      {orders.map((order) => {
        const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
        const Icon = STATUS_ICONS[order.status] || Package;

        return (
          <Card key={order.id} className="border-2">
            <CardHeader className="pb-2 p-3 md:p-6 md:pb-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <CardTitle className="text-sm md:text-base font-bold flex items-center gap-2 min-w-0">
                  <Package className="w-4 h-4 flex-shrink-0" />
                  <span className="break-all">
                    Zamówienie {numerZamowienia(order, 'koniec4', { przedSkrotem: '#' })}
                  </span>
                </CardTitle>
                <Badge className={B2B_STATUS_COLORS[order.status]}>
                  <Icon className="w-3 h-3 mr-1" />
                  {B2B_STATUS_LABELS[order.status]}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-3 md:p-6 pt-0 md:pt-0">
              <div className="space-y-2">
                {order.items.map((item) => (
                  <div key={item.flavorId} className="flex items-center justify-between text-sm">
                    <span className="truncate mr-2">{item.flavorName}</span>
                    <span className="font-bold flex-shrink-0">{item.quantity} szt</span>
                  </div>
                ))}
                <div className="pt-2 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm text-muted-foreground">
                  <span>
                    Dostawa: {format(new Date(order.deliveryDate), 'd MMM yyyy', { locale: pl })}
                  </span>
                  <span className="font-bold text-foreground">
                    {totalItems} kuwet
                  </span>
                </div>
                {order.notes && (
                  <p className="text-sm text-muted-foreground italic">
                    "{order.notes}"
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
