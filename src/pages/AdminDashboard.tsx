import { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { KPICards } from '@/components/admin/KPICards';
import { AlertsList } from '@/components/admin/AlertsList';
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
import {
  useAdminFlavors,
  useAdminAlerts,
  useAdminLocations,
  useGlobalStockMatrix,
  useAdminKPIs,
} from '@/hooks/useAdmin';
import {
  LayoutDashboard, Package, MapPin, Grid3X3, Users, Shield,
  BarChart3, Route, Snowflake, Warehouse, ShoppingCart,
  ClipboardList, BookOpen, Wrench, Settings, Eye, Sparkles,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { data: products = [], isLoading: productsLoading } = useAdminFlavors();
  const { data: alerts = [], isLoading: alertsLoading } = useAdminAlerts();
  const { data: locations = [], isLoading: locationsLoading } = useAdminLocations();
  const { data: locationStocks = [], isLoading: matrixLoading } = useGlobalStockMatrix();
  const { data: kpis, isLoading: kpisLoading } = useAdminKPIs();

  const handleSelectLocation = () => undefined;

  const tabs = [
    { value: 'dashboard', label: 'Pulpit', icon: LayoutDashboard },
    { value: 'freezer', label: 'Mroźnia', icon: Snowflake },
    { value: 'b2b_orders', label: 'B2B', icon: ShoppingCart },
    { value: 'pos_orders', label: 'POS', icon: ClipboardList },
    { value: 'pos_overview', label: 'Stan POS', icon: Eye },
    { value: 'products', label: 'Produkty', icon: Package },
    { value: 'locations', label: 'Lokalizacje', icon: MapPin },
    { value: 'matrix', label: 'Stan', icon: Grid3X3 },
    { value: 'dry_storage_admin', label: 'Mag. Suchy', icon: Warehouse },
    { value: 'ledger', label: 'Dziennik', icon: BookOpen },
    { value: 'adjustment', label: 'Korekty', icon: Wrench },
    { value: 'safety', label: 'Bezpieczeństwo', icon: Shield },
    { value: 'users', label: 'Użytkownicy', icon: Users },
    { value: 'allocations', label: 'Alokacje', icon: BarChart3 },
    { value: 'routes', label: 'Trasy', icon: Route },
    { value: 'cleanup', label: 'Porządkowanie', icon: Sparkles },
    { value: 'pos_config', label: 'Konfig. POS', icon: Settings },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-brand-peach rounded-xl md:rounded-2xl p-4 md:p-6 relative overflow-hidden">
          <div className="absolute inset-0 polka-dots opacity-30" />
          <div className="relative z-10">
            <h1 className="text-xl md:text-2xl font-black text-brand-black tracking-tight uppercase">
              Panel Zarządzania
            </h1>
            <p className="text-brand-black/70 mt-1 font-medium text-sm md:text-base">
              Pełny nadzór nad mroźnią, zamówieniami B2B/POS, logistyką, magazynem suchym, użytkownikami i operacjami magazynowymi. Kliknij kafelki KPI lub zakładki, aby przejść do szczegółów.
            </p>
          </div>
        </div>

        {/* Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 md:space-y-6">
          <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
            <TabsList className="inline-flex w-auto min-w-full md:flex md:flex-wrap md:w-full h-auto p-1 gap-1">
              {tabs.map(t => (
                <TabsTrigger key={t.value} value={t.value} className="flex items-center gap-1.5 md:gap-2 py-2 md:py-3 px-3 md:px-4 text-xs md:text-sm whitespace-nowrap">
                  <t.icon className="w-4 h-4 flex-shrink-0" />
                  <span className="hidden xs:inline">{t.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {kpisLoading ? (
              <div className="grid grid-cols-2 xs:grid-cols-3 md:grid-cols-5 gap-3 md:gap-4">
                {[...Array(10)].map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-xl" />
                ))}
              </div>
            ) : (
              <KPICards
                totalStock={kpis?.totalStock ?? 0}
                warehouseValue={kpis?.warehouseValue ?? 0}
                alertsCount={kpis?.alertsCount ?? 0}
                freezerFull={kpis?.freezerFull ?? 0}
                freezerLeftover={kpis?.freezerLeftover ?? 0}
                b2bSubmitted={kpis?.b2bSubmitted ?? 0}
                b2bAccepted={kpis?.b2bAccepted ?? 0}
                b2bInRoute={kpis?.b2bInRoute ?? 0}
                posActive={kpis?.posActive ?? 0}
                deliveriesInRoute={kpis?.deliveriesInRoute ?? 0}
                dryShortages={kpis?.dryShortages ?? 0}
                onNavigate={setActiveTab}
              />
            )}
            {alertsLoading ? (
              <Skeleton className="h-40 rounded-xl" />
            ) : (
              <AlertsList alerts={alerts} />
            )}
          </TabsContent>

          {/* Freezer Tab */}
          <TabsContent value="freezer">
            <AdminFreezerPanel />
          </TabsContent>

          {/* B2B Orders Tab */}
          <TabsContent value="b2b_orders">
            <AdminB2BOrders />
          </TabsContent>

          {/* POS Orders Tab */}
          <TabsContent value="pos_orders">
            <AdminPOSOrders />
          </TabsContent>

          {/* POS Overview Tab */}
          <TabsContent value="pos_overview">
            <AdminPOSOverview />
          </TabsContent>

          {/* Products Tab */}
          <TabsContent value="products">
            {productsLoading ? (
              <Skeleton className="h-96 rounded-xl" />
            ) : (
              <ProductsTable products={products} />
            )}
          </TabsContent>

          {/* Locations Tab */}
          <TabsContent value="locations">
            {locationsLoading ? (
              <Skeleton className="h-60 rounded-xl" />
            ) : (
              <LocationsList
                locations={locations}
                onSelectLocation={handleSelectLocation}
              />
            )}
          </TabsContent>

          {/* Matrix Tab */}
          <TabsContent value="matrix">
            {matrixLoading || productsLoading ? (
              <Skeleton className="h-96 rounded-xl" />
            ) : (
              <GlobalStateMatrix
                products={products}
                locationStocks={locationStocks}
              />
            )}
          </TabsContent>

          {/* Dry Storage Tab */}
          <TabsContent value="dry_storage_admin">
            <AdminDryStorage />
          </TabsContent>

          {/* Ledger Tab */}
          <TabsContent value="ledger">
            <AdminLedger />
          </TabsContent>

          {/* Adjustment Tab */}
          <TabsContent value="adjustment">
            <AdminAdjustment />
          </TabsContent>

          {/* Safety Tab */}
          <TabsContent value="safety" className="space-y-6">
            <BatchBlockingPanel />
            <BlockedBatchesList />
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <UsersList />
          </TabsContent>

          {/* Allocations Tab */}
          <TabsContent value="allocations">
            <AllocationsPanel />
          </TabsContent>

          {/* Routes Tab */}
          <TabsContent value="routes">
            <DriverDeliveryRegistry />
          </TabsContent>

          {/* Cleanup Tab */}
          <TabsContent value="cleanup">
            <AdminCleanup />
          </TabsContent>

          {/* POS Config Tab */}
          <TabsContent value="pos_config">
            <POSConfigPanel />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
