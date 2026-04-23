import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface FreezerSummaryRow {
  flavor_id: string;
  flavor_name: string;
  flavor_color: string;
  flavor_category: string;
  total_full_qty: number;
  total_leftover_qty: number;
}

export function useFreezerSummary() {
  return useQuery({
    queryKey: ['freezer_summary'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('freezer_summary')
        .select('*')
        .order('flavor_name');
      if (error) throw error;
      return data as FreezerSummaryRow[];
    },
    staleTime: 30 * 1000,
  });
}

export interface ProductionHistoryFilters {
  dateFrom?: string;
  dateTo?: string;
  flavorId?: string;
}

export function useProductionHistory(filters: ProductionHistoryFilters) {
  return useQuery({
    queryKey: ['production_history', filters],
    queryFn: async () => {
      let query = supabase
        .from('inventory_moves')
        .select('*, production_batches!inner(flavor_id, batch_number, flavors(name, color))')
        .eq('type', 'production')
        .order('created_at', { ascending: false })
        .limit(200);

      if (filters.dateFrom) {
        query = query.gte('created_at', `${filters.dateFrom}T00:00:00`);
      }
      if (filters.dateTo) {
        query = query.lte('created_at', `${filters.dateTo}T23:59:59`);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch profile names for created_by users
      const userIds = [...new Set((data || []).map((m: any) => m.created_by).filter(Boolean))];
      let profilesMap: Record<string, string> = {};
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, name')
          .in('user_id', userIds);
        if (profiles) {
          profilesMap = Object.fromEntries(profiles.map(p => [p.user_id, p.name]));
        }
      }

      return (data || []).map((move: any) => ({
        ...move,
        user_name: profilesMap[move.created_by] || 'Nieznany',
        flavor_name: move.production_batches?.flavors?.name || 'Nieznany',
        flavor_color: move.production_batches?.flavors?.color || '#f3f4f6',
        batch_number: move.production_batches?.batch_number || '',
      }));
    },
    staleTime: 30 * 1000,
  });
}

export function useAddFlavor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, category, color }: { name: string; category: string; color?: string }) => {
      const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const { data, error } = await supabase
        .from('flavors')
        .insert({
          name,
          category,
          color: color || '#FEF3C7',
          slug,
          is_active: true,
        })
        .select()
        .single();
      if (error) {
        if ((error as any).code === '23505') {
          throw new Error('Smak o tej nazwie już istnieje');
        }
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flavors'] });
      queryClient.invalidateQueries({ queryKey: ['flavors-active'] });
      queryClient.invalidateQueries({ queryKey: ['admin-flavors'] });
      queryClient.invalidateQueries({ queryKey: ['b2b-products'] });
      queryClient.invalidateQueries({ queryKey: ['freezer_summary'] });
    },
  });
}
