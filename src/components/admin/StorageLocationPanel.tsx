import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Package, ArrowRightLeft, ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { useStorageLocationStock } from '@/hooks/useStorageLocationStock';
import type { LocationType } from '@/types/admin';
import type { LucideIcon } from 'lucide-react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

const MOVE_TYPE_LABELS: Record<string, { label: string; icon: LucideIcon; className: string }> = {
  production: { label: 'Produkcja', icon: ArrowDown, className: 'text-green-600' },
  transfer: { label: 'Transfer', icon: ArrowRightLeft, className: 'text-blue-600' },
  sale: { label: 'Sprzedaż', icon: ArrowUp, className: 'text-orange-600' },
  return: { label: 'Zwrot', icon: ArrowDown, className: 'text-purple-600' },
  loss: { label: 'Strata', icon: Minus, className: 'text-destructive' },
  correction: { label: 'Korekta', icon: ArrowRightLeft, className: 'text-muted-foreground' },
};

interface StorageLocationPanelProps {
  locationType: LocationType;
  title: string;
  icon: LucideIcon;
}

export function StorageLocationPanel({ locationType, title, icon: Icon }: StorageLocationPanelProps) {
  const { data, isLoading } = useStorageLocationStock(locationType);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!data || (!data.stock.length && !data.recentMoves.length)) {
    return (
      <Card className="border-2">
        <CardContent className="p-6 text-center text-muted-foreground">
          Brak danych dla tej lokalizacji
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <Card className="border-2">
          <CardContent className="p-4 text-center">
            <Package className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-2xl font-bold">{data.totalQty}</p>
            <p className="text-xs text-muted-foreground uppercase">Łączny stan</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-4 text-center">
            <Icon className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-2xl font-bold">{data.stock.length}</p>
            <p className="text-xs text-muted-foreground uppercase">Smaków</p>
          </CardContent>
        </Card>
        <Card className="border-2 col-span-2 md:col-span-1">
          <CardContent className="p-4 text-center">
            <ArrowRightLeft className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-2xl font-bold">{data.recentMoves.length}</p>
            <p className="text-xs text-muted-foreground uppercase">Ostatnie ruchy</p>
          </CardContent>
        </Card>
      </div>

      {/* Stock by flavor */}
      <Card className="border-2">
        <CardHeader className="p-4 md:p-6 pb-2">
          <CardTitle className="text-sm md:text-base font-bold uppercase tracking-wider flex items-center gap-2">
            <Package className="w-4 h-4" />
            Stan magazynowy per smak
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">Bieżący stan ilościowy produktów w wybranej lokalizacji.</p>
        </CardHeader>
        <CardContent className="p-3 md:p-6 pt-0">
          {data.stock.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Brak stanów</p>
          ) : (
            <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-2">
              {data.stock.map((item) => (
                <div
                  key={item.flavorId}
                  className="flex items-center gap-3 p-3 rounded-lg border"
                >
                  <div
                    className="w-8 h-8 rounded-full flex-shrink-0 border"
                    style={{ backgroundColor: item.flavorColor }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.flavorName}</p>
                    <p className="text-xs text-muted-foreground">{item.totalQty} szt</p>
                  </div>
                  <Badge variant="secondary" className="text-xs font-bold">
                    {item.totalQty}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent moves */}
      <Card className="border-2">
        <CardHeader className="p-4 md:p-6 pb-2">
          <CardTitle className="text-sm md:text-base font-bold uppercase tracking-wider flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4" />
            Ostatnie ruchy inwentaryzacyjne
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">Historia ostatnich operacji magazynowych w wybranej lokalizacji.</p>
        </CardHeader>
        <CardContent className="p-3 md:p-6 pt-0">
          {data.recentMoves.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Brak ruchów</p>
          ) : (
            <div className="space-y-2">
              {data.recentMoves.map((move) => {
                const moveType = MOVE_TYPE_LABELS[move.type] ?? MOVE_TYPE_LABELS.correction;
                const MoveIcon = moveType.icon;
                return (
                  <div
                    key={move.id}
                    className="flex items-center gap-3 p-2.5 rounded-lg border text-sm"
                  >
                    <MoveIcon className={`w-4 h-4 flex-shrink-0 ${moveType.className}`} />
                    <Badge variant="outline" className="text-[10px] flex-shrink-0">
                      {moveType.label}
                    </Badge>
                    <span className="font-medium">{move.quantity} szt</span>
                    {move.notes && (
                      <span className="text-muted-foreground truncate flex-1">{move.notes}</span>
                    )}
                    <span className="text-xs text-muted-foreground ml-auto flex-shrink-0">
                      {format(new Date(move.createdAt), 'dd MMM HH:mm', { locale: pl })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
