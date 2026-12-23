import { useState, useCallback, type ReactNode } from 'react';
import { ShoppingCart } from 'lucide-react';
import { UkladDotykowy } from '@/components/uklad';
import { OD_BIURKA, useZapytanieMedialne } from '@/components/uklad/useZapytanieMedialne';
import { ProductCatalog } from '@/components/b2b/ProductCatalog';
import { KoszykPanel } from '@/components/b2b/KoszykPanel';
import { PasekKoszyka } from '@/components/b2b/PasekKoszyka';
import { StartKlienta } from '@/components/b2b/StartKlienta';
import { podsumujKoszyk } from '@/components/b2b/koszyk';
import { B2BOrderList } from '@/components/b2b/B2BOrderList';
import { B2BIncomingDeliveries } from '@/components/b2b/IncomingDeliveries';
import { OrderConfirmationModal } from '@/components/b2b/OrderConfirmationModal';
import {
  useB2BProducts, useB2BOrders, useSubmitB2BOrder,
  useB2BAllocations, useB2BAvailability, useCancelB2BOrder
} from '@/hooks/useB2B';
import { useIncomingDeliveries } from '@/hooks/useIncomingDeliveries';
import { WidokInstrukcji } from '@/components/instrukcja/WidokInstrukcji';
import { useAktywnyWidok } from '@/hooks/useWidokiRoli';
import { ZAKLADKA_INSTRUKCJI } from '@/lib/widoki';
import { CartItem } from '@/types/admin';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

// Panel Klienta B2B w designie v2 (W-68; ADR-032 pkt 6, 7): układ dotykowy z paskiem z rejestru widoków
// (useWidokiRoli('b2b') przez useAktywnyWidok), aktywny widok w ?widok=. Koszyk to pozycja pomocnicza
// widoku b2b.katalog: na telefonie osobny ekran koszyka (z katalogu pasek „Przejdź do koszyka”), od
// 1024 px koszyk obok katalogu. Treść widoków to dzisiejsze komponenty z tą samą logiką i tekstami.

/** Pozycje paska klienta B2B: Start, Katalog, Koszyk, Zamówienia, Dostawy, Instrukcja (W-91 R2). */
const LIMIT_POZYCJI_B2B = 6;

function useB2BLocation() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['b2b-location', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('pos_locations')
        .select('id, name')
        // N6, W-31: punkt klienta typu b2b albo b2b_virtual; przy kilku punktach najstarszy.
        .in('type', ['b2b', 'b2b_virtual'])
        .eq('leader_id', user.id)
        .order('created_at')
        .limit(1)
        .maybeSingle();
      // W-75 B3: błąd odczytu to błąd zapytania, a nie „brak punktu”.
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
}

