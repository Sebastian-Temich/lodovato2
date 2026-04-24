import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

// Pages
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import ProductionDashboard from "./pages/ProductionDashboard";
import WarehouseDashboard from "./pages/WarehouseDashboard";

import POSDashboard from "./pages/POSDashboard";
import B2BDashboard from "./pages/B2BDashboard";
import LogisticsDashboard from "./pages/LogisticsDashboard";
import ActivationSuccess from "./pages/ActivationSuccess";
import PendingApproval from "./pages/PendingApproval";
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

// Lodowato CraftOS v3 rebuild
const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/aktywacja" element={<ActivationSuccess />} />
            <Route path="/oczekiwanie" element={<PendingApproval />} />
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* Protected Routes - Admin/CEO */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin', 'ceo']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Protected Routes - Production */}
            <Route
              path="/production"
              element={
                <ProtectedRoute allowedRoles={['production_manager', 'admin', 'ceo']}>
                  <ProductionDashboard />
                </ProtectedRoute>
              }
            />

            {/* Protected Routes - Warehouse */}
            <Route
              path="/warehouse"
              element={
                <ProtectedRoute allowedRoles={['warehouse', 'admin', 'ceo']}>
                  <WarehouseDashboard />
                </ProtectedRoute>
              }
            />

            {/* Protected Routes - POS */}
            <Route
              path="/pos"
              element={
                <ProtectedRoute allowedRoles={['pos_leader', 'admin', 'ceo']}>
                  <POSDashboard />
                </ProtectedRoute>
              }
            />

            {/* Protected Routes - B2B Client */}
            <Route
              path="/b2b"
              element={
                <ProtectedRoute allowedRoles={['b2b_client', 'admin', 'ceo']}>
                  <B2BDashboard />
                </ProtectedRoute>
              }
            />

            {/* Protected Routes - Logistics */}
            <Route
              path="/logistics"
              element={
                <ProtectedRoute allowedRoles={['logistics', 'driver', 'admin', 'ceo']}>
                  <LogisticsDashboard />
                </ProtectedRoute>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
