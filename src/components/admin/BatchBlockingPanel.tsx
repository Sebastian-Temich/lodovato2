import { useState } from 'react';
import { useActiveBatches, useBlockBatch } from '@/hooks/useBatchSafety';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ShieldAlert } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

export function BatchBlockingPanel() {
  const { data: batches = [], isLoading } = useActiveBatches();
  const blockBatch = useBlockBatch();
  const { toast } = useToast();
  const [selected, setSelected] = useState<{ id: string; batchNumber: string; flavorName: string } | null>(null);
  const [reason, setReason] = useState('');

  const handleBlock = async () => {
    if (!selected || !reason.trim()) return;
    try {
      await blockBatch.mutateAsync({
        batchId: selected.id,
        reason: reason.trim(),
        batchNumber: selected.batchNumber,
        flavorName: selected.flavorName,
      });
      toast({ title: 'Partia zablokowana', description: `${selected.batchNumber} została wycofana z obrotu.` });
      setSelected(null);
      setReason('');
    } catch {
      toast({ title: 'Błąd', description: 'Nie udało się zablokować partii.', variant: 'destructive' });
    }
  };

  if (isLoading) return <Skeleton className="h-48 rounded-xl" />;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="w-5 h-5 text-destructive" />
            Aktywne partie ({batches.length})
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">Lista aktywnych partii z możliwością blokady i wycofania z obrotu.</p>
        </CardHeader>
        <CardContent>
          {batches.length === 0 ? (
            <p className="text-sm text-muted-foreground">Brak aktywnych partii w systemie.</p>
          ) : (
            <div className="space-y-2">
              {batches.map((b) => (
                <div key={b.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: b.flavor_color }} />
                    <div>
                      <span className="font-semibold text-sm">{b.flavor_name}</span>
                      <span className="text-muted-foreground text-xs ml-2">#{b.batch_number}</span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {format(new Date(b.production_date), 'dd.MM.yyyy')}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{b.quantity} szt</span>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setSelected({ id: b.id, batchNumber: b.batch_number, flavorName: b.flavor_name })}
                  >
                    Zablokuj
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) { setSelected(null); setReason(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Zablokuj partię</DialogTitle>
            <DialogDescription>
              Partia <strong>#{selected?.batchNumber}</strong> ({selected?.flavorName}) zostanie wycofana z obrotu.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reason">Powód blokady *</Label>
            <Textarea
              id="reason"
              placeholder="Podaj powód blokady partii..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setSelected(null); setReason(''); }}>Anuluj</Button>
            <Button variant="destructive" onClick={handleBlock} disabled={!reason.trim() || blockBatch.isPending}>
              {blockBatch.isPending ? 'Blokuję...' : 'Potwierdź blokadę'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
