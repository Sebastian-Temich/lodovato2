import { useState } from 'react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { 
  Package, Clock, Truck, CheckCircle, XCircle, AlertTriangle, 
  ChevronDown, ChevronUp 
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  B2BOrder, B2BOrderStatus, B2B_STATUS_LABELS, B2B_STATUS_COLORS,
  B2B_ACTIVE_STATUSES, B2B_COMPLETED_STATUSES 
} from '@/types/admin';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { numerZamowienia } from '@/lib/numerZamowienia';

const STATUS_ICON_MAP: Record<B2BOrderStatus, React.ElementType> = {
  submitted: Clock,
  accepted: CheckCircle,
  ready_for_dispatch: Package,
  in_route: Truck,
  delivered: CheckCircle,
  partial: AlertTriangle,
  cancelled: XCircle,
  rejected: XCircle,
};

const TIMELINE_STEPS: B2BOrderStatus[] = [
  'submitted', 'accepted', 'ready_for_dispatch', 'in_route', 'delivered'
];

type FilterType = 'active' | 'completed' | 'all';

interface B2BOrderListProps {
  orders: B2BOrder[];
  onCancelOrder?: (orderId: string) => Promise<void>;
  isCancelling?: boolean;
}

export function B2BOrderList({ orders, onCancelOrder, isCancelling }: B2BOrderListProps) {
  const [filter, setFilter] = useState<FilterType>('active');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const handleCancelOrder = async (orderId: string) => {
    if (!onCancelOrder) return;
    await onCancelOrder(orderId);
    setExpandedOrder(null);
    setFilter('completed');
  };

  const filteredOrders = orders.filter((order) => {
    if (filter === 'active') return B2B_ACTIVE_STATUSES.includes(order.status);
    if (filter === 'completed') return B2B_COMPLETED_STATUSES.includes(order.status);
    return true;
  });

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

  const getStatusIndex = (status: B2BOrderStatus): number => {
    const idx = TIMELINE_STEPS.indexOf(status);
    return idx >= 0 ? idx : -1;
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-2">
        {([
          ['active', 'Aktywne'],
          ['completed', 'Historia'],
          ['all', 'Wszystkie'],
        ] as [FilterType, string][]).map(([key, label]) => (
          <Button
            key={key}
            variant={filter === key ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter(key)}
            className="text-xs md:text-sm"
          >
            {label}
          </Button>
        ))}
      </div>

      {/* Orders */}
      <div className="space-y-3 md:space-y-4">
        {filteredOrders.map((order) => {
          const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
          const isExpanded = expandedOrder === order.id;
          const Icon = STATUS_ICON_MAP[order.status];

          return (
            <Card key={order.id} className="border-2">
              {/* Header - clickable */}
              <CardHeader
                className="pb-2 p-3 md:p-6 md:pb-2 cursor-pointer"
                onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Package className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
                    <CardTitle className="text-sm md:text-base font-bold break-all">
                      {numerZamowienia(order, 'koniec4', { przedSkrotem: '#' })}
                    </CardTitle>
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                      {format(order.createdAt, 'd MMM yyyy', { locale: pl })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={B2B_STATUS_COLORS[order.status]}>
                      <Icon className="w-3 h-3 mr-1" />
                      <span className="hidden sm:inline">{B2B_STATUS_LABELS[order.status]}</span>
                      <span className="sm:hidden text-xs">{B2B_STATUS_LABELS[order.status].split(' ')[0]}</span>
                    </Badge>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </div>

                {/* Summary line */}
                <div className="flex items-center justify-between text-sm text-muted-foreground mt-1">
                  <span>
                    Dostawa: {format(order.deliveryDate, 'd MMM yyyy', { locale: pl })}
                  </span>
                  <span className="font-bold text-foreground">
                    {totalItems} kuwet
                  </span>
                </div>
              </CardHeader>

              {/* Expanded details */}
              {isExpanded && (
                <CardContent className="p-3 md:p-6 pt-0 md:pt-0 space-y-4">
                  {/* Timeline */}
                  {!['cancelled', 'rejected'].includes(order.status) && (
                    <div className="flex items-center gap-1 overflow-x-auto py-2">
                      {TIMELINE_STEPS.map((step, i) => {
                        const currentIdx = getStatusIndex(
                          order.status === 'partial' ? 'delivered' : order.status
                        );
                        const isActive = i <= currentIdx;
                        const StepIcon = STATUS_ICON_MAP[step];
                        return (
                          <div key={step} className="flex items-center">
                            <div className={`flex flex-col items-center gap-1 min-w-[56px]`}>
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center ${
                                isActive 
                                  ? 'bg-primary text-primary-foreground' 
                                  : 'bg-muted text-muted-foreground'
                              }`}>
                                <StepIcon className="w-3.5 h-3.5" />
                              </div>
                              <span className={`text-[10px] text-center leading-tight ${
                                isActive ? 'text-foreground font-medium' : 'text-muted-foreground'
                              }`}>
                                {B2B_STATUS_LABELS[step].split(' ')[0]}
                              </span>
                            </div>
                            {i < TIMELINE_STEPS.length - 1 && (
                              <div className={`w-4 h-0.5 mt-[-16px] ${
                                i < currentIdx ? 'bg-primary' : 'bg-muted'
                              }`} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-muted-foreground uppercase">Pozycje</p>
                    {order.items.map((item) => (
                      <div key={item.flavorId} className="flex items-center justify-between text-sm">
                        <span className="truncate mr-2">{item.flavorName}</span>
                        <span className="font-bold flex-shrink-0">{item.quantity} szt</span>
                      </div>
                    ))}
                  </div>

                  {order.notes && (
                    <p className="text-sm text-muted-foreground italic border-l-2 border-muted pl-3">
                      {order.notes}
                    </p>
                  )}

                  {/* Cancel button */}
                  {order.status === 'submitted' && onCancelOrder && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="w-full" disabled={isCancelling}>
                          <XCircle className="w-4 h-4 mr-2" />
                          Anuluj zamówienie
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Anulować zamówienie?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Zamówienie <span className="break-all">{numerZamowienia(order, 'koniec4', { przedSkrotem: '#' })}</span> zostanie anulowane, a zarezerwowany towar zwrócony do puli.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Nie</AlertDialogCancel>
                          <AlertDialogAction onClick={() => void handleCancelOrder(order.id)}>
                            Tak, anuluj
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {filteredOrders.length === 0 && (
        <p className="text-center text-muted-foreground py-8">
          Brak zamówień w tej kategorii
        </p>
      )}
    </div>
  );
}
