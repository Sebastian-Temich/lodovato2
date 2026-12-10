// Odmiana rzeczownika przez liczbę (W-75 B7, issue #146): „1 brak”, „2 braki”, „5 braków”.

/** Formy: [1, 2–4 (bez 12–14, także 22–24, 32–34…), pozostałe]. */
export type FormyLiczby = readonly [jeden: string, kilka: string, wiele: string];

/** Forma rzeczownika dla liczby `n` według polskiej reguły liczebników. */
export function odmiana(n: number, [jeden, kilka, wiele]: FormyLiczby): string {
  const calkowita = Math.abs(Math.trunc(n));
  if (calkowita === 1) return jeden;
  const jednosci = calkowita % 10;
  const dziesiatki = calkowita % 100;
  if (jednosci >= 2 && jednosci <= 4 && (dziesiatki < 12 || dziesiatki > 14)) return kilka;
  return wiele;
}

export const BRAK: FormyLiczby = ["brak", "braki", "braków"];

/** „1 brak”, „2 braki”, „5 braków”. */
export function liczbaBrakow(n: number): string {
  return `${n} ${odmiana(n, BRAK)}`;
}

/** „1 aktywne zamówienie”, „2 aktywne zamówienia”, „5 aktywnych zamówień” (issue #180, Start klienta B2B). */
export const AKTYWNE_ZAMOWIENIE: FormyLiczby = ["aktywne zamówienie", "aktywne zamówienia", "aktywnych zamówień"];
