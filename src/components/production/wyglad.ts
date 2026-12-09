// Wspólne funkcje wyglądu panelu Produkcji v2 (W-66): kafelki smaków i panel rejestracji partii.

/** Jasne kolory smaków: czarny tekst; pozostałe biały (ProductionV2.jsx LIGHT). */
const JASNE = ['#FEF3C7', '#FECACA', '#FDE68A', '#D1FAE5', '#FCD34D', '#6EE7B7', '#C4B5FD'];

export function czyJasnyKolor(kolor: string): boolean {
  return JASNE.includes(kolor.toUpperCase());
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
