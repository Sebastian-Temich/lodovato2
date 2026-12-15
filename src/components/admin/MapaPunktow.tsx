import { useEffect, useMemo, useState } from 'react';
import { Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { MapaOSM, SRODEK_POLSKI, PRZYBLIZENIE_POLSKI, czyTypZMapa, miejsceZKolumn, type Miejsce } from '@/components/mapa';
import { useAdminLocations, type LokalizacjaAdmina } from '@/hooks/useAdmin';
import { AdminLocationDetailSheet } from './AdminLocationDetailSheet';

// Mapa punktów administratora i Prezesa (W-81; ADR-036 pkt 2, 6): wszystkie punkty sprzedaży i klienci
// B2B z miejscem (lat/lng lokalizacji, W-79) na jednej mapie wspólnego modułu, filtr typu, dymek z
// „Szczegóły” (AdminLocationDetailSheet jak w „Lokalizacjach”). Widok tylko czyta listę lokalizacji
// (useAdminLocations, ten sam klucz zapytania co „Lokalizacje”) i nigdy nie wyszukuje adresów (ADR-036 pkt 3).
// Układ (karta W-81, Z6): nagłówek z AdminDashboard, filtr, mapa na pełną szerokość, wysokość 70% okna.

type TypPunktu = 'pos' | 'b2b';
type Filtr = 'wszystkie' | TypPunktu;

const FILTRY: { wartosc: Filtr; etykieta: string }[] = [
  { wartosc: 'wszystkie', etykieta: 'Wszystkie' },
  { wartosc: 'pos', etykieta: 'POS' },
  { wartosc: 'b2b', etykieta: 'B2B' },
];

/** Wygląd pinezki według typu (karta W-81, „Sukces”): kolor i litera, żeby typ nie zależał tylko od koloru. */
const TYPY: Record<TypPunktu, { skrot: string; litera: string; legenda: string; kolory: string }> = {
  pos: { skrot: 'POS', litera: 'P', legenda: 'Punkt sprzedaży (POS)', kolory: 'bg-primary text-primary-foreground' },
  b2b: { skrot: 'B2B', litera: 'B', legenda: 'Klient B2B', kolory: 'bg-foreground text-background' },
};

/** Teksty stanów z karty W-81 („Stany ekranu”). */
const PUSTY = 'Żaden punkt nie ma jeszcze miejsca na mapie. Wskaż je w edycji lokalizacji.';
const BLAD = 'Nie udało się wczytać punktów. Odśwież stronę.';

/** Przybliżenie mapy z jedną pinezką (jak mapka punktu W-80). */
const PRZYBLIZENIE_PUNKTU = 15;

const WYSOKOSC_MAPY = 'h-[70vh] min-h-[320px]';

interface Punkt {
  lokalizacja: LokalizacjaAdmina;
  typ: TypPunktu;
  miejsce: Miejsce | null;
}

/** Pinezka typu (klasy Tailwind, bez stylów inline). */
function ikonaTypu(typ: TypPunktu): L.DivIcon {
  const { litera, kolory } = TYPY[typ];
  return L.divIcon({
    className: 'mapa-pinezka-typ',
    html: `<span class="flex h-7 w-7 items-center justify-center rounded-full border-[3px] border-white text-xs font-black shadow-md ${kolory}">${litera}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

const IKONY: Record<TypPunktu, L.DivIcon> = { pos: ikonaTypu('pos'), b2b: ikonaTypu('b2b') };

/** Dopasowanie widoku do pinezek filtra: kilka pinezek → granice, jedna → środek z przybliżeniem 15. */
function DopasujWidok({ miejsca }: { miejsca: Miejsce[] }) {
  const mapa = useMap();
  // Ponowne dopasowanie tylko przy zmianie zestawu pinezek (filtr, zmiana na żywo), nie przy każdym renderze.
  const klucz = miejsca.map((m) => `${m.lat},${m.lng}`).join(';');
  useEffect(() => {
    if (!klucz) return;
    const punkty = klucz.split(';').map((p) => p.split(',').map(Number) as [number, number]);
    if (punkty.length === 1) mapa.setView(punkty[0], PRZYBLIZENIE_PUNKTU);
    else mapa.fitBounds(L.latLngBounds(punkty), { padding: [32, 32] });
  }, [mapa, klucz]);
  return null;
}

export function MapaPunktow() {
  const { data, isLoading, isError } = useAdminLocations();
  const [filtr, setFiltr] = useState<Filtr>('wszystkie');
  const [wybrana, setWybrana] = useState<LokalizacjaAdmina | null>(null);

  // Punkty POS i B2B (typy z mapą, W-79 R1); mroźnie, magazyny i auta poza zakresem (karta W-81).
  const punkty = useMemo<Punkt[]>(
    () =>
      (data ?? [])
        .filter((l) => czyTypZMapa(l.type))
        .map((l) => ({
          lokalizacja: l,
          typ: l.type === 'pos' ? 'pos' : 'b2b',
          miejsce: miejsceZKolumn(l.lat, l.lng),
        })),
    [data],
  );

  if (isLoading) {
    return (
      <Skeleton data-mapa-punktow="ladowanie" data-testid="mapa-punktow-ladowanie" className={`w-full rounded-md ${WYSOKOSC_MAPY}`} />
    );
  }

  if (isError) {
    return (
      <p data-mapa-punktow="blad" role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
        {BLAD}
      </p>
    );
  }

  const zadenZMiejscem = punkty.every((p) => !p.miejsce);
  const wybrane = punkty.filter((p) => filtr === 'wszystkie' || p.typ === filtr);
  const naMapie = wybrane.flatMap((p) => (p.miejsce ? [{ ...p, miejsce: p.miejsce }] : []));
  const bezMiejsca = (zadenZMiejscem ? punkty : wybrane).filter((p) => !p.miejsce);

  const listaBezMiejsca =
    bezMiejsca.length > 0 ? (
      <div className="space-y-1 text-sm">
        <p className="font-medium">Bez miejsca na mapie: {bezMiejsca.length}</p>
        <ul aria-label="Punkty bez miejsca na mapie" className="list-inside list-disc text-muted-foreground">
          {bezMiejsca.map((p) => (
            <li key={p.lokalizacja.id}>{p.lokalizacja.name}</li>
          ))}
        </ul>
      </div>
    ) : null;

  if (zadenZMiejscem) {
    return (
      <div data-mapa-punktow="pusty" className="space-y-4">
        <div className="flex items-center justify-center rounded-md border bg-muted p-6">
          <p className="text-center font-medium text-muted-foreground">{PUSTY}</p>
        </div>
        {listaBezMiejsca}
      </div>
    );
  }

  return (
    <div data-mapa-punktow="mapa" className="space-y-4">
      <ToggleGroup
        type="single"
        value={filtr}
        onValueChange={(v) => v && setFiltr(v as Filtr)}
        aria-label="Typ punktów"
        variant="outline"
        size="sm"
        className="justify-start"
      >
        {FILTRY.map((f) => (
          <ToggleGroupItem
            key={f.wartosc}
            value={f.wartosc}
            className="px-4 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
          >
            {f.etykieta}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <MapaOSM
        srodek={SRODEK_POLSKI}
        przyblizenie={PRZYBLIZENIE_POLSKI}
        etykieta="Mapa punktów POS i B2B"
        className={WYSOKOSC_MAPY}
      >
        <DopasujWidok miejsca={naMapie.map((p) => p.miejsce)} />
        {naMapie.map(({ lokalizacja, typ, miejsce }) => (
          <Marker
            key={lokalizacja.id}
            position={[miejsce.lat, miejsce.lng]}
            icon={IKONY[typ]}
            title={`${TYPY[typ].skrot}: ${lokalizacja.name}`}
          >
            <Popup>
              <div className="min-w-[200px] space-y-2">
                <p className="text-sm font-bold">{lokalizacja.name}</p>
                <p className="text-xs text-muted-foreground">{lokalizacja.address}</p>
                <Button
                  size="sm"
                  className="h-8 w-full text-xs"
                  aria-label={`Szczegóły: ${lokalizacja.name}`}
                  onClick={() => setWybrana(lokalizacja)}
                >
                  Szczegóły
                </Button>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapaOSM>

      <ul aria-label="Legenda mapy" className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        {(Object.keys(TYPY) as TypPunktu[]).map((typ) => (
          <li key={typ} className="flex items-center gap-2">
            <span aria-hidden="true" className={`inline-block h-3 w-3 rounded-full ${TYPY[typ].kolory}`} />
            {TYPY[typ].legenda}
          </li>
        ))}
      </ul>

      {listaBezMiejsca}

      <AdminLocationDetailSheet location={wybrana} onClose={() => setWybrana(null)} />
    </div>
  );
}
