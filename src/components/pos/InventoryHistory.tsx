import { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { usePOSInventoryHistory, usePOSInventoryDetail } from '@/hooks/usePOSInventory';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

interface InventoryHistoryProps {
  locationId: string;
  onBack: () => void;
}

function InventoryDetailView({ inventoryId }: { inventoryId: string }) {
  const { data, isLoading } = usePOSInventoryDetail(inventoryId);

  if (isLoading) return <Skeleton className="h-20 w-full rounded-lg" />;
  if (!data) return null;

  const classicLabels: Record<string, string> = { cream: 'Śmietanka', chocolate: 'Czekolada', strawberry: 'Truskawka' };

  // Split items: new model (section IS NULL) vs legacy
  const newItems = data.items.filter((i: any) => i.section === null);
  const legacyItems = data.items.filter((i: any) => i.section !== null);

  return (
    <div className="mt-3 pt-3 border-t space-y-3">
      {/* Empty containers summary */}
      <div className="flex items-center justify-between bg-muted/50 rounded-md px-3 py-2">
        <span className="text-xs font-bold uppercase text-muted-foreground">Puste kuwety</span>
        <span className="text-base font-black tabular-nums">{data.emptyContainers ?? 0}</span>
      </div>

      {/* Ice items — new model: 3 columns */}
      {newItems.length > 0 && (
        <div>
          <p className="text-xs font-bold uppercase text-muted-foreground mb-1">Lody</p>
          <div className="space-y-1">
            {newItems.map((item: any) => (
              <div key={item.flavor_id} className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-3 h-3 rounded-full border shrink-0" style={{ backgroundColor: item.flavors?.color || '#ccc' }} />
                  <span className="truncate">{item.flavors?.name || '—'}</span>
                </div>
                <span className="text-xs tabular-nums w-14 text-right">↑ {Number(item.display_top_grams) || 0}g</span>
                <span className="text-xs tabular-nums w-14 text-right">↓ {Number(item.display_bottom_grams) || 0}g</span>
                <span className="font-bold tabular-nums w-12 text-right">{Number(item.freezer_units) || 0} kuw</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Legacy items */}
      {legacyItems.length > 0 && (
        <div>
          <p className="text-xs font-bold uppercase text-muted-foreground mb-1">Lody (legacy)</p>
          {legacyItems.map((item: any) => (
            <div key={item.flavor_id + item.section} className="flex justify-between text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full border" style={{ backgroundColor: item.flavors?.color || '#ccc' }} />
                <span>{item.flavors?.name || '—'}</span>
                <Badge variant="outline" className="text-[10px]">
                  {item.section === 'display_case' ? 'witryna' : 'szafa'}
                </Badge>
              </div>
              <span className="font-bold">{item.quantity}</span>
            </div>
          ))}
        </div>
      )}

      {/* Dry items */}
      {data.dryItems.length > 0 && (
        <div>
          <p className="text-xs font-bold uppercase text-muted-foreground mb-1">Suche</p>
          {data.dryItems.map((item: any) => (
            <div key={item.dry_product_id} className="flex justify-between text-sm">
              <span>{item.dry_products?.name || '—'}</span>
              <span className="font-bold">{item.quantity}</span>
            </div>
          ))}
        </div>
      )}

      {/* Shortages */}
      {data.shortages.length > 0 && (
        <div>
          <p className="text-xs font-bold uppercase text-orange-700 mb-1">Braki</p>
          {data.shortages.map((s: any) => (
            <div key={s.id} className="flex justify-between text-sm text-orange-700">
              <span>
                {s.shortage_type === 'classic' ? classicLabels[s.reference_key] || s.reference_key : s.reference_key}
                <Badge variant="outline" className="text-[10px] ml-1">{s.shortage_type}</Badge>
              </span>
              <span className="font-bold">-{s.shortage_qty}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function InventoryHistory({ locationId, onBack }: InventoryHistoryProps) {
  const { data: inventories = [], isLoading } = usePOSInventoryHistory(locationId);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="outline" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h2 className="font-black text-xl text-brand-black uppercase">Historia inwentaryzacji</h2>
          <p className="text-xs text-muted-foreground">Snapshot z ostatnich spisów stanu.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
        </div>
      ) : inventories.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">Brak historii inwentaryzacji</p>
      ) : (
        <div className="space-y-2">
          {inventories.map((inv: any) => {
            const isExpanded = expandedId === inv.id;
            return (
              <Card
                key={inv.id}
                className="border border-brand-black/10 cursor-pointer"
                onClick={() => setExpandedId(isExpanded ? null : inv.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm">
                        {format(new Date(inv.created_at), 'd MMM yyyy, HH:mm', { locale: pl })}
                      </p>
                      <p className="text-xs text-muted-foreground">Inwentaryzacja</p>
                    </div>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                  {isExpanded && <InventoryDetailView inventoryId={inv.id} />}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
