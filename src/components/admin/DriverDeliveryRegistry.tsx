import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDeliveryRegistry } from '@/hooks/useDeliveryRegistry';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { CheckCircle, Clock, Truck, Store, Building2, Archive } from 'lucide-react';
import { LifecycleFilter } from '@/components/common/LifecycleFilter';
import { ArchiveActionMenu } from '@/components/common/ArchiveActionMenu';
import type { RecordView } from '@/lib/recordLifecycle';

const isArtifactReason = (reason?: string | null) => reason?.startsWith('ARTEFAKT:') ?? false;

export function DriverDeliveryRegistry() {
  const [view, setView] = useState<RecordView>('active');
  const { data: entries = [], isLoading } = useDeliveryRegistry(view);

  if (isLoading) return <Skeleton className="h-96 rounded-xl" />;

  // Group by driver
  const byDriver = new Map<string, typeof entries>();
  entries.forEach(e => {
    const list = byDriver.get(e.driverId) || [];
    list.push(e);
    byDriver.set(e.driverId, list);
  });

  const posEntries = entries.filter(e => e.recipientType === 'pos');
  const b2bEntries = entries.filter(e => e.recipientType === 'b2b');

  const totalDelivered = entries.filter(e => e.deliveredAt).length;
  const totalConfirmed = entries.filter(e => e.recipientConfirmed).length;
  const totalItems = entries.reduce((sum, e) => sum + e.items.reduce((s, i) => s + i.quantity, 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base md:text-lg font-bold uppercase tracking-wider">Rejestr Dostaw</h2>
          <p className="text-xs text-muted-foreground mt-1">Rejestr wszystkich tras dostaw z podziałem na POS i B2B.</p>
        </div>
        <LifecycleFilter value={view} onChange={setView} />
      </div>
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-black text-brand-black">{entries.length}</p>
          <p className="text-xs text-muted-foreground uppercase font-bold">Łącznie tras</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-black text-brand-black">{totalDelivered}</p>
          <p className="text-xs text-muted-foreground uppercase font-bold">Dostarczonych</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-black text-brand-black">{totalConfirmed}</p>
          <p className="text-xs text-muted-foreground uppercase font-bold">Potwierdzonych</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-black text-brand-black">{totalItems}</p>
          <p className="text-xs text-muted-foreground uppercase font-bold">Produktów</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="all">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all" className="text-xs md:text-sm">Wszystkie ({entries.length})</TabsTrigger>
          <TabsTrigger value="pos" className="text-xs md:text-sm flex items-center gap-1">
            <Store className="w-3 h-3" /> POS ({posEntries.length})
          </TabsTrigger>
          <TabsTrigger value="b2b" className="text-xs md:text-sm flex items-center gap-1">
            <Building2 className="w-3 h-3" /> B2B ({b2bEntries.length})
          </TabsTrigger>
        </TabsList>

        {['all', 'pos', 'b2b'].map(tab => (
          <TabsContent key={tab} value={tab} className="space-y-3 mt-4">
            {(tab === 'all' ? entries : tab === 'pos' ? posEntries : b2bEntries).map(entry => (
              <Card key={entry.id} className="border">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Truck className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        <span className="font-bold text-sm text-brand-black">{entry.driverName}</span>
                        <Badge variant="outline" className="text-xs">
                          {entry.recipientType === 'b2b' ? 'B2B' : 'POS'}
                        </Badge>
                        {entry.archivedAt && (
                          <Badge variant="outline" className="text-xs gap-1 bg-muted">
                            <Archive className="w-3 h-3" /> Archiwum
                          </Badge>
                        )}
                        {isArtifactReason(entry.archiveReason) && (
                          <Badge variant="outline" className="text-xs gap-1">
                            <Archive className="w-3 h-3" /> Ukryty artefakt
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        → {entry.recipientName}
                      </p>
                      {entry.archivedAt && entry.archiveReason && (
                        <p className="text-xs text-muted-foreground mt-1">Powód ukrycia: {entry.archiveReason}</p>
                      )}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {entry.items.map((item, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {item.flavorName}: {item.quantity}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1">
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(entry.deliveryDate), 'd MMM', { locale: pl })}
                        </p>
                        <ArchiveActionMenu
                          table="delivery_points"
                          id={entry.id}
                          isArchived={!!entry.archivedAt}
                          recordLabel="Dostawa"
                        />
                      </div>
                      {entry.deliveredAt ? (
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1">
                          <CheckCircle className="w-3 h-3" />
                          {entry.recipientConfirmed ? 'Potw.' : 'Dost.'}
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-800 border-amber-300 gap-1">
                          <Clock className="w-3 h-3" /> W drodze
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            {(tab === 'all' ? entries : tab === 'pos' ? posEntries : b2bEntries).length === 0 && (
              <p className="text-center text-muted-foreground py-8">Brak wpisów</p>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
