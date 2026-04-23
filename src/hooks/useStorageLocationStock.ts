import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { LocationType } from '@/types/admin';

export interface StorageStockItem {
  flavorId: string;
  flavorName: string;
  flavorColor: string;
  totalQty: number;
}

export interface InventoryMoveItem {
  id: string;
  batchId: string;
  type: string;
  quantity: number;
  fromLocation: string | null;
  toLocation: string | null;
  notes: string | null;
  createdAt: string;
}

export function useStorageLocationStock(locationType: LocationType) {
  return useQuery({
    queryKey: ['storage-location-stock', locationType],
    queryFn: async () => {
      // 1. Find location(s) of this type
      const { data: locs, error: locErr } = await supabase
        .from('pos_locations')
        .select('id, name')
        .eq('type', locationType);
      if (locErr) throw locErr;
      if (!locs || locs.length === 0) return { locationName: '', stock: [], recentMoves: [], totalQty: 0 };

      const locationIds = locs.map((l) => l.id);
      const locationName = locs.map((l) => l.name).join(', ');

      // 2. Current stock
      const { data: stocks, error: stockErr } = await (supabase as any)
        .from('current_stock')
        .select('flavor_id, flavor_name, flavor_color, current_qty')
        .in('location_id', locationIds)
        .eq('batch_status', 'active');
      if (stockErr) throw stockErr;

      // Aggregate by flavor
      const flavorMap = new Map<string, StorageStockItem>();
      for (const s of stocks ?? []) {
        const existing = flavorMap.get(s.flavor_id);
        const qty = Number(s.current_qty) || 0;
        if (existing) {
          existing.totalQty += qty;
        } else {
          flavorMap.set(s.flavor_id, {
            flavorId: s.flavor_id,
            flavorName: s.flavor_name || 'Unknown',
            flavorColor: s.flavor_color || '#ccc',
            totalQty: qty,
          });
        }
      }

      const stock = Array.from(flavorMap.values()).sort((a, b) => b.totalQty - a.totalQty);
      const totalQty = stock.reduce((sum, s) => sum + s.totalQty, 0);

      // 3. Recent inventory moves
      // Build OR filter for from_location or to_location
      let movesQuery = (supabase as any)
        .from('inventory_moves')
        .select('id, batch_id, type, quantity, from_location, to_location, notes, created_at')
        .order('created_at', { ascending: false })
        .limit(20);

      // We need moves where from_location or to_location is in locationIds
      // Supabase doesn't support OR on different columns easily, so fetch both
      const { data: movesFrom } = await (supabase as any)
        .from('inventory_moves')
        .select('id, batch_id, type, quantity, from_location, to_location, notes, created_at')
        .in('from_location', locationIds)
        .order('created_at', { ascending: false })
        .limit(20);

      const { data: movesTo } = await (supabase as any)
        .from('inventory_moves')
        .select('id, batch_id, type, quantity, from_location, to_location, notes, created_at')
        .in('to_location', locationIds)
        .order('created_at', { ascending: false })
        .limit(20);

      // Merge and deduplicate
      const moveMap = new Map<string, InventoryMoveItem>();
      for (const m of [...(movesFrom ?? []), ...(movesTo ?? [])]) {
        if (!moveMap.has(m.id)) {
          moveMap.set(m.id, {
            id: m.id,
            batchId: m.batch_id,
            type: m.type,
            quantity: m.quantity,
            fromLocation: m.from_location,
            toLocation: m.to_location,
            notes: m.notes,
            createdAt: m.created_at,
          });
        }
      }

      const recentMoves = Array.from(moveMap.values())
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 20);

      return { locationName, stock, recentMoves, totalQty };
    },
    staleTime: 30 * 1000,
  });
}
