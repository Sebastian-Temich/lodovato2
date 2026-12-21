import { useState, useEffect, useMemo, useRef } from 'react';
import { Loader2, CheckCircle, Truck, Check, Clock, User } from 'lucide-react';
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
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useDriversWithTrucks } from '@/hooks/useDrivers';
import { toast } from 'sonner';
import {
  useAcceptedOrders,
  usePOSOrders,
  useUpdateOrderStatus,
  useDispatchToVehicle,
  useFreezerStockByBatch,
  useLogisticsTruckId,
  useAssignToDriver,
  useZamowieniaWTrasie,
  useZapotrzebowaniaDoZaladunku,
  useMiejscaOdbiorcow,
  useZamowieniaDostarczone,
  czyWOknieDostarczonych,
  pelneDobyOd,
  DOBY_DO_ZNACZNIKA,
  type AcceptedOrder,
  type MiejsceOdbiorcy,
  type ZamowienieDostarczone,
} from '@/hooks/useLogistics';
import { STREFA_POLSKA } from '@/lib/dataLokalna';
import { MapkaPunktu } from '@/components/driver/DeliveryMap';
import { MapPin } from 'lucide-react';
import { AssignDriverModal } from './AssignDriverModal';
import { POSOrderResolver } from './POSOrderResolver';
import { useRipeningFlavors } from '@/hooks/useRipeningFlavors';
import { useDryProducts } from '@/hooks/useDryStorage';
import { supabase } from '@/integrations/supabase/client';
import { POSContainersSummary } from '@/components/pos/POSContainersSummary';
import { usePOSLocationSummary } from '@/hooks/usePOSSummary';
import { Box } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { numerZamowienia } from '@/lib/numerZamowienia';

/**
 * Kolumny kompletacji według statusu (W-65/K2; LogisticsV2.jsx Board): zamówienie z dzisiejszych hooków
 * trafia do kolumny swojego statusu, a przycisk kafelka przesuwa je tymi samymi krokami co dziś.
 * Etykieta kolumny zastępuje dzisiejszy znacznik statusu na kafelku.
 */
const KOLUMNY_KOMPLETACJI = [
  { status: 'submitted', etykieta: 'Do przyjęcia', kropka: 'bg-status-amber' },
  { status: 'accepted', etykieta: 'Do spakowania', kropka: 'bg-status-blue' },
  { status: 'ready_for_dispatch', etykieta: 'Do załadunku', kropka: 'bg-status-indigo' },
  { status: 'in_route', etykieta: 'W trasie', kropka: 'bg-status-violet' },
] as const;

/** Piąta kolumna (W-87): dostawy potwierdzone przez odbiorcę; zielony token sukcesu (Z7). */
const KOLUMNA_DOSTARCZONE = { status: 'delivered', etykieta: 'Dostarczone', kropka: 'bg-status-green' } as const;

