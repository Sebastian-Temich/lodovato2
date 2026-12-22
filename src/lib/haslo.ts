// Zasada hasła na ekranie i generator „Wygeneruj” (issue #261, T76; W-96, W-92/K4, ADR-043 pkt 4).
// Zasada jest też na serwerze: supabase/functions/_shared/haslo.ts; zgodność obu pilnuje haslo.test.ts.

export const KOMUNIKAT_ZASADY_HASLA = 'Hasło musi mieć co najmniej 8 znaków, literę i cyfrę';
/** Opis zasady przy pustym polu (karta W-93, „Stany ekranu”). */
export const OPIS_ZASADY_HASLA = 'Co najmniej 8 znaków, w tym litera i cyfra';

const MIN_ZNAKOW = 8;
/** Supabase Auth (bcrypt) liczy limit w bajtach UTF-8, a znak ma co najmniej jeden bajt. */
const MAKS_BAJTOW = 72;

export function hasloZgodne(haslo: unknown): haslo is string {
  return (
    typeof haslo === 'string' &&
    [...haslo].length >= MIN_ZNAKOW &&
    new TextEncoder().encode(haslo).length <= MAKS_BAJTOW &&
    /\p{L}/u.test(haslo) &&
    /[0-9]/.test(haslo)
  );
}

/** Bez 0, O, 1, l, I: administrator przekazuje hasło pracownikowi poza aplikacją. */
const ALFABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const DLUGOSC = 12;

/** Losowe hasło tymczasowe: każdy znak alfabetu tak samo prawdopodobny, zawsze z literą i cyfrą. */
export function wygenerujHaslo(): string {
  // Bajty od tej granicy odpadają, inaczej początek alfabetu wypadałby częściej.
  const granica = 256 - (256 % ALFABET.length);
  for (;;) {
    let haslo = '';
    while (haslo.length < DLUGOSC) {
      const [bajt] = crypto.getRandomValues(new Uint8Array(1));
      if (bajt < granica) haslo += ALFABET[bajt % ALFABET.length];
    }
    if (hasloZgodne(haslo)) return haslo;
  }
}
