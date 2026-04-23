import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useReturnSources, useLocationStock, useReturnStock } from '@/hooks/useInventory';
import { getBatchStatus } from '@/types/production';

export function ReturnForm() {
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [selectedBatch, setSelectedBatch] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState('');

  const { data: sources, isLoading: sourcesLoading } = useReturnSources();
  const { data: stock, isLoading: stockLoading } = useLocationStock(selectedLocation || undefined);
  const returnMutation = useReturnStock();

  const selectedStockItem = stock?.find(s => s.batch_id === selectedBatch);
  const maxQty = selectedStockItem?.current_qty || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLocation || !selectedBatch || quantity < 1) return;

    try {
      await returnMutation.mutateAsync({
        batchId: selectedBatch,
        fromLocationId: selectedLocation,
        quantity,
        notes,
      });
      toast.success('Zwrot zarejestrowany pomyślnie');
      setSelectedBatch('');
      setQuantity(1);
      setNotes('');
    } catch {
      toast.error('Błąd podczas rejestracji zwrotu');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RotateCcw className="w-5 h-5" />
          Rejestracja Zwrotu do Mroźni Centralnej
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Source location */}
          <div className="space-y-2">
            <Label>Lokalizacja źródłowa</Label>
            {sourcesLoading ? (
              <Skeleton className="h-10 w-full" />
            ) : (
              <Select value={selectedLocation} onValueChange={(v) => { setSelectedLocation(v); setSelectedBatch(''); }}>
                <SelectTrigger><SelectValue placeholder="Wybierz punkt / auto" /></SelectTrigger>
                <SelectContent>
                  {sources?.map(s => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.type === 'pos' ? 'POS' : 'Auto'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Batch selection */}
          {selectedLocation && (
            <div className="space-y-2">
              <Label>Partia do zwrotu</Label>
              {stockLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : stock && stock.length > 0 ? (
                <Select value={selectedBatch} onValueChange={setSelectedBatch}>
                  <SelectTrigger><SelectValue placeholder="Wybierz partię" /></SelectTrigger>
                  <SelectContent>
                    {stock.map(item => {
                      const status = getBatchStatus(new Date(item.production_date));
                      return (
                        <SelectItem key={item.batch_id} value={item.batch_id}>
                          {item.flavor_name} — {item.batch_number} (szt. {item.current_qty})
                          {status === 'ripening' && ' ⏳'}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-muted-foreground">Brak towaru w wybranej lokalizacji</p>
              )}
            </div>
          )}

          {/* Quantity */}
          {selectedBatch && (
            <div className="space-y-2">
              <Label>Ilość (max: {maxQty})</Label>
              <Input
                type="number"
                min={1}
                max={maxQty}
                value={quantity}
                onChange={e => setQuantity(Math.min(Number(e.target.value), maxQty))}
              />
            </div>
          )}

          {/* Notes */}
          {selectedBatch && (
            <div className="space-y-2">
              <Label>Powód zwrotu</Label>
              <Textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Np. niesprzedany towar, uszkodzenie opakowania..."
              />
            </div>
          )}

          <Button
            type="submit"
            disabled={!selectedBatch || quantity < 1 || returnMutation.isPending}
            className="w-full"
          >
            {returnMutation.isPending ? 'Rejestrowanie...' : 'Zarejestruj zwrot'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
