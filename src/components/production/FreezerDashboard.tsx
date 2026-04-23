import { useState } from 'react';
import { Search, Snowflake } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFreezerSummary } from '@/hooks/useProductionModule';

export function FreezerDashboard() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const { data: summary = [], isLoading } = useFreezerSummary();

  const categories = [...new Set(summary.map(s => s.flavor_category))].sort();

  const filtered = summary.filter(row => {
    const matchesSearch = row.flavor_name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'all' || row.flavor_category === category;
    return matchesSearch && matchesCategory;
  });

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
          <Snowflake className="w-5 h-5" />
          Stan Mroźni Centralnej
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Szukaj smaku..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10 h-12 text-base border-2 rounded-xl"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-48 h-12 border-2 rounded-xl">
              <SelectValue placeholder="Kategoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Wszystkie</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-xl border-2 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-black uppercase text-xs tracking-wider">Smak</TableHead>
                <TableHead className="font-black uppercase text-xs tracking-wider text-center">Pełna</TableHead>
                <TableHead className="font-black uppercase text-xs tracking-wider text-center">Resztka</TableHead>
                <TableHead className="font-black uppercase text-xs tracking-wider text-center">Razem</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(row => (
                <TableRow key={row.flavor_id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-lg flex-shrink-0"
                        style={{ backgroundColor: row.flavor_color }}
                      />
                      <div>
                        <span className="font-bold">{row.flavor_name}</span>
                        <Badge variant="outline" className="ml-2 text-xs">{row.flavor_category}</Badge>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-xl font-black">{row.total_full_qty}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-xl font-black">{row.total_leftover_qty}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-xl font-black text-primary">
                      {row.total_full_qty + row.total_leftover_qty}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    Brak danych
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
