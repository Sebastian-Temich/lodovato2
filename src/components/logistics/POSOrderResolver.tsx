import { useState, useMemo } from 'react';
import { Loader2, Minus, Plus, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import {
  type AcceptedOrder,
  type ShortageOrderItem,
  useFreezerStockByBatch,
} from '@/hooks/useLogistics';
import { useDryProducts } from '@/hooks/useDryStorage';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const MROZNIA_ID = '4e26573c-b007-4136-aea4-c2ba110dcda2';

/** Funkcji nie ma w bazie (stara baza bez N7): PostgREST PGRST202 (ADR-024 pkt 2). */
function czyBrakFunkcjiBazy(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 'PGRST202';
}

/**
 * Kompletacja zapotrzebowania punktu (W-38 R1, K2, B-613, ADR-022): pozycje zapotrzebowania, ruchy
 * partii z mroźni na auto logistyka i stan ready_for_dispatch w jednej transakcji bazy. Stara baza bez
 * funkcji (PGRST202, ADR-024 pkt 2): zapis krok po kroku jak dziś, z kontrolą błędu każdego kroku.
 */
export async function skompletujZapotrzebowanie({
  requestId,
  truckId,
  items,
  moves,
}: {
  requestId: string;
  truckId: string;
  items: { flavorId: string; quantity: number }[];
  moves: { batchId: string; quantity: number }[];
}): Promise<void> {
  const { error: rpcErr } = await supabase.rpc('skompletuj_zapotrzebowanie', {
    _request_id: requestId,
    _truck_id: truckId,
    _items: items.map((i) => ({ flavor_id: i.flavorId, quantity: i.quantity })),
    _moves: moves.map((m) => ({ batch_id: m.batchId, quantity: m.quantity, batch_type: 'full' })),
  });
  if (!rpcErr) return;
  if (!czyBrakFunkcjiBazy(rpcErr)) throw rpcErr;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // 1. Create pos_request_items from selections (for downstream flow compatibility)
  if (items.length > 0) {
    const { error: riErr } = await supabase
      .from('pos_request_items')
      .insert(items.map((i) => ({ request_id: requestId, flavor_id: i.flavorId, quantity: i.quantity })));
    if (riErr) throw riErr;
  }

  // 2. Dispatch to vehicle (safe_dispatch_move, jak useDispatchToVehicle dla zapotrzebowania punktu)
  for (const move of moves) {
    const { error: moveErr } = await supabase.rpc('safe_dispatch_move', {
      _batch_id: move.batchId,
      _from_location: MROZNIA_ID,
      _to_location: truckId,
      _quantity: move.quantity,
      _type: 'dispatch',
      _batch_type: 'full',
      _notes: `Załadunek POS #${requestId.slice(0, 8)}`,
      _created_by: user.id,
    });
    if (moveErr) throw moveErr;
  }

  // 3. Update POS request status
  const { error: statusErr } = await supabase
    .from('pos_requests')
    .update({ status: 'ready_for_dispatch' })
    .eq('id', requestId);
  if (statusErr) throw statusErr;
}

interface Props {
  order: AcceptedOrder | null;
  truckId: string | null;
  onClose: () => void;
  onDone: (order: AcceptedOrder) => void;
}

interface FreezerFlavor {
  flavor_id: string;
  flavor_name: string;
  flavor_color: string;
  category: string;
  classic_type: string | null;
  available_qty: number;
  batches: { batch_id: string; current_qty: number }[];
}

export function POSOrderResolver({ order, truckId, onClose, onDone }: Props) {
  const { data: freezerStock = [] } = useFreezerStockByBatch();
  const qc = useQueryClient();

  // Fetch ice_classics mapping and flavors for category info
  const { data: iceClassics = [] } = useQuery({
    queryKey: ['ice-classics-map'],
    queryFn: async () => {
      const { data } = await supabase.from('ice_classics').select('flavor_id, classic_type');
      return data || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const { data: flavors = [] } = useQuery({
    queryKey: ['flavors-active'],
    queryFn: async () => {
      const { data } = await supabase.from('flavors').select('id, name, category, color').eq('is_active', true);
      return data || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  // N9, ADR-027 pkt 4: nazwy produktów suchych dla informacji o brakach poza kompletacją z mroźni.
  const { data: dryProducts = [] } = useDryProducts();

  // Selected quantities per flavor_id
  const [selections, setSelections] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Build available flavors from freezer grouped by shortage requirement
  const freezerFlavors = useMemo((): FreezerFlavor[] => {
    const classicMap = new Map(iceClassics.map(ic => [ic.flavor_id, ic.classic_type]));
    const flavorMap = new Map(flavors.map(f => [f.id, f]));
    const grouped = new Map<string, FreezerFlavor>();

    for (const batch of freezerStock) {
      const existing = grouped.get(batch.flavor_id);
      const flavorInfo = flavorMap.get(batch.flavor_id);
      if (existing) {
        existing.available_qty += batch.current_qty;
        existing.batches.push({ batch_id: batch.batch_id, current_qty: batch.current_qty });
      } else {
        grouped.set(batch.flavor_id, {
          flavor_id: batch.flavor_id,
          flavor_name: batch.flavor_name,
          flavor_color: batch.flavor_color || flavorInfo?.color || '#ccc',
          category: flavorInfo?.category || 'Inne',
          classic_type: classicMap.get(batch.flavor_id) || null,
          available_qty: batch.current_qty,
          batches: [{ batch_id: batch.batch_id, current_qty: batch.current_qty }],
        });
      }
    }
    return Array.from(grouped.values());
  }, [freezerStock, iceClassics, flavors]);

  const shortageItems = order?.shortageItems || [];

  // Get matching flavors for a shortage item
  const getFlavorsForShortage = (shortage: ShortageOrderItem): FreezerFlavor[] => {
    if (shortage.shortage_type === 'classic') {
      return freezerFlavors.filter(f => f.classic_type === shortage.reference_key);
    }
    if (shortage.shortage_type === 'category') {
      return freezerFlavors.filter(f => f.category === shortage.reference_key);
    }
    return [];
  };

  // Calculate how much is assigned per shortage
  const getAssignedForShortage = (shortage: ShortageOrderItem): number => {
    const matchingFlavors = getFlavorsForShortage(shortage);
    return matchingFlavors.reduce((sum, f) => sum + (selections[f.flavor_id] || 0), 0);
  };

  // N9, ADR-027 pkt 4 (W-46 R6, R7): braki lodów (classic, category) wchodzą do kompletacji, braki
  // produktów suchych (dry) są tylko informacją i nie blokują załadunku.
  const iceShortageItems = shortageItems.filter(s => s.shortage_type !== 'dry');

  const totalNeeded = iceShortageItems.reduce((s, i) => s + i.quantity, 0);
  const totalAssigned = Object.values(selections).reduce((s, v) => s + v, 0);

  const allResolved = iceShortageItems.every(s => getAssignedForShortage(s) >= s.quantity);
  // Załadunek od jednej kuwety (W-46 R6); skompletuj_zapotrzebowanie odrzuca puste _items.
  const canSubmit = totalAssigned >= 1 && !isSubmitting;

  const dryProductName = (referenceKey: string): string =>
    dryProducts.find(p => p.id === referenceKey)?.name || referenceKey;

  const adjust = (flavorId: string, delta: number) => {
    setSelections(prev => {
      const current = prev[flavorId] || 0;
      const newVal = Math.max(0, current + delta);
      const flavor = freezerFlavors.find(f => f.flavor_id === flavorId);
      if (flavor && newVal > flavor.available_qty) return prev;
      return { ...prev, [flavorId]: newVal };
    });
  };

  const handleSubmit = async () => {
    if (!order || !truckId) return;
    setIsSubmitting(true);

    try {
      // 1. Pozycje zapotrzebowania z wyboru (zapis w kroku 3, razem z ruchami i stanem)
      const requestItems = Object.entries(selections)
        .filter(([, qty]) => qty > 0)
        .map(([flavorId, quantity]) => ({ flavorId, quantity }));

      // 2. Build dispatch items from freezer batches (FIFO)
      const dispatchItems: { batchId: string; quantity: number; flavorName: string }[] = [];

      for (const [flavorId, qty] of Object.entries(selections)) {
        if (qty <= 0) continue;
        const flavor = freezerFlavors.find(f => f.flavor_id === flavorId);
        if (!flavor) continue;

        let remaining = qty;
        for (const batch of flavor.batches) {
          if (remaining <= 0) break;
          const take = Math.min(remaining, batch.current_qty);
          dispatchItems.push({ batchId: batch.batch_id, quantity: take, flavorName: flavor.flavor_name });
          remaining -= take;
        }

        if (remaining > 0) {
          toast.error(`Brak wystarczającego stanu dla ${flavor.flavor_name}`);
          setIsSubmitting(false);
          return;
        }
      }

      // 3. Pozycje, ruchy mroźnia → auto i stan ready_for_dispatch w jednej operacji (W-38 R1, B-613)
      await skompletujZapotrzebowanie({
        requestId: order.id,
        truckId,
        items: requestItems,
        moves: dispatchItems.map(({ batchId, quantity }) => ({ batchId, quantity })),
      });

      qc.invalidateQueries({ queryKey: ['logistics-accepted-orders'] });
      qc.invalidateQueries({ queryKey: ['current_stock'] });
      qc.invalidateQueries({ queryKey: ['logistics-truck-stock'] });
      qc.invalidateQueries({ queryKey: ['freezer_summary'] });
      qc.invalidateQueries({ queryKey: ['logistics-pos-orders'] });

      toast.success('Towar skompletowany i załadowany');

      // Build a resolved order with items for AssignDriverModal
      const resolvedOrder: AcceptedOrder = {
        ...order,
        items: Object.entries(selections)
          .filter(([, qty]) => qty > 0)
          .map(([flavorId, quantity]) => {
            const f = freezerFlavors.find(ff => ff.flavor_id === flavorId);
            return {
              id: flavorId,
              flavor_id: flavorId,
              flavor_name: f?.flavor_name || '?',
              quantity,
            };
          }),
      };

      onDone(resolvedOrder);
    } catch (err) {
      toast.error('Błąd: ' + (err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const SHORTAGE_LABELS: Record<string, string> = {
    classic: 'Klasyki',
    category: 'Kategorie',
    dry: 'Produkty suche',
  };

  const CLASSIC_LABELS: Record<string, string> = {
    cream: 'Śmietanka',
    chocolate: 'Czekolada',
    strawberry: 'Truskawka',
  };

  if (!order) return null;

  return (
    <Dialog open={!!order} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Kompletacja: {order.client_name}
          </DialogTitle>
          <DialogDescription>
            Wybierz konkretne smaki do wysyłki na podstawie braków
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {shortageItems.map(shortage => {
            if (shortage.shortage_type === 'dry') {
              // N9, ADR-027 pkt 4: produkt suchy bez listy smaków i bez odznaki postępu.
              return (
                <div key={shortage.id} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs uppercase">
                      {SHORTAGE_LABELS[shortage.shortage_type]}
                    </Badge>
                    <span className="font-bold text-sm">{dryProductName(shortage.reference_key)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground pl-2">
                    Brakuje {shortage.quantity} szt. — produkt suchy, poza kompletacją z mroźni
                  </p>
                </div>
              );
            }
            const assigned = getAssignedForShortage(shortage);
            const matchingFlavors = getFlavorsForShortage(shortage);
            const isComplete = assigned >= shortage.quantity;
            const label = shortage.shortage_type === 'classic'
              ? CLASSIC_LABELS[shortage.reference_key] || shortage.reference_key
              : shortage.reference_key;

            return (
              <div key={shortage.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs uppercase">
                      {SHORTAGE_LABELS[shortage.shortage_type] || shortage.shortage_type}
                    </Badge>
                    <span className="font-bold text-sm">{label}</span>
                  </div>
                  <Badge variant={isComplete ? 'default' : 'destructive'} className="text-xs">
                    {assigned}/{shortage.quantity}
                  </Badge>
                </div>

                <div className="space-y-1 pl-2">
                  {matchingFlavors.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Brak dostępnych smaków w mroźni</p>
                  ) : (
                    matchingFlavors.map(flavor => {
                      const selected = selections[flavor.flavor_id] || 0;
                      return (
                        <div key={flavor.flavor_id} className="flex items-center justify-between py-1">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full border"
                              style={{ backgroundColor: flavor.flavor_color }}
                            />
                            <span className="text-sm">{flavor.flavor_name}</span>
                            <span className="text-xs text-muted-foreground">
                              (dost. {flavor.available_qty})
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-7 w-7"
                              onClick={() => adjust(flavor.flavor_id, -1)}
                              disabled={selected <= 0}
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="w-8 text-center font-bold text-sm">{selected}</span>
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-7 w-7"
                              onClick={() => adjust(flavor.flavor_id, 1)}
                              disabled={selected >= flavor.available_qty}
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t pt-4 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Postęp kompletacji</span>
            <Badge variant={allResolved ? 'default' : 'secondary'}>
              {totalAssigned}/{totalNeeded} szt.
            </Badge>
          </div>
          <Button
            className="w-full h-12 font-bold"
            onClick={handleSubmit}
            disabled={!canSubmit}
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Package className="w-4 h-4 mr-2" />
            )}
            Załaduj na pojazd
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
