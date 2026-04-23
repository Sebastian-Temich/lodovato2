import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type POSStatus = 'OK' | 'WARNING' | 'ERROR';

export interface AdminPOSOverviewRow {
  location_id: string;
  name: string;
  address: string;
  display_capacity: number;
  freezer_capacity: number;
  inventory_id: string | null;
  inventory_at: string | null;
  full_units: number;
  leftover_units: number;
  empty_containers: number;
  occupied_capacity: number;
  total_capacity: number;
  free_capacity: number;
  over_capacity: boolean;
  display_occupied: number;
  display_free: number;
  freezer_occupied: number;
  freezer_free: number;
  status: POSStatus;
  hours_since_inventory: number | null;
  author_name: string | null;
  shortages_count: number;
}

const STALE_HOURS = 24;

export function useAdminPOSOverview() {
  const qc = useQueryClient();

  useEffect(() => {
    const ch = supabase
      .channel('admin-pos-overview')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pos_inventories' }, () => {
        qc.invalidateQueries({ queryKey: ['admin-pos-overview'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_moves' }, () => {
        qc.invalidateQueries({ queryKey: ['admin-pos-overview'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'delivery_points' }, () => {
        qc.invalidateQueries({ queryKey: ['admin-pos-overview'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);

  return useQuery({
    queryKey: ['admin-pos-overview'],
    queryFn: async (): Promise<AdminPOSOverviewRow[]> => {
      const { data: locations, error: locErr } = await supabase
        .from('pos_locations')
        .select('id, name, address, display_capacity, freezer_capacity')
        .eq('type', 'pos')
        .order('name');
      if (locErr) throw locErr;
      if (!locations?.length) return [];

      const ids = locations.map(l => l.id);

      const { data: summaries, error: sumErr } = await supabase
        .from('pos_location_summary' as any)
        .select('*')
        .in('location_id', ids);
      if (sumErr) throw sumErr;
      const sumByLoc = new Map<string, any>();
      (summaries ?? []).forEach((s: any) => sumByLoc.set(s.location_id, s));

      // Latest inventory per location for author + shortages
      const invIds = (summaries ?? [])
        .map((s: any) => s.inventory_id)
        .filter(Boolean) as string[];

      const [invRes, shortRes, liveShortageCounts] = await Promise.all([
        invIds.length
          ? supabase.from('pos_inventories').select('id, created_by').in('id', invIds)
          : Promise.resolve({ data: [], error: null } as any),
        invIds.length
          ? supabase.from('pos_shortage_results').select('inventory_id, shortage_qty').in('inventory_id', invIds)
          : Promise.resolve({ data: [], error: null } as any),
        Promise.all(ids.map(async (locationId) => {
          const { data, error } = await supabase.rpc('get_pos_live_shortages' as any, {
            _location_id: locationId,
          });
          if (error) throw error;
          return [locationId, (data ?? []).length] as const;
        })),
      ]);
      if (invRes.error) throw invRes.error;
      if (shortRes.error) throw shortRes.error;

      const userIds = Array.from(new Set((invRes.data ?? []).map((i: any) => i.created_by).filter(Boolean))) as string[];
      const { data: profiles } = userIds.length
        ? await supabase.from('profiles').select('user_id, name').in('user_id', userIds)
        : { data: [] as any[] };
      const nameByUser = new Map<string, string>();
      (profiles ?? []).forEach((p: any) => nameByUser.set(p.user_id, p.name));

      const authorByInv = new Map<string, string>();
      (invRes.data ?? []).forEach((i: any) => {
        const n = nameByUser.get(i.created_by);
        if (n) authorByInv.set(i.id, n);
      });

      const shortagesByInv = new Map<string, number>();
      (shortRes.data ?? []).forEach((r: any) => {
        if ((r.shortage_qty ?? 0) > 0) {
          shortagesByInv.set(r.inventory_id, (shortagesByInv.get(r.inventory_id) ?? 0) + 1);
        }
      });
      const liveShortagesByLocation = new Map<string, number>(liveShortageCounts);

      const now = Date.now();
      return locations.map(loc => {
        const s = sumByLoc.get(loc.id) ?? {};
        const invAt: string | null = s.inventory_at ?? null;
        const hours = invAt ? (now - new Date(invAt).getTime()) / 3_600_000 : null;
        const status: POSStatus = !invAt ? 'ERROR' : (hours! > STALE_HOURS ? 'WARNING' : 'OK');
        const invId: string | null = s.inventory_id ?? null;

        return {
          location_id: loc.id,
          name: loc.name,
          address: loc.address,
          display_capacity: loc.display_capacity ?? 0,
          freezer_capacity: loc.freezer_capacity ?? 0,
          inventory_id: invId,
          inventory_at: invAt,
          full_units: s.full_units ?? 0,
          leftover_units: s.leftover_units ?? 0,
          empty_containers: s.empty_containers ?? 0,
          occupied_capacity: s.occupied_capacity ?? 0,
          total_capacity: s.total_capacity ?? 0,
          free_capacity: s.free_capacity ?? 0,
          over_capacity: !!s.over_capacity,
          display_occupied: s.display_occupied ?? 0,
          display_free: s.display_free ?? 0,
          freezer_occupied: s.freezer_occupied ?? 0,
          freezer_free: s.freezer_free ?? 0,
          status,
          hours_since_inventory: hours,
          author_name: invId ? authorByInv.get(invId) ?? null : null,
          shortages_count: liveShortagesByLocation.get(loc.id) ?? (invId ? shortagesByInv.get(invId) ?? 0 : 0),
        };
      });
    },
    staleTime: 30_000,
  });
}

export interface POSDetailFlavorRow {
  flavor_id: string;
  flavor_name: string;
  flavor_color: string;
  freezer_units: number;
  display_top_grams: number;
  display_bottom_grams: number;
}

export interface POSDetailShortage {
  shortage_type: string;
  reference_key: string;
  current_qty: number;
  optimal_qty: number;
  shortage_qty: number;
  label: string;
}

export interface POSDetailData {
  items: POSDetailFlavorRow[];
  shortages: POSDetailShortage[];
}

export function useAdminPOSDetail(inventoryId: string | null | undefined) {
  return useQuery({
    queryKey: ['admin-pos-detail', inventoryId],
    enabled: !!inventoryId,
    queryFn: async (): Promise<POSDetailData> => {
      const [itemsRes, shortRes, flavorsRes, dryRes] = await Promise.all([
        supabase
          .from('pos_inventory_items')
          .select('flavor_id, freezer_units, display_top_grams, display_bottom_grams')
          .eq('inventory_id', inventoryId!),
        supabase
          .from('pos_shortage_results')
          .select('shortage_type, reference_key, current_qty, optimal_qty, shortage_qty')
          .eq('inventory_id', inventoryId!),
        supabase.from('flavors').select('id, name, color'),
        supabase.from('dry_products').select('id, name'),
      ]);
      if (itemsRes.error) throw itemsRes.error;
      if (shortRes.error) throw shortRes.error;

      const flavorMap = new Map<string, { name: string; color: string }>();
      (flavorsRes.data ?? []).forEach((f: any) => flavorMap.set(f.id, { name: f.name, color: f.color }));
      const dryMap = new Map<string, string>();
      (dryRes.data ?? []).forEach((d: any) => dryMap.set(d.id, d.name));

      const items: POSDetailFlavorRow[] = (itemsRes.data ?? []).map((it: any) => {
        const f = flavorMap.get(it.flavor_id);
        return {
          flavor_id: it.flavor_id,
          flavor_name: f?.name ?? 'Nieznany',
          flavor_color: f?.color ?? '#FEF3C7',
          freezer_units: it.freezer_units ?? 0,
          display_top_grams: Number(it.display_top_grams ?? 0),
          display_bottom_grams: Number(it.display_bottom_grams ?? 0),
        };
      }).sort((a, b) => a.flavor_name.localeCompare(b.flavor_name));

      const shortages: POSDetailShortage[] = (shortRes.data ?? [])
        .filter((s: any) => (s.shortage_qty ?? 0) > 0)
        .map((s: any) => {
          let label = s.reference_key;
          if (s.shortage_type === 'flavor') label = flavorMap.get(s.reference_key)?.name ?? label;
          else if (s.shortage_type === 'dry') label = dryMap.get(s.reference_key) ?? label;
          else if (s.shortage_type === 'classic') label = `Klasyk: ${s.reference_key}`;
          else if (s.shortage_type === 'category') label = `Kategoria: ${s.reference_key}`;
          return {
            shortage_type: s.shortage_type,
            reference_key: s.reference_key,
            current_qty: s.current_qty ?? 0,
            optimal_qty: s.optimal_qty ?? 0,
            shortage_qty: s.shortage_qty ?? 0,
            label,
          };
        });

      return { items, shortages };
    },
    staleTime: 30_000,
  });
}
