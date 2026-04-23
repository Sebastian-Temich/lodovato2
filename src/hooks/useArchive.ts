import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { ArchivableTable } from '@/lib/recordLifecycle';

const INVALIDATION_KEYS = [
  ['admin-b2b-orders'],
  ['admin-pos-orders'],
  ['logistics-accepted-orders'],
  ['logistics-pos-orders'],
  ['delivery-registry'],
  ['admin-delivery-registry'],
  ['b2b-orders'],
  ['incoming-deliveries'],
  ['admin-cleanup'],
];

function invalidateAll(qc: ReturnType<typeof useQueryClient>) {
  INVALIDATION_KEYS.forEach((key) => qc.invalidateQueries({ queryKey: key }));
}

export function useArchiveRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      table,
      id,
      reason,
      mode = 'archive',
    }: {
      table: ArchivableTable;
      id: string;
      reason: string;
      mode?: 'archive' | 'cleanup';
    }) => {
      const trimmed = reason.trim();
      if (trimmed.length < 3) throw new Error('Powód archiwizacji musi mieć min. 3 znaki');
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Brak uwierzytelnienia');
      const finalReason = mode === 'cleanup' && !trimmed.startsWith('ARTEFAKT:')
        ? `ARTEFAKT: ${trimmed}`
        : trimmed;

      const { error } = await (supabase as any)
        .from(table)
        .update({
          archived_at: new Date().toISOString(),
          archived_by: user.id,
          archive_reason: finalReason,
        })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useUnarchiveRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ table, id }: { table: ArchivableTable; id: string }) => {
      const { error } = await (supabase as any)
        .from(table)
        .update({
          archived_at: null,
          archived_by: null,
          archive_reason: null,
        })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => invalidateAll(qc),
  });
}
