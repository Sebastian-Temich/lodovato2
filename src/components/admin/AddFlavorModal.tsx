import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FlavorProduct } from '@/types/admin';
import { useToast } from '@/hooks/use-toast';
import { UseMutationResult } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useAdminFlavors } from '@/hooks/useAdmin';

interface AddFlavorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: UseMutationResult<void, Error, Omit<FlavorProduct, 'id'>>;
}

import { FLAVOR_CATEGORIES, CATEGORY_COLOR_MAP } from '@/constants/flavors';

export function AddFlavorModal({ open, onOpenChange, onAdd }: AddFlavorModalProps) {
  const { toast } = useToast();
  const { data: existingFlavors = [] } = useAdminFlavors();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('50');
  const [isB2BAvailable, setIsB2BAvailable] = useState(true);
  const [defaultNetWeight, setDefaultNetWeight] = useState('');
  const [isReturnablePackaging, setIsReturnablePackaging] = useState(false);

  const color = category ? CATEGORY_COLOR_MAP[category] || '#FEF3C7' : '#FEF3C7';

  const handleSubmit = async () => {
    if (!name.trim() || !category) {
      toast({
        title: 'Uzupełnij dane',
        description: 'Nazwa i kategoria są wymagane',
        variant: 'destructive',
      });
      return;
    }

    if (existingFlavors.some(f => f.name.toLowerCase() === name.trim().toLowerCase())) {
      toast({
        title: 'Smak już istnieje',
        description: 'Smak o tej nazwie znajduje się już w katalogu',
        variant: 'destructive',
      });
      return;
    }

    try {
      await onAdd.mutateAsync({
        name: name.trim(),
        category,
        color,
        price: parseInt(price, 10) || 50,
        isActive: true,
        isB2BAvailable,
        defaultNetWeight: defaultNetWeight ? parseFloat(defaultNetWeight) : null,
        isReturnablePackaging,
      });

      toast({
        title: 'Smak dodany!',
        description: `${name} został dodany do słownika`,
      });

      setName('');
      setCategory('');
      setPrice('50');
      setIsB2BAvailable(true);
      setDefaultNetWeight('');
      setIsReturnablePackaging(false);
      onOpenChange(false);
    } catch (err: any) {
      toast({
        title: 'Błąd',
        description: err?.message || 'Nie udało się dodać smaku. Spróbuj ponownie.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-black text-xl uppercase tracking-wide">
            Nowy Smak
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nazwa smaku</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="np. Marakuja"
            />
          </div>

          <div className="space-y-2">
            <Label>Kategoria</Label>
            <div className="flex items-center gap-2">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Wybierz kategorię" />
                </SelectTrigger>
                <SelectContent>
                  {FLAVOR_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {category && (
                <div
                  className="w-10 h-10 rounded-lg border-2 border-border shrink-0"
                  style={{ backgroundColor: color }}
                  title={`Kolor: ${category}`}
                />
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="price">Cena (PLN)</Label>
            <Input
              id="price"
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              min={1}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="netWeight">Domyślna waga netto (kg)</Label>
            <Input
              id="netWeight"
              type="number"
              value={defaultNetWeight}
              onChange={(e) => setDefaultNetWeight(e.target.value)}
              placeholder="np. 5.0"
              min={0}
              step={0.1}
            />
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="b2b"
              checked={isB2BAvailable}
              onCheckedChange={(checked) => setIsB2BAvailable(checked as boolean)}
            />
            <Label htmlFor="b2b">Dostępny dla klientów B2B</Label>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="returnable"
              checked={isReturnablePackaging}
              onCheckedChange={(checked) => setIsReturnablePackaging(checked as boolean)}
            />
            <Label htmlFor="returnable">Opakowanie zwrotne</Label>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
            ANULUJ
          </Button>
          <Button
            variant="brand"
            className="flex-1"
            onClick={handleSubmit}
            disabled={onAdd.isPending}
          >
            {onAdd.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : null}
            DODAJ SMAK
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
