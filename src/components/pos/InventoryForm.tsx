import { useState, useMemo, useEffect, useRef } from 'react';
import { ArrowLeft, Loader2, Save, AlertTriangle, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFlavors } from '@/hooks/useFlavors';
import { useDryProducts } from '@/hooks/useDryStorage';
import {
  useIceClassics,
  usePOSIceOptimalLevels,
  usePOSClassicOptimalLevels,
  usePOSDryOptimalLevels,
  useSubmitInventory,
  useLastInventoryValues,
  ShortageItem,
} from '@/hooks/usePOSInventory';
import { useToast } from '@/hooks/use-toast';

interface InventoryFormProps {
  locationId: string;
  onBack: () => void;
}

interface RowState {
  top: number;
  bottom: number;
  freezer: number;
}

type FieldKind = 'top' | 'bottom' | 'freezer' | 'dry';

function NumPad({
  label,
  initial,
  maxDigits,
  onConfirm,
  onClose,
}: {
  label: string;
  initial: number;
  maxDigits: number;
  onConfirm: (value: number) => void;
  onClose: () => void;
}) {
  const [display, setDisplay] = useState(initial > 0 ? String(initial) : '');
  const press = (d: string) => setDisplay((p) => (p.length < maxDigits ? p + d : p));
  const clear = () => setDisplay('');
  const backspace = () => setDisplay((p) => p.slice(0, -1));
  const confirm = () => {
    onConfirm(parseInt(display || '0', 10));
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-xs p-4">
        <DialogHeader>
          <DialogTitle className="text-center text-lg">{label}</DialogTitle>
        </DialogHeader>
        <div className="bg-muted rounded-lg h-14 flex items-center justify-center text-3xl font-black tracking-widest text-foreground">
          {display || '0'}
        </div>
        <div className="grid grid-cols-3 gap-2 mt-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <Button key={d} variant="outline" className="h-14 text-2xl font-bold" onClick={() => press(d)}>
              {d}
            </Button>
          ))}
          <Button variant="outline" className="h-14 text-lg font-bold" onClick={clear}>
            C
          </Button>
          <Button variant="outline" className="h-14 text-2xl font-bold" onClick={() => press('0')}>
            0
          </Button>
          <Button variant="outline" className="h-14 text-lg font-bold" onClick={backspace}>
            ←
          </Button>
        </div>
        <Button className="w-full h-14 text-lg font-bold mt-2" onClick={confirm}>
          OK
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function FieldButton({
  label,
  unit,
  value,
  onClick,
}: {
  label: string;
  unit: string;
  value: number;
  onClick: () => void;
}) {
  const isSet = value > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-2 text-left transition-colors ${
        isSet ? 'border-brand-black/40 bg-brand-black/5' : 'border-brand-black/10 hover:border-brand-black/30'
      }`}
    >
      <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider truncate">{label}</p>
      <p className="text-lg font-black tabular-nums">
        {value} <span className="text-xs font-bold text-muted-foreground">{unit}</span>
      </p>
    </button>
  );
}

export function InventoryForm({ locationId, onBack }: InventoryFormProps) {
  const { toast } = useToast();
  const { data: flavors = [], isLoading: flavorsLoading } = useFlavors();
  const { data: dryProducts = [], isLoading: dryLoading } = useDryProducts();
  const { data: classics = [] } = useIceClassics();
  const { data: catOptimal = [] } = usePOSIceOptimalLevels(locationId);
  const { data: classicOptimal = [] } = usePOSClassicOptimalLevels(locationId);
  const { data: dryOptimal = [] } = usePOSDryOptimalLevels(locationId);
  const { data: lastValues, isLoading: lastValuesLoading } = useLastInventoryValues(locationId);
  const submitInventory = useSubmitInventory();

  const clientRequestIdRef = useRef<string>(crypto.randomUUID());

  // State: ordered list of flavor rows + dry values
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const [order, setOrder] = useState<string[]>([]);
  const [dryValues, setDryValues] = useState<Record<string, number>>({});
  const [emptyContainers, setEmptyContainers] = useState<number>(0);
  const [editing, setEditing] = useState<{ key: string; field: FieldKind | 'empty'; label: string; current: number } | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [pendingFlavorId, setPendingFlavorId] = useState<string>('');

  // Pre-fill from latest inventory once
  useEffect(() => {
    if (prefilled || !lastValues || flavors.length === 0) return;
    const flavorIds = Object.keys(lastValues.flavors);
    if (flavorIds.length > 0) {
      const newRows: Record<string, RowState> = {};
      const newOrder: string[] = [];
      // Keep flavor order consistent with `flavors` list
      flavors.forEach((f) => {
        if (lastValues.flavors[f.id]) {
          newRows[f.id] = { ...lastValues.flavors[f.id] };
          newOrder.push(f.id);
        }
      });
      setRows(newRows);
      setOrder(newOrder);
    }
    if (Object.keys(lastValues.dry).length > 0) {
      setDryValues(lastValues.dry);
    }
    if ((lastValues as any).emptyContainers !== undefined) {
      setEmptyContainers(Number((lastValues as any).emptyContainers) || 0);
    }
    setPrefilled(true);
  }, [lastValues, flavors, prefilled]);

  const isLoading = flavorsLoading || dryLoading || lastValuesLoading;

  const flavorMap = useMemo(() => {
    const m = new Map<string, (typeof flavors)[number]>();
    flavors.forEach((f) => m.set(f.id, f));
    return m;
  }, [flavors]);

  const classicMap = useMemo(() => {
    const m = new Map<string, string>();
    classics.forEach((c) => m.set(c.flavor_id, c.classic_type));
    return m;
  }, [classics]);

  const availableFlavors = flavors.filter((f) => !rows[f.id]);

  const addFlavor = (flavorId: string) => {
    if (!flavorId || rows[flavorId]) return;
    setRows((p) => ({ ...p, [flavorId]: { top: 0, bottom: 0, freezer: 0 } }));
    setOrder((p) => [...p, flavorId]);
    setPendingFlavorId('');
  };

  const removeFlavor = (flavorId: string) => {
    setRows((p) => {
      const next = { ...p };
      delete next[flavorId];
      return next;
    });
    setOrder((p) => p.filter((id) => id !== flavorId));
  };

  const updateRowField = (flavorId: string, field: 'top' | 'bottom' | 'freezer', value: number) => {
    setRows((p) => ({
      ...p,
      [flavorId]: { ...(p[flavorId] || { top: 0, bottom: 0, freezer: 0 }), [field]: value },
    }));
  };

  const handleNumPadConfirm = (value: number) => {
    if (!editing) return;
    if (editing.field === 'dry') {
      setDryValues((p) => ({ ...p, [editing.key]: value }));
    } else if (editing.field === 'empty') {
      setEmptyContainers(value);
    } else {
      updateRowField(editing.key, editing.field, value);
    }
  };

  // Calculate shortages — based on freezer_units (kuwety) per flavor
  const shortages = useMemo((): ShortageItem[] => {
    const result: ShortageItem[] = [];

    const flavorTotals = new Map<string, number>();
    order.forEach((fid) => {
      flavorTotals.set(fid, rows[fid]?.freezer || 0);
    });

    // Classic shortages
    const classicTotals = new Map<string, number>();
    flavorTotals.forEach((qty, fid) => {
      const ct = classicMap.get(fid);
      if (ct) classicTotals.set(ct, (classicTotals.get(ct) || 0) + qty);
    });
    classicOptimal.forEach((co) => {
      const current = classicTotals.get(co.classic_type) || 0;
      const shortage = Math.max(0, co.optimal_qty - current);
      if (shortage > 0) {
        result.push({
          shortage_type: 'classic',
          reference_key: co.classic_type,
          optimal_qty: co.optimal_qty,
          current_qty: current,
          shortage_qty: shortage,
        });
      }
    });

    // Category shortages
    const catTotals = new Map<string, number>();
    flavorTotals.forEach((qty, fid) => {
      const f = flavorMap.get(fid);
      if (!f) return;
      catTotals.set(f.category, (catTotals.get(f.category) || 0) + qty);
    });
    catOptimal.forEach((co) => {
      const current = catTotals.get(co.category) || 0;
      const shortage = Math.max(0, co.optimal_qty - current);
      if (shortage > 0) {
        result.push({
          shortage_type: 'category',
          reference_key: co.category,
          optimal_qty: co.optimal_qty,
          current_qty: current,
          shortage_qty: shortage,
        });
      }
    });

    // Dry shortages
    dryProducts.forEach((dp) => {
      const perPosOpt = dryOptimal.find((d) => d.dry_product_id === dp.id);
      const optimal = perPosOpt?.optimal_qty ?? dp.optimal_qty;
      const current = dryValues[dp.id] || 0;
      const shortage = Math.max(0, optimal - current);
      if (shortage > 0) {
        result.push({
          shortage_type: 'dry',
          reference_key: dp.id,
          optimal_qty: optimal,
          current_qty: current,
          shortage_qty: shortage,
        });
      }
    });

    return result;
  }, [order, rows, flavorMap, classicMap, classicOptimal, catOptimal, dryOptimal, dryProducts, dryValues]);

  const handleSubmit = async () => {
    if (submitInventory.isPending) return;

    if (emptyContainers < 0) {
      toast({ title: 'Błąd', description: 'Liczba pustych kuwet nie może być ujemna.', variant: 'destructive' });
      return;
    }

    if (order.length === 0 && Object.keys(dryValues).length === 0) {
      toast({ title: 'Pusta inwentaryzacja', description: 'Dodaj przynajmniej jeden smak.', variant: 'destructive' });
      return;
    }

    // Block empty flavor rows
    const empty = order.find((fid) => {
      const r = rows[fid];
      return !r || (r.top === 0 && r.bottom === 0 && r.freezer === 0);
    });
    if (empty) {
      const f = flavorMap.get(empty);
      toast({
        title: 'Pozycja pusta',
        description: `Smak "${f?.name || empty}" — uzupełnij wartość lub usuń pozycję.`,
        variant: 'destructive',
      });
      return;
    }

    const iceItems = order.map((fid) => ({
      flavorId: fid,
      displayTopGrams: rows[fid].top,
      displayBottomGrams: rows[fid].bottom,
      freezerUnits: rows[fid].freezer,
    }));

    const dryItems = dryProducts.map((dp) => ({
      dryProductId: dp.id,
      quantity: dryValues[dp.id] || 0,
    }));

    try {
      const result = await submitInventory.mutateAsync({
        locationId,
        iceItems,
        dryItems,
        shortages,
        clientRequestId: clientRequestIdRef.current,
        emptyContainers,
      });
      clientRequestIdRef.current = crypto.randomUUID();
      toast({
        title: 'Inwentaryzacja zapisana!',
        description: result.hasShortages
          ? `Wykryto ${shortages.length} braków — zapotrzebowanie wysłane do logistyki.`
          : 'Brak braków — zapotrzebowanie nie zostało wygenerowane.',
      });
      onBack();
    } catch (e: any) {
      toast({ title: 'Błąd', description: e.message, variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <Skeleton className="h-10 w-48" />
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
      </div>
    );
  }

  const classicLabels: Record<string, string> = { cream: 'Śmietanka', chocolate: 'Czekolada', strawberry: 'Truskawka' };

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="outline" size="icon" onClick={onBack} disabled={submitInventory.isPending}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="font-black text-xl text-brand-black uppercase">Inwentaryzacja</h2>
      </div>

      {/* Add flavor */}
      <div className="flex gap-2 mb-4">
        <Select value={pendingFlavorId} onValueChange={addFlavor}>
          <SelectTrigger className="flex-1">
            <SelectValue placeholder={availableFlavors.length === 0 ? 'Wszystkie smaki dodane' : '+ Dodaj smak'} />
          </SelectTrigger>
          <SelectContent>
            {availableFlavors.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full border" style={{ backgroundColor: f.color }} />
                  {f.name}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Flavor rows */}
      {order.length === 0 ? (
        <Card className="border-dashed border-2 mb-6">
          <CardContent className="p-6 text-center text-muted-foreground text-sm">
            Wybierz smak z listy powyżej, aby dodać pozycję.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2 mb-6">
          {order.map((fid) => {
            const f = flavorMap.get(fid);
            if (!f) return null;
            const r = rows[fid] || { top: 0, bottom: 0, freezer: 0 };
            return (
              <Card key={fid} className="border border-brand-black/10">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="w-4 h-4 rounded-full border shrink-0" style={{ backgroundColor: f.color }} />
                      <span className="font-bold text-sm truncate">{f.name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => removeFlavor(fid)}
                      aria-label={`Usuń ${f.name}`}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <FieldButton
                      label="Witryna góra"
                      unit="g"
                      value={r.top}
                      onClick={() =>
                        setEditing({ key: fid, field: 'top', label: `${f.name} — witryna góra (g)`, current: r.top })
                      }
                    />
                    <FieldButton
                      label="Witryna dół"
                      unit="g"
                      value={r.bottom}
                      onClick={() =>
                        setEditing({
                          key: fid,
                          field: 'bottom',
                          label: `${f.name} — witryna dół (g)`,
                          current: r.bottom,
                        })
                      }
                    />
                    <FieldButton
                      label="Szafa"
                      unit="kuw"
                      value={r.freezer}
                      onClick={() =>
                        setEditing({
                          key: fid,
                          field: 'freezer',
                          label: `${f.name} — szafa (kuwety)`,
                          current: r.freezer,
                        })
                      }
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Empty containers */}
      <Card className="border border-brand-black/10 mb-4">
        <CardContent className="p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-sm">Puste kuwety</p>
            <p className="text-[11px] text-muted-foreground">Do zabrania przez logistykę</p>
          </div>
          <Button
            variant={emptyContainers > 0 ? 'default' : 'outline'}
            className="h-10 min-w-[80px] font-bold"
            onClick={() => setEditing({ key: '__empty__', field: 'empty', label: 'Puste kuwety (szt)', current: emptyContainers })}
          >
            {emptyContainers}
          </Button>
        </CardContent>
      </Card>

      {dryProducts.length > 0 && (
        <>
          <Separator className="mb-4" />
          <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-3">📦 Produkty suche</h3>
          <div className="space-y-2 mb-6">
            {dryProducts.map((dp) => {
              const perPosOpt = dryOptimal.find((d) => d.dry_product_id === dp.id);
              const optimal = perPosOpt?.optimal_qty ?? dp.optimal_qty;
              return (
                <Card key={`dry-${dp.id}`} className={`border ${dryValues[dp.id] !== undefined ? 'border-brand-black/20' : 'border-brand-black/10'}`}>
                  <CardContent className="p-3 flex items-center justify-between">
                    <div>
                      <span className="font-medium text-sm">{dp.name}</span>
                      <p className="text-xs text-muted-foreground">Optymalnie: {optimal}</p>
                    </div>
                    <Button
                      variant={dryValues[dp.id] !== undefined ? 'default' : 'outline'}
                      className="h-10 min-w-[80px] font-bold"
                      onClick={() => setEditing({ key: dp.id, field: 'dry', label: dp.name, current: dryValues[dp.id] || 0 })}
                    >
                      {dryValues[dp.id] !== undefined ? dryValues[dp.id] : 'Podaj'}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Shortage Preview */}
      {shortages.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-4">
          <p className="font-bold text-sm text-orange-800 mb-2 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            {shortages.length} braków wykrytych
          </p>
          {shortages.filter(s => s.shortage_type === 'classic').length > 0 && (
            <div className="mb-2">
              <p className="text-xs font-bold text-orange-700 uppercase">Klasyki</p>
              {shortages.filter(s => s.shortage_type === 'classic').map((s) => (
                <p key={s.reference_key} className="text-xs text-orange-700">
                  {classicLabels[s.reference_key] || s.reference_key}: brak {s.shortage_qty} (stan: {s.current_qty}/{s.optimal_qty})
                </p>
              ))}
            </div>
          )}
          {shortages.filter(s => s.shortage_type === 'category').length > 0 && (
            <div className="mb-2">
              <p className="text-xs font-bold text-orange-700 uppercase">Kategorie</p>
              {shortages.filter(s => s.shortage_type === 'category').map((s) => (
                <p key={s.reference_key} className="text-xs text-orange-700">
                  {s.reference_key}: brak {s.shortage_qty} (stan: {s.current_qty}/{s.optimal_qty})
                </p>
              ))}
            </div>
          )}
          {shortages.filter(s => s.shortage_type === 'dry').length > 0 && (
            <div>
              <p className="text-xs font-bold text-orange-700 uppercase">Produkty suche</p>
              {shortages.filter(s => s.shortage_type === 'dry').map((s) => {
                const dp = dryProducts.find(d => d.id === s.reference_key);
                return (
                  <p key={s.reference_key} className="text-xs text-orange-700">
                    {dp?.name || s.reference_key}: brak {s.shortage_qty} (stan: {s.current_qty}/{s.optimal_qty})
                  </p>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Submit */}
      <Button
        className="w-full h-14 text-lg font-black uppercase"
        disabled={submitInventory.isPending}
        onClick={handleSubmit}
      >
        {submitInventory.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Save className="w-5 h-5 mr-2" />}
        Zapisz inwentaryzację
      </Button>

      {/* NumPad */}
      {editing && (
        <NumPad
          label={editing.label}
          initial={editing.current}
          maxDigits={editing.field === 'freezer' ? 3 : editing.field === 'dry' ? 4 : editing.field === 'empty' ? 3 : 5}
          onConfirm={handleNumPadConfirm}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
