import { useState } from 'react';
import { Search, Snowflake, Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useLogisticsFreezer } from '@/hooks/useLogistics';
import { useRipeningFlavors } from '@/hooks/useRipeningFlavors';

export function LogisticsFreezerView() {
  const [search, setSearch] = useState('');
  const { data: summary = [], isLoading } = useLogisticsFreezer();
  const { data: ripeningInfo = {} } = useRipeningFlavors();

  const filtered = summary.filter(r =>
    r.flavor_name.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return <div className="space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Snowflake className="w-5 h-5" />
        <h2 className="text-lg font-black uppercase tracking-wider">Mroźnia</h2>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <Input
          placeholder="Szukaj smaku..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-10 h-12 text-base border-2 rounded-xl"
        />
      </div>

      <div className="rounded-xl border-2 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-black uppercase text-xs">Smak</TableHead>
              <TableHead className="font-black uppercase text-xs text-center">Pełna</TableHead>
              <TableHead className="font-black uppercase text-xs text-center">Resztka</TableHead>
              <TableHead className="font-black uppercase text-xs text-center">Razem</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(row => (
              <TableRow key={row.flavor_id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md flex-shrink-0" style={{ backgroundColor: row.flavor_color }} />
                    <span className="font-bold text-sm">{row.flavor_name}</span>
                    <Badge variant="outline" className="text-[10px] hidden sm:inline">{row.flavor_category}</Badge>
                    {ripeningInfo[row.flavor_id]?.hasRipening && (
                      <Badge className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] gap-1 px-1.5 py-0">
                        <Clock className="w-3 h-3" />
                        DOJRZEWA
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-center font-black text-lg">{row.total_full_qty}</TableCell>
                <TableCell className="text-center font-black text-lg">{row.total_leftover_qty}</TableCell>
                <TableCell className="text-center font-black text-lg text-primary">
                  {row.total_full_qty + row.total_leftover_qty}
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Brak danych</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
