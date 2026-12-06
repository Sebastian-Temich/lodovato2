// Data „dziś” ekranu według czasu polskiego (N8, ADR-025 pkt 1; naprawa B-602, B-603).
// Bez importów przez alias „@/”: fikstury e2e importują ten plik ścieżką względną (ADR-026 pkt 2).
import { format } from 'date-fns';

export const STREFA_POLSKA = 'Europe/Warsaw';

const formatWarszawa = new Intl.DateTimeFormat('en-US', {
  timeZone: STREFA_POLSKA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

interface CzesciDaty {
  rok: number;
  miesiac: number;
  dzien: number;
  godzina: number;
  minuta: number;
  sekunda: number;
}

/** Części daty i godziny w Polsce, złożone jawnie z formatToParts (bez zależności od kolejności pól). */
function czesciWarszawa(chwila: Date): CzesciDaty {
  const czesci: Record<string, number> = {};
  for (const { type, value } of formatWarszawa.formatToParts(chwila)) {
    if (type !== 'literal') czesci[type] = Number(value);
  }
  return {
    rok: czesci.year,
    miesiac: czesci.month,
    dzien: czesci.day,
    // Niektóre silniki zwracają „24” o północy mimo h23.
    godzina: czesci.hour % 24,
    minuta: czesci.minute,
    sekunda: czesci.second,
  };
}

/** Przesunięcie czasu polskiego względem UTC w milisekundach dla danej chwili (+1 h zimą, +2 h latem). */
function przesuniecieWarszawy(chwila: Date): number {
  const c = czesciWarszawa(chwila);
  const scianaJakoUtc = Date.UTC(c.rok, c.miesiac - 1, c.dzien, c.godzina, c.minuta, c.sekunda);
  const bezMilisekund = chwila.getTime() - chwila.getUTCMilliseconds();
  return scianaJakoUtc - bezMilisekund;
}

/** Chwila północy czasu polskiego dnia rok-miesiąc-dzień (dzień może wyjść poza miesiąc, jak w Date.UTC). */
function polnocWarszawy(rok: number, miesiac: number, dzien: number): Date {
  const polnocJakoUtc = Date.UTC(rok, miesiac - 1, dzien);
  // Przesunięcie liczone dla chwili północy (nie stałe +1/+2): pierwsze przybliżenie i poprawka.
  const przyblizenie = polnocJakoUtc - przesuniecieWarszawy(new Date(polnocJakoUtc));
  return new Date(polnocJakoUtc - przesuniecieWarszawy(new Date(przyblizenie)));
}

const dwieCyfry = (n: number) => String(n).padStart(2, '0');

/** Dzień kalendarzowy w Polsce dla chwili `teraz` jako RRRR-MM-DD. */
export function dzisWarszawa(teraz: Date = new Date()): string {
  const c = czesciWarszawa(teraz);
  return `${String(c.rok).padStart(4, '0')}-${dwieCyfry(c.miesiac)}-${dwieCyfry(c.dzien)}`;
}

/**
 * Zakres dnia polskiego chwili `teraz`: `od` to północ tego dnia, `do` to północ następnego dnia (koniec
 * wyłącznie), obie jako chwile ISO w UTC. W dniu zmiany czasu zakres ma 23 albo 25 godzin.
 */
export function zakresDniaWarszawa(teraz: Date = new Date()): { od: string; do: string } {
  const c = czesciWarszawa(teraz);
  return {
    od: polnocWarszawy(c.rok, c.miesiac, c.dzien).toISOString(),
    do: polnocWarszawy(c.rok, c.miesiac, c.dzien + 1).toISOString(),
  };
}

/** Dzień daty z kalendarza (północ lokalna klikniętego dnia) jako RRRR-MM-DD, bez przeliczania stref. */
export function dataKalendarza(data: Date): string {
  return format(data, 'yyyy-MM-dd');
}
