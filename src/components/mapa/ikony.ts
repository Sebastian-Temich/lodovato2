// Ikony pinezek z pakietu `leaflet` importowane do bundla (ADR-036 pkt 2, W-79: bez zewnętrznego CDN).
import L from 'leaflet';
import ikonaPinezki from 'leaflet/dist/images/marker-icon.png';
import ikonaPinezki2x from 'leaflet/dist/images/marker-icon-2x.png';
import cienPinezki from 'leaflet/dist/images/marker-shadow.png';

/** Zwykła pinezka (W-79: miejsce punktu). */
export const ikonaDomyslna = L.icon({
  iconUrl: ikonaPinezki,
  iconRetinaUrl: ikonaPinezki2x,
  shadowUrl: cienPinezki,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41],
});

/**
 * Pinezka z numerem kolejności (trasa W-80, mapa punktów W-81). Wygląd z klas, bez stylów inline;
 * `wyszarzona` dla punktu już obsłużonego.
 */
export function ikonaNumerowana(numer: number, wyszarzona = false): L.DivIcon {
  const kolory = wyszarzona ? 'bg-muted text-muted-foreground' : 'bg-primary text-primary-foreground';
  return L.divIcon({
    className: 'mapa-pinezka-numer',
    html: `<span class="flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-white text-sm font-black shadow-md ${kolory}">${Math.trunc(numer)}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}
