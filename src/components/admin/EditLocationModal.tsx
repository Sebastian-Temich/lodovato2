import { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface LeaderOption {
  userId: string;
  name: string;
  email: string;
  /** `null` dla konta bez roli (`admin-users`, `list_users`). */
  role: string | null;
}

interface EditLocationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationId: string;
  locationName: string;
  locationType?: string;
  currentLeaderId: string | null;
  onSave: (locationId: string, leaderId: string | null) => void;
}

const ROLE_LABELS: Record<string, string> = {
  driver: 'Kierowca',
  logistics: 'Logistyk',
  pos_leader: 'Lider POS',
  warehouse: 'Magazyn',
  admin: 'Admin',
  ceo: 'CEO',
  production_manager: 'Produkcja',
  b2b_client: 'Klient B2B',
};

function getEligibleRolesForType(type?: string): string[] {
  switch (type) {
    case 'truck':
      return ['driver', 'logistics', 'admin', 'ceo'];
    case 'pos':
    case 'b2b_virtual':
    case 'b2b':
      return ['pos_leader', 'admin', 'ceo'];
    case 'warehouse':
    case 'dry_storage':
      return ['warehouse', 'admin', 'ceo'];
    default:
      return ['pos_leader', 'warehouse', 'driver', 'logistics', 'admin', 'ceo'];
  }
}

const BRAK = '__none__';

async function pobierzUzytkownikow(): Promise<LeaderOption[]> {
  try {
    const response = await supabase.functions.invoke('admin-users', {
      body: { action: 'list_users' },
    });
    return response.data?.users || [];
  } catch {
    return [];
  }
}

/** `leader_id` lokalizacji; `undefined`, gdy odczyt się nie udał (wtedy zostaje wartość z propsów). */
async function pobierzLidera(locationId: string): Promise<string | null | undefined> {
  if (!locationId) return undefined;
  try {
    const { data, error } = await supabase
      .from('pos_locations')
      .select('leader_id')
      .eq('id', locationId)
      .maybeSingle();
    if (error) return undefined;
    return data?.leader_id ?? null;
  } catch {
    return undefined;
  }
}

export function EditLocationModal({
  open,
  onOpenChange,
  locationId,
  locationName,
  locationType,
  currentLeaderId,
  onSave,
}: EditLocationModalProps) {
  const [leaderId, setLeaderId] = useState<string>(currentLeaderId || BRAK);
  const [obecnyLider, setObecnyLider] = useState<string | null>(currentLeaderId);
  const [allUsers, setAllUsers] = useState<LeaderOption[]>([]);
  const [loading, setLoading] = useState(false);

  const isTruck = locationType === 'truck';
  const fieldLabel = isTruck ? 'Przypisany kierowca' : 'Lider / Odpowiedzialny';
  const dialogTitle = isTruck ? 'Przypisz kierowcę do pojazdu' : 'Edytuj lokalizację';
  const placeholder = isTruck ? 'Wybierz kierowcę' : 'Wybierz lidera';

  const eligibleRoles = useMemo(() => getEligibleRolesForType(locationType), [locationType]);

  // Obecny lider jest na liście także wtedy, gdy jego rola nie pasuje do typu lokalizacji (np. klient
  // B2B jako lider punktu hurtowego); inaczej pole wyglądałoby na puste (#179 pkt 3). Konto bez roli
  // nigdy nie jest na liście, także jako obecny lider (#185 c).
  const leaders = useMemo(
    () =>
      allUsers.filter(
        (u) => Boolean(u.role) && (eligibleRoles.includes(u.role as string) || u.userId === obecnyLider),
      ),
    [allUsers, eligibleRoles, obecnyLider],
  );

  useEffect(() => {
    if (!open) return;
    let anulowane = false;
    setLeaderId(currentLeaderId || BRAK);
    setObecnyLider(currentLeaderId);

    (async () => {
      setLoading(true);
      // #179 pkt 3: lider z bazy (pos_locations.leader_id), bo lista Lokalizacji go nie przekazuje.
      const [users, liderZBazy] = await Promise.all([pobierzUzytkownikow(), pobierzLidera(locationId)]);
      if (anulowane) return;
      const lider = liderZBazy === undefined ? currentLeaderId : liderZBazy;
      setAllUsers(users);
      setObecnyLider(lider);
      setLeaderId(lider || BRAK);
      setLoading(false);
    })();

    return () => {
      anulowane = true;
    };
  }, [open, currentLeaderId, locationId]);

  const handleSave = () => {
    onSave(locationId, leaderId === BRAK ? null : leaderId);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-black uppercase tracking-tight">
            {dialogTitle}
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          Lokalizacja: <strong>{locationName}</strong>
        </p>

        <div className="space-y-2">
          <Label>{fieldLabel}</Label>
          {loading ? (
            <div className="flex items-center gap-2 py-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm text-muted-foreground">Ładowanie…</span>
            </div>
          ) : (
            <>
              <Select value={leaderId} onValueChange={setLeaderId}>
                <SelectTrigger>
                  <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={BRAK}>— Brak —</SelectItem>
                  {leaders.map((l) => (
                    <SelectItem key={l.userId} value={l.userId}>
                      {l.name} · {ROLE_LABELS[l.role ?? ''] ?? l.role} ({l.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {leaders.length === 0 && (
                <p className="text-xs text-muted-foreground italic">
                  Brak użytkowników o pasujących rolach ({eligibleRoles.join(', ')}).
                </p>
              )}
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Anuluj
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            Zapisz
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
