import { useState } from 'react';
import { useWarehouseStock, useReportLoss, MROZNIA_ID } from '@/hooks/useInventory';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function ReportLossForm() {
  const { data: stock = [], isLoading } = useWarehouseStock();
  const reportLoss = useReportLoss();
  const { toast } = useToast();

  const [selectedBatch, setSelectedBatch] = useState('');
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');

  const selectedItem = stock.find((s) => s.batch_id === selectedBatch);
  const maxQty = selectedItem?.current_qty ?? 0;

  const handleSubmit = async () => {
    const qty = parseInt(quantity);
    if (!selectedBatch || !qty || qty <= 0 || qty > maxQty || !notes.trim()) return;

    try {
      await reportLoss.mutateAsync({
        batchId: selectedBatch,
        fromLocationId: MROZNIA_ID,
        quantity: qty,
        notes: notes.trim(),
      });
      toast({ title: 'Strata zgłoszona', description: `Odnotowano stratę ${qty} szt.` });
      setSelectedBatch('');
      setQuantity('');
      setNotes('');
    } catch {
      toast({ title: 'Błąd', description: 'Nie udało się zgłosić straty.', variant: 'destructive' });
    }
  };

  if (isLoading) return <Skeleton className="h-48 rounded-xl" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <AlertTriangle className="w-5 h-5 text-orange-500" />
          Zgłoś stratę towaru
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {stock.length === 0 ? (
          <p className="text-sm text-muted-foreground">Brak partii w magazynie.</p>
        ) : (
          <>
            <div className="space-y-2">
              <Label>Partia *</Label>
              <Select value={selectedBatch} onValueChange={setSelectedBatch}>
                <SelectTrigger>
                  <SelectValue placeholder="Wybierz partię..." />
                </SelectTrigger>
                <SelectContent>
                  {stock.map((s) => (
                    <SelectItem key={s.batch_id} value={s.batch_id}>
                      {s.flavor_name} — #{s.batch_number} ({s.current_qty} szt)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Ilość (max {maxQty}) *</Label>
              <Input
                type="number"
                min={1}
                max={maxQty}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Podaj ilość..."
              />
            </div>

            <div className="space-y-2">
              <Label>Powód straty *</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Opisz przyczynę straty..."
              />
            </div>

            <Button
              onClick={handleSubmit}
              disabled={!selectedBatch || !quantity || parseInt(quantity) <= 0 || parseInt(quantity) > maxQty || !notes.trim() || reportLoss.isPending}
              className="w-full"
            >
              {reportLoss.isPending ? 'Zapisuję...' : 'Zgłoś stratę'}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
