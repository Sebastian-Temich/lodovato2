import { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { TruckInventory } from '@/components/driver/TruckInventory';
import { DeliveryList } from '@/components/driver/DeliveryList';
import { DeliveryDetail } from '@/components/driver/DeliveryDetail';
import { DriverReturnForm } from '@/components/driver/DriverReturnForm';
import { DeliveryMap } from '@/components/driver/DeliveryMap';
import { useDriverDeliveries, useConfirmDelivery } from '@/hooks/useDeliveries';
import { DeliveryItem } from '@/types/driver';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { MapPin, RotateCcw } from 'lucide-react';

export default function DriverDashboard() {
  const { data: deliveryPoints = [], isLoading } = useDriverDeliveries();
  const confirmDelivery = useConfirmDelivery();
  const { toast } = useToast();
  const [activePointId, setActivePointId] = useState<string | null>(null);
  const [view, setView] = useState<'route' | 'returns'>('route');
  const isMobile = useIsMobile();

  const activePoint = deliveryPoints.find((p) => p.id === activePointId);

  const handleStartDelivery = (pointId: string) => {
    setActivePointId(pointId);
  };

  const handleBack = () => {
    setActivePointId(null);
  };

  const handleConfirmDelivery = (pointId: string, items: DeliveryItem[], signatureData: string | null) => {
    const point = deliveryPoints.find((p) => p.id === pointId);
    confirmDelivery.mutate(
      {
        pointId,
        items,
        signatureData,
        targetLocationId: point?.locationId ?? null,
      },
      {
        onSuccess: () => {
          toast({
            title: 'Dostawa potwierdzona!',
            description: `${point?.name} - towar wydany`,
          });
          setActivePointId(null);
        },
        onError: (err) => {
          toast({
            title: 'Błąd',
            description: (err as Error).message,
            variant: 'destructive',
          });
        },
      }
    );
  };

  const mapSection = isLoading ? (
    <Skeleton className="h-[250px] md:h-full md:min-h-[500px] w-full rounded-xl" />
  ) : (
    <DeliveryMap
      deliveryPoints={deliveryPoints}
      onSelectPoint={handleStartDelivery}
      className={isMobile ? 'h-[250px]' : 'h-full min-h-[500px]'}
    />
  );

  const listSection = (
    <>
      <TruckInventory />
      <div>
        <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-3">
          Punkty Dostawy ({deliveryPoints.filter((p) => p.status === 'pending').length} pozostało)
        </h2>
        {deliveryPoints.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">Brak dostaw na dziś</p>
        ) : (
          <DeliveryList
            deliveryPoints={deliveryPoints}
            onStartDelivery={handleStartDelivery}
          />
        )}
      </div>
    </>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-brand-peach rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute inset-0 polka-dots opacity-30" />
          <div className="relative z-10">
            <h1 className="text-2xl font-black text-brand-black tracking-tight uppercase">
              {view === 'route' ? 'Moja Trasa' : 'Zwroty'}
            </h1>
            <p className="text-brand-black/70 mt-1 font-medium">
              {new Date().toLocaleDateString('pl-PL', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </p>
            <p className="text-brand-black/60 mt-1 text-sm">
              Twoja dzienna trasa dostaw — przeglądaj punkty na mapie, realizuj dostawy z potwierdzeniem i podpisem, zgłaszaj zwroty niesprzedanego towaru.
            </p>
          </div>
        </div>

        {/* View toggle — only Route & Returns */}
        {!activePoint && (
          <div className="flex gap-2">
            <button
              onClick={() => setView('route')}
              className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold uppercase tracking-wide transition-colors ${
                view === 'route'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              <MapPin className="w-4 h-4" />
              Trasa
            </button>
            <button
              onClick={() => setView('returns')}
              className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold uppercase tracking-wide transition-colors ${
                view === 'returns'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              Zwroty
            </button>
          </div>
        )}

        {view === 'returns' && !activePoint ? (
          <DriverReturnForm />
        ) : activePoint ? (
          <DeliveryDetail
            point={activePoint}
            onBack={handleBack}
            onConfirm={handleConfirmDelivery}
            isConfirming={confirmDelivery.isPending}
          />
        ) : (
          /* Route view: map + list combined */
          <div className="md:grid md:grid-cols-2 md:gap-6 space-y-4 md:space-y-0">
            {isMobile ? (
              <>
                {mapSection}
                <div className="space-y-4">{listSection}</div>
              </>
            ) : (
              <>
                <div className="space-y-4">{listSection}</div>
                <div className="sticky top-24 self-start">{mapSection}</div>
              </>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}