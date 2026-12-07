import { useState } from 'react';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Truck, Package, ArrowRight, Star, Clock, AlertTriangle, CheckCircle, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useWarehouseStock, useRecipients, useTransferOut, MROZNIA_ID, StockItem } from '@/hooks/useInventory';
import { useDriversWithTrucks } from '@/hooks/useDrivers';
import { useFlavors } from '@/hooks/useFlavors';
import { getBatchStatus } from '@/types/production';
import { toast } from 'sonner';

export function TransferForm() {
  const [selectedRecipient, setSelectedRecipient] = useState<string>('');
  const [selectedFlavor, setSelectedFlavor] = useState<string>('');
  const [selectedBatch, setSelectedBatch] = useState<string>('');
  const [selectedDriver, setSelectedDriver] = useState<string>('');
  // Ilość jako wpisany tekst (W-49, B-401): pusta, ułamkowa albo poza zakresem blokuje wydanie.
  const [quantityInput, setQuantityInput] = useState<string>('');
  const [showRipeningWarning, setShowRipeningWarning] = useState(false);
  
  const { data: stock = [], isLoading: stockLoading } = useWarehouseStock();
  const { data: recipients = [], isLoading: recipientsLoading } = useRecipients();
  const { data: drivers = [], isLoading: driversLoading } = useDriversWithTrucks();
  const { data: flavors = [] } = useFlavors();
  const transferOut = useTransferOut();

  // Group stock by flavor
  const flavorStockMap = new Map<string, StockItem[]>();
  stock.forEach(item => {
    const existing = flavorStockMap.get(item.flavor_id) || [];
    existing.push(item);
    flavorStockMap.set(item.flavor_id, existing);
  });

  const availableBatches = selectedFlavor ? (flavorStockMap.get(selectedFlavor) || []) : [];
  const selectedBatchData = availableBatches.find(b => b.batch_id === selectedBatch);
  const selectedRecipientData = recipients.find(r => r.id === selectedRecipient);
  const selectedDriverData = drivers.find(d => d.userId === selectedDriver);

  // W-49 R1: liczba całkowita od 1 do stanu wybranej partii w mroźni.
  const batchQty = selectedBatchData ? Number(selectedBatchData.current_qty) : 0;
  const quantity = /^\d+$/.test(quantityInput.trim()) ? Number(quantityInput.trim()) : NaN;
  const isQuantityValid = !!selectedBatchData && quantity >= 1 && quantity <= batchQty;
  const quantityError = selectedBatchData && !isQuantityValid ? `Podaj ilość od 1 do ${batchQty} szt.` : '';
  const submitLabel = !selectedBatchData
    ? 'Wydaj Towar (0 szt.)'
    : isQuantityValid
      ? `Wydaj Towar (${quantity} szt.)`
      : 'Wydaj Towar';

  const getStatusBadge = (productionDate: string) => {
    const status = getBatchStatus(new Date(productionDate));
    switch (status) {
      case 'ripening':
        return <Badge className="bg-amber-100 text-amber-800 border-amber-300 gap-1 text-xs"><Clock className="w-3 h-3" />DOJRZEWANIE</Badge>;
      case 'stale':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/30 gap-1 text-xs"><AlertTriangle className="w-3 h-3" />ZALEGAJĄCE</Badge>;
      default:
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1 text-xs"><CheckCircle className="w-3 h-3" />OK</Badge>;
    }
  };

  const handleFlavorChange = (flavorId: string) => {
    setSelectedFlavor(flavorId);
    setSelectedBatch('');
    setQuantityInput('');
  };

  // W-49 R2: wybór partii ustawia ilość na cały stan partii (magazynier może ją zmniejszyć).
  const handleBatchChange = (batchId: string) => {
    setSelectedBatch(batchId);
    const batch = availableBatches.find(b => b.batch_id === batchId);
    setQuantityInput(batch ? String(Number(batch.current_qty)) : '');
  };

  const executeTransfer = async () => {
    const recipient = selectedRecipientData;
    const driver = selectedDriverData;
    if (!recipient || !driver || !isQuantityValid) return;

    try {
      await transferOut.mutateAsync({
        batchId: selectedBatch,
        fromLocationId: MROZNIA_ID,
        toLocationId: recipient.id,
        quantity,
        recipientName: recipient.name,
        recipientType: recipient.type || 'pos',
        driverId: driver.userId,
        truckLocationId: driver.truckId,
        recipientAddress: (recipient as any).address || recipient.name,
        flavorId: selectedBatchData?.flavor_id || '',
      });
      
      toast.success('Towar wydany!', {
        description: `${quantity} szt. → ${driver.name} → ${recipient.name}`,
      });

      setSelectedRecipient('');
      setSelectedFlavor('');
      setSelectedBatch('');
      setSelectedDriver('');
      setQuantityInput('');
    } catch (error: any) {
      toast.error('Błąd podczas wydania towaru', { description: error.message });
    }
  };

  const handleSubmit = async () => {
    if (!selectedRecipient || !selectedBatch || !selectedDriver) {
      toast.error('Uzupełnij wszystkie pola');
      return;
    }
    // Błędna ilość: komunikat stoi pod polem, a przycisk jest nieaktywny (W-49/K3).
    if (!isQuantityValid) return;

    if (selectedBatchData) {
      const status = getBatchStatus(new Date(selectedBatchData.production_date));
      if (status === 'ripening') {
        setShowRipeningWarning(true);
        return;
      }
    }

    await executeTransfer();
  };

  if (stockLoading || recipientsLoading || driversLoading) {
    return <Skeleton className="h-96 w-full rounded-xl" />;
  }

  const flavorsWithStock = flavors.filter(f => flavorStockMap.has(f.id));

  return (
    <div className="space-y-6">
      {/* Krok 1: Wybór odbiorcy */}
      <Card className="border-2">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-brand-black text-white flex items-center justify-center text-sm font-bold">1</div>
            Wybierz Odbiorcę
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedRecipient} onValueChange={setSelectedRecipient}>
            <SelectTrigger className="h-14 text-lg border-2">
              <SelectValue placeholder="Wybierz odbiorcę..." />
            </SelectTrigger>
            <SelectContent>
              {recipients.map((recipient) => (
                <SelectItem key={recipient.id} value={recipient.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <Truck className="w-5 h-5 text-muted-foreground" />
                    <span className="font-medium">{recipient.name}</span>
                    <Badge variant="outline" className="text-xs">{recipient.type}</Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Krok 2: Wybór smaku */}
      <Card className={`border-2 transition-opacity ${!selectedRecipient ? 'opacity-50 pointer-events-none' : ''}`}>
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-brand-black text-white flex items-center justify-center text-sm font-bold">2</div>
            Wybierz Smak
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {flavorsWithStock.map((flavor) => {
              const batches = flavorStockMap.get(flavor.id) || [];
              const totalQty = batches.reduce((sum, b) => sum + Number(b.current_qty), 0);
              const isSelected = selectedFlavor === flavor.id;
              const isLight = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5'].includes(flavor.color);
              
              return (
                <button
                  key={flavor.id}
                  onClick={() => handleFlavorChange(flavor.id)}
                  className={`
                    p-4 rounded-xl border-2 text-left transition-all
                    ${isSelected ? 'border-brand-black ring-2 ring-brand-black/20' : 'border-border hover:border-brand-black/30'}
                    cursor-pointer
                  `}
                  style={{ backgroundColor: flavor.color }}
                >
                  <span className={`font-bold text-sm ${isLight ? 'text-brand-black' : 'text-white'}`}>
                    {flavor.name}
                  </span>
                  <p className={`text-xs mt-1 ${isLight ? 'text-brand-black/70' : 'text-white/70'}`}>
                    {totalQty} szt.
                  </p>
                </button>
              );
            })}
          </div>
          {flavorsWithStock.length === 0 && (
            <p className="text-center text-muted-foreground py-4">Brak towaru w magazynie</p>
          )}
        </CardContent>
      </Card>

      {/* Krok 3: Wybór partii (FIFO) */}
      <Card className={`border-2 transition-opacity ${!selectedFlavor ? 'opacity-50 pointer-events-none' : ''}`}>
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-brand-black text-white flex items-center justify-center text-sm font-bold">3</div>
            Wybierz Partię
            <Badge variant="outline" className="ml-2 text-xs">FIFO - od najstarszej</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {availableBatches.length > 0 ? (
            <div className="space-y-3">
              {availableBatches.map((batch, index) => {
                const isOldest = index === 0;
                const isSelected = selectedBatch === batch.batch_id;
                
                return (
                  <button
                    key={batch.batch_id}
                    onClick={() => handleBatchChange(batch.batch_id)}
                    className={`
                      w-full p-4 rounded-xl text-left transition-all
                      ${isOldest ? 'border-4 border-brand-black bg-muted/50' : 'border-2 border-border'}
                      ${isSelected ? 'ring-2 ring-brand-black/30 bg-brand-peach/20' : 'hover:border-brand-black/30'}
                    `}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div 
                          className="w-10 h-10 rounded-lg flex-shrink-0"
                          style={{ backgroundColor: batch.flavor_color }}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-brand-black">{batch.batch_number}</span>
                            {isOldest && (
                              <Badge className="bg-brand-peach text-brand-black border-brand-black/20 gap-1">
                                <Star className="w-3 h-3" />
                                REKOMENDOWANA
                              </Badge>
                            )}
                            {getStatusBadge(batch.production_date)}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            Produkcja: {format(new Date(batch.production_date), 'd MMMM yyyy', { locale: pl })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-black text-brand-black">{batch.current_qty}</span>
                        <span className="text-sm text-muted-foreground ml-1">szt.</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Brak dostępnych partii tego smaku</p>
            </div>
          )}

          {/* Ilość wydania z wybranej partii (W-49, B-401) */}
          {selectedBatchData && (
            <div className="mt-4 space-y-2">
              <Label htmlFor="transfer-quantity" className="text-sm font-bold">Ilość (szt.)</Label>
              <Input
                id="transfer-quantity"
                type="number"
                inputMode="numeric"
                min={1}
                max={batchQty}
                step={1}
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                aria-invalid={!isQuantityValid}
                aria-describedby="transfer-quantity-stock transfer-quantity-error"
                className="h-14 text-lg border-2 w-full sm:max-w-xs"
              />
              <p id="transfer-quantity-stock" className="text-sm text-muted-foreground">
                Stan partii: {batchQty} szt.
              </p>
              <p id="transfer-quantity-error" aria-live="polite" className="text-sm font-medium text-destructive">
                {quantityError}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Krok 4: Wybór kierowcy */}
      <Card className={`border-2 transition-opacity ${!selectedBatch ? 'opacity-50 pointer-events-none' : ''}`}>
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-bold uppercase tracking-wider flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-brand-black text-white flex items-center justify-center text-sm font-bold">4</div>
            Wybierz Kierowcę
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedDriver} onValueChange={setSelectedDriver}>
            <SelectTrigger className="h-14 text-lg border-2">
              <SelectValue placeholder="Wybierz kierowcę..." />
            </SelectTrigger>
            <SelectContent>
              {drivers.map((driver) => (
                <SelectItem key={driver.userId} value={driver.userId} className="py-3">
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <span className="font-medium">{driver.name}</span>
                      <span className="text-xs text-muted-foreground ml-2">({driver.truckName})</span>
                    </div>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {drivers.length === 0 && (
            <p className="text-sm text-muted-foreground mt-2">Brak kierowców z przypisanymi ciężarówkami</p>
          )}
        </CardContent>
      </Card>

      {/* Podsumowanie */}
      <Card className={`border-2 border-brand-black transition-opacity ${!selectedDriver ? 'opacity-50 pointer-events-none' : ''}`}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Wydajesz</Label>
              {selectedBatchData && (
                <p className="text-lg font-bold text-brand-black mt-1">
                  {selectedBatchData.flavor_name} • {selectedBatchData.batch_number}
                </p>
              )}
            </div>
            <ArrowRight className="w-6 h-6 text-muted-foreground" />
            <div className="text-center">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Kierowca</Label>
              <p className="text-lg font-bold text-brand-black mt-1">
                {selectedDriverData?.name || '—'}
              </p>
            </div>
            <ArrowRight className="w-6 h-6 text-muted-foreground" />
            <div className="text-right">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Do</Label>
              <p className="text-lg font-bold text-brand-black mt-1">
                {selectedRecipientData?.name || '—'}
              </p>
            </div>
          </div>

          <Button
            variant="brand"
            size="lg"
            onClick={handleSubmit}
            disabled={!selectedRecipient || !selectedBatch || !selectedDriver || !isQuantityValid || transferOut.isPending}
            className="w-full h-14 text-lg"
          >
            <Truck className="w-5 h-5 mr-2" />
            {transferOut.isPending ? 'Wydawanie...' : submitLabel}
          </Button>
        </CardContent>
      </Card>

      {/* Ostrzeżenie: świeża produkcja */}
      <AlertDialog open={showRipeningWarning} onOpenChange={setShowRipeningWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Świeża produkcja
            </AlertDialogTitle>
            <AlertDialogDescription>
              Uwaga: partia <strong>{selectedBatchData?.batch_number}</strong> jest w fazie <strong>DOJRZEWANIA</strong> (&lt;18h od produkcji). Możesz kontynuować, ale upewnij się, że to świadoma decyzja.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Anuluj</AlertDialogCancel>
            <AlertDialogAction onClick={executeTransfer}>
              Tak, wydaj mimo to
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
