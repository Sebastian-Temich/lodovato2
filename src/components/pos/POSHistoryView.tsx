import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { InventoryHistory } from '@/components/pos/InventoryHistory';
import { POSOrderHistory } from '@/components/pos/POSOrderHistory';
import { POSDeliveryHistory } from '@/components/pos/POSDeliveryHistory';
import { usePOSInventoryHistory } from '@/hooks/usePOSInventory';
import { usePOSRequestHistory } from '@/hooks/usePOSRequests';
import { usePOSDeliveryHistory } from '@/hooks/useIncomingDeliveries';

interface POSHistoryViewProps {
  locationId: string;
  onBack: () => void;
}

export function POSHistoryView({ locationId, onBack }: POSHistoryViewProps) {
  const { data: inventories = [] } = usePOSInventoryHistory(locationId);
  const { data: requests = [] } = usePOSRequestHistory(locationId);
  const { data: deliveries = [] } = usePOSDeliveryHistory(locationId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="outline">Historia operacyjna POS</Badge>
        <span>Inwentaryzacje, zapotrzebowania i dostawy są rozdzielone na osobne sekcje.</span>
      </div>

      <Tabs defaultValue="inventories" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 h-auto">
          <TabsTrigger value="inventories">Inwentaryzacje ({inventories.length})</TabsTrigger>
          <TabsTrigger value="requests">Zapotrzebowania ({requests.length})</TabsTrigger>
          <TabsTrigger value="deliveries">Dostawy ({deliveries.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="inventories">
          <InventoryHistory locationId={locationId} onBack={onBack} />
        </TabsContent>

        <TabsContent value="requests">
          <POSOrderHistory locationId={locationId} onBack={onBack} />
        </TabsContent>

        <TabsContent value="deliveries">
          <POSDeliveryHistory locationId={locationId} onBack={onBack} />
        </TabsContent>
      </Tabs>
    </div>
  );
}