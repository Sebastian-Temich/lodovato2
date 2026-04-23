import { useState } from 'react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { ShoppingCart, Trash2, CalendarIcon, Clock } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { CartItem } from '@/types/admin';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useRipeningFlavors } from '@/hooks/useRipeningFlavors';

interface CartDrawerProps {
  items: CartItem[];
  onRemoveItem: (flavorId: string) => void;
  onClearCart: () => void;
  onSubmitOrder: (deliveryDate: Date, notes: string) => Promise<void>;
  isSubmitting?: boolean;
}

export function CartDrawer({ items, onRemoveItem, onClearCart, onSubmitOrder, isSubmitting }: CartDrawerProps) {
  const { toast } = useToast();
  const { data: ripeningInfo = {} } = useRipeningFlavors();
  const [isOpen, setIsOpen] = useState(false);
  const [deliveryDate, setDeliveryDate] = useState<Date>();
  const [notes, setNotes] = useState('');
  const [showRipeningAlert, setShowRipeningAlert] = useState(false);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.quantity * item.price, 0);

  const ripeningInCart = items.filter(i => ripeningInfo[i.flavorId]?.hasRipening);

  const performSubmit = async () => {
    if (!deliveryDate) return;
    await onSubmitOrder(deliveryDate, notes);
    setDeliveryDate(undefined);
    setNotes('');
    setIsOpen(false);
  };

  const handleSubmit = async () => {
    if (!deliveryDate) {
      toast({
        title: 'Wybierz datę dostawy',
        description: 'Data dostawy jest wymagana',
        variant: 'destructive',
      });
      return;
    }

    // Alert (NIE blokada) gdy w koszyku są partie w fazie dojrzewania <18h
    if (ripeningInCart.length > 0) {
      setShowRipeningAlert(true);
      return;
    }

    await performSubmit();
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" className="relative">
          <ShoppingCart className="w-5 h-5" />
          {totalItems > 0 && (
            <Badge className="absolute -top-2 -right-2 bg-brand-black text-white w-6 h-6 p-0 flex items-center justify-center">
              {totalItems}
            </Badge>
          )}
        </Button>
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-black text-xl uppercase tracking-wide flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" />
            Koszyk ({totalItems})
          </SheetTitle>
        </SheetHeader>

        <div className="flex flex-col h-full mt-6">
          {items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-muted-foreground text-center">Koszyk jest pusty</p>
            </div>
          ) : (
            <>
              {/* Items List */}
              <div className="flex-1 space-y-3 overflow-y-auto">
                {items.map((item) => (
                  <div
                    key={item.flavorId}
                    className="flex items-center justify-between p-3 rounded-lg border-2 border-brand-black/10"
                  >
                    <div>
                      <h4 className="font-bold text-brand-black">{item.flavorName}</h4>
                      <p className="text-sm text-muted-foreground">
                        {item.quantity} × {item.price} zł = <span className="font-bold">{item.quantity * item.price} zł</span>
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onRemoveItem(item.flavorId)}
                    >
                      <Trash2 className="w-4 h-4 text-brand-red" />
                    </Button>
                  </div>
                ))}

                {/* Delivery Date */}
                <div className="space-y-2 pt-4 border-t">
                  <Label>Data dostawy</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          'w-full justify-start text-left font-normal',
                          !deliveryDate && 'text-muted-foreground'
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {deliveryDate ? format(deliveryDate, 'PPP', { locale: pl }) : 'Wybierz datę'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={deliveryDate}
                        onSelect={setDeliveryDate}
                        disabled={(date) => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          return date < today;
                        }}
                        initialFocus
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label>Uwagi do zamówienia</Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Opcjonalne uwagi..."
                    rows={3}
                  />
                </div>
              </div>

              {/* Summary & Actions */}
              <div className="pt-4 border-t space-y-4 pb-6">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase text-muted-foreground">Suma</span>
                  <span className="text-2xl font-black text-brand-black">{totalPrice} zł</span>
                </div>

                <Button variant="brand" size="lg" className="w-full" onClick={handleSubmit} disabled={isSubmitting}>
                  {isSubmitting ? 'SKŁADANIE...' : 'ZŁÓŻ ZAMÓWIENIE'}
                </Button>

                <Button variant="outline" className="w-full" onClick={onClearCart}>
                  Wyczyść koszyk
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>

      {/* Alert (NIE blokada): partie w fazie dojrzewania <18h */}
      <AlertDialog open={showRipeningAlert} onOpenChange={setShowRipeningAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              Świeże partie w zamówieniu
            </AlertDialogTitle>
            <AlertDialogDescription>
              Niektóre smaki w koszyku ({ripeningInCart.map(i => i.flavorName).join(', ')}) mogą pochodzić z partii w fazie <strong>dojrzewania (&lt;18h od produkcji)</strong>.
              Zamówienie można złożyć — logistyka zostanie poinformowana o świeżości.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Anuluj</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                setShowRipeningAlert(false);
                await performSubmit();
              }}
            >
              Złóż zamówienie mimo to
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
}
