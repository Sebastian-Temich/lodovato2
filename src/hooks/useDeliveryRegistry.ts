import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface RegistryEntry {
  id: string;
  driverName: string;
  driverId: string;
  recipientName: string;
  recipientType: string;
  deliveryDate: string;
  deliveredAt: string | null;
  recipientConfirmed: boolean;
  status: string;
  archivedAt: string | null;
  archiveReason: string | null;
  items: { flavorName: string; quantity: number }[];
}

export function useDeliveryRegistry(view: 'active' | 'history' | 'archived' | 'all' = 'active') {
  return useQuery({
    queryKey: ['delivery-registry', view],
    queryFn: async () => {
      let q: any = (supabase as any)
        .from('delivery_points')
        .select('id, name, address, driver_id, delivery_date, delivered_at, status, recipient_confirmed, location_id, archived_at, archive_reason')
        .order('delivery_date', { ascending: false })
        .limit(200);

      if (view === 'archived') q = q.not('archived_at', 'is', null);
      else if (view !== 'all') {
        q = q.is('archived_at', null);
        if (view === 'active') q = q.in('status', ['pending', 'in_route']);
        else if (view === 'history') q = q.in('status', ['delivered', 'partial', 'failed']);
      }

      const { data: points, error } = await q;

      if (error) throw error;
      if (!points || points.length === 0) return [];

      // Fetch driver profiles
      const driverIds = [...new Set(points.map((p: any) => p.driver_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, name')
        .in('user_id', driverIds as string[]);
      const profileMap = new Map((profiles || []).map(p => [p.user_id, p.name]));

      // Fetch location types
      const locationIds = [...new Set(points.map((p: any) => p.location_id).filter(Boolean))];
      const { data: locations } = await supabase
        .from('pos_locations')
        .select('id, type')
        .in('id', locationIds as string[]);
      const locTypeMap = new Map((locations || []).map(l => [l.id, l.type]));

      // Fetch items
      const pointIds = points.map((p: any) => p.id);
      const { data: items } = await supabase
        .from('delivery_items')
        .select('delivery_point_id, quantity, flavors(name)')
        .in('delivery_point_id', pointIds);

      return points.map((p: any): RegistryEntry => ({
        id: p.id,
        driverName: profileMap.get(p.driver_id) || 'Kierowca',
        driverId: p.driver_id,
        recipientName: p.name,
        recipientType: p.location_id ? (locTypeMap.get(p.location_id) || 'pos') : 'pos',
        deliveryDate: p.delivery_date,
        deliveredAt: p.delivered_at,
        recipientConfirmed: p.recipient_confirmed ?? false,
        status: p.status,
        archivedAt: p.archived_at ?? null,
        archiveReason: p.archive_reason ?? null,
        items: (items || [])
          .filter((i: any) => i.delivery_point_id === p.id)
          .map((i: any) => ({
            flavorName: (i.flavors as any)?.name || '?',
            quantity: i.quantity,
          })),
      }));
    },
    staleTime: 60 * 1000,
  });
}
