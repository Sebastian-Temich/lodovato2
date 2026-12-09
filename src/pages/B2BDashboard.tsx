import { useState, useCallback } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ProductCatalog } from '@/components/b2b/ProductCatalog';
import { CartDrawer } from '@/components/b2b/CartDrawer';
import { B2BOrderList } from '@/components/b2b/B2BOrderList';
import { B2BIncomingDeliveries } from '@/components/b2b/IncomingDeliveries';
import { OrderConfirmationModal } from '@/components/b2b/OrderConfirmationModal';
import { 
  useB2BProducts, useB2BOrders, useSubmitB2BOrder, 
  useB2BAllocations, useB2BAvailability, useCancelB2BOrder, useB2BRealtime
} from '@/hooks/useB2B';
import { CartItem, B2B_STATUS_LABELS, B2B_STATUS_COLORS, B2B_ACTIVE_STATUSES } from '@/types/admin';
import { ShoppingBag, History, PackageCheck, LayoutDashboard, ShoppingCart, Clock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { numerZamowienia } from '@/lib/numerZamowienia';

function useB2BLocation() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['b2b-location', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from('pos_locations')
        .select('id, name')
        // N6, W-31: punkt klienta typu b2b albo b2b_virtual; przy kilku punktach najstarszy.
        .in('type', ['b2b', 'b2b_virtual'])
        .eq('leader_id', user.id)
        .order('created_at')
        .limit(1)
        .maybeSingle();
      return data;
    },
    enabled: !!user,
  });
}

