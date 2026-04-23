import { Package, Layers, Box, Snowflake, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { usePOSLocationSummary } from '@/hooks/usePOSSummary';

interface Props {
  locationId: string;
  /** Compact: jeden wiersz badge'ów (logistyka) */
  compact?: boolean;
}

export function POSContainersSummary({ locationId, compact = false }: Props) {
  const { data, isLoading } = usePOSLocationSummary(locationId);

  if (isLoading) {
    return compact ? (
      <Skeleton className="h-6 w-48" />
    ) : (
      <Skeleton className="h-40 w-full rounded-xl" />
    );
  }

  const s = data ?? {
    full_units: 0,
    leftover_units: 0,
    empty_containers: 0,
    total_with_ice: 0,
    total_capacity: 0,
    occupied_capacity: 0,
    free_capacity: 0,
    over_capacity: false,
    inventory_id: null,
    display_capacity: 0,
    freezer_capacity: 0,
    display_occupied: 0,
    display_free: 0,
    freezer_occupied: 0,
    freezer_free: 0,
  } as any;

  const occupancyPct = s.total_capacity > 0
    ? Math.min(100, Math.round((s.occupied_capacity / s.total_capacity) * 100))
    : 0;

  if (compact) {
    const breakdownTitle = s.total_capacity > 0
      ? `Witryna ${s.display_occupied}/${s.display_capacity} · Szafa ${s.freezer_occupied}/${s.freezer_capacity}`
      : 'Capacity nieustawione';
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <Badge variant="secondary" className="gap-1 font-bold">
          <Snowflake className="w-3 h-3" /> Pełne {s.full_units}
        </Badge>
        <Badge variant="secondary" className="gap-1 font-bold">
          <Layers className="w-3 h-3" /> Resztki {s.leftover_units}
        </Badge>
        <Badge variant="outline" className="gap-1 font-bold">
          <Box className="w-3 h-3" /> Puste {s.empty_containers}
        </Badge>
        {s.total_capacity > 0 && (
          <Badge
            variant={s.over_capacity ? 'destructive' : 'outline'}
            className="gap-1 font-bold"
            title={breakdownTitle}
          >
            {s.occupied_capacity}/{s.total_capacity}
          </Badge>
        )}
      </div>
    );
  }

  return (
    <Card className="border-2">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-black uppercase tracking-wider text-sm flex items-center gap-2">
            <Package className="w-4 h-4" />
            Podsumowanie kuwet
          </h3>
          {s.inventory_id ? (
            <Badge variant="outline" className="text-[10px] gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Stan bieżący od ostatniej inwentaryzacji
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px] text-muted-foreground">
              Brak inwentaryzacji
            </Badge>
          )}
        </div>

        {s.over_capacity && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="font-bold">
              Przekroczono pojemność punktu ({s.occupied_capacity} / {s.total_capacity}).
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          <SummaryTile icon={<Snowflake className="w-4 h-4" />} label="Pełne kuwety" value={s.full_units} unit="szt" />
          <SummaryTile icon={<Layers className="w-4 h-4" />} label="Resztki" value={s.leftover_units} unit="szt" />
          <SummaryTile icon={<Box className="w-4 h-4" />} label="Puste kuwety" value={s.empty_containers} unit="szt" />
          <SummaryTile
            icon={<Package className="w-4 h-4" />}
            label="Łącznie z lodami"
            value={s.total_with_ice}
            unit="szt"
            highlight
          />
          <div className="col-span-2 rounded-lg border border-brand-black/10 p-2.5 bg-card">
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Zajętość</p>
              <p className="text-sm font-black tabular-nums">
                {s.occupied_capacity} / {s.total_capacity || '—'}
              </p>
            </div>
            <Progress value={occupancyPct} className="h-2" />
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-[10px] text-muted-foreground">{occupancyPct}%</span>
              <span className="text-[11px] font-bold text-muted-foreground">
                Wolne: <span className="text-foreground">{s.free_capacity}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Per-section breakdown */}
        {s.total_capacity > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
            <SectionBar
              label="Witryna"
              icon={<Layers className="w-3.5 h-3.5" />}
              occupied={s.display_occupied}
              capacity={s.display_capacity}
              free={s.display_free}
            />
            <SectionBar
              label="Szafa"
              icon={<Snowflake className="w-3.5 h-3.5" />}
              occupied={s.freezer_occupied}
              capacity={s.freezer_capacity}
              free={s.freezer_free}
            />
          </div>
        )}

        {s.total_capacity === 0 && (
          <div className="flex items-start gap-2 rounded-lg border-2 border-destructive/40 bg-destructive/5 p-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-destructive" />
            <span className="font-bold text-destructive">
              Capacity nieustawione — skontaktuj się z administratorem (Konfiguracja POS → Pojemność).
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SectionBar({
  label,
  icon,
  occupied,
  capacity,
  free,
}: {
  label: string;
  icon: React.ReactNode;
  occupied: number;
  capacity: number;
  free: number;
}) {
  if (capacity === 0) {
    return (
      <div className="rounded-lg border border-dashed border-brand-black/20 p-2.5 bg-muted/30">
        <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
          {icon}
          <p className="text-[10px] uppercase font-bold tracking-wider">{label}</p>
        </div>
        <p className="text-[11px] text-muted-foreground italic">Brak konfiguracji</p>
      </div>
    );
  }
  const pct = Math.min(100, Math.round((occupied / capacity) * 100));
  const over = occupied > capacity;
  return (
    <div className={`rounded-lg border p-2.5 ${over ? 'border-destructive/40 bg-destructive/5' : 'border-brand-black/10 bg-card'}`}>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          {icon}
          <p className="text-[10px] uppercase font-bold tracking-wider">{label}</p>
        </div>
        <p className={`text-sm font-black tabular-nums ${over ? 'text-destructive' : ''}`}>
          {occupied} / {capacity}
        </p>
      </div>
      <Progress value={pct} className="h-1.5" />
      <div className="flex items-center justify-between mt-1">
        <span className="text-[10px] text-muted-foreground">{pct}%</span>
        <span className="text-[10px] font-bold text-muted-foreground">
          Wolne: <span className="text-foreground">{free}</span>
        </span>
      </div>
    </div>
  );
}

function SummaryTile({
  icon,
  label,
  value,
  unit,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  unit: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border p-2.5 ${
        highlight ? 'border-brand-black/40 bg-brand-peach/30' : 'border-brand-black/10 bg-card'
      }`}
    >
      <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
        {icon}
        <p className="text-[10px] uppercase font-bold tracking-wider truncate">{label}</p>
      </div>
      <p className="text-xl font-black tabular-nums">
        {value} <span className="text-[11px] font-bold text-muted-foreground">{unit}</span>
      </p>
    </div>
  );
}
