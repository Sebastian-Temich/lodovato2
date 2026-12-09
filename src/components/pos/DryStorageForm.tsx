import { useState } from 'react';
import { ArrowLeft, Send, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useDryProducts, useSubmitDryReport } from '@/hooks/useDryStorage';
import { useToast } from '@/hooks/use-toast';
import { liczbaBrakow, odmiana } from '@/lib/odmiana';

interface DryStorageFormProps {
  locationId: string;
  onBack: () => void;
}

export function DryStorageForm({ locationId, onBack }: DryStorageFormProps) {
  const { data: products = [], isLoading } = useDryProducts();
  const submitReport = useSubmitDryReport();
  const { toast } = useToast();
  const [values, setValues] = useState<Record<string, number>>({});

  const handleChange = (productId: string, val: string) => {
    const num = parseInt(val) || 0;
    setValues((prev) => ({ ...prev, [productId]: Math.max(0, num) }));
  };

  const shortages = products
    .map((p) => {
      const current = values[p.id] ?? 0;
      const shortage = Math.max(0, p.optimal_qty - current);
      return { ...p, current, shortage };
    })
    .filter((p) => p.shortage > 0);

  const handleSubmit = async () => {
    const items = products.map((p) => ({
      productId: p.id,
      currentQty: values[p.id] ?? 0,
      optimalQty: p.optimal_qty,
    }));

    try {
      await submitReport.mutateAsync({ locationId, items });
      toast({
        title: 'Raport zapisany',
        description: `${shortages.length} ${odmiana(shortages.length, ['brak zgłoszony', 'braki zgłoszone', 'braków zgłoszonych'])}`,
      });
      onBack();
    } catch (e: any) {
      toast({ title: 'Błąd', description: e.message, variant: 'destructive' });
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="outline" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="font-black text-xl text-brand-black uppercase">Magazyn suchy</h2>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
        </div>
      ) : products.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">Brak produktów suchych w systemie</p>
      ) : (
        <>
          <div className="space-y-2 mb-6">
            {products.map((product) => {
              const current = values[product.id] ?? 0;
              const shortage = Math.max(0, product.optimal_qty - current);
              return (
                <Card key={product.id} className={`border ${shortage > 0 ? 'border-orange-300 bg-orange-50' : 'border-brand-black/10'}`}>
                  <CardContent className="p-3 flex items-center justify-between gap-3">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-muted-foreground">Optymalnie: {product.optimal_qty}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        className="w-20 text-center font-bold"
                        value={values[product.id] ?? ''}
                        onChange={(e) => handleChange(product.id, e.target.value)}
                        placeholder="0"
                      />
                      {shortage > 0 && (
                        <Badge variant="destructive" className="text-xs whitespace-nowrap">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          -{shortage}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {shortages.length > 0 && (
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 mb-4">
              <p className="font-bold text-sm text-orange-800 mb-1">
                ⚠️ {liczbaBrakow(shortages.length)} do zgłoszenia
              </p>
              {shortages.map((s) => (
                <p key={s.id} className="text-xs text-orange-700">
                  {s.name}: brak {s.shortage} szt
                </p>
              ))}
            </div>
          )}

          <Button
            className="w-full h-14 text-lg font-black uppercase"
            disabled={submitReport.isPending}
            onClick={handleSubmit}
          >
            {submitReport.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
            ) : (
              <Send className="w-5 h-5 mr-2" />
            )}
            Zapisz i wyślij raport
          </Button>
        </>
      )}
    </div>
  );
}
