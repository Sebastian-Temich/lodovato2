import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { MatrycaWidokowProvider } from "@/hooks/useUprawnieniaWidokow";
import { GranicaBledow } from "@/components/wspolne/GranicaBledow";

// Pages
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import ProductionDashboard from "./pages/ProductionDashboard";
import WarehouseDashboard from "./pages/WarehouseDashboard";

import POSDashboard from "./pages/POSDashboard";
import B2BDashboard from "./pages/B2BDashboard";
import LogisticsDashboard from "./pages/LogisticsDashboard";
import UstawHaslo from "./pages/UstawHaslo";
import PendingApproval from "./pages/PendingApproval";
import BrakWidokow from "./pages/BrakWidokow";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,      // 5 minutes
      gcTime: 30 * 60 * 1000,         // 30 minutes
      retry: 3,
      refetchOnReconnect: true,
      networkMode: "offlineFirst",
    },
    mutations: {
      networkMode: "offlineFirst",
    },
  },
});

/** Matryca uprawnień roli zalogowanego użytkownika dla menu, tras i przekierowań (W-69, ADR-031 pkt 5). */
function MatrycaZalogowanego({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return <MatrycaWidokowProvider rola={user?.role ?? null}>{children}</MatrycaWidokowProvider>;
}

/** Konto z hasłem tymczasowym widzi pod każdym adresem tylko „Ustaw własne hasło” (W-93 R2, ADR-043 pkt 9). */
function StrazHasla({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (user?.hasloTymczasowe && pathname !== "/ustaw-haslo") return <Navigate to="/ustaw-haslo" replace />;
  return <>{children}</>;
}

// Lodowato CraftOS v3 rebuild
const Aplikacja = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <MatrycaZalogowanego>
          <BrowserRouter>
            <StrazHasla>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/ustaw-haslo" element={<UstawHaslo />} />
              <Route path="/oczekiwanie" element={<PendingApproval />} />
              <Route path="/brak-widokow" element={<BrakWidokow />} />
              <Route path="/" element={<Navigate to="/login" replace />} />

              {/* Protected Routes: klucz panelu z rejestru widoków (src/lib/widoki.ts, ADR-031 pkt 5) */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute panel="admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/production"
                element={
                  <ProtectedRoute panel="produkcja">
                    <ProductionDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/warehouse"
                element={
                  <ProtectedRoute panel="magazyn">
                    <WarehouseDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/pos"
                element={
                  <ProtectedRoute panel="pos">
                    <POSDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/b2b"
                element={
                  <ProtectedRoute panel="b2b">
                    <B2BDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/logistics"
                element={
                  <ProtectedRoute panel="logistyka">
                    <LogisticsDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
            </StrazHasla>
          </BrowserRouter>
        </MatrycaZalogowanego>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

// #181: granica błędów aplikacji (strony poza panelami, dostawcy kontekstu); panele mają własną w układzie.
const App = () => (
  <GranicaBledow>
    <Aplikacja />
  </GranicaBledow>
);

export default App;
