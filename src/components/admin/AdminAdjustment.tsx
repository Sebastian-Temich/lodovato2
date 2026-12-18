import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Wrench, ClipboardList, History, AlertTriangle, Search } from 'lucide-react';
import { useAdminFreezerData, type FreezerRow } from '@/hooks/useAdminFreezer';
import { useFreezerAdjust, useFreezerBulkAdjust, type BulkAdjustItem } from '@/hooks/useAdminAdjustment';
import { useAdminLedger } from '@/hooks/useAdminLedger';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';

export function AdminAdjustment() {
  return (
    <Card className="border-2">
      <CardHeader className="p-4 md:p-6 pb-2">
        <CardTitle className="text-sm md:text-base font-bold uppercase tracking-wider flex items-center gap-2">
          <Wrench className="w-4 h-4" /> Korekty Mroźni Centralnej
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          Ręczna korekta stanów (pełne/resztki), pełna inwentaryzacja oraz historia korekt.
        </p>
      </CardHeader>
      <CardContent className="p-3 md:p-6 pt-2">
        <Tabs defaultValue="quick">
          <TabsList className="grid grid-cols-3 w-full max-w-2xl">
            {/* W-88 (#221): ikony ozdobne zakładek tylko od 640 px; na telefonie miejsce na cały napis. */}
            <TabsTrigger value="quick"><Wrench className="hidden sm:block w-3.5 h-3.5 mr-1.5 shrink-0" aria-hidden="true" />Szybka korekta</TabsTrigger>
            <TabsTrigger value="bulk"><ClipboardList className="hidden sm:block w-3.5 h-3.5 mr-1.5 shrink-0" aria-hidden="true" />Inwentaryzacja</TabsTrigger>
            <TabsTrigger value="history"><History className="hidden sm:block w-3.5 h-3.5 mr-1.5 shrink-0" aria-hidden="true" />Historia</TabsTrigger>
          </TabsList>
          <TabsContent value="quick" className="mt-4"><QuickAdjust /></TabsContent>
          <TabsContent value="bulk" className="mt-4"><BulkAdjust /></TabsContent>
          <TabsContent value="history" className="mt-4"><AdjustmentHistory /></TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

// ===================== TAB 1: SZYBKA KOREKTA =====================
function QuickAdjust() {
  const { toast } = useToast();
  const { data: rows = [], isLoading } = useAdminFreezerData();
  const adjust = useFreezerAdjust();

  const [flavorId, setFlavorId] = useState('');
  const [batchType, setBatchType] = useState<'full' | 'leftover'>('full');
  const [mode, setMode] = useState<'set' | 'delta'>('set');
  const [value, setValue] = useState<number>(0);
  const [reason, setReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [forceConflict, setForceConflict] = useState(false);

  const flavor = rows.find(r => r.flavorId === flavorId);
  const currentQty = batchType === 'full' ? (flavor?.fullQty ?? 0) : (flavor?.leftoverQty ?? 0);
  const newQty = mode === 'set' ? value : currentQty + value;
  const diff = newQty - currentQty;
  const reservedQty = flavor?.reservedQty ?? 0;
  const conflictsWithB2B = batchType === 'full' && newQty < reservedQty;

  const canSubmit = flavorId && reason.trim().length >= 3 && newQty >= 0 && diff !== 0;

  const handleConfirm = () => {
    if (!canSubmit) return;
    if (conflictsWithB2B && !forceConflict) {
      toast({ title: 'Konflikt z rezerwacjami B2B', description: `Stan ${newQty} < zarezerwowane ${reservedQty}. Zaznacz "Wymuś" aby kontynuować.`, variant: 'destructive' });
      return;
    }
    adjust.mutate(
      { flavorId, batchType, mode, value, reason, force: forceConflict },
      {
        onSuccess: (res) => {
          toast({
            title: 'Korekta zapisana',
            description: `${flavor?.flavorName} (${batchType === 'full' ? 'PEŁNE' : 'RESZTKI'}): ${res.old_qty} → ${res.new_qty}`,
          });
          setConfirmOpen(false);
          setValue(0);
          setReason('');
          setForceConflict(false);
        },
        onError: (e: any) => {
          const msg = e?.message ?? 'Błąd zapisu';
          if (msg.includes('BELOW_RESERVED')) {
            toast({ title: 'Stan poniżej rezerwacji B2B', description: msg, variant: 'destructive' });
          } else {
            toast({ title: 'Błąd', description: msg, variant: 'destructive' });
          }
        },
      },
    );
  };

  if (isLoading) return <Skeleton className="h-64 rounded-xl" />;

  return (
    <div className="grid md:grid-cols-2 gap-6 max-w-4xl">
      <div className="space-y-4">
        <div>
          <Label>Smak</Label>
          <Select value={flavorId} onValueChange={setFlavorId}>
            <SelectTrigger><SelectValue placeholder="Wybierz smak" /></SelectTrigger>
            <SelectContent>
              {rows.map(r => (
                <SelectItem key={r.flavorId} value={r.flavorId}>
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full border" style={{ background: r.flavorColor }} />
                    {r.flavorName}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="block mb-2">Typ partii</Label>
          <RadioGroup value={batchType} onValueChange={v => setBatchType(v as any)} className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <RadioGroupItem value="full" id="bt-full" /> <span className="text-sm font-medium">PEŁNE</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <RadioGroupItem value="leftover" id="bt-left" /> <span className="text-sm font-medium">RESZTKI</span>
            </label>
          </RadioGroup>
        </div>

        <div>
          <Label className="block mb-2">Tryb</Label>
          <RadioGroup value={mode} onValueChange={v => { setMode(v as any); setValue(0); }} className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <RadioGroupItem value="set" id="m-set" /> <span className="text-sm">SET (nowa wartość)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <RadioGroupItem value="delta" id="m-delta" /> <span className="text-sm">DELTA ±</span>
            </label>
          </RadioGroup>
        </div>

        <div>
          <Label>{mode === 'set' ? 'Nowa wartość (szt)' : 'Zmiana (+/− szt)'}</Label>
          <Input
            type="number"
            value={value}
            min={mode === 'set' ? 0 : undefined}
            onChange={e => setValue(Number(e.target.value))}
          />
        </div>

        <div>
          <Label>Powód korekty <span className="text-destructive">*</span></Label>
          <Textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="np. inwentaryzacja, zwrot z punktu, błąd liczenia…"
            minLength={3}
          />
          <p className="text-xs text-muted-foreground mt-1">Minimum 3 znaki. Powód zapisywany w dzienniku operacji.</p>
        </div>
      </div>

      <div className="space-y-3">
        <Card className="bg-muted/30">
          <CardContent className="p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Podgląd zmiany</p>
            {flavor ? (
              <>
                <p className="text-sm font-medium mb-2">{flavor.flavorName} — {batchType === 'full' ? 'PEŁNE' : 'RESZTKI'}</p>
                <div className="flex items-center gap-3 text-2xl font-black">
                  <span className="text-muted-foreground">{currentQty}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className={newQty < 0 ? 'text-destructive' : 'text-foreground'}>{newQty}</span>
                  <Badge className={diff > 0 ? 'bg-emerald-500' : diff < 0 ? 'bg-orange-500' : 'bg-muted'}>
                    {diff > 0 ? '+' : ''}{diff}
                  </Badge>
                </div>
                {batchType === 'full' && (
                  <p className="text-xs mt-3">
                    Rezerwacje B2B: <span className="font-bold">{reservedQty}</span>
                    {conflictsWithB2B && (
                      <span className="text-destructive ml-2 inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Konflikt!
                      </span>
                    )}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Wybierz smak aby zobaczyć podgląd.</p>
            )}
          </CardContent>
        </Card>

        <Button
          onClick={() => setConfirmOpen(true)}
          disabled={!canSubmit || adjust.isPending}
          className="w-full"
          size="lg"
        >
          Zapisz korektę
        </Button>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Potwierdź korektę</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <div><strong>{flavor?.flavorName}</strong> ({batchType === 'full' ? 'PEŁNE' : 'RESZTKI'})</div>
                <div className="text-base">Było <strong>{currentQty}</strong> → będzie <strong>{newQty}</strong> (Δ {diff > 0 ? '+' : ''}{diff})</div>
                <div className="text-sm">Powód: <em>{reason}</em></div>
                {conflictsWithB2B && (
                  <div className="bg-destructive/10 border border-destructive/40 rounded p-3 mt-2">
                    <p className="text-sm font-bold text-destructive flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" /> Konflikt z rezerwacjami B2B
                    </p>
                    <p className="text-xs mt-1">Aktywne rezerwacje: {reservedQty}, nowy stan: {newQty}.</p>
                    <label className="flex items-center gap-2 mt-2 cursor-pointer">
                      <Checkbox checked={forceConflict} onCheckedChange={c => setForceConflict(!!c)} />
                      <span className="text-sm">Wymuś mimo konfliktu (powstanie alert ostrzegawczy)</span>
                    </label>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Anuluj</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm} disabled={conflictsWithB2B && !forceConflict}>
              Zatwierdź
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ===================== TAB 2: PEŁNA INWENTARYZACJA =====================
type EditState = Record<string, { full?: number; leftover?: number }>;

function BulkAdjust() {
  const { toast } = useToast();
  const { data: rows = [], isLoading } = useAdminFreezerData();
  const bulk = useFreezerBulkAdjust();

  const [search, setSearch] = useState('');
  const [edits, setEdits] = useState<EditState>({});
  const [reason, setReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [force, setForce] = useState(false);

  const filtered = useMemo(
    () => rows.filter(r => r.flavorName.toLowerCase().includes(search.toLowerCase())),
    [rows, search],
  );

  const changes: BulkAdjustItem[] = useMemo(() => {
    const out: BulkAdjustItem[] = [];
    rows.forEach(r => {
      const ed = edits[r.flavorId];
      if (!ed) return;
      if (ed.full !== undefined && ed.full !== r.fullQty) {
        out.push({ flavor_id: r.flavorId, batch_type: 'full', new_qty: Math.max(0, ed.full) });
      }
      if (ed.leftover !== undefined && ed.leftover !== r.leftoverQty) {
        out.push({ flavor_id: r.flavorId, batch_type: 'leftover', new_qty: Math.max(0, ed.leftover) });
      }
    });
    return out;
  }, [edits, rows]);

  const conflicts = useMemo(
    () =>
      changes
        .filter(c => c.batch_type === 'full')
        .map(c => {
          const r = rows.find(x => x.flavorId === c.flavor_id);
          return r && c.new_qty < r.reservedQty
            ? { name: r.flavorName, reserved: r.reservedQty, newQty: c.new_qty }
            : null;
        })
        .filter(Boolean) as Array<{ name: string; reserved: number; newQty: number }>,
    [changes, rows],
  );

  const handleSubmit = () => {
    if (reason.trim().length < 3) {
      toast({ title: 'Powód wymagany', description: 'Min 3 znaki.', variant: 'destructive' });
      return;
    }
    if (changes.length === 0) {
      toast({ title: 'Brak zmian', description: 'Nie wprowadzono żadnych korekt.' });
      return;
    }
    if (conflicts.length > 0 && !force) {
      toast({ title: 'Konflikty z B2B', description: `${conflicts.length} smaków poniżej rezerwacji. Zaznacz "Wymuś".`, variant: 'destructive' });
      return;
    }
    bulk.mutate(
      { items: changes, reason, force },
      {
        onSuccess: (res) => {
          toast({ title: 'Inwentaryzacja zapisana', description: `Zastosowano ${res.applied} korekt.` });
          setConfirmOpen(false);
          setEdits({});
          setReason('');
          setForce(false);
        },
        onError: (e: any) => {
          toast({ title: 'Błąd inwentaryzacji', description: e?.message ?? 'Nieznany błąd', variant: 'destructive' });
        },
      },
    );
  };

  if (isLoading) return <Skeleton className="h-96 rounded-xl" />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3 md:items-end">
        <div className="flex-1 max-w-sm">
          <Label>Szukaj smaku</Label>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="np. wanilia" className="pl-8" />
          </div>
        </div>
        <div className="flex-1">
          <Label>Powód inwentaryzacji <span className="text-destructive">*</span></Label>
          <Input value={reason} onChange={e => setReason(e.target.value)} placeholder="np. Inwentaryzacja miesięczna 04/2026" />
        </div>
      </div>

      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Smak</TableHead>
              <TableHead className="text-right">PEŁNE (akt.)</TableHead>
              <TableHead className="w-32">Nowe PEŁNE</TableHead>
              <TableHead className="text-right">RESZTKI (akt.)</TableHead>
              <TableHead className="w-32">Nowe RESZTKI</TableHead>
              <TableHead className="text-right">Rez. B2B</TableHead>
              <TableHead className="text-center">Δ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(r => {
              const ed = edits[r.flavorId] ?? {};
              const newFull = ed.full ?? r.fullQty;
              const newLeft = ed.leftover ?? r.leftoverQty;
              const diffF = newFull - r.fullQty;
              const diffL = newLeft - r.leftoverQty;
              const conflict = newFull < r.reservedQty;
              return (
                <TableRow key={r.flavorId} className={conflict ? 'bg-destructive/5' : undefined}>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full border" style={{ background: r.flavorColor }} />
                      {r.flavorName}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{r.fullQty}</TableCell>
                  <TableCell>
                    <Input
                      type="number" min={0}
                      value={ed.full ?? r.fullQty}
                      onChange={e => setEdits(s => ({ ...s, [r.flavorId]: { ...s[r.flavorId], full: Number(e.target.value) } }))}
                      className={conflict ? 'border-destructive' : ''}
                    />
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{r.leftoverQty}</TableCell>
                  <TableCell>
                    <Input
                      type="number" min={0}
                      value={ed.leftover ?? r.leftoverQty}
                      onChange={e => setEdits(s => ({ ...s, [r.flavorId]: { ...s[r.flavorId], leftover: Number(e.target.value) } }))}
                    />
                  </TableCell>
                  <TableCell className="text-right text-xs">{r.reservedQty}</TableCell>
                  <TableCell className="text-center text-xs font-mono">
                    {diffF !== 0 && <Badge variant="outline" className="mr-1">{diffF > 0 ? '+' : ''}{diffF}F</Badge>}
                    {diffL !== 0 && <Badge variant="outline">{diffL > 0 ? '+' : ''}{diffL}L</Badge>}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="sticky bottom-0 bg-background border-t pt-3 flex items-center justify-between gap-3">
        <div className="text-sm">
          <span className="font-bold">{changes.length}</span> zmienionych pozycji
          {conflicts.length > 0 && (
            <Badge variant="destructive" className="ml-2">{conflicts.length} konfliktów B2B</Badge>
          )}
        </div>
        <Button onClick={() => setConfirmOpen(true)} disabled={changes.length === 0 || bulk.isPending} size="lg">
          Zatwierdź inwentaryzację
        </Button>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Potwierdź inwentaryzację</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>Zostanie zastosowanych <strong>{changes.length}</strong> korekt.</p>
                <p className="text-sm">Powód: <em>{reason}</em></p>
                {conflicts.length > 0 && (
                  <div className="bg-destructive/10 border border-destructive/40 rounded p-3">
                    <p className="text-sm font-bold text-destructive flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" /> {conflicts.length} smaków poniżej rezerwacji B2B:
                    </p>
                    <ul className="text-xs mt-2 space-y-1 max-h-32 overflow-y-auto">
                      {conflicts.map(c => (
                        <li key={c.name}>• {c.name}: rez. {c.reserved}, nowy stan {c.newQty}</li>
                      ))}
                    </ul>
                    <label className="flex items-center gap-2 mt-2 cursor-pointer">
                      <Checkbox checked={force} onCheckedChange={c => setForce(!!c)} />
                      <span className="text-sm">Wymuś mimo konfliktów</span>
                    </label>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Anuluj</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmit} disabled={conflicts.length > 0 && !force}>
              Zatwierdź
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ===================== TAB 3: HISTORIA KOREKT =====================
function AdjustmentHistory() {
  const { data: entries = [], isLoading } = useAdminLedger({ type: 'correction' });
  if (isLoading) return <Skeleton className="h-64 rounded-xl" />;

  return (
    <div className="border rounded-lg overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Data</TableHead>
            <TableHead>Użytkownik</TableHead>
            <TableHead>Smak</TableHead>
            <TableHead>Partia</TableHead>
            <TableHead className="text-right">Ilość</TableHead>
            <TableHead>Kierunek</TableHead>
            <TableHead>Powód</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground py-8">Brak korekt w historii</TableCell>
            </TableRow>
          ) : (
            entries.map(e => (
              <TableRow key={e.id}>
                <TableCell className="text-xs">{format(new Date(e.createdAt), 'dd MMM HH:mm', { locale: pl })}</TableCell>
                <TableCell className="text-sm">{e.userName}</TableCell>
                <TableCell className="font-medium text-sm">{e.flavorName}</TableCell>
                <TableCell className="font-mono text-xs">{e.batchNumber}</TableCell>
                <TableCell className="text-right font-bold">
                  {e.fromLocation && !e.toLocation ? '−' : '+'}{e.quantity}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {e.fromLocation && !e.toLocation ? `z: ${e.fromLocation}` :
                   e.toLocation && !e.fromLocation ? `do: ${e.toLocation}` : '—'}
                </TableCell>
                <TableCell className="text-xs italic max-w-xs truncate" title={e.notes ?? ''}>
                  {e.notes?.replace(/^ADJ:\s*/, '').replace(/^INV\[[a-f0-9-]+\]\s*/, '⊕ ') ?? '—'}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
