import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { CheckCircle, Package } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CartItem } from '@/types/admin';
import { numerZamowienia } from '@/lib/numerZamowienia';

interface OrderConfirmationModalProps {
  open: boolean;
  onClose: () => void;
  onGoToOrders: () => void;
  orderId?: string;
  /** Numer z wyniku submit_b2b_order (N12); bez niego (stara baza) dzisiejszy skrót. */
  orderNumber?: string | null;
  items: CartItem[];
  deliveryDate?: Date;
}

export function OrderConfirmationModal({
  open,
  onClose,
  onGoToOrders,
  orderId,
  orderNumber,
  items,
  deliveryDate,
}: OrderConfirmationModalProps) {
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.quantity * item.price, 0);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <div className="flex flex-col items-center gap-3 pt-2">
            <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <DialogTitle className="text-xl font-black text-center">
              Zamówienie złożone!
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {orderId && (
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Numer zamówienia</p>
              <p className="text-2xl font-black tracking-wider break-all">
                {numerZamowienia({ id: orderId, order_number: orderNumber }, 'koniec4', { przedSkrotem: '#' })}
              </p>
            </div>
          )}

          <div className="space-y-2 border rounded-lg p-3">
            {items.map((item) => (
              <div key={item.flavorId} className="flex justify-between text-sm">
                <span className="truncate mr-2">{item.flavorName}</span>
                <span className="font-bold flex-shrink-0">{item.quantity} szt</span>
              </div>
            ))}
            <div className="pt-2 border-t flex justify-between text-sm font-bold">
              <span>{totalItems} kuwet</span>
              <span>{totalPrice} zł</span>
            </div>
          </div>

          {deliveryDate && (
            <p className="text-center text-sm text-muted-foreground">
              <Package className="w-4 h-4 inline mr-1" />
              Dostawa: {format(deliveryDate, 'd MMMM yyyy', { locale: pl })}
            </p>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <Button variant="brand" onClick={onGoToOrders} className="w-full">
              Moje zamówienia
            </Button>
            <Button variant="outline" onClick={onClose} className="w-full">
              Zamknij
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
