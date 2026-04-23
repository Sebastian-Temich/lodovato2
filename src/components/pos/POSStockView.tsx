import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { POSStockItem } from '@/types/pos';
import { Skeleton } from '@/components/ui/skeleton';
import { POSContainersSummary } from './POSContainersSummary';

interface POSStockViewProps {
  stock: POSStockItem[];
  isLoading: boolean;
  onBack: () => void;
  locationId?: string;
}

export function POSStockView({ stock, isLoading, onBack, locationId }: POSStockViewProps) {
  const totalGrams = stock.reduce((s, i) => s + (i.displayTotalGrams || 0), 0);
  const totalUnits = stock.reduce((s, i) => s + (i.freezerUnits || 0), 0);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="font-black text-xl text-brand-black uppercase">Stan punktu</h2>
      </div>

      {locationId && <POSContainersSummary locationId={locationId} />}

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
        </div>
      ) : stock.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">Brak inwentaryzacji</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-xl border-2 border-brand-black/10 p-3 text-center">
              <p className="text-xs uppercase font-bold text-muted-foreground">Witryna</p>
              <p className="text-2xl font-black">{totalGrams} <span className="text-sm font-bold">g</span></p>
            </div>
            <div className="rounded-xl border-2 border-brand-black/10 p-3 text-center">
              <p className="text-xs uppercase font-bold text-muted-foreground">Szafa</p>
              <p className="text-2xl font-black">{totalUnits} <span className="text-sm font-bold">kuw</span></p>
            </div>
          </div>

          <div className="rounded-xl border-2 border-brand-black/10 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-black uppercase text-xs">Smak</TableHead>
                  <TableHead className="font-black uppercase text-xs text-right">Góra (g)</TableHead>
                  <TableHead className="font-black uppercase text-xs text-right">Dół (g)</TableHead>
                  <TableHead className="font-black uppercase text-xs text-right">Szafa (kuw)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stock.map((item) => (
                  <TableRow key={item.flavorId}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded-full border"
                          style={{ backgroundColor: item.flavorColor }}
                        />
                        <span className="font-medium">{item.flavorName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{item.displayTopGrams || 0}</TableCell>
                    <TableCell className="text-right tabular-nums">{item.displayBottomGrams || 0}</TableCell>
                    <TableCell className="text-right font-bold tabular-nums">{item.freezerUnits || 0}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
