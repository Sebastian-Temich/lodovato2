// Numer zamówienia B2B na ekranach (W-61; ADR-030 pkt 9, 10, 12).
//
// Numer nadaje baza (kolumna b2b_orders.order_number, N12). Nowa aplikacja na starej bazie bez tej
// kolumny pokazuje dzisiejszy skrót identyfikatora (W-61/K12): pierwsze 8 znaków albo 4 ostatnie wielkimi
// literami, jak dany ekran przed N12.

/** Skrót identyfikatora, który ekran pokazywał przed N12. */
export type WariantSkrotu = 'poczatek8' | 'koniec4';

export interface ZamowienieZNumerem {
  id: string;
  order_number?: string | null;
}

export interface OpcjeSkrotu {
  /** Tekst przed skrótem (np. „#”), tylko gdy nie ma numeru. */
  przedSkrotem?: string;
  /** Tekst po skrócie (np. „…”), tylko gdy nie ma numeru. */
  poSkrocie?: string;
}

/** Pełny numer zamówienia, a bez niego (stara baza) dzisiejszy skrót identyfikatora. */
export function numerZamowienia(
  zamowienie: ZamowienieZNumerem,
  wariant: WariantSkrotu,
  opcje: OpcjeSkrotu = {},
): string {
  const numer = zamowienie.order_number?.trim();
  if (numer) return numer;
  const skrot = wariant === 'poczatek8' ? zamowienie.id.slice(0, 8) : zamowienie.id.slice(-4).toUpperCase();
  return `${opcje.przedSkrotem ?? ''}${skrot}${opcje.poSkrocie ?? ''}`;
}

/** Kolumny nie ma w bazie: Postgres 42703 (select) albo PostgREST PGRST204 (pamięć schematu). */
export function czyBrakKolumnyNumeru(error: unknown): boolean {
  const kod = (error as { code?: unknown } | null)?.code;
  return kod === '42703' || kod === 'PGRST204';
}

export interface WynikZapytania {
  data: unknown;
  error: unknown;
}

/**
 * Zapytanie z kolumną order_number, a przy błędzie „kolumna nie istnieje” jedno ponowienie bez niej
 * (ADR-030 pkt 12, wzorzec zapasu ADR-028 pkt 7). Inny błąd wraca bez ponowienia.
 */
export async function zapytanieZNumerem(
  wykonaj: (zKolumnaNumeru: boolean) => PromiseLike<WynikZapytania>,
): Promise<WynikZapytania> {
  const wynik = await wykonaj(true);
  if (wynik.error && czyBrakKolumnyNumeru(wynik.error)) return wykonaj(false);
  return wynik;
}
