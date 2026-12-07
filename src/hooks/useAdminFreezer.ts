import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface FreezerRow {
  flavorId: string;
  flavorName: string;
  flavorColor: string;
  category: string;
  fullQty: number;
  leftoverQty: number;
  b2bVisibleQty: number;
  reservedQty: number;
  availableQty: number;
  isB2BAvailable: boolean;
}

/**
 * „Dostępne” w Mroźni (W-52, B-320): tyle, ile klient widzi w katalogu B2B,
 * max(0, min(B2B Widoczne, PEŁNE) − rezerwacje).
 */
export function dostepneWMrozni(b2bWidoczne: number, pelne: number, rezerwacje: number): number {
  return Math.max(0, Math.min(b2bWidoczne, pelne) - rezerwacje);
}

export function useAdminFreezerData() {
  return useQuery({
    queryKey: ['admin-freezer-data'],
    queryFn: async (): Promise<FreezerRow[]> => {
      const [summaryRes, flavorsRes, reservationsRes] = await Promise.all([
        supabase.from('freezer_summary').select('*'),
        supabase.from('flavors').select('id, name, color, category, is_b2b_available, b2b_visible_qty').eq('is_active', true),
        supabase.from('b2b_reservations').select('flavor_id, quantity').eq('is_active', true),
      ]);

      const summaryMap: Record<string, { full: number; leftover: number }> = {};
      (summaryRes.data ?? []).forEach(s => {
        if (s.flavor_id) {
          summaryMap[s.flavor_id] = {
            full: Number(s.total_full_qty) || 0,
            leftover: Number(s.total_leftover_qty) || 0,
          };
        }
      });

      const reservedMap: Record<string, number> = {};
      (reservationsRes.data ?? []).forEach(r => {
        reservedMap[r.flavor_id] = (reservedMap[r.flavor_id] || 0) + r.quantity;
      });

      return (flavorsRes.data ?? []).map(f => {
        const summary = summaryMap[f.id] ?? { full: 0, leftover: 0 };
        const b2bVisible = (f as any).b2b_visible_qty ?? 0;
        const reserved = reservedMap[f.id] ?? 0;
        return {
          flavorId: f.id,
          flavorName: f.name,
          flavorColor: f.color,
          category: f.category,
          fullQty: summary.full,
          leftoverQty: summary.leftover,
          b2bVisibleQty: b2bVisible,
          reservedQty: reserved,
          availableQty: dostepneWMrozni(b2bVisible, summary.full, reserved),
          isB2BAvailable: f.is_b2b_available,
        };
      }).sort((a, b) => a.flavorName.localeCompare(b.flavorName));
    },
  });
}

export function useUpdateB2BVisibleQty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ flavorId, qty }: { flavorId: string; qty: number }) => {
      const { error } = await supabase
        .from('flavors')
        .update({ b2b_visible_qty: qty } as any)
        .eq('id', flavorId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-freezer-data'] });
      qc.invalidateQueries({ queryKey: ['b2b-products'] });
      qc.invalidateQueries({ queryKey: ['b2b-availability'] });
      qc.invalidateQueries({ queryKey: ['admin-locations'] });
      qc.invalidateQueries({ queryKey: ['admin-kpis'] });
    },
  });
}