export default function B2BDashboard() {
  useB2BRealtime();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [confirmationData, setConfirmationData] = useState<{
    orderId: string;
    orderNumber: string | null;
    items: CartItem[];
    deliveryDate: Date;
  } | null>(null);

  const { data: products = [], isLoading: productsLoading } = useB2BProducts();
  const { data: orders = [], isLoading: ordersLoading } = useB2BOrders();
  const { data: allocations = [] } = useB2BAllocations();
  const { data: availability = {} } = useB2BAvailability();
  const { data: b2bLocation } = useB2BLocation();
  const submitOrder = useSubmitB2BOrder();
  const cancelOrder = useCancelB2BOrder();
  const { toast } = useToast();

  const handleAddToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.flavorId === item.flavorId);
      if (existing) {
        return prev.map((i) =>
          i.flavorId === item.flavorId
            ? { ...i, quantity: i.quantity + item.quantity }
            : i
        );
      }
      return [...prev, item];
    });
  }, []);

  const handleRemoveFromCart = (flavorId: string) => {
    setCart((prev) => prev.filter((i) => i.flavorId !== flavorId));
  };

  const handleClearCart = () => setCart([]);

  const handleSubmitOrder = async (deliveryDate: Date, notes: string) => {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartSnapshot = [...cart];
    try {
      const result = await submitOrder.mutateAsync({ 
        cart, deliveryDate, notes, allocations, availability 
      });
      setCart([]);
      setConfirmationData({
        orderId: result.id,
        orderNumber: result.order_number,
        items: cartSnapshot,
        deliveryDate,
      });
    } catch (err: any) {
      toast({
        title: 'Błąd',
        description: err?.message || 'Nie udało się złożyć zamówienia. Spróbuj ponownie.',
        variant: 'destructive',
      });
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await cancelOrder.mutateAsync(orderId);
      toast({
        title: 'Zamówienie anulowane',
        description: 'Zarezerwowany towar został zwrócony do puli.',
      });
    } catch {
      toast({
        title: 'Błąd',
        description: 'Nie udało się anulować zamówienia.',
        variant: 'destructive',
      });
    }
  };

  const recentOrders = orders.slice(0, 5);
  const activeOrders = orders.filter((o) => B2B_ACTIVE_STATUSES.includes(o.status));

  return (
    <DashboardLayout>
      <div className="space-y-4 md:space-y-6">
        {/* Header with Cart */}
        <div className="bg-brand-peach rounded-xl md:rounded-2xl p-4 md:p-6 relative overflow-hidden">
          <div className="absolute inset-0 polka-dots opacity-30" />
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-lg md:text-2xl font-black text-brand-black tracking-tight uppercase">
                Panel B2B
              </h1>
              <p className="text-brand-black/70 mt-1 font-medium text-sm md:text-base">
                Przeglądaj katalog dostępnych smaków, składaj zamówienia hurtowe, śledź status realizacji i odbieraj dostawy.
              </p>
            </div>
            <CartDrawer
              items={cart}
              onRemoveItem={handleRemoveFromCart}
              onClearCart={handleClearCart}
              onSubmitOrder={handleSubmitOrder}
              isSubmitting={submitOrder.isPending}
            />
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 md:space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="dashboard" className="flex items-center gap-1 text-xs md:text-sm py-2 md:py-3">
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline">Pulpit</span>
            </TabsTrigger>
            <TabsTrigger value="catalog" className="flex items-center gap-1 text-xs md:text-sm py-2 md:py-3">
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Katalog</span>
            </TabsTrigger>
            <TabsTrigger value="orders" className="flex items-center gap-1 text-xs md:text-sm py-2 md:py-3">
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">Zamówienia</span>
            </TabsTrigger>
            <TabsTrigger value="deliveries" className="flex items-center gap-1 text-xs md:text-sm py-2 md:py-3">
              <PackageCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Dostawy</span>
            </TabsTrigger>
          </TabsList>

          {/* Dashboard tab */}
          <TabsContent value="dashboard">
            <div className="space-y-4">
              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-3">
                <Card 
                  className="border-2 cursor-pointer hover:border-primary/30 transition-colors"
                  onClick={() => setActiveTab('catalog')}
                >
                  <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
                    <ShoppingCart className="w-8 h-8 text-primary" />
                    <p className="font-bold text-sm">Złóż zamówienie</p>
                  </CardContent>
                </Card>
                <Card 
                  className="border-2 cursor-pointer hover:border-primary/30 transition-colors"
                  onClick={() => setActiveTab('orders')}
                >
                  <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
                    <History className="w-8 h-8 text-primary" />
                    <p className="font-bold text-sm">Historia zamówień</p>
                  </CardContent>
                </Card>
              </div>

              {/* Active orders count */}
              {activeOrders.length > 0 && (
                <Card className="border-2 border-amber-200 bg-amber-50">
                  <CardContent className="p-4 flex items-center gap-3">
                    <Clock className="w-5 h-5 text-amber-600" />
                    <p className="text-sm font-medium">
                      Masz <span className="font-bold">{activeOrders.length}</span> aktywn{activeOrders.length === 1 ? 'e' : 'ych'} zamówień
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Recent Orders */}
              <div>
                <h2 className="font-bold text-sm text-muted-foreground uppercase mb-3">
                  Ostatnie zamówienia
                </h2>
                {ordersLoading ? (
                  <div className="space-y-2">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-16 rounded-lg" />
                    ))}
                  </div>
                ) : recentOrders.length === 0 ? (
                  <p className="text-muted-foreground text-sm text-center py-6">
                    Brak zamówień
                  </p>
                ) : (
                  <div className="space-y-2">
                    {recentOrders.map((order) => {
                      const totalItems = order.items.reduce((s, i) => s + i.quantity, 0);
                      return (
                        <Card 
                          key={order.id} 
                          className="border cursor-pointer hover:bg-muted/50 transition-colors"
                          onClick={() => setActiveTab('orders')}
                        >
                          <CardContent className="p-3 flex items-center justify-between">
                            <div className="min-w-0">
                              <p className="font-bold text-sm break-all">
                                {numerZamowienia(order, 'koniec4', { przedSkrotem: '#' })}
                                <span className="font-normal text-muted-foreground ml-2">
                                  {format(order.createdAt, 'd MMM', { locale: pl })}
                                </span>
                              </p>
                              <p className="text-xs text-muted-foreground">{totalItems} kuwet</p>
                            </div>
                            <Badge className={`${B2B_STATUS_COLORS[order.status]} text-xs`}>
                              {B2B_STATUS_LABELS[order.status]}
                            </Badge>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="catalog">
            {productsLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="h-60 rounded-xl" />
                ))}
              </div>
            ) : (
              <ProductCatalog 
                products={products} 
                onAddToCart={handleAddToCart} 
                allocations={allocations} 
                cartItems={cart}
                availability={availability}
              />
            )}
          </TabsContent>

          <TabsContent value="orders">
            {ordersLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-32 rounded-xl" />
                ))}
              </div>
            ) : (
              <B2BOrderList 
                orders={orders} 
                onCancelOrder={handleCancelOrder}
                isCancelling={cancelOrder.isPending}
              />
            )}
          </TabsContent>

          <TabsContent value="deliveries">
            {b2bLocation ? (
              <B2BIncomingDeliveries locationId={b2bLocation.id} />
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Brak przypisanej lokalizacji B2B
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Order Confirmation Modal */}
      <OrderConfirmationModal
        open={!!confirmationData}
        onClose={() => setConfirmationData(null)}
        onGoToOrders={() => {
          setConfirmationData(null);
          setActiveTab('orders');
        }}
        orderId={confirmationData?.orderId}
        orderNumber={confirmationData?.orderNumber}
        items={confirmationData?.items ?? []}
        deliveryDate={confirmationData?.deliveryDate}
      />
    </DashboardLayout>
  );
}
