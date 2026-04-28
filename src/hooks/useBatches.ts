import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const MROZNIA_ID = '4e26573c-b007-4136-aea4-c2ba110dcda2';

export function useTodayBatches() {
  return useQuery({
    queryKey: ['batches', 'today'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('production_batches')
        .select('*, flavors(name, color)')
        .gte('production_date', `${today}T00:00:00`)
        .lte('production_date', `${today}T23:59:59`)
        .order('production_date', { ascending: false });
      if (error) throw error;
      if (!data || data.length === 0) return [];

      const batchIds = data.map(b => b.id);
      const { data: moves } = await supabase
        .from('inventory_moves')
        .select('batch_id, batch_type, weight_net_total, notes, to_location')
        .in('batch_id', batchIds)
        .eq('type', 'production');

      const moveMap = new Map(
        (moves || []).map(m => [m.batch_id, { batch_type: m.batch_type, weight_net_total: m.weight_net_total, notes: m.notes, to_location: m.to_location }])
      );

      return data.map(batch => ({
        ...batch,
        batch_type: moveMap.get(batch.id)?.batch_type || 'full',
        weight_net_total: moveMap.get(batch.id)?.weight_net_total || null,
        notes: moveMap.get(batch.id)?.notes || null,
        warehouse_ok: moveMap.get(batch.id)?.to_location === MROZNIA_ID,
      }));
    },
    staleTime: 30 * 1000,
  });
}

export function useAddBatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      flavorId,
      quantity,
      batchType = 'full',
      weightNetTotal,
      notes,
    }: {
      flavorId: string;
      quantity: number;
      batchType?: 'full' | 'leftover';
      weightNetTotal?: number;
      notes?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // 0. Pre-flight: verify Mroźnia Centralna exists with the canonical ID
      const { data: mroznia, error: mrozniaErr } = await supabase
        .from('pos_locations')
        .select('id, name, type')
        .eq('id', MROZNIA_ID)
        .maybeSingle();
      if (mrozniaErr) throw mrozniaErr;
      if (!mroznia || mroznia.type !== 'warehouse') {
        throw new Error(
          'Brak systemowej lokalizacji „Mroźnia Centralna" – skontaktuj się z administratorem.'
        );
      }

      const now = new Date();
      const year = now.getFullYear();
      const random = Math.floor(Math.random() * 9000) + 1000;
      const batchNumber = `LOD-${year}-${random}`;

      // 1. Create batch
      const { data: batch, error: batchError } = await supabase
        .from('production_batches')
        .insert({
          flavor_id: flavorId,
          quantity,
          batch_number: batchNumber,
          produced_by: user.id,
        })
        .select()
        .single();

      if (batchError) throw batchError;

      // 2. Create inventory move (production -> mroznia) with batch_type + weight
      const { error: moveError } = await (supabase as any)
        .from('inventory_moves')
        .insert({
          batch_id: batch.id,
          to_location: MROZNIA_ID,
          quantity,
          type: 'production',
          created_by: user.id,
          batch_type: batchType,
          weight_net_total: weightNetTotal || null,
          notes: notes || null,
        });

      if (moveError) throw moveError;

      // 3. Post-write verification: confirm the move actually landed in Mroźnia Centralna
      const { data: verifyMove, error: verifyErr } = await (supabase as any)
        .from('inventory_moves')
        .select('id, to_location')
        .eq('batch_id', batch.id)
        .eq('type', 'production')
        .maybeSingle();
      if (verifyErr) throw verifyErr;
      if (!verifyMove || verifyMove.to_location !== MROZNIA_ID) {
        throw new Error(
          'Partia została zapisana, ale ruch do Mroźni Centralnej nie został potwierdzony.'
        );
      }

      return { batch, verified: true as const, mrozniaId: MROZNIA_ID, mrozniaName: mroznia.name };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['current_stock'] });
      queryClient.invalidateQueries({ queryKey: ['freezer_summary'] });
      queryClient.invalidateQueries({ queryKey: ['production_history'] });
    },
  });
}

export function useUpdateBatchQuantity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ batchId, newQuantity }: { batchId: string; newQuantity: number }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // 1. Get current batch quantity
      const { data: batch, error: fetchErr } = await supabase
        .from('production_batches')
        .select('quantity')
        .eq('id', batchId)
        .single();
      if (fetchErr) throw fetchErr;

      const diff = newQuantity - batch.quantity;
      if (diff === 0) return;

      // 2. Update production_batches quantity (this is master data, not ledger)
      const { error: batchError } = await supabase
        .from('production_batches')
        .update({ quantity: newQuantity })
        .eq('id', batchId);
      if (batchError) throw batchError;

      // 2.5 Get original move attributes
      const { data: origMove } = await supabase
        .from('inventory_moves')
        .select('batch_type, weight_net_total')
        .eq('batch_id', batchId)
        .eq('type', 'production')
        .maybeSingle();

      // 3. Create adjustment move instead of UPDATE (ledger immutability)
      const { error: moveError } = await (supabase as any)
        .from('inventory_moves')
        .insert({
          batch_id: batchId,
          from_location: diff < 0 ? MROZNIA_ID : null,
          to_location: diff > 0 ? MROZNIA_ID : null,
          quantity: Math.abs(diff),
          type: 'correction',
          batch_type: origMove?.batch_type || 'full',
          weight_net_total: diff < 0 ? -(origMove?.weight_net_total || 0) : (origMove?.weight_net_total || null),
          created_by: user.id,
          notes: `Korekta ilości partii: ${batch.quantity} → ${newQuantity}`,
        });
      if (moveError) throw moveError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['current_stock'] });
      queryClient.invalidateQueries({ queryKey: ['freezer_summary'] });
      queryClient.invalidateQueries({ queryKey: ['production_history'] });
    },
  });
}
