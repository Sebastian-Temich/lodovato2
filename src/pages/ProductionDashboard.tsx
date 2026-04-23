import { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { FlavorGrid } from '@/components/production/FlavorGrid';
import { ProductionModal } from '@/components/production/ProductionModal';
import { TodayProduction } from '@/components/production/TodayProduction';
import { FreezerDashboard } from '@/components/production/FreezerDashboard';
import { ProductionHistory } from '@/components/production/ProductionHistory';
import { AddFlavorForm } from '@/components/production/AddFlavorForm';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Flavor } from '@/hooks/useFlavors';
import { Plus, Snowflake, History, IceCream } from 'lucide-react';

export default function ProductionDashboard() {
  const { user } = useAuth();
  const [selectedFlavor, setSelectedFlavor] = useState<Flavor | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleFlavorSelect = (flavor: Flavor) => {
    setSelectedFlavor(flavor);
    setModalOpen(true);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="bg-brand-peach rounded-2xl p-8 relative overflow-hidden">
          <div className="absolute inset-0 polka-dots opacity-30" />
          <div className="relative z-10">
            <h1 className="text-3xl font-black text-brand-black tracking-tight uppercase">
              Produkcja
            </h1>
            <p className="text-brand-black/70 mt-2 font-medium">
              Rejestruj wyprodukowane partie lodów, przeglądaj stan mroźni, historię produkcji i zarządzaj smakami. Wybierz smak, aby dodać nową partię.
            </p>
          </div>
        </div>

        <Tabs defaultValue="zasilenie" className="w-full">
          <TabsList className="w-full h-14 grid grid-cols-4 rounded-xl bg-muted p-1">
            <TabsTrigger value="zasilenie" className="h-12 text-sm font-bold uppercase tracking-wider rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md">
              <Plus className="w-4 h-4 mr-2" />
              Zasilenie
            </TabsTrigger>
            <TabsTrigger value="mroznia" className="h-12 text-sm font-bold uppercase tracking-wider rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md">
              <Snowflake className="w-4 h-4 mr-2" />
              Mroźnia
            </TabsTrigger>
            <TabsTrigger value="historia" className="h-12 text-sm font-bold uppercase tracking-wider rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md">
              <History className="w-4 h-4 mr-2" />
              Historia
            </TabsTrigger>
            <TabsTrigger value="smaki" className="h-12 text-sm font-bold uppercase tracking-wider rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md">
              <IceCream className="w-4 h-4 mr-2" />
              Smaki
            </TabsTrigger>
          </TabsList>

          <TabsContent value="zasilenie" className="space-y-6 mt-6">
            <FlavorGrid onFlavorSelect={handleFlavorSelect} />
            <TodayProduction />
          </TabsContent>

          <TabsContent value="mroznia" className="mt-6">
            <FreezerDashboard />
          </TabsContent>

          <TabsContent value="historia" className="mt-6">
            <ProductionHistory />
          </TabsContent>

          <TabsContent value="smaki" className="mt-6">
            <AddFlavorForm />
          </TabsContent>
        </Tabs>

        <ProductionModal
          flavor={selectedFlavor}
          open={modalOpen}
          onOpenChange={setModalOpen}
        />
      </div>
    </DashboardLayout>
  );
}
