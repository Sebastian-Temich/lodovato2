import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

// Fetch POS location config (has_display_case, has_pos_freezer)
export function usePOSLocationConfig(locationId: string | undefined) {
  return useQuery({
    queryKey: ['pos-location-config', locationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_locations')
        .select('id, name, has_display_case, has_pos_freezer')
        .eq('id', locationId!)
        .single();
      if (error) throw error;
      return data as { id: string; name: string; has_display_case: boolean; has_pos_freezer: boolean };
    },
    enabled: !!locationId,
  });
}

// Fetch ice classics mapping
export function useIceClassics() {
  return useQuery({
    queryKey: ['ice-classics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ice_classics')
        .select('flavor_id, classic_type');
      if (error) throw error;
      return data as { flavor_id: string; classic_type: string }[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Fetch optimal levels for categories
export function usePOSIceOptimalLevels(posId: string | undefined) {
  return useQuery({
    queryKey: ['pos-ice-optimal-levels', posId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_ice_optimal_levels')
        .select('category, optimal_qty')
        .eq('pos_id', posId!);
      if (error) throw error;
      return data as { category: string; optimal_qty: number }[];
    },
    enabled: !!posId,
  });
}

// Fetch optimal levels for classics
export function usePOSClassicOptimalLevels(posId: string | undefined) {
  return useQuery({
    queryKey: ['pos-classic-optimal-levels', posId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_classic_optimal_levels')
        .select('classic_type, optimal_qty')
        .eq('pos_id', posId!);
      if (error) throw error;
      return data as { classic_type: string; optimal_qty: number }[];
    },
    enabled: !!posId,
  });
}

// Fetch per-POS dry optimal levels
export function usePOSDryOptimalLevels(posId: string | undefined) {
  return useQuery({
    queryKey: ['pos-dry-optimal-levels', posId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_dry_optimal_levels')
        .select('dry_product_id, optimal_qty')
        .eq('pos_id', posId!);
      if (error) throw error;
      return data as { dry_product_id: string; optimal_qty: number }[];
    },
    enabled: !!posId,
  });
}

// Fetch inventory history
export function usePOSInventoryHistory(locationId: string | undefined) {
  return useQuery({
    queryKey: ['pos-inventories', locationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_inventories')
        .select('id, created_at, created_by')
        .eq('location_id', locationId!)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: !!locationId,
  });
}

// Fetch inventory detail
export function usePOSInventoryDetail(inventoryId: string | undefined) {
  return useQuery({
    queryKey: ['pos-inventory-detail', inventoryId],
    queryFn: async () => {
      const [headRes, itemsRes, dryRes, shortagesRes] = await Promise.all([
        supabase
          .from('pos_inventories')
          .select('id, created_at, empty_containers_qty')
          .eq('id', inventoryId!)
          .maybeSingle(),
        supabase
          .from('pos_inventory_items')
          .select('flavor_id, section, quantity, display_top_grams, display_bottom_grams, freezer_units, flavors(name, color, category)')
          .eq('inventory_id', inventoryId!),
        supabase
          .from('pos_inventory_dry_items')
          .select('dry_product_id, quantity, dry_products(name)')
          .eq('inventory_id', inventoryId!),
        supabase
          .from('pos_shortage_results')
          .select('*')
          .eq('inventory_id', inventoryId!),
      ]);
      if (headRes.error) throw headRes.error;
      if (itemsRes.error) throw itemsRes.error;
      if (dryRes.error) throw dryRes.error;
      if (shortagesRes.error) throw shortagesRes.error;
      return {
        header: headRes.data,
        emptyContainers: Number((headRes.data as any)?.empty_containers_qty) || 0,
        items: itemsRes.data,
        dryItems: dryRes.data,
        shortages: shortagesRes.data,
      };
    },
    enabled: !!inventoryId,
  });
}

// Fetch last shortage results for a location
export function useLatestShortages(locationId: string | undefined) {
  return useQuery({
    queryKey: ['pos-latest-shortages', locationId],
    queryFn: async () => {
      const [invRes, liveRes] = await Promise.all([
        supabase
          .from('pos_inventories')
          .select('id, created_at')
          .eq('location_id', locationId!)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.rpc('get_pos_live_shortages' as any, {
          _location_id: locationId,
        }),
      ]);

      if (invRes.error) throw invRes.error;
      if (liveRes.error) throw liveRes.error;

      const inventoryDate = invRes.data?.created_at ?? null;
      const shortages = (liveRes.data ?? []) as (ShortageItem & { inventory_date?: string | null; basis?: string | null })[];

      return {
        shortages,
        inventoryDate,
        basis: shortages[0]?.basis ?? 'current_operational_stock',
      };
    },
    enabled: !!locationId,
  });
}

export interface ShortageItem {
  shortage_type: string;
  reference_key: string;
  optimal_qty: number;
  current_qty: number;
  shortage_qty: number;
  basis?: string | null;
}

export interface IceInventoryItemV2 {
  flavorId: string;
  displayTopGrams: number;
  displayBottomGrams: number;
  freezerUnits: number;
}

// Submit inventory atomically via RPC v2 (new model: top/bottom grams + freezer units)
export function useSubmitInventory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      locationId,
      iceItems,
      dryItems,
      shortages,
      clientRequestId,
      emptyContainers,
    }: {
      locationId: string;
      iceItems: IceInventoryItemV2[];
      dryItems: { dryProductId: string; quantity: number }[];
      shortages: ShortageItem[];
      clientRequestId?: string;
      emptyContainers?: number;
    }) => {
      const { data, error } = await supabase.rpc('submit_pos_inventory_v2' as any, {
        _location_id: locationId,
        _items: iceItems.map((i) => ({
          flavor_id: i.flavorId,
          display_top_grams: i.displayTopGrams,
          display_bottom_grams: i.displayBottomGrams,
          freezer_units: i.freezerUnits,
        })),
        _dry_items: dryItems.map((i) => ({
          dry_product_id: i.dryProductId,
          quantity: i.quantity,
        })),
        _shortages: shortages.map((s) => ({
          shortage_type: s.shortage_type,
          reference_key: s.reference_key,
          optimal_qty: s.optimal_qty,
          current_qty: s.current_qty,
          shortage_qty: s.shortage_qty,
          // N9, ADR-027 pkt 3 (B-121): obecna baza w chmurze czyta ilość pozycji z quantity.
          quantity: s.shortage_qty,
        })),
        _client_request_id: clientRequestId ?? null,
        _empty_containers: Math.max(0, emptyContainers ?? 0),
      });
      if (error) {
        const msg = error.message || '';
        if (msg.includes('DUPLICATE_FLAVOR:')) {
          const name = msg.split('DUPLICATE_FLAVOR:')[1]?.split('\n')[0]?.trim() || 'smak';
          throw new Error(`Smak "${name}" dodany dwa razy — usuń duplikat.`);
        }
        throw error;
      }
      const result = data as { inventory_id: string; has_shortages: boolean; idempotent: boolean };
      return {
        inventoryId: result.inventory_id,
        hasShortages: result.has_shortages,
        idempotent: result.idempotent,
      };
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['pos-inventories', vars.locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-latest-shortages', vars.locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-requests', vars.locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-stock', vars.locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-last-inventory-values', vars.locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-location-summary', vars.locationId] });
      queryClient.invalidateQueries({ queryKey: ['current_stock'] });
      queryClient.invalidateQueries({ queryKey: ['freezer_summary'] });
      queryClient.invalidateQueries({ queryKey: ['admin-locations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-location-details'] });
      queryClient.invalidateQueries({ queryKey: ['admin-pos-inventory-detail'] });
    },
  });
}

export interface LastFlavorValues {
  top: number;
  bottom: number;
  freezer: number;
}

// Pre-fill values from the latest inventory (new model)
export function useLastInventoryValues(locationId: string | undefined) {
  return useQuery({
    queryKey: ['pos-last-inventory-values', locationId],
    queryFn: async () => {
      const { data: inv, error: invErr } = await supabase
        .from('pos_inventories')
        .select('id, created_at, empty_containers_qty')
        .eq('location_id', locationId!)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (invErr) throw invErr;
      if (!inv) return {
        flavors: {} as Record<string, LastFlavorValues>,
        dry: {} as Record<string, number>,
        emptyContainers: 0,
        inventoryId: null,
      };

      const [iceRes, dryRes] = await Promise.all([
        supabase
          .from('pos_inventory_items')
          .select('flavor_id, section, quantity, display_top_grams, display_bottom_grams, freezer_units')
          .eq('inventory_id', inv.id),
        supabase
          .from('pos_inventory_dry_items')
          .select('dry_product_id, quantity')
          .eq('inventory_id', inv.id),
      ]);
      if (iceRes.error) throw iceRes.error;
      if (dryRes.error) throw dryRes.error;

      const flavors: Record<string, LastFlavorValues> = {};
      for (const row of iceRes.data ?? []) {
        const r = row as any;
        const fid = r.flavor_id as string;
        if (r.section === null) {
          flavors[fid] = {
            top: Number(r.display_top_grams) || 0,
            bottom: Number(r.display_bottom_grams) || 0,
            freezer: Number(r.freezer_units) || 0,
          };
        } else if (!flavors[fid]) {
          flavors[fid] = { top: 0, bottom: 0, freezer: Number(r.quantity) || 0 };
        } else if (r.section === 'pos_freezer') {
          flavors[fid].freezer = Number(r.quantity) || flavors[fid].freezer;
        }
      }
      const dry: Record<string, number> = {};
      for (const row of dryRes.data ?? []) {
        dry[row.dry_product_id] = row.quantity;
      }
      return {
        flavors,
        dry,
        emptyContainers: Number((inv as any).empty_containers_qty) || 0,
        inventoryId: inv.id,
      };
    },
    enabled: !!locationId,
    staleTime: 30 * 1000,
  });
}
