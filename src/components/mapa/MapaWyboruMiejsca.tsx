import { useEffect, useMemo, useRef, useState } from 'react';
import { Marker, useMap, useMapEvents } from 'react-leaflet';
import type L from 'leaflet';
import { MapaOSM } from './MapaOSM';
import { ikonaDomyslna } from './ikony';
import { useOgraniczonyRuch } from './ruch';
import { PRZYBLIZENIE_MIEJSCA, PRZYBLIZENIE_POLSKI, SRODEK_POLSKI, type Miejsce } from './stale';

/** Widok, na który mapa ma przejść (np. po znalezieniu adresu); nowy obiekt = nowe przejście. */
export interface CelWidoku {
  srodek: [number, number];
  przyblizenie: number;
}

export interface MapaWyboruMiejscaProps {
  miejsce: Miejsce | null;
  cel: CelWidoku | null;
  /** Kliknięcie na mapie, przeciągnięcie pinezki albo przesunięcie jej strzałkami. */
  onWskaz: (miejsce: Miejsce) => void;
  className?: string;
}

/** Krok przesunięcia pinezki strzałką, w pikselach ekranu (niezależny od przybliżenia). */
const KROK_KLAWIATURY_PX = 10;

const PRZESUNIECIA: Record<string, [number, number]> = {
  ArrowUp: [0, -KROK_KLAWIATURY_PX],
  ArrowDown: [0, KROK_KLAWIATURY_PX],
  ArrowLeft: [-KROK_KLAWIATURY_PX, 0],
  ArrowRight: [KROK_KLAWIATURY_PX, 0],
};

function KlikniecieNaMapie({ onWskaz }: { onWskaz: (m: Miejsce) => void }) {
  useMapEvents({
    click: (e) => onWskaz({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });
  return null;
}

function PrzejdzDoCelu({ cel }: { cel: CelWidoku | null }) {
  const mapa = useMap();
  const ograniczonyRuch = useOgraniczonyRuch();
  useEffect(() => {
    // prefers-reduced-motion: przejście bez animacji przesuwania i przybliżania.
    if (cel) mapa.setView(cel.srodek, cel.przyblizenie, { animate: !ograniczonyRuch });
  }, [cel, mapa, ograniczonyRuch]);
  return null;
}

/** Pinezka przeciągana myszą i dotykiem, z klawiatury: fokus, strzałki przesuwają, Enter kończy. */
function PinezkaMiejsca({ miejsce, onWskaz }: { miejsce: Miejsce; onWskaz: (m: Miejsce) => void }) {
  const mapa = useMap();
  const pinezka = useRef<L.Marker | null>(null);
  const aktualne = useRef({ miejsce, onWskaz });
  aktualne.current = { miejsce, onWskaz };

  const zdarzenia = useMemo(
    () => ({
      dragend: () => {
        const p = pinezka.current?.getLatLng();
        if (p) aktualne.current.onWskaz({ lat: p.lat, lng: p.lng });
      },
    }),
    [],
  );

  useEffect(() => {
    const element = pinezka.current?.getElement();
    if (!element) return;
    const naKlawisz = (e: KeyboardEvent) => {
      const przesuniecie = PRZESUNIECIA[e.key];
      if (przesuniecie) {
        e.preventDefault();
        e.stopPropagation();
        const { miejsce: m } = aktualne.current;
        const punkt = mapa.latLngToContainerPoint([m.lat, m.lng]).add(przesuniecie);
        const nowe = mapa.containerPointToLatLng(punkt);
        aktualne.current.onWskaz({ lat: nowe.lat, lng: nowe.lng });
      } else if (e.key === 'Enter') {
        // Enter kończy przesuwanie: pinezka zostaje, mapa nie dostaje klawisza.
        e.preventDefault();
        e.stopPropagation();
      }
    };
    element.addEventListener('keydown', naKlawisz);
    return () => element.removeEventListener('keydown', naKlawisz);
  }, [mapa]);

  return (
    <Marker
      ref={pinezka}
      position={[miejsce.lat, miejsce.lng]}
      icon={ikonaDomyslna}
      draggable
      keyboard
      title="Pinezka miejsca punktu (strzałki przesuwają)"
      alt="Pinezka miejsca punktu"
      eventHandlers={zdarzenia}
    />
  );
}

/**
 * Mapa wyboru miejsca punktu (W-79): Polska bez pinezki (Z2) albo zapisane miejsce; kliknięcie stawia
 * albo przestawia pinezkę (R4).
 */
export function MapaWyboruMiejsca({ miejsce, cel, onWskaz, className }: MapaWyboruMiejscaProps) {
  // Widok początkowy liczony raz: dalsze zmiany przez `cel` albo przez użytkownika.
  const [poczatek] = useState(() =>
    miejsce
      ? { srodek: [miejsce.lat, miejsce.lng] as [number, number], przyblizenie: PRZYBLIZENIE_MIEJSCA }
      : { srodek: SRODEK_POLSKI, przyblizenie: PRZYBLIZENIE_POLSKI },
  );
  return (
    <MapaOSM srodek={poczatek.srodek} przyblizenie={poczatek.przyblizenie} etykieta="Mapa miejsca punktu" className={className}>
      <KlikniecieNaMapie onWskaz={onWskaz} />
      <PrzejdzDoCelu cel={cel} />
      {miejsce && <PinezkaMiejsca miejsce={miejsce} onWskaz={onWskaz} />}
    </MapaOSM>
  );
}
