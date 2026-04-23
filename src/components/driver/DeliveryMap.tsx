import { useEffect, useState } from 'react';
// react-leaflet v4 for React 18 compatibility
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { DeliveryPoint } from '@/types/driver';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Navigation } from 'lucide-react';
import { geocodeAddress } from '@/lib/geocode';

// Fix default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function createNumberedIcon(num: number, delivered: boolean) {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background: ${delivered ? 'hsl(var(--muted))' : 'hsl(var(--primary))'};
      color: ${delivered ? 'hsl(var(--muted-foreground))' : 'hsl(var(--primary-foreground))'};
      width: 32px; height: 32px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-weight: 900; font-size: 14px;
      border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    ">${num}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

interface Props {
  deliveryPoints: DeliveryPoint[];
  onSelectPoint?: (pointId: string) => void;
  className?: string;
}

interface GeoPoint extends DeliveryPoint {
  geoLat: number;
  geoLng: number;
}

export function DeliveryMap({ deliveryPoints, onSelectPoint, className }: Props) {
  const [geoPoints, setGeoPoints] = useState<GeoPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function resolveCoords() {
      const results: GeoPoint[] = [];

      for (const point of deliveryPoints) {
        if (cancelled) break;

        if (point.lat && point.lng) {
          results.push({ ...point, geoLat: point.lat, geoLng: point.lng });
        } else {
          // Geocode with rate limiting (1 req/s for Nominatim)
          const coords = await geocodeAddress(point.address);
          if (coords) {
            results.push({ ...point, geoLat: coords.lat, geoLng: coords.lng });
          }
          await new Promise(r => setTimeout(r, 1100));
        }
      }

      if (!cancelled) {
        setGeoPoints(results);
        setLoading(false);
      }
    }

    resolveCoords();
    return () => { cancelled = true; };
  }, [deliveryPoints]);

  if (loading && geoPoints.length === 0) {
    return (
      <div className={`flex items-center justify-center bg-muted rounded-xl ${className || 'h-[400px]'}`}>
        <p className="text-muted-foreground font-medium">Ładowanie mapy...</p>
      </div>
    );
  }

  if (geoPoints.length === 0) {
    return (
      <div className={`flex items-center justify-center bg-muted rounded-xl ${className || 'h-[400px]'}`}>
        <p className="text-muted-foreground font-medium">Brak punktów do wyświetlenia na mapie</p>
      </div>
    );
  }

  const center: [number, number] = [
    geoPoints.reduce((s, p) => s + p.geoLat, 0) / geoPoints.length,
    geoPoints.reduce((s, p) => s + p.geoLng, 0) / geoPoints.length,
  ];

  return (
    <div className={`rounded-xl overflow-hidden border-2 ${className || 'h-[400px]'}`}>
      <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {geoPoints.map((point, idx) => (
          <Marker
            key={point.id}
            position={[point.geoLat, point.geoLng]}
            icon={createNumberedIcon(idx + 1, point.status === 'delivered')}
          >
            <Popup>
              <div className="space-y-2 min-w-[200px]">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">{point.name}</span>
                  <Badge
                    variant={point.status === 'delivered' ? 'secondary' : 'default'}
                    className="text-[10px]"
                  >
                    {point.status === 'delivered' ? 'Dostarczone' : 'Do dostawy'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{point.address}</p>
                <div className="text-xs space-y-0.5">
                  {point.items.map(item => (
                    <div key={item.id} className="flex justify-between">
                      <span>{item.flavorName}</span>
                      <span className="font-bold">{item.quantity} szt.</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-1 pt-1">
                  {point.status === 'pending' && onSelectPoint && (
                    <Button size="sm" className="text-xs h-7 flex-1" onClick={() => onSelectPoint(point.id)}>
                      Szczegóły
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-7"
                    onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(point.address)}`, '_blank')}
                  >
                    <Navigation className="w-3 h-3 mr-1" />
                    Nawiguj
                  </Button>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
