import { useState } from 'react';
import { Truck, MapPin, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DeliveryMap, LinkNawiguj } from '@/components/driver/DeliveryMap';
import { miejsceZKolumn } from '@/components/mapa/stale';
import {
  useLogisticsTruckId,
  useLogisticsTruckStock,
  useLogisticsDeliveries,
  type LogisticsDelivery,
} from '@/hooks/useLogistics';

/** Polskie nazwy statusów zakończonej dostawy (issue #181, pkt 3). */
const STATUS_DOSTAWY: Record<string, string> = {
  delivered: 'Dostarczono',
  partial: 'Dostarczono częściowo',
  failed: 'Nie dostarczono',
};

export function LogisticsVehicle() {
  const { data: truckId } = useLogisticsTruckId();
  const { data: truckStock = [], isLoading: stockLoading } = useLogisticsTruckStock(truckId);
  const { data: deliveries = [], isLoading: delLoading } = useLogisticsDeliveries();
  const [activeDelivery, setActiveDelivery] = useState<LogisticsDelivery | null>(null);

  const pending = deliveries.filter(d => d.status === 'pending');
  const completed = deliveries.filter(d => d.status !== 'pending');

  if (activeDelivery) {
    return <DeliveryExecution delivery={activeDelivery} onBack={() => setActiveDelivery(null)} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Truck className="w-5 h-5" />
        <h2 className="text-lg font-black uppercase tracking-wider">Auto</h2>
      </div>

      {/* Truck inventory */}
      <Card className="border-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold uppercase">Stan na pace</CardTitle>
        </CardHeader>
        <CardContent>
          {stockLoading ? (
            <div className="flex justify-center py-4"><Loader2 className="w-6 h-6 animate-spin" /></div>
          ) : truckStock.length === 0 ? (
            <p className="text-center py-4 text-muted-foreground text-sm">Puste auto</p>
          ) : (
            <div className="rounded-xl border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs font-black uppercase">Produkt</TableHead>
                    <TableHead className="text-xs font-black uppercase text-center">Ilość</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {truckStock.map(r => (
                    <TableRow key={r.batch_id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded" style={{ backgroundColor: r.flavor_color }} />
                          <span className="text-sm font-bold">{r.flavor_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-black">{r.current_qty}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Deliveries */}
      <Card className="border-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold uppercase">Dostawy na dziś ({pending.length} oczekujących)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {delLoading ? (
            <div className="flex justify-center py-4"><Loader2 className="w-6 h-6 animate-spin" /></div>
          ) : pending.length === 0 && completed.length === 0 ? (
            <p className="text-center py-4 text-muted-foreground text-sm">Brak dostaw</p>
          ) : (
            <>
              {/* W-80/K5 (R3): mapa trasy dnia tego auta, jak u kierowcy; punkty w kolejności dostaw. */}
              <DeliveryMap
                deliveryPoints={deliveries.map((d) => ({
                  id: d.id,
                  name: d.name,
                  address: d.address,
                  status: d.status,
                  lat: d.lat,
                  lng: d.lng,
                  items: d.items.map((i) => ({ id: i.id, flavorName: i.flavor_name, quantity: i.quantity })),
                }))}
                onSelectPoint={(id) => {
                  const dostawa = pending.find((d) => d.id === id);
                  if (dostawa) setActiveDelivery(dostawa);
                }}
                className="h-[240px] sm:h-[320px]"
              />
              {pending.map(d => (
                <Button
                  key={d.id}
                  variant="outline"
                  className="w-full h-14 justify-start gap-3 border-2"
                  onClick={() => setActiveDelivery(d)}
                >
                  <MapPin className="w-5 h-5 text-primary" />
                  <div className="text-left">
                    <div className="font-bold text-sm">{d.name}</div>
                    <div className="text-xs text-muted-foreground">{d.address}</div>
                  </div>
                </Button>
              ))}
              {completed.map(d => (
                <div key={d.id} className="flex items-center gap-3 px-3 py-2 opacity-50">
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm">{d.name}</span>
                  <Badge variant="outline" className="ml-auto text-xs">{STATUS_DOSTAWY[d.status] ?? d.status}</Badge>
                </div>
              ))}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Przystanek trasy auta (W-85/K7, R5, R6; ADR-039 pkt 7): odbiorca, pozycje i „Nawiguj”, bez przycisków
 * potwierdzenia i bez pola podpisu. Dostawę potwierdza odbiorca w swoich „Dostawach”.
 */
function DeliveryExecution({
  delivery,
  onBack,
}: {
  delivery: LogisticsDelivery;
  onBack: () => void;
}) {
  return (
    <div className="space-y-4">
      <Button variant="outline" onClick={onBack} className="mb-2">← Powrót</Button>

      <Card className="border-2">
        <CardHeader className="space-y-2">
          <CardTitle className="text-base font-black">{delivery.name}</CardTitle>
          <p className="text-sm text-muted-foreground">{delivery.address}</p>
          <LinkNawiguj
            nazwa={delivery.name}
            adres={delivery.address}
            miejsce={miejsceZKolumn(delivery.lat, delivery.lng)}
            className="self-start"
          />
        </CardHeader>
        <CardContent className="space-y-2">
          {delivery.items.map(item => (
            <div key={item.id} className="flex items-center justify-between">
              <span className="text-sm font-medium">{item.flavor_name}</span>
              <span className="font-black">{item.quantity} szt.</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
