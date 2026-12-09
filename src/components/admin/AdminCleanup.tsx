import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArchiveActionMenu } from '@/components/common/ArchiveActionMenu';
import { AlertTriangle, Copy, Clock, Truck } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { pl } from 'date-fns/locale';
import { numerZamowienia, zapytanieZNumerem } from '@/lib/numerZamowienia';

interface StareZamowienieB2B {
  id: string;
  status: string;
  created_at: string;
  client_id: string;
  notes: string | null;
  order_number?: string | null;
}

function useStaleSubmittedB2B() {
  return useQuery({
    queryKey: ['admin-cleanup', 'stale-b2b'],
    queryFn: async () => {
      const cutoff = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
      // N12 (W-61/K12, ADR-030 pkt 12): stara baza bez order_number → jedno ponowienie bez tej kolumny.
      const { data, error } = await zapytanieZNumerem((zNumerem) =>
        supabase
          .from('b2b_orders')
          .select(zNumerem ? 'id, status, created_at, client_id, notes, order_number' : 'id, status, created_at, client_id, notes')
          .eq('status', 'submitted')
          .is('archived_at', null)
          .lt('created_at', cutoff)
          .order('created_at', { ascending: true })
          .limit(100),
      );
      if (error) throw error;
      return (data as StareZamowienieB2B[] | null) || [];
    },
  });
}

function useStaleSubmittedPOS() {
  return useQuery({
    queryKey: ['admin-cleanup', 'stale-pos'],
    queryFn: async () => {
      const cutoff = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
      const { data, error } = await supabase
        .from('pos_requests')
        .select('id, status, created_at, location_id, notes, pos_locations(name)')
        .eq('status', 'submitted')
        .is('archived_at', null)
        .lt('created_at', cutoff)
        .order('created_at', { ascending: true })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
  });
}

function useStaleDeliveries() {
  return useQuery({
    queryKey: ['admin-cleanup', 'stale-deliveries'],
    queryFn: async () => {
      const cutoff = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
      const { data, error } = await supabase
        .from('delivery_points')
        .select('id, name, address, status, delivery_date, created_at')
        .eq('status', 'pending')
        .is('archived_at', null)
        .lt('created_at', cutoff)
        .order('created_at', { ascending: true })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
  });
}

export function AdminCleanup() {
  const { data: staleB2B = [], isLoading: l1 } = useStaleSubmittedB2B();
  const { data: stalePOS = [], isLoading: l2 } = useStaleSubmittedPOS();
  const { data: staleDeliveries = [], isLoading: l3 } = useStaleDeliveries();

  const totalSuspicious = staleB2B.length + stalePOS.length + staleDeliveries.length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base md:text-lg font-bold uppercase tracking-wider">Porządkowanie danych</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Podejrzane rekordy do ręcznego rozpatrzenia. Nic nie dzieje się automatycznie — admin decyduje, co archiwizować.
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          Usunięcie artefaktu oznacza ukrycie z widoków operacyjnych, bez trwałego kasowania.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-black text-brand-black">{totalSuspicious}</p>
          <p className="text-xs text-muted-foreground uppercase font-bold">Łącznie podejrzanych</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-black text-amber-700">{staleB2B.length}</p>
          <p className="text-xs text-muted-foreground uppercase font-bold">Stare B2B</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-black text-amber-700">{stalePOS.length}</p>
          <p className="text-xs text-muted-foreground uppercase font-bold">Stare POS</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-black text-amber-700">{staleDeliveries.length}</p>
          <p className="text-xs text-muted-foreground uppercase font-bold">Stare dostawy</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="b2b">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="b2b" className="text-xs md:text-sm gap-1">
            <Clock className="w-3 h-3" /> B2B &gt;14 dni ({staleB2B.length})
          </TabsTrigger>
          <TabsTrigger value="pos" className="text-xs md:text-sm gap-1">
            <Clock className="w-3 h-3" /> POS &gt;14 dni ({stalePOS.length})
          </TabsTrigger>
          <TabsTrigger value="deliveries" className="text-xs md:text-sm gap-1">
            <Truck className="w-3 h-3" /> Dostawy &gt;7 dni ({staleDeliveries.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="b2b" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Zamówienia B2B w statusie „submitted" starsze niż 14 dni
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {l1 ? <Skeleton className="h-32" /> : staleB2B.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">Brak podejrzanych rekordów ✓</p>
              ) : staleB2B.map((o: any) => (
                <div key={o.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="min-w-0">
                    <p className="font-bold text-sm font-mono break-all">
                      {numerZamowienia(o, 'poczatek8', { poSkrocie: '…' })}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(o.created_at), 'd MMM yyyy', { locale: pl })} ·{' '}
                      {formatDistanceToNow(new Date(o.created_at), { locale: pl, addSuffix: true })}
                    </p>
                    {o.notes && <p className="text-xs italic mt-1">📝 {o.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant="secondary">submitted</Badge>
                    <ArchiveActionMenu
                      table="b2b_orders"
                      id={o.id}
                      isArchived={false}
                      defaultReason="Stary rekord testowy / zawieszony >14 dni"
                      recordLabel="Zamówienie B2B"
                      variant="cleanup"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pos" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Zapotrzebowania POS w statusie „submitted" starsze niż 14 dni
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {l2 ? <Skeleton className="h-32" /> : stalePOS.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">Brak podejrzanych rekordów ✓</p>
              ) : stalePOS.map((o: any) => (
                <div key={o.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="min-w-0">
                    <p className="font-bold text-sm">{o.pos_locations?.name || 'Punkt'}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(o.created_at), 'd MMM yyyy', { locale: pl })} ·{' '}
                      {formatDistanceToNow(new Date(o.created_at), { locale: pl, addSuffix: true })}
                    </p>
                    {o.notes && <p className="text-xs italic mt-1">📝 {o.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant="secondary">submitted</Badge>
                    <ArchiveActionMenu
                      table="pos_requests"
                      id={o.id}
                      isArchived={false}
                      defaultReason="Stary rekord testowy / zawieszony >14 dni"
                      recordLabel="Zapotrzebowanie POS"
                      variant="cleanup"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="deliveries" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Punkty dostaw „pending" starsze niż 7 dni
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {l3 ? <Skeleton className="h-32" /> : staleDeliveries.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">Brak podejrzanych rekordów ✓</p>
              ) : staleDeliveries.map((d: any) => (
                <div key={d.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="min-w-0">
                    <p className="font-bold text-sm">{d.name}</p>
                    <p className="text-xs text-muted-foreground">{d.address}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Utworzono {formatDistanceToNow(new Date(d.created_at), { locale: pl, addSuffix: true })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant="secondary">pending</Badge>
                    <ArchiveActionMenu
                      table="delivery_points"
                      id={d.id}
                      isArchived={false}
                      defaultReason="Niedokończona dostawa testowa / zawieszona >7 dni"
                      recordLabel="Punkt dostawy"
                      variant="cleanup"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
