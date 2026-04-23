import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { POSStockItem } from '@/types/pos';
import { useToast } from '@/hooks/use-toast';

interface SalesPanelProps {
  stock: POSStockItem[];
  onSale: (cart: Record<string, number>) => Promise<void>;
  isLoading?: boolean;
}

export function SalesPanel({ stock, onSale, isLoading }: SalesPanelProps) {
  const { toast } = useToast();
  const [cart, setCart] = useState<Record<string, number>>({});

  const updateCart = (flavorId: string, delta: number) => {
    const currentStock = stock.find((s) => s.flavorId === flavorId);
    if (!currentStock) return;

    setCart((prev) => {
      const current = prev[flavorId] || 0;
      const newValue = Math.max(0, Math.min(current + delta, currentStock.systemQuantity));
      if (newValue === 0) {
        const { [flavorId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [flavorId]: newValue };
    });
  };

  const totalItems = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

  const handleConfirmSale = async () => {
    if (totalItems === 0) {
      toast({
        title: 'Pusty koszyk',
        description: 'Dodaj produkty do sprzedaży',
        variant: 'destructive',
      });
      return;
    }

    await onSale(cart);

    toast({
      title: 'Sprzedaż zarejestrowana!',
      description: `Sprzedano ${totalItems} szt.`,
    });

    setCart({});
  };

  return (
    <div className="space-y-4">
      <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">
        Wybierz produkty do sprzedaży
      </h3>

      <div className="grid gap-3">
        {stock.map((item) => {
          const inCart = cart[item.flavorId] || 0;
          const available = item.systemQuantity - inCart;

          return (
            <Card
              key={item.flavorId}
              className={`border-2 transition-colors ${
                inCart > 0 ? 'border-brand-black bg-brand-peach/10' : 'border-brand-black/10'
              }`}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-lg text-brand-black">
                        {item.flavorName}
                      </h4>
                      {inCart > 0 && (
                        <Badge className="bg-brand-black text-white">
                          ×{inCart}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Dostępne: <span className={`font-bold ${available === 0 ? 'text-brand-red' : ''}`}>{available}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="w-12 h-12 rounded-xl"
                      onClick={() => updateCart(item.flavorId, -1)}
                      disabled={inCart === 0 || isLoading}
                    >
                      <Minus className="w-5 h-5" />
                    </Button>
                    <span className="w-8 text-center text-xl font-black text-brand-black">
                      {inCart}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="w-12 h-12 rounded-xl"
                      onClick={() => updateCart(item.flavorId, 1)}
                      disabled={available === 0 || isLoading}
                    >
                      <Plus className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Confirm Sale Button */}
      <Button
        variant="brand"
        size="lg"
        className="w-full h-14 text-lg"
        onClick={handleConfirmSale}
        disabled={totalItems === 0 || isLoading}
      >
        {isLoading ? (
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
        ) : (
          <ShoppingBag className="w-5 h-5 mr-2" />
        )}
        ZAREJESTRUJ SPRZEDAŻ ({totalItems} szt.)
      </Button>
    </div>
  );
}
