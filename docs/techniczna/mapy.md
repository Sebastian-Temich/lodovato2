# Mapy

[Spis treści](README.md)

Mapy działają na Leaflet z kafelkami OpenStreetMap. Nie wymagają klucza API.

## Gdzie są

| Ekran | Co pokazuje |
|---|---|
| Admin, „Lokalizacje” (dodawanie i edycja) | Wybór miejsca punktu albo klienta B2B: adres, kliknięcie, przeciągnięcie pinezki |
| Admin, „Mapa punktów” | Wszystkie punkty ze współrzędnymi |
| Logistyka, „Trasy” i „Auto” | Punkty trasy z numerami kolejności |
| Logistyka, „Kompletacja” | Miejsce odbiorcy zlecenia |

Przycisk „Nawiguj” to zwykły odnośnik do Google Maps w nowej karcie, bez integracji z API Google.

## Kod

| Plik | Rola |
|---|---|
| `src/components/mapa/MapaOSM.tsx` | Mapa z kafelkami i atrybucją, podstawa wszystkich ekranów |
| `src/components/mapa/MapaWyboruMiejsca.tsx`, `WyborMiejscaPunktu.tsx` | Wybór miejsca w formularzu lokalizacji |
| `src/components/mapa/stale.ts` | Adres kafelków, atrybucja, komunikaty, zaokrąglanie współrzędnych |
| `src/components/mapa/ikony.ts` | Pinezki z pakietu `leaflet`, bez CDN |
| `src/components/mapa/ruch.ts` | Wyłączenie animacji przy ustawieniu „ogranicz ruch” |
| `src/lib/geocode.ts` | Wyszukanie adresu w Nominatim |

## Współrzędne

- Miejsce punktu jest w `pos_locations.lat` i `lng`. Oba pola są opcjonalne, ale muszą być wypełnione
  razem; baza sprawdza też zakres.
- `delivery_points` ma własne `lat` i `lng`. Trasa bierze najpierw miejsce z lokalizacji, a gdy go
  brak, z punktu trasy.
- Punkt bez współrzędnych działa normalnie, tylko nie ma go na mapie.

## Wyszukiwanie adresu

`wyszukajAdres` wysyła tekst adresu do publicznej usługi Nominatim. Dzieje się to tylko:

- po kliknięciu „Znajdź na mapie”;
- przy przypisaniu kierowcy, gdy punkt nie ma współrzędnych.

Nigdy przy samym wyświetlaniu mapy. Limit czasu to 8 s, a po wyszukaniu przycisk jest zablokowany przez
sekundę, bo zasady Nominatim pozwalają na jedno zapytanie na sekundę. Brak wyniku albo awaria usługi
nie blokuje pracy: miejsce można wskazać ręcznie. Log zawiera kod błędu, bez adresu.

## Eksploatacja

- **Atrybucja OpenStreetMap musi być widoczna** na każdej mapie. Wymaga tego licencja.
- Publiczne serwery kafelków i Nominatim nie dają gwarancji dostępności i mogą ograniczyć ruch. Przed
  produkcją trzeba ocenić skalę użycia i w razie potrzeby wybrać płatnego dostawcę. Adres kafelków
  zmienia się w `stale.ts`, adres wyszukiwania w `geocode.ts`.
- Nowy dostawca może wymagać klucza. Wtedy potrzebna jest zmienna w `.env.example` i nowy ADR.

## Testy

Testy nie łączą się z OpenStreetMap: Vitest używa atrap, a Playwright podmienia odpowiedzi przez
`page.route`. Pliki: `tests/jednostkowe/w79-*`, `w80-*`, `w81-*`, `geocode.test.ts` oraz `e2e/**/W-79-*`,
`W-80-*`, `W-81-*`.

Powody: [ADR-035](../04-plan/adr/ADR-035-wspolrzedne-lokalizacji-n14.md) i
[ADR-036](../04-plan/adr/ADR-036-mapy-openstreetmap-n14.md).
