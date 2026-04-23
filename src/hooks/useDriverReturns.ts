import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface TruckStockDetailed {
  batch_id: string;
  flavor_id: string;
  flavor_name: string;
  flavor_color: string;
  batch_number: string;
  current_qty: number;
}

export function useTruckLocationId() {
  return useQuery({
    queryKey: ['truck-location-id'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data } = await supabase
        .from('pos_locations')
        .select('id')
        .eq('type', 'truck')
        .eq('leader_id', user.id)
        .maybeSingle();

      return data?.id ?? null;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useTruckStockDetailed(truckLocationId: string | null | undefined) {
  return useQuery({
    queryKey: ['truck-stock-detailed', truckLocationId],
    queryFn: async () => {
      if (!truckLocationId) return [];

      const { data, error } = await (supabase as any)
        .from('current_stock')
        .select('*')
        .eq('location_id', truckLocationId)
        .eq('batch_status', 'active')
        .gt('current_qty', 0)
        .order('production_date', { ascending: true });

      if (error) throw error;

      return (data || []).map((row: any): TruckStockDetailed => ({
        batch_id: row.batch_id,
        flavor_id: row.flavor_id,
        flavor_name: row.flavor_name ?? '?',
        flavor_color: row.flavor_color ?? '#ccc',
        batch_number: row.batch_number ?? '',
        current_qty: Number(row.current_qty ?? 0),
      }));
    },
    enabled: !!truckLocationId,
    staleTime: 30 * 1000,
  });
}
