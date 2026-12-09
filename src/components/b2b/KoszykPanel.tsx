import { useId, useState } from 'react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { ShoppingCart, Trash2, CalendarIcon, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
import { podsumujKoszyk } from './koszyk';

interface KoszykPanelProps {
  items: CartItem[];
  onRemoveItem: (flavorId: string) => void;
  onClearCart: () => void;
  onSubmitOrder: (deliveryDate: Date, notes: string) => Promise<void>;
  isSubmitting?: boolean;
  /** Data dostawy i uwagi trzyma strona, żeby przetrwały przejście koszyk ↔ katalog (jak w szufladzie). */
  deliveryDate: Date | undefined;
  onDeliveryDateChange: (data: Date | undefined) => void;
  notes: string;
  onNotesChange: (uwagi: string) => void;
  className?: string;
}

/**
 * Koszyk klienta hurtowego w układzie dotykowym v2 (W-68; `CartBody` z B2BV2.jsx): na telefonie widok
 * „Koszyk”, na tablecie panel obok katalogu. Logika i teksty dzisiejszej szuflady koszyka (F-25):
 * data dostawy z kalendarza, uwagi, suma, „ZŁÓŻ ZAMÓWIENIE”, ostrzeżenie o partiach w dojrzewaniu.
 */
export function KoszykPanel({
  items,
  onRemoveItem,
  onClearCart,
  onSubmitOrder,
  isSubmitting,
  deliveryDate,
  onDeliveryDateChange: setDeliveryDate,
  notes,
  onNotesChange: setNotes,
  className,
}: KoszykPanelProps) {
  const { toast } = useToast();
  const { data: ripeningInfo = {} } = useRipeningFlavors();
  const [showRipeningAlert, setShowRipeningAlert] = useState(false);
  const idTytulu = useId();
  const idUwag = useId();
  const idDaty = useId();
  const idPrzyciskuDaty = useId();

  const { sztuki: totalItems, suma: totalPrice } = podsumujKoszyk(items);

  const ripeningInCart = items.filter((i) => ripeningInfo[i.flavorId]?.hasRipening);

  const performSubmit = async () => {
    if (!deliveryDate) return;
    await onSubmitOrder(deliveryDate, notes);
    setDeliveryDate(undefined);
    setNotes('');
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
    <section
      aria-labelledby={idTytulu}
      data-koszyk
      className={cn('flex flex-col gap-4 rounded-2xl border-[2px] border-border bg-white p-4 md:p-5', className)}
    >
      <h2 id={idTytulu} className="flex items-center gap-2 text-lg font-black uppercase tracking-wide">
        <ShoppingCart aria-hidden="true" className="h-5 w-5" />
        Koszyk ({totalItems})
      </h2>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
          <ShoppingCart aria-hidden="true" className="h-9 w-9" />
          <p>Koszyk jest pusty</p>
        </div>
      ) : (
        <>
          {/* Items List */}
          <div className="flex flex-col gap-2">
            {items.map((item) => (
              <div
                key={item.flavorId}
                className="flex items-center justify-between gap-2 rounded-xl border border-border p-3"
              >
                <div className="min-w-0">
                  <h4 className="truncate font-bold text-brand-black">{item.flavorName}</h4>
                  <p className="text-sm text-muted-foreground">
                    {item.quantity} × {item.price} zł = <span className="font-bold">{item.quantity * item.price} zł</span>
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-12 w-12 shrink-0"
                  aria-label={`Usuń z koszyka: ${item.flavorName}`}
                  onClick={() => onRemoveItem(item.flavorId)}
                >
                  <Trash2 aria-hidden="true" className="h-5 w-5 text-brand-red" />
                </Button>
              </div>
            ))}
          </div>

          {/* Delivery Date */}
          <div className="space-y-2 border-t pt-4">
            <Label id={idDaty}>Data dostawy</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id={idPrzyciskuDaty}
                  // Nazwa: etykieta i wybrana data (albo „Wybierz datę”), W-77 pkt 3.
                  aria-labelledby={`${idDaty} ${idPrzyciskuDaty}`}
                  variant="outline"
                  className={cn('h-12 w-full justify-start text-left font-normal', !deliveryDate && 'text-muted-foreground')}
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
            <Label htmlFor={idUwag}>Uwagi do zamówienia</Label>
            <Textarea
              id={idUwag}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Opcjonalne uwagi..."
              rows={2}
              className="resize-none rounded-xl"
            />
          </div>

          {/* Summary & Actions */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase text-muted-foreground">Suma</span>
              <span className="text-2xl font-black text-brand-black">{totalPrice} zł</span>
            </div>

            <Button
              variant="brand"
              size="lg"
              className="h-14 w-full text-base"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'SKŁADANIE...' : 'ZŁÓŻ ZAMÓWIENIE'}
            </Button>

            <Button variant="outline" className="h-12 w-full" onClick={onClearCart}>
              Wyczyść koszyk
            </Button>
          </div>
        </>
      )}

      {/* Alert (NIE blokada): partie w fazie dojrzewania <18h */}
      <AlertDialog open={showRipeningAlert} onOpenChange={setShowRipeningAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              Świeże partie w zamówieniu
            </AlertDialogTitle>
            <AlertDialogDescription>
              Niektóre smaki w koszyku ({ripeningInCart.map((i) => i.flavorName).join(', ')}) mogą pochodzić z partii w fazie <strong>dojrzewania (&lt;18h od produkcji)</strong>.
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
    </section>
  );
}
