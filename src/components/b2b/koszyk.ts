import type { CartItem } from '@/types/admin';

/** Liczba kuwet i suma koszyka (ilość × cena), tak jak dzisiejszy koszyk (F-25). */
export function podsumujKoszyk(pozycje: CartItem[]): { sztuki: number; suma: number } {
  return {
    sztuki: pozycje.reduce((s, p) => s + p.quantity, 0),
    suma: pozycje.reduce((s, p) => s + p.quantity * p.price, 0),
  };
}

/** „1 kuweta”, „2 kuwety”, „5 kuwet” (12–14 → kuwet). */
export function kuwety(liczba: number): string {
  const reszta10 = liczba % 10;
  const reszta100 = liczba % 100;
  if (liczba === 1) return `${liczba} kuweta`;
  if (reszta10 >= 2 && reszta10 <= 4 && (reszta100 < 12 || reszta100 > 14)) return `${liczba} kuwety`;
  return `${liczba} kuwet`;
}
