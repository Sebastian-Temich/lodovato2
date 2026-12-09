import { useState, useEffect } from 'react';
import { Package, Loader2, CheckCircle, Truck, Check, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import {
  useAcceptedOrders,
  usePOSOrders,
  useUpdateOrderStatus,
  useDispatchToVehicle,
  useFreezerStockByBatch,
  useLogisticsTruckId,
  useAssignToDriver,
  type AcceptedOrder,
} from '@/hooks/useLogistics';
import { AssignDriverModal } from './AssignDriverModal';
import { POSOrderResolver } from './POSOrderResolver';
import { useRipeningFlavors } from '@/hooks/useRipeningFlavors';
import { supabase } from '@/integrations/supabase/client';
import { POSContainersSummary } from '@/components/pos/POSContainersSummary';
import { usePOSLocationSummary } from '@/hooks/usePOSSummary';
import { Box } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { numerZamowienia } from '@/lib/numerZamowienia';

const STATUS_LABELS: Record<string, string> = {
  submitted: 'Złożone',
  accepted: 'Przyjęte',
  ready_for_dispatch: 'Spakowane',
  in_route: 'W dostawie',
  delivered: 'Dostarczone',
  partial: 'Częściowo',
  cancelled: 'Anulowane',
  rejected: 'Odrzucone',
};

const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  submitted: 'outline',
  accepted: 'secondary',
  ready_for_dispatch: 'default',
};

const CLASSIC_LABELS: Record<string, string> = {
  cream: 'Śmietanka',
  chocolate: 'Czekolada',
  strawberry: 'Truskawka',
};

