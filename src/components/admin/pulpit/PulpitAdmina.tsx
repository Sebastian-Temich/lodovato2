import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Plus, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { NaglowekStrony } from '@/components/uklad';
import { KPICards } from '@/components/admin/KPICards';
import { AlertsList } from '@/components/admin/AlertsList';
import { useAdminAlerts, useAdminKPIs } from '@/hooks/useAdmin';
import { useAdminB2BOrders } from '@/hooks/useAdminB2BOrders';
import { PasekEtapowB2B } from './PasekEtapowB2B';
import { opisSpraw, policzEtapyB2B, policzZlozoneB2B, sprawyDoDecyzji } from './sprawy';

// Pulpit Administratora i Prezesa v2 (W-63; AdminV2.jsx: PageHero, AttentionCard, Pipeline,
// FreezerCard, PosNetwork; issue #122, T33). Dane z zapytań, które panel już ma: useAdminKPIs,
// useAdminAlerts i lista Zamówień B2B (ten sam klucz zapytania co domyślny widok listy). Wartości,
// których aplikacja nie liczy (zajętość mroźni, najniższe stany, sieć punktów), pominięte (W-63 Z4).

/** Ten sam filtr co domyślny widok listy Zamówień B2B (AdminB2BOrders: „Aktywne”, wszystkie statusy). */
const FILTR_LISTY_B2B = { view: 'active' } as const;

export interface PulpitAdminaProps {
  /** Klucze widoków dostępnych dla roli (useWidokiRoli('admin')). */
  dostepneWidoki: readonly string[];
  onPrzejdz: (klucz: string) => void;
  /** Dzisiejsza data w nagłówku (do testów). */
  teraz?: Date;
}

function BladKarty({ tytul }: { tytul: string }) {
  return (
    <Card className="border-2 p-5" data-karta={tytul}>
      <p className="text-sm font-bold">{tytul}</p>
      <p className="mt-1 text-sm text-muted-foreground">Nie udało się wczytać danych.</p>
    </Card>
  );
}

export function PulpitAdmina({ dostepneWidoki, onPrzejdz, teraz = new Date() }: PulpitAdminaProps) {
  const kpi = useAdminKPIs();
  const alerty = useAdminAlerts();
  const listaB2B = useAdminB2BOrders(FILTR_LISTY_B2B);
  const kpis = kpi.data;
  // W-75 B11 (Z2): jedna liczba złożonych zamówień B2B na pulpicie: lista „Wymaga uwagi”, kafel
  // „B2B Złożone” i pasek etapów liczą złożone z listy Zamówień B2B („Aktywne”). Przy błędzie listy
  // (pasek pokazuje błąd) liczba z useAdminKPIs jak dawniej.
  const zlozoneB2B = listaB2B.data ? policzZlozoneB2B(listaB2B.data) : (kpis?.b2bSubmitted ?? 0);

  const sprawy = sprawyDoDecyzji({
    b2bZlozone: zlozoneB2B,
    posAktywne: kpis?.posActive ?? 0,
    alerty: alerty.data ?? [],
    dostepneWidoki,
  });
  const ladowanieSpraw = kpi.isLoading || alerty.isLoading || listaB2B.isLoading;
  const ma = (klucz: string) => dostepneWidoki.includes(klucz);
  const dzien = format(teraz, 'EEEE, d MMMM', { locale: pl });

  return (
    <>
      <NaglowekStrony
        tytul="Pulpit"
        opis={ladowanieSpraw || alerty.isError ? dzien : `${dzien} · ${opisSpraw(sprawy.length)}`}
      >
        {ma('admin.korekty') && (
          <Button type="button" variant="outline" className="bg-white/80" onClick={() => onPrzejdz('admin.korekty')}>
            <Wrench aria-hidden="true" />
            Korekta
          </Button>
        )}
        {ma('admin.produkty') && (
          <Button type="button" onClick={() => onPrzejdz('admin.produkty')}>
            <Plus aria-hidden="true" />
            Dodaj smak
          </Button>
        )}
      </NaglowekStrony>

      {ladowanieSpraw ? (
        <Skeleton className="h-40 rounded-xl" data-testid="szkielet-wymaga-uwagi" />
      ) : alerty.isError ? (
        <BladKarty tytul="Wymaga uwagi" />
      ) : (
        <AlertsList sprawy={sprawy} onPrzejdz={onPrzejdz} />
      )}

      {listaB2B.isLoading ? (
        <Skeleton className="h-36 rounded-xl" data-testid="szkielet-etapy" />
      ) : listaB2B.isError ? (
        <BladKarty tytul="Zamówienia B2B — etapy" />
      ) : (
        <PasekEtapowB2B etapy={policzEtapyB2B(listaB2B.data ?? [])} onPrzejdz={onPrzejdz} />
      )}

      {kpi.isLoading || listaB2B.isLoading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2" data-testid="szkielet-kpi">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : kpi.isError || !kpis ? (
        <BladKarty tytul="Wskaźniki" />
      ) : (
        <KPICards
          totalStock={kpis.totalStock}
          warehouseValue={kpis.warehouseValue}
          alertsCount={kpis.alertsCount}
          freezerFull={kpis.freezerFull}
          freezerLeftover={kpis.freezerLeftover}
          b2bSubmitted={zlozoneB2B}
          b2bAccepted={kpis.b2bAccepted}
          b2bInRoute={kpis.b2bInRoute}
          posActive={kpis.posActive}
          deliveriesInRoute={kpis.deliveriesInRoute}
          dryShortages={kpis.dryShortages}
          onNavigate={(klucz) => (ma(klucz) ? onPrzejdz(klucz) : undefined)}
          czyDostepny={ma}
        />
      )}
    </>
  );
}
