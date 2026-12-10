// Wspólne funkcje wyglądu panelu Produkcji v2 (W-66): kafelki smaków i panel rejestracji partii.

/** Jasne kolory smaków: czarny tekst; pozostałe biały (ProductionV2.jsx LIGHT). */
const JASNE = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5', '#FCD34D', '#6EE7B7', '#C4B5FD'];

export function czyJasnyKolor(kolor: string): boolean {
  return JASNE.includes(kolor.toUpperCase());
}

const KILOGRAMY = new Intl.NumberFormat('pl-PL', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});

/**
 * Waga partii zapisana w gramach (`weight_net_total`) w kilogramach: 12000 → „12,00 kg” (#179 pkt 1;
 * do 2 miejsc po przecinku, przecinek dziesiętny).
 */
export function wagaWKg(gramy: number): string {
  return `${KILOGRAMY.format(gramy / 1000)} kg`;
}

/** Dzisiejsza data w nagłówku panelu rejestracji (jak w dzisiejszym oknie ProductionModal). */
export function dzisiejszaData(): string {
  return new Date().toLocaleDateString('pl-PL', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
