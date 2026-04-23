import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { POSContainersSummary } from '@/components/pos/POSContainersSummary';
import { useAdminPOSDetail, type AdminPOSOverviewRow, type POSStatus } from '@/hooks/useAdminPOSOverview';
import { AlertTriangle, Snowflake, Layers, Package, Clock, User } from 'lucide-react';

interface Props {
  row: AdminPOSOverviewRow | null;
  onClose: () => void;
}

const statusBadge: Record<POSStatus, { label: string; cls: string }> = {
  OK: { label: 'OK', cls: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/40' },
  WARNING: { label: 'PRZETERMINOWANE', cls: 'bg-amber-500/15 text-amber-700 border-amber-500/40' },
  ERROR: { label: 'BRAK DANYCH', cls: 'bg-destructive/15 text-destructive border-destructive/40' },
};

function formatRelative(iso: string | null): string {
  if (!iso) return 'brak';
  const diffMin = (Date.now() - new Date(iso).getTime()) / 60_000;
  if (diffMin < 1) return 'przed chwilą';
  if (diffMin < 60) return `${Math.round(diffMin)} min temu`;
  const h = diffMin / 60;
  if (h < 24) return `${Math.round(h)} h temu`;
  return `${Math.round(h / 24)} dni temu`;
}

export function AdminPOSDetailSheet({ row, onClose }: Props) {
  const { data, isLoading } = useAdminPOSDetail(row?.inventory_id);

  if (!row) return null;

  const sb = statusBadge[row.status];
  const hasDisplay = row.display_capacity > 0;
  const hasFreezer = row.freezer_capacity > 0;
  const items = data?.items ?? [];
  const displayItems = items.filter(i => i.display_top_grams > 0 || i.display_bottom_grams > 0);
  const freezerItems = items.filter(i => i.freezer_units > 0);

  return (
    <Sheet open={!!row} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader className="space-y-2 pb-4 border-b">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SheetTitle className="text-xl font-black uppercase tracking-tight">
                {row.name}
              </SheetTitle>
              <SheetDescription className="text-xs">{row.address}</SheetDescription>
            </div>
            <Badge variant="outline" className={`${sb.cls} font-black uppercase`}>{sb.label}</Badge>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground pt-1">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Inwentaryzacja: <span className="font-bold text-foreground">{formatRelative(row.inventory_at)}</span>
              {row.inventory_at && (
                <span className="opacity-60">({new Date(row.inventory_at).toLocaleString('pl-PL')})</span>
              )}
            </span>
            {row.author_name && (
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5" />
                <span className="font-bold text-foreground">{row.author_name}</span>
              </span>
            )}
          </div>
        </SheetHeader>

        <div className="space-y-5 py-5">
          {row.status === 'ERROR' && (
            <div className="flex items-start gap-2 rounded-lg border-2 border-destructive/40 bg-destructive/5 p-3">
              <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-black text-destructive uppercase">Brak danych</p>
                <p className="text-muted-foreground">Punkt nie wykonał jeszcze inwentaryzacji.</p>
              </div>
            </div>
          )}

          {row.status === 'WARNING' && (
            <div className="flex items-start gap-2 rounded-lg border-2 border-amber-500/40 bg-amber-500/5 p-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-black text-amber-700 uppercase">Przeterminowana inwentaryzacja</p>
                <p className="text-muted-foreground">
                  Ostatnia inwentaryzacja {row.hours_since_inventory ? Math.round(row.hours_since_inventory) : '?'}h temu (próg: 24h).
                </p>
              </div>
            </div>
          )}

          <POSContainersSummary locationId={row.location_id} />

          {hasDisplay && (
            <section className="rounded-xl border-2 overflow-hidden">
              <header className="bg-muted/50 px-4 py-2.5 border-b flex items-center gap-2">
                <Layers className="w-4 h-4" />
                <h3 className="font-black uppercase text-sm tracking-wider">Witryna — per smak</h3>
                <span className="text-xs text-muted-foreground ml-auto">{displayItems.length} smaków</span>
              </header>
              {isLoading ? (
                <Skeleton className="h-32 m-4" />
              ) : displayItems.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground italic">Brak lodów w witrynie.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Smak</TableHead>
                      <TableHead className="text-right">Góra (g)</TableHead>
                      <TableHead className="text-right">Dół (g)</TableHead>
                      <TableHead className="text-right">Suma (g)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayItems.map(it => (
                      <TableRow key={it.flavor_id}>
                        <TableCell className="font-bold">
                          <span className="inline-flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full border border-black/10" style={{ background: it.flavor_color }} />
                            {it.flavor_name}
                          </span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{it.display_top_grams}</TableCell>
                        <TableCell className="text-right tabular-nums">{it.display_bottom_grams}</TableCell>
                        <TableCell className="text-right tabular-nums font-black">
                          {it.display_top_grams + it.display_bottom_grams}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </section>
          )}

          {hasFreezer && (
            <section className="rounded-xl border-2 overflow-hidden">
              <header className="bg-muted/50 px-4 py-2.5 border-b flex items-center gap-2">
                <Snowflake className="w-4 h-4" />
                <h3 className="font-black uppercase text-sm tracking-wider">Szafa — per smak</h3>
                <span className="text-xs text-muted-foreground ml-auto">{freezerItems.length} smaków</span>
              </header>
              {isLoading ? (
                <Skeleton className="h-32 m-4" />
              ) : freezerItems.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground italic">Brak kuwet w szafie.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Smak</TableHead>
                      <TableHead className="text-right">Kuwety</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {freezerItems.map(it => (
                      <TableRow key={it.flavor_id}>
                        <TableCell className="font-bold">
                          <span className="inline-flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full border border-black/10" style={{ background: it.flavor_color }} />
                            {it.flavor_name}
                          </span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums font-black">{it.freezer_units}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </section>
          )}

          {data?.shortages.length ? (
            <section className="rounded-xl border-2 border-destructive/40 overflow-hidden">
              <header className="bg-destructive/10 px-4 py-2.5 border-b border-destructive/20 flex items-center gap-2">
                <Package className="w-4 h-4 text-destructive" />
                <h3 className="font-black uppercase text-sm tracking-wider text-destructive">
                  Braki ({data.shortages.length})
                </h3>
              </header>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pozycja</TableHead>
                    <TableHead>Typ</TableHead>
                    <TableHead className="text-right">Stan</TableHead>
                    <TableHead className="text-right">Optimum</TableHead>
                    <TableHead className="text-right">Brak</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.shortages.map((s, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-bold">{s.label}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] uppercase">
                          {s.shortage_type === 'dry' ? 'Suche' : s.shortage_type === 'flavor' ? 'Lody' : s.shortage_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{s.current_qty}</TableCell>
                      <TableCell className="text-right tabular-nums">{s.optimal_qty}</TableCell>
                      <TableCell className="text-right tabular-nums font-black text-destructive">{s.shortage_qty}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
