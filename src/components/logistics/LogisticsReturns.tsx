import { useState } from 'react';
import { RotateCcw, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  useLogisticsTruckId,
  useLogisticsTruckStock,
  useLogisticsReturn,
  useLogisticsLoss,
  type TruckStockRow,
} from '@/hooks/useLogistics';

export function LogisticsReturns() {
  const { data: truckId } = useLogisticsTruckId();
  const { data: truckStock = [], isLoading } = useLogisticsTruckStock(truckId);
  const returnMut = useLogisticsReturn();
  const lossMut = useLogisticsLoss();

  const [selected, setSelected] = useState<TruckStockRow | null>(null);
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState('');
  const [action, setAction] = useState<'return' | 'loss'>('return');

  const handleSubmit = async () => {
    if (!selected || !truckId) return;
    if (qty <= 0 || qty > selected.current_qty) {
      toast.error('Nieprawidłowa ilość');
      return;
    }
    if (action === 'loss' && !reason.trim()) {
      toast.error('Podaj powód straty');
      return;
    }

    try {
      if (action === 'return') {
        await returnMut.mutateAsync({
          batchId: selected.batch_id,
          truckLocationId: truckId,
          quantity: qty,
          notes: reason || 'Zwrot z pojazdu',
        });
        toast.success('Zwrot zapisany');
      } else {
        await lossMut.mutateAsync({
          batchId: selected.batch_id,
          truckLocationId: truckId,
          quantity: qty,
          notes: reason,
        });
        toast.success('Strata zapisana');
      }
      setSelected(null);
      setQty(1);
      setReason('');
    } catch {
      toast.error('Błąd przy zapisie');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <RotateCcw className="w-5 h-5" />
        <h2 className="text-lg font-black uppercase tracking-wider">Zwroty / Straty</h2>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 animate-spin" /></div>
      ) : truckStock.length === 0 ? (
        <p className="text-center py-8 text-muted-foreground">Brak towaru na aucie</p>
      ) : (
        <div className="space-y-2">
          {truckStock.map(item => (
            <Card
              key={item.batch_id}
              className={`border-2 cursor-pointer transition-all ${selected?.batch_id === item.batch_id ? 'ring-2 ring-primary' : ''}`}
              onClick={() => { setSelected(item); setQty(1); }}
            >
              <CardContent className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: item.flavor_color }} />
                  <div>
                    <div className="font-bold text-sm">{item.flavor_name}</div>
                    <div className="text-xs text-muted-foreground">{item.batch_number}</div>
                  </div>
                </div>
                <span className="text-xl font-black">{item.current_qty}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selected && (
        <Card className="border-2 border-primary">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold">
              {selected.flavor_name} — {selected.batch_number}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Select value={action} onValueChange={v => setAction(v as 'return' | 'loss')}>
              <SelectTrigger className="h-12 border-2 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="return">
                  <span className="flex items-center gap-2"><RotateCcw className="w-4 h-4" /> Zwrot do mroźni</span>
                </SelectItem>
                <SelectItem value="loss">
                  <span className="flex items-center gap-2"><Trash2 className="w-4 h-4" /> Strata</span>
                </SelectItem>
              </SelectContent>
            </Select>

            <Input
              type="number"
              min={1}
              max={selected.current_qty}
              value={qty}
              onChange={e => setQty(Number(e.target.value))}
              className="h-12 text-center text-lg font-bold border-2 rounded-xl"
              placeholder="Ilość"
            />

            {action === 'loss' && (
              <Input
                placeholder="Powód straty (wymagany)"
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="h-12 border-2 rounded-xl"
              />
            )}

            <Button
              size="lg"
              className="w-full h-14 font-bold text-base"
              onClick={handleSubmit}
              disabled={returnMut.isPending || lossMut.isPending}
            >
              {(returnMut.isPending || lossMut.isPending) ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : action === 'return' ? (
                <RotateCcw className="w-5 h-5 mr-2" />
              ) : (
                <Trash2 className="w-5 h-5 mr-2" />
              )}
              {action === 'return' ? 'Zapisz zwrot' : 'Zapisz stratę'}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
