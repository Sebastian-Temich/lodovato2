import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Package, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useWarehouseStock, StockItem } from '@/hooks/useInventory';
import { getBatchStatus } from '@/types/production';

export function InventoryList() {
  const { data: stock = [], isLoading } = useWarehouseStock();

  const getStatusBadge = (productionDate: string) => {
    const status = getBatchStatus(new Date(productionDate));
    switch (status) {
      case 'ripening':
        return (
          <Badge className="bg-amber-100 text-amber-800 border-amber-300 gap-1">
            <Clock className="w-3 h-3" />
            DOJRZEWANIE
          </Badge>
        );
      case 'stale':
        return (
          <Badge className="bg-destructive/10 text-destructive border-destructive/30 gap-1">
            <AlertTriangle className="w-3 h-3" />
            ZALEGAJĄCE
          </Badge>
        );
      default:
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1">
            <CheckCircle className="w-3 h-3" />
            OK
          </Badge>
        );
    }
  };

  const totalItems = stock.reduce((sum, item) => sum + Number(item.current_qty), 0);
  const staleCount = stock.filter(item => getBatchStatus(new Date(item.production_date)) === 'stale').length;

  if (isLoading) {
    return (
      <Card className="border-2">
        <CardHeader><CardTitle>Stan Magazynowy</CardTitle></CardHeader>
        <CardContent><Skeleton className="h-64 w-full" /></CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold uppercase tracking-wider flex items-center gap-2">
            <Package className="w-5 h-5" />
            Stan Magazynowy
          </CardTitle>
          <div className="flex gap-2">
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
        <div className="rounded-lg border-2 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-bold uppercase text-xs tracking-wider">Smak</TableHead>
                <TableHead className="font-bold uppercase text-xs tracking-wider">Nr Partii</TableHead>
                <TableHead className="font-bold uppercase text-xs tracking-wider">Data Produkcji</TableHead>
                <TableHead className="font-bold uppercase text-xs tracking-wider text-center">Ilość</TableHead>
                <TableHead className="font-bold uppercase text-xs tracking-wider text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stock.map((item, index) => {
                const status = getBatchStatus(new Date(item.production_date));
                return (
                  <TableRow 
                    key={item.batch_id}
                    className={`${status === 'stale' ? 'bg-destructive/5' : ''} ${index === 0 ? 'bg-muted/30' : ''}`}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-8 h-8 rounded-lg flex-shrink-0"
                          style={{ backgroundColor: item.flavor_color }}
                        />
                        <span className="font-bold text-brand-black">
                          {item.flavor_name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {item.batch_number}
                    </TableCell>
                    <TableCell className="text-base">
                      {format(new Date(item.production_date), 'd MMMM yyyy', { locale: pl })}
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="text-xl font-black text-brand-black">
                        {item.current_qty}
                      </span>
                      <span className="text-sm text-muted-foreground ml-1">szt.</span>
                    </TableCell>
                    <TableCell className="text-center">
                      {getStatusBadge(item.production_date)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {stock.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">Magazyn jest pusty</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