export default function B2BDashboard() {
  // Zmiany na żywo: useOdswiezanieNaZywo w DashboardLayout (przez UkladDotykowy; W-71, ADR-033 pkt 2).
  const { widoki, aktywny, ustawWidok } = useAktywnyWidok('b2b');
  const koszykObok = useZapytanieMedialne(OD_BIURKA);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [pokazKoszyk, setPokazKoszyk] = useState(false);
  const [dataDostawy, setDataDostawy] = useState<Date>();
  const [uwagi, setUwagi] = useState('');
  const [confirmationData, setConfirmationData] = useState<{
    orderId: string;
    orderNumber: string | null;
    items: CartItem[];
    deliveryDate: Date;
  } | null>(null);

  const { data: products = [], isLoading: productsLoading } = useB2BProducts();
  const { data: orders = [], isLoading: ordersLoading } = useB2BOrders();
  const { data: allocations = [], isError: bladLimitow } = useB2BAllocations();
  const { data: availability = {} } = useB2BAvailability();
  const { data: b2bLocation, isError: bladPunktu } = useB2BLocation();
  // #272: licznik na „Dostawy” to długość listy „W drodze” (to samo zapytanie co w DostawyOdbiorcy).
  const { data: dostawyWDrodze = [] } = useIncomingDeliveries(b2bLocation?.id);
  const submitOrder = useSubmitB2BOrder();
  const cancelOrder = useCancelB2BOrder();
  const { toast } = useToast();

  const wybierzWidok = (klucz: string) => {
    setPokazKoszyk(false);
    ustawWidok(klucz);
  };

  const otworzKoszyk = () => {
    setPokazKoszyk(true);
    ustawWidok('b2b.katalog');
  };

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
    const cartSnapshot = [...cart];
    try {
      const result = await submitOrder.mutateAsync({
        cart, deliveryDate, notes, allocations, availability
      });
      setCart([]);
      // Jak dzisiejsza szuflada koszyka, która zamykała się po złożeniu: na telefonie powrót do katalogu.
      setPokazKoszyk(false);
      setConfirmationData({
        orderId: result.id,
        orderNumber: result.order_number,
        items: cartSnapshot,
        deliveryDate,
      });
    } catch (err) {
      toast({
        title: 'Błąd',
        description: (err as { message?: string } | null)?.message || 'Nie udało się złożyć zamówienia. Spróbuj ponownie.',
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

  const koszyk = (
    <KoszykPanel
      items={cart}
      onRemoveItem={handleRemoveFromCart}
      onClearCart={handleClearCart}
      onSubmitOrder={handleSubmitOrder}
      isSubmitting={submitOrder.isPending}
      deliveryDate={dataDostawy}
      onDeliveryDateChange={setDataDostawy}
      notes={uwagi}
      onNotesChange={setUwagi}
      className={koszykObok ? 'lg:sticky lg:top-4' : undefined}
    />
  );

  const katalog = productsLoading ? (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4">
      {[...Array(6)].map((_, i) => (
        <Skeleton key={i} className="h-60 rounded-xl" />
      ))}
    </div>
  ) : bladLimitow ? (
    // W-75 B2: bez wykorzystania limitów katalog nie pokazuje liczb dostępności (byłyby za duże).
    <div role="alert" className="text-center py-8 text-muted-foreground">
      Nie udało się wczytać danych.
    </div>
  ) : (
    <ProductCatalog
      products={products}
      onAddToCart={handleAddToCart}
      allocations={allocations}
      cartItems={cart}
      availability={availability}
    />
  );

  const tresc: Record<string, ReactNode> = {
    start: (
      <StartKlienta
        orders={orders}
        isLoading={ordersLoading}
        onZamow={() => wybierzWidok('b2b.katalog')}
        onZamowienia={() => wybierzWidok('b2b.zamowienia')}
      />
    ),
    katalog: koszykObok ? (
      // Tablet i szerzej: katalog z koszykiem obok (Catalog + CartBody z B2BV2.jsx).
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6">
        {katalog}
        {koszyk}
      </div>
    ) : pokazKoszyk ? (
      koszyk
    ) : (
      <div className="flex flex-col gap-4">
        {katalog}
        <div className="sticky bottom-[92px] z-30 md:bottom-4">
          <PasekKoszyka pozycje={cart} onPrzejdz={otworzKoszyk} />
        </div>
      </div>
    ),
    zamowienia: ordersLoading ? (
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
    ),
    dostawy: bladPunktu ? (
      <div role="alert" className="text-center py-8 text-muted-foreground">
        Nie udało się wczytać danych klienta. Odśwież stronę.
      </div>
    ) : b2bLocation ? (
      <B2BIncomingDeliveries locationId={b2bLocation.id} />
    ) : (
      <div className="text-center py-8 text-muted-foreground">
        Brak przypisanej lokalizacji B2B
      </div>
    ),
    [ZAKLADKA_INSTRUKCJI]: <WidokInstrukcji />,
  };

  const koszykAktywny = pokazKoszyk && aktywny?.klucz === 'b2b.katalog';

  return (
    <UkladDotykowy
      widoki={widoki}
      aktywny={aktywny?.klucz}
      onWybierz={wybierzWidok}
      liczniki={{ 'b2b.dostawy': dostawyWDrodze.length }}
      // W-91, ADR-042 pkt 1: sześć pozycji (z Koszykiem i „Instrukcją”) w pasku i szynie, bez „Więcej”.
      limitPozycji={LIMIT_POZYCJI_B2B}
      pozycjePomocnicze={[
        {
          nazwa: 'koszyk',
          etykieta: 'Koszyk',
          ikona: ShoppingCart,
          po: 'b2b.katalog',
          licznik: podsumujKoszyk(cart).sztuki,
          aktywna: koszykAktywny,
          onClick: otworzKoszyk,
        },
      ]}
    >
      {/* Miejsce pracy (MTopBar z MobileShell.jsx): nagłówek panelu jak dziś. */}
      <div className="rounded-2xl bg-brand-peach px-4 py-3 sm:px-6 sm:py-4">
        <h1 className="text-lg font-black uppercase tracking-tight text-brand-black sm:text-2xl">Panel B2B</h1>
        <p className="mt-1 hidden text-sm font-medium text-brand-black/70 sm:block">
          Przeglądaj katalog dostępnych smaków, składaj zamówienia hurtowe, śledź status realizacji i odbieraj dostawy.
        </p>
      </div>

      {aktywny && <div key={aktywny.klucz}>{tresc[aktywny.zakladka]}</div>}

      {/* Order Confirmation Modal */}
      <OrderConfirmationModal
        open={!!confirmationData}
        onClose={() => setConfirmationData(null)}
        onGoToOrders={() => {
          setConfirmationData(null);
          wybierzWidok('b2b.zamowienia');
        }}
        orderId={confirmationData?.orderId}
        orderNumber={confirmationData?.orderNumber}
        items={confirmationData?.items ?? []}
        deliveryDate={confirmationData?.deliveryDate}
      />
    </UkladDotykowy>
  );
}
