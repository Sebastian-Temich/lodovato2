import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export function useDryProducts() {
  return useQuery({
    queryKey: ['dry-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('dry_products')
        .select('*')
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useSubmitDryReport() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      locationId,
      items,
    }: {
      locationId: string;
      items: { productId: string; currentQty: number; optimalQty: number }[];
    }) => {
      const { data: report, error: rErr } = await supabase
        .from('dry_stock_reports')
        .insert({
          location_id: locationId,
          created_by: user!.id,
        })
        .select('id')
        .single();
      if (rErr) throw rErr;

      const rows = items.map((i) => ({
        report_id: report.id,
        product_id: i.productId,
        current_qty: i.currentQty,
        optimal_qty: i.optimalQty,
        shortage_qty: Math.max(0, i.optimalQty - i.currentQty),
      }));

      const { error: iErr } = await supabase
        .from('dry_stock_report_items')
        .insert(rows);
      if (iErr) throw iErr;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dry-products'] });
    },
  });
}
