import { useState } from 'react';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SignatureCanvas } from './SignatureCanvas';
import { DeliveryPoint, DeliveryItem } from '@/types/driver';

interface DeliveryDetailProps {
  point: DeliveryPoint;
  onBack: () => void;
  onConfirm: (pointId: string, items: DeliveryItem[], signatureData: string | null) => void;
  isConfirming?: boolean;
}

export function DeliveryDetail({ point, onBack, onConfirm, isConfirming }: DeliveryDetailProps) {
  const [items, setItems] = useState<DeliveryItem[]>(point.items);
  const [signatureData, setSignatureData] = useState<string | null>(null);

  const updateQuantity = (flavorId: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.flavorId !== flavorId) return item;
        const original = point.items.find((i) => i.flavorId === flavorId);
        const maxQty = original?.quantity ?? item.quantity;
        const newQty = Math.max(0, Math.min(maxQty, item.quantity + delta));
        return { ...item, quantity: newQty };
      })
    );
  };

  const handleConfirm = () => {
    onConfirm(point.id, items, signatureData);
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="flex flex-col min-h-[calc(100vh-200px)]">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="outline" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h2 className="font-black text-xl text-brand-black uppercase">{point.name}</h2>
          <p className="text-sm text-muted-foreground">{point.address}</p>
        </div>
      </div>

      {/* Items List */}
      <div className="space-y-3 flex-1">
        <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">
          Towar do wydania ({totalItems} szt)
        </h3>

        {items.map((item) => (
          <Card key={item.flavorId} className="border-2">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl" style={{ backgroundColor: item.color }} />
                  <div>
                    <span className="font-bold text-lg text-brand-black">{item.flavorName}</span>
                    {item.batchId && (
                      <p className="text-xs text-muted-foreground">Partia: {item.batchId.slice(0, 8)}…</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-14 h-14 rounded-xl text-xl font-bold"
                    onClick={() => updateQuantity(item.flavorId, -1)}
                    disabled={item.quantity === 0}
                  >
                    <Minus className="w-6 h-6" />
                  </Button>
                  <span className="w-12 text-center text-2xl font-black text-brand-black">
                    {item.quantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-14 h-14 rounded-xl text-xl font-bold"
                    onClick={() => updateQuantity(item.flavorId, 1)}
                    disabled={item.quantity >= (point.items.find((i) => i.flavorId === item.flavorId)?.quantity ?? 0)}
                  >
                    <Plus className="w-6 h-6" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Signature Canvas */}
        <div className="mt-6">
          <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-3">
            Podpis Odbiorcy
          </h3>
          <SignatureCanvas onSignatureChange={setSignatureData} />
        </div>
      </div>

      {/* Sticky Footer */}
      <div className="sticky bottom-0 left-0 right-0 bg-background pt-4 pb-6 -mx-4 px-4 border-t mt-6">
        <Button
          variant="brand"
          size="lg"
          className="w-full h-14 text-lg"
          onClick={handleConfirm}
          disabled={isConfirming}
        >
          {isConfirming ? 'POTWIERDZANIE...' : 'POTWIERDŹ DOSTAWĘ'}
        </Button>
      </div>
    </div>
  );
}
