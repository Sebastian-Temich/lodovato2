import { useState } from 'react';
import { Delete, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useVerifyPin } from '@/hooks/usePOS';

interface PinPadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (employeeId: string, employeeName: string) => void;
  locationId: string;
  title: string;
}

export function PinPadModal({ open, onOpenChange, onSuccess, locationId, title }: PinPadModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const verifyPin = useVerifyPin();

  const handleDigit = (digit: string) => {
    if (pin.length < 4) {
      setPin((prev) => prev + digit);
      setError(false);
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  const handleSubmit = async () => {
    try {
      const result = await verifyPin.mutateAsync({ locationId, pin });
      setPin('');
      setError(false);
      onOpenChange(false);
      onSuccess(result.employee_id, result.employee_name);
    } catch {
      setError(true);
      setPin('');
    }
  };

  const handleCancel = () => {
    setPin('');
    setError(false);
    onOpenChange(false);
  };

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center font-black text-xl uppercase tracking-wide">
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6 py-4">
          {/* PIN Display */}
          <div className="flex gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`w-14 h-14 rounded-full border-2 flex items-center justify-center text-2xl font-black transition-colors ${
                  error
                    ? 'border-brand-red bg-brand-red/10'
                    : pin[i]
                    ? 'border-brand-black bg-brand-peach'
                    : 'border-brand-black/20 bg-muted'
                }`}
              >
                {pin[i] ? '●' : ''}
              </div>
            ))}
          </div>

          {/* Error Message */}
          {error && (
            <p className="text-brand-red font-bold text-sm uppercase tracking-wide">
              Błędny PIN
            </p>
          )}

          {/* PIN Pad */}
          <div className="grid grid-cols-3 gap-3">
            {digits.map((digit, i) => {
              if (digit === '') {
                return <div key={i} className="w-20 h-20" />;
              }
              if (digit === 'del') {
                return (
                  <Button
                    key={i}
                    variant="outline"
                    className="w-20 h-20 rounded-full text-xl"
                    onClick={handleDelete}
                    disabled={pin.length === 0 || verifyPin.isPending}
                  >
                    <Delete className="w-6 h-6" />
                  </Button>
                );
              }
              return (
                <Button
                  key={i}
                  variant="outline"
                  className="w-20 h-20 rounded-full text-2xl font-bold hover:bg-brand-peach hover:text-brand-black"
                  onClick={() => handleDigit(digit)}
                  disabled={verifyPin.isPending}
                >
                  {digit}
                </Button>
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex gap-3 w-full">
            <Button
              variant="outline"
              className="flex-1 h-12"
              onClick={handleCancel}
              disabled={verifyPin.isPending}
            >
              ANULUJ
            </Button>
            <Button
              variant="brand"
              className="flex-1 h-12"
              onClick={handleSubmit}
              disabled={pin.length !== 4 || verifyPin.isPending}
            >
              {verifyPin.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : 'ZATWIERDŹ'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
