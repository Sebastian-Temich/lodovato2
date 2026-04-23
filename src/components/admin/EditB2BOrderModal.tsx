import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Edit2, Loader2 } from 'lucide-react';
import { useUpdateB2BOrderItems, type AdminB2BOrder } from '@/hooks/useAdminB2BOrders';
import { toast } from 'sonner';

export function EditB2BOrderModal({ order }: { order: AdminB2BOrder }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(order.items);
  const updateItems = useUpdateB2BOrderItems();

  const handleSave = async () => {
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
    const newItems = [...items];
    newItems[idx].quantity = val;
    setItems(newItems);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-7 text-xs ml-2">
          <Edit2 className="w-3 h-3 mr-1" /> Edytuj
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edycja zamówienia B2B</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {items.map((item, idx) => (
            <div key={item.flavorId} className="flex justify-between items-center text-sm border-b pb-2">
              <span>{item.flavorName}</span>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="0"
                  className="w-20 form-input"
                  value={item.quantity}
                  onChange={(e) => handleChange(idx, e.target.value)}
                />
                <span>szt</span>
              </div>
            </div>
          ))}
          <Button onClick={handleSave} disabled={updateItems.isPending} className="w-full">
            {updateItems.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Zapisz Zmiany
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
