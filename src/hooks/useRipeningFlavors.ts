import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { isRipening, RIPENING_THRESHOLD_HOURS } from '@/types/production';

/**
 * Zwraca informację o smakach, które mają WYŁĄCZNIE świeże (ripening <18h) partie w mroźni.
 * Używane jako informacyjny alert (NIE blokada) w katalogu B2B i kolejce logistyki.
 */
export interface RipeningInfo {
  flavorId: string;
  hasRipening: boolean;       // ma jakąkolwiek partię w fazie dojrzewania
  onlyRipening: boolean;      // wszystkie dostępne partie są w fazie dojrzewania
  oldestHours: number | null; // wiek najstarszej dostępnej partii w godzinach
}

export function useRipeningFlavors() {
  return useQuery({
    queryKey: ['ripening-flavors'],
    queryFn: async (): Promise<Record<string, RipeningInfo>> => {
      const { data, error } = await supabase
        .from('current_stock')
        .select('flavor_id, production_date, current_qty, batch_type')
        .gt('current_qty', 0);
      if (error) throw error;

      const byFlavor: Record<string, { ripening: number; total: number; oldestHours: number | null }> = {};
      for (const row of data ?? []) {
        if (!row.flavor_id || !row.production_date) continue;
        // Uwzględniamy tylko pełne partie (B2B i tak nie sprzedaje resztek)
        if (row.batch_type === 'leftover') continue;

        const ripe = isRipening(row.production_date);
        const ageMs = Date.now() - new Date(row.production_date).getTime();
        const ageHours = ageMs / (1000 * 60 * 60);

        const entry = byFlavor[row.flavor_id] ?? { ripening: 0, total: 0, oldestHours: null };
        entry.total += 1;
        if (ripe) entry.ripening += 1;
        if (entry.oldestHours === null || ageHours > entry.oldestHours) {
          entry.oldestHours = ageHours;
        }
        byFlavor[row.flavor_id] = entry;
      }

      const result: Record<string, RipeningInfo> = {};
      for (const [flavorId, info] of Object.entries(byFlavor)) {
        result[flavorId] = {
          flavorId,
          hasRipening: info.ripening > 0,
          onlyRipening: info.total > 0 && info.ripening === info.total,
          oldestHours: info.oldestHours,
        };
      }
      return result;
    },
    staleTime: 60 * 1000,
  });
}

export { RIPENING_THRESHOLD_HOURS };
