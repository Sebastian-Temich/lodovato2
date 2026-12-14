import { useCallback, useEffect, useRef, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { wyszukajAdres } from '@/lib/geocode';
import { MapaWyboruMiejsca, type CelWidoku } from './MapaWyboruMiejsca';
import {
  BLOKADA_PO_WYSZUKANIU_MS,
  KOMUNIKATY_MIEJSCA,
  PRZYBLIZENIE_MIEJSCA,
  zaokraglijMiejsce,
  type Miejsce,
} from './stale';

type KomunikatWyszukiwania = 'pustyAdres' | 'brak' | 'blad';

interface WyborMiejscaPunktuProps {
  /** Tekst adresu do wyszukania; mapa nigdy go nie zmienia (W-79 R3). */
  adres: string;
  miejsce: Miejsce | null;
  onZmiana: (miejsce: Miejsce | null) => void;
}

/**
 * Wybór miejsca punktu w oknach lokalizacji (W-79): mapa pod adresem (Z1), „Znajdź na mapie” tylko na
 * kliknięcie (R5), pinezka przestawiana kliknięciem i przeciąganiem (R4), „Usuń pinezkę” (Z3).
 */
export function WyborMiejscaPunktu({ adres, miejsce, onZmiana }: WyborMiejscaPunktuProps) {
  const [szukanie, setSzukanie] = useState(false);
  const [blokada, setBlokada] = useState(false);
  const [komunikat, setKomunikat] = useState<KomunikatWyszukiwania | null>(null);
  const [cel, setCel] = useState<CelWidoku | null>(null);
  const sterownik = useRef<AbortController | null>(null);
  const zegarBlokady = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wTrakcie = useRef(false);

  // Zamknięcie okna w trakcie wyszukiwania: zapytanie przerwane, wynik ignorowany (karta, przypadki brzegowe).
  useEffect(
    () => () => {
      sterownik.current?.abort();
      if (zegarBlokady.current) clearTimeout(zegarBlokady.current);
    },
    [],
  );

  const wskaz = useCallback(
    (nowe: Miejsce) => {
      setKomunikat(null);
      onZmiana(zaokraglijMiejsce(nowe));
    },
    [onZmiana],
  );

  const znajdz = async () => {
    if (wTrakcie.current) return;
    const tekst = adres.trim();
    if (!tekst) {
      setKomunikat('pustyAdres');
      return;
    }
    wTrakcie.current = true;
    setSzukanie(true);
    const s = new AbortController();
    sterownik.current = s;
    const wynik = await wyszukajAdres(tekst, { signal: s.signal });
    if (wynik.stan === 'przerwano' || s.signal.aborted) return;

    if (wynik.stan === 'znaleziono') {
      const znalezione = zaokraglijMiejsce({ lat: wynik.lat, lng: wynik.lng });
      setKomunikat(null);
      setCel({ srodek: [znalezione.lat, znalezione.lng], przyblizenie: PRZYBLIZENIE_MIEJSCA });
      onZmiana(znalezione);
    } else {
      setKomunikat(wynik.stan === 'brak' ? 'brak' : 'blad');
    }
    setSzukanie(false);
    setBlokada(true);
    zegarBlokady.current = setTimeout(() => {
      wTrakcie.current = false;
      setBlokada(false);
    }, BLOKADA_PO_WYSZUKANIU_MS);
  };

  const usun = () => {
    setKomunikat(null);
    onZmiana(null);
  };

  const tekstKomunikatu = komunikat
    ? KOMUNIKATY_MIEJSCA[komunikat]
    : miejsce
      ? KOMUNIKATY_MIEJSCA.sukces
      : KOMUNIKATY_MIEJSCA.pusty;
  const blad = komunikat !== null;

  return (
    <div className="space-y-2" data-wybor-miejsca>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={znajdz} disabled={szukanie || blokada} className="gap-1">
          <Search aria-hidden="true" className="h-4 w-4" />
          {szukanie ? 'Szukam…' : 'Znajdź na mapie'}
        </Button>
        {miejsce && (
          <Button type="button" variant="ghost" size="sm" onClick={usun} className="gap-1">
            <X aria-hidden="true" className="h-4 w-4" />
            Usuń pinezkę
          </Button>
        )}
      </div>
      <MapaWyboruMiejsca miejsce={miejsce} cel={cel} onWskaz={wskaz} className="h-[200px] sm:h-[240px]" />
      <p
        aria-live="polite"
        data-komunikat-miejsca
        className={blad ? 'flex items-start gap-1 text-xs text-destructive' : 'flex items-start gap-1 text-xs text-muted-foreground'}
      >
        <MapPin aria-hidden="true" className="mt-0.5 h-3 w-3 flex-shrink-0" />
        <span>{tekstKomunikatu}</span>
      </p>
    </div>
  );
}
