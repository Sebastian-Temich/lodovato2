import { useState, useMemo, useEffect, useRef } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Loader2, Save, AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DuzyLicznik } from '@/components/uklad/DuzyLicznik';
import { cn } from '@/lib/utils';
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
import { liczbaBrakow, odmiana } from '@/lib/odmiana';
import { zakresDniaWarszawa } from '@/lib/dataLokalna';
import { supabase } from '@/integrations/supabase/client';

// Inwentaryzacja krok po kroku v2 (W-67/K4; POSV2.jsx InventoryView, InvField, BigStepper): jeden krok
// na smak z listy (wstępnie wypełnionej ostatnią inwentaryzacją, smaki dodawane z listy jak dziś), a na
// końcu Podsumowanie z pustymi kuwetami, produktami suchymi, podglądem braków i zapisem. Stan, reguły
// braków, walidacja, komunikaty i zapis (useSubmitInventory) bez zmian względem dzisiejszego formularza.

interface InventoryFormProps {
  locationId: string;
  onBack: () => void;
}

interface RowState {
  top: number;
  bottom: number;
  freezer: number;
}

/** Najwięcej cyfr pól jak w dzisiejszej klawiaturze: gramy 5, szafa i puste kuwety 3, produkty suche 4. */
const CYFRY_GRAMY = 5;
const CYFRY_SUCHE = 4;
const MAKS_KUWET = 999;

