import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Clock, History, ShoppingCart } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { B2B_ACTIVE_STATUSES, B2B_STATUS_COLORS, B2B_STATUS_LABELS, type B2BOrder } from '@/types/admin';
import { numerZamowienia } from '@/lib/numerZamowienia';
import { AKTYWNE_ZAMOWIENIE, odmiana } from '@/lib/odmiana';

const SZYBKA_AKCJA =
  'flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-card p-4 text-center shadow-sm transition-colors hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

interface StartKlientaProps {
  orders: B2BOrder[];
  isLoading: boolean;
  onZamow: () => void;
  onZamowienia: () => void;
}

/**
 * Start panelu klienta hurtowego (W-68 Z2: dzisiejszy Pulpit jako pozycja „Start”): szybkie akcje,
 * liczba aktywnych zamówień i ostatnie zamówienia; treść i teksty jak dzisiejsza zakładka Pulpit (F-26).
 */
export function StartKlienta({ orders, isLoading, onZamow, onZamowienia }: StartKlientaProps) {
  const recentOrders = orders.slice(0, 5);
  const activeOrders = orders.filter((o) => B2B_ACTIVE_STATUSES.includes(o.status));

  return (
    <div className="space-y-4">
      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={onZamow} className={SZYBKA_AKCJA}>
          <ShoppingCart aria-hidden="true" className="w-8 h-8 text-primary" />
          <span className="font-bold text-sm">Złóż zamówienie</span>
        </button>
        <button type="button" onClick={onZamowienia} className={SZYBKA_AKCJA}>
          <History aria-hidden="true" className="w-8 h-8 text-primary" />
          <span className="font-bold text-sm">Historia zamówień</span>
        </button>
      </div>

      {/* Active orders count */}
      {activeOrders.length > 0 && (
        <Card className="border-2 border-amber-200 bg-amber-50 rounded-2xl">
          <CardContent className="p-4 flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-600" />
            <p className="text-sm font-medium">
              Masz <span className="font-bold">{activeOrders.length}</span>{' '}
              {odmiana(activeOrders.length, AKTYWNE_ZAMOWIENIE)}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Recent Orders */}
      <div>
        <h2 className="font-bold text-sm text-muted-foreground uppercase mb-3">Ostatnie zamówienia</h2>
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : recentOrders.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-6">Brak zamówień</p>
        ) : (
          <div className="space-y-2">
            {recentOrders.map((order) => {
              const totalItems = order.items.reduce((s, i) => s + i.quantity, 0);
              return (
                <Card
                  key={order.id}
                  className="border rounded-xl cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={onZamowienia}
                >
                  <CardContent className="p-3 flex min-h-14 items-center justify-between">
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
  );
}
