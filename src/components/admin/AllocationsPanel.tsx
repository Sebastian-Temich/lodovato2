import { useId, useState } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { OknoPotwierdzenia } from '@/components/wspolne/OknoPotwierdzenia';
import {
  useAdminAllocations,
  useAddAllocation,
  useUpdateAllocation,
  useDeleteAllocation,
  type AdminAllocation,
} from '@/hooks/useB2B';
import { useAdminFlavors } from '@/hooks/useAdmin';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

function useB2BClients() {
  return useQuery({
    queryKey: ['b2b-clients'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'b2b_client');
      if (error) throw error;

      const userIds = (data ?? []).map((r) => r.user_id);
      if (userIds.length === 0) return [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, name, email')
        .in('user_id', userIds);

      return (profiles ?? []).map((p) => ({
        id: p.user_id,
        name: p.name,
        email: p.email,
      }));
    },
  });
}

export function AllocationsPanel() {
  const { toast } = useToast();
  const { data: allocations = [], isLoading } = useAdminAllocations();
  const { data: flavors = [] } = useAdminFlavors();
  const { data: clients = [] } = useB2BClients();
  const addAllocation = useAddAllocation();
  const updateAllocation = useUpdateAllocation();
  const deleteAllocation = useDeleteAllocation();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editItem, setEditItem] = useState<AdminAllocation | null>(null);
  const [doUsuniecia, setDoUsuniecia] = useState<AdminAllocation | null>(null);
  // Etykiety pól powiązane z polami (W-77 pkt 3): listy wyboru i liczby mają nazwę dostępną.
  const idPol = useId();

  // Add form state
  const [clientId, setClientId] = useState('');
  const [flavorId, setFlavorId] = useState('');
  const [maxQty, setMaxQty] = useState('');
  const [period, setPeriod] = useState('weekly');

  const resetForm = () => {
    setClientId('');
    setFlavorId('');
    setMaxQty('');
    setPeriod('weekly');
  };

  const handleAdd = async () => {
    if (!clientId || !flavorId || !maxQty) {
      toast({ title: 'Uzupełnij wszystkie pola', variant: 'destructive' });
      return;
    }
    try {
      await addAllocation.mutateAsync({
        clientId,
        flavorId,
        maxQuantity: Number(maxQty),
        period,
      });
      toast({ title: 'Alokacja dodana' });
      resetForm();
      setIsAddOpen(false);
    } catch {
      toast({ title: 'Błąd dodawania alokacji', variant: 'destructive' });
    }
  };

  const handleUpdate = async () => {
    if (!editItem || !maxQty) return;
    try {
      await updateAllocation.mutateAsync({
        id: editItem.id,
        maxQuantity: Number(maxQty),
        period,
      });
      toast({ title: 'Alokacja zaktualizowana' });
      setEditItem(null);
      resetForm();
    } catch {
      toast({ title: 'Błąd aktualizacji', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAllocation.mutateAsync(id);
      toast({ title: 'Alokacja usunięta' });
    } catch {
      toast({ title: 'Błąd usuwania', variant: 'destructive' });
    }
  };

  const b2bFlavors = flavors.filter((f) => f.isB2BAvailable && f.isActive);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-black uppercase tracking-wide">
          Pule Dostępności (Alokacje)
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">Zarządzanie alokacjami smaków widocznymi dla klientów B2B.</p>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button variant="brand" size="sm" onClick={resetForm}>
              <Plus className="w-4 h-4 mr-2" />
              Dodaj
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Dodaj alokację</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor={`${idPol}-klient`}>Klient B2B</Label>
                <Select value={clientId} onValueChange={setClientId}>
                  <SelectTrigger id={`${idPol}-klient`}>
                    <SelectValue placeholder="Wybierz klienta" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({c.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${idPol}-smak`}>Smak</Label>
                <Select value={flavorId} onValueChange={setFlavorId}>
                  <SelectTrigger id={`${idPol}-smak`}>
                    <SelectValue placeholder="Wybierz smak" />
                  </SelectTrigger>
                  <SelectContent>
                    {b2bFlavors.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${idPol}-limit`}>Limit (kuwety)</Label>
                <Input
                  id={`${idPol}-limit`}
                  type="number"
                  min={1}
                  value={maxQty}
                  onChange={(e) => setMaxQty(e.target.value)}
                  placeholder="np. 10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${idPol}-okres`}>Okres</Label>
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger id={`${idPol}-okres`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Tygodniowy</SelectItem>
                    <SelectItem value="monthly">Miesięczny</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="brand" className="w-full" onClick={handleAdd} disabled={addAllocation.isPending}>
                {addAllocation.isPending ? 'Dodawanie...' : 'Dodaj alokację'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <p className="text-muted-foreground text-center py-8">Ładowanie...</p>
        ) : allocations.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">Brak alokacji. Dodaj pierwszą.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Klient</TableHead>
                  <TableHead>Smak</TableHead>
                  <TableHead className="text-center">Limit</TableHead>
                  <TableHead className="text-center">Okres</TableHead>
                  <TableHead className="text-right">Akcje</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allocations.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.clientName}</TableCell>
                    <TableCell>{a.flavorName}</TableCell>
                    <TableCell className="text-center font-bold">{a.maxQuantity}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary">
                        {a.period === 'weekly' ? 'Tydzień' : 'Miesiąc'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edytuj alokację: ${a.clientName}, ${a.flavorName}`}
                          onClick={() => {
                            setEditItem(a);
                            setMaxQty(String(a.maxQuantity));
                            setPeriod(a.period);
                          }}
                        >
                          <Edit2 aria-hidden="true" className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Usuń alokację: ${a.clientName}, ${a.flavorName}`}
                          onClick={() => setDoUsuniecia(a)}
                        >
                          <Trash2 aria-hidden="true" className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Edit Dialog */}
        <Dialog open={!!editItem} onOpenChange={(open) => !open && setEditItem(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edytuj alokację</DialogTitle>
            </DialogHeader>
            {editItem && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {editItem.clientName} — {editItem.flavorName}
                </p>
                <div className="space-y-2">
                  <Label htmlFor={`${idPol}-limit-edycja`}>Limit (kuwety)</Label>
                  <Input
                    id={`${idPol}-limit-edycja`}
                    type="number"
                    min={1}
                    value={maxQty}
                    onChange={(e) => setMaxQty(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${idPol}-okres-edycja`}>Okres</Label>
                  <Select value={period} onValueChange={setPeriod}>
                    <SelectTrigger id={`${idPol}-okres-edycja`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Tygodniowy</SelectItem>
                      <SelectItem value="monthly">Miesięczny</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button variant="brand" className="w-full" onClick={handleUpdate} disabled={updateAllocation.isPending}>
                  {updateAllocation.isPending ? 'Zapisywanie...' : 'Zapisz zmiany'}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <OknoPotwierdzenia
          otwarte={!!doUsuniecia}
          onZmianaOtwarcia={(o) => !o && setDoUsuniecia(null)}
          tytul="Usunąć alokację?"
          opis={
            doUsuniecia
              ? `Alokacja smaku ${doUsuniecia.flavorName} dla klienta ${doUsuniecia.clientName} (limit ${doUsuniecia.maxQuantity} kuwet) zostanie usunięta.`
              : ''
          }
          etykietaPotwierdzenia="Usuń"
          onPotwierdz={() => (doUsuniecia ? handleDelete(doUsuniecia.id) : undefined)}
        />
      </CardContent>
    </Card>
  );
}
