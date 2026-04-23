import { useState } from 'react';
import { ArrowLeft, Minus, Plus, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useFlavors } from '@/hooks/useFlavors';
import { useCreatePOSRequest } from '@/hooks/usePOSRequests';
import { useToast } from '@/hooks/use-toast';

interface POSOrderFormProps {
  locationId: string;
  onBack: () => void;
}

export function POSOrderForm({ locationId, onBack }: POSOrderFormProps) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState('');
  const { data: flavors = [], isLoading: flavorsLoading } = useFlavors();
  const createRequest = useCreatePOSRequest();
  const { toast } = useToast();

  const updateQty = (flavorId: string, delta: number) => {
    setCart((prev) => {
      const current = prev[flavorId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const { [flavorId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [flavorId]: next };
    });
  };

  const totalItems = Object.values(cart).reduce((s, q) => s + q, 0);

  const handleSubmit = async () => {
    const items = Object.entries(cart).map(([flavorId, quantity]) => ({ flavorId, quantity }));
    if (items.length === 0) return;

    try {
      await createRequest.mutateAsync({ locationId, items, notes: notes || undefined });
      toast({ title: 'Zamówienie wysłane', description: `${totalItems} kuwet zgłoszonych do logistyki` });
      setCart({});
      setNotes('');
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
        <h2 className="font-black text-xl text-brand-black uppercase">Zamów lody</h2>
        {totalItems > 0 && (
          <Badge className="bg-brand-black text-white ml-auto">{totalItems} szt</Badge>
        )}
      </div>

      <div className="space-y-2 mb-6">
        {flavorsLoading ? (
          <p className="text-center text-muted-foreground py-8">Ładowanie smaków...</p>
        ) : (
          flavors.map((flavor) => {
            const qty = cart[flavor.id] || 0;
            return (
              <Card key={flavor.id} className={`border ${qty > 0 ? 'border-brand-black bg-brand-peach/10' : 'border-brand-black/10'}`}>
                <CardContent className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-5 h-5 rounded-full border"
                      style={{ backgroundColor: flavor.color }}
                    />
                    <span className="font-medium text-sm">{flavor.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => updateQty(flavor.id, -1)}
                      disabled={qty === 0}
                    >
                      <Minus className="w-4 h-4" />
                    </Button>
                    <span className="w-8 text-center font-bold">{qty}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => updateQty(flavor.id, 1)}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      <Textarea
        placeholder="Uwagi do zamówienia (opcjonalnie)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="mb-4"
      />

      <Button
        className="w-full h-14 text-lg font-black uppercase"
        disabled={totalItems === 0 || createRequest.isPending}
        onClick={handleSubmit}
      >
        {createRequest.isPending ? (
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
        ) : (
          <Send className="w-5 h-5 mr-2" />
        )}
        Wyślij zamówienie ({totalItems} szt)
      </Button>
    </div>
  );
}
