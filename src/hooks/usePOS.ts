import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { POSStockItem } from '@/types/pos';
import { useEffect } from 'react';

// Fetch POS location for the logged-in pos_leader
export function usePOSLocation() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['pos-location', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_locations')
        .select('id, name, address, type')
        .eq('leader_id', user!.id)
        .eq('type', 'pos')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });
}

// Aggregated stock for a POS location.
// Source of truth: latest pos_inventories (new model: per-flavor freezer_units + display grams).
export function usePOSStock(locationId: string | undefined) {
  return useQuery({
    queryKey: ['pos-stock', locationId],
    queryFn: async () => {
      // 1. Try latest inventory first
      const { data: inv, error: invErr } = await supabase
        .from('pos_inventories')
        .select('id, created_at')
        .eq('location_id', locationId!)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (invErr) throw invErr;

      if (inv) {
        const { data: items, error: itemsErr } = await supabase
          .from('pos_inventory_items')
          .select('flavor_id, section, quantity, display_top_grams, display_bottom_grams, freezer_units, flavors(id, name, color)')
          .eq('inventory_id', inv.id);
        if (itemsErr) throw itemsErr;

        // Delta z ledgera od czasu ostatniej inwentaryzacji (dostawy, sprzedaże, korekty)
        const { data: deltaMoves } = await supabase
          .from('inventory_moves')
          .select('quantity, from_location, to_location, production_batches!inner(flavor_id)')
          .or(`from_location.eq.${locationId},to_location.eq.${locationId}`)
          .gt('created_at', inv.created_at);
        const deltaByFlavor = new Map<string, number>();
        for (const m of (deltaMoves ?? []) as any[]) {
          const fid = m.production_batches?.flavor_id;
          if (!fid) continue;
          const sign = m.to_location === locationId ? 1 : m.from_location === locationId ? -1 : 0;
          deltaByFlavor.set(fid, (deltaByFlavor.get(fid) ?? 0) + sign * Number(m.quantity ?? 0));
        }

        const flavorMap = new Map<string, POSStockItem>();
        for (const row of items ?? []) {
          const r = row as any;
          const f = r.flavors;
          if (!f) continue;
          const fid = f.id as string;
          if (!flavorMap.has(fid)) {
            flavorMap.set(fid, {
              flavorId: fid,
              flavorName: f.name ?? '',
              flavorColor: f.color ?? '#FEF3C7',
              freezerUnits: 0,
              displayTopGrams: 0,
              displayBottomGrams: 0,
              displayTotalGrams: 0,
              systemQuantity: 0,
              batches: [],
            });
          }
          const item = flavorMap.get(fid)!;
          if (r.section === null) {
            // new model
            item.displayTopGrams = Number(r.display_top_grams) || 0;
            item.displayBottomGrams = Number(r.display_bottom_grams) || 0;
            item.freezerUnits = Number(r.freezer_units) || 0;
          } else {
            // legacy: sum quantities into freezerUnits as best-effort
            item.freezerUnits += Number(r.quantity) || 0;
          }
          item.displayTotalGrams = item.displayTopGrams + item.displayBottomGrams;
          item.systemQuantity = item.freezerUnits;
        }

        // Apply ledger delta po-inwentaryzacyjną (dostawy, sprzedaże, korekty)
        for (const [fid, delta] of deltaByFlavor.entries()) {
          if (delta === 0) continue;
          let item = flavorMap.get(fid);
          if (!item) {
            // Smak pojawił się dopiero po inwentaryzacji (np. nowa dostawa)
            const { data: f } = await supabase.from('flavors').select('id, name, color').eq('id', fid).maybeSingle();
            if (!f) continue;
            item = {
              flavorId: fid,
              flavorName: f.name ?? '',
              flavorColor: f.color ?? '#FEF3C7',
              freezerUnits: 0,
              displayTopGrams: 0,
              displayBottomGrams: 0,
              displayTotalGrams: 0,
              systemQuantity: 0,
              batches: [],
            };
            flavorMap.set(fid, item);
          }
          item.freezerUnits = Math.max(0, item.freezerUnits + delta);
          item.systemQuantity = item.freezerUnits;
        }

        // For FIFO sales (useRecordSale) we still need batch detail — pull from current_stock
        const { data: stockRows } = await supabase
          .from('current_stock')
          .select('flavor_id, batch_id, current_qty, production_date')
          .eq('location_id', locationId!)
          .eq('batch_status', 'active')
          .gt('current_qty', 0);
        for (const row of stockRows ?? []) {
          const item = flavorMap.get(row.flavor_id!);
          if (!item) continue;
          item.batches.push({
            batchId: row.batch_id!,
            quantity: Number(row.current_qty ?? 0),
            productionDate: row.production_date ?? '',
          });
        }
        for (const item of flavorMap.values()) {
          item.batches.sort((a, b) => a.productionDate.localeCompare(b.productionDate));
        }
        return Array.from(flavorMap.values()).sort((a, b) => a.flavorName.localeCompare(b.flavorName));
      }

      // 2. Fallback: ledger view (no inventory yet)
      const { data, error } = await supabase
        .from('current_stock')
        .select('*')
        .eq('location_id', locationId!)
        .eq('batch_status', 'active')
        .gt('current_qty', 0);
      if (error) throw error;

      const flavorMap = new Map<string, POSStockItem>();
      for (const row of data ?? []) {
        const fid = row.flavor_id!;
        if (!flavorMap.has(fid)) {
          flavorMap.set(fid, {
            flavorId: fid,
            flavorName: row.flavor_name ?? '',
            flavorColor: row.flavor_color ?? '#FEF3C7',
            freezerUnits: 0,
            displayTopGrams: 0,
            displayBottomGrams: 0,
            displayTotalGrams: 0,
            systemQuantity: 0,
            batches: [],
          });
        }
        const item = flavorMap.get(fid)!;
        const qty = Number(row.current_qty ?? 0);
        item.freezerUnits += qty;
        item.systemQuantity = item.freezerUnits;
        item.batches.push({
          batchId: row.batch_id!,
          quantity: qty,
          productionDate: row.production_date ?? '',
        });
      }
      for (const item of flavorMap.values()) {
        item.batches.sort((a, b) => a.productionDate.localeCompare(b.productionDate));
      }
      return Array.from(flavorMap.values()).sort((a, b) => a.flavorName.localeCompare(b.flavorName));
    },
    enabled: !!locationId,
  });
}

