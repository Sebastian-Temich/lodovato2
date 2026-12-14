// Wspólny moduł mapy (ADR-036 pkt 1–2): stałe i pomocnicze funkcje dla W-79, W-80 i W-81.

/** Kafelki OpenStreetMap bez klucza (ADR-036 pkt 1). */
export const ADRES_KAFELKOW_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

/** Atrybucja wymagana przez OSM (W-79 R7), z linkiem do zasad praw autorskich. */
export const ATRYBUCJA_OSM =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">autorzy OpenStreetMap</a>';

/** Środek i przybliżenie mapy Polski bez pinezki (W-79 Z2). */
export const SRODEK_POLSKI: [number, number] = [52.07, 19.48];
export const PRZYBLIZENIE_POLSKI = 5;

/** Przybliżenie po znalezieniu adresu albo przy pokazaniu zapisanej pinezki (W-79 Z2). */
export const PRZYBLIZENIE_MIEJSCA = 17;

/** Blokada „Znajdź na mapie” po zakończeniu wyszukiwania (W-79, „Za dużo prób”). */
export const BLOKADA_PO_WYSZUKANIU_MS = 1000;

/** Teksty stanów pod mapą z karty W-79 („Stany ekranu”). */
export const KOMUNIKATY_MIEJSCA = {
  pusty: 'Nie wskazano miejsca na mapie. Wpisz adres i kliknij „Znajdź na mapie” albo kliknij na mapie.',
  sukces: 'Miejsce wskazane. Możesz przeciągnąć pinezkę.',
  pustyAdres: 'Wpisz adres, żeby wyszukać miejsce.',
  brak: 'Nie znaleziono adresu. Kliknij na mapie, żeby wskazać miejsce ręcznie.',
  blad: 'Wyszukiwanie adresu jest chwilowo niedostępne. Kliknij na mapie albo spróbuj za chwilę.',
} as const;

/** Toast przy odrzuconym zapisie współrzędnych (karta W-79, „Odpowiedzi i błędy”). */
export const BLAD_ZAPISU_MIEJSCA = 'Nie udało się zapisać miejsca na mapie. Spróbuj ponownie.';

/** Miejsce punktu: współrzędne w stopniach dziesiętnych. */
export interface Miejsce {
  lat: number;
  lng: number;
}

/** Zaokrąglenie do 6 miejsc po przecinku (karta W-79, „Pola i walidacja”). */
export function zaokraglijWspolrzedna(wartosc: number): number {
  return Math.round(wartosc * 1e6) / 1e6;
}

export function zaokraglijMiejsce(miejsce: Miejsce): Miejsce {
  return { lat: zaokraglijWspolrzedna(miejsce.lat), lng: zaokraglijWspolrzedna(miejsce.lng) };
}

/** Miejsce z pary kolumn `lat`/`lng`; `null`, gdy brak którejkolwiek (obie puste albo stara baza). */
export function miejsceZKolumn(lat: number | null | undefined, lng: number | null | undefined): Miejsce | null {
  return typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : null;
}

export function toSamoMiejsce(a: Miejsce | null, b: Miejsce | null): boolean {
  if (!a || !b) return a === b;
  return zaokraglijWspolrzedna(a.lat) === zaokraglijWspolrzedna(b.lat) && zaokraglijWspolrzedna(a.lng) === zaokraglijWspolrzedna(b.lng);
}

/** Typy lokalizacji z mapą w oknach dodawania i edycji (W-79 R1): punkt sprzedaży i klient B2B. */
const TYPY_Z_MAPA = new Set(['pos', 'b2b_virtual', 'b2b']);

export function czyTypZMapa(typ: string | null | undefined): boolean {
  return typeof typ === 'string' && TYPY_Z_MAPA.has(typ);
}
