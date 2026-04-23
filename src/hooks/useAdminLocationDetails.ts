import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface LocationEmployee {
  id: string;
  name: string;
  isActive: boolean;
  role: 'leader' | 'seller';
}

export interface LocationDetails {
  employees: LocationEmployee[];
  totalSold: number;
  totalOrdered: number;
  currentStock: number;
  ordersCountYtd: number;
  orderedUnitsYtd: number;
  soldUnitsYtd: number;
  soldByCategoryYtd: Record<string, number>;
  configuration: {
    address: string;
    type: string;
    leaderId: string | null;
    leaderName: string | null;
    freezerCapacity: number;
    displayCapacity: number;
    hasDisplayCase: boolean;
    hasPosFreezer: boolean;
  };
}

export function useAdminLocationDetails() {
  return useQuery({
    queryKey: ['admin-location-details'],
    queryFn: async (): Promise<Record<string, LocationDetails>> => {
      const startOfYear = new Date(new Date().getFullYear(), 0, 1).toISOString();

      // Fetch all data in parallel
      const [locationsRes, employeesRes, salesRes, ordersRes, stockRes, profilesRes] = await Promise.all([
        supabase.from('pos_locations').select('id, leader_id, type, address, freezer_capacity, display_capacity, has_display_case, has_pos_freezer'),
        supabase.from('point_employees').select('id, name, is_active, location_id'),
        supabase
          .from('inventory_moves')
          .select('from_location, quantity, created_at, production_batches!inner(flavor_id, flavors!inner(category))')
          .eq('type', 'sale')
          .gte('created_at', startOfYear),
        // For B2B orders: get order items with their order's client_id
        supabase
          .from('b2b_order_items')
          .select('quantity, order_id, b2b_orders!inner(client_id, created_at, archived_at)')
          .gte('b2b_orders.created_at', startOfYear),
        (supabase as any).from('location_effective_stock').select('location_id, current_qty'),
        supabase.from('profiles').select('user_id, name'),
      ]);

      const { data: posRequests = [] } = await supabase
        .from('pos_requests')
        .select('id, location_id, created_at')
        .gte('created_at', startOfYear);

      const locations = locationsRes.data ?? [];
      const employees = employeesRes.data ?? [];
      const sales = salesRes.data ?? [];
      const orderItems = ordersRes.data ?? [];
      const stocks = (stockRes.data ?? []) as Array<{ location_id: string | null; current_qty: number | null }>;
      const profiles = profilesRes.data ?? [];

      const profileMap: Record<string, string> = {};
      profiles.forEach((p) => { profileMap[p.user_id] = p.name; });

      // Map client_id → location_id for B2B (leader_id = client user_id for b2b_virtual)
      const clientToLocation: Record<string, string> = {};
      locations.forEach((l) => {
        if (l.type === 'b2b_virtual' && l.leader_id) {
          clientToLocation[l.leader_id] = l.id;
        }
      });

      const result: Record<string, LocationDetails> = {};

      // Initialize all locations
      locations.forEach((l) => {
        result[l.id] = {
          employees: [],
          totalSold: 0,
          totalOrdered: 0,
          currentStock: 0,
          ordersCountYtd: 0,
          orderedUnitsYtd: 0,
          soldUnitsYtd: 0,
          soldByCategoryYtd: {},
          configuration: {
            address: l.address,
            type: l.type,
            leaderId: l.leader_id,
            leaderName: l.leader_id ? profileMap[l.leader_id] ?? null : null,
            freezerCapacity: Number(l.freezer_capacity) || 0,
            displayCapacity: Number(l.display_capacity) || 0,
            hasDisplayCase: Boolean(l.has_display_case),
            hasPosFreezer: Boolean(l.has_pos_freezer),
          },
        };

        // Add leader if exists
        if (l.leader_id && profileMap[l.leader_id]) {
          result[l.id].employees.push({
            id: l.leader_id,
            name: profileMap[l.leader_id],
            isActive: true,
            role: 'leader',
          });
        }
      });

      // Add point employees (sellers)
      employees.forEach((e) => {
        if (result[e.location_id]) {
          result[e.location_id].employees.push({
            id: e.id,
            name: e.name,
            isActive: e.is_active,
            role: 'seller',
          });
        }
      });

      // Sales per location
      sales.forEach((s: any) => {
        if (s.from_location && result[s.from_location]) {
          const quantity = Number(s.quantity) || 0;
          const category = s.production_batches?.flavors?.category || 'Inne';
          result[s.from_location].totalSold += quantity;
          result[s.from_location].soldUnitsYtd += quantity;
          result[s.from_location].soldByCategoryYtd[category] = (result[s.from_location].soldByCategoryYtd[category] || 0) + quantity;
        }
      });

      // B2B orders per location
      orderItems.forEach((item: any) => {
        const clientId = item.b2b_orders?.client_id;
        if (clientId && clientToLocation[clientId]) {
          const locId = clientToLocation[clientId];
          if (result[locId]) {
            const quantity = Number(item.quantity) || 0;
            result[locId].totalOrdered += quantity;
            result[locId].orderedUnitsYtd += quantity;
          }
        }
      });

      posRequests.forEach((request) => {
        if (result[request.location_id]) {
          result[request.location_id].ordersCountYtd += 1;
        }
      });

      const countedB2BOrders = new Set<string>();
      orderItems.forEach((item: any) => {
        const clientId = item.b2b_orders?.client_id;
        const orderId = item.order_id;
        if (!clientId || !orderId || !clientToLocation[clientId]) return;

        const locId = clientToLocation[clientId];
        const key = `${locId}:${orderId}`;
        if (!countedB2BOrders.has(key) && result[locId]) {
          countedB2BOrders.add(key);
          result[locId].ordersCountYtd += 1;
        }
      });

      // Stock per location
      stocks.forEach((s) => {
        if (s.location_id && result[s.location_id]) {
          result[s.location_id].currentStock += Number(s.current_qty) || 0;
        }
      });

      return result;
    },
  });
}