/** Duże pole liczby (InvField z POSV2.jsx): tylko cyfry, najwyżej `maxCyfr`. */
function PoleLiczby({
  id,
  etykieta,
  jednostka,
  wartosc,
  maxCyfr,
  placeholder = '0',
  onZmiana,
}: {
  id: string;
  etykieta: string;
  jednostka?: string;
  wartosc: number | undefined;
  maxCyfr: number;
  placeholder?: string;
  onZmiana: (wartosc: number | undefined) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">
        {etykieta}
      </label>
      <div className="relative">
        <Input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          placeholder={placeholder}
          value={wartosc === undefined ? '' : String(wartosc)}
          onChange={(e) => {
            const cyfry = e.target.value.replace(/[^0-9]/g, '').slice(0, maxCyfr);
            onZmiana(cyfry === '' ? undefined : parseInt(cyfry, 10));
          }}
          className={cn('h-16 text-center text-[28px] font-black tabular-nums md:text-[28px]', jednostka && 'pr-10')}
        />
        {jednostka && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-bold text-muted-foreground"
          >
            {jednostka}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * W-75 B9 (E-009): czy punkt ma dzisiejsze (dzień polski) otwarte zapotrzebowanie, złożone albo przyjęte,
 * które zapis inwentaryzacji zastąpi (ten sam warunek co anulowanie w submit_pos_inventory_v2). Błąd
 * zapytania nie blokuje zapisu: wtedy `false` i komunikaty jak dotąd.
 */
async function czyDzisiejszeZapotrzebowanie(locationId: string): Promise<boolean> {
  const { od, do: doChwili } = zakresDniaWarszawa();
  const { data, error } = await supabase
    .from('pos_requests')
    .select('id')
    .eq('location_id', locationId)
    .in('status', ['submitted', 'accepted'])
    .gte('created_at', od)
    .lt('created_at', doChwili)
    .limit(1);
  if (error) return false;
  return (data?.length ?? 0) > 0;
}

/** Komunikat po zapisie inwentaryzacji (W-46 przebieg 3; W-75 B9, odpowiedź E-009 wariant A). */
function komunikatZapisu(z: { idempotent: boolean; maBraki: boolean; liczbaBrakow: number; zastepuje: boolean }): string {
  if (z.idempotent) return 'Ta inwentaryzacja była już zapisana. Dzisiejsze zapotrzebowanie bez zmian.';
  if (z.zastepuje) {
    return z.maBraki
      ? `Wykryto ${liczbaBrakow(z.liczbaBrakow)}. Poprzednie dzisiejsze zapotrzebowanie zastąpione nowym i wysłane do logistyki.`
      : 'Brak braków. Poprzednie dzisiejsze zapotrzebowanie anulowane.';
  }
  return z.maBraki
    ? `Wykryto ${liczbaBrakow(z.liczbaBrakow)} — zapotrzebowanie wysłane do logistyki.`
    : 'Brak braków — zapotrzebowanie nie zostało wygenerowane.';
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
  const wysylkaRef = useRef(false);
  const [wysylanie, ustawWysylanie] = useState(false);
  const zapisuje = wysylanie || submitInventory.isPending;

  // State: ordered list of flavor rows + dry values
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const [order, setOrder] = useState<string[]>([]);
  const [dryValues, setDryValues] = useState<Record<string, number>>({});
  const [emptyContainers, setEmptyContainers] = useState<number>(0);
  const [prefilled, setPrefilled] = useState(false);
  const [pendingFlavorId, setPendingFlavorId] = useState<string>('');
  // Krok: indeks smaku w `order`; order.length to Podsumowanie.
  const [krok, setKrok] = useState(0);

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
    if (lastValues.emptyContainers !== undefined) {
      setEmptyContainers(Number(lastValues.emptyContainers) || 0);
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
    // Nowy smak jest na końcu listy: przejście do jego kroku.
    setKrok(order.length);
    setPendingFlavorId('');
  };

  const removeFlavor = (flavorId: string) => {
    setRows((p) => {
      const next = { ...p };
      delete next[flavorId];
      return next;
    });
    setOrder((p) => p.filter((id) => id !== flavorId));
    // Po usunięciu krok wskazuje następny smak albo Podsumowanie.
    setKrok((k) => Math.max(0, Math.min(k, order.length - 1)));
  };

  const updateRowField = (flavorId: string, field: 'top' | 'bottom' | 'freezer', value: number) => {
    setRows((p) => ({
      ...p,
      [flavorId]: { ...(p[flavorId] || { top: 0, bottom: 0, freezer: 0 }), [field]: value },
    }));
  };

  const setDryValue = (dryProductId: string, value: number | undefined) => {
    setDryValues((p) => {
      const next = { ...p };
      if (value === undefined) delete next[dryProductId];
      else next[dryProductId] = value;
      return next;
    });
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
    if (wysylkaRef.current || submitInventory.isPending) return;

    if (emptyContainers < 0) {
      toast({ title: 'Błąd', description: 'Liczba pustych kuwet nie może być ujemna.', variant: 'destructive' });
      return;
    }

    if (order.length === 0) {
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
      // Krok pustego smaku, żeby go uzupełnić albo usunąć.
      setKrok(order.indexOf(empty));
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

    // Blokada od kliknięcia do końca zapisu, także w czasie sprawdzenia zapotrzebowania (review iter. 1):
    // ref dla kolejnych kliknięć przed ponownym renderem, stan dla przycisków i spinnera.
    wysylkaRef.current = true;
    ustawWysylanie(true);
    try {
      // Przed zapisem, bo zapis anuluje dzisiejsze otwarte zapotrzebowanie punktu (W-46 R4).
      const zastepuje = await czyDzisiejszeZapotrzebowanie(locationId);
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
        description: komunikatZapisu({
          idempotent: result.idempotent,
          maBraki: result.hasShortages,
          liczbaBrakow: shortages.length,
          zastepuje,
        }),
      });
      onBack();
    } catch (e) {
      toast({ title: 'Błąd', description: e instanceof Error ? e.message : String(e), variant: 'destructive' });
    } finally {
      wysylkaRef.current = false;
      ustawWysylanie(false);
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

  const liczbaKrokow = order.length + 1;
  const biezacyKrok = Math.min(krok, order.length);
  const podsumowanie = biezacyKrok === order.length;
  const biezacySmak = podsumowanie ? undefined : flavorMap.get(order[biezacyKrok]);
  const biezacyWiersz = podsumowanie ? undefined : rows[order[biezacyKrok]] || { top: 0, bottom: 0, freezer: 0 };

  const etykietaKroku = (i: number) => (i === order.length ? 'Podsumowanie' : flavorMap.get(order[i])?.name ?? '');

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={onBack} disabled={zapisuje}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="font-black text-xl text-brand-black uppercase">Inwentaryzacja</h2>
      </div>

      {/* Add flavor */}
      <Select value={pendingFlavorId} onValueChange={addFlavor}>
        <SelectTrigger className="h-12">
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

      {order.length === 0 && (
        <Card className="border-dashed border-2">
          <CardContent className="p-6 text-center text-muted-foreground text-sm">
            Wybierz smak z listy powyżej, aby dodać pozycję.
          </CardContent>
        </Card>
      )}

      {/* Postęp na telefonie: pasek kroków. */}
      <div aria-hidden="true" className="flex gap-1 md:hidden">
        {Array.from({ length: liczbaKrokow }, (_, i) => (
          <span key={i} className={cn('h-1.5 flex-1 rounded-full', i <= biezacyKrok ? 'bg-brand-black' : 'bg-border')} />
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-[260px_1fr] md:items-start lg:grid-cols-[300px_1fr]">
        {/* Kroki na tablecie: lista smaków z boku (POSV2.jsx InventoryView tablet). */}
        <nav aria-label="Kroki inwentaryzacji" className="hidden flex-col gap-0.5 rounded-2xl border-2 border-border bg-white p-2 md:flex">
          {Array.from({ length: liczbaKrokow }, (_, i) => {
            const smak = i < order.length ? flavorMap.get(order[i]) : undefined;
            return (
              <button
                key={i < order.length ? order[i] : 'podsumowanie'}
                type="button"
                aria-current={i === biezacyKrok ? 'step' : undefined}
                onClick={() => setKrok(i)}
                className={cn(
                  'flex min-h-14 items-center gap-3 rounded-xl px-3 text-left font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  i === biezacyKrok ? 'bg-brand-black text-white' : 'text-brand-black hover:bg-brand-peach/35',
                )}
              >
                {smak ? (
                  <span aria-hidden="true" className="h-6 w-6 shrink-0 rounded-lg border" style={{ backgroundColor: smak.color }} />
                ) : (
                  <Save aria-hidden="true" className="h-5 w-5 shrink-0" />
                )}
                <span className="flex-1 truncate">{etykietaKroku(i)}</span>
                {i < biezacyKrok && <Check aria-hidden="true" className="h-[18px] w-[18px] text-green-600" />}
              </button>
            );
          })}
        </nav>

        <section
          aria-label={podsumowanie ? 'Podsumowanie' : `Smak ${biezacyKrok + 1} z ${order.length}`}
          data-krok={podsumowanie ? 'podsumowanie' : order[biezacyKrok]}
          className="flex flex-col gap-5 rounded-2xl border-2 border-border bg-white p-4 md:p-6"
        >
          {biezacySmak && biezacyWiersz && (
            <>
              <div className="flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="h-14 w-14 shrink-0 rounded-2xl border"
                  style={{ backgroundColor: biezacySmak.color }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">
                    Smak {biezacyKrok + 1} z {order.length}
                  </p>
                  <h3 className="truncate text-2xl font-black uppercase">{biezacySmak.name}</h3>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-12 w-12 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => removeFlavor(biezacySmak.id)}
                  aria-label={`Usuń ${biezacySmak.name}`}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <PoleLiczby
                  id={`inw-gora-${biezacySmak.id}`}
                  etykieta="Witryna góra"
                  jednostka="g"
                  wartosc={biezacyWiersz.top}
                  maxCyfr={CYFRY_GRAMY}
                  onZmiana={(v) => updateRowField(biezacySmak.id, 'top', v ?? 0)}
                />
                <PoleLiczby
                  id={`inw-dol-${biezacySmak.id}`}
                  etykieta="Witryna dół"
                  jednostka="g"
                  wartosc={biezacyWiersz.bottom}
                  maxCyfr={CYFRY_GRAMY}
                  onZmiana={(v) => updateRowField(biezacySmak.id, 'bottom', v ?? 0)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[.05em] text-muted-foreground">
                  Szafa (kuwety)
                </span>
                <div className="flex justify-center rounded-2xl border-2 border-border p-2.5">
                  <DuzyLicznik
                    etykieta={`${biezacySmak.name} — szafa (kuwety)`}
                    wartosc={biezacyWiersz.freezer}
                    max={MAKS_KUWET}
                    onZmiana={(v) => updateRowField(biezacySmak.id, 'freezer', v)}
                  />
                </div>
              </div>
            </>
          )}

          {podsumowanie && (
            <>
              <h3 className="text-2xl font-black uppercase">Podsumowanie</h3>

              {/* Empty containers */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-sm">Puste kuwety</p>
                  <p className="text-[11px] text-muted-foreground">Do zabrania przez logistykę</p>
                </div>
                <DuzyLicznik
                  etykieta="Puste kuwety (szt)"
                  wartosc={emptyContainers}
                  max={MAKS_KUWET}
                  onZmiana={setEmptyContainers}
                />
              </div>

              {dryProducts.length > 0 && (
                <div className="flex flex-col gap-3 border-t border-border pt-4">
                  <h4 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">📦 Produkty suche</h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {dryProducts.map((dp) => {
                      const perPosOpt = dryOptimal.find((d) => d.dry_product_id === dp.id);
                      const optimal = perPosOpt?.optimal_qty ?? dp.optimal_qty;
                      return (
                        <div key={`dry-${dp.id}`} data-produkt-suchy={dp.id} className="flex flex-col gap-1">
                          <PoleLiczby
                            id={`inw-suchy-${dp.id}`}
                            etykieta={dp.name}
                            wartosc={dryValues[dp.id]}
                            maxCyfr={CYFRY_SUCHE}
                            placeholder="Podaj"
                            onZmiana={(v) => setDryValue(dp.id, v)}
                          />
                          <p className="text-xs text-muted-foreground">Optymalnie: {optimal}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Shortage Preview */}
              {shortages.length > 0 && (
                <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                  <p className="font-bold text-sm text-orange-800 mb-2 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    {`${shortages.length} ${odmiana(shortages.length, ['brak wykryty', 'braki wykryte', 'braków wykrytych'])}`}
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
            </>
          )}
        </section>
      </div>

      {/* Wstecz i Dalej, na Podsumowaniu zapis (POSV2.jsx: dolny pasek kroków). */}
      <div className="flex gap-2.5">
        <Button
          variant="outline"
          size="lg"
          className="h-14 flex-1"
          disabled={biezacyKrok === 0 || zapisuje}
          onClick={() => setKrok(biezacyKrok - 1)}
        >
          <ChevronLeft className="w-5 h-5 mr-1" />
          Wstecz
        </Button>
        {podsumowanie ? (
          <Button
            size="lg"
            className="h-14 flex-[2] text-lg font-black uppercase"
            disabled={zapisuje}
            onClick={handleSubmit}
          >
            {zapisuje ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Save className="w-5 h-5 mr-2" />}
            Zapisz inwentaryzację
          </Button>
        ) : (
          <Button size="lg" className="h-14 flex-[2] text-lg font-bold" onClick={() => setKrok(biezacyKrok + 1)}>
            Dalej
            <ChevronRight className="w-5 h-5 ml-1" />
          </Button>
        )}
      </div>
    </div>
  );
}
