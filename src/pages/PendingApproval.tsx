import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { sciezkaStartowa, useMatrycaRoli } from '@/types/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { IceCream, Hourglass, LogOut, RefreshCw } from 'lucide-react';

export default function PendingApproval() {
  const { user, logout, refreshUser, isAuthenticated, isLoading } = useAuth();
  const { matryca, ladowanie } = useMatrycaRoli();
  const navigate = useNavigate();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // If user has a role, send them to the first enabled view of the role (R8; W-69, ADR-031 pkt 5)
  useEffect(() => {
    if (!isLoading && !ladowanie && isAuthenticated && user?.role) {
      navigate(sciezkaStartowa(user.role, matryca), { replace: true });
    }
  }, [isLoading, ladowanie, isAuthenticated, user, navigate, matryca]);

  // If not authenticated at all, kick to login
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isLoading, isAuthenticated, navigate]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshUser();
    setIsRefreshing(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-brand-peach flex items-center justify-center p-4 relative overflow-hidden">
      {/* Polka Dots Pattern */}
      <div className="absolute inset-0 polka-dots" />

      <Card className="w-full max-w-md relative z-10 shadow-2xl border-0 text-center">
        <CardHeader className="pb-2 pt-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <IceCream className="w-10 h-10 text-brand-black" strokeWidth={2.5} />
          </div>
          <h1 className="text-3xl font-black text-brand-black tracking-tight uppercase">
            Witaj{user?.name ? `, ${user.name.split(' ')[0]}!` : '!'}
          </h1>
        </CardHeader>

        <CardContent className="pt-4 pb-8 px-8 space-y-6 flex flex-col items-center">
          <div className="w-20 h-20 bg-brand-peach rounded-full flex items-center justify-center text-brand-black mb-2">
            <Hourglass className="w-10 h-10" strokeWidth={2.5} />
          </div>

          <div className="space-y-2">
            <p className="text-lg text-brand-black font-bold uppercase tracking-wide">
              Oczekiwanie na nadanie roli
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Administrator został powiadomiony o rejestracji,
              niezwłocznie zostanie Ci nadana rola.
            </p>
            {user?.email && (
              <p className="text-xs text-muted-foreground pt-2">
                Zalogowano jako: <span className="font-semibold text-brand-black">{user.email}</span>
              </p>
            )}
          </div>

          <div className="w-full flex flex-col gap-2 pt-2">
            <Button
              onClick={handleRefresh}
              variant="brand"
              size="lg"
              className="w-full"
              disabled={isRefreshing}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'SPRAWDZANIE...' : 'SPRAWDŹ STATUS'}
            </Button>

            <Button
              onClick={handleLogout}
              variant="outline"
              size="lg"
              className="w-full"
            >
              <LogOut className="w-4 h-4 mr-2" />
              WYLOGUJ SIĘ
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
