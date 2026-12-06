import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface DriverWithTruck {
  userId: string;
  name: string;
  truckId: string;
  truckName: string;
}

/** Funkcji nie ma w bazie (stara baza bez N7): PostgREST PGRST202 (ADR-024 pkt 2). */
function czyBrakFunkcjiBazy(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 'PGRST202';
}

export function useDriversWithTrucks() {
  return useQuery({
    queryKey: ['drivers-with-trucks'],
    queryFn: async () => {
      // N7 (W-38/K5, T-55, ADR-022 pkt 3): tylko konta z aktualną rolą driver albo logistics, które
      // prowadzą auto. Stara baza bez funkcji (PGRST202, ADR-024 pkt 2): lista jak dziś.
      const { data: lista, error: rpcErr } = await supabase.rpc('lista_kierowcow');
      if (!rpcErr) {
        return (lista || []).map((k): DriverWithTruck => ({
          userId: k.user_id,
          name: k.name || 'Kierowca',
          truckId: k.truck_id,
          truckName: k.truck_name,
        }));
      }
      if (!czyBrakFunkcjiBazy(rpcErr)) throw rpcErr;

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
