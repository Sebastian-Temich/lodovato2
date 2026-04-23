import { useState } from 'react';
import { RotateCcw, Minus, Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useTruckStockDetailed, useTruckLocationId } from '@/hooks/useDriverReturns';
import { useReturnStock, MROZNIA_ID } from '@/hooks/useInventory';
import { Skeleton } from '@/components/ui/skeleton';

export function DriverReturnForm() {
  const { data: truckLocationId } = useTruckLocationId();
  const { data: stock, isLoading } = useTruckStockDetailed(truckLocationId);
  const returnStock = useReturnStock();
  const { toast } = useToast();

  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  const selectedItem = stock?.find((s) => s.batch_id === selectedBatchId);
  const maxQty = selectedItem?.current_qty ?? 0;

  const handleSelectBatch = (batchId: string) => {
    setSelectedBatchId(batchId);
    setQuantity(1);
    setNotes('');
  };

  const handleSubmit = () => {
    if (!selectedBatchId || !truckLocationId) return;

    returnStock.mutate(
      {
        batchId: selectedBatchId,
        fromLocationId: truckLocationId,
        quantity,
        notes,
      },
      {
        onSuccess: () => {
          toast({
            title: 'Zwrot zarejestrowany',
            description: `${selectedItem?.flavor_name} × ${quantity} szt → Mroźnia`,
          });
          setSelectedBatchId(null);
          setQuantity(1);
          setNotes('');
        },
        onError: (err) => {
          toast({
            title: 'Błąd',
            description: (err as Error).message,
            variant: 'destructive',
          });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    );
  }

  if (!stock || stock.length === 0) {
    return (
      <p className="text-muted-foreground text-center py-8">
        Brak towaru na aucie do zwrotu
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">
        Wybierz partię do zwrotu
      </h2>

      {/* Batch list */}
      <div className="space-y-2">
        {stock.map((item) => (
          <button
            key={item.batch_id}
            onClick={() => handleSelectBatch(item.batch_id)}
            className={`w-full flex items-center justify-between rounded-xl p-3 text-left transition-colors ${
              selectedBatchId === item.batch_id
                ? 'ring-2 ring-primary bg-primary/10'
                : 'bg-muted/50 hover:bg-muted'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-4 h-4 rounded-full shrink-0"
                style={{ backgroundColor: item.flavor_color }}
              />
              <div>
                <span className="font-semibold text-sm">{item.flavor_name}</span>
                <span className="text-xs text-muted-foreground ml-2">
                  {item.batch_number}
                </span>
              </div>
            </div>
            <span className="font-bold text-sm">{item.current_qty} szt</span>
          </button>
        ))}
      </div>

      {/* Return form for selected batch */}
      {selectedItem && (
        <div className="bg-card border rounded-xl p-4 space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: selectedItem.flavor_color }}
            />
            {selectedItem.flavor_name} — {selectedItem.batch_number}
          </div>

          {/* Quantity selector */}
          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Ilość do zwrotu
            </label>
            <div className="flex items-center gap-3 mt-2">
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="text-2xl font-black w-16 text-center">{quantity}</span>
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10"
                disabled={quantity >= maxQty}
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
              >
                <Plus className="w-4 h-4" />
              </Button>
              <span className="text-xs text-muted-foreground">/ {maxQty}</span>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Powód zwrotu (opcjonalnie)
            </label>
            <Textarea
              className="mt-1"
              placeholder="np. uszkodzone opakowanie, nadwyżka..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <Button
            className="w-full"
            onClick={handleSubmit}
            disabled={returnStock.isPending}
          >
            {returnStock.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <RotateCcw className="w-4 h-4 mr-2" />
            )}
            Zarejestruj zwrot
          </Button>
        </div>
      )}
    </div>
  );
}
