import { useState } from 'react';
import { Plus, IceCream } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAddFlavor } from '@/hooks/useProductionModule';
import { useFlavors } from '@/hooks/useFlavors';
import { toast } from 'sonner';
import { FLAVOR_CATEGORIES, CATEGORY_COLOR_MAP } from '@/constants/flavors';

export function AddFlavorForm() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const addFlavor = useAddFlavor();
  const { data: flavors = [] } = useFlavors();

  const color = category ? CATEGORY_COLOR_MAP[category] || '#FEF3C7' : '#FEF3C7';

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error('Podaj nazwę smaku');
      return;
    }
    if (!category) {
      toast.error('Wybierz kategorię');
      return;
    }
    if (flavors.some(f => f.name.toLowerCase() === name.trim().toLowerCase())) {
      toast.error('Smak o tej nazwie już istnieje');
      return;
    }

    try {
      await addFlavor.mutateAsync({ name: name.trim(), category, color });
      toast.success(`Dodano smak: ${name.trim()}`);
      setName('');
      setCategory('');
    } catch (error: any) {
      toast.error('Błąd dodawania smaku', { description: error.message });
    }
  };

  return (
    <Card className="border-2">
      <CardHeader>
        <CardTitle className="text-lg font-bold uppercase tracking-wider flex items-center gap-2">
          <IceCream className="w-5 h-5" />
          Dodaj Nowy Smak
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Nazwa smaku *
          </label>
          <Input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="np. Pistacja z malinami"
            className="h-14 text-lg border-2 rounded-xl"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Kategoria *
          </label>
          <div className="flex items-center gap-3">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-14 text-lg border-2 rounded-xl flex-1">
                <SelectValue placeholder="Wybierz kategorię" />
              </SelectTrigger>
              <SelectContent>
                {FLAVOR_CATEGORIES.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {category && (
              <div
                className="w-14 h-14 rounded-xl border-2 border-border shrink-0"
                style={{ backgroundColor: color }}
                title={`Kolor: ${category}`}
              />
            )}
          </div>
        </div>

        <Button
          variant="brand"
          size="lg"
          onClick={handleSubmit}
          disabled={addFlavor.isPending}
          className="w-full h-14 text-lg"
        >
          <Plus className="w-6 h-6 mr-2" />
          {addFlavor.isPending ? 'Zapisywanie...' : 'Dodaj Smak'}
        </Button>
      </CardContent>
    </Card>
  );
}
