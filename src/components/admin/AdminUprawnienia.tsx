import { Fragment, memo, useCallback, useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  BladZapisuUprawnien,
  useUprawnieniaWidokow,
  useZapiszUprawnienia,
  type WpisHistorii,
  type ZmianaUprawnienia,
} from '@/hooks/useUprawnieniaWidokow';
import { WIDOKI, rolaMaWidok, wMatrycy, widok as widokRejestru, type PanelWidokow, type RolaMatrycy, type Widok } from '@/lib/widoki';
import { STREFA_POLSKA } from '@/lib/dataLokalna';
import { cn } from '@/lib/utils';

// Ekran „Uprawnienia” administratora (W-69, stany ekranu z karty; ADR-031 pkt 3–6; issue #125, T35).
// Wiersze: widoki matrycy z rejestru w grupach paneli; kolumny: role poza administratorem (R2). Pole
// pary spoza R4 jest wyszarzone. Zapis całej zmiany jedną funkcją bazy z blokadą wersji.

/** Kolumny matrycy (R2) w kolejności z karty W-69; od N17 bez kolumny dawnej roli prezesa (W-89/K4). */
const KOLUMNY: [RolaMatrycy, string][] = [
  ['production_manager', 'Produkcja'],
  ['warehouse', 'Magazyn'],
  ['logistics', 'Logistyka'],
  ['driver', 'Kierowca'],
  ['pos_leader', 'Punkt sprzedaży'],
  ['b2b_client', 'Klient B2B'],
];
const NAZWA_ROLI = new Map<string, string>(KOLUMNY);

/** Grupy wierszy (W-69 Przebieg, krok 2). */
const NAZWA_PANELU: Record<PanelWidokow, string> = {
  admin: 'Administracja',
  produkcja: 'Produkcja',
  magazyn: 'Magazyn',
  logistyka: 'Logistyka',
  pos: 'Punkt sprzedaży',
  b2b: 'Klient B2B',
};

// Bez admin.uprawnienia i widoków pozaMatryca („Instrukcja”, W-82 R2, ADR-037 pkt 1).
const WIDOKI_MATRYCY = WIDOKI.filter(wMatrycy);
const PANELE_MATRYCY = [...new Set(WIDOKI_MATRYCY.map((w) => w.panel))];

/** Etykieta widoku w nazwie przełącznika; przy powtórzonej etykiecie (np. „Mroźnia”) z nazwą panelu. */
const POWTORZONE = new Set(
  WIDOKI_MATRYCY.map((w) => w.etykieta).filter((e, i, lista) => lista.indexOf(e) !== i),
);
function etykietaWidoku(w: Widok): string {
  return POWTORZONE.has(w.etykieta) ? `${w.etykieta} (${NAZWA_PANELU[w.panel]})` : w.etykieta;
}

const PODPOWIEDZ_BRAK_DOSTEPU = 'Ta rola nie ma dostępu do danych tego panelu';
const ID_PODPOWIEDZI = 'uprawnienia-brak-dostepu';

const KOMUNIKAT_ZAPISANO = 'Uprawnienia zapisane';
const KOMUNIKAT_KONFLIKT =
  'Uprawnienia zmienił w międzyczasie inny administrator. Odśwież i wprowadź zmiany ponownie.';
const KOMUNIKAT_BLAD_ZAPISU = 'Nie udało się zapisać uprawnień. Spróbuj ponownie.';

