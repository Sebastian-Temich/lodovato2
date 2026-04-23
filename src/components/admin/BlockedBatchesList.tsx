import { useBlockedBatches, useUnblockBatch } from '@/hooks/useBatchSafety';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

export function BlockedBatchesList() {
  const { data: batches = [], isLoading } = useBlockedBatches();
  const unblockBatch = useUnblockBatch();
  const { toast } = useToast();

  const handleUnblock = async (batchId: string, batchNumber: string) => {
    try {
      await unblockBatch.mutateAsync(batchId);
      toast({ title: 'Partia odblokowana', description: `${batchNumber} wraca do obrotu.` });
    } catch {
      toast({ title: 'Błąd', description: 'Nie udało się odblokować partii.', variant: 'destructive' });
    }
  };

  if (isLoading) return <Skeleton className="h-48 rounded-xl" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="w-5 h-5 text-orange-500" />
          Zablokowane partie ({batches.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {batches.length === 0 ? (
          <p className="text-sm text-muted-foreground">Brak zablokowanych partii.</p>
        ) : (
          <div className="space-y-2">
            {batches.map((b) => (
              <div key={b.id} className="flex items-center justify-between p-3 rounded-lg border bg-destructive/5 border-destructive/20">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: b.flavor_color }} />
                    <span className="font-semibold text-sm">{b.flavor_name}</span>
                    <span className="text-muted-foreground text-xs">#{b.batch_number}</span>
                    <Badge variant="destructive" className="text-xs">Zablokowana</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Zablokował: {b.blocked_by_name ?? '—'} •{' '}
                    {b.blocked_at ? format(new Date(b.blocked_at), 'dd.MM.yyyy HH:mm') : '—'}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleUnblock(b.id, b.batch_number)}
                  disabled={unblockBatch.isPending}
                >
                  Odblokuj
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
