import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Loader2 } from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { UkladDotykowy } from '@/components/uklad';
import { StartPunktu } from '@/components/pos/StartPunktu';
import { inwentaryzacjaZDzisiaj } from '@/components/pos/zadaniaDnia';
import { POSStockView } from '@/components/pos/POSStockView';
import { InventoryForm } from '@/components/pos/InventoryForm';
import { ShortageView } from '@/components/pos/ShortageView';
import { DryStorageForm } from '@/components/pos/DryStorageForm';
import { IncomingDeliveries } from '@/components/pos/IncomingDeliveries';
import { POSContainersSummary } from '@/components/pos/POSContainersSummary';
import { POSHistoryView } from '@/components/pos/POSHistoryView';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { WidokInstrukcji } from '@/components/instrukcja/WidokInstrukcji';
import { useAktywnyWidok } from '@/hooks/useWidokiRoli';
import { ZAKLADKA_INSTRUKCJI } from '@/lib/widoki';
import { usePOSLocation, usePOSStock } from '@/hooks/usePOS';
import { useIncomingDeliveries } from '@/hooks/useIncomingDeliveries';
import { useLatestShortages } from '@/hooks/usePOSInventory';

// Panel Punktu Sprzedaży w designie v2 (W-67, W-62/K4; ADR-032 pkt 6, 7): układ dotykowy z paskiem z
// rejestru widoków (useWidokiRoli('pos') przez useAktywnyWidok), aktywny widok w ?widok=, pierwszy widok
// to Start z zadaniami dnia. Treść pozostałych widoków to dzisiejsze komponenty; ich „Wróć” prowadzi na
// Start. Liczniki i zadania z danych już pobieranych (bez nowych zapytań).

export default function POSDashboard() {
  const { widoki, aktywny, ustawWidok } = useAktywnyWidok('pos');
  const { logout } = useAuth();
  const navigate = useNavigate();

  const { data: location, isLoading: locationLoading } = usePOSLocation();
  const { data: stock = [], isLoading: stockLoading } = usePOSStock(location?.id);
  const { data: pendingDeliveries = [] } = useIncomingDeliveries(location?.id);
  const { data: shortageData } = useLatestShortages(location?.id);
  // Zmiany na żywo: useOdswiezanieNaZywo w DashboardLayout (W-71, ADR-033 pkt 2).

  const naStart = () => ustawWidok('pos.start');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const totalStock = stock.reduce((sum, item) => sum + item.systemQuantity, 0);
  const lowStockCount = stock.filter((item) => item.systemQuantity <= 2).length;
  const shortagesCount = shortageData?.shortages?.length ?? 0;
  const inventoryDate = shortageData?.inventoryDate ?? null;

  if (locationLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <div className="flex flex-col gap-3 max-w-xl">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-[76px] w-full rounded-2xl" />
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

  const tresc: Record<string, ReactNode> = {
    start: (
      <StartPunktu
        ostatniaInwentaryzacja={inventoryDate}
        dostawyDoPotwierdzenia={pendingDeliveries.length}
        niskiStan={lowStockCount}
        onPrzejdz={ustawWidok}
      >
        <h2 className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">Stan punktu</h2>
        <POSContainersSummary locationId={location.id} />
      </StartPunktu>
    ),
    stan: <POSStockView stock={stock} isLoading={stockLoading} onBack={naStart} locationId={location.id} />,
    inwentaryzacja: <InventoryForm locationId={location.id} onBack={naStart} />,
    dostawy: <IncomingDeliveries locationId={location.id} onBack={naStart} />,
    braki: <ShortageView locationId={location.id} onBack={naStart} />,
    magazyn_suchy: <DryStorageForm locationId={location.id} onBack={naStart} />,
    historia: <POSHistoryView locationId={location.id} onBack={naStart} />,
    [ZAKLADKA_INSTRUKCJI]: <WidokInstrukcji />,
  };

  return (
    <UkladDotykowy
      widoki={widoki}
      aktywny={aktywny?.klucz}
      onWybierz={ustawWidok}
      liczniki={{
        'pos.inwentaryzacja': inwentaryzacjaZDzisiaj(inventoryDate) ? 0 : 1,
        'pos.dostawy': pendingDeliveries.length,
        'pos.braki': shortagesCount,
      }}
      stopkaWiecej={
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[60px] w-full items-center gap-3.5 border-t border-border px-4 text-left font-sans text-brand-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <LogOut aria-hidden="true" className="h-[22px] w-[22px] shrink-0" />
          <span className="flex-1 text-base font-bold">Wyloguj</span>
        </button>
      }
    >
      {/* Miejsce pracy (MTopBar z MobileShell.jsx): nazwa punktu i stan jak w dzisiejszym nagłówku. */}
      <div className="rounded-2xl bg-brand-peach px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="min-w-0 truncate text-lg font-black uppercase tracking-tight text-brand-black sm:text-2xl">
            {location.name}
          </h1>
          <div className="flex items-center gap-2">
            {stockLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Badge variant="outline" className="bg-white/80 text-brand-black font-bold text-xs">
                  Stan: {totalStock} szt
                </Badge>
                {lowStockCount > 0 && (
                  <Badge className="bg-brand-red text-white font-bold text-xs">{lowStockCount} niski stan</Badge>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* key: zmiana widoku montuje komponent od nowa, jak dzisiejsze przejście z kafelka. */}
      {aktywny && <div key={aktywny.klucz}>{tresc[aktywny.zakladka]}</div>}
    </UkladDotykowy>
  );
}
