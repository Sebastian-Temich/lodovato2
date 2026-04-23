import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface DriverWithTruck {
  userId: string;
  name: string;
  truckId: string;
  truckName: string;
}

export function useDriversWithTrucks() {
  return useQuery({
    queryKey: ['drivers-with-trucks'],
    queryFn: async () => {
      // Get all truck locations with leader_id (driver)
      const { data: trucks, error: truckErr } = await supabase
        .from('pos_locations')
        .select('id, name, leader_id')
        .eq('type', 'truck')
        .not('leader_id', 'is', null);

      if (truckErr) throw truckErr;
      if (!trucks || trucks.length === 0) return [];

      const driverIds = trucks.map(t => t.leader_id!);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, name')
        .in('user_id', driverIds);

      const profileMap = new Map((profiles || []).map(p => [p.user_id, p.name]));

      return trucks.map((t): DriverWithTruck => ({
        userId: t.leader_id!,
        name: profileMap.get(t.leader_id!) || 'Kierowca',
        truckId: t.id,
        truckName: t.name,
      }));
    },
    staleTime: 5 * 60 * 1000,
  });
}
