import { IceCream, ClipboardList, PackageCheck, Warehouse, ClipboardCheck, AlertTriangle, History } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export type POSAction = 'stock' | 'inventory' | 'shortages' | 'incoming-deliveries' | 'dry-storage' | 'history';

interface ActionGridProps {
  onAction: (action: POSAction) => void;
  pendingDeliveries?: number;
  shortagesCount?: number;
}

export function ActionGrid({ onAction, pendingDeliveries = 0, shortagesCount = 0 }: ActionGridProps) {
  const actions = [
    {
      id: 'stock' as POSAction,
      label: 'STAN PUNKTU',
      icon: IceCream,
      description: 'Sprawdź stany na punkcie',
      highlight: false,
    },
    {
      id: 'inventory' as POSAction,
      label: 'INWENTARYZACJA',
      icon: ClipboardCheck,
      description: 'Wpisz stan faktyczny',
      highlight: true,
    },
    {
      id: 'shortages' as POSAction,
      label: 'BRAKI',
      icon: AlertTriangle,
      description: shortagesCount > 0 ? `${shortagesCount} braków` : 'Podgląd braków',
      highlight: shortagesCount > 0,
    },
    {
      id: 'incoming-deliveries' as POSAction,
      label: 'DOSTAWY',
      icon: PackageCheck,
      description: pendingDeliveries > 0 ? `${pendingDeliveries} do potwierdzenia` : 'Potwierdź odbiór dostaw',
      highlight: pendingDeliveries > 0,
    },
    {
      id: 'dry-storage' as POSAction,
      label: 'MAGAZYN SUCHY',
      icon: Warehouse,
      description: 'Zgłoś stany produktów suchych',
      highlight: false,
    },
    {
      id: 'history' as POSAction,
      label: 'HISTORIA',
      icon: History,
      description: 'Inwentaryzacje i dostawy',
      highlight: false,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 max-w-4xl mx-auto">
      {actions.map((action) => (
        <Card
          key={action.id}
          className={`border-2 hover:shadow-lg transition-all cursor-pointer active:scale-95 ${
            action.highlight
              ? 'border-brand-black bg-brand-peach/20 hover:border-brand-black'
              : 'border-brand-black/10 hover:border-brand-black/30'
          }`}
          onClick={() => onAction(action.id)}
        >
          <CardContent className="p-0">
            <div className="flex flex-col items-center justify-center p-3 sm:p-4 py-5 sm:py-6 min-h-[100px] sm:min-h-[140px]">
              <div className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center mb-2 sm:mb-3 ${
                action.highlight ? 'bg-brand-black' : 'bg-brand-peach'
              }`}>
                <action.icon className={`w-5 h-5 sm:w-7 sm:h-7 ${action.highlight ? 'text-white' : 'text-brand-black'}`} />
              </div>
              <h3 className="font-black text-xs sm:text-sm text-brand-black text-center uppercase tracking-wide leading-tight">
                {action.label}
              </h3>
              <p className="text-[10px] sm:text-xs text-muted-foreground text-center mt-1 leading-tight">
                {action.description}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
