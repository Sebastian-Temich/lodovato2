import { useMemo, useState } from 'react';
import { TruckInventory } from '@/components/driver/TruckInventory';
import { DeliveryList } from '@/components/driver/DeliveryList';
import { DeliveryDetail } from '@/components/driver/DeliveryDetail';
import { DriverReturnForm } from '@/components/driver/DriverReturnForm';
import { DeliveryMap } from '@/components/driver/DeliveryMap';
import { useTrasyKierowcow } from '@/hooks/useLogistics';
import { useDriversWithTrucks } from '@/hooks/useDrivers';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useIsMobile } from '@/hooks/use-mobile';
import { MapPin, RotateCcw } from 'lucide-react';

/** Wartość filtra „Kierowca” bez zawężenia (domyślna, ADR-040 pkt 6). */
const WSZYSCY = 'wszyscy';

export function LogisticsDriverRoute() {
  // W-86/K6 (ADR-040 pkt 6): trasy wszystkich kierowców dnia, filtr „Kierowca” domyślnie wszyscy.
  const { data: wszystkiePunkty = [], isLoading } = useTrasyKierowcow();
  const { data: kierowcy = [] } = useDriversWithTrucks();
  const [kierowcaFiltra, setKierowcaFiltra] = useState<string>(WSZYSCY);
  const [activePointId, setActivePointId] = useState<string | null>(null);
  const [view, setView] = useState<'route' | 'returns'>('route');
  const isMobile = useIsMobile();

  // Opcje filtra: kierowcy z autem (lista_kierowcow, jeden wpis na konto) i kierowcy tras dnia spoza tej
  // listy (nazwa „Kierowca”, jak w useDriversWithTrucks), alfabetycznie.
  const opcjeKierowcow = useMemo(() => {
    const nazwy = new Map<string, string>();
    for (const k of kierowcy) if (!nazwy.has(k.userId)) nazwy.set(k.userId, k.name);
    for (const p of wszystkiePunkty) if (!nazwy.has(p.driverId)) nazwy.set(p.driverId, 'Kierowca');
    return [...nazwy]
      .map(([id, nazwa]) => ({ id, nazwa }))
      .sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'));
  }, [kierowcy, wszystkiePunkty]);

  const deliveryPoints = useMemo(
    () => (kierowcaFiltra === WSZYSCY ? wszystkiePunkty : wszystkiePunkty.filter((p) => p.driverId === kierowcaFiltra)),
    [wszystkiePunkty, kierowcaFiltra],
  );

  const activePoint = wszystkiePunkty.find((p) => p.id === activePointId);

  const handleStartDelivery = (pointId: string) => {
    setActivePointId(pointId);
  };

  const handleBack = () => {
    setActivePointId(null);
  };

  // W-80: mapa trasy dnia z miejscem punktu z lokalizacji (bez wyszukiwania adresów); telefon: mapa nad
  // listą, 240 px (karta W-80, „Przypadki brzegowe”).
  const mapSection = isLoading ? (
    <Skeleton className="h-[240px] md:h-full md:min-h-[500px] w-full rounded-xl" />
  ) : (
    // Klucz filtra: zmiana kierowcy odtwarza mapę, bo pinezki Leaflet nie aktualizują tytułu („Punkt N”)
    // po zmianie numeru (react-leaflet Marker, title tylko przy utworzeniu) i widok dopasowuje się od nowa.
    <DeliveryMap
      key={kierowcaFiltra}
      deliveryPoints={deliveryPoints}
      onSelectPoint={handleStartDelivery}
      className={isMobile ? 'h-[240px]' : 'h-[500px]'}
    />
  );

  const listSection = (
    <>
      <TruckInventory />
      {/* W-86/K6: filtr „Kierowca” (Select v2) nad listą tras. */}
      <div className="space-y-1.5">
        <label id="trasy-filtr-kierowca" className="block text-sm font-medium">
          Kierowca
        </label>
        <Select value={kierowcaFiltra} onValueChange={setKierowcaFiltra}>
          <SelectTrigger aria-labelledby="trasy-filtr-kierowca">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={WSZYSCY}>Wszyscy kierowcy</SelectItem>
            {opcjeKierowcow.map((k) => (
              <SelectItem key={k.id} value={k.id}>
                {k.nazwa}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-3">
          Punkty Dostawy ({deliveryPoints.filter((p) => p.status === 'pending').length} pozostało)
        </h2>
        {deliveryPoints.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">Brak dostaw na dziś</p>
        ) : (
          <DeliveryList
            deliveryPoints={deliveryPoints}
            onStartDelivery={handleStartDelivery}
          />
        )}
      </div>
    </>
  );

  return (
    <div className="space-y-4">
      {/* View toggle — Route & Returns */}
      {!activePoint && (
        <div className="flex gap-2">
          <button
            onClick={() => setView('route')}
            className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold uppercase tracking-wide transition-colors ${
              view === 'route'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            <MapPin className="w-4 h-4" />
            Trasa
          </button>
          <button
            onClick={() => setView('returns')}
            className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold uppercase tracking-wide transition-colors ${
              view === 'returns'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            Zwroty
          </button>
        </div>
      )}

      {view === 'returns' && !activePoint ? (
        <DriverReturnForm />
      ) : activePoint ? (
        // W-85/K7 (ADR-039 pkt 7): przystanek bez potwierdzenia dostawy; potwierdza odbiorca.
        <DeliveryDetail point={activePoint} onBack={handleBack} />
      ) : (
        <div className="md:grid md:grid-cols-2 md:gap-6 space-y-4 md:space-y-0">
          {isMobile ? (
            <>
              {mapSection}
              <div className="space-y-4">{listSection}</div>
            </>
          ) : (
            <>
              <div className="space-y-4">{listSection}</div>
              <div className="sticky top-24 self-start">{mapSection}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
