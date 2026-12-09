import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Edit2, Loader2 } from 'lucide-react';
import { useUpdateB2BOrderItems, type AdminB2BOrder } from '@/hooks/useAdminB2BOrders';
import { toast } from 'sonner';

/** Kopia pozycji zamówienia: okno nie zmienia obiektów z cache React Query (W-54/K3, B-322). */
function kopiaPozycji(items: AdminB2BOrder['items']): AdminB2BOrder['items'] {
  return items.map((item) => ({ ...item }));
}

export function EditB2BOrderModal({ order }: { order: AdminB2BOrder }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(() => kopiaPozycji(order.items));
  const updateItems = useUpdateB2BOrderItems();

  // Każde otwarcie zaczyna od stanu z bazy; zmiany porzucone przy zamknięciu bez zapisu znikają (W-54/K2).
  const handleOpenChange = (next: boolean) => {
    if (next) setItems(kopiaPozycji(order.items));
    setOpen(next);
  };

  // W-75 B8: najmniejsza ilość pozycji to 1; przy 0 komunikat przy polu i brak zapisu.
  const bezIlosci = items.some((item) => item.quantity < 1);

  const handleSave = async () => {
    if (bezIlosci) return;
    try {
      await updateItems.mutateAsync({
        orderId: order.id,
        clientId: order.clientId,
        items,
      });
      toast.success('Zaktualizowano ilości w zamówieniu');
      setOpen(false);
    } catch {
      toast.error('Błąd podczas aktualizacji zamówienia');
    }
  };

  const handleChange = (idx: number, qty: string) => {
    const val = Math.max(0, parseInt(qty, 10) || 0);
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, quantity: val } : item)));
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-7 text-xs ml-2">
          <Edit2 className="w-3 h-3 mr-1" /> Edytuj
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edycja zamówienia B2B</DialogTitle>
          {/* Opis tylko dla czytników ekranu (W-77 pkt 3): wygląd okna bez zmian. */}
          <DialogDescription className="sr-only">Zmień ilości pozycji i zapisz zmiany.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {items.map((item, idx) => {
            const bladIlosci = item.quantity < 1;
            const idBledu = `ilosc-blad-${idx}`;
            return (
              <div key={item.flavorId} className="border-b pb-2 text-sm">
                <div className="flex justify-between items-center">
                  <span>{item.flavorName}</span>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="1"
                      className="w-20 form-input"
                      aria-label={`Ilość: ${item.flavorName}`}
                      value={item.quantity}
                      aria-invalid={bladIlosci || undefined}
                      aria-describedby={bladIlosci ? idBledu : undefined}
                      onChange={(e) => handleChange(idx, e.target.value)}
                    />
                    <span>szt</span>
                  </div>
                </div>
                {bladIlosci && (
                  <p id={idBledu} className="mt-1 text-right text-xs text-destructive">
                    Ilość musi być większa od zera.
                  </p>
                )}
              </div>
            );
          })}
          <Button onClick={handleSave} disabled={updateItems.isPending || bezIlosci} className="w-full">
            {updateItems.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Zapisz Zmiany
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
