import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ActiveBatch {
  id: string;
  batch_number: string;
  flavor_name: string;
  flavor_color: string;
  production_date: string;
  quantity: number;
  status: string;
}

export interface BlockedBatch extends ActiveBatch {
  blocked_by: string | null;
  blocked_at: string | null;
  blocked_by_name?: string;
}

export function useActiveBatches() {
  return useQuery({
    queryKey: ['batches', 'active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('production_batches')
        .select('id, batch_number, production_date, quantity, status, flavors(name, color)')
        .eq('status', 'active')
        .order('production_date', { ascending: true });
      if (error) throw error;
      return (data ?? []).map((b: any) => ({
        id: b.id,
        batch_number: b.batch_number,
        flavor_name: b.flavors?.name ?? '',
        flavor_color: b.flavors?.color ?? '#FEF3C7',
        production_date: b.production_date,
        quantity: b.quantity,
        status: b.status,
      })) as ActiveBatch[];
    },
    staleTime: 30_000,
  });
}

export function useBlockedBatches() {
  return useQuery({
    queryKey: ['batches', 'blocked'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('production_batches')
        .select('id, batch_number, production_date, quantity, status, blocked_by, blocked_at, flavors(name, color)')
        .eq('status', 'blocked')
        .order('blocked_at', { ascending: false });
      if (error) throw error;

      const batches = (data ?? []).map((b: any) => ({
        id: b.id,
        batch_number: b.batch_number,
        flavor_name: b.flavors?.name ?? '',
        flavor_color: b.flavors?.color ?? '#FEF3C7',
        production_date: b.production_date,
        quantity: b.quantity,
        status: b.status,
        blocked_by: b.blocked_by,
        blocked_at: b.blocked_at,
      })) as BlockedBatch[];

      // Fetch blocker names
      const blockerIds = [...new Set(batches.map(b => b.blocked_by).filter(Boolean))];
      if (blockerIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, name')
          .in('user_id', blockerIds as string[]);
        const nameMap = new Map((profiles ?? []).map(p => [p.user_id, p.name]));
        for (const batch of batches) {
          if (batch.blocked_by) {
            batch.blocked_by_name = nameMap.get(batch.blocked_by) ?? 'Nieznany';
          }
        }
      }

      return batches;
    },
    staleTime: 30_000,
  });
}

export function useBlockBatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ batchId, reason, batchNumber, flavorName }: {
      batchId: string;
      reason: string;
      batchNumber: string;
      flavorName: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Block the batch
      const { error } = await supabase
        .from('production_batches')
        .update({
          status: 'blocked',
          blocked_by: user.id,
          blocked_at: new Date().toISOString(),
        })
        .eq('id', batchId);
      if (error) throw error;

      // Create alert
      await supabase.from('alerts').insert({
        type: 'error',
        message: `Zablokowano partię ${batchNumber} (${flavorName}). Powód: ${reason}`,
        location: 'System',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['current_stock'] });
      queryClient.invalidateQueries({ queryKey: ['admin-alerts'] });
    },
  });
}

export function useUnblockBatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (batchId: string) => {
      const { error } = await supabase
        .from('production_batches')
        .update({
          status: 'active',
          blocked_by: null,
          blocked_at: null,
        })
        .eq('id', batchId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['current_stock'] });
    },
  });
}
