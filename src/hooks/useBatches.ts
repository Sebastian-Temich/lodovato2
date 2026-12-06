import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { zakresDniaWarszawa } from '@/lib/dataLokalna';

const MROZNIA_ID = '4e26573c-b007-4136-aea4-c2ba110dcda2';

// N7 (ADR-024 pkt 2): zapis zapasowy tylko wtedy, gdy funkcji bazy nie ma (stara baza bez migracji N7,
// PostgREST PGRST202). Każdy inny błąd funkcji kończy mutację bez zapisu zapasowego.
function czyBrakFunkcjiBazy(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 'PGRST202';
}

// W-35 R3/R4: waga korekty = waga sztuki z ruchu production (waga / ilość production) × zmienione
// sztuki, ze znakiem różnicy; jak w funkcji bazy zmien_ilosc_partii, więc kolejne zmiany ilości tej
// samej partii dają wagę zmienionych sztuk. Ruch bez wagi (albo z ilością 0): pusta.
function wagaKorekty(
  wagaProdukcji: number | null | undefined,
  iloscProdukcji: number | null | undefined,
  roznica: number,
): number | null {
  if (wagaProdukcji === null || wagaProdukcji === undefined || !iloscProdukcji) return null;
  return (Math.sign(roznica) * wagaProdukcji * Math.abs(roznica)) / iloscProdukcji;
}

export function useTodayBatches() {
  return useQuery({
    queryKey: ['batches', 'today'],
    queryFn: async () => {
      // N8 (ADR-025 pkt 2, B-602): dzień polski od północy do następnej północy (koniec wyłącznie).
      const dzien = zakresDniaWarszawa();
      const { data, error } = await supabase
        .from('production_batches')
        .select('*, flavors(name, color)')
        .gte('production_date', dzien.od)
        .lt('production_date', dzien.do)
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

      // N7 (W-34, ADR-022, ADR-023): partia i ruch production w jednej operacji bazy; numer partii
      // nadaje baza.
      const { data: zapisana, error: rpcError } = await supabase.rpc('zarejestruj_partie', {
        _flavor_id: flavorId,
        _quantity: quantity,
        _batch_type: batchType,
        _weight_net_total: weightNetTotal || undefined,
        _notes: notes || undefined,
      });
      if (!rpcError) {
        return { batch: zapisana, verified: true as const, mrozniaId: MROZNIA_ID, mrozniaName: mroznia.name };
      }
      if (!czyBrakFunkcjiBazy(rpcError)) throw rpcError;

      // Zapis zapasowy na starej bazie (ADR-024 pkt 3): przebieg sprzed N7, numer LOD-rok-losowe.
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
      const { error: moveError } = await supabase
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
      const { data: verifyMove, error: verifyErr } = await supabase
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

      // N7 (W-35, ADR-022): nowa ilość i korekta mroźni o różnicę w jednej operacji bazy.
      const { error: rpcError } = await supabase.rpc('zmien_ilosc_partii', {
        _batch_id: batchId,
        _new_quantity: newQuantity,
      });
      if (!rpcError) return;
      if (!czyBrakFunkcjiBazy(rpcError)) throw rpcError;

      // Zapis zapasowy na starej bazie (ADR-024 pkt 3): przebieg sprzed N7 z kontrolą błędu każdego
      // kroku i wagą korekty według W-35 R3/R4.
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
      const { data: origMove, error: origMoveErr } = await supabase
        .from('inventory_moves')
        .select('batch_type, weight_net_total, quantity')
        .eq('batch_id', batchId)
        .eq('type', 'production')
        .maybeSingle();
      if (origMoveErr) throw origMoveErr;

      // 3. Create adjustment move instead of UPDATE (ledger immutability)
      const { error: moveError } = await supabase
        .from('inventory_moves')
        .insert({
          batch_id: batchId,
          from_location: diff < 0 ? MROZNIA_ID : null,
          to_location: diff > 0 ? MROZNIA_ID : null,
          quantity: Math.abs(diff),
          type: 'correction',
          batch_type: origMove?.batch_type || 'full',
          weight_net_total: wagaKorekty(origMove?.weight_net_total, origMove?.quantity, diff),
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
