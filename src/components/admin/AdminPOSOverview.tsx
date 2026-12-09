import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAdminPOSOverview, type AdminPOSOverviewRow, type POSStatus } from '@/hooks/useAdminPOSOverview';
import { AdminPOSDetailSheet } from './AdminPOSDetailSheet';
import { liczbaBrakow } from '@/lib/odmiana';
import { Search, ChevronRight, Box, AlertTriangle, MapPin } from 'lucide-react';

const statusMeta: Record<POSStatus, { label: string; cls: string }> = {
  OK: { label: 'OK', cls: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/40' },
  WARNING: { label: 'WARNING', cls: 'bg-amber-500/15 text-amber-700 border-amber-500/40' },
  ERROR: { label: 'ERROR', cls: 'bg-destructive/15 text-destructive border-destructive/40' },
};

function formatRelative(iso: string | null): string {
  if (!iso) return 'Brak';
  const diffMin = (Date.now() - new Date(iso).getTime()) / 60_000;
  if (diffMin < 1) return 'teraz';
  if (diffMin < 60) return `${Math.round(diffMin)} min temu`;
  const h = diffMin / 60;
  if (h < 24) return `${Math.round(h)} h temu`;
  return `${Math.round(h / 24)} dni temu`;
}

type PeriodFilter = 'all' | 'today' | 'last24h' | 'older24h' | 'older7d';

export function AdminPOSOverview() {
  const { data: rows = [], isLoading } = useAdminPOSOverview();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<POSStatus | 'all'>('all');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
  const [selected, setSelected] = useState<AdminPOSOverviewRow | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(r => {
      if (q && !r.name.toLowerCase().includes(q) && !r.address.toLowerCase().includes(q)) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (periodFilter !== 'all') {
        const h = r.hours_since_inventory;
        if (periodFilter === 'today') {
          if (!r.inventory_at) return false;
          const today = new Date(); today.setHours(0, 0, 0, 0);
          if (new Date(r.inventory_at).getTime() < today.getTime()) return false;
        } else if (periodFilter === 'last24h') {
          if (h === null || h > 24) return false;
        } else if (periodFilter === 'older24h') {
          if (h === null || h <= 24) return false;
        } else if (periodFilter === 'older7d') {
          if (h === null || h <= 24 * 7) return false;
        }
      }
      return true;
    });
  }, [rows, search, statusFilter, periodFilter]);

  const counts = useMemo(() => {
    const c = { OK: 0, WARNING: 0, ERROR: 0 };
    rows.forEach(r => { c[r.status]++; });
    return c;
  }, [rows]);

  return (
    <div className="space-y-4">
      <Card className="border-2">
        <CardContent className="p-4 flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[220px]">
            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Szukaj</label>
            <div className="relative mt-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Nazwa lub adres punktu…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="min-w-[160px]">
            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Status</label>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Wszystkie</SelectItem>
                <SelectItem value="OK">OK</SelectItem>
                <SelectItem value="WARNING">WARNING</SelectItem>
                <SelectItem value="ERROR">ERROR</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-[200px]">
            <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Inwentaryzacja</label>
            <Select value={periodFilter} onValueChange={(v) => setPeriodFilter(v as any)}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Wszystkie</SelectItem>
                <SelectItem value="today">Dzisiaj</SelectItem>
                <SelectItem value="last24h">Ostatnie 24h</SelectItem>
                <SelectItem value="older24h">Starsze niż 24h</SelectItem>
                <SelectItem value="older7d">Starsze niż 7 dni</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 ml-auto pb-1">
            <Badge variant="outline" className={statusMeta.OK.cls}>{counts.OK} OK</Badge>
            <Badge variant="outline" className={statusMeta.WARNING.cls}>{counts.WARNING} WARN</Badge>
            <Badge variant="outline" className={statusMeta.ERROR.cls}>{counts.ERROR} ERR</Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="border-2 overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">
              Brak punktów spełniających kryteria.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Punkt</TableHead>
                  <TableHead>Ostatnia inwentaryzacja</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Zajętość</TableHead>
                  <TableHead className="text-right">Puste kuwety</TableHead>
                  <TableHead className="text-right">Akcja</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(r => {
                  const sb = statusMeta[r.status];
                  const pct = r.total_capacity > 0
                    ? Math.min(100, Math.round((r.occupied_capacity / r.total_capacity) * 100))
                    : 0;
                  return (
                    <TableRow
                      key={r.location_id}
                      className="cursor-pointer hover:bg-muted/40"
                      onClick={() => setSelected(r)}
                    >
                      <TableCell>
                        <div className="font-black">{r.name}</div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3" />{r.address}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-bold text-sm">{formatRelative(r.inventory_at)}</div>
                        {r.inventory_at && (
                          <div className="text-[11px] text-muted-foreground">
                            {new Date(r.inventory_at).toLocaleString('pl-PL')}
                          </div>
                        )}
                        {r.author_name && (
                          <div className="text-[11px] text-muted-foreground">przez {r.author_name}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 items-start">
                          <Badge variant="outline" className={`${sb.cls} font-black`}>{sb.label}</Badge>
                          {r.over_capacity && (
                            <Badge variant="outline" className="text-[10px] gap-1 bg-destructive/10 text-destructive border-destructive/40">
                              <AlertTriangle className="w-3 h-3" /> Przepełnienie
                            </Badge>
                          )}
                          {r.shortages_count > 0 && (
                            <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-700 border-amber-500/40">
                              {liczbaBrakow(r.shortages_count)}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="min-w-[160px]">
                        {r.total_capacity === 0 ? (
                          <span className="text-xs text-muted-foreground italic">Brak konfig.</span>
                        ) : (
                          <div className="space-y-1">
                            <div className="text-sm font-black tabular-nums">
                              {r.occupied_capacity} / {r.total_capacity}
                            </div>
                            <Progress value={pct} className="h-1.5" />
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="outline" className="gap-1 font-bold">
                          <Box className="w-3 h-3" /> {r.empty_containers}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setSelected(r); }}>
                          Szczegóły <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AdminPOSDetailSheet row={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
