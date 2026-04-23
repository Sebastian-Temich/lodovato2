import { Truck } from 'lucide-react';
import { useTruckStock } from '@/hooks/useDeliveries';
import { Skeleton } from '@/components/ui/skeleton';

export function TruckInventory() {
  const { data: stock, isLoading } = useTruckStock();

  const totalItems = (stock || []).reduce((sum, s) => sum + s.totalQuantity, 0);

  return (
    <div className="bg-brand-peach rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-black rounded-lg flex items-center justify-center">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-brand-black uppercase tracking-wide text-sm">
            Na pace
          </span>
        </div>
        {isLoading ? (
          <Skeleton className="w-16 h-8" />
        ) : (
          <span className="text-2xl font-black text-brand-black">{totalItems} szt</span>
        )}
      </div>

      {!isLoading && stock && stock.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {stock.map((item) => (
            <div
              key={item.flavorId}
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-brand-black"
              style={{ backgroundColor: `${item.flavorColor}60` }}
            >
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.flavorColor }} />
              {item.flavorName} ×{item.totalQuantity}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
