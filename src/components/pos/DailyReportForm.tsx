import { useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { POSStockItem } from '@/types/pos';
import { useToast } from '@/hooks/use-toast';

interface DailyReportFormProps {
  stock: POSStockItem[];
  onBack: () => void;
  onSubmit: (report: { flavorId: string; actual: number }[]) => Promise<void>;
  isLoading?: boolean;
}

function NumPad({
  flavorName,
  onConfirm,
  onClose,
}: {
  flavorName: string;
  onConfirm: (value: number) => void;
  onClose: () => void;
}) {
  const [display, setDisplay] = useState('');

  const press = (digit: string) => setDisplay((prev) => (prev.length < 4 ? prev + digit : prev));
  const clear = () => setDisplay('');
  const backspace = () => setDisplay((prev) => prev.slice(0, -1));
  const confirm = () => {
    onConfirm(parseInt(display || '0', 10));
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-xs p-4">
        <DialogHeader>
          <DialogTitle className="text-center text-lg">{flavorName}</DialogTitle>
        </DialogHeader>

        {/* Display */}
        <div className="bg-muted rounded-lg h-14 flex items-center justify-center text-3xl font-black tracking-widest text-foreground">
          {display || '0'}
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2 mt-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <Button
              key={d}
              variant="outline"
              className="h-14 text-2xl font-bold"
              onClick={() => press(d)}
            >
              {d}
            </Button>
          ))}
          <Button variant="outline" className="h-14 text-lg font-bold" onClick={clear}>
            C
          </Button>
          <Button variant="outline" className="h-14 text-2xl font-bold" onClick={() => press('0')}>
            0
          </Button>
          <Button variant="outline" className="h-14 text-lg font-bold" onClick={backspace}>
            ←
          </Button>
        </div>

        <Button
          variant="brand"
          className="w-full h-14 text-lg font-bold mt-2"
          onClick={confirm}
        >
          OK
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export function DailyReportForm({ stock, onBack, onSubmit, isLoading }: DailyReportFormProps) {
  const { toast } = useToast();
  const [actualValues, setActualValues] = useState<Record<string, number | null>>({});
  const [editingFlavor, setEditingFlavor] = useState<{ id: string; name: string } | null>(null);

  const handleConfirm = (flavorId: string, value: number) => {
    setActualValues((prev) => ({ ...prev, [flavorId]: value }));
  };

  const handleSubmit = async () => {
    const report = stock.map((item) => ({
      flavorId: item.flavorId,
      actual: actualValues[item.flavorId] ?? 0,
    }));
    await onSubmit(report);
    toast({
      title: 'Raport wysłany!',
      description: 'Dzienny raport stanów został zapisany.',
    });
    onBack();
  };

  return (
    <div className="max-w-xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="outline" size="icon" onClick={onBack} disabled={isLoading}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="font-black text-xl text-brand-black uppercase">
          Raport Dzienny
        </h2>
      </div>

      {/* Stock List */}
      <div className="space-y-3">
        {stock.map((item) => {
          const actual = actualValues[item.flavorId];
          const hasValue = actual !== null && actual !== undefined;
          const diff = hasValue ? actual - item.systemQuantity : null;

          return (
            <Card key={item.flavorId} className="border-2">
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-sm sm:text-lg text-brand-black truncate">
                      {item.flavorName}
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      System: <span className="font-bold">{item.systemQuantity}</span>
                    </p>
                    {diff !== null && (
                      <span
                        className={`text-sm font-bold ${
                          diff < 0
                            ? 'text-brand-red'
                            : diff > 0
                            ? 'text-green-600'
                            : 'text-muted-foreground'
                        }`}
                      >
                        Różnica: {diff > 0 ? '+' : ''}{diff}
                      </span>
                    )}
                  </div>

                  <Button
                    variant={hasValue ? 'default' : 'outline'}
                    className="h-10 sm:h-12 min-w-[90px] sm:min-w-[120px] text-sm sm:text-base font-bold shrink-0"
                    onClick={() => setEditingFlavor({ id: item.flavorId, name: item.flavorName })}
                    disabled={isLoading}
                  >
                    {hasValue ? actual : 'Podaj stan'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Submit */}
      <Button
        variant="brand"
        size="lg"
        className="w-full h-14 text-lg mt-6"
        onClick={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
        WYŚLIJ RAPORT
      </Button>

      {/* NumPad Modal */}
      {editingFlavor && (
        <NumPad
          flavorName={editingFlavor.name}
          onConfirm={(val) => handleConfirm(editingFlavor.id, val)}
          onClose={() => setEditingFlavor(null)}
        />
      )}
    </div>
  );
}
