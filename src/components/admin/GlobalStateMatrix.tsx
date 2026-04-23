import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FlavorProduct, LocationStock } from '@/types/admin';

interface GlobalStateMatrixProps {
  products: FlavorProduct[];
  locationStocks: LocationStock[];
}

export function GlobalStateMatrix({ products, locationStocks }: GlobalStateMatrixProps) {
  const activeProducts = products.filter((p) => p.isActive);

  const getTotalForFlavor = (flavorId: string) => {
    return locationStocks.reduce((sum, loc) => sum + (loc.stocks[flavorId] || 0), 0);
  };

  const getTotalForLocation = (locationId: string) => {
    const location = locationStocks.find((l) => l.locationId === locationId);
    if (!location) return 0;
    return Object.values(location.stocks).reduce((sum, qty) => sum + qty, 0);
  };

  const grandTotal = locationStocks.reduce(
    (sum, loc) => sum + Object.values(loc.stocks).reduce((s, q) => s + q, 0),
    0
  );

  return (
    <Card className="border-2">
      <CardHeader className="p-4 md:p-6">
        <CardTitle className="text-base md:text-lg font-bold uppercase tracking-wider">
          Globalny Stan Magazynowy
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">Macierz stanów magazynowych we wszystkich lokalizacjach per smak.</p>
      </CardHeader>
      <CardContent className="p-3 md:p-6">
        {/* Desktop/Tablet Table */}
        <div className="hidden md:block overflow-x-auto -mx-3 md:mx-0">
          <div className="min-w-[600px] px-3 md:px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-bold">Smak</TableHead>
                  {locationStocks.map((loc) => (
                    <TableHead key={loc.locationId} className="text-center font-bold text-xs lg:text-sm">
                      {loc.locationName}
                    </TableHead>
                  ))}
                  <TableHead className="text-center font-bold bg-brand-peach/30">SUMA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-5 h-5 lg:w-6 lg:h-6 rounded border-2 border-brand-black/10 flex-shrink-0"
                          style={{ backgroundColor: product.color }}
                        />
                        <span className="font-medium text-sm">{product.name}</span>
                      </div>
                    </TableCell>
                    {locationStocks.map((loc) => {
                      const qty = loc.stocks[product.id] || 0;
                      return (
                        <TableCell
                          key={loc.locationId}
                          className={`text-center font-bold ${
                            qty === 0
                              ? 'text-brand-red bg-brand-red/5'
                              : qty <= 3
                              ? 'text-amber-600 bg-amber-50'
                              : ''
                          }`}
                        >
                          {qty}
                        </TableCell>
                      );
                    })}
                    <TableCell className="text-center font-black bg-brand-peach/30">
                      {getTotalForFlavor(product.id)}
                    </TableCell>
                  </TableRow>
                ))}
                {/* Totals row */}
                <TableRow className="bg-muted/50">
                  <TableCell className="font-black">SUMA</TableCell>
                  {locationStocks.map((loc) => (
                    <TableCell key={loc.locationId} className="text-center font-black">
                      {getTotalForLocation(loc.locationId)}
                    </TableCell>
                  ))}
                  <TableCell className="text-center font-black bg-brand-peach text-brand-black">
                    {grandTotal}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {activeProducts.map((product) => (
            <div key={product.id} className="p-3 rounded-lg border-2 border-brand-black/10">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-6 h-6 rounded border-2 border-brand-black/10"
                  style={{ backgroundColor: product.color }}
                />
                <span className="font-bold text-brand-black">{product.name}</span>
                <span className="ml-auto font-black text-brand-peach bg-brand-black px-2 py-0.5 rounded text-sm">
                  {getTotalForFlavor(product.id)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {locationStocks.map((loc) => {
                  const qty = loc.stocks[product.id] || 0;
                  return (
                    <div
                      key={loc.locationId}
                      className={`flex justify-between px-2 py-1 rounded ${
                        qty === 0
                          ? 'text-brand-red bg-brand-red/10'
                          : qty <= 3
                          ? 'text-amber-600 bg-amber-50'
                          : 'bg-muted/50'
                      }`}
                    >
                      <span className="text-xs truncate">{loc.locationName}</span>
                      <span className="font-bold">{qty}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {/* Total summary */}
          <div className="p-3 rounded-lg bg-brand-peach border-2 border-brand-black">
            <div className="flex items-center justify-between">
              <span className="font-black uppercase">Suma Całkowita</span>
              <span className="text-2xl font-black">{grandTotal} szt</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
