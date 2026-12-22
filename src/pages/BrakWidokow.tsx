import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { IceCream, LogOut, LockKeyhole } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { TRASA_BRAK_WIDOKOW, sciezkaStartowa, useMatrycaRoli } from '@/types/auth';
import { ZmianaHasla } from '@/components/konto/ZmianaHasla';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

const TEKST_BRAK_WIDOKOW = 'Brak dostępnych widoków. Skontaktuj się z administratorem.';

/**
 * Rola bez żadnego włączonego widoku w matrycy (W-69/K9, Z8; ADR-031 pkt 5): komunikat, „Zmień
 * hasło” (W-94) i „Wyloguj”, w stylu ekranów logowania (ADR-032 pkt 10). Gdy administrator przywróci
 * widok, strona prowadzi na pierwszy dostępny widok roli.
 */
export default function BrakWidokow() {
  const { user, logout, isAuthenticated, isLoading } = useAuth();
  const { matryca, ladowanie } = useMatrycaRoli();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoading || ladowanie) return;
    if (!isAuthenticated || !user) {
      navigate('/login', { replace: true });
      return;
    }
    const cel = sciezkaStartowa(user.role, matryca);
    if (cel !== TRASA_BRAK_WIDOKOW) navigate(cel, { replace: true });
  }, [isLoading, ladowanie, isAuthenticated, user, matryca, navigate]);

  const wyloguj = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-brand-peach flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 polka-dots" />

      <Card className="w-full max-w-md relative z-10 shadow-2xl border-0 text-center">
        <CardHeader className="pb-2 pt-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <IceCream className="w-10 h-10 text-brand-black" strokeWidth={2.5} aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-black text-brand-black tracking-tight uppercase">LODOWATO</h1>
        </CardHeader>

        <CardContent className="pt-4 pb-8 px-8 space-y-6 flex flex-col items-center">
          <div className="w-20 h-20 bg-brand-peach rounded-full flex items-center justify-center text-brand-black mb-2">
            <LockKeyhole className="w-10 h-10" strokeWidth={2.5} aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <p className="text-lg text-brand-black font-bold" role="status">
              {TEKST_BRAK_WIDOKOW}
            </p>
            {user?.email && (
              <p className="text-xs text-muted-foreground pt-2">
                Zalogowano jako: <span className="font-semibold text-brand-black">{user.email}</span>
              </p>
            )}
          </div>

          <div className="w-full flex flex-col gap-2">
            <ZmianaHasla>
              <Button variant="outline" size="lg" className="w-full">
                <LockKeyhole className="w-4 h-4 mr-2" aria-hidden="true" />
                Zmień hasło
              </Button>
            </ZmianaHasla>
            <Button onClick={wyloguj} variant="outline" size="lg" className="w-full">
              <LogOut className="w-4 h-4 mr-2" aria-hidden="true" />
              Wyloguj
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
