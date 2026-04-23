import { ArrowLeft, AlertTriangle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';
import { useLatestShortages } from '@/hooks/usePOSInventory';
import { useDryProducts } from '@/hooks/useDryStorage';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

interface ShortageViewProps {
  locationId: string;
  onBack: () => void;
}

const classicLabels: Record<string, string> = {
  cream: 'Śmietanka',
  chocolate: 'Czekolada',
  strawberry: 'Truskawka',
};

export function ShortageView({ locationId, onBack }: ShortageViewProps) {
  const { data, isLoading } = useLatestShortages(locationId);
  const { data: dryProducts = [] } = useDryProducts();

  const shortages = data?.shortages ?? [];
  const inventoryDate = data?.inventoryDate;

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="outline" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="font-black text-xl text-brand-black uppercase">Braki</h2>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
        </div>
      ) : !inventoryDate ? (
        <div className="text-center py-12">
          <AlertTriangle className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
          <p className="font-bold text-brand-black">Brak danych</p>
          <p className="text-sm text-muted-foreground">Wykonaj pierwszą inwentaryzację, aby zobaczyć braki.</p>
        </div>
      ) : shortages.length === 0 ? (
        <div className="text-center py-12">
          <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-3" />
          <p className="font-bold text-brand-black">Brak braków!</p>
          <p className="text-sm text-muted-foreground">
            Ostatnia inwentaryzacja: {format(new Date(inventoryDate), 'd MMM yyyy, HH:mm', { locale: pl })}
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground mb-4">
            Na podstawie aktualnego stanu operacyjnego. Ostatnia inwentaryzacja: {format(new Date(inventoryDate), 'd MMM yyyy, HH:mm', { locale: pl })}
          </p>

          <Alert>
            <p className="text-xs text-muted-foreground">
              Braki znikają automatycznie po dostawie lub korekcie, jeśli stan został już uzupełniony.
            </p>
          </Alert>

          {/* Classic shortages */}
          {shortages.filter(s => s.shortage_type === 'classic').length > 0 && (
            <div className="mb-4">
              <h3 className="font-bold text-xs uppercase text-muted-foreground mb-2">Klasyki</h3>
              <div className="space-y-2">
                {shortages.filter(s => s.shortage_type === 'classic').map((s) => (
                  <Card key={s.reference_key} className="border border-orange-200 bg-orange-50">
                    <CardContent className="p-3 flex items-center justify-between">
                      <span className="font-medium text-sm">{classicLabels[s.reference_key] || s.reference_key}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{s.current_qty}/{s.optimal_qty}</span>
                        <Badge variant="destructive">-{s.shortage_qty}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Category shortages */}
          {shortages.filter(s => s.shortage_type === 'category').length > 0 && (
            <div className="mb-4">
              <h3 className="font-bold text-xs uppercase text-muted-foreground mb-2">Kategorie</h3>
              <div className="space-y-2">
                {shortages.filter(s => s.shortage_type === 'category').map((s) => (
                  <Card key={s.reference_key} className="border border-orange-200 bg-orange-50">
                    <CardContent className="p-3 flex items-center justify-between">
                      <span className="font-medium text-sm">{s.reference_key}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{s.current_qty}/{s.optimal_qty}</span>
                        <Badge variant="destructive">-{s.shortage_qty}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Dry shortages */}
          {shortages.filter(s => s.shortage_type === 'dry').length > 0 && (
            <div className="mb-4">
              <h3 className="font-bold text-xs uppercase text-muted-foreground mb-2">Produkty suche</h3>
              <div className="space-y-2">
                {shortages.filter(s => s.shortage_type === 'dry').map((s) => {
                  const dp = dryProducts.find(d => d.id === s.reference_key);
                  return (
                    <Card key={s.reference_key} className="border border-orange-200 bg-orange-50">
                      <CardContent className="p-3 flex items-center justify-between">
                        <span className="font-medium text-sm">{dp?.name || s.reference_key}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{s.current_qty}/{s.optimal_qty}</span>
                          <Badge variant="destructive">-{s.shortage_qty}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
