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

/** Tekst błędu z karty W-73 („Błąd w danych” i „brak dostępu”): zapis nie zmienił żadnego wiersza. */
export const KOMUNIKAT_BRAK_ZMIANY =
  'Nie udało się zarchiwizować: rekord nie istnieje albo nie masz do niego uprawnień.';

/** Kody archiwizuj_rekord dla „0 zmienionych wierszy” (P0002) i „brak uprawnień” (42501), ADR-034 pkt 1. */
const KODY_BRAKU_ZMIANY = new Set(['P0002', '42501']);

/** Funkcji nie ma w bazie (stara baza bez N13): PostgREST PGRST202 (ADR-024 pkt 2). */
function brakFunkcji(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === 'PGRST202';
}

function bladBrakuZmiany(table: ArchivableTable, id: string): Error {
  // W-73 „Odpowiedzi i błędy”: ostrzeżenie z nazwą tabeli i id, bez danych osobowych.
  console.warn(`[archiwizacja] 0 zmienionych wierszy: ${table} ${id}`);
  return new Error(KOMUNIKAT_BRAK_ZMIANY);
}

type ZmianyArchiwum = {
  archived_at: string | null;
  archived_by: string | null;
  archive_reason: string | null;
};

/**
 * Archiwizacja albo przywrócenie przez public.archiwizuj_rekord (ADR-034 pkt 2). Stara baza bez funkcji
 * (PGRST202): dotychczasowy UPDATE z .select() i kontrolą liczby wierszy. Brak zmiany zawsze kończy się
 * błędem z tekstem karty (W-73 R4), nigdy sukcesem.
 */
async function zapiszArchiwum(opcje: {
  table: ArchivableTable;
  id: string;
  archiwizuj: boolean;
  powod?: string;
  zapas: () => Promise<ZmianyArchiwum>;
}): Promise<void> {
  const { table, id, archiwizuj, powod } = opcje;
  const { error } = await supabase.rpc('archiwizuj_rekord', {
    p_tabela: table,
    p_id: id,
    p_archiwizuj: archiwizuj,
    ...(powod !== undefined ? { p_powod: powod } : {}),
  });
  if (!error) return;
  if (KODY_BRAKU_ZMIANY.has(String(error.code))) throw bladBrakuZmiany(table, id);
  if (!brakFunkcji(error)) throw error;

  const { data, error: bladZapisu } = await supabase
    .from(table)
    .update(await opcje.zapas())
    .eq('id', id)
    .select('id');
  if (bladZapisu) throw bladZapisu;
  if (!data || data.length === 0) throw bladBrakuZmiany(table, id);
}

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
      const finalReason = mode === 'cleanup' && !trimmed.startsWith('ARTEFAKT:')
        ? `ARTEFAKT: ${trimmed}`
        : trimmed;

      await zapiszArchiwum({
        table,
        id,
        archiwizuj: true,
        powod: finalReason,
        zapas: async () => {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) throw new Error('Brak uwierzytelnienia');
          return {
            archived_at: new Date().toISOString(),
            archived_by: user.id,
            archive_reason: finalReason,
          };
        },
      });
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useUnarchiveRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ table, id }: { table: ArchivableTable; id: string }) => {
      await zapiszArchiwum({
        table,
        id,
        archiwizuj: false,
        zapas: async () => ({ archived_at: null, archived_by: null, archive_reason: null }),
      });
    },
    onSuccess: () => invalidateAll(qc),
  });
}
