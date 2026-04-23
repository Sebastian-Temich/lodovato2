import { useState } from 'react';
import { geocodeAddress } from '@/lib/geocode';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { ClipboardList, AlertTriangle, CheckCircle, Package, Truck, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { usePendingOrders, useWarehouseStock, PendingOrder, MROZNIA_ID } from '@/hooks/useInventory';
import { useDriversWithTrucks } from '@/hooks/useDrivers';
import { B2B_STATUS_LABELS, B2B_STATUS_COLORS, B2BOrderStatus } from '@/types/admin';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';

export function DemandView() {
  const { data: demandData, isLoading: loadingDemand } = usePendingOrders();
  const { data: stock = [], isLoading: loadingStock } = useWarehouseStock();
  const { data: drivers = [] } = useDriversWithTrucks();
  const queryClient = useQueryClient();

  const [dispatchOrder, setDispatchOrder] = useState<PendingOrder | null>(null);
  const [selectedDriver, setSelectedDriver] = useState('');
  const [isDispatching, setIsDispatching] = useState(false);

  if (loadingDemand || loadingStock) {
    return (
      <Card className="border-2">
        <CardHeader><CardTitle>Zapotrzebowanie</CardTitle></CardHeader>
        <CardContent><Skeleton className="h-64 w-full" /></CardContent>
      </Card>
    );
  }

  const { orders = [], demandByFlavor = [] } = demandData || {};

  // Aggregate warehouse stock by flavor
  const stockByFlavor = new Map<string, number>();
  for (const item of stock) {
    const prev = stockByFlavor.get(item.flavor_id) || 0;
    stockByFlavor.set(item.flavor_id, prev + Number(item.current_qty));
  }

  const handleDispatchClick = (order: PendingOrder) => {
    const shortages: string[] = [];
    for (const item of order.items) {
      const available = stockByFlavor.get(item.flavor_id) || 0;
      if (available < item.quantity) {
        shortages.push(`${item.flavor_name}: brak ${item.quantity - available} szt. (dostępne: ${available})`);
      }
    }

    if (shortages.length > 0) {
      toast({
        variant: 'destructive',
        title: 'Brak możliwości realizacji pełnego zamówienia',
        description: shortages.join(', '),
      });
      return;
    }

    setDispatchOrder(order);
    setSelectedDriver('');
  };

  const handleConfirmDispatch = async () => {
    if (!dispatchOrder || !selectedDriver) return;

    const driver = drivers.find(d => d.userId === selectedDriver);
    if (!driver) return;

    setIsDispatching(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Resolve B2B client location
      const { data: b2bLocation } = await supabase
        .from('pos_locations')
        .select('id, address')
        .eq('type', 'b2b')
        .eq('leader_id', dispatchOrder.client_id)
        .maybeSingle();

      const clientLocationId = b2bLocation?.id || null;
      const clientAddress = dispatchOrder.client_address || b2bLocation?.address || 'Brak adresu';

      // Geocode address once
      const coords = await geocodeAddress(clientAddress);

      // For each item, find oldest batch (FIFO) and transfer
      for (const item of dispatchOrder.items) {
        let remaining = item.quantity;

        // Get batches for this flavor in warehouse, oldest first
        const batchesForFlavor = stock
          .filter(s => s.flavor_id === item.flavor_id && Number(s.current_qty) > 0)
          .sort((a, b) => new Date(a.production_date).getTime() - new Date(b.production_date).getTime());

        for (const batch of batchesForFlavor) {
          if (remaining <= 0) break;
          const qty = Math.min(remaining, Number(batch.current_qty));

          // Create transfer order
          const { data: order, error: orderError } = await supabase
            .from('transfer_orders')
            .insert({
              recipient_id: clientLocationId,
              recipient_name: dispatchOrder.client_name,
              recipient_type: 'b2b',
              created_by: user.id,
            })
            .select()
            .single();
          if (orderError) throw orderError;

          // Create transfer order item
          const { error: itemError } = await supabase
            .from('transfer_order_items')
            .insert({
              transfer_order_id: order.id,
              batch_id: batch.batch_id,
              flavor_name: item.flavor_name,
              quantity: qty,
            });
          if (itemError) throw itemError;

          // Create inventory move (mroźnia → truck)
          const { error: moveError } = await (supabase as any)
            .from('inventory_moves')
            .insert({
              batch_id: batch.batch_id,
              from_location: MROZNIA_ID,
              to_location: driver.truckId,
              quantity: qty,
              type: 'transfer',
              created_by: user.id,
            });
          if (moveError) throw moveError;

          // Create delivery_point
          const { data: dp, error: dpError } = await (supabase as any)
            .from('delivery_points')
            .insert({
              driver_id: driver.userId,
              name: dispatchOrder.client_name,
              address: clientAddress,
              location_id: clientLocationId,
              delivery_date: new Date().toISOString().split('T')[0],
              transfer_order_id: order.id,
              lat: coords?.lat ?? null,
              lng: coords?.lng ?? null,
            })
            .select()
            .single();
          if (dpError) throw dpError;

          // Create delivery_items
          const { error: diError } = await supabase
            .from('delivery_items')
            .insert({
              delivery_point_id: dp.id,
              flavor_id: item.flavor_id,
              batch_id: batch.batch_id,
              quantity: qty,
            });
          if (diError) throw diError;

          remaining -= qty;
        }
      }

      // Update order status to ready_for_dispatch
      const { error: statusError } = await supabase
        .from('b2b_orders')
        .update({ status: 'in_route' })
        .eq('id', dispatchOrder.id);
      if (statusError) throw statusError;

      toast({ title: 'Wydanie potwierdzone', description: `Zamówienie wydane kierowcy ${driver.name}` });
      setDispatchOrder(null);
      queryClient.invalidateQueries({ queryKey: ['current_stock'] });
      queryClient.invalidateQueries({ queryKey: ['pending_orders'] });
      queryClient.invalidateQueries({ queryKey: ['driver-deliveries'] });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Błąd wydania', description: err.message });
    } finally {
      setIsDispatching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary: demand vs stock */}
      <Card className="border-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-bold uppercase tracking-wider flex items-center gap-2">
              <ClipboardList className="w-5 h-5" />
              Zapotrzebowanie vs Stan
            </CardTitle>
            <Badge variant="secondary" className="text-sm">
              {orders.length} oczekujących zamówień
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {demandByFlavor.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg">Brak oczekujących zamówień</p>
            </div>
          ) : (
            <div className="rounded-lg border-2 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="font-bold uppercase text-xs tracking-wider">Smak</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider text-center">Stan Magazynu</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider text-center">Zapotrzebowanie</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider text-center">Różnica</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {demandByFlavor.map((item) => {
                    const inStock = stockByFlavor.get(item.flavor_id) || 0;
                    const diff = inStock - item.total_demand;
                    const isShortage = diff < 0;
                    return (
                      <TableRow key={item.flavor_id} className={isShortage ? 'bg-destructive/5' : ''}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg flex-shrink-0" style={{ backgroundColor: item.flavor_color }} />
                            <span className="font-bold">{item.flavor_name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center text-xl font-black">{inStock}</TableCell>
                        <TableCell className="text-center text-xl font-black">{item.total_demand}</TableCell>
                        <TableCell className="text-center">
                          <span className={`text-xl font-black ${isShortage ? 'text-destructive' : 'text-emerald-600'}`}>
                            {diff > 0 ? `+${diff}` : diff}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          {isShortage ? (
                            <Badge className="bg-destructive/10 text-destructive border-destructive/30 gap-1">
                              <AlertTriangle className="w-3 h-3" /> BRAK
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1">
                              <CheckCircle className="w-3 h-3" /> OK
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending orders list */}
      {orders.length > 0 && (
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-lg font-bold uppercase tracking-wider">
              Oczekujące Zamówienia
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {orders.map((order) => {
              const statusKey = order.status as B2BOrderStatus;
              return (
                <div key={order.id} className="rounded-lg border-2 p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-base">{order.client_name}</span>
                      <Badge variant="outline" className="text-xs border-blue-400 text-blue-700">
                        B2B
                      </Badge>
                      <Badge className={`${B2B_STATUS_COLORS[statusKey] || 'bg-muted text-muted-foreground'} text-xs`}>
                        {B2B_STATUS_LABELS[statusKey] || order.status}
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleDispatchClick(order)}
                      className="gap-1"
                    >
                      <Truck className="w-4 h-4" />
                      Wydaj Kierowcy
                    </Button>
                  </div>

                  <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                    {order.client_address && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {order.client_address}
                      </span>
                    )}
                    <span>
                      {order.delivery_date
                        ? `Dostawa: ${format(new Date(order.delivery_date), 'd MMM yyyy', { locale: pl })}`
                        : 'Brak daty dostawy'}
                    </span>
                  </div>

                  {order.notes && (
                    <p className="text-sm text-muted-foreground italic">📝 {order.notes}</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {order.items.map((item, idx) => (
                      <Badge key={idx} variant="secondary" className="text-sm">
                        {item.flavor_name}: {item.quantity} szt.
                      </Badge>
                    ))}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Driver dispatch modal */}
      <Dialog open={!!dispatchOrder} onOpenChange={(open) => !open && setDispatchOrder(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Wydaj zamówienie kierowcy</DialogTitle>
            <DialogDescription>
              Wybierz kierowcę i potwierdź wydanie towaru z mroźni na ciężarówkę.
            </DialogDescription>
          </DialogHeader>

          {dispatchOrder && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-1">Klient: <span className="font-bold">{dispatchOrder.client_name}</span></p>
                {dispatchOrder.client_address && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {dispatchOrder.client_address}
                  </p>
                )}
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Pozycje zamówienia:</p>
                <div className="space-y-1">
                  {dispatchOrder.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm border rounded px-3 py-1.5">
                      <span>{item.flavor_name}</span>
                      <span className="font-bold">{item.quantity} szt.</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Kierowca</label>
                <Select value={selectedDriver} onValueChange={setSelectedDriver}>
                  <SelectTrigger>
                    <SelectValue placeholder="Wybierz kierowcę..." />
                  </SelectTrigger>
                  <SelectContent>
                    {drivers.map(d => (
                      <SelectItem key={d.userId} value={d.userId}>
                        {d.name} — {d.truckName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDispatchOrder(null)}>Anuluj</Button>
            <Button
              onClick={handleConfirmDispatch}
              disabled={!selectedDriver || isDispatching}
            >
              {isDispatching ? 'Wydawanie...' : 'Potwierdź wydanie'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