const formatKiedy = new Intl.DateTimeFormat('pl-PL', {
  timeZone: STREFA_POLSKA,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const idPola = (klucz: string, rola: RolaMatrycy) => `${klucz}|${rola}`;

type Komunikat = { rodzaj: 'sukces' | 'blad'; tekst: string } | null;

interface KomorkaMatrycyProps {
  widok: Widok;
  rola: RolaMatrycy;
  /** „Rola Magazyn, widok Straty” (W-69 Dostępność). */
  nazwa: string;
  /** Para dozwolona według R4; inaczej pole wyszarzone z podpowiedzią. */
  dozwolonaPara: boolean;
  wlaczony: boolean;
  zmienione: boolean;
  zablokowany: boolean;
  onZmiana: (w: Widok, rola: RolaMatrycy, dozwolony: boolean) => void;
}

/** Pole matrycy; memo: przełączenie jednego pola nie renderuje pozostałych 293. */
const KomorkaMatrycy = memo(function KomorkaMatrycy({
  widok: w,
  rola,
  nazwa,
  dozwolonaPara,
  wlaczony,
  zmienione,
  zablokowany,
  onZmiana,
}: KomorkaMatrycyProps) {
  if (!dozwolonaPara) {
    return (
      <TableCell className="text-center" title={PODPOWIEDZ_BRAK_DOSTEPU}>
        <Switch checked={false} disabled aria-label={nazwa} aria-describedby={ID_PODPOWIEDZI} />
      </TableCell>
    );
  }
  return (
    <TableCell className="text-center">
      <span
        className={cn('inline-flex rounded-full p-0.5', zmienione && 'ring-2 ring-brand-black ring-offset-1')}
        data-zmienione={zmienione || undefined}
      >
        <Switch
          checked={wlaczony}
          disabled={zablokowany}
          aria-label={nazwa}
          onCheckedChange={(v) => onZmiana(w, rola, v)}
        />
      </span>
    </TableCell>
  );
});

export function AdminUprawnienia() {
  const [zmiany, ustawZmiany] = useState<Map<string, ZmianaUprawnienia>>(new Map());
  // W-75 B4: przy niezapisanych zmianach powrót do karty nie podmienia matrycy.
  const dane = useUprawnieniaWidokow({ wstrzymajOdswiezanie: zmiany.size > 0 });
  const zapis = useZapiszUprawnienia();
  const [komunikat, ustawKomunikat] = useState<Komunikat>(null);
  const [ostrzezenie, ustawOstrzezenie] = useState<string[] | null>(null);

  /** Wartości z bazy: para (widok, rola) → dozwolony. */
  const zBazy = useMemo(
    () => new Map((dane.data?.wiersze ?? []).map((w) => [idPola(w.widok, w.rola), w.dozwolony])),
    [dane.data],
  );

  const wartosc = (w: Widok, rola: RolaMatrycy): boolean =>
    zmiany.get(idPola(w.klucz, rola))?.dozwolony ?? zBazy.get(idPola(w.klucz, rola)) ?? true;

  const przelacz = useCallback(
    (w: Widok, rola: RolaMatrycy, dozwolony: boolean) => {
      ustawKomunikat(null);
      ustawZmiany((obecne) => {
        const nowe = new Map(obecne);
        const id = idPola(w.klucz, rola);
        if (dozwolony === (zBazy.get(id) ?? true)) nowe.delete(id);
        else nowe.set(id, { widok: w.klucz, rola, dozwolony });
        return nowe;
      });
    },
    [zBazy],
  );

  /** Role, którym ta zmiana zostawia zero widoków (W-69 „Ostrzeżenie przed zapisem”). */
  const roleBezWidokow = (): string[] =>
    KOLUMNY.filter(([rola]) => {
      const zmienionaRola = [...zmiany.values()].some((z) => z.rola === rola);
      const wlaczone = WIDOKI_MATRYCY.filter((w) => rolaMaWidok(rola, w) && wartosc(w, rola));
      return zmienionaRola && wlaczone.length === 0;
    }).map(([, nazwa]) => nazwa);

  const zapisz = async () => {
    if (!dane.data) return;
    ustawOstrzezenie(null);
    ustawKomunikat(null);
    try {
      await zapis.mutateAsync({ zmiany: [...zmiany.values()], wersja: dane.data.wersja });
      ustawZmiany(new Map());
      ustawKomunikat({ rodzaj: 'sukces', tekst: KOMUNIKAT_ZAPISANO });
    } catch (blad) {
      const konflikt = blad instanceof BladZapisuUprawnien && blad.rodzaj === 'konflikt';
      ustawKomunikat({ rodzaj: 'blad', tekst: konflikt ? KOMUNIKAT_KONFLIKT : KOMUNIKAT_BLAD_ZAPISU });
    }
  };

  const sprobujZapisac = () => {
    const bez = roleBezWidokow();
    if (bez.length > 0) ustawOstrzezenie(bez);
    else void zapisz();
  };

  const anuluj = () => {
    ustawZmiany(new Map());
    ustawKomunikat(null);
  };

  if (dane.isLoading) {
    return (
      <Card className="border-2 p-5" data-testid="szkielet-uprawnien" aria-busy="true">
        <div className="space-y-3">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-full rounded-md" />
          ))}
        </div>
      </Card>
    );
  }

  if (dane.isError || !dane.data) {
    return (
      <Card className="border-2 p-5" role="alert">
        <p className="text-sm font-bold">Nie udało się wczytać uprawnień.</p>
      </Card>
    );
  }

  const zapisywanie = zapis.isPending;

  return (
    <>
      <div aria-live="polite" role="status">
        {komunikat?.rodzaj === 'sukces' && (
          <Card className="border-2 border-brand-black bg-accent px-5 py-3 text-sm font-bold">{komunikat.tekst}</Card>
        )}
      </div>
      {komunikat?.rodzaj === 'blad' && (
        <Card role="alert" className="border-2 border-brand-red/40 bg-brand-red/10 px-5 py-3 text-sm font-bold text-brand-red">
          {komunikat.tekst}
        </Card>
      )}

      <Card className="border-2 p-0">
        <span id={ID_PODPOWIEDZI} className="sr-only">
          {PODPOWIEDZ_BRAK_DOSTEPU}
        </span>
        <Table aria-label="Matryca uprawnień do widoków">
          <TableHeader>
            <TableRow>
              <TableHead scope="col" className="sticky left-0 z-10 min-w-[180px] bg-white">
                Widok
              </TableHead>
              {KOLUMNY.map(([rola, nazwa]) => (
                <TableHead key={rola} scope="col" className="whitespace-nowrap text-center">
                  {nazwa}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {PANELE_MATRYCY.map((panel) => (
              <Fragment key={panel}>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead
                    scope="colgroup"
                    colSpan={KOLUMNY.length + 1}
                    className="sticky left-0 text-xs font-bold uppercase tracking-wider text-brand-black"
                  >
                    {NAZWA_PANELU[panel]}
                  </TableHead>
                </TableRow>
                {WIDOKI_MATRYCY.filter((w) => w.panel === panel).map((w) => (
                  <TableRow key={w.klucz} data-widok-matrycy={w.klucz}>
                    <TableHead scope="row" className="sticky left-0 z-10 bg-white font-medium text-brand-black">
                      {w.etykieta}
                    </TableHead>
                    {KOLUMNY.map(([rola, nazwa]) => (
                      <KomorkaMatrycy
                        key={rola}
                        widok={w}
                        rola={rola}
                        nazwa={`Rola ${nazwa}, widok ${etykietaWidoku(w)}`}
                        dozwolonaPara={rolaMaWidok(rola, w)}
                        wlaczony={wartosc(w, rola)}
                        zmienione={zmiany.has(idPola(w.klucz, rola))}
                        zablokowany={zapisywanie || !zBazy.has(idPola(w.klucz, rola))}
                        onZmiana={przelacz}
                      />
                    ))}
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </Card>

      {zmiany.size > 0 && (
        <div
          role="region"
          aria-label="Niezapisane zmiany"
          className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-brand-black bg-white px-5 py-3 shadow-lg"
        >
          <p className="text-sm font-bold">Niezapisane zmiany: {zmiany.size}</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={anuluj} disabled={zapisywanie}>
              Anuluj
            </Button>
            <Button type="button" onClick={sprobujZapisac} disabled={zapisywanie}>
              {zapisywanie ? 'ZAPISYWANIE...' : 'Zapisz'}
            </Button>
          </div>
        </div>
      )}

      <Historia wpisy={dane.data.historia} />

      <AlertDialog open={ostrzezenie !== null} onOpenChange={(otwarte) => !otwarte && ustawOstrzezenie(null)}>
        <AlertDialogContent aria-describedby={undefined}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {(ostrzezenie ?? []).map((nazwa) => `Rola ${nazwa} nie będzie miała żadnego widoku.`).join(' ')} Zapisać mimo
              to?
            </AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Wróć</AlertDialogCancel>
            <Button type="button" onClick={() => void zapisz()}>
              Zapisz
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Historia({ wpisy }: { wpisy: WpisHistorii[] }) {
  return (
    <Card className="border-2 p-5">
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wider">Historia zmian</h2>
      {wpisy.length === 0 ? (
        <p className="text-sm text-muted-foreground">Brak zmian uprawnień.</p>
      ) : (
        <Table aria-label="Historia zmian uprawnień">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Data i godzina</TableHead>
              <TableHead scope="col">Kto</TableHead>
              <TableHead scope="col">Widok</TableHead>
              <TableHead scope="col">Rola</TableHead>
              <TableHead scope="col">Zmiana</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {wpisy.map((h) => {
              const w = widokRejestru(h.widok);
              return (
                <TableRow key={h.id} data-wpis-historii={h.id}>
                  <TableCell className="whitespace-nowrap">{formatKiedy.format(new Date(h.kiedy))}</TableCell>
                  <TableCell>{h.kto ?? '—'}</TableCell>
                  <TableCell>{w ? `${NAZWA_PANELU[w.panel]} · ${w.etykieta}` : h.widok}</TableCell>
                  <TableCell>{NAZWA_ROLI.get(h.rola) ?? h.rola}</TableCell>
                  <TableCell>{h.nowa ? 'włączono' : 'wyłączono'}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