// Realtime: refresh POS-related queries when inventories or location config change.
export function usePOSRealtime(locationId: string | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!locationId) return;
    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: ['pos-stock', locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-inventories', locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-latest-shortages', locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-last-inventory-values', locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-location-summary', locationId] });
      queryClient.invalidateQueries({ queryKey: ['incoming-deliveries', locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-delivery-history', locationId] });
      queryClient.invalidateQueries({ queryKey: ['pos-requests', locationId] });
      queryClient.invalidateQueries({ queryKey: ['admin-location-details'] });
      queryClient.invalidateQueries({ queryKey: ['admin-pos-inventory-detail'] });
      queryClient.invalidateQueries({ queryKey: ['admin-pos-overview'] });
    };
    const channel = supabase
      .channel(`pos-sync-${locationId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pos_inventories' }, invalidate)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'pos_locations', filter: `id=eq.${locationId}` }, invalidate)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'inventory_moves', filter: `to_location=eq.${locationId}` }, invalidate)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'inventory_moves', filter: `from_location=eq.${locationId}` }, invalidate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'delivery_points', filter: `location_id=eq.${locationId}` }, invalidate)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [locationId, queryClient]);
}

// Verify employee PIN via RPC
export function useVerifyPin() {
  return useMutation({
    mutationFn: async ({ locationId, pin }: { locationId: string; pin: string }) => {
      const { data, error } = await supabase.rpc('verify_employee_pin' as any, {
        _location_id: locationId,
        _pin: pin,
      });
      if (error) throw error;
      if (!data) throw new Error('Błędny PIN');
      return data as { employee_id: string; employee_name: string };
    },
  });
}

// Record a sale using FIFO strategy
export function useRecordSale() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      locationId,
      cart,
      stock,
      employeeId,
    }: {
      locationId: string;
      cart: Record<string, number>;
      stock: POSStockItem[];
      employeeId?: string;
    }) => {
      const moves: {
        batch_id: string;
        quantity: number;
        type: 'sale';
        from_location: string;
        created_by: string | null;
        employee_id: string | null;
      }[] = [];

      for (const [flavorId, qtyToSell] of Object.entries(cart)) {
        const flavorStock = stock.find((s) => s.flavorId === flavorId);
        if (!flavorStock) continue;

        let remaining = qtyToSell;
        for (const batch of flavorStock.batches) {
          if (remaining <= 0) break;
          const take = Math.min(remaining, batch.quantity);
          moves.push({
            batch_id: batch.batchId,
            quantity: take,
            type: 'sale',
            from_location: locationId,
            created_by: user?.id ?? null,
            employee_id: employeeId ?? null,
          });
          remaining -= take;
        }
      }

      if (moves.length === 0) throw new Error('Brak ruchów do zapisania');

      const { error } = await supabase.from('inventory_moves').insert(moves);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['pos-stock', vars.locationId] });
    },
  });
}

// Submit daily report with correction moves
export function useSubmitDailyReport() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      locationId,
      report,
      stock,
      employeeId,
    }: {
      locationId: string;
      report: { flavorId: string; actual: number }[];
      stock: POSStockItem[];
      employeeId?: string;
    }) => {
      const { error: reportError } = await supabase.from('pos_daily_reports').insert({
        location_id: locationId,
        reported_by: user!.id,
        total_sales: 0,
      });
      if (reportError) throw reportError;

      const correctionMoves: {
        batch_id: string;
        quantity: number;
        type: 'correction';
        from_location?: string;
        to_location?: string;
        created_by: string | null;
        employee_id: string | null;
        notes: string;
      }[] = [];

      for (const item of report) {
        const flavorStock = stock.find((s) => s.flavorId === item.flavorId);
        if (!flavorStock) continue;
        const diff = item.actual - flavorStock.systemQuantity;
        if (diff === 0) continue;

        const batchId = flavorStock.batches[0]?.batchId;
        if (!batchId) continue;

        if (diff > 0) {
          correctionMoves.push({
            batch_id: batchId,
            quantity: diff,
            type: 'correction',
            to_location: locationId,
            created_by: user?.id ?? null,
            employee_id: employeeId ?? null,
            notes: `Korekta raportu dziennego: +${diff}`,
          });
        } else {
          correctionMoves.push({
            batch_id: batchId,
            quantity: Math.abs(diff),
            type: 'correction',
            from_location: locationId,
            created_by: user?.id ?? null,
            employee_id: employeeId ?? null,
            notes: `Korekta raportu dziennego: ${diff}`,
          });
        }
      }

      if (correctionMoves.length > 0) {
        const { error: moveError } = await supabase.from('inventory_moves').insert(correctionMoves);
        if (moveError) throw moveError;
      }
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['pos-stock', vars.locationId] });
    },
  });
}

// Submit shortage report
export function useSubmitShortage() {
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      locationId,
      shortages,
      stock,
    }: {
      locationId: string;
      shortages: { flavorId: string; quantity: number }[];
      stock: POSStockItem[];
    }) => {
      const rows = shortages.map((s) => {
        const flavorStock = stock.find((st) => st.flavorId === s.flavorId);
        return {
          location_id: locationId,
          flavor_id: s.flavorId,
          system_quantity: flavorStock?.systemQuantity ?? 0,
          actual_quantity: Math.max(0, (flavorStock?.systemQuantity ?? 0) - s.quantity),
          reported_by: user!.id,
        };
      });

      const { error } = await supabase.from('pos_shortage_reports').insert(rows);
      if (error) throw error;
    },
  });
}
