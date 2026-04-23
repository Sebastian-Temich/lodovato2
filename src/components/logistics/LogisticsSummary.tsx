import { Package, Truck, Snowflake, AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { useAcceptedOrders, useLogisticsDeliveries, useLogisticsTruckStock, useLogisticsTruckId } from '@/hooks/useLogistics';

interface Props {
  onNavigate: (tab: string) => void;
}

export function LogisticsSummary({ onNavigate }: Props) {
  const { data: orders = [] } = useAcceptedOrders();
  const { data: deliveries = [] } = useLogisticsDeliveries();
  const { data: truckId } = useLogisticsTruckId();
  const { data: truckStock = [] } = useLogisticsTruckStock(truckId);

  const pendingDeliveries = deliveries.filter(d => d.status === 'pending').length;
  const truckTotal = truckStock.reduce((s, r) => s + r.current_qty, 0);

  const cards = [
    {
      label: 'Zamówienia B2B',
      value: orders.length,
      icon: Package,
      tab: 'picking',
      color: 'bg-blue-500',
    },
    {
      label: 'Dostawy dziś',
      value: pendingDeliveries,
      icon: Truck,
      tab: 'vehicle',
      color: 'bg-emerald-500',
    },
    {
      label: 'Na aucie',
      value: truckTotal,
      icon: Snowflake,
      tab: 'vehicle',
      color: 'bg-amber-500',
    },
    {
      label: 'Alerty',
      value: 0,
      icon: AlertTriangle,
      tab: 'picking',
      color: 'bg-destructive',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {cards.map(c => (
        <Card
          key={c.label}
          className="border-2 cursor-pointer active:scale-95 transition-transform"
          onClick={() => onNavigate(c.tab)}
        >
          <CardContent className="p-4 flex flex-col items-center gap-2">
            <div className={`w-12 h-12 rounded-xl ${c.color} flex items-center justify-center`}>
              <c.icon className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-black">{c.value}</span>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground text-center">
              {c.label}
            </span>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
