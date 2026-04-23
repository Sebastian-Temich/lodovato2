import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ClipboardList, Archive } from 'lucide-react';
import { useAdminPOSOrders } from '@/hooks/useAdminPOSOrders';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { LifecycleFilter } from '@/components/common/LifecycleFilter';
import { ArchiveActionMenu } from '@/components/common/ArchiveActionMenu';
import type { RecordView } from '@/lib/recordLifecycle';

const isArtifactReason = (reason?: string | null) => reason?.startsWith('ARTEFAKT:') ?? false;

const POS_STATUS_LABELS: Record<string, string> = {
  submitted: 'Złożone',
  accepted: 'Przyjęte',
  ready_for_dispatch: 'Gotowe',
  in_route: 'W dostawie',
  delivered: 'Dostarczone',
  partial: 'Częściowe',
  cancelled: 'Anulowane',
};

const POS_STATUS_COLORS: Record<string, string> = {
  submitted: 'bg-amber-500 text-white',
  accepted: 'bg-blue-500 text-white',
  ready_for_dispatch: 'bg-indigo-500 text-white',
  in_route: 'bg-violet-500 text-white',
  delivered: 'bg-emerald-500 text-white',
  partial: 'bg-orange-500 text-white',
  cancelled: 'bg-muted text-muted-foreground',
};

export function AdminPOSOrders() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [view, setView] = useState<RecordView>('active');
  const filters = { view, ...(statusFilter !== 'all' ? { status: statusFilter } : {}) };
  const { data: orders = [], isLoading } = useAdminPOSOrders(filters);

  if (isLoading) return <Skeleton className="h-96 rounded-xl" />;

  return (
    <Card className="border-2">
      <CardHeader className="p-4 md:p-6 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <CardTitle className="text-sm md:text-base font-bold uppercase tracking-wider flex items-center gap-2">
            <ClipboardList className="w-4 h-4" />
            Zapotrzebowania POS
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">Przegląd zapotrzebowań punktów sprzedaży i status ich realizacji.</p>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <LifecycleFilter value={view} onChange={setView} />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Wszystkie statusy</SelectItem>
                {Object.entries(POS_STATUS_LABELS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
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
              <TableHead>POS</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Pozycje</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">Brak zapotrzebowań</TableCell>
              </TableRow>
            ) : (
              orders.map(order => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.locationName}</TableCell>
                  <TableCell>{format(new Date(order.createdAt), 'dd MMM yyyy HH:mm', { locale: pl })}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Badge className={POS_STATUS_COLORS[order.status] ?? 'bg-muted'}>
                        {POS_STATUS_LABELS[order.status] ?? order.status}
                      </Badge>
                      {order.archivedAt && (
                        <Badge variant="outline" className="gap-1 text-xs"><Archive className="w-3 h-3" />Archiwalne</Badge>
                      )}
                      {isArtifactReason(order.archiveReason) && (
                        <Badge variant="outline" className="gap-1 text-xs"><Archive className="w-3 h-3" />Ukryty artefakt</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {order.items.map((item, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {item.flavorName}: {item.quantity}
                        </Badge>
                      ))}
                      {order.archivedAt && order.archiveReason && (
                        <span className="text-xs text-muted-foreground w-full">Powód ukrycia: {order.archiveReason}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <ArchiveActionMenu
                      table="pos_requests"
                      id={order.id}
                      isArchived={!!order.archivedAt}
                      recordLabel="Zapotrzebowanie POS"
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
