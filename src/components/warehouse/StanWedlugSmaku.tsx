import { useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import type { StockItem } from '@/hooks/useInventory';
import { getBatchStatus, getHoursSinceProduction } from '@/types/production';
import { cn } from '@/lib/utils';

// Stan mroźni według smaku (W-64/K2; WarehouseV2.jsx StockByFlavor i BatchPill). Dane: partie z
// dzisiejszego useWarehouseStock (bez nowych zapytań), status partii z dzisiejszego getBatchStatus.

type StatusPartii = ReturnType<typeof getBatchStatus>;

export interface PartiaSmaku {
  item: StockItem;
  status: StatusPartii;
  /** Najstarsza gotowa (niedojrzewająca) partia smaku: wydawana pierwsza (FIFO). */
  pierwsza: boolean;
}

export interface GrupaSmaku {
  flavorId: string;
  nazwa: string;
  kolor: string;
  suma: number;
  partie: PartiaSmaku[];
}

const czas = (p: StockItem) => new Date(p.production_date).getTime();

/**
 * Grupy smaków w kolejności alfabetycznej; w grupie najpierw partie gotowe od najstarszej, potem
 * dojrzewające od najstarszej. Partie z ilością 0 pomijane.
 */
function grupujWedlugSmaku(stock: StockItem[]): GrupaSmaku[] {
  const grupy = new Map<string, GrupaSmaku>();
  for (const item of stock) {
    if (Number(item.current_qty) <= 0) continue;
    let g = grupy.get(item.flavor_id);
    if (!g) {
      g = { flavorId: item.flavor_id, nazwa: item.flavor_name, kolor: item.flavor_color, suma: 0, partie: [] };
      grupy.set(item.flavor_id, g);
    }
    g.suma += Number(item.current_qty);
    g.partie.push({ item, status: getBatchStatus(new Date(item.production_date)), pierwsza: false });
  }
  const wynik = [...grupy.values()].sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'));
  for (const g of wynik) {
    const gotowe = g.partie.filter((p) => p.status !== 'ripening').sort((a, b) => czas(a.item) - czas(b.item));
    const dojrzewajace = g.partie.filter((p) => p.status === 'ripening').sort((a, b) => czas(a.item) - czas(b.item));
    if (gotowe[0]) gotowe[0].pierwsza = true;
    g.partie = [...gotowe, ...dojrzewajace];
  }
  return wynik;
}

/** Wiek partii: godziny poniżej doby, potem dni. */
function wiekPartii(productionDate: string): string {
  const godziny = getHoursSinceProduction(productionDate);
  if (godziny === null) return '';
  if (godziny < 24) return `${Math.max(0, Math.floor(godziny))} h`;
  const dni = Math.floor(godziny / 24);
  return dni === 1 ? '1 dzień' : `${dni} dni`;
}

const WYGLAD: Record<StatusPartii, { tlo: string; tekst: string; etykieta: string | null }> = {
  ok: { tlo: 'bg-emerald-100', tekst: 'text-emerald-800', etykieta: null },
  ripening: { tlo: 'bg-amber-100', tekst: 'text-amber-800', etykieta: 'Dojrzewa' },
  stale: { tlo: 'bg-destructive/10', tekst: 'text-destructive', etykieta: 'Zalega' },
};

function Partia({ partia }: { partia: PartiaSmaku }) {
  const { item, status, pierwsza } = partia;
  const w = WYGLAD[status];
  const wiek = wiekPartii(item.production_date);
  return (
    <li
      data-partia={item.batch_number}
      data-status={status}
      className={cn(
        'flex items-center gap-2 rounded-[10px] border-2 px-2.5 py-1.5',
        w.tlo,
        pierwsza ? 'border-brand-black' : 'border-transparent',
      )}
    >
      <span className="font-mono text-xs text-muted-foreground">{item.batch_number}</span>
      <span className="text-sm font-black tabular-nums text-brand-black">{item.current_qty}</span>
      <span className={cn('text-[11px] font-bold uppercase tracking-[.05em]', w.tekst)}>
        {w.etykieta ? `${w.etykieta} · ${wiek}` : wiek}
      </span>
      {pierwsza && <span className="sr-only">wydawaj pierwszą</span>}
    </li>
  );
}

export interface StanWedlugSmakuProps {
  stock: StockItem[];
}

export function StanWedlugSmaku({ stock }: StanWedlugSmakuProps) {
  const [szukaj, ustawSzukaj] = useState('');
  const fraza = szukaj.trim().toLocaleLowerCase('pl');
  const grupy = grupujWedlugSmaku(stock).filter((g) => g.nazwa.toLocaleLowerCase('pl').includes(fraza));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          Partie w kolejności wydawania (FIFO). Obramowana partia idzie pierwsza.
        </p>
        <div className="relative w-full sm:w-64">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Szukaj smaku"
            placeholder="Szukaj smaku..."
            value={szukaj}
            onChange={(e) => ustawSzukaj(e.target.value)}
            className="h-11 border-2 pl-9"
          />
        </div>
      </div>
      {fraza && grupy.length === 0 && (
        // W-75 B10: pusty wynik wyszukiwania (karta W-75, „Stany ekranu”, Pusty).
        <p role="status" className="py-6 text-center text-sm text-muted-foreground">
          Brak smaków pasujących do wyszukiwania.
        </p>
      )}
      <div className="flex flex-col">
        {grupy.map((g, i) => (
          <section
            key={g.flavorId}
            aria-label={g.nazwa}
            className={cn(
              'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 md:grid-cols-[200px_80px_minmax(0,1fr)]',
              i > 0 && 'border-t border-border',
            )}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {/* Kolor smaku z bazy (dowolna wartość), jak w dzisiejszej liście. */}
              <span aria-hidden="true" className="h-7 w-7 flex-shrink-0 rounded-lg" style={{ backgroundColor: g.kolor }} />
              {/* h4 pod tytułem karty „Stan wg smaku” (CardTitle to h3), W-77 pkt 3. */}
              <h4 className="truncate text-sm font-bold text-brand-black">{g.nazwa}</h4>
            </div>
            <span data-testid="suma-smaku" className="text-xl font-black tabular-nums text-brand-black">
              {g.suma} <span className="text-[11px] font-bold text-muted-foreground">szt</span>
            </span>
            <ol className="col-span-2 flex flex-wrap gap-1.5 md:col-span-1">
              {g.partie.map((p) => (
                <Partia key={p.item.batch_id} partia={p} />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
