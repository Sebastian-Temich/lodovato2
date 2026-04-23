import { useState } from 'react';
import { Loader2, Truck, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useDriversWithTrucks } from '@/hooks/useDrivers';
import type { AcceptedOrder } from '@/hooks/useLogistics';

interface Props {
  order: AcceptedOrder | null;
  onClose: () => void;
  onAssign: (order: AcceptedOrder, driverId: string) => Promise<void>;
  logisticsUserId: string | null;
}

export function AssignDriverModal({ order, onClose, onAssign, logisticsUserId }: Props) {
  const { data: drivers = [] } = useDriversWithTrucks();
  const [selectedDriver, setSelectedDriver] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  const handleAssign = async () => {
    if (!order || !selectedDriver) return;
    setIsAssigning(true);
    try {
      await onAssign(order, selectedDriver);
      setSelectedDriver('');
      onClose();
    } finally {
      setIsAssigning(false);
    }
  };

  const handleSelfDeliver = async () => {
    if (!order || !logisticsUserId) return;
    setIsAssigning(true);
    try {
      await onAssign(order, logisticsUserId);
      setSelectedDriver('');
      onClose();
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <Dialog open={!!order} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Przypisz do kierowcy</DialogTitle>
          <DialogDescription>
            Towar załadowany. Wybierz kierowcę lub dostarcz samodzielnie.
          </DialogDescription>
        </DialogHeader>

        {order && (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium">
                Klient: <span className="font-bold">{order.client_name}</span>
              </p>
            </div>

            <div className="space-y-1">
              {order.items.map(item => (
                <div key={item.id} className="flex justify-between text-sm border rounded px-3 py-1.5">
                  <span>{item.flavor_name}</span>
                  <span className="font-bold">{item.quantity} szt.</span>
                </div>
              ))}
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Kierowca</label>
              <Select value={selectedDriver} onValueChange={setSelectedDriver}>
                <SelectTrigger>
                  <SelectValue placeholder="Wybierz kierowcę..." />
                </SelectTrigger>
                <SelectContent>
                  {drivers.map(d => (
                    <SelectItem key={d.userId} value={d.userId}>
                      {d.name} — {d.truckName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {logisticsUserId && (
            <Button
              variant="outline"
              onClick={handleSelfDeliver}
              disabled={isAssigning}
              className="gap-1"
            >
              <User className="w-4 h-4" />
              Sam dostarczę
            </Button>
          )}
          <Button
            onClick={handleAssign}
            disabled={!selectedDriver || isAssigning}
            className="gap-1"
          >
            {isAssigning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Truck className="w-4 h-4" />}
            Przypisz
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
