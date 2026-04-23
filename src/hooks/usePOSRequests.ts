import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export function usePOSRequestHistory(locationId: string | undefined) {
  return useQuery({
    queryKey: ['pos-requests', locationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_requests')
        .select('*, pos_request_items(id, flavor_id, quantity, flavors(name, color))')
        .eq('location_id', locationId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!locationId,
  });
}

export function useCreatePOSRequest() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      locationId,
      items,
      notes,
    }: {
      locationId: string;
      items: { flavorId: string; quantity: number }[];
      notes?: string;
    }) => {
      const { data: request, error: reqError } = await supabase
        .from('pos_requests')
        .insert({
          location_id: locationId,
          created_by: user!.id,
          notes: notes || null,
        })
        .select('id')
        .single();
      if (reqError) throw reqError;

      const rows = items.map((item) => ({
        request_id: request.id,
        flavor_id: item.flavorId,
        quantity: item.quantity,
      }));

      const { error: itemsError } = await supabase
        .from('pos_request_items')
        .insert(rows);
      if (itemsError) throw itemsError;

      return request;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['pos-requests', vars.locationId] });
    },
  });
}
