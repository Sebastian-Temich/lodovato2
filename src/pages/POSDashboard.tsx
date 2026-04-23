import { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ActionGrid, POSAction } from '@/components/pos/ActionGrid';
import { POSStockView } from '@/components/pos/POSStockView';
import { InventoryForm } from '@/components/pos/InventoryForm';
import { ShortageView } from '@/components/pos/ShortageView';
import { DryStorageForm } from '@/components/pos/DryStorageForm';
import { IncomingDeliveries } from '@/components/pos/IncomingDeliveries';
import { POSContainersSummary } from '@/components/pos/POSContainersSummary';
import { POSHistoryView } from '@/components/pos/POSHistoryView';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { usePOSLocation, usePOSStock, usePOSRealtime } from '@/hooks/usePOS';
import { useIncomingDeliveries } from '@/hooks/useIncomingDeliveries';
import { useLatestShortages } from '@/hooks/usePOSInventory';
import { Skeleton } from '@/components/ui/skeleton';

type ViewState = 'main' | 'stock' | 'inventory' | 'shortages' | 'incoming-deliveries' | 'dry-storage' | 'history';

export default function POSDashboard() {
  const [view, setView] = useState<ViewState>('main');

  const { data: location, isLoading: locationLoading } = usePOSLocation();
  const { data: stock = [], isLoading: stockLoading } = usePOSStock(location?.id);
  const { data: pendingDeliveries = [] } = useIncomingDeliveries(location?.id);
  const { data: shortageData } = useLatestShortages(location?.id);
  usePOSRealtime(location?.id);

  const handleAction = (action: POSAction) => {
    setView(action);
  };

  const handleBack = () => {
    setView('main');
  };

  const totalStock = stock.reduce((sum, item) => sum + item.systemQuantity, 0);
  const lowStockCount = stock.filter((item) => item.systemQuantity <= 2).length;
  const shortagesCount = shortageData?.shortages?.length ?? 0;

  if (locationLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="aspect-square min-h-[120px] rounded-xl" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!location) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <h2 className="text-xl font-black text-brand-black uppercase mb-2">Brak przypisanej lokalizacji</h2>
          <p className="text-muted-foreground">Skontaktuj się z administratorem, aby przypisać Ci punkt sprzedaży.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-brand-peach rounded-2xl p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute inset-0 polka-dots opacity-30" />
          <div className="relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h1 className="text-lg sm:text-2xl font-black text-brand-black tracking-tight uppercase">
                  {location.name}
                </h1>
                <p className="text-brand-black/70 text-sm sm:text-base font-medium">
                  Panel Punktu Sprzedaży — aktualny stan, braki na żywo, dostawy i historia operacyjna.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {stockLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Badge variant="outline" className="bg-white/80 text-brand-black font-bold text-xs">
                      Stan: {totalStock} szt
                    </Badge>
                    {lowStockCount > 0 && (
                      <Badge className="bg-brand-red text-white font-bold text-xs">
                        {lowStockCount} niski stan
                      </Badge>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Content based on view */}
        {view === 'main' && (
          <>
            <POSContainersSummary locationId={location.id} />
            <ActionGrid
              onAction={handleAction}
              pendingDeliveries={pendingDeliveries.length}
              shortagesCount={shortagesCount}
            />
          </>
        )}

        {view === 'stock' && (
          <POSStockView stock={stock} isLoading={stockLoading} onBack={handleBack} locationId={location.id} />
        )}

        {view === 'inventory' && (
          <InventoryForm locationId={location.id} onBack={handleBack} />
        )}

        {view === 'shortages' && (
          <ShortageView locationId={location.id} onBack={handleBack} />
        )}

        {view === 'incoming-deliveries' && (
          <IncomingDeliveries locationId={location.id} onBack={handleBack} />
        )}

        {view === 'dry-storage' && (
          <DryStorageForm locationId={location.id} onBack={handleBack} />
        )}

        {view === 'history' && (
          <POSHistoryView locationId={location.id} onBack={handleBack} />
        )}
      </div>
    </DashboardLayout>
  );
}
