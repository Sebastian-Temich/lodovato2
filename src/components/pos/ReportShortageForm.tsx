import { useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { POSStockItem } from '@/types/pos';
import { useToast } from '@/hooks/use-toast';

interface ReportShortageFormProps {
  stock: POSStockItem[];
  onBack: () => void;
  onSubmit: (shortages: { flavorId: string; quantity: number }[]) => Promise<void>;
  isLoading?: boolean;
}

export function ReportShortageForm({ stock, onBack, onSubmit, isLoading }: ReportShortageFormProps) {
  const { toast } = useToast();
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [quantities, setQuantities] = useState<Record<string, string>>({});

  const toggleSelected = (flavorId: string) => {
    setSelected((prev) => ({ ...prev, [flavorId]: !prev[flavorId] }));
  };

  const handleQuantityChange = (flavorId: string, value: string) => {
    setQuantities((prev) => ({ ...prev, [flavorId]: value }));
  };

  const handleSubmit = async () => {
    const shortages = stock
      .filter((item) => selected[item.flavorId])
      .map((item) => ({
        flavorId: item.flavorId,
        quantity: parseInt(quantities[item.flavorId] || '1', 10),
      }));

    if (shortages.length === 0) {
      toast({
        title: 'Wybierz produkty',
        description: 'Zaznacz przynajmniej jeden brakujący smak.',
        variant: 'destructive',
      });
      return;
    }

    await onSubmit(shortages);
    toast({
      title: 'Zgłoszenie wysłane!',
      description: `Zgłoszono braki dla ${shortages.length} smaków.`,
    });
    onBack();
  };

  return (
    <div className="max-w-xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="outline" size="icon" onClick={onBack} disabled={isLoading}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="font-black text-xl text-brand-black uppercase">
          Zgłoś Braki
        </h2>
      </div>

      {/* Stock List */}
      <div className="space-y-3">
        {stock.map((item) => (
          <Card
            key={item.flavorId}
            className={`border-2 transition-colors cursor-pointer ${
              selected[item.flavorId]
                ? 'border-brand-black bg-brand-peach/20'
                : 'border-brand-black/10'
            }`}
            onClick={() => toggleSelected(item.flavorId)}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <Checkbox
                  checked={selected[item.flavorId] || false}
                  onCheckedChange={() => toggleSelected(item.flavorId)}
                  className="w-6 h-6"
                />
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-brand-black">
                    {item.flavorName}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Stan w systemie: {item.systemQuantity}
                  </p>
                </div>
                {selected[item.flavorId] && (
                  <Input
                    type="number"
                    placeholder="Ile?"
                    className="w-20 h-12 text-center text-lg font-bold"
                    value={quantities[item.flavorId] || ''}
                    onChange={(e) => {
                      e.stopPropagation();
                      handleQuantityChange(item.flavorId, e.target.value);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    min={1}
                    disabled={isLoading}
                  />
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Submit */}
      <Button
        variant="brand"
        size="lg"
        className="w-full h-14 text-lg mt-6"
        onClick={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
        WYŚLIJ ZGŁOSZENIE
      </Button>
    </div>
  );
}
