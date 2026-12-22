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
import { hasloZgodne, KOMUNIKAT_ZASADY_HASLA, OPIS_ZASADY_HASLA, wygenerujHaslo } from '@/lib/haslo';

interface ResetPasswordModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userEmail: string;
  /** `czesciowo`: hasło nadane, ale sesje konta nie zostały usunięte. Odrzucenie niesie komunikat błędu. */
  onReset: (newPassword: string) => Promise<{ czesciowo: boolean }>;
}

// Teksty z karty W-93, okno „Resetuj hasło”.
const SUKCES = 'Hasło tymczasowe nadane. Przekaż je pracownikowi: przy logowaniu ustawi własne.';
const CZESCIOWY_SUKCES =
  'Hasło tymczasowe nadane, ale nie udało się wylogować pracownika na jego urządzeniach. Do czasu zmiany hasła i tak nie zobaczy danych.';
export const BLAD_RESETU = 'Nie udało się zresetować hasła. Spróbuj ponownie.';

type Stan =
  | { etap: 'edycja' }
  | { etap: 'zapis' }
  | { etap: 'nadane'; czesciowo: boolean }
  | { etap: 'blad'; komunikat: string };

export function ResetPasswordModal({
  open,
  onOpenChange,
  userEmail,
  onReset,
}: ResetPasswordModalProps) {
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [stan, setStan] = useState<Stan>({ etap: 'edycja' });

  const zapisuje = stan.etap === 'zapis';
  const nadane = stan.etap === 'nadane';

  const wpisz = (haslo: string) => {
    setNewPassword(haslo);
    setError('');
  };

  const handleSubmit = async () => {
    if (zapisuje) return;
    if (!hasloZgodne(newPassword)) {
      setError(KOMUNIKAT_ZASADY_HASLA);
      return;
    }
    setStan({ etap: 'zapis' });
    try {
      const { czesciowo } = await onReset(newPassword);
      setStan({ etap: 'nadane', czesciowo });
    } catch (err: unknown) {
      setStan({ etap: 'blad', komunikat: err instanceof Error ? err.message : BLAD_RESETU });
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (zapisuje) return;
    if (!open) {
      wpisz('');
      setStan({ etap: 'edycja' });
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-black uppercase tracking-tight">
            Resetuj Hasło
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label className="text-muted-foreground">Użytkownik</Label>
            <p className="font-medium">{userEmail}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="newPassword">Hasło tymczasowe</Label>
            <div className="flex gap-2">
              {/* Widoczne tylko w tym oknie, także po nadaniu: administrator przekazuje je pracownikowi (W-93 R8). */}
              <Input
                id="newPassword"
                type="text"
                autoComplete="off"
                spellCheck={false}
                readOnly={zapisuje || nadane}
                value={newPassword}
                onChange={(e) => wpisz(e.target.value)}
                aria-describedby="newPassword-opis"
                aria-invalid={!!error}
              />
              {!nadane && (
                <Button type="button" variant="outline" disabled={zapisuje} onClick={() => wpisz(wygenerujHaslo())}>
                  Wygeneruj
                </Button>
              )}
            </div>
            <p
              id="newPassword-opis"
              className={error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}
            >
              {error || OPIS_ZASADY_HASLA}
            </p>
          </div>

          <div role="status">
            {stan.etap === 'nadane' && (
              <p className="text-sm font-medium">{stan.czesciowo ? CZESCIOWY_SUKCES : SUKCES}</p>
            )}
          </div>
          {stan.etap === 'blad' && (
            <p role="alert" className="text-sm text-destructive">
              {stan.komunikat}
            </p>
          )}
        </div>

        <DialogFooter>
          {nadane ? (
            <Button variant="outline" onClick={() => handleOpenChange(false)}>
              Zamknij
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={zapisuje}>
                Anuluj
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={zapisuje}
                className="bg-brand-black text-white hover:bg-brand-black/90"
              >
                {zapisuje ? 'Resetuję…' : 'Zapisz'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
