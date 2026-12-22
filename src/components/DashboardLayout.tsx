import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { ROLE_LABELS } from '@/types/auth';
import { LockKeyhole, LogOut, Loader2 } from 'lucide-react';
import { ZmianaHasla } from '@/components/konto/ZmianaHasla';
import { Button } from '@/components/ui/button';
import { ConnectionStatus } from '@/components/ConnectionStatus';
import { useOdswiezanieNaZywo } from '@/hooks/useOdswiezanieNaZywo';

interface DashboardLayoutProps {
  children: React.ReactNode;
  /**
   * Treść na całą szerokość okna zamiast limitu klasy `container` (maks. 1400 px). Domyślnie wyłączone;
   * włącza je tylko tablica Kompletacji (W-90/K3, issue #250). Nagłówek zostaje w `container`.
   */
  pelnaSzerokosc?: boolean;
}

export function DashboardLayout({ children, pelnaSzerokosc = false }: DashboardLayoutProps) {
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();
  // Zmiany na żywo dla każdego panelu ról (W-71, ADR-033 pkt 2): jeden kanał na zalogowaną sesję,
  // zamykany przy wylogowaniu i zmianie roli.
  useOdswiezanieNaZywo(isLoading ? undefined : user?.id, user?.role);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-content">
        <Loader2 className="w-8 h-8 animate-spin text-brand-black" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-content">
      <ConnectionStatus />
      {/* Navbar */}
      <header className="bg-brand-peach border-b border-brand-black/10">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Role */}
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <span className="text-lg sm:text-xl font-black text-brand-black tracking-tight shrink-0">
                LODOWATO
              </span>
              <div className="h-6 w-px bg-brand-black/20 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-brand-black uppercase tracking-wider truncate">
                {ROLE_LABELS[user.role]}
              </span>
            </div>

            {/* User, password & Logout */}
            <div className="flex items-center gap-2 sm:gap-4 shrink-0">
              <span className="text-sm font-medium text-brand-black/70 hidden sm:inline">
                {user.name}
              </span>
              {/* Na wąskim ekranie sama kłódka 44 px, nazwa zostaje dla czytnika (W-94, Z4). */}
              <ZmianaHasla>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-11 w-11 px-0 sm:h-9 sm:w-auto sm:px-3"
                >
                  <LockKeyhole className="w-4 h-4" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Zmień hasło</span>
                </Button>
              </ZmianaHasla>
              <Button
                variant="logout"
                size="sm"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Wyloguj
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={pelnaSzerokosc ? "w-full px-4 py-8" : "container mx-auto px-4 py-8"}>
        {children}
      </main>
    </div>
  );
}
