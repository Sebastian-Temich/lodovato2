import { useId, useState } from 'react';
import { IceCream, Minus, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Flavor } from '@/hooks/useFlavors';
import { useAddBatch } from '@/hooks/useBatches';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { czyJasnyKolor, dzisiejszaData } from './wyglad';

// Rejestracja partii w panelu obok listy smaków (W-66/K2; ProductionV2.jsx RegisterPanel, Stepper).
// Treść i logika dzisiejszego okna ProductionModal bez zmian: typ PEŁNA albo RESZTKA, liczba kuwet,
// waga netto (PEŁNA 4000 g na kuwetę, RESZTKA wpisana), notatka, „Zapisz i dodaj kolejną” i
// „Zapisz i zamknij”, te same komunikaty walidacji, sukcesu i błędu.

const PODPIS = 'text-xs font-bold uppercase tracking-wider text-muted-foreground';

interface FormularzPartiiProps {
  flavor: Flavor;
  /** Po „Zapisz i zamknij” i udanym zapisie. */
  onZamknij: () => void;
}

/** Formularz partii: wspólny dla panelu obok listy (komputer) i arkusza od dołu (telefon). */
export function FormularzPartii({ flavor, onZamknij }: FormularzPartiiProps) {
  const [quantity, setQuantity] = useState(1);
  const [batchType, setBatchType] = useState<'full' | 'leftover'>('full');
  const [weightNetTotal, setWeightNetTotal] = useState('');
  const [notes, setNotes] = useState('');
  const addBatch = useAddBatch();
  const idWagi = useId();
  const idNotatki = useId();

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => Math.max(1, prev + delta));
  };

  const resetForm = (nextType?: 'full' | 'leftover') => {
    setQuantity(1);
    setBatchType(nextType ?? 'full');
    setWeightNetTotal('');
    setNotes('');
  };

  const handleSubmit = async (closeAfter: boolean) => {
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
      // #179 pkt 6 (W-66, „Sukces”): komunikat z numerem partii nadanym przez bazę.
      const numerPartii = result?.batch?.batch_number;
      toast.success(`Zarejestrowano ${quantity} szt. ${label} — ${flavor.name}`, {
        description: `${numerPartii ? `Partia ${numerPartii} · ` : ''}Waga netto: ${weightGrams} g · ✅ Zapisano w ${result?.mrozniaName || 'Mroźni Centralnej'}`,
      });
      if (closeAfter) {
        resetForm();
        onZamknij();
      } else {
        resetForm(batchType === 'full' ? 'leftover' : 'full');
      }
    } catch (error: unknown) {
      toast.error('Błąd podczas rejestracji partii', {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <div className="space-y-5 p-5">
      <div className="space-y-2">
        <p className={PODPIS}>Typ partii</p>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['full', 'PEŁNA'],
              ['leftover', 'RESZTKA'],
            ] as const
          ).map(([typ, etykieta]) => (
            <Button
              key={typ}
              type="button"
              variant={batchType === typ ? 'default' : 'outline'}
              aria-pressed={batchType === typ}
              className="h-[52px] border-2 text-base font-black uppercase"
              onClick={() => setBatchType(typ)}
            >
              {etykieta}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className={PODPIS}>Ilość kuwet</p>
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Mniej kuwet"
            onClick={() => handleQuantityChange(-1)}
            className="h-14 w-14 shrink-0 rounded-xl border-2"
            disabled={quantity <= 1}
          >
            <Minus className="h-6 w-6" />
          </Button>
          <div className="flex h-[72px] flex-1 items-center justify-center rounded-xl bg-muted">
            <span aria-live="polite" className="text-4xl font-black tabular-nums text-brand-black">
              {quantity}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Więcej kuwet"
            onClick={() => handleQuantityChange(1)}
            className="h-14 w-14 shrink-0 rounded-xl border-2"
          >
            <Plus className="h-6 w-6" />
          </Button>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" size="sm" className="flex-1 font-bold" onClick={() => handleQuantityChange(5)}>
            +5
          </Button>
          <Button type="button" variant="secondary" size="sm" className="flex-1 font-bold" onClick={() => handleQuantityChange(10)}>
            +10
          </Button>
        </div>
      </div>

      {batchType === 'full' ? (
        <div className="flex items-center justify-between rounded-xl bg-muted px-3.5 py-3">
          <span className={PODPIS}>Waga netto łączna</span>
          <span className="text-base font-black tabular-nums">{quantity * 4000} g</span>
        </div>
      ) : (
        <div className="space-y-2">
          <label htmlFor={idWagi} className={cn(PODPIS, 'block')}>
            Waga netto łączna (g) *
          </label>
          <Input
            id={idWagi}
            type="number"
            step="1"
            min="1"
            value={weightNetTotal}
            onChange={(e) => setWeightNetTotal(e.target.value)}
            placeholder="np. 3500"
            className="h-14 rounded-xl border-2 text-lg"
          />
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor={idNotatki} className={cn(PODPIS, 'block')}>
          Notatka (opcjonalnie)
        </label>
        <Textarea
          id={idNotatki}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Dodatkowe informacje..."
          className="resize-none rounded-xl border-2"
          rows={2}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => handleSubmit(false)}
          disabled={addBatch.isPending}
          className="h-14 border-2 px-2 text-sm font-bold"
        >
          Zapisz i dodaj kolejną
        </Button>
        <Button
          type="button"
          variant="brand"
          size="lg"
          onClick={() => handleSubmit(true)}
          disabled={addBatch.isPending}
          className="h-14 px-2 text-sm font-bold"
        >
          Zapisz i zamknij
        </Button>
      </div>
    </div>
  );
}

interface PanelRejestracjiProps {
  flavor: Flavor;
  onZamknij: () => void;
}

/** Panel rejestracji obok listy smaków (komputer): nagłówek w kolorze smaku i formularz partii. */
export function PanelRejestracji({ flavor, onZamknij }: PanelRejestracjiProps) {
  const idTytulu = useId();
  const jasny = czyJasnyKolor(flavor.color);

  return (
    <section
      aria-labelledby={idTytulu}
      data-panel-rejestracji=""
      className="overflow-hidden rounded-xl border-2 border-brand-black bg-card"
    >
      <div className="flex items-center gap-3 p-5" style={{ backgroundColor: flavor.color }}>
        <span
          aria-hidden="true"
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-full',
            jasny ? 'bg-brand-black/10' : 'bg-white/20',
          )}
        >
          <IceCream className={cn('h-7 w-7', jasny ? 'text-brand-black' : 'text-white')} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={idTytulu} className={cn('text-xl font-black uppercase', jasny ? 'text-brand-black' : 'text-white')}>
            {flavor.name}
          </h2>
          <p className={cn('text-xs', jasny ? 'text-brand-black/70' : 'text-white/75')}>{dzisiejszaData()}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Zamknij panel rejestracji"
          onClick={onZamknij}
          className={cn('shrink-0', jasny ? 'text-brand-black hover:bg-brand-black/10' : 'text-white hover:bg-white/20')}
        >
          <X className="h-5 w-5" />
        </Button>
      </div>
      <FormularzPartii flavor={flavor} onZamknij={onZamknij} />
    </section>
  );
}