export function LogisticsPickingQueue() {
  const { data: b2bOrders = [], isLoading: b2bLoading } = useAcceptedOrders();
  const { data: posOrders = [], isLoading: posLoading } = usePOSOrders();
  const { data: truckId } = useLogisticsTruckId();
  const { data: freezerStock = [] } = useFreezerStockByBatch();
  const { data: ripeningInfo = {} } = useRipeningFlavors();
  const updateStatus = useUpdateOrderStatus();
  const dispatch = useDispatchToVehicle();
  const assignToDriver = useAssignToDriver();

  const [assignOrder, setAssignOrder] = useState<AcceptedOrder | null>(null);
  const [resolveOrder, setResolveOrder] = useState<AcceptedOrder | null>(null);
  const [ripeningConfirm, setRipeningConfirm] = useState<{ order: AcceptedOrder; flavors: string[] } | null>(null);
  const [logisticsUserId, setLogisticsUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setLogisticsUserId(data.user?.id ?? null));
  }, []);

  const allOrders = [...b2bOrders, ...posOrders];
  const isLoading = b2bLoading || posLoading;

  const handleAccept = async (order: AcceptedOrder) => {
    try {
      await updateStatus.mutateAsync({ orderId: order.id, status: 'accepted', source: order.source });
      toast.success('Zamówienie przyjęte do realizacji');
    } catch {
      toast.error('Błąd przy akceptacji zamówienia');
    }
  };

  const handleMarkReady = async (order: AcceptedOrder) => {
    try {
      await updateStatus.mutateAsync({ orderId: order.id, status: 'ready_for_dispatch', source: order.source });
      toast.success('Zamówienie oznaczone jako spakowane');
    } catch {
      toast.error('Błąd przy aktualizacji statusu');
    }
  };

  const handleDispatchB2B = async (order: AcceptedOrder) => {
    if (!truckId) {
      toast.error('Brak przypisanego pojazdu');
      return;
    }

    // Weryfikacja dostępności przed kompletacją (B2B = only FULL batches)
    for (const item of order.items) {
      const available = freezerStock
        .filter(b => b.flavor_id === item.flavor_id && b.batch_type !== 'leftover')
        .reduce((sum, b) => sum + b.current_qty, 0);

      if (item.quantity > available) {
        toast.error(`Brak wystarczającego stanu dla ${item.flavor_name}. Brakuje ${item.quantity - available} szt. (Dostępne: ${available})`);
        return;
      }
    }

    const dispatchItems: { batchId: string; quantity: number; flavorName: string; batchType?: string }[] = [];

    for (const item of order.items) {
      let remaining = item.quantity;
      const batches = freezerStock.filter(b => b.flavor_id === item.flavor_id && b.batch_type !== 'leftover');

      for (const batch of batches) {
        if (remaining <= 0) break;
        const take = Math.min(remaining, batch.current_qty);
        dispatchItems.push({ batchId: batch.batch_id, quantity: take, flavorName: item.flavor_name, batchType: batch.batch_type });
        remaining -= take;
      }
    }

    try {
      await dispatch.mutateAsync({
        orderId: order.id,
        orderNumber: order.order_number,
        truckLocationId: truckId,
        items: dispatchItems,
      });
      if (order.source === 'pos') {
        await updateStatus.mutateAsync({ orderId: order.id, status: 'ready_for_dispatch', source: 'pos' });
      }
      toast.success('Towar załadowany na auto');
      setAssignOrder(order);
    } catch {
      toast.error('Błąd przy załadunku');
    }
  };

  const handleDispatch = (order: AcceptedOrder) => {
    // Sprawdź czy któryś flavor w zamówieniu jest w fazie dojrzewania (<18h)
    const ripeningFlavors = order.items
      .filter(it => ripeningInfo[it.flavor_id]?.hasRipening)
      .map(it => it.flavor_name);

    if (ripeningFlavors.length > 0 && order.source === 'b2b') {
      // Alert (NIE blokada) — pokaż modal z opcją kontynuacji
      setRipeningConfirm({ order, flavors: ripeningFlavors });
      return;
    }

    if (order.source === 'pos') {
      setResolveOrder(order);
    } else {
      handleDispatchB2B(order);
    }
  };

  const confirmRipeningDispatch = async () => {
    if (!ripeningConfirm) return;
    const { order } = ripeningConfirm;
    setRipeningConfirm(null);

    // Loguj świadomy override do tabeli alerts (best-effort, nie blokuje)
    try {
      await supabase.from('alerts').insert({
        type: 'warning',
        location: order.client_name,
        message: `Wydanie partii w fazie DOJRZEWANIA (<18h) — zamówienie ${numerZamowienia(order, 'koniec4')} (${ripeningConfirm.flavors.join(', ')})`,
      });
    } catch { /* nie blokuj operacji */ }

    if (order.source === 'pos') {
      setResolveOrder(order);
    } else {
      handleDispatchB2B(order);
    }
  };

  const handlePOSResolved = (resolvedOrder: AcceptedOrder) => {
    setResolveOrder(null);
    setAssignOrder(resolvedOrder);
  };

  const handleAssign = async (order: AcceptedOrder, driverId: string) => {
    if (!truckId) {
      toast.error('Brak przypisanego pojazdu');
      return;
    }
    try {
      await assignToDriver.mutateAsync({ order, driverId, truckLocationId: truckId });
      toast.success('Trasa przypisana do kierowcy');
    } catch (err) {
      toast.error('Błąd przy przypisywaniu trasy: ' + (err as Error).message);
      throw err;
    }
  };

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Package className="w-5 h-5" />
        <h2 className="text-lg font-black uppercase tracking-wider">Zamówienia</h2>
      </div>

      <div className="space-y-3">
        {allOrders.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground">Brak zamówień do kompletacji</p>
        ) : (
          allOrders.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              ripeningInfo={ripeningInfo}
              onAccept={handleAccept}
              onMarkReady={handleMarkReady}
              onDispatch={handleDispatch}
              isUpdating={updateStatus.isPending}
              isDispatching={dispatch.isPending}
            />
          ))
        )}
      </div>

      <AssignDriverModal
        order={assignOrder}
        onClose={() => setAssignOrder(null)}
        onAssign={handleAssign}
        logisticsUserId={logisticsUserId}
      />

      <POSOrderResolver
        order={resolveOrder}
        truckId={truckId ?? null}
        onClose={() => setResolveOrder(null)}
        onDone={handlePOSResolved}
      />

      {/* Alert (NIE blokada) — partie w fazie dojrzewania <18h */}
      <AlertDialog open={!!ripeningConfirm} onOpenChange={(o) => !o && setRipeningConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              Towar w fazie dojrzewania
            </AlertDialogTitle>
            <AlertDialogDescription>
              Zamówienie zawiera smaki, których partie są <strong>świeże (&lt;18h od produkcji)</strong>:
              <br />
              <strong>{ripeningConfirm?.flavors.join(', ')}</strong>
              <br /><br />
              Możesz kontynuować załadunek — operacja zostanie zalogowana.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Anuluj</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRipeningDispatch}>
              Załaduj mimo to
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function OrderCard({
  order,
  ripeningInfo = {},
  onAccept,
  onMarkReady,
  onDispatch,
  isUpdating,
  isDispatching,
}: {
  order: AcceptedOrder;
  ripeningInfo?: Record<string, { hasRipening: boolean }>;
  onAccept: (order: AcceptedOrder) => void;
  onMarkReady: (order: AcceptedOrder) => void;
  onDispatch: (order: AcceptedOrder) => void;
  isUpdating: boolean;
  isDispatching: boolean;
}) {
  const isSubmitted = order.status === 'submitted';
  const isAccepted = order.status === 'accepted';
  const isReadyForDispatch = order.status === 'ready_for_dispatch';
  const isPOS = order.source === 'pos';

  return (
    <Card className="border-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm font-bold">{order.client_name}</CardTitle>
            <Badge
              variant={order.source === 'b2b' ? 'default' : 'secondary'}
              className="text-[10px] px-1.5 py-0"
            >
              {order.source === 'b2b' ? 'B2B' : 'POS'}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={STATUS_VARIANT[order.status] || 'secondary'} className="text-xs">
              {STATUS_LABELS[order.status] || order.status}
            </Badge>
            {order.delivery_date && (
              <Badge variant="secondary" className="text-xs">
                {order.delivery_date}
              </Badge>
            )}
          </div>
        </div>
        {/* N12 (W-61): numer zamówienia B2B; bez numeru (stara baza) kafelek jak dziś. */}
        {!isPOS && order.order_number && (
          <p className="text-xs font-mono text-muted-foreground break-all">{order.order_number}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {isPOS && order.location_id && (
          <>
            <POSContainersSummary locationId={order.location_id} compact />
            <EmptyContainersBadge locationId={order.location_id} />
          </>
        )}
        <div className="space-y-1">
          {isPOS && order.shortageItems ? (
            order.shortageItems.map(item => {
              const label = item.shortage_type === 'classic'
                ? CLASSIC_LABELS[item.reference_key] || item.reference_key
                : item.reference_key;
              return (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="flex items-center gap-1">
                    <Badge variant="outline" className="text-[10px] px-1 py-0">
                      {item.shortage_type === 'classic' ? 'KL' : 'KAT'}
                    </Badge>
                    {label}
                  </span>
                  <span className="font-bold">brak {item.quantity} szt.</span>
                </div>
              );
            })
          ) : (
            order.items.map(item => {
              const isRipe = ripeningInfo[item.flavor_id]?.hasRipening;
              return (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="flex items-center gap-1">
                    {item.flavor_name}
                    {isRipe && (
                      <Badge className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] gap-1 px-1.5 py-0">
                        <Clock className="w-3 h-3" />
                        DOJRZEWA
                      </Badge>
                    )}
                  </span>
                  <span className="font-bold">{item.quantity} szt.</span>
                </div>
              );
            })
          )}
        </div>

        <div className="flex gap-2">
          {isSubmitted && (
            <Button
              size="lg"
              className="flex-1 h-12 font-bold"
              onClick={() => onAccept(order)}
              disabled={isUpdating}
            >
              {isUpdating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
              Przyjmij zamówienie
            </Button>
          )}
          {isAccepted && (
            <>
              {!isPOS && (
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1 h-12 font-bold"
                  onClick={() => onMarkReady(order)}
                  disabled={isUpdating}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Spakowane
                </Button>
              )}
              <Button
                size="lg"
                className="flex-1 h-12 font-bold"
                onClick={() => onDispatch(order)}
                disabled={isDispatching}
              >
                {isDispatching ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Truck className="w-4 h-4 mr-2" />}
                {isPOS ? 'Skompletuj' : 'Załaduj'}
              </Button>
            </>
          )}
          {isReadyForDispatch && !isPOS && (
            <Button
              size="lg"
              className="flex-1 h-12 font-bold"
              onClick={() => onDispatch(order)}
              disabled={isDispatching}
            >
              {isDispatching ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Truck className="w-4 h-4 mr-2" />}
              Załaduj na auto
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyContainersBadge({ locationId }: { locationId: string }) {
  const { data: summary } = usePOSLocationSummary(locationId);
  const empty = summary?.empty_containers ?? 0;
  if (empty <= 0) return null;
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
            <Box className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider">Odbierz puste:</span>
            <span className="ml-auto text-base font-black tabular-nums">{empty}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent>Punkt zgłosił {empty} pustych kuwet do odbioru</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
