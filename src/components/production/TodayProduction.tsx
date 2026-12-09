import { useState } from 'react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Package, Pencil, Check, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useTodayBatches, useUpdateBatchQuantity } from '@/hooks/useBatches';
import { toast } from 'sonner';
import { isRipening } from '@/types/production';

export function TodayProduction() {
  const { data: todayBatches = [], isLoading } = useTodayBatches();
  const updateQuantity = useUpdateBatchQuantity();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState<number>(0);

  const startEditing = (batchId: string, currentQty: number) => {
    setEditingId(batchId);
    setEditQty(currentQty);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditQty(0);
  };

  const saveQuantity = (batchId: string) => {
    if (editQty < 1) {
      toast.error('Ilość musi być większa od 0');
      return;
    }
    updateQuantity.mutate(
      { batchId, newQuantity: editQty },
      {
        onSuccess: () => {
          toast.success('Ilość zaktualizowana');
          setEditingId(null);
        },
        onError: () => {
          toast.error('Błąd podczas aktualizacji ilości');
        },
      }
    );
  };

  if (isLoading) {
    return (
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="text-lg font-bold uppercase tracking-wider flex items-center gap-2">
            <Package className="w-5 h-5" />
            Dziś Wyprodukowano
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (todayBatches.length === 0) {
    return (
      <Card className="border-2 border-dashed">
        <CardHeader>
          <CardTitle className="text-lg font-bold uppercase tracking-wider flex items-center gap-2">
            <Package className="w-5 h-5" />
            Dziś Wyprodukowano
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-8">
            Brak zarejestrowanych partii. Kliknij smak aby rozpocząć.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader>
        <CardTitle className="text-lg font-bold uppercase tracking-wider flex items-center gap-2">
          <Package className="w-5 h-5" />
          Dziś Wyprodukowano
          <Badge variant="secondary" className="ml-2">
            {todayBatches.length} {todayBatches.length === 1 ? 'partia' : 'partii'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {todayBatches.map((batch: any) => {
            const isEditing = editingId === batch.id;

            return (
              <div
                key={batch.id}
                className="flex items-center gap-4 p-4 rounded-xl border-2 bg-card hover:border-brand-black/20 transition-colors"
              >
                <div 
                  className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: batch.flavors?.color || '#f3f4f6' }}
                >
                  <span className="text-lg font-black text-brand-black">
                    {batch.quantity}
                  </span>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-bold text-brand-black">
                      {batch.flavors?.name || 'Nieznany'}
                    </span>
                    {/* W-75 B5: znacznik tylko przy partii młodszej niż RIPENING_THRESHOLD_HOURS (18 h). */}
                    {isRipening(batch.production_date) && (
                      <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-xs">
                        DOJRZEWANIE
                      </Badge>
                    )}
                    {batch.batch_type === 'leftover' ? (
                      <Badge className="bg-blue-100 text-blue-800 border-blue-300 text-xs">
                        RESZTKA {batch.weight_net_total ? `(${batch.weight_net_total}g)` : ''}
                      </Badge>
                    ) : (
                      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-xs">
                        PEŁNA
                      </Badge>
                    )}
                    {batch.warehouse_ok ? (
                      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-xs">
                        ✓ MROŹNIA OK
                      </Badge>
                    ) : (
                      <Badge className="bg-red-100 text-red-800 border-red-300 text-xs">
                        ⚠ BRAK W MROŹNI
                      </Badge>
                    )}
                  </div>
                  <p className="break-words text-sm text-muted-foreground">
                    {batch.batch_number} • {format(new Date(batch.production_date), 'HH:mm', { locale: pl })}
                  </p>
                  {batch.notes && (
                    <p className="text-xs text-muted-foreground italic mt-0.5">
                      📝 {batch.notes}
                    </p>
                  )}
                </div>
                
                <div className="text-right flex items-center gap-2">
                  {isEditing ? (
                    <>
                      <Input
                        type="number"
                        min={1}
                        value={editQty}
                        onChange={(e) => setEditQty(Number(e.target.value))}
                        className="w-20 h-10 text-center font-bold text-lg"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveQuantity(batch.id);
                          if (e.key === 'Escape') cancelEditing();
                        }}
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => saveQuantity(batch.id)}
                        disabled={updateQuantity.isPending}
                        className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={cancelEditing}
                        className="h-8 w-8 text-destructive hover:bg-destructive/10"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className="text-2xl font-black text-brand-black">
                        {batch.quantity}
                      </span>
                      <span className="text-sm text-muted-foreground">szt.</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => startEditing(batch.id, batch.quantity)}
                        className="h-8 w-8 text-muted-foreground hover:text-brand-black"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
