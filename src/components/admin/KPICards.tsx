import { Package, Wallet, AlertTriangle, Snowflake, ShoppingCart, ClipboardList, Truck, Warehouse, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TytulSekcji, type Ton } from '@/components/uklad';
import { TON_TEKSTU, TON_TLA } from '@/components/uklad/ton';
import { cn } from '@/lib/utils';

// Kafle KPI pulpitu w designie v2 (W-63 Z4; issue #122, T33): te same wartości z useAdminKPIs co
// dziś, w trzech kartach (Mroźnia, Zamówienia i alerty, Sieć POS). Kliknięcie kafla otwiera widok
// z rejestru (klucz `admin.*`), jak dziś zakładkę.

interface KPICardsProps {
  totalStock: number;
  warehouseValue: number;
  alertsCount: number;
  freezerFull?: number;
  freezerLeftover?: number;
  b2bSubmitted?: number;
  b2bAccepted?: number;
  b2bInRoute?: number;
  posActive?: number;
  deliveriesInRoute?: number;
  dryShortages?: number;
  /** Otwiera widok o kluczu z rejestru (np. `admin.mroznia`). */
  onNavigate?: (klucz: string) => void;
  /**
   * Czy widok jest dostępny dla roli (matryca, W-69). Kafel i „Szczegóły” do niedostępnego widoku są
   * nieaktywne i wyszarzone (W-75 B1). Bez funkcji wszystkie widoki dostępne.
   */
  czyDostepny?: (klucz: string) => boolean;
}

interface Kafel {
  label: string;
  value: string;
  icon: LucideIcon;
  /** Wyróżnienie, gdy liczba wymaga uwagi (dziś: tło ikony i kolor wartości). */
  ton?: Ton;
  /** Dopisek pod wartością. */
  podpis?: string;
  widok: string;
}

interface Grupa {
  tytul: string;
  ikona: LucideIcon;
  /** Widok „Szczegóły” karty. */
  szczegoly?: string;
  kafle: Kafel[];
}

function KafelKPI({
  kafel,
  onNavigate,
  aktywny,
}: {
  kafel: Kafel;
  onNavigate?: (klucz: string) => void;
  /** Widok kafla dostępny dla roli (W-75 B1). */
  aktywny: boolean;
}) {
  const Ikona = kafel.icon;
  // Bez onNavigate kafel jest tylko wartością (jak dziś); wyszarzony tylko przy widoku niedostępnym.
  const wylaczony = !!onNavigate && !aktywny;
  return (
    <button
      type="button"
      data-kpi={kafel.label}
      onClick={() => onNavigate?.(kafel.widok)}
      disabled={!onNavigate || !aktywny}
      className={cn(
        'flex min-h-[84px] items-center gap-3 rounded-xl border-2 border-border bg-white p-3 text-left transition-shadow duration-150 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default motion-reduce:transition-none',
        wylaczony && 'disabled:opacity-50 disabled:hover:shadow-none',
      )}
    >
      <span
        aria-hidden="true"
        data-kpi-ikona
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
          kafel.ton ? TON_TLA[kafel.ton] : 'bg-brand-peach',
        )}
      >
        <Ikona className={cn('h-5 w-5', kafel.ton ? TON_TEKSTU[kafel.ton] : 'text-brand-black')} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[10px] font-bold uppercase tracking-[.05em] text-muted-foreground">{kafel.label}</span>
        <span
          data-kpi-wartosc
          className={cn('text-lg font-black tabular-nums', kafel.ton ? TON_TEKSTU[kafel.ton] : 'text-brand-black')}
        >
          {kafel.value}
        </span>
        {kafel.podpis && <span className="text-xs text-muted-foreground">{kafel.podpis}</span>}
      </span>
    </button>
  );
}

export function KPICards({
  totalStock, warehouseValue, alertsCount,
  freezerFull = 0, freezerLeftover = 0,
  b2bSubmitted = 0, b2bAccepted = 0, b2bInRoute = 0,
  posActive = 0, deliveriesInRoute = 0, dryShortages = 0,
  onNavigate,
  czyDostepny = () => true,
}: KPICardsProps) {
  const grupy: Grupa[] = [
    {
      tytul: 'Mroźnia',
      ikona: Snowflake,
      szczegoly: 'admin.mroznia',
      kafle: [
        { label: 'Mroźnia PEŁNE', value: `${freezerFull} szt`, icon: Snowflake, widok: 'admin.mroznia' },
        { label: 'Mroźnia RESZTKI', value: `${freezerLeftover} szt`, icon: Snowflake, widok: 'admin.mroznia' },
        { label: 'Całkowity Stan', value: `${totalStock} szt`, icon: Package, widok: 'admin.stan_globalny' },
        {
          label: 'Wartość Magazynu',
          value: `${warehouseValue.toLocaleString('pl-PL')} PLN`,
          icon: Wallet,
          widok: 'admin.stan_globalny',
        },
      ],
    },
    {
      tytul: 'Zamówienia i alerty',
      ikona: ShoppingCart,
      kafle: [
        {
          label: 'B2B Złożone',
          value: b2bSubmitted.toString(),
          icon: ShoppingCart,
          ton: b2bSubmitted > 0 ? 'amber' : undefined,
          widok: 'admin.zamowienia_b2b',
        },
        {
          label: 'B2B Przyjęte / W trasie',
          value: `${b2bAccepted} / ${b2bInRoute}`,
          icon: ShoppingCart,
          widok: 'admin.zamowienia_b2b',
        },
        {
          label: 'Alerty',
          value: alertsCount.toString(),
          icon: AlertTriangle,
          ton: alertsCount > 0 ? 'red' : undefined,
          podpis: alertsCount === 0 ? 'Brak aktywnych alertów' : undefined,
          widok: 'admin.pulpit',
        },
      ],
    },
    {
      tytul: 'Sieć POS',
      ikona: ClipboardList,
      szczegoly: 'admin.stan_pos',
      kafle: [
        {
          label: 'POS Aktywne',
          value: posActive.toString(),
          icon: ClipboardList,
          ton: posActive > 0 ? 'blue' : undefined,
          widok: 'admin.zamowienia_pos',
        },
        { label: 'Dostawy w trasie', value: deliveriesInRoute.toString(), icon: Truck, widok: 'admin.trasy' },
        {
          label: 'Braki Suche',
          value: dryShortages.toString(),
          icon: Warehouse,
          ton: dryShortages > 0 ? 'red' : undefined,
          widok: 'admin.magazyn_suchy',
        },
      ],
    },
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 2xl:grid-cols-3">
      {grupy.map((g) => (
        <Card key={g.tytul} className="flex flex-col gap-3 border-2 p-5" data-karta={g.tytul}>
          <TytulSekcji
            ikona={g.ikona}
            prawa={
              g.szczegoly && onNavigate ? (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  aria-label={`Szczegóły: ${g.tytul}`}
                  disabled={!czyDostepny(g.szczegoly)}
                  onClick={() => onNavigate(g.szczegoly as string)}
                >
                  Szczegóły
                </Button>
              ) : undefined
            }
          >
            {g.tytul}
          </TytulSekcji>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {g.kafle.map((k) => (
              <KafelKPI key={k.label} kafel={k} onNavigate={onNavigate} aktywny={czyDostepny(k.widok)} />
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
