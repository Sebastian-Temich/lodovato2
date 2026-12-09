import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Save, Loader2, Trash2 } from 'lucide-react';
import { useFlavors } from '@/hooks/useFlavors';
import { useDryProducts } from '@/hooks/useDryStorage';
import { useToast } from '@/hooks/use-toast';

// ---- Hooks ----

function usePOSLocations() {
  return useQuery({
    queryKey: ['admin-pos-locations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pos_locations')
        .select('id, name, type, has_display_case, has_pos_freezer, display_capacity, freezer_capacity')
        .eq('type', 'pos')
        .order('name');
      if (error) throw error;
      return data as { id: string; name: string; type: string; has_display_case: boolean; has_pos_freezer: boolean; display_capacity: number; freezer_capacity: number }[];
    },
  });
}

function useUpdatePOSLocationFlags() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, has_display_case, has_pos_freezer }: { id: string; has_display_case: boolean; has_pos_freezer: boolean }) => {
      const { error } = await supabase.from('pos_locations').update({ has_display_case, has_pos_freezer }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-pos-locations'] }),
  });
}

function useUpdatePOSCapacity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, display_capacity, freezer_capacity }: { id: string; display_capacity: number; freezer_capacity: number }) => {
      const { error } = await supabase
        .from('pos_locations')
        .update({ display_capacity, freezer_capacity })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['admin-pos-locations'] });
      qc.invalidateQueries({ queryKey: ['pos-location-summary', vars.id] });
    },
  });
}

function useIceClassicsAdmin() {
  return useQuery({
    queryKey: ['ice-classics-admin'],
    queryFn: async () => {
      const { data, error } = await supabase.from('ice_classics').select('id, flavor_id, classic_type');
      if (error) throw error;
      return data;
    },
  });
}

function useUpsertIceClassic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ flavorId, classicType }: { flavorId: string; classicType: string }) => {
      // Delete existing mapping for this flavor
      await supabase.from('ice_classics').delete().eq('flavor_id', flavorId);
      // Insert new
      const { error } = await supabase.from('ice_classics').insert({ flavor_id: flavorId, classic_type: classicType as any });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ice-classics-admin'] }),
  });
}

function useDeleteIceClassic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (flavorId: string) => {
      const { error } = await supabase.from('ice_classics').delete().eq('flavor_id', flavorId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ice-classics-admin'] }),
  });
}

function useOptimalLevels(table: string, posId: string | undefined) {
  return useQuery({
    queryKey: [table, posId],
    queryFn: async () => {
      const { data, error } = await supabase.from(table as any).select('*').eq('pos_id', posId!);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!posId,
  });
}

function useUpsertOptimalLevel(table: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ posId, key, keyCol, value }: { posId: string; key: string; keyCol: string; value: number }) => {
      // Try update first
      const { data: existing } = await supabase.from(table as any).select('id').eq('pos_id', posId).eq(keyCol, key).maybeSingle();
      if (existing) {
        const { error } = await supabase.from(table as any).update({ optimal_qty: value }).eq('id', (existing as any).id);
        if (error) throw error;
      } else {
        const insertData: any = { pos_id: posId, optimal_qty: value, [keyCol]: key };
        const { error } = await supabase.from(table as any).insert(insertData);
        if (error) throw error;
      }
    },
    onSuccess: (_, vars) => qc.invalidateQueries({ queryKey: [table, vars.posId] }),
  });
}

// ---- Component ----

/**
 * Pole pojemności punktu (W-74): pokazuje zapisaną wartość, zapisuje przy wyjściu z pola tylko zmienioną
 * wartość (K3), po nieudanym zapisie wraca do zapisanej; etykieta powiązana z polem (K4).
 */
function PolePojemnosci({
  id,
  etykieta,
  zapisana,
  onZapisz,
}: {
  id: string;
  etykieta: string;
  zapisana: number;
  onZapisz: (wartosc: number, onBlad: () => void) => void;
}) {
  const [wartosc, ustawWartosc] = useState(String(zapisana));
  useEffect(() => ustawWartosc(String(zapisana)), [zapisana]);

  return (
    <div>
      <Label htmlFor={id} className="text-xs">{etykieta}</Label>
      <Input
        id={id}
        type="number"
        min={0}
        value={wartosc}
        onChange={(e) => ustawWartosc(e.target.value)}
        onBlur={() => {
          const v = Math.max(0, parseInt(wartosc) || 0);
          if (v === zapisana) {
            ustawWartosc(String(zapisana));
            return;
          }
          onZapisz(v, () => ustawWartosc(String(zapisana)));
        }}
      />
    </div>
  );
}