/** „DD.MM GG:MM” w czasie polskim (W-87 przebieg 3). */
function dataGodzinaPotwierdzenia(iso: string): string {
  const czesci = new Intl.DateTimeFormat('pl-PL', {
    timeZone: STREFA_POLSKA,
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const cz = (typ: Intl.DateTimeFormatPartTypes) => czesci.find((c) => c.type === typ)?.value ?? '';
  return `${cz('day')}.${cz('month')} ${cz('hour')}:${cz('minute')}`;
}

/** Nagłówek kolumny tablicy: kropka koloru, nazwa i licznik (kanban v2). */
function NaglowekKolumny({ id, etykieta, kropka, liczba }: { id: string; etykieta: string; kropka: string; liczba: number }) {
  return (
    <div className="flex items-center gap-2 px-1 py-0.5">
      <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${kropka}`} />
      <h2 id={id} className="text-[11px] font-bold uppercase tracking-[.05em] text-brand-black">
        {etykieta}
      </h2>
      <span data-testid="liczba-kolumny" className="ml-auto text-sm font-black tabular-nums">
        {liczba}
      </span>
    </div>
  );
}

/** Klasy kolumny tablicy (wspólne dla pięciu kolumn); snap-start: przyciąganie na telefonie (W-90). */
const KLASY_KOLUMNY = 'flex min-h-[200px] min-w-0 snap-start flex-col gap-2.5 rounded-xl bg-muted p-2.5';

/**
 * Klucz odbiorcy zlecenia w mapie useMiejscaOdbiorcow (W-80/K6): punkt sprzedaży po `location_id`, klient
 * B2B po `client_id` (jego najstarsza lokalizacja b2b albo b2b_virtual, jak przy przypisaniu kierowcy).
 */
function kluczOdbiorcy(zlecenie: AcceptedOrder): string | null {
  if (zlecenie.source === 'pos') return zlecenie.location_id ? `pos:${zlecenie.location_id}` : null;
  return `b2b:${zlecenie.client_id}`;
}

const CLASSIC_LABELS: Record<string, string> = {
  cream: 'Śmietanka',
  chocolate: 'Czekolada',
  strawberry: 'Truskawka',
};

/**
 * Nazwy aktywnych produktów suchych po identyfikatorze (W-88/K4, R3; wzór ShortageView.tsx) albo `null`,
 * dopóki katalog się wczytuje.
 */
type NazwyProduktowSuchych = Map<string, string> | null;

/** Napis braku na karcie punktu: nazwa zamiast identyfikatora (W-88 R3). */
function nazwaBraku(item: { shortage_type: string; reference_key: string }, nazwySuchych: NazwyProduktowSuchych): string {
  if (item.shortage_type === 'classic') return CLASSIC_LABELS[item.reference_key] || item.reference_key;
  // Kategoria: reference_key to nazwa kategorii (np. „Owocowe”).
  if (item.shortage_type !== 'dry') return item.reference_key;
  // Produkt suchy: reference_key to identyfikator dry_products; brak w katalogu aktywnych = usunięty.
  if (!nazwySuchych) return '…';
  return nazwySuchych.get(item.reference_key) ?? 'Produkt usunięty';
}

export function LogisticsPickingQueue() {
  const { data: b2bOrders = [], isLoading: b2bLoading } = useAcceptedOrders();
  const { data: posOrders = [], isLoading: posLoading } = usePOSOrders();
  // W-72: kolumna „W trasie” z osobnego zapytania; hooki wyżej liczą też Pulpit i zostają bez zmian.
  const { data: wTrasie = [], isLoading: wTrasieLoading } = useZamowieniaWTrasie();
  // Ł3 (#171): zapotrzebowania skompletowane na auto bez trasy, w „Do załadunku”; osobne zapytanie jak wyżej.
  const { data: posDoZaladunku = [], isLoading: posDoZaladunkuLoading } = useZapotrzebowaniaDoZaladunku();
  // W-87: piąta kolumna „Dostarczone” z osobnego zapytania (potwierdzenia odbiorców z ostatnich 7 dób).
  const { data: dostarczoneDane = [], isLoading: dostarczoneLoading } = useZamowieniaDostarczone();
  const { data: truckId } = useLogisticsTruckId();
  const { data: freezerStock = [] } = useFreezerStockByBatch();
  const { data: ripeningInfo = {} } = useRipeningFlavors();
  // W-88/K4: nazwy produktów suchych do braków punktu (wzór ShortageView.tsx, ten sam klucz zapytania).
  const { data: produktySuche } = useDryProducts();
  const nazwySuchych = useMemo<NazwyProduktowSuchych>(
    () => (produktySuche ? new Map(produktySuche.map((p) => [p.id, p.name])) : null),
    [produktySuche],
  );
  const updateStatus = useUpdateOrderStatus();
  const dispatch = useDispatchToVehicle();
  const assignToDriver = useAssignToDriver();

  const [assignOrder, setAssignOrder] = useState<AcceptedOrder | null>(null);
  // W-85/K1: zamówienie B2B w oknie „Załaduj” z wyborem kierowcy.
  const [zaladunek, setZaladunek] = useState<AcceptedOrder | null>(null);
  const [resolveOrder, setResolveOrder] = useState<AcceptedOrder | null>(null);
  const [ripeningConfirm, setRipeningConfirm] = useState<{ order: AcceptedOrder; flavors: string[] } | null>(null);
  const [logisticsUserId, setLogisticsUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setLogisticsUserId(data.user?.id ?? null));
  }, []);

  const dotychczasowe = [...b2bOrders, ...posOrders, ...posDoZaladunku];
  const allOrders = [
    ...dotychczasowe,
    ...wTrasie.filter((w) => !dotychczasowe.some((o) => o.id === w.id && o.source === w.source)),
  ];
  const isLoading = b2bLoading || posLoading || wTrasieLoading || posDoZaladunkuLoading || dostarczoneLoading;
  // W-87 R2: okno 7 × 24 h liczone też przy renderze, gdy tablica jest otwarta dłużej niż odświeżanie.
  // „Sukces”: od najnowszego potwierdzenia.
  const dostarczone = dostarczoneDane
    .filter((d) => czyWOknieDostarczonych(d.potwierdzono))
    .sort((a, b) => new Date(b.potwierdzono).getTime() - new Date(a.potwierdzono).getTime());
  // W-80/K6 (Z5): miejsce odbiorcy zlecenia z lokalizacji, do mapki „Pokaż na mapie”.
  const { data: miejscaOdbiorcow } = useMiejscaOdbiorcow(allOrders);
  const odbiorcaZlecenia = (order: AcceptedOrder): MiejsceOdbiorcy | undefined => {
    const klucz = kluczOdbiorcy(order);
    return klucz ? miejscaOdbiorcow?.get(klucz) : undefined;
  };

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

  /**
   * „Załaduj” zamówienie B2B (W-85 R7, K1): po sprawdzeniu stanu mroźni otwiera okno z wyborem kierowcy;
   * towar z mroźni trafia od razu na auto wybranego kierowcy (zaladuj_z_kierowca), więc logistyk nie
   * potrzebuje własnego auta.
   */
  const handleDispatchB2B = (order: AcceptedOrder) => {
    // Weryfikacja dostępności przed załadunkiem (B2B = only FULL batches)
    for (const item of order.items) {
      const available = freezerStock
        .filter(b => b.flavor_id === item.flavor_id && b.batch_type !== 'leftover')
        .reduce((sum, b) => sum + b.current_qty, 0);

      if (item.quantity > available) {
        toast.error(`Brak wystarczającego stanu dla ${item.flavor_name}. Brakuje ${item.quantity - available} szt. (Dostępne: ${available})`);
        return;
      }
    }
    setZaladunek(order);
  };

  const handleZaladuj = async (order: AcceptedOrder, driverId: string) => {
    await dispatch.mutateAsync({ orderId: order.id, driverId });
    toast.success('Towar załadowany na auto kierowcy');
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
      {/*
        Pięć kolumn zawsze w jednym rzędzie (W-90, ADR-042 pkt 2; zastępuje układ 3 + 2): kontener
        „Tablica zamówień” przewija się w bok (nagłówek strony i menu zostają na miejscu, R3) i przyjmuje
        fokus, więc strzałki przewijają go z klawiatury. Od md kolumny minmax(280px, 1fr): równe, nigdy
        węższe niż 280 px (W-88: „Przyjmij zamówienie” bez łamania słowa), na szerokim ekranie rozciągnięte.
        Poniżej md kolumna ma 85% szerokości okna (widać początek następnej) i przyciąga się do krawędzi.
      */}
      <div
        role="region"
        aria-label="Tablica zamówień"
        tabIndex={0}
        className="snap-x snap-mandatory overflow-x-auto rounded-xl pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:snap-none"
      >
        <div className="grid auto-cols-[85vw] grid-flow-col gap-3 md:auto-cols-[minmax(280px,1fr)]">
          {KOLUMNY_KOMPLETACJI.map((kolumna) => {
            const zamowienia = allOrders.filter((o) => o.status === kolumna.status);
            const idNaglowka = `kolumna-${kolumna.status}`;
            return (
              <section key={kolumna.status} aria-labelledby={idNaglowka} className={KLASY_KOLUMNY}>
                <NaglowekKolumny id={idNaglowka} etykieta={kolumna.etykieta} kropka={kolumna.kropka} liczba={zamowienia.length} />
                {zamowienia.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">Brak zamówień</p>
                ) : (
                  zamowienia.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      odbiorca={odbiorcaZlecenia(order)}
                      ripeningInfo={ripeningInfo}
                      nazwySuchych={nazwySuchych}
                      onAccept={handleAccept}
                      onMarkReady={handleMarkReady}
                      onDispatch={handleDispatch}
                      onAssignDriver={setAssignOrder}
                      isUpdating={updateStatus.isPending}
                      isDispatching={dispatch.isPending}
                      isAssigning={assignToDriver.isPending}
                    />
                  ))
                )}
              </section>
            );
          })}
          <section aria-labelledby={`kolumna-${KOLUMNA_DOSTARCZONE.status}`} className={KLASY_KOLUMNY}>
            <NaglowekKolumny
              id={`kolumna-${KOLUMNA_DOSTARCZONE.status}`}
              etykieta={KOLUMNA_DOSTARCZONE.etykieta}
              kropka={KOLUMNA_DOSTARCZONE.kropka}
              liczba={dostarczone.length}
            />
            {dostarczone.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">Brak dostarczonych z ostatnich 7 dni</p>
            ) : (
              dostarczone.map((dostawa) => <KartaDostarczona key={dostawa.id} dostawa={dostawa} />)
            )}
          </section>
        </div>
      </div>

      {/* Okno montowane tylko przy otwarciu: lista kierowców pobiera się dopiero wtedy. */}
      {zaladunek && (
        <OknoZaladunku
          order={zaladunek}
          onClose={() => setZaladunek(null)}
          onZaladuj={handleZaladuj}
        />
      )}

      {/* Zapotrzebowanie punktu: przydział kierowcy po kompletacji (przypisz_trase z autem kierowcy, N16). */}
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
  odbiorca,
  ripeningInfo = {},
  nazwySuchych,
  onAccept,
  onMarkReady,
  onDispatch,
  onAssignDriver,
  isUpdating,
  isDispatching,
  isAssigning,
}: {
  order: AcceptedOrder;
  /** Odbiorca z miejscem na mapie (W-80/K6); bez miejsca brak „Pokaż na mapie” (Z5). */
  odbiorca?: MiejsceOdbiorcy;
  ripeningInfo?: Record<string, { hasRipening: boolean }>;
  /** Nazwy produktów suchych do braków punktu (W-88/K4); `null` w trakcie wczytywania. */
  nazwySuchych: NazwyProduktowSuchych;
  onAccept: (order: AcceptedOrder) => void;
  onMarkReady: (order: AcceptedOrder) => void;
  onDispatch: (order: AcceptedOrder) => void;
  onAssignDriver: (order: AcceptedOrder) => void;
  isUpdating: boolean;
  isDispatching: boolean;
  isAssigning: boolean;
}) {
  const isSubmitted = order.status === 'submitted';
  const isAccepted = order.status === 'accepted';
  const isReadyForDispatch = order.status === 'ready_for_dispatch';
  const isInRoute = order.status === 'in_route';
  const isPOS = order.source === 'pos';
  const liczbaPozycji = isPOS && order.shortageItems ? order.shortageItems.length : order.items.length;
  const [mapaOtwarta, setMapaOtwarta] = useState(false);
  const idMapki = `mapka-${order.source}-${order.id}`;
  const dobyCzekania = isInRoute && order.zaladowano ? pelneDobyOd(order.zaladowano) : null;

  return (
    <Card className="border-2 bg-white">
      <CardHeader className="space-y-1 p-3.5 pb-2">
        <div className="flex items-center justify-between gap-2">
          {/* W-90/K3 (decyzja orkiestratora 2026-12-21): tytuł zawija się zamiast ucinać. */}
          <CardTitle className="min-w-0 break-words text-sm font-bold">{order.client_name}</CardTitle>
          <Badge
            variant={order.source === 'b2b' ? 'default' : 'secondary'}
            className="shrink-0 text-[10px] px-1.5 py-0"
          >
            {order.source === 'b2b' ? 'B2B' : 'POS'}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {/* W-61, W-65/K2: numer zamówienia B2B; bez numeru (stara baza) skrót identyfikatora. */}
          {!isPOS && (
            <span className="font-mono break-all">{numerZamowienia(order, 'koniec4', { przedSkrotem: '#' })}</span>
          )}
          {order.delivery_date && <span className="tabular-nums">{order.delivery_date}</span>}
        </div>
        {/* W-72 „Sukces”: kafelek w drodze z kierowcą (po przydziale trasy) i liczbą pozycji, bez akcji. */}
        {isInRoute && (
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {order.kierowca && <span className="min-w-0 truncate">Kierowca: {order.kierowca}</span>}
            <span className="tabular-nums">Pozycje: {liczbaPozycji}</span>
          </div>
        )}
        {/* W-87 R5: od 2 pełnych dób od załadunku bez potwierdzenia odbiorcy; liczba dni rośnie. */}
        {isInRoute && dobyCzekania !== null && dobyCzekania >= DOBY_DO_ZNACZNIKA && (
          <p className="flex items-center gap-1 rounded-md border border-status-amber-300 bg-status-amber-50 px-2 py-1 text-xs font-bold text-status-amber-800">
            <Clock aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            Czeka na potwierdzenie odbiorcy od {dobyCzekania} dni
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-3 p-3.5 pt-0">
        {isPOS && order.location_id && (
          <>
            <POSContainersSummary locationId={order.location_id} compact />
            <EmptyContainersBadge locationId={order.location_id} />
          </>
        )}
        <div className="space-y-1">
          {isPOS && order.shortageItems ? (
            order.shortageItems.map(item => {
              const label = nazwaBraku(item, nazwySuchych);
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

        <div className="flex flex-col gap-2">
          {isSubmitted && (
            <Button
              size="lg"
              className="h-11 w-full px-3 font-bold"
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
                  className="h-11 w-full px-3 font-bold"
                  onClick={() => onMarkReady(order)}
                  disabled={isUpdating}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Spakowane
                </Button>
              )}
              <Button
                size="lg"
                className="h-11 w-full px-3 font-bold"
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
              className="h-11 w-full px-3 font-bold"
              onClick={() => onDispatch(order)}
              disabled={isDispatching}
            >
              {isDispatching ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Truck className="w-4 h-4 mr-2" />}
              Załaduj na auto
            </Button>
          )}
          {/* Ł3 (#171): towar punktu już na aucie logistyka; to samo okno przydziału co po kompletacji. */}
          {isReadyForDispatch && isPOS && (
            <Button
              size="lg"
              className="h-11 w-full px-3 font-bold"
              onClick={() => onAssignDriver(order)}
              disabled={isAssigning}
            >
              {isAssigning ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <User className="w-4 h-4 mr-2" />}
              Przypisz kierowcę
            </Button>
          )}
        </div>

        {/* W-80/K6 (Z5): mapka punktu odbiorcy, domyślnie zwinięta, tylko gdy odbiorca ma miejsce. */}
        {odbiorca && (
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 w-full gap-1 text-xs"
              aria-expanded={mapaOtwarta}
              aria-controls={idMapki}
              onClick={() => setMapaOtwarta((o) => !o)}
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Pokaż na mapie
            </Button>
            {mapaOtwarta && (
              <div id={idMapki}>
                <MapkaPunktu nazwa={odbiorca.nazwa} adres={odbiorca.adres} miejsce={odbiorca.miejsce} />
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Karta kolumny „Dostarczone” (W-87 przebieg 3, R4): odbiorca, numer zamówienia B2B, pozycje dostawy i
 * „Potwierdzono DD.MM GG:MM”; bez przycisków.
 */
function KartaDostarczona({ dostawa }: { dostawa: ZamowienieDostarczone }) {
  return (
    <Card className="border-2 bg-white">
      <CardHeader className="space-y-1 p-3.5 pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="min-w-0 break-words text-sm font-bold">{dostawa.odbiorca}</CardTitle>
          <Badge
            variant={dostawa.source === 'b2b' ? 'default' : 'secondary'}
            className="shrink-0 text-[10px] px-1.5 py-0"
          >
            {dostawa.source === 'b2b' ? 'B2B' : 'POS'}
          </Badge>
        </div>
        {dostawa.source === 'b2b' && dostawa.zamowienieId && (
          <span className="block font-mono text-xs text-muted-foreground break-all">
            {numerZamowienia({ id: dostawa.zamowienieId, order_number: dostawa.order_number }, 'koniec4', { przedSkrotem: '#' })}
          </span>
        )}
        {/* Ciemna zieleń: token status-green na białym tle nie ma kontrastu 4,5:1 (kropka kolumny go ma). */}
        <p className="flex items-center gap-1 text-xs font-bold text-green-800">
          <CheckCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          <span>Potwierdzono {dataGodzinaPotwierdzenia(dostawa.potwierdzono)}</span>
        </p>
      </CardHeader>
      <CardContent className="space-y-1 p-3.5 pt-0">
        {dostawa.pozycje.map((pozycja) => (
          <div key={pozycja.id} className="flex justify-between text-sm">
            <span>{pozycja.flavor_name}</span>
            <span className="font-bold">{pozycja.quantity} szt.</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/** Komunikat błędu bazy bez technicznego przedrostka („NOT_AUTHORIZED:…”). */
function komunikatBledu(err: unknown): string {
  const tekst = (err as { message?: unknown } | null)?.message;
  return typeof tekst === 'string' && tekst ? tekst.replace(/^NOT_AUTHORIZED:/, '') : 'Spróbuj ponownie.';
}

/**
 * Okno „Załaduj” zamówienia B2B (W-85 R7, K1; ADR-039 pkt 2, 7; styl AssignDriverModal): pozycje
 * zamówienia i wybór kierowcy z listy kierowców z autem (lista_kierowcow). Bez wyboru zatwierdzenie jest
 * zablokowane z „Wybierz kierowcę.”; w trakcie zapisu przyciski są zablokowane, a błąd bazy zostaje w oknie.
 */
function OknoZaladunku({
  order,
  onClose,
  onZaladuj,
}: {
  order: AcceptedOrder;
  onClose: () => void;
  onZaladuj: (order: AcceptedOrder, driverId: string) => Promise<void>;
}) {
  const { data: kierowcy = [], isLoading: kierowcyLaduja } = useDriversWithTrucks();
  const [kierowca, setKierowca] = useState('');
  const [brakKierowcy, setBrakKierowcy] = useState(false);
  const [blad, setBlad] = useState<string | null>(null);
  const [trwa, setTrwa] = useState(false);
  // Ref, bo drugie kliknięcie może przyjść przed renderem z `trwa`.
  const trwaRef = useRef(false);

  const zatwierdz = async () => {
    if (trwaRef.current) return;
    if (!kierowca) {
      setBrakKierowcy(true);
      return;
    }
    trwaRef.current = true;
    setTrwa(true);
    setBlad(null);
    try {
      await onZaladuj(order, kierowca);
      onClose();
    } catch (err) {
      setBlad(`Nie udało się załadować: ${komunikatBledu(err)}`);
    } finally {
      trwaRef.current = false;
      setTrwa(false);
    }
  };

  return (
    <Dialog open onOpenChange={(otwarte) => !otwarte && !trwaRef.current && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Załaduj na auto</DialogTitle>
          <DialogDescription>Wybierz kierowcę, który dowiezie zamówienie. Towar trafi na jego auto.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm font-medium">
            Klient: <span className="font-bold">{order.client_name}</span>
            {' · '}
            <span className="font-mono">{numerZamowienia(order, 'koniec4', { przedSkrotem: '#' })}</span>
          </p>

          <ul className="space-y-1">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between rounded border px-3 py-1.5 text-sm">
                <span>{item.flavor_name}</span>
                <span className="font-bold">{item.quantity} szt.</span>
              </li>
            ))}
          </ul>

          <div className="space-y-1">
            <label id="zaladunek-kierowca" className="block text-sm font-medium">
              Kierowca
            </label>
            <Select
              value={kierowca}
              onValueChange={(wartosc) => {
                setKierowca(wartosc);
                setBrakKierowcy(false);
              }}
              disabled={trwa}
            >
              <SelectTrigger
                aria-labelledby="zaladunek-kierowca"
                aria-invalid={brakKierowcy}
                aria-describedby={brakKierowcy ? 'zaladunek-kierowca-blad' : undefined}
              >
                <SelectValue placeholder={kierowcyLaduja ? 'Wczytywanie kierowców…' : 'Wybierz kierowcę...'} />
              </SelectTrigger>
              <SelectContent>
                {kierowcy.map((k) => (
                  <SelectItem key={`${k.userId}-${k.truckId}`} value={k.userId}>
                    {k.name} — {k.truckName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {brakKierowcy && (
              <p id="zaladunek-kierowca-blad" role="alert" className="text-sm font-medium text-destructive">
                Wybierz kierowcę.
              </p>
            )}
          </div>

          {blad && (
            <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {blad}
            </p>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={onClose} disabled={trwa}>
            Anuluj
          </Button>
          <Button onClick={() => void zatwierdz()} disabled={trwa} aria-busy={trwa} className="gap-1">
            {trwa ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Truck aria-hidden="true" className="h-4 w-4" />}
            Załaduj
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
