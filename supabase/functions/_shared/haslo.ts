// Zasada hasła na serwerze (issue #261, T76; W-96, ADR-043 pkt 4): 8–72 znaki, co najmniej jedna litera i
// jedna cyfra. Odpowiednik na ekranie: src/lib/haslo.ts; zgodność obu pilnuje src/lib/haslo.test.ts.
// Bez importów z adresów URL: moduł działa w Deno i w Vitest.

export const KOMUNIKAT_ZASADY_HASLA = "Hasło musi mieć co najmniej 8 znaków, literę i cyfrę";

const MIN_ZNAKOW = 8;
/** Supabase Auth (bcrypt) liczy limit w bajtach UTF-8, a znak ma co najmniej jeden bajt. */
const MAKS_BAJTOW = 72;

export function hasloZgodne(haslo: unknown): haslo is string {
  return (
    typeof haslo === "string" &&
    [...haslo].length >= MIN_ZNAKOW &&
    new TextEncoder().encode(haslo).length <= MAKS_BAJTOW &&
    /\p{L}/u.test(haslo) &&
    /[0-9]/.test(haslo)
  );
}
