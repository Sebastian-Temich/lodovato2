import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { hasloZgodne, KOMUNIKAT_ZASADY_HASLA, OPIS_ZASADY_HASLA } from '@/lib/haslo';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// Teksty z karty W-94, „Stany ekranu”. Odmowy przychodzą z konto-haslo z tym samym tekstem.
const ZLE_OBECNE = 'Obecne hasło jest nieprawidłowe';
const TO_SAMO_HASLO = 'Nowe hasło musi być inne niż obecne';
const ROZNE_HASLA = 'Hasła nie są takie same';
const BLAD_ZMIANY = 'Nie udało się zmienić hasła. Spróbuj ponownie.';
const CZESCIOWY_SUKCES =
  'Hasło zmienione. Nie udało się wylogować innych urządzeń: wyloguj się na nich ręcznie.';
/** Po tej odmowie aplikacja wylogowuje to urządzenie, więc okno znika razem z panelem. */
const SESJA_WYGASLA = 'Sesja wygasła. Zaloguj się ponownie.';

type Pole = 'obecne' | 'nowe' | 'powtorzone';
type Bledy = Partial<Record<Pole | 'zapis', string>>;

const PUSTE: Record<Pole, string> = { obecne: '', nowe: '', powtorzone: '' };

const POLE_ODMOWY: Record<string, Pole> = {
  [ZLE_OBECNE]: 'obecne',
  [KOMUNIKAT_ZASADY_HASLA]: 'nowe',
  [TO_SAMO_HASLO]: 'nowe',
};

function sprawdz({ obecne, nowe, powtorzone }: Record<Pole, string>): Bledy {
  const bledy: Bledy = {};
  if (!obecne) bledy.obecne = ZLE_OBECNE;
  if (!hasloZgodne(nowe)) bledy.nowe = KOMUNIKAT_ZASADY_HASLA;
  else if (nowe === obecne) bledy.nowe = TO_SAMO_HASLO;
  if (nowe !== powtorzone) bledy.powtorzone = ROZNE_HASLA;
  return bledy;
}

interface ZmianaHaslaProps {
  /** Przycisk „Zmień hasło”, który otwiera okno; wygląd należy do miejsca użycia. */
  children: React.ReactElement;
}

/**
 * Zmiana hasła zalogowanego użytkownika (W-94; ADR-043 pkt 5 i 9). Okno można zamknąć w trakcie zapisu:
 * wynik pokazuje wtedy komunikat poza oknem.
 */
export function ZmianaHasla({ children }: ZmianaHaslaProps) {
  const { zmienHaslo } = useAuth();
  const [otwarte, setOtwarte] = useState(false);
  const [hasla, setHasla] = useState(PUSTE);
  const [bledy, setBledy] = useState<Bledy>({});
  const [zapisuje, setZapisuje] = useState(false);
  // Bieżąca wartość po zakończeniu żądania, także po odmontowaniu.
  const widoczne = useRef(false);

  useEffect(() => () => {
    widoczne.current = false;
  }, []);

  const przelacz = (otworz: boolean) => {
    widoczne.current = otworz;
    setOtwarte(otworz);
    setHasla(PUSTE);
    setBledy({});
  };

  const zapisz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (zapisuje) return;
    const bledyDanych = sprawdz(hasla);
    setBledy(bledyDanych);
    if (Object.keys(bledyDanych).length > 0) return;

    setZapisuje(true);
    const wynik: Awaited<ReturnType<typeof zmienHaslo>> = await zmienHaslo(hasla.nowe, hasla.obecne).catch(
      () => ({ success: false }),
    );
    setZapisuje(false);

    if (wynik.success) {
      przelacz(false);
      if (wynik.czesciowo) toast.warning(CZESCIOWY_SUKCES);
      else toast.success('Hasło zmienione');
      return;
    }
    const powod = wynik.error ?? BLAD_ZMIANY;
    if (!widoczne.current || powod === SESJA_WYGASLA) toast.error(powod);
    else setBledy({ [POLE_ODMOWY[powod] ?? 'zapis']: powod });
  };

  const pole = (nazwa: Pole, etykieta: string, autoComplete: string, opis = '') => {
    const id = `zmiana-hasla-${nazwa}`;
    const blad = bledy[nazwa];
    return (
      <div className="space-y-2">
        <Label htmlFor={id}>{etykieta}</Label>
        <Input
          id={id}
          type="password"
          autoComplete={autoComplete}
          value={hasla[nazwa]}
          onChange={(e) => setHasla((poprzednie) => ({ ...poprzednie, [nazwa]: e.target.value }))}
          aria-describedby={`${id}-opis`}
          aria-invalid={!!blad}
          className="h-11"
        />
        <p
          id={`${id}-opis`}
          aria-live="polite"
          className={blad ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}
        >
          {blad ?? opis}
        </p>
      </div>
    );
  };

  return (
    <Dialog open={otwarte} onOpenChange={przelacz}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent aria-describedby={undefined} className="sm:max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-black uppercase tracking-tight">Zmień hasło</DialogTitle>
        </DialogHeader>

        <form onSubmit={zapisz} noValidate className="space-y-4">
          {pole('obecne', 'Obecne hasło', 'current-password')}
          {pole('nowe', 'Nowe hasło', 'new-password', OPIS_ZASADY_HASLA)}
          {pole('powtorzone', 'Powtórz nowe hasło', 'new-password')}

          {bledy.zapis && (
            <p role="alert" className="text-sm text-destructive">
              {bledy.zapis}
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" className="h-11" onClick={() => przelacz(false)}>
              Anuluj
            </Button>
            <Button
              type="submit"
              disabled={zapisuje}
              className="h-11 bg-brand-black text-white hover:bg-brand-black/90"
            >
              {zapisuje ? 'Zmieniam…' : 'Zmień hasło'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
