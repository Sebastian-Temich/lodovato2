import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Snowflake, Search } from 'lucide-react';
import { useAdminFreezerData, useUpdateB2BVisibleQty } from '@/hooks/useAdminFreezer';
import { useToggleFlavorB2B } from '@/hooks/useAdmin';
import { useToast } from '@/hooks/use-toast';

export function AdminFreezerPanel() {
  const { data: rows = [], isLoading } = useAdminFreezerData();
  const updateVisible = useUpdateB2BVisibleQty();
  const toggleB2B = useToggleFlavorB2B();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const categories = [...new Set(rows.map(r => r.category))].sort();

  const filtered = rows.filter(r => {
    if (search && !r.flavorName.toLowerCase().includes(search.toLowerCase())) return false;
    if (category !== 'all' && r.category !== category) return false;
    return true;
  });

  if (isLoading) return <Skeleton className="h-96 rounded-xl" />;

  return (
    <Card className="border-2">
      <CardHeader className="p-4 md:p-6 pb-2">
        <CardTitle className="text-sm md:text-base font-bold uppercase tracking-wider flex items-center gap-2">
          <Snowflake className="w-4 h-4" />
          Mroźnia Centralna
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">Przegląd stanów PEŁNE/RESZTKI per smak z kontrolą dostępności B2B i rezerwacji.</p>
        <div className="flex flex-col sm:flex-row gap-2 mt-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Szukaj smaku..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Kategoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Wszystkie</SelectItem>
              {categories.map(c => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="p-3 md:p-6 pt-0 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Smak</TableHead>
              <TableHead className="text-right">PEŁNE</TableHead>
              <TableHead className="text-right">RESZTKI</TableHead>
              <TableHead className="text-right">B2B Widoczne</TableHead>
              <TableHead className="text-right">Rezerw.</TableHead>
              <TableHead className="text-right">Dostępne</TableHead>
              <TableHead className="text-center">B2B</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  Brak danych
                </TableCell>
              </TableRow>
            ) : (
              filtered.map(row => (
                <TableRow key={row.flavorId}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: row.flavorColor }} />
                      <span className="font-medium text-sm">{row.flavorName}</span>
                      <Badge variant="outline" className="text-[10px]">{row.category}</Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-bold">{row.fullQty}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{row.leftoverQty}</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min={0}
                      max={row.fullQty}
                      value={row.b2bVisibleQty}
                      onChange={e => {
                        const val = Math.min(Number(e.target.value) || 0, row.fullQty);
                        updateVisible.mutate({ flavorId: row.flavorId, qty: val }, {
                          onError: () => toast({ title: 'Błąd', description: 'Nie udało się zaktualizować', variant: 'destructive' }),
                        });
                      }}
                      className="w-20 h-8 text-right ml-auto"
                      disabled={!row.isB2BAvailable}
                    />
                  </TableCell>
                  <TableCell className="text-right">{row.reservedQty}</TableCell>
                  <TableCell className="text-right font-bold">
                    <Badge variant={row.availableQty > 0 ? 'default' : 'secondary'}>
                      {row.availableQty}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={row.isB2BAvailable}
                      onCheckedChange={() => toggleB2B.mutate({ id: row.flavorId, currentValue: row.isB2BAvailable })}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
