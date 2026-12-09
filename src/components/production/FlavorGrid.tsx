import { useMemo, useState } from 'react';
import { IceCream, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useFlavors, Flavor } from '@/hooks/useFlavors';
import { FLAVOR_CATEGORIES } from '@/constants/flavors';
import { cn } from '@/lib/utils';
import { czyJasnyKolor } from './wyglad';

// Kafelki smaków Zasilenia w designie v2 (W-66/K3; ProductionV2.jsx: wyszukiwarka, przyciski
// kategorii, Tile). Dane z dzisiejszego useFlavors.

/** Kategorie obecne w danych: najpierw w kolejności katalogu, potem nieznane alfabetycznie. */
function kategorieSmakow(smaki: Flavor[]): string[] {
  const obecne = new Set(smaki.map((s) => s.category).filter(Boolean));
  const znane = FLAVOR_CATEGORIES.filter((k) => obecne.has(k));
  const inne = [...obecne].filter((k) => !FLAVOR_CATEGORIES.includes(k)).sort((a, b) => a.localeCompare(b, 'pl'));
  return [...znane, ...inne];
}

interface FlavorGridProps {
  onFlavorSelect: (flavor: Flavor) => void;
  /** Smak otwarty w panelu rejestracji (obramowany kafelek). */
  wybranyId?: string;
}

export function FlavorGrid({ onFlavorSelect, wybranyId }: FlavorGridProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [kategoria, setKategoria] = useState<string | null>(null);
  const { data: flavors = [], isLoading } = useFlavors();

  const kategorie = useMemo(() => kategorieSmakow(flavors), [flavors]);
  const fraza = searchTerm.toLowerCase();
  const filteredFlavors = flavors.filter(
    (flavor) => (!kategoria || flavor.category === kategoria) && flavor.name.toLowerCase().includes(fraza),
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full rounded-xl" />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-[128px] rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          aria-label="Znajdź smak"
          placeholder="Znajdź smak..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="h-14 rounded-xl border-2 border-border pl-14 text-lg focus:border-brand-black"
        />
      </div>

      <div role="group" aria-label="Kategoria" className="flex flex-wrap gap-2">
        {[null, ...kategorie].map((k) => {
          const aktywna = kategoria === k;
          return (
            <Button
              key={k ?? 'wszystkie'}
              type="button"
              size="sm"
              variant={aktywna ? 'default' : 'outline'}
              aria-pressed={aktywna}
              className="border-2"
              onClick={() => setKategoria(k)}
            >
              {k ?? 'Wszystkie'}
            </Button>
          );
        })}
      </div>

      {filteredFlavors.length > 0 ? (
        <ul aria-label="Smaki" className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {filteredFlavors.map((flavor) => {
            const jasny = czyJasnyKolor(flavor.color);
            const wybrany = flavor.id === wybranyId;
            return (
              <li key={flavor.id} className="flex">
                <button
                  type="button"
                  aria-pressed={wybrany}
                  onClick={() => onFlavorSelect(flavor)}
                  className={cn(
                    'flex min-h-[128px] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 p-4 transition-all',
                    'hover:border-brand-black hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100',
                    wybrany ? 'border-brand-black ring-2 ring-brand-black' : 'border-border',
                  )}
                  style={{ backgroundColor: flavor.color }}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-12 w-12 items-center justify-center rounded-full',
                      jasny ? 'bg-brand-black/10' : 'bg-white/20',
                    )}
                  >
                    <IceCream className={cn('h-7 w-7', jasny ? 'text-brand-black' : 'text-white')} />
                  </span>
                  <span
                    className={cn(
                      'text-center text-[15px] font-black uppercase tracking-wide',
                      jasny ? 'text-brand-black' : 'text-white',
                    )}
                  >
                    {flavor.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="py-12 text-center text-muted-foreground">
          <p className="text-lg">Nie znaleziono smaku "{searchTerm}"</p>
        </div>
      )}
    </div>
  );
}
