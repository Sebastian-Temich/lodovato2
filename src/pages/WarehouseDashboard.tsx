import { DashboardLayout } from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InventoryList } from '@/components/warehouse/InventoryList';
import { TransferForm } from '@/components/warehouse/TransferForm';
import { ReportLossForm } from '@/components/warehouse/ReportLossForm';
import { ReturnForm } from '@/components/warehouse/ReturnForm';
import { DemandView } from '@/components/warehouse/DemandView';
import { Package, Truck, AlertTriangle, RotateCcw, ClipboardList } from 'lucide-react';

export default function WarehouseDashboard() {
  const { user } = useAuth();

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="bg-brand-peach rounded-2xl p-8 relative overflow-hidden">
          <div className="absolute inset-0 polka-dots opacity-30" />
          <div className="relative z-10">
            <h1 className="text-3xl font-black text-brand-black tracking-tight uppercase">
              Mroźnia Centralna
            </h1>
            <p className="text-brand-black/70 mt-2 font-medium">
              Przeglądaj stan mroźni centralnej, realizuj wydania towaru do kierowców i punktów, przyjmuj zwroty oraz zgłaszaj straty. Użyj zakładek, aby przełączać się między modułami.
            </p>
          </div>
        </div>

        <Tabs defaultValue="inventory" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 h-14 p-1 bg-muted rounded-xl">
            <TabsTrigger 
              value="inventory" 
              className="h-12 text-base font-bold uppercase tracking-wider data-[state=active]:bg-background data-[state=active]:shadow-md rounded-lg gap-2"
            >
              <Package className="w-5 h-5" />
              Stan Magazynu
            </TabsTrigger>
            <TabsTrigger 
              value="demand" 
              className="h-12 text-base font-bold uppercase tracking-wider data-[state=active]:bg-background data-[state=active]:shadow-md rounded-lg gap-2"
            >
              <ClipboardList className="w-5 h-5" />
              Zapotrzebowanie
            </TabsTrigger>
            <TabsTrigger 
              value="transfer" 
              className="h-12 text-base font-bold uppercase tracking-wider data-[state=active]:bg-background data-[state=active]:shadow-md rounded-lg gap-2"
            >
              <Truck className="w-5 h-5" />
              Wydanie Towaru
            </TabsTrigger>
            <TabsTrigger 
              value="returns" 
              className="h-12 text-base font-bold uppercase tracking-wider data-[state=active]:bg-background data-[state=active]:shadow-md rounded-lg gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              Zwroty
            </TabsTrigger>
            <TabsTrigger 
              value="losses" 
              className="h-12 text-base font-bold uppercase tracking-wider data-[state=active]:bg-background data-[state=active]:shadow-md rounded-lg gap-2"
            >
              <AlertTriangle className="w-5 h-5" />
              Straty
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="mt-6">
            <InventoryList />
          </TabsContent>

          <TabsContent value="demand" className="mt-6">
            <DemandView />
          </TabsContent>

          <TabsContent value="transfer" className="mt-6">
            <TransferForm />
          </TabsContent>

          <TabsContent value="returns" className="mt-6">
            <ReturnForm />
          </TabsContent>

          <TabsContent value="losses" className="mt-6">
            <ReportLossForm />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
