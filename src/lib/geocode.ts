// Wyszukiwanie adresu w Nominatim (OpenStreetMap), ADR-036 pkt 3, W-79.
// Tylko na żądanie użytkownika („Znajdź na mapie”) albo przy przypisaniu kierowcy; nigdy przy wyświetlaniu
// mapy. Do usługi trafia wyłącznie tekst adresu punktu firmowego. Błąd logowany z kodem, bez adresu.

/** Limit czasu jednego wyszukiwania (W-79, „Wolna sieć”). */
export const LIMIT_CZASU_WYSZUKIWANIA_MS = 8000;

const ADRES_USLUGI = 'https://nominatim.openstreetmap.org/search';

export type WynikWyszukiwania =
  | { stan: 'znaleziono'; lat: number; lng: number }
  /** Usługa odpowiedziała pustą listą: adres nie istnieje w bazie OSM. */
  | { stan: 'brak' }
  /** Usługa nie odpowiedziała poprawnie (sieć, 4xx, 5xx, limit czasu, zła odpowiedź). */
  | { stan: 'blad'; kod: string }
  /** Wywołujący przerwał wyszukiwanie (np. zamknięte okno): wynik do zignorowania. */
  | { stan: 'przerwano' };

function blad(kod: string): WynikWyszukiwania {
  console.warn(`[geocode] Wyszukiwanie adresu nieudane: ${kod}`);
  return { stan: 'blad', kod };
}

export async function wyszukajAdres(
  adres: string,
  opcje: { signal?: AbortSignal } = {},
): Promise<WynikWyszukiwania> {
  const sterownik = new AbortController();
  let poLimicie = false;
  const zegar = setTimeout(() => {
    poLimicie = true;
    sterownik.abort();
  }, LIMIT_CZASU_WYSZUKIWANIA_MS);
  const przerwij = () => sterownik.abort();
  if (opcje.signal?.aborted) sterownik.abort();
  opcje.signal?.addEventListener('abort', przerwij);

  const parametry = new URLSearchParams({ q: adres, format: 'json', limit: '1', countrycodes: 'pl' });
  try {
    const odpowiedz = await fetch(`${ADRES_USLUGI}?${parametry.toString()}`, {
      headers: { 'User-Agent': 'LodowatoCRM/1.0' },
      signal: sterownik.signal,
    });
    if (!odpowiedz.ok) return blad(`http_${odpowiedz.status}`);
    const dane: unknown = await odpowiedz.json();
    if (!Array.isArray(dane)) return blad('odpowiedz');
    if (dane.length === 0) return { stan: 'brak' };
    const pierwszy = dane[0] as { lat?: unknown; lon?: unknown };
    const lat = Number.parseFloat(String(pierwszy.lat));
    const lng = Number.parseFloat(String(pierwszy.lon));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return blad('odpowiedz');
    return { stan: 'znaleziono', lat, lng };
  } catch {
    if (poLimicie) return blad('limit_czasu');
    if (sterownik.signal.aborted) return { stan: 'przerwano' };
    return blad('siec');
  } finally {
    clearTimeout(zegar);
    opcje.signal?.removeEventListener('abort', przerwij);
  }
}

/**
 * Postać zgodna wstecz (trasa kierowcy, przypisanie kierowcy w useLogistics): współrzędne albo `null`
 * przy braku wyniku i błędzie.
 */
export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  const wynik = await wyszukajAdres(address);
  return wynik.stan === 'znaleziono' ? { lat: wynik.lat, lng: wynik.lng } : null;
}
