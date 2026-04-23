import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Warehouse, Plus } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

function useDryProductsAdmin() {
  return useQuery({
    queryKey: ['admin-dry-products'],
    queryFn: async () => {
      const { data, error } = await supabase.from('dry_products').select('*').order('name');
      if (error) throw error;
      return data;
    },
  });
}

function useDryShortages() {
  return useQuery({
    queryKey: ['admin-dry-shortages'],
    queryFn: async () => {
      // Get latest report per location
      const { data: reports } = await supabase
        .from('dry_stock_reports')
        .select('id, location_id')
        .order('created_at', { ascending: false })
        .limit(50);

      if (!reports?.length) return [];

      const reportIds = reports.map(r => r.id);
      const [itemsRes, locsRes, prodsRes] = await Promise.all([
        supabase.from('dry_stock_report_items').select('*').in('report_id', reportIds),
        supabase.from('pos_locations').select('id, name').eq('type', 'pos'),
        supabase.from('dry_products').select('id, name'),
      ]);

      const locMap: Record<string, string> = {};
      (locsRes.data ?? []).forEach(l => { locMap[l.id] = l.name; });
      const prodMap: Record<string, string> = {};
      (prodsRes.data ?? []).forEach(p => { prodMap[p.id] = p.name; });
      const reportLocMap: Record<string, string> = {};
      reports.forEach(r => { reportLocMap[r.id] = r.location_id; });

      return (itemsRes.data ?? [])
        .filter(i => i.shortage_qty > 0)
        .map(i => ({
          id: i.id,
          locationName: locMap[reportLocMap[i.report_id]] ?? '?',
          productName: prodMap[i.product_id] ?? '?',
          currentQty: i.current_qty,
          optimalQty: i.optimal_qty,
          shortageQty: i.shortage_qty,
        }));
    },
  });
}

export function AdminDryStorage() {
  const { data: products = [], isLoading: prodsLoading } = useDryProductsAdmin();
  const { data: shortages = [], isLoading: shortLoading } = useDryShortages();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [newName, setNewName] = useState('');
  const [newOptimal, setNewOptimal] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);

  const addProduct = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('dry_products').insert({ name: newName, optimal_qty: newOptimal });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-dry-products'] });
      toast({ title: 'Dodano produkt' });
      setNewName('');
      setNewOptimal(0);
      setDialogOpen(false);
    },
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, current }: { id: string; current: boolean }) => {
      const { error } = await supabase.from('dry_products').update({ is_active: !current }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-dry-products'] }),
  });

  if (prodsLoading) return <Skeleton className="h-96 rounded-xl" />;

  return (
    <Tabs defaultValue="products" className="space-y-4">
      <TabsList>
        <TabsTrigger value="products">Produkty</TabsTrigger>
        <TabsTrigger value="shortages">Braki ({shortages.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="products">
        <Card className="border-2">
          <CardHeader className="p-4 md:p-6 pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm md:text-base font-bold uppercase tracking-wider flex items-center gap-2">
              <Warehouse className="w-4 h-4" /> Produkty Suche
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">Zarządzanie asortymentem produktów suchych — dodawanie, edycja i dezaktywacja.</p>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="w-4 h-4 mr-1" /> Dodaj</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Nowy produkt suchy</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div>
                    <Label>Nazwa</Label>
                    <Input value={newName} onChange={e => setNewName(e.target.value)} />
                  </div>
                  <div>
                    <Label>Ilość optymalna</Label>
                    <Input type="number" value={newOptimal} onChange={e => setNewOptimal(Number(e.target.value))} />
                  </div>
                  <Button onClick={() => addProduct.mutate()} disabled={!newName.trim()}>Zapisz</Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent className="p-3 md:p-6 pt-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produkt</TableHead>
                  <TableHead className="text-right">Optymalna ilość</TableHead>
                  <TableHead className="text-center">Aktywny</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-right">{p.optimal_qty}</TableCell>
                    <TableCell className="text-center">
                      <Switch checked={p.is_active} onCheckedChange={() => toggleActive.mutate({ id: p.id, current: p.is_active })} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="shortages">
        <Card className="border-2">
          <CardHeader className="p-4 md:p-6 pb-2">
            <CardTitle className="text-sm md:text-base font-bold uppercase tracking-wider">Braki magazynu suchego</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">Zestawienie braków w punktach sprzedaży względem stanów optymalnych.</p>
          </CardHeader>
          <CardContent className="p-3 md:p-6 pt-0 overflow-x-auto">
            {shortLoading ? <Skeleton className="h-40" /> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>POS</TableHead>
                    <TableHead>Produkt</TableHead>
                    <TableHead className="text-right">Aktualny</TableHead>
                    <TableHead className="text-right">Optymalny</TableHead>
                    <TableHead className="text-right">Brak</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shortages.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">Brak braków</TableCell>
                    </TableRow>
                  ) : (
                    shortages.map(s => (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium">{s.locationName}</TableCell>
                        <TableCell>{s.productName}</TableCell>
                        <TableCell className="text-right">{s.currentQty}</TableCell>
                        <TableCell className="text-right">{s.optimalQty}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="destructive">{s.shortageQty}</Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
