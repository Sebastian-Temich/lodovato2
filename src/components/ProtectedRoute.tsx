import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { PANELE, widokiPanelu, type PanelWidokow } from '@/lib/widoki';
import { TRASA_OCZEKIWANIA, sciezkaStartowa, useMatrycaRoli, widokiRoli } from '@/types/auth';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  /**
   * Klucz panelu z rejestru widoków (ADR-031 pkt 5): wpuszcza administratora i role panelu z co najmniej
   * jednym włączonym widokiem; inaczej przekierowuje na pierwszy dostępny widok roli.
   */
  panel?: PanelWidokow;
}

function Ladowanie() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-content">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-brand-black" />
        <p className="text-sm font-medium text-muted-foreground">Ładowanie...</p>
      </div>
    </div>
  );
}

export function ProtectedRoute({ children, panel }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { matryca, ladowanie } = useMatrycaRoli();
  const { search } = useLocation();

  if (isLoading) {
    return <Ladowanie />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  // User is authenticated but has no role assigned yet — show pending screen
  if (!user.role) {
    return <Navigate to={TRASA_OCZEKIWANIA} replace />;
  }

  if (!panel) {
    return <>{children}</>;
  }

  // Pierwszy odczyt matrycy: bez niego wyłączony widok mignąłby przed przekierowaniem.
  if (ladowanie) {
    return <Ladowanie />;
  }

  const widokiPaneluRoli = widokiRoli(user.role, matryca).filter((w) => w.panel === panel);
  // Liczą się tylko widoki matrycy: sama „Instrukcja” (pozaMatryca) nie wpuszcza do panelu (ADR-037 pkt 5).
  if (!widokiPaneluRoli.some((w) => !w.pozaMatryca)) {
    return <Navigate to={sciezkaStartowa(user.role, matryca)} replace />;
  }

  // ?widok= wskazuje widok tego panelu wyłączony dla roli → pierwszy dostępny widok panelu (W-69/K3).
  const zakladka = new URLSearchParams(search).get('widok');
  const znany = zakladka !== null && widokiPanelu(panel).some((w) => w.zakladka === zakladka);
  if (znany && !widokiPaneluRoli.some((w) => w.zakladka === zakladka)) {
    return <Navigate to={`${PANELE[panel].trasa}?widok=${widokiPaneluRoli[0].zakladka}`} replace />;
  }

  return <>{children}</>;
}
