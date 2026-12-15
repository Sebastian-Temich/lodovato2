import { MapPin, Check, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DeliveryPoint } from '@/types/driver';
import { BRAK_LOKALIZACJI_NA_MAPIE, LinkNawiguj } from '@/components/driver/DeliveryMap';
import { miejsceZKolumn } from '@/components/mapa/stale';

interface DeliveryListProps {
  deliveryPoints: DeliveryPoint[];
  onStartDelivery: (pointId: string) => void;
}

export function DeliveryList({ deliveryPoints, onStartDelivery }: DeliveryListProps) {
  return (
    <div className="space-y-3">
      {deliveryPoints.map((point, index) => (
        <Card
          key={point.id}
          className={`border-2 transition-all ${
            point.status === 'delivered'
              ? 'bg-muted/50 border-muted'
              : 'border-brand-black/10 hover:border-brand-black/30'
          }`}
        >
          <CardContent className="p-4">
            <div className="flex items-start gap-4">
              {/* Index Circle */}
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 font-black text-lg ${
                  point.status === 'delivered'
                    ? 'bg-green-100 text-green-600'
                    : 'bg-brand-peach text-brand-black'
                }`}
              >
                {point.status === 'delivered' ? (
                  <Check className="w-5 h-5" />
                ) : (
                  index + 1
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <h3
                  className={`font-bold text-lg ${
                    point.status === 'delivered'
                      ? 'text-muted-foreground line-through'
                      : 'text-brand-black'
                  }`}
                >
                  {point.name}
                </h3>
                <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                  <MapPin className="w-3 h-3" />
                  <span>{point.address}</span>
                </div>
                {/* W-80/K2, K3: lista to pełny odpowiednik mapy (karta „Dostępność”): brak miejsca i „Nawiguj”. */}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {!miejsceZKolumn(point.lat, point.lng) && (
                    <span className="text-xs font-medium text-muted-foreground">{BRAK_LOKALIZACJI_NA_MAPIE}</span>
                  )}
                  <LinkNawiguj nazwa={point.name} adres={point.address} miejsce={miejsceZKolumn(point.lat, point.lng)} />
                </div>

                {/* Items summary */}
                <div className="flex flex-wrap gap-1 mt-2">
                  {point.items.map((item) => (
                    <Badge
                      key={item.flavorId}
                      variant="secondary"
                      className="text-xs"
                      style={{ backgroundColor: `${item.color}40` }}
                    >
                      {item.flavorName} ×{item.quantity}
                    </Badge>
                  ))}
                </div>

                {/* Delivered time */}
                {point.status === 'delivered' && point.deliveredAt && (
                  <div className="flex items-center gap-1 mt-2 text-sm text-emerald-600">
                    <Clock className="w-3 h-3" />
                    <span>Dostarczono o {point.deliveredAt}</span>
                  </div>
                )}
              </div>

              {/* Action */}
              {point.status === 'pending' && (
                <Button
                  variant="brand"
                  size="lg"
                  className="flex-shrink-0"
                  onClick={() => onStartDelivery(point.id)}
                >
                  ROZPOCZNIJ
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
