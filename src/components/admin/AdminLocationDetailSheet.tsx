import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { LOCATION_TYPE_LABELS, type POSLocation } from '@/types/admin';
import { useAdminLocationDetails } from '@/hooks/useAdminLocationDetails';
import { Building, MapPin, Package, ShoppingCart, TrendingUp, Users } from 'lucide-react';

interface AdminLocationDetailSheetProps {
  location: POSLocation | null;
  onClose: () => void;
}

function formatBoolean(value: boolean) {
  return value ? 'Tak' : 'Nie';
}

export function AdminLocationDetailSheet({ location, onClose }: AdminLocationDetailSheetProps) {
  const { data, isLoading } = useAdminLocationDetails();

  if (!location) return null;

  const details = data?.[location.id];
  const soldByCategoryEntries = Object.entries(details?.soldByCategoryYtd ?? {}).sort((a, b) => b[1] - a[1]);
  const leader = details?.employees.find((employee) => employee.role === 'leader');
  const sellersCount = details?.employees.filter((employee) => employee.role === 'seller').length ?? 0;

  return (
    <Sheet open={!!location} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader className="space-y-3 border-b pb-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SheetTitle className="text-xl font-black uppercase tracking-tight">
                {location.name}
              </SheetTitle>
              <SheetDescription className="mt-1 flex items-center gap-1 text-xs">
                <MapPin className="h-3.5 w-3.5" />
                {details?.configuration.address ?? location.address}
              </SheetDescription>
            </div>
            <Badge variant="outline" className="font-bold uppercase">
              {LOCATION_TYPE_LABELS[location.type] ?? location.type}
            </Badge>
          </div>
        </SheetHeader>

        <div className="space-y-6 py-5">
          {isLoading || !details ? (
            <div className="space-y-3">
              <Skeleton className="h-24 rounded-xl" />
              <Skeleton className="h-40 rounded-xl" />
              <Skeleton className="h-40 rounded-xl" />
            </div>
          ) : (
            <>
              <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-xl border bg-card p-4">
                  <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                    <ShoppingCart className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase">Zamówienia YTD</span>
                  </div>
                  <p className="text-2xl font-black">{details.ordersCountYtd}</p>
                </div>
                <div className="rounded-xl border bg-card p-4">
                  <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                    <Package className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase">Sztuki zamówione</span>
                  </div>
                  <p className="text-2xl font-black">{details.orderedUnitsYtd}</p>
                </div>
                <div className="rounded-xl border bg-card p-4">
                  <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                    <TrendingUp className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase">Sprzedane YTD</span>
                  </div>
                  <p className="text-2xl font-black">{details.soldUnitsYtd}</p>
                </div>
                <div className="rounded-xl border bg-card p-4">
                  <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase">Zespół</span>
                  </div>
                  <p className="text-2xl font-black">{details.employees.length}</p>
                </div>
              </section>

              <section className="rounded-xl border bg-card p-4">
                <div className="mb-4 flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <h3 className="text-sm font-black uppercase tracking-wider">Podsumowanie</h3>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-2 text-sm">
                    <p><span className="text-muted-foreground">Lider:</span> <span className="font-semibold">{leader?.name ?? 'Brak'}</span></p>
                    <p><span className="text-muted-foreground">Sprzedawcy:</span> <span className="font-semibold">{sellersCount}</span></p>
                    <p><span className="text-muted-foreground">Stan bieżący:</span> <span className="font-semibold">{details.currentStock} szt.</span></p>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p><span className="text-muted-foreground">Typ:</span> <span className="font-semibold">{LOCATION_TYPE_LABELS[location.type] ?? location.type}</span></p>
                    <p><span className="text-muted-foreground">Adres:</span> <span className="font-semibold">{details.configuration.address}</span></p>
                    <p><span className="text-muted-foreground">Lider konta:</span> <span className="font-semibold">{details.configuration.leaderName ?? 'Brak'}</span></p>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border bg-card p-4">
                <div className="mb-4 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  <h3 className="text-sm font-black uppercase tracking-wider">Sprzedaż lodów per kategoria od początku roku</h3>
                </div>
                {soldByCategoryEntries.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Brak sprzedaży lodów od początku roku.</p>
                ) : (
                  <div className="space-y-2">
                    {soldByCategoryEntries.map(([category, quantity]) => (
                      <div key={category} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                        <span className="font-semibold">{category}</span>
                        <span className="font-black">{quantity} szt.</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-xl border bg-card p-4">
                <div className="mb-4 flex items-center gap-2">
                  <Building className="h-4 w-4" />
                  <h3 className="text-sm font-black uppercase tracking-wider">Aktualna konfiguracja</h3>
                </div>
                <div className="grid gap-3 md:grid-cols-2 text-sm">
                  <p><span className="text-muted-foreground">Pojemność szafy:</span> <span className="font-semibold">{details.configuration.freezerCapacity}</span></p>
                  <p><span className="text-muted-foreground">Pojemność witryny:</span> <span className="font-semibold">{details.configuration.displayCapacity}</span></p>
                  <p><span className="text-muted-foreground">Witryna:</span> <span className="font-semibold">{formatBoolean(details.configuration.hasDisplayCase)}</span></p>
                  <p><span className="text-muted-foreground">Szafa POS:</span> <span className="font-semibold">{formatBoolean(details.configuration.hasPosFreezer)}</span></p>
                </div>
              </section>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}