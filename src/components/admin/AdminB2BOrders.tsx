import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ShoppingCart, ChevronDown, Ban, Archive } from 'lucide-react';
import { useAdminB2BOrders, useUpdateB2BOrderStatus, type AdminB2BOrder } from '@/hooks/useAdminB2BOrders';
import { OknoPotwierdzenia } from '@/components/wspolne/OknoPotwierdzenia';
import { B2B_STATUS_LABELS, B2B_STATUS_COLORS, type B2BOrderStatus } from '@/types/admin';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { EditB2BOrderModal } from './EditB2BOrderModal';
import { LifecycleFilter } from '@/components/common/LifecycleFilter';
import { ArchiveActionMenu } from '@/components/common/ArchiveActionMenu';
import type { RecordView } from '@/lib/recordLifecycle';
import { numerZamowienia } from '@/lib/numerZamowienia';

const isArtifactReason = (reason?: string | null) => reason?.startsWith('ARTEFAKT:') ?? false;

const STATUSES: B2BOrderStatus[] = ['submitted', 'accepted', 'ready_for_dispatch', 'in_route', 'delivered', 'partial', 'cancelled', 'rejected'];

export function AdminB2BOrders() {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [view, setView] = useState<RecordView>('active');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const filters = {
    view,
    ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
  };
  const { data: orders = [], isLoading } = useAdminB2BOrders(filters);
  const updateStatus = useUpdateB2BOrderStatus();
  const { toast } = useToast();

  const [doAnulowania, setDoAnulowania] = useState<AdminB2BOrder | null>(null);

  const handleAction = async (orderId: string, status: B2BOrderStatus) => {
    try {
      await updateStatus.mutateAsync({ orderId, status });
      toast({ title: 'Zaktualizowano', description: `Status zmieniony na: ${B2B_STATUS_LABELS[status]}` });
    } catch {
      toast({ title: 'Błąd', variant: 'destructive' });
    }
  };

  if (isLoading) return <Skeleton className="h-96 rounded-xl" />;

  return (
    <Card className="border-2">
      <CardHeader className="p-4 md:p-6 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <CardTitle className="text-sm md:text-base font-bold uppercase tracking-wider flex items-center gap-2">
            <ShoppingCart className="w-4 h-4" />
            Zamówienia B2B
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">Lista zamówień hurtowych z możliwością akceptacji, odrzucenia i anulowania.</p>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <LifecycleFilter value={view} onChange={setView} />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-52">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Wszystkie statusy</SelectItem>
                {STATUSES.map(s => (
                  <SelectItem key={s} value={s}>{B2B_STATUS_LABELS[s]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-3 md:p-6 pt-0 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Numer</TableHead>
              <TableHead>Klient</TableHead>
              <TableHead>Data dostawy</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Pozycje</TableHead>
              <TableHead>Akcje</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">Brak zamówień</TableCell>
              </TableRow>
            ) : (
              orders.map(order => (
                <Collapsible key={order.id} open={expandedId === order.id} onOpenChange={() => setExpandedId(expandedId === order.id ? null : order.id)} asChild>
                  <>
                    <TableRow className="cursor-pointer">
                      <CollapsibleTrigger asChild>
                        <TableCell className="font-mono text-xs">
                          <div className="flex items-center gap-1">
                            <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${expandedId === order.id ? 'rotate-180' : ''}`} />
                            <span className="break-all">{numerZamowienia(order, 'poczatek8')}</span>
                          </div>
                        </TableCell>
                      </CollapsibleTrigger>
                      <TableCell className="font-medium">{order.clientName}</TableCell>
                      <TableCell>{order.deliveryDate ?? '—'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Badge className={B2B_STATUS_COLORS[order.status]}>{B2B_STATUS_LABELS[order.status]}</Badge>
                          {order.archivedAt && (
                            <Badge variant="outline" className="gap-1 text-xs"><Archive className="w-3 h-3" />Archiwalne</Badge>
                          )}
                          {isArtifactReason(order.archiveReason) && (
                            <Badge variant="outline" className="gap-1 text-xs">
                              <Archive className="w-3 h-3" />Ukryty artefakt
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">{order.items.length}</TableCell>
                      <TableCell>
                        <div className="flex gap-1 items-center">
                          {!order.archivedAt && ['submitted', 'accepted', 'ready_for_dispatch'].includes(order.status) && (
                            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setDoAnulowania(order)}>
                              <Ban className="w-3 h-3 mr-1" /> Anuluj
                            </Button>
                          )}
                          <ArchiveActionMenu
                            table="b2b_orders"
                            id={order.id}
                            isArchived={!!order.archivedAt}
                            recordLabel="Zamówienie B2B"
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                    <CollapsibleContent asChild>
                      <TableRow className="bg-muted/30">
                        <TableCell colSpan={6}>
                          <div className="py-2 space-y-2">
                            {order.notes && <p className="text-sm text-muted-foreground">Uwagi: {order.notes}</p>}
                            <p className="text-xs text-muted-foreground">Złożono: {format(new Date(order.createdAt), 'dd MMM yyyy HH:mm', { locale: pl })}</p>
                            {order.archivedAt && order.archiveReason && (
                              <p className="text-xs text-muted-foreground">Powód ukrycia: {order.archiveReason}</p>
                            )}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                              {order.items.map((item, idx) => (
                                <div key={idx} className="text-sm border rounded p-2">
                                  <p className="font-medium">{item.flavorName}</p>
                                  <p className="text-muted-foreground">{item.quantity} szt × {item.price.toFixed(2)} PLN</p>
                                </div>
                              ))}
                            </div>
                            {order.status === 'submitted' && (
                              <div className="mt-4">
                                <EditB2BOrderModal order={order} />
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    </CollapsibleContent>
                  </>
                </Collapsible>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>

      <OknoPotwierdzenia
        otwarte={!!doAnulowania}
        onZmianaOtwarcia={(o) => !o && setDoAnulowania(null)}
        tytul="Anulować zamówienie?"
        opis={
          doAnulowania
            ? `Zamówienie ${numerZamowienia(doAnulowania, 'poczatek8')} klienta ${doAnulowania.clientName} zostanie anulowane, a zarezerwowany towar wróci do puli.`
            : ''
        }
        etykietaPotwierdzenia="Anuluj zamówienie"
        onPotwierdz={() => (doAnulowania ? handleAction(doAnulowania.id, 'cancelled') : undefined)}
      />
    </Card>
  );
}
