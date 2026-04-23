import { useState } from 'react';
import { Search } from 'lucide-react';
import { IceCream } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useFlavors, Flavor } from '@/hooks/useFlavors';

interface FlavorGridProps {
  onFlavorSelect: (flavor: Flavor) => void;
}

export function FlavorGrid({ onFlavorSelect }: FlavorGridProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const { data: flavors = [], isLoading } = useFlavors();

  const filteredFlavors = flavors.filter(flavor =>
    flavor.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isLight = (color: string) => ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5'].includes(color);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-full rounded-xl" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-[140px] rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-6 h-6 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Znajdź smak..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-14 h-14 text-lg border-2 border-border focus:border-brand-black rounded-xl"
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredFlavors.map((flavor) => {
          const light = isLight(flavor.color);
          
          return (
            <Card
              key={flavor.id}
              onClick={() => onFlavorSelect(flavor)}
              className="cursor-pointer border-2 hover:border-brand-black transition-all hover:shadow-lg active:scale-95 min-h-[140px]"
              style={{ backgroundColor: flavor.color }}
            >
              <CardContent className="p-6 flex flex-col items-center justify-center h-full gap-3">
                <div 
                  className={`w-14 h-14 rounded-full flex items-center justify-center ${
                    light ? 'bg-brand-black/10' : 'bg-white/20'
                  }`}
                >
                  <IceCream 
                    className={`w-8 h-8 ${light ? 'text-brand-black' : 'text-white'}`} 
                  />
                </div>
                <span 
                  className={`text-lg font-black uppercase tracking-wide text-center ${
                    light ? 'text-brand-black' : 'text-white'
                  }`}
                >
                  {flavor.name}
                </span>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredFlavors.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-lg">Nie znaleziono smaku "{searchTerm}"</p>
        </div>
      )}
    </div>
  );
}
