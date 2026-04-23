import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface POSLocationSummary {
  location_id: string;
  inventory_id: string | null;
  inventory_at: string | null;
  full_units: number;
  leftover_units: number;
  empty_containers: number;
  total_with_ice: number;
  display_capacity: number;
  freezer_capacity: number;
  total_capacity: number;
  occupied_capacity: number;
  free_capacity: number;
  over_capacity: boolean;
  // Per-section breakdown
  display_occupied: number;
  display_free: number;
  freezer_occupied: number;
  freezer_free: number;
}

export function usePOSLocationSummary(locationId: string | undefined) {
  return useQuery({
    queryKey: ['pos-location-summary', locationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_location_summary' as any)
        .select('*')
        .eq('location_id', locationId!)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as unknown as POSLocationSummary | null;
    },
    enabled: !!locationId,
    staleTime: 15 * 1000,
  });
}
