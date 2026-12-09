import { useState } from 'react';
import { MoreVertical, Archive, RotateCcw } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useArchiveRecord, useUnarchiveRecord } from '@/hooks/useArchive';
import type { ArchivableTable } from '@/lib/recordLifecycle';

interface ArchiveActionMenuProps {
  table: ArchivableTable;
  id: string;
  isArchived: boolean;
  defaultReason?: string;
  recordLabel?: string;
  variant?: 'archive' | 'cleanup';
}

/** Opis błędu do toastu: Error i błąd PostgREST mają `message` (W-73: tekst karty albo „jak dziś”). */
function opisBledu(e: unknown): string | undefined {
  const message = (e as { message?: unknown } | null)?.message;
  return typeof message === 'string' ? message : undefined;
}

export function ArchiveActionMenu({ table, id, isArchived, defaultReason = '', recordLabel = 'rekord', variant = 'archive' }: ArchiveActionMenuProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(defaultReason);
  const { toast } = useToast();
  const archive = useArchiveRecord();
  const unarchive = useUnarchiveRecord();
  const isCleanup = variant === 'cleanup';
  const actionLabel = isCleanup ? 'Usuń artefakt' : 'Archiwizuj';
  const dialogTitle = isCleanup ? 'Ukryj artefakt testowy' : 'Archiwizacja rekordu';
  const dialogDescription = isCleanup
    ? 'Rekord zniknie z widoków operacyjnych, ale nie zostanie trwale skasowany. Nadal będzie dostępny w archiwum.'
    : 'Rekord zniknie z widoków operacyjnych, ale pozostanie w bazie. Możesz go później przywrócić.';
  const successTitle = isCleanup ? 'Artefakt usunięty' : 'Zarchiwizowano';
  const successDescription = isCleanup
    ? `${recordLabel} został ukryty z widoków operacyjnych.`
    : `${recordLabel} został przeniesiony do archiwum.`;

  const handleArchive = async () => {
    try {
      await archive.mutateAsync({ table, id, reason, mode: variant });
      toast({ title: successTitle, description: successDescription });
      setOpen(false);
      setReason(defaultReason);
    } catch (e: unknown) {
      toast({ title: 'Błąd archiwizacji', description: opisBledu(e), variant: 'destructive' });
    }
  };

  const handleUnarchive = async () => {
    try {
      await unarchive.mutateAsync({ table, id });
      toast({ title: 'Przywrócono', description: `${recordLabel} powrócił do widoku operacyjnego.` });
    } catch (e: unknown) {
      toast({ title: 'Błąd', description: opisBledu(e), variant: 'destructive' });
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label={`Akcje: ${recordLabel}`}
            onClick={(e) => e.stopPropagation()}
          >
            <MoreVertical aria-hidden="true" className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {isArchived ? (
            <DropdownMenuItem onClick={handleUnarchive} className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Przywróć
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => setOpen(true)} className="gap-2">
              <Archive className="w-4 h-4" />
              Archiwizuj
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
            <DialogDescription>{dialogDescription}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reason">Powód archiwizacji</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={isCleanup ? 'np. Duplikat testowy, błędny wpis demonstracyjny' : 'np. Stary rekord testowy, duplikat, itd.'}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Anuluj</Button>
            <Button
              onClick={handleArchive}
              disabled={reason.trim().length < 3 || archive.isPending}
              variant={isCleanup ? 'destructive' : 'default'}
            >
              {archive.isPending ? (isCleanup ? 'Usuwanie…' : 'Archiwizowanie…') : actionLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
