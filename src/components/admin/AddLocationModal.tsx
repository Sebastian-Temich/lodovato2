import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LOCATION_TYPE_LABELS, LocationType } from '@/types/admin';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { WyborMiejscaPunktu } from '@/components/mapa/WyborMiejscaPunktu';
import { czyTypZMapa, type Miejsce } from '@/components/mapa/stale';

/** Dane nowej lokalizacji; `lat`/`lng` puste, gdy brak pinezki albo typ bez mapy (W-79 R2, R6). */
export interface NowaLokalizacja {
  name: string;
  address: string;
  type: LocationType;
  leaderId?: string;
  lat: number | null;
  lng: number | null;
}

interface AddLocationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (data: NowaLokalizacja) => void;
}

const SELECTABLE_TYPES: LocationType[] = ['warehouse', 'dry_storage', 'pos', 'b2b_virtual', 'truck'];

interface B2BClient {
  userId: string;
  name: string;
  email: string;
}

export function AddLocationModal({ open, onOpenChange, onAdd }: AddLocationModalProps) {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [type, setType] = useState<LocationType>('pos');
  const [leaderId, setLeaderId] = useState<string>('');
  const [b2bClients, setB2bClients] = useState<B2BClient[]>([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [miejsce, setMiejsce] = useState<Miejsce | null>(null);
  const zMapa = czyTypZMapa(type);

  useEffect(() => {
    if (type === 'b2b_virtual' && open && b2bClients.length === 0) {
      setLoadingClients(true);
      supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'b2b_client')
        .then(async ({ data: roles }) => {
          if (!roles || roles.length === 0) {
            setLoadingClients(false);
            return;
          }
          const userIds = roles.map((r) => r.user_id);
          const { data: profiles } = await supabase
            .from('profiles')
            .select('user_id, name, email')
            .in('user_id', userIds);
          // #185 c: na liście tylko konta z rolą (profil bez wpisu w user_roles odpada).
          const zRola = new Set(userIds);
          setB2bClients(
            (profiles ?? [])
              .filter((p) => zRola.has(p.user_id))
              .map((p) => ({ userId: p.user_id, name: p.name, email: p.email }))
          );
          setLoadingClients(false);
        });
    }
  }, [type, open]);

  const handleSubmit = () => {
    if (!name.trim() || !address.trim()) {
      toast({ title: 'Wypełnij nazwę i adres', variant: 'destructive' });
      return;
    }
    if (type === 'b2b_virtual' && !leaderId) {
      toast({ title: 'Wybierz klienta B2B', variant: 'destructive' });
      return;
    }
    onAdd({
      name: name.trim(),
      address: address.trim(),
      type,
      ...(type === 'b2b_virtual' && leaderId ? { leaderId } : {}),
      // Typ bez mapy przy zapisie czyści miejsce (W-79 R6); brak pinezki = obie kolumny puste (R2).
      lat: zMapa && miejsce ? miejsce.lat : null,
      lng: zMapa && miejsce ? miejsce.lng : null,
    });
    setName('');
    setAddress('');
    setType('pos');
    setLeaderId('');
    setMiejsce(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Na telefonie okno z mapą jest wyższe niż ekran: wysokość do 90% widoku, przewijanie w oknie. */}
      <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="uppercase tracking-wider">Dodaj lokalizację</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Nazwa</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="np. Lodziarnia Rynek" />
          </div>
          <div className="space-y-2">
            <Label>Adres</Label>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="np. ul. Rynek 5" />
          </div>
          {/* W-79: mapa pod adresem tylko dla punktu sprzedaży i klienta B2B (R1, Z1). */}
          {zMapa && <WyborMiejscaPunktu adres={address} miejsce={miejsce} onZmiana={setMiejsce} />}
          <div className="space-y-2">
            <Label>Typ</Label>
            <Select value={type} onValueChange={(v) => { setType(v as LocationType); setLeaderId(''); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SELECTABLE_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {LOCATION_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {type === 'b2b_virtual' && (
            <div className="space-y-2">
              <Label>Klient B2B</Label>
              {loadingClients ? (
                <p className="text-xs text-muted-foreground">Ładowanie klientów...</p>
              ) : b2bClients.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">Brak klientów B2B w systemie</p>
              ) : (
                <Select value={leaderId} onValueChange={setLeaderId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Wybierz klienta" />
                  </SelectTrigger>
                  <SelectContent>
                    {b2bClients.map((c) => (
                      <SelectItem key={c.userId} value={c.userId}>
                        {c.name} ({c.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}
          <Button onClick={handleSubmit} className="w-full">
            Dodaj
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
