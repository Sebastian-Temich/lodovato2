import { useEffect, type ReactNode } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { cn } from '@/lib/utils';
import { ADRES_KAFELKOW_OSM, ATRYBUCJA_OSM } from './stale';
import { useOgraniczonyRuch } from './ruch';

interface MapaOSMProps {
  /** Środek przy pierwszym wyświetleniu (później widok zmienia użytkownik albo dziecko przez useMap). */
  srodek: [number, number];
  przyblizenie: number;
  /** Dostępna nazwa mapy (np. „Mapa miejsca punktu”, W-79). */
  etykieta: string;
  /** Wysokość i obramowanie kontenera (np. `h-[200px] sm:h-[240px]`). */
  className?: string;
  children?: ReactNode;
}

/**
 * Po pokazaniu w oknie (animacja wejścia, zmiana szerokości) Leaflet zna zły rozmiar kontenera i
 * rysuje kafelki tylko w części mapy: przeliczenie rozmiaru po wejściu i przy zmianie wymiarów.
 */
function DopasujRozmiar() {
  const mapa = useMap();
  useEffect(() => {
    const zegar = setTimeout(() => mapa.invalidateSize(), 250);
    let obserwator: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      obserwator = new ResizeObserver(() => mapa.invalidateSize());
      obserwator.observe(mapa.getContainer());
    }
    return () => {
      clearTimeout(zegar);
      obserwator?.disconnect();
    };
  }, [mapa]);
  return null;
}

/**
 * Wspólny kontener mapy (ADR-036 pkt 1–2): kafelki OpenStreetMap z atrybucją „© autorzy
 * OpenStreetMap”, bez klucza i bez CDN. Używany przez W-79 (miejsce punktu), W-80 (trasa) i W-81.
 */
export function MapaOSM({ srodek, przyblizenie, etykieta, className, children }: MapaOSMProps) {
  // Opcje animacji Leaflet czytane przy tworzeniu mapy; przy „reduce” wszystkie wyłączone.
  const animacje = !useOgraniczonyRuch();
  return (
    <div role="region" aria-label={etykieta} className={cn('relative w-full overflow-hidden rounded-md border', className)}>
      <MapContainer
        center={srodek}
        zoom={przyblizenie}
        className="h-full w-full"
        scrollWheelZoom={false}
        zoomAnimation={animacje}
        fadeAnimation={animacje}
        markerZoomAnimation={animacje}
        inertia={animacje}
      >
        <TileLayer attribution={ATRYBUCJA_OSM} url={ADRES_KAFELKOW_OSM} />
        <DopasujRozmiar />
        {children}
      </MapContainer>
    </div>
  );
}
