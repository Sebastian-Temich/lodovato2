import { useState } from 'react';
import { Minus, Plus, IceCream } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Flavor } from '@/hooks/useFlavors';
import { useAddBatch } from '@/hooks/useBatches';
import { toast } from 'sonner';

interface ProductionModalProps {
  flavor: Flavor | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProductionModal({ flavor, open, onOpenChange }: ProductionModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [batchType, setBatchType] = useState<'full' | 'leftover'>('full');
  const [weightNetTotal, setWeightNetTotal] = useState('');
  const [notes, setNotes] = useState('');
  const addBatch = useAddBatch();

  const handleQuantityChange = (delta: number) => {
    setQuantity(prev => Math.max(1, prev + delta));
  };

  const resetForm = (nextType?: 'full' | 'leftover') => {
    setQuantity(1);
    setBatchType(nextType ?? 'full');
    setWeightNetTotal('');
    setNotes('');
  };

  const handleSubmit = async (closeAfter: boolean) => {
    if (!flavor) return;

    let weightGrams: number;
    if (batchType === 'full') {
      weightGrams = quantity * 4000;
    } else {
      const parsed = parseFloat(weightNetTotal);
      if (!weightNetTotal || isNaN(parsed) || parsed <= 0) {
        toast.error('Podaj poprawną wagę netto (> 0)');
        return;
      }
      weightGrams = parsed;
    }

    try {
      const result = await addBatch.mutateAsync({
        flavorId: flavor.id,
        quantity,
        batchType,
        weightNetTotal: weightGrams,
        notes: notes.trim() || undefined,
      });
      const label = batchType === 'full' ? 'PEŁNA' : 'RESZTKA';
      toast.success(`Zarejestrowano ${quantity} szt. ${label} — ${flavor.name}`, {
        description: `Waga netto: ${weightGrams} g · ✅ Zapisano w ${result?.mrozniaName || 'Mroźni Centralnej'}`,
      });
      if (closeAfter) {
        resetForm();
        onOpenChange(false);
      } else {
        resetForm(batchType === 'full' ? 'leftover' : 'full');
      }
    } catch (error: any) {
      toast.error('Błąd podczas rejestracji partii', { description: error.message });
    }
  };

  const today = new Date().toLocaleDateString('pl-PL', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  if (!flavor) return null;

  const isLight = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5'].includes(flavor.color);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden max-h-[90vh] overflow-y-auto">
        <div
          className="p-6 pb-8"
          style={{ backgroundColor: flavor.color }}
        >
          <DialogHeader>
            <div className="flex items-center gap-4">
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center ${
                  isLight ? 'bg-brand-black/10' : 'bg-white/20'
                }`}
              >
                <IceCream
                  className={`w-10 h-10 ${isLight ? 'text-brand-black' : 'text-white'}`}
                />
              </div>
              <div>
                <DialogTitle
                  className={`text-2xl font-black uppercase tracking-wide ${
                    isLight ? 'text-brand-black' : 'text-white'
                  }`}
                >
                  {flavor.name}
                </DialogTitle>
                <DialogDescription
                  className={`text-sm mt-1 ${
                    isLight ? 'text-brand-black/70' : 'text-white/70'
                  }`}
                >
                  {today}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="p-8 space-y-6">
          {/* Batch Type */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Typ partii
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant={batchType === 'full' ? 'default' : 'outline'}
                className="h-16 text-lg font-black uppercase border-2"
                onClick={() => setBatchType('full')}
              >
                PEŁNA
              </Button>
              <Button
                type="button"
                variant={batchType === 'leftover' ? 'default' : 'outline'}
                className="h-16 text-lg font-black uppercase border-2"
                onClick={() => setBatchType('leftover')}
              >
                RESZTKA
              </Button>
            </div>
          </div>

          {/* Quantity */}
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
              Ilość kuwet
            </p>
            <div className="flex items-center justify-center gap-4">
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleQuantityChange(-1)}
                className="w-16 h-16 rounded-xl border-2 text-2xl font-bold hover:bg-muted"
                disabled={quantity <= 1}
              >
                <Minus className="w-8 h-8" />
              </Button>
              <div className="w-32 h-24 flex items-center justify-center bg-muted rounded-xl">
                <span className="text-5xl font-black text-brand-black">
                  {quantity}
                </span>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleQuantityChange(1)}
                className="w-16 h-16 rounded-xl border-2 text-2xl font-bold hover:bg-muted"
              >
                <Plus className="w-8 h-8" />
              </Button>
            </div>
            <div className="flex justify-center gap-3 mt-3">
              <Button variant="secondary" onClick={() => handleQuantityChange(5)} className="px-6 py-2 text-sm font-bold">+5</Button>
              <Button variant="secondary" onClick={() => handleQuantityChange(10)} className="px-6 py-2 text-sm font-bold">+10</Button>
            </div>
          </div>

          {/* Weight */}
          {batchType === 'full' ? (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Waga netto łączna
              </p>
              <div className="h-14 flex items-center px-4 bg-muted rounded-xl text-lg font-bold text-foreground">
                {quantity * 4000} g
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Waga netto łączna (g) *
              </p>
              <Input
                type="number"
                step="1"
                min="1"
                value={weightNetTotal}
                onChange={e => setWeightNetTotal(e.target.value)}
                placeholder="np. 3500"
                className="h-14 text-lg border-2 rounded-xl"
              />
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Notatka (opcjonalnie)
            </p>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Dodatkowe informacje..."
              className="border-2 rounded-xl resize-none"
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              size="lg"
              onClick={() => handleSubmit(false)}
              disabled={addBatch.isPending}
              className="h-14 text-sm font-bold border-2"
            >
              Zapisz i dodaj kolejną
            </Button>
            <Button
              variant="brand"
              size="lg"
              onClick={() => handleSubmit(true)}
              disabled={addBatch.isPending}
              className="h-14 text-sm font-bold"
            >
              Zapisz i zamknij
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