export function POSConfigPanel() {
  const { toast } = useToast();
  const { data: locations = [], isLoading: locsLoading } = usePOSLocations();
  const { data: flavors = [] } = useFlavors();
  const { data: dryProducts = [] } = useDryProducts();
  const { data: iceClassics = [] } = useIceClassicsAdmin();
  const updateFlags = useUpdatePOSLocationFlags();
  const updateCapacity = useUpdatePOSCapacity();
  const upsertClassic = useUpsertIceClassic();
  const deleteClassic = useDeleteIceClassic();

  const [selectedPosId, setSelectedPosId] = useState<string>('');
  const selectedLoc = locations.find((l) => l.id === selectedPosId);

  const { data: catLevels = [] } = useOptimalLevels('pos_ice_optimal_levels', selectedPosId || undefined);
  const { data: classicLevels = [] } = useOptimalLevels('pos_classic_optimal_levels', selectedPosId || undefined);
  const { data: dryLevels = [] } = useOptimalLevels('pos_dry_optimal_levels', selectedPosId || undefined);
  const upsertCatLevel = useUpsertOptimalLevel('pos_ice_optimal_levels');
  const upsertClassicLevel = useUpsertOptimalLevel('pos_classic_optimal_levels');
  const upsertDryLevel = useUpsertOptimalLevel('pos_dry_optimal_levels');

  // Get unique categories from flavors
  const categories = [...new Set(flavors.map((f) => f.category))].sort();
  const classicTypes = ['cream', 'chocolate', 'strawberry'];
  const classicLabels: Record<string, string> = { cream: 'Śmietanka', chocolate: 'Czekolada', strawberry: 'Truskawka' };

  useEffect(() => {
    if (locations.length > 0 && !selectedPosId) {
      setSelectedPosId(locations[0].id);
    }
  }, [locations, selectedPosId]);

  const handleToggleFlag = async (flag: 'has_display_case' | 'has_pos_freezer', value: boolean) => {
    if (!selectedLoc) return;
    try {
      await updateFlags.mutateAsync({
        id: selectedLoc.id,
        has_display_case: flag === 'has_display_case' ? value : selectedLoc.has_display_case,
        has_pos_freezer: flag === 'has_pos_freezer' ? value : selectedLoc.has_pos_freezer,
      });
      toast({ title: 'Zapisano' });
    } catch (e: any) {
      toast({ title: 'Błąd', description: e.message, variant: 'destructive' });
    }
  };

  // W-74/K2: zapis tylko dla wybranego punktu; drugie pole z wartości zapisanej w bazie.
  const zapiszPojemnosc = (
    zmiana: { display_capacity: number } | { freezer_capacity: number },
    onBlad: () => void,
  ) => {
    if (!selectedLoc) return;
    updateCapacity.mutate(
      {
        id: selectedLoc.id,
        display_capacity: selectedLoc.display_capacity ?? 0,
        freezer_capacity: selectedLoc.freezer_capacity ?? 0,
        ...zmiana,
      },
      {
        onSuccess: () => toast({ title: 'Zapisano pojemność' }),
        onError: (er: Error) => {
          onBlad();
          toast({ title: 'Błąd', description: er.message, variant: 'destructive' });
        },
      },
    );
  };

  const handleSaveOptimal = async (table: string, keyCol: string, key: string, value: string, upsertFn: typeof upsertCatLevel) => {
    const num = parseInt(value);
    if (isNaN(num) || num < 0) return;
    try {
      await upsertFn.mutateAsync({ posId: selectedPosId, key, keyCol, value: num });
      toast({ title: 'Zapisano' });
    } catch (e: any) {
      toast({ title: 'Błąd', description: e.message, variant: 'destructive' });
    }
  };

  if (locsLoading) return <Skeleton className="h-96 rounded-xl" />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-black text-brand-black uppercase mb-1">Konfiguracja POS</h2>
        <p className="text-sm text-muted-foreground">Ustaw parametry punktów sprzedaży: witryna/szafa, optimal levels lodów, klasyków i produktów suchych.</p>
      </div>

      {/* Location selector */}
      <Select value={selectedPosId} onValueChange={setSelectedPosId}>
        <SelectTrigger className="max-w-xs" aria-label="Punkt POS">
          <SelectValue placeholder="Wybierz punkt POS" />
        </SelectTrigger>
        <SelectContent>
          {locations.map((l) => (
            <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {selectedLoc && (
        <Tabs defaultValue="capacity" className="space-y-4">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="capacity">Pojemność</TabsTrigger>
            <TabsTrigger value="classics">Klasyki</TabsTrigger>
            <TabsTrigger value="categories">Kategorie</TabsTrigger>
            <TabsTrigger value="classic_levels">Opt. klasyków</TabsTrigger>
            <TabsTrigger value="dry_levels">Opt. suche</TabsTrigger>
          </TabsList>

          <TabsContent value="capacity">
            <Card>
              <CardHeader><CardTitle className="text-sm">Pojemność punktu — {selectedLoc.name}</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Liczba miejsc na kuwety w witrynie i w szafie. Suma = pojemność całkowita punktu (używana do obliczania zajętości i wolnych miejsc).
                </p>
                {/* W-74: pola pokazują zapisane wartości wybranego punktu (key: nowy stan przy zmianie punktu). */}
                <div key={selectedLoc.id} className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
                  <PolePojemnosci
                    id="pojemnosc-witryna"
                    etykieta="Witryna (miejsca)"
                    zapisana={selectedLoc.display_capacity ?? 0}
                    onZapisz={(v, onBlad) => zapiszPojemnosc({ display_capacity: v }, onBlad)}
                  />
                  <PolePojemnosci
                    id="pojemnosc-szafa"
                    etykieta="Szafa (miejsca)"
                    zapisana={selectedLoc.freezer_capacity ?? 0}
                    onZapisz={(v, onBlad) => zapiszPojemnosc({ freezer_capacity: v }, onBlad)}
                  />
                </div>
                <p className="text-xs font-bold">
                  Razem: {(selectedLoc.display_capacity ?? 0) + (selectedLoc.freezer_capacity ?? 0)} miejsc
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Classics mapping tab */}
          <TabsContent value="classics">
            <Card>
              <CardHeader><CardTitle className="text-sm">Mapowanie smaków na klasyki</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {classicTypes.map((ct) => {
                  const mapped = iceClassics.filter((ic) => ic.classic_type === ct);
                  const mappedFlavorIds = mapped.map((m) => m.flavor_id);
                  return (
                    <div key={ct} className="border rounded-lg p-3">
                      <p className="font-bold text-sm mb-2">{classicLabels[ct]}</p>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {mapped.map((m) => {
                          const fl = flavors.find((f) => f.id === m.flavor_id);
                          return (
                            <Badge key={m.flavor_id} variant="secondary" className="gap-1">
                              {fl?.name || '—'}
                              <button
                                onClick={() => deleteClassic.mutate(m.flavor_id)}
                                className="ml-1 hover:text-destructive"
                                aria-label={`Usuń ${fl?.name || '—'} z klasyku ${classicLabels[ct]}`}
                              >
                                <Trash2 aria-hidden="true" className="w-3 h-3" />
                              </button>
                            </Badge>
                          );
                        })}
                      </div>
                      <Select onValueChange={(fid) => upsertClassic.mutate({ flavorId: fid, classicType: ct })}>
                        <SelectTrigger className="w-48" aria-label={`Dodaj smak do klasyku ${classicLabels[ct]}`}>
                          <SelectValue placeholder="Dodaj smak..." />
                        </SelectTrigger>
                        <SelectContent>
                          {flavors
                            .filter((f) => !iceClassics.some((ic) => ic.flavor_id === f.id))
                            .map((f) => (
                              <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Category optimal levels tab */}
          <TabsContent value="categories">
            <Card>
              <CardHeader><CardTitle className="text-sm">Optimal levels per kategoria — {selectedLoc.name}</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {categories.map((cat) => {
                  const existing = catLevels.find((l: any) => l.category === cat);
                  return (
                    <div key={cat} className="flex items-center gap-3">
                      <span className="font-medium text-sm w-40">{cat}</span>
                      <Input
                        type="number"
                        min={0}
                        className="w-24"
                        aria-label={`Poziom optymalny: ${cat}`}
                        defaultValue={existing?.optimal_qty ?? 0}
                        onBlur={(e) => handleSaveOptimal('pos_ice_optimal_levels', 'category', cat, e.target.value, upsertCatLevel)}
                      />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Classic optimal levels tab */}
          <TabsContent value="classic_levels">
            <Card>
              <CardHeader><CardTitle className="text-sm">Optimal levels klasyków — {selectedLoc.name}</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {classicTypes.map((ct) => {
                  const existing = classicLevels.find((l: any) => l.classic_type === ct);
                  return (
                    <div key={ct} className="flex items-center gap-3">
                      <span className="font-medium text-sm w-40">{classicLabels[ct]}</span>
                      <Input
                        type="number"
                        min={0}
                        className="w-24"
                        aria-label={`Poziom optymalny: ${classicLabels[ct]}`}
                        defaultValue={existing?.optimal_qty ?? 0}
                        onBlur={(e) => handleSaveOptimal('pos_classic_optimal_levels', 'classic_type', ct, e.target.value, upsertClassicLevel)}
                      />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Dry optimal levels tab */}
          <TabsContent value="dry_levels">
            <Card>
              <CardHeader><CardTitle className="text-sm">Optimal levels produktów suchych — {selectedLoc.name}</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {dryProducts.map((dp) => {
                  const existing = dryLevels.find((l: any) => l.dry_product_id === dp.id);
                  return (
                    <div key={dp.id} className="flex items-center gap-3">
                      <span className="font-medium text-sm w-40">{dp.name}</span>
                      <Input
                        type="number"
                        min={0}
                        className="w-24"
                        aria-label={`Poziom optymalny: ${dp.name}`}
                        defaultValue={existing?.optimal_qty ?? dp.optimal_qty}
                        onBlur={(e) => handleSaveOptimal('pos_dry_optimal_levels', 'dry_product_id', dp.id, e.target.value, upsertDryLevel)}
                      />
                      <span className="text-xs text-muted-foreground">glob: {dp.optimal_qty}</span>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
