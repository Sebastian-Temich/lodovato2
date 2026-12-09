import { Package, Snowflake } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useWarehouseStock } from '@/hooks/useInventory';
import { getBatchStatus } from '@/types/production';
import { StanWedlugSmaku } from './StanWedlugSmaku';

// Stan magazynu w designie v2 (W-64/K2): te same dane i stany ekranu co dzisiejsza lista
// (ładowanie, pusty), partie pogrupowane według smaku.
export function InventoryList() {
  const { data: stock = [], isLoading } = useWarehouseStock();

  const totalItems = stock.reduce((sum, item) => sum + Number(item.current_qty), 0);
  const staleCount = stock.filter(item => getBatchStatus(new Date(item.production_date)) === 'stale').length;

  if (isLoading) {
    return (
      <Card className="border-2">
        <CardHeader><CardTitle>Stan wg smaku</CardTitle></CardHeader>
        <CardContent><Skeleton className="h-64 w-full" /></CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg font-bold uppercase tracking-wider">
            <Snowflake className="h-5 w-5" aria-hidden="true" />
            Stan wg smaku
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="text-sm">
              {totalItems} szt. łącznie
            </Badge>
            {staleCount > 0 && (
              <Badge className="bg-destructive/10 text-destructive border-destructive/30 text-sm">
                {staleCount} zalegających
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {stock.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">Magazyn jest pusty</p>
          </div>
        ) : (
          <StanWedlugSmaku stock={stock} />
        )}
      </CardContent>
    </Card>
  );
}
