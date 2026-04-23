import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BookOpen } from 'lucide-react';
import { useAdminLedger } from '@/hooks/useAdminLedger';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

const TYPE_LABELS: Record<string, string> = {
  production: 'Produkcja',
  transfer: 'Transfer',
  sale: 'Sprzedaż',
  correction: 'Korekta',
  loss: 'Strata',
  return: 'Zwrot',
};

const TYPE_COLORS: Record<string, string> = {
  production: 'bg-emerald-500 text-white',
  transfer: 'bg-blue-500 text-white',
  sale: 'bg-orange-500 text-white',
  correction: 'bg-muted text-muted-foreground',
  loss: 'bg-destructive text-destructive-foreground',
  return: 'bg-violet-500 text-white',
};

export function AdminLedger() {
  const [typeFilter, setTypeFilter] = useState('all');
  const filters = typeFilter !== 'all' ? { type: typeFilter } : undefined;
  const { data: entries = [], isLoading } = useAdminLedger(filters);

  if (isLoading) return <Skeleton className="h-96 rounded-xl" />;

  return (
    <Card className="border-2">
      <CardHeader className="p-4 md:p-6 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <CardTitle className="text-sm md:text-base font-bold uppercase tracking-wider flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            Dziennik operacji
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">Pełny, nieedytowalny log wszystkich operacji magazynowych z filtrami.</p>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Typ operacji" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Wszystkie</SelectItem>
              {Object.entries(TYPE_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="p-3 md:p-6 pt-0 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Użytkownik</TableHead>
              <TableHead>Operacja</TableHead>
              <TableHead>Produkt</TableHead>
              <TableHead>Partia</TableHead>
              <TableHead className="text-right">Ilość</TableHead>
              <TableHead>Źródło</TableHead>
              <TableHead>Cel</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground py-8">Brak operacji</TableCell>
              </TableRow>
            ) : (
              entries.map(e => (
                <TableRow key={e.id}>
                  <TableCell className="text-xs">{format(new Date(e.createdAt), 'dd MMM HH:mm', { locale: pl })}</TableCell>
                  <TableCell className="text-sm">{e.userName}</TableCell>
                  <TableCell>
                    <Badge className={TYPE_COLORS[e.type] ?? 'bg-muted'}>
                      {TYPE_LABELS[e.type] ?? e.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium text-sm">{e.flavorName}</TableCell>
                  <TableCell className="font-mono text-xs">{e.batchNumber}</TableCell>
                  <TableCell className="text-right font-bold">{e.quantity}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{e.fromLocation ?? '—'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{e.toLocation ?? '—'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
