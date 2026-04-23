import { Package, Wallet, AlertTriangle, Snowflake, ShoppingCart, ClipboardList, Truck, Warehouse } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface KPICardsProps {
  totalStock: number;
  warehouseValue: number;
  alertsCount: number;
  freezerFull?: number;
  freezerLeftover?: number;
  b2bSubmitted?: number;
  b2bAccepted?: number;
  b2bInRoute?: number;
  posActive?: number;
  deliveriesInRoute?: number;
  dryShortages?: number;
  onNavigate?: (tab: string) => void;
}

export function KPICards({
  totalStock, warehouseValue, alertsCount,
  freezerFull = 0, freezerLeftover = 0,
  b2bSubmitted = 0, b2bAccepted = 0, b2bInRoute = 0,
  posActive = 0, deliveriesInRoute = 0, dryShortages = 0,
  onNavigate,
}: KPICardsProps) {
  const kpis = [
    {
      label: 'Mroźnia PEŁNE',
      value: `${freezerFull} szt`,
      icon: Snowflake,
      color: 'bg-brand-peach',
      tab: 'freezer',
    },
    {
      label: 'Mroźnia RESZTKI',
      value: `${freezerLeftover} szt`,
      icon: Snowflake,
      color: 'bg-brand-peach',
      tab: 'freezer',
    },
    {
      label: 'Całkowity Stan',
      value: `${totalStock} szt`,
      icon: Package,
      color: 'bg-brand-peach',
      tab: 'matrix',
    },
    {
      label: 'Wartość Magazynu',
      value: `${warehouseValue.toLocaleString('pl-PL')} PLN`,
      icon: Wallet,
      color: 'bg-brand-peach',
      tab: 'matrix',
    },
    {
      label: 'B2B Złożone',
      value: b2bSubmitted.toString(),
      icon: ShoppingCart,
      color: b2bSubmitted > 0 ? 'bg-amber-100' : 'bg-brand-peach',
      textColor: b2bSubmitted > 0 ? 'text-amber-700' : undefined,
      tab: 'b2b_orders',
    },
    {
      label: 'B2B Przyjęte / W trasie',
      value: `${b2bAccepted} / ${b2bInRoute}`,
      icon: ShoppingCart,
      color: 'bg-brand-peach',
      tab: 'b2b_orders',
    },
    {
      label: 'POS Aktywne',
      value: posActive.toString(),
      icon: ClipboardList,
      color: posActive > 0 ? 'bg-blue-100' : 'bg-brand-peach',
      textColor: posActive > 0 ? 'text-blue-700' : undefined,
      tab: 'pos_orders',
    },
    {
      label: 'Dostawy w trasie',
      value: deliveriesInRoute.toString(),
      icon: Truck,
      color: 'bg-brand-peach',
      tab: 'routes',
    },
    {
      label: 'Braki Suche',
      value: dryShortages.toString(),
      icon: Warehouse,
      color: dryShortages > 0 ? 'bg-brand-red/10' : 'bg-brand-peach',
      textColor: dryShortages > 0 ? 'text-brand-red' : undefined,
      tab: 'dry_storage_admin',
    },
    {
      label: 'Alerty',
      value: alertsCount.toString(),
      icon: AlertTriangle,
      color: alertsCount > 0 ? 'bg-brand-red/10' : 'bg-brand-peach',
      textColor: alertsCount > 0 ? 'text-brand-red' : 'text-brand-black',
      tab: 'dashboard',
    },
  ];

  return (
    <div className="grid grid-cols-2 xs:grid-cols-3 md:grid-cols-5 gap-3 md:gap-4">
      {kpis.map((kpi) => (
        <Card
          key={kpi.label}
          className={`border-2 ${onNavigate ? 'cursor-pointer hover:shadow-md transition-shadow' : ''}`}
          onClick={() => onNavigate?.(kpi.tab)}
        >
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 md:w-10 md:h-10 ${kpi.color} rounded-lg flex items-center justify-center flex-shrink-0`}>
                <kpi.icon className={`w-4 h-4 md:w-5 md:h-5 ${kpi.textColor || 'text-brand-black'}`} />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] md:text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                  {kpi.label}
                </p>
                <p className={`text-sm md:text-lg font-black ${kpi.textColor || 'text-brand-black'}`}>
                  {kpi.value}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
