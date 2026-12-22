import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { sciezkaStartowa, useMatrycaRoli } from '@/types/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { IceCream, Eye, EyeOff, ArrowLeft } from 'lucide-react';

export default function Login() {
  /** Informacja „Zapomniałeś hasła?” w miejscu formularza (W-95): bez pól i bez wywołania serwera. */
  const [zapomniane, setZapomniane] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { login, isAuthenticated, user } = useAuth();
  const { matryca, ladowanie } = useMatrycaRoli();
  const navigate = useNavigate();

  // Redirect authenticated users: pierwszy włączony widok roli (R8), po odczycie matrycy.
  useEffect(() => {
    if (isAuthenticated && user && !ladowanie) {
      navigate(sciezkaStartowa(user.role, matryca), { replace: true });
    }
  }, [isAuthenticated, user, navigate, matryca, ladowanie]);

  const przelaczZapomniane = (pokaz: boolean) => {
    setPassword('');
    setError('');
    setZapomniane(pokaz);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const result = await login(email, password);

    if (result.success && result.redirectTo) {
      navigate(result.redirectTo);
    } else {
      setError(result.error || 'Wystąpił błąd podczas logowania');
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-brand-peach flex items-center justify-center p-4 relative overflow-hidden">
      {/* Polka Dots Pattern */}
      <div className="absolute inset-0 polka-dots" />

      {/* Login Card */}
      <Card className="w-full max-w-md relative z-10 shadow-2xl border-0">
        <CardHeader className="text-center pb-2 pt-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <IceCream className="w-10 h-10 text-brand-black" strokeWidth={2.5} />
          </div>
          <h1 className="text-4xl font-black text-brand-black tracking-tight">
            LODOWATO
          </h1>
          <p className="text-sm text-muted-foreground mt-2 font-medium">
            System operacyjny produkcji lodów
          </p>
        </CardHeader>

        <CardContent className="pt-6 pb-8 px-8">
          {/* Login Form */}
          {!zapomniane && (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-brand-black">
                  Adres Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="twoj@email.pl"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-12 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-brand-black">
                  Hasło
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-12 text-base pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-brand-black transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="bg-brand-red/10 border border-brand-red/20 rounded-lg p-3">
                  <p className="text-sm text-brand-red font-medium text-center">{error}</p>
                </div>
              )}

              <Button
                type="submit"
                variant="brand"
                size="lg"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? 'LOGOWANIE...' : 'ZALOGUJ SIĘ'}
              </Button>

              {/* Links */}
              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => przelaczZapomniane(true)}
                  className="text-sm text-muted-foreground hover:text-brand-black transition-colors font-medium"
                >
                  Zapomniałeś hasła?
                </button>
              </div>
            </form>
          )}

          {/* Zapomniane hasło: tekst z karty W-95 */}
          {zapomniane && (
            <div className="space-y-5">
              <h2 className="text-xl font-black text-brand-black uppercase tracking-wider">
                Zapomniałeś hasła?
              </h2>

              <p id="zapomniane-haslo" className="text-sm text-muted-foreground">
                Hasło ustawi Ci administrator. Skontaktuj się z nim: nada Ci hasło tymczasowe, a po zalogowaniu
                ustawisz własne.
              </p>

              {/* Fokus tutaj, bo kliknięty odnośnik zniknął; opis czyta się razem z przyciskiem. */}
              <Button
                type="button"
                variant="brand"
                size="lg"
                className="w-full"
                autoFocus
                aria-describedby="zapomniane-haslo"
                onClick={() => przelaczZapomniane(false)}
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Wróć do logowania
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
