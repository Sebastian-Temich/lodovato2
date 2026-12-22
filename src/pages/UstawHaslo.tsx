import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, IceCream, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { sciezkaStartowa, useMatrycaRoli } from '@/types/auth';
import { hasloZgodne, KOMUNIKAT_ZASADY_HASLA, OPIS_ZASADY_HASLA } from '@/lib/haslo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const KLASA_ETYKIETY = 'text-xs font-bold uppercase tracking-wider text-brand-black';

/**
 * „Ustaw własne hasło” (W-93; ADR-043 pkt 9): jedyny ekran konta z hasłem tymczasowym, w układzie ekranu
 * logowania. Pilnuje go straż w App.tsx; po ustawieniu hasła prowadzi do panelu roli.
 */
export default function UstawHaslo() {
  const { user, zmienHaslo, logout, isAuthenticated, isLoading } = useAuth();
  const { matryca, ladowanie } = useMatrycaRoli();
  const navigate = useNavigate();
  const [noweHaslo, setNoweHaslo] = useState('');
  const [powtorzone, setPowtorzone] = useState('');
  const [widoczne, setWidoczne] = useState(false);
  const [bladHasla, setBladHasla] = useState('');
  const [bladPowtorzenia, setBladPowtorzenia] = useState('');
  const [bladZapisu, setBladZapisu] = useState('');
  const [zapisuje, setZapisuje] = useState(false);

  useEffect(() => {
    if (isLoading || ladowanie) return;
    if (!isAuthenticated || !user) navigate('/login', { replace: true });
    else if (!user.hasloTymczasowe) navigate(sciezkaStartowa(user.role, matryca), { replace: true });
  }, [isLoading, ladowanie, isAuthenticated, user, matryca, navigate]);

  const zapisz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (zapisuje) return;
    const zgodne = hasloZgodne(noweHaslo);
    const takieSame = noweHaslo === powtorzone;
    setBladHasla(zgodne ? '' : KOMUNIKAT_ZASADY_HASLA);
    setBladPowtorzenia(takieSame ? '' : 'Hasła nie są takie same');
    setBladZapisu('');
    if (!zgodne || !takieSame) return;

    setZapisuje(true);
    const wynik = await zmienHaslo(noweHaslo);
    setZapisuje(false);
    // Dalej prowadzi efekt wyżej: do panelu albo, bez ważnej sesji, na ekran logowania.
    if (wynik.success) toast.success('Hasło ustawione');
    else setBladZapisu(wynik.error ?? 'Nie udało się ustawić hasła. Spróbuj ponownie.');
  };

  const wyloguj = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-brand-peach flex flex-col p-4 relative overflow-hidden">
      <div className="absolute inset-0 polka-dots" />

      <header className="relative z-10 flex justify-end">
        <Button type="button" variant="logout" size="sm" onClick={wyloguj}>
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Wyloguj
        </Button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center py-4">
        <Card className="w-full max-w-md shadow-2xl border-0">
          <CardHeader className="text-center pb-2 pt-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <IceCream className="w-10 h-10 text-brand-black" strokeWidth={2.5} aria-hidden="true" />
            </div>
            <p className="text-4xl font-black text-brand-black tracking-tight">LODOWATO</p>
          </CardHeader>

          <CardContent className="pt-6 pb-8 px-8">
            <form onSubmit={zapisz} noValidate className="space-y-5">
              <h1 className="text-xl font-black text-brand-black uppercase tracking-wider">Ustaw własne hasło</h1>

              <div className="space-y-2">
                <Label htmlFor="nowe-haslo" className={KLASA_ETYKIETY}>
                  Nowe hasło
                </Label>
                <div className="relative">
                  <Input
                    id="nowe-haslo"
                    type={widoczne ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={noweHaslo}
                    onChange={(e) => setNoweHaslo(e.target.value)}
                    aria-describedby="nowe-haslo-opis"
                    aria-invalid={!!bladHasla}
                    className="h-12 text-base pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setWidoczne(!widoczne)}
                    aria-label={widoczne ? 'Ukryj hasło' : 'Pokaż hasło'}
                    className="absolute right-0 top-0 h-12 w-12 flex items-center justify-center text-muted-foreground hover:text-brand-black transition-colors"
                  >
                    {widoczne ? (
                      <EyeOff className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-5 h-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p
                  id="nowe-haslo-opis"
                  aria-live="polite"
                  className={bladHasla ? 'text-sm text-brand-red' : 'text-sm text-muted-foreground'}
                >
                  {bladHasla || OPIS_ZASADY_HASLA}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="powtorz-haslo" className={KLASA_ETYKIETY}>
                  Powtórz nowe hasło
                </Label>
                <Input
                  id="powtorz-haslo"
                  type={widoczne ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={powtorzone}
                  onChange={(e) => setPowtorzone(e.target.value)}
                  aria-describedby="powtorz-haslo-blad"
                  aria-invalid={!!bladPowtorzenia}
                  className="h-12 text-base"
                />
                <p id="powtorz-haslo-blad" aria-live="polite" className="text-sm text-brand-red">
                  {bladPowtorzenia}
                </p>
              </div>

              {bladZapisu && (
                <div role="alert" className="bg-brand-red/10 border border-brand-red/20 rounded-lg p-3">
                  <p className="text-sm text-brand-red font-medium text-center">{bladZapisu}</p>
                </div>
              )}

              <Button type="submit" variant="brand" size="lg" className="w-full" disabled={zapisuje}>
                {zapisuje ? 'Ustawiam…' : 'Ustaw hasło'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
