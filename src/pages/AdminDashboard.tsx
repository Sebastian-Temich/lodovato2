import type { ReactNode } from 'react';
import { NaglowekStrony, UkladBiurowy } from '@/components/uklad';
import { PulpitAdmina } from '@/components/admin/pulpit/PulpitAdmina';
import { ProductsTable } from '@/components/admin/ProductsTable';
import { LocationsList } from '@/components/admin/LocationsList';
import { GlobalStateMatrix } from '@/components/admin/GlobalStateMatrix';
import { UsersList } from '@/components/admin/UsersList';
import { BatchBlockingPanel } from '@/components/admin/BatchBlockingPanel';
import { BlockedBatchesList } from '@/components/admin/BlockedBatchesList';
import { AllocationsPanel } from '@/components/admin/AllocationsPanel';
import { DriverDeliveryRegistry } from '@/components/admin/DriverDeliveryRegistry';
import { AdminFreezerPanel } from '@/components/admin/AdminFreezerPanel';
import { AdminB2BOrders } from '@/components/admin/AdminB2BOrders';
import { AdminPOSOrders } from '@/components/admin/AdminPOSOrders';
import { AdminDryStorage } from '@/components/admin/AdminDryStorage';
import { AdminLedger } from '@/components/admin/AdminLedger';
import { AdminAdjustment } from '@/components/admin/AdminAdjustment';
import { POSConfigPanel } from '@/components/admin/POSConfigPanel';
import { AdminPOSOverview } from '@/components/admin/AdminPOSOverview';
import { AdminCleanup } from '@/components/admin/AdminCleanup';
import { AdminUprawnienia } from '@/components/admin/AdminUprawnienia';
import { MapaPunktow } from '@/components/admin/MapaPunktow';
import {
  useAdminFlavors,
  useAdminLocations,
  useGlobalStockMatrix,
  useAdminKPIs,
} from '@/hooks/useAdmin';
import { WidokInstrukcji } from '@/components/instrukcja/WidokInstrukcji';
import { useAktywnyWidok } from '@/hooks/useWidokiRoli';
import { ZAKLADKA_INSTRUKCJI } from '@/lib/widoki';
import { Skeleton } from '@/components/ui/skeleton';

// Panel Administratora i Prezesa w designie v2 (W-63, W-62/K3; ADR-032 pkt 6, 7; issue #122, T33):
// układ biurowy z menu z rejestru widoków (useWidokiRoli('admin') przez useAktywnyWidok), aktywny
// widok w ?widok=, pierwszy widok to Pulpit. Treść zakładek to dzisiejsze komponenty bez zmian.

/** Opis „Uprawnień” (W-69 Z9); tabela matrycy: AdminUprawnienia (T35). */
const OPIS_UPRAWNIEN = 'Kto widzi które widoki aplikacji. Nie zmienia dostępu do danych w bazie.';

export default function AdminDashboard() {
  const { widoki, aktywny, ustawWidok } = useAktywnyWidok('admin');
  const { data: products = [], isLoading: productsLoading } = useAdminFlavors();
  const { data: locations = [], isLoading: locationsLoading } = useAdminLocations();
  const { data: locationStocks = [], isLoading: matrixLoading } = useGlobalStockMatrix();
  // Liczniki menu z danych już pobieranych przez pulpit (ten sam klucz zapytania co PulpitAdmina).
  const { data: kpis } = useAdminKPIs();

  const handleSelectLocation = () => undefined;

  const liczniki: Partial<Record<string, number>> = {
    'admin.zamowienia_b2b': kpis?.b2bSubmitted,
    'admin.zamowienia_pos': kpis?.posActive,
  };

  const tresc = (zakladka: string): ReactNode => {
    switch (zakladka) {
      case 'zamowienia_b2b':
        return <AdminB2BOrders />;
      case 'zamowienia_pos':
        return <AdminPOSOrders />;
      case 'trasy':
        return <DriverDeliveryRegistry />;
      case 'mroznia':
        return <AdminFreezerPanel />;
      case 'stan_pos':
        return <AdminPOSOverview />;
      case 'stan_globalny':
        return matrixLoading || productsLoading ? (
          <Skeleton className="h-96 rounded-xl" />
        ) : (
          <GlobalStateMatrix products={products} locationStocks={locationStocks} />
        );
      case 'magazyn_suchy':
        return <AdminDryStorage />;
      case 'produkty':
        return productsLoading ? <Skeleton className="h-96 rounded-xl" /> : <ProductsTable products={products} />;
      case 'lokalizacje':
        return locationsLoading ? (
          <Skeleton className="h-60 rounded-xl" />
        ) : (
          <LocationsList locations={locations} onSelectLocation={handleSelectLocation} />
        );
      case 'mapa_punktow':
        // W-81 (T56): mapa punktów POS i B2B; „Szczegóły” otwiera AdminLocationDetailSheet.
        return <MapaPunktow />;
      case 'alokacje':
        return <AllocationsPanel />;
      case 'dziennik':
        return <AdminLedger />;
      case 'korekty':
        return <AdminAdjustment />;
      case 'bezpieczenstwo':
        return (
          <div className="space-y-6">
            <BatchBlockingPanel />
            <BlockedBatchesList />
          </div>
        );
      case 'porzadkowanie':
        return <AdminCleanup />;
      case 'uzytkownicy':
        return <UsersList />;
      case 'konfiguracja_pos':
        return <POSConfigPanel />;
      case 'uprawnienia':
        return <AdminUprawnienia />;
      default:
        return null;
    }
  };

  return (
    <UkladBiurowy widoki={widoki} aktywny={aktywny?.klucz} onWybierz={ustawWidok} liczniki={liczniki}>
      {aktywny && (
        // key: zmiana widoku montuje zakładkę od nowa, jak przełączenie dzisiejszej zakładki.
        <section key={aktywny.klucz} aria-label={aktywny.etykieta} className="flex min-w-0 flex-col gap-6">
          {aktywny.zakladka === 'pulpit' ? (
            <PulpitAdmina dostepneWidoki={widoki.map((w) => w.klucz)} onPrzejdz={ustawWidok} />
          ) : aktywny.zakladka === ZAKLADKA_INSTRUKCJI ? (
            <WidokInstrukcji />
          ) : (
            <>
              <NaglowekStrony
                tytul={aktywny.etykieta}
                opis={aktywny.zakladka === 'uprawnienia' ? OPIS_UPRAWNIEN : aktywny.grupa}
              />
              {tresc(aktywny.zakladka)}
            </>
          )}
        </section>
      )}
    </UkladBiurowy>
  );
}
