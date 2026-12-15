import { useEffect } from 'react';
import { Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Navigation } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { odmiana, type FormyLiczby } from '@/lib/odmiana';
import { MapaOSM, ikonaDomyslna, ikonaNumerowana, miejsceZKolumn, type Miejsce } from '@/components/mapa';

// Mapa trasy dnia i mapka punktu (W-80; ADR-035 pkt 2, ADR-036 pkt 2–5): wspólny moduł mapy
// (kafelki OSM z atrybucją, ikony z bundla), miejsce punktu podane przez hook (lokalizacja odbiorcy, bez
// niej delivery_points.lat/lng). Wyświetlenie mapy nigdy nie wyszukuje adresów (W-80 R4).

/** Przybliżenie mapy z jednym punktem (karta W-80, „Przypadki brzegowe”). */
export const PRZYBLIZENIE_PUNKTU = 15;
const PRZYBLIZENIE_TRASY = 12;

export const BRAK_LOKALIZACJI_NA_MAPIE = 'Brak lokalizacji na mapie';
const ZADEN_PUNKT_NA_MAPIE = 'Żaden punkt trasy nie ma lokalizacji na mapie. Nawigacja działa po adresie.';
const PUNKT: FormyLiczby = ['punkt', 'punkty', 'punktów'];

/**
 * Link „Nawiguj” (W-80 R2, ADR-036 pkt 5): Google Maps z trasą do współrzędnych punktu (6 miejsc po
 * przecinku), bez nich do zakodowanego adresu. Bez klucza Google.
 */
export function linkNawigacji(miejsce: Miejsce | null, adres: string): string {
  const cel = miejsce ? `${miejsce.lat.toFixed(6)},${miejsce.lng.toFixed(6)}` : encodeURIComponent(adres);
  return `https://www.google.com/maps/dir/?api=1&destination=${cel}`;
}

interface LinkNawigujProps {
  nazwa: string;
  adres: string;
  miejsce: Miejsce | null;
  className?: string;
}

