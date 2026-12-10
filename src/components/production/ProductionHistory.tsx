import { useState } from 'react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { History } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useProductionHistory } from '@/hooks/useProductionModule';
import { wagaWKg } from './wyglad';

export function ProductionHistory() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const { data: history = [], isLoading } = useProductionHistory({ dateFrom, dateTo });

  if (isLoading) {
    return (
      <Card className="border-2">
        <CardContent className="p-6">
          <div className="space-y-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 rounded-xl" />)}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader>
        <CardTitle className="text-lg font-bold uppercase tracking-wider flex items-center gap-2">
          <History className="w-5 h-5" />
          Historia Zasileń
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2 flex-1">
            <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">Od:</span>
            <Input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="h-12 border-2 rounded-xl"
            />
          </div>
          <div className="flex items-center gap-2 flex-1">
            <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">Do:</span>
            <Input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="h-12 border-2 rounded-xl"
            />
          </div>
        </div>

        <div className="rounded-xl border-2 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-black uppercase text-xs tracking-wider">Data</TableHead>
                <TableHead className="font-black uppercase text-xs tracking-wider">Smak</TableHead>
                <TableHead className="font-black uppercase text-xs tracking-wider text-center">Typ</TableHead>
                <TableHead className="font-black uppercase text-xs tracking-wider text-center">Ilość</TableHead>
                <TableHead className="font-black uppercase text-xs tracking-wider text-center">Waga netto</TableHead>
                <TableHead className="font-black uppercase text-xs tracking-wider">Użytkownik</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((row: any) => (
                <TableRow key={row.id}>
                  <TableCell className="text-sm">
                    {format(new Date(row.created_at), 'dd.MM.yyyy HH:mm', { locale: pl })}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-6 h-6 rounded flex-shrink-0"
                        style={{ backgroundColor: row.flavor_color }}
                      />
                      <span className="font-bold">{row.flavor_name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={row.batch_type === 'full' ? 'default' : 'secondary'}>
                      {row.batch_type === 'full' ? 'PEŁNA' : 'RESZTKA'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center font-bold text-lg">{row.quantity}</TableCell>
                  <TableCell className="text-center">
                    {row.weight_net_total ? wagaWKg(Number(row.weight_net_total)) : '—'}
                  </TableCell>
                  <TableCell className="text-sm">{row.user_name}</TableCell>
                </TableRow>
              ))}
              {history.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    Brak operacji w wybranym zakresie
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
