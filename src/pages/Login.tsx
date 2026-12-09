import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { sciezkaStartowa, useMatrycaRoli } from '@/types/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { IceCream, Eye, EyeOff, ArrowLeft, CheckCircle } from 'lucide-react';

type ViewMode = 'login' | 'register' | 'reset';

export default function Login() {
  const [viewMode, setViewMode] = useState<ViewMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login, register, resetPassword, isAuthenticated, user } = useAuth();
  const { matryca, ladowanie } = useMatrycaRoli();
  const navigate = useNavigate();

  // Redirect authenticated users: pierwszy włączony widok roli (R8), po odczycie matrycy.
  useEffect(() => {
    if (isAuthenticated && user && !ladowanie) {
      navigate(sciezkaStartowa(user.role, matryca), { replace: true });
    }
  }, [isAuthenticated, user, navigate, matryca, ladowanie]);

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setName('');
    setError('');
    setSuccess('');
  };

  const handleViewChange = (mode: ViewMode) => {
    resetForm();
    setViewMode(mode);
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

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (password !== confirmPassword) {
      setError('Hasła nie są identyczne');
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Hasło musi mieć minimum 6 znaków');
      setIsLoading(false);
      return;
    }

    const result = await register(email, password, name);
    
    if (result.success) {
      setSuccess('Konto utworzone! Po potwierdzeniu emaila i zalogowaniu zostaniesz przekierowany na ekran oczekiwania na nadanie roli przez administratora.');
      setTimeout(() => {
        handleViewChange('login');
        setEmail(email);
      }, 5000);
    } else {
      setError(result.error || 'Wystąpił błąd podczas rejestracji');
    }
    
    setIsLoading(false);
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const result = await resetPassword(email);
    
    if (result.success) {
      setSuccess('Link do resetowania hasła został wysłany na podany adres email.');
    } else {
      setError(result.error || 'Wystąpił błąd');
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
          {/* Success Message */}
          {success && (
            <div className="bg-accent border border-accent rounded-lg p-4 mb-6 flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-brand-black flex-shrink-0" />
              <p className="text-sm text-brand-black font-medium">{success}</p>
            </div>
          )}

          {/* Login Form */}
          {viewMode === 'login' && (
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
                  onClick={() => handleViewChange('reset')}
                  className="text-sm text-muted-foreground hover:text-brand-black transition-colors font-medium"
                >
                  Zapomniałeś hasła?
                </button>
                <div className="h-px bg-border my-2" />
                <p className="text-sm text-center text-muted-foreground">
                  Nie masz konta?{' '}
                  <button
                    type="button"
                    onClick={() => handleViewChange('register')}
                    className="text-brand-black font-bold hover:underline"
                  >
                    Zarejestruj się
                  </button>
                </p>
              </div>
            </form>
          )}

          {/* Register Form */}
          {viewMode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-5">
              <button
                type="button"
                onClick={() => handleViewChange('login')}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-brand-black transition-colors font-medium mb-4"
              >
                <ArrowLeft className="w-4 h-4" />
                Powrót do logowania
              </button>

              <h2 className="text-xl font-black text-brand-black uppercase tracking-wider">
                Rejestracja
              </h2>

              <div className="space-y-2">
                <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-brand-black">
                  Imię i Nazwisko
                </Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Jan Kowalski"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="h-12 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-email" className="text-xs font-bold uppercase tracking-wider text-brand-black">
                  Adres Email
                </Label>
                <Input
                  id="register-email"
                  type="email"
                  placeholder="twoj@email.pl"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-12 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-password" className="text-xs font-bold uppercase tracking-wider text-brand-black">
                  Hasło
                </Label>
                <div className="relative">
                  <Input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimum 6 znaków"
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

              <div className="space-y-2">
                <Label htmlFor="confirm-password" className="text-xs font-bold uppercase tracking-wider text-brand-black">
                  Powtórz Hasło
                </Label>
                <Input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Powtórz hasło"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="h-12 text-base"
                />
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
                {isLoading ? 'REJESTRACJA...' : 'ZAREJESTRUJ SIĘ'}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                Po rejestracji sprawdź swoją skrzynkę email, aby potwierdzić konto.
              </p>
            </form>
          )}

          {/* Reset Password Form */}
          {viewMode === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-5">
              <button
                type="button"
                onClick={() => handleViewChange('login')}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-brand-black transition-colors font-medium mb-4"
              >
                <ArrowLeft className="w-4 h-4" />
                Powrót do logowania
              </button>

              <h2 className="text-xl font-black text-brand-black uppercase tracking-wider">
                Reset Hasła
              </h2>

              <p className="text-sm text-muted-foreground">
                Wprowadź adres email powiązany z Twoim kontem. Wyślemy link do resetowania hasła.
              </p>

              <div className="space-y-2">
                <Label htmlFor="reset-email" className="text-xs font-bold uppercase tracking-wider text-brand-black">
                  Adres Email
                </Label>
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="twoj@email.pl"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-12 text-base"
                />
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
                {isLoading ? 'WYSYŁANIE...' : 'WYŚLIJ LINK'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
