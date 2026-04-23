import { useState, useMemo } from 'react';
import { Plus, Minus, ShoppingCart, Search, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { FlavorProduct, CartItem } from '@/types/admin';
import type { B2BAllocation, B2BAvailability } from '@/hooks/useB2B';
import { useRipeningFlavors } from '@/hooks/useRipeningFlavors';

interface ProductCatalogProps {
  products: FlavorProduct[];
  onAddToCart: (item: CartItem) => void;
  allocations?: B2BAllocation[];
  cartItems?: CartItem[];
  availability?: Record<string, B2BAvailability>;
}

export function ProductCatalog({ products, onAddToCart, allocations = [], cartItems = [], availability = {} }: ProductCatalogProps) {
  const { data: ripeningInfo = {} } = useRipeningFlavors();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [openPopover, setOpenPopover] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const allocMap = new Map(allocations.map((a) => [a.flavorId, a]));
  const cartMap = new Map(cartItems.map((c) => [c.flavorId, c.quantity]));

  const b2bProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.isActive || !p.isB2BAvailable) return false;
      if (allocations.length > 0) {
        return allocMap.has(p.id);
      }
      return true;
    });
  }, [products, allocations]);

  const categories = useMemo(() => {
    const cats = [...new Set(b2bProducts.map((p) => p.category))];
    return cats.sort();
  }, [b2bProducts]);

  const filteredProducts = useMemo(() => {
    let filtered = b2bProducts;
    if (selectedCategory) {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter((p) => p.name.toLowerCase().includes(q));
    }
    return filtered;
  }, [b2bProducts, selectedCategory, searchQuery]);

  const getAvailable = (productId: string): number => {
    const alloc = allocMap.get(productId);
    const avail = availability[productId];
    const inCart = cartMap.get(productId) ?? 0;
    
    const allocRemaining = alloc ? alloc.remaining - inCart : Infinity;
    const freezerAvailable = avail ? avail.availableQty - inCart : Infinity;
    
    return Math.max(0, Math.min(allocRemaining, freezerAvailable));
  };

  const updateQuantity = (productId: string, delta: number) => {
    const available = getAvailable(productId);
    setQuantities((prev) => {
      const next = Math.max(1, (prev[productId] || 1) + delta);
      if (next > available) return prev;
      return { ...prev, [productId]: next };
    });
  };

  const handleAddToCart = (product: FlavorProduct) => {
    const quantity = quantities[product.id] || 1;
    onAddToCart({
      flavorId: product.id,
      flavorName: product.name,
      quantity,
      price: product.price,
    });
    setQuantities((prev) => ({ ...prev, [product.id]: 1 }));
    setOpenPopover(null);
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Szukaj smaku..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Category filter */}
      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedCategory === null ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory(null)}
            className="text-xs"
          >
            Wszystkie
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className="text-xs"
            >
              {cat}
            </Button>
          ))}
        </div>
      )}

      {/* Products grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
        {filteredProducts.map((product) => {
          const quantity = quantities[product.id] || 1;
          const alloc = allocMap.get(product.id);
          const available = getAvailable(product.id);
          const isExhausted = available <= 0;

          return (
            <Card
              key={product.id}
              className={`border-2 transition-all overflow-hidden ${
                isExhausted
                  ? 'border-muted opacity-60'
                  : 'border-border hover:border-primary/30'
              }`}
            >
              <div
                className="h-24 md:h-32 flex items-center justify-center"
                style={{ backgroundColor: product.color }}
              >
                <div className="w-14 h-14 md:w-20 md:h-20 bg-white/30 rounded-full flex items-center justify-center">
                  <span className="text-2xl md:text-4xl">🍦</span>
                </div>
              </div>

              <CardContent className="p-3 md:p-4">
                <div className="flex flex-col gap-1">
                  <h3 className="font-bold text-sm md:text-lg text-foreground line-clamp-1">{product.name}</h3>
                  <div className="flex flex-wrap items-center gap-1">
                    <Badge variant="secondary" className="text-xs">
                      {product.category}
                    </Badge>
                    {isExhausted ? (
                      <Badge variant="destructive" className="text-xs">Brak</Badge>
                    ) : (
                      <Badge className="bg-emerald-500 text-white text-xs hidden sm:inline-flex">
                        {available} szt
                      </Badge>
                    )}
                    {ripeningInfo[product.id]?.hasRipening && !isExhausted && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Badge className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] gap-1">
                              <Clock className="w-3 h-3" />
                              DOJRZEWA
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs max-w-[200px]">
                              Część partii jest świeża (&lt;18h od produkcji). Możesz zamówić — dostawa wymaga świadomej akceptacji.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </div>
                </div>

                {/* Allocation info */}
                {alloc && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Limit: <span className="font-bold">{available}</span> / {alloc.maxQuantity} kuwet
                    ({alloc.period === 'weekly' ? 'tyg.' : 'mies.'})
                  </p>
                )}

                <p className="text-lg md:text-xl font-black text-foreground mt-2">
                  {product.price} zł <span className="text-xs font-normal text-muted-foreground">/ kuweta</span>
                </p>

                <Popover
                  open={openPopover === product.id}
                  onOpenChange={(open) => setOpenPopover(open ? product.id : null)}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="brand"
                      className="w-full mt-3 text-xs md:text-sm"
                      size="sm"
                      disabled={isExhausted}
                    >
                      <ShoppingCart className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                      <span className="hidden sm:inline">DODAJ DO ZAMÓWIENIA</span>
                      <span className="sm:hidden">DODAJ</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-56 md:w-64">
                    <div className="space-y-3 md:space-y-4">
                      <p className="font-bold text-center text-sm md:text-base">Wybierz ilość</p>

                      <div className="flex items-center justify-center gap-2 md:gap-3">
                        <Button
                          variant="outline"
                          size="icon"
                          className="w-10 h-10 md:w-12 md:h-12 rounded-full"
                          onClick={() => updateQuantity(product.id, -1)}
                          disabled={quantity <= 1}
                        >
                          <Minus className="w-4 h-4 md:w-5 md:h-5" />
                        </Button>
                        <span className="text-2xl md:text-3xl font-black w-10 md:w-12 text-center">{quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="w-10 h-10 md:w-12 md:h-12 rounded-full"
                          onClick={() => updateQuantity(product.id, 1)}
                          disabled={quantity >= available}
                        >
                          <Plus className="w-4 h-4 md:w-5 md:h-5" />
                        </Button>
                      </div>

                      <p className="text-center text-xs text-muted-foreground">
                        Dostępne: {available} kuwet
                      </p>

                      <p className="text-center text-muted-foreground text-sm">
                        Suma: <span className="font-bold text-foreground">{quantity * product.price} zł</span>
                      </p>

                      <Button
                        variant="brand"
                        className="w-full"
                        onClick={() => handleAddToCart(product)}
                      >
                        POTWIERDŹ
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <p className="text-center text-muted-foreground py-8">
          {searchQuery ? 'Nie znaleziono smaków' : 'Brak dostępnych produktów'}
        </p>
      )}
    </div>
  );
}
