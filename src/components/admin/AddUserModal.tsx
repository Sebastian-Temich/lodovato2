import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { UserRole, ROLE_LABELS } from '@/types/auth';
import { hasloZgodne, KOMUNIKAT_ZASADY_HASLA, OPIS_ZASADY_HASLA, wygenerujHaslo } from '@/lib/haslo';

interface AddUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Odrzucenie (reject) zostawia formularz wypełniony; komunikat pokazuje wołający. */
  onAdd:(email: string, password: string, name: string, role: UserRole) => void | Promise<void>;
}

// Role do wyboru (W-89 R1, K3): bez dawnej roli prezesa.
const ALL_ROLES: UserRole[] = [
  'admin',
  'production_manager',
  'warehouse',
  'driver',
  'logistics',
  'pos_leader',
  'b2b_client',
];

export function AddUserModal({ open, onOpenChange, onAdd }: AddUserModalProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole | ''>('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [zapisuje, setZapisuje] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      newErrors.email = 'Email jest wymagany';
    } else if (!emailRegex.test(email)) {
      newErrors.email = 'Nieprawidłowy format email';
    }

    if (!name.trim()) {
      newErrors.name = 'Imię i nazwisko jest wymagane';
    } else if (name.trim().length < 2) {
      newErrors.name = 'Minimum 2 znaki';
    }

    if (!hasloZgodne(password)) {
      newErrors.password = KOMUNIKAT_ZASADY_HASLA;
    }

    if (!role) {
      newErrors.role = 'Wybierz rolę';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (zapisuje || !validate() || !role) return;
    setZapisuje(true);
    try {
      await onAdd(email.trim().toLowerCase(), password, name.trim(), role);
      resetForm();
    } catch {
      // Komunikat pokazał wołający; dane zostają do poprawy.
    } finally {
      setZapisuje(false);
    }
  };

  const resetForm = () => {
    setEmail('');
    setName('');
    setPassword('');
    setRole('');
    setErrors({});
  };

  const handleOpenChange = (open: boolean) => {
    if (zapisuje) return;
    if (!open) resetForm();
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-black uppercase tracking-tight">
            Nowy Użytkownik
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="uzytkownik@firma.pl"
              maxLength={254}
            />
            {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Imię i nazwisko</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jan Kowalski"
              maxLength={100}
            />
            {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Hasło tymczasowe</Label>
            <div className="flex gap-2">
              {/* Widoczne: administrator przekazuje je pracownikowi (W-92/K4, W-93 R8). */}
              <Input
                id="password"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby="password-opis"
                aria-invalid={!!errors.password}
              />
              <Button
                type="button"
                variant="outline"
                disabled={zapisuje}
                onClick={() => {
                  setPassword(wygenerujHaslo());
                  setErrors(({ password: _, ...reszta }) => reszta);
                }}
              >
                Wygeneruj
              </Button>
            </div>
            <p
              id="password-opis"
              className={errors.password ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}
            >
              {errors.password || OPIS_ZASADY_HASLA}
            </p>
          </div>

          <div className="space-y-2">
            <Label>Rola</Label>
            <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
              <SelectTrigger>
                <SelectValue placeholder="Wybierz rolę" />
              </SelectTrigger>
              <SelectContent>
                {ALL_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.role && <p className="text-sm text-destructive">{errors.role}</p>}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={zapisuje}>
            Anuluj
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={zapisuje}
            className="bg-brand-black text-white hover:bg-brand-black/90"
          >
            {zapisuje && <Loader2 aria-hidden="true" className="w-4 h-4 mr-2 animate-spin" />}
            Dodaj
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