/** „Nawiguj” jako link w nowej karcie (na telefonie otwiera aplikację Google Maps), karta W-80 „Dostępność”. */
export function LinkNawiguj({ nazwa, adres, miejsce, className }: LinkNawigujProps) {
  return (
    <a
      href={linkNawigacji(miejsce, adres)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Nawiguj do: ${nazwa} (otwiera Google Maps)`}
      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8 gap-1 text-xs', className)}
    >
      <Navigation className="h-3 w-3" aria-hidden="true" />
      Nawiguj
    </a>
  );
}

/** Punkt trasy na mapie: wspólny kształt dla „Trasy” (DeliveryPoint) i „Auto” (LogisticsDelivery). */
export interface PunktMapy {
  id: string;
  name: string;
  address: string;
  status: string;
  lat?: number | null;
  lng?: number | null;
  items?: { id: string; flavorName: string; quantity: number }[];
}

/** Dopasowanie widoku do wszystkich pinezek (kilka punktów); jeden punkt ma środek i przybliżenie 15. */
function DopasujDoPunktow({ miejsca }: { miejsca: Miejsce[] }) {
  const mapa = useMap();
  // Ponowne dopasowanie tylko przy zmianie zestawu miejsc (np. nowy punkt na żywo), nie przy każdym renderze.
  const klucz = miejsca.map((m) => `${m.lat},${m.lng}`).join(';');
  useEffect(() => {
    const punkty = klucz.split(';').map((p) => p.split(',').map(Number) as [number, number]);
    if (punkty.length < 2) return;
    mapa.fitBounds(L.latLngBounds(punkty), { padding: [32, 32] });
  }, [mapa, klucz]);
  return null;
}

interface DeliveryMapProps {
  deliveryPoints: PunktMapy[];
  onSelectPoint?: (pointId: string) => void;
  className?: string;
}

/**
 * Mapa trasy dnia (W-80/K1, K3, K5): pinezki ponumerowane w kolejności listy dostaw, punkty obsłużone
 * wyszarzone (R6), pod mapą licznik punktów bez miejsca; bez żadnego miejsca komunikat zamiast mapy.
 */
export function DeliveryMap({ deliveryPoints, onSelectPoint, className }: DeliveryMapProps) {
  const wysokosc = className || 'h-[400px]';

  if (deliveryPoints.length === 0) {
    return (
      <div className={cn('flex items-center justify-center rounded-xl bg-muted', wysokosc)}>
        <p className="font-medium text-muted-foreground">Brak punktów do wyświetlenia na mapie</p>
      </div>
    );
  }

  const numerowane = deliveryPoints.map((punkt, i) => ({ punkt, numer: i + 1, miejsce: miejsceZKolumn(punkt.lat, punkt.lng) }));
  const naMapie = numerowane.flatMap((n) => (n.miejsce ? [{ ...n, miejsce: n.miejsce }] : []));
  const bezMiejsca = numerowane.length - naMapie.length;

  if (naMapie.length === 0) {
    return (
      <div className={cn('flex items-center justify-center rounded-xl bg-muted p-4', wysokosc)}>
        <p className="text-center font-medium text-muted-foreground">{ZADEN_PUNKT_NA_MAPIE}</p>
      </div>
    );
  }

  const miejsca = naMapie.map((n) => n.miejsce);
  const srodek: [number, number] =
    miejsca.length === 1
      ? [miejsca[0].lat, miejsca[0].lng]
      : [miejsca.reduce((s, m) => s + m.lat, 0) / miejsca.length, miejsca.reduce((s, m) => s + m.lng, 0) / miejsca.length];

  return (
    <div className="space-y-2">
      <MapaOSM
        srodek={srodek}
        przyblizenie={miejsca.length === 1 ? PRZYBLIZENIE_PUNKTU : PRZYBLIZENIE_TRASY}
        etykieta="Mapa trasy dnia"
        className={cn('rounded-xl border-2', wysokosc)}
      >
        <DopasujDoPunktow miejsca={miejsca} />
        {naMapie.map(({ punkt, numer, miejsce }) => {
          const obsluzony = punkt.status !== 'pending';
          return (
            <Marker
              key={punkt.id}
              position={[miejsce.lat, miejsce.lng]}
              icon={ikonaNumerowana(numer, obsluzony)}
              title={`Punkt ${numer}: ${punkt.name}`}
            >
              <Popup>
                <div className="min-w-[200px] space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">{punkt.name}</span>
                    <Badge variant={obsluzony ? 'secondary' : 'default'} className="text-[10px]">
                      {obsluzony ? 'Dostarczone' : 'Do dostawy'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{punkt.address}</p>
                  {punkt.items && punkt.items.length > 0 && (
                    <div className="space-y-0.5 text-xs">
                      {punkt.items.map((item) => (
                        <div key={item.id} className="flex justify-between">
                          <span>{item.flavorName}</span>
                          <span className="font-bold">{item.quantity} szt.</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-1 pt-1">
                    {!obsluzony && onSelectPoint && (
                      <Button size="sm" className="h-8 flex-1 text-xs" onClick={() => onSelectPoint(punkt.id)}>
                        Szczegóły
                      </Button>
                    )}
                    <LinkNawiguj nazwa={punkt.name} adres={punkt.address} miejsce={miejsce} />
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapaOSM>
      {bezMiejsca > 0 && (
        <p className="text-sm text-muted-foreground">
          Bez lokalizacji na mapie: {bezMiejsca} {odmiana(bezMiejsca, PUNKT)}
        </p>
      )}
    </div>
  );
}

interface MapkaPunktuProps {
  nazwa: string;
  adres: string;
  miejsce: Miejsce;
}

/** Mapka jednego punktu z „Nawiguj” (zlecenie w „Kompletacji”, W-80/K6, Z5). */
export function MapkaPunktu({ nazwa, adres, miejsce }: MapkaPunktuProps) {
  return (
    <div className="space-y-2">
      <MapaOSM
        srodek={[miejsce.lat, miejsce.lng]}
        przyblizenie={PRZYBLIZENIE_PUNKTU}
        etykieta={`Mapa punktu: ${nazwa}`}
        className="h-[200px]"
      >
        <Marker position={[miejsce.lat, miejsce.lng]} icon={ikonaDomyslna} title={nazwa} />
      </MapaOSM>
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs text-muted-foreground">{adres}</p>
        <LinkNawiguj nazwa={nazwa} adres={adres} miejsce={miejsce} className="shrink-0" />
      </div>
    </div>
  );
}
