# ADR-036: Mapy OpenStreetMap i wyszukiwanie adresów (N14)

Status: proponowana
Data: 2026-12-14

## Kontekst

Właściciel wybrał OpenStreetMap bez konta i klucza (decyzja 2026-12-14). W projekcie są już
`leaflet` 1.9 i `react-leaflet` 4 (`package.json`) oraz `src/lib/geocode.ts` (Nominatim) i
`src/components/driver/DeliveryMap.tsx`. Stan obecny ma trzy problemy: mapa trasy woła Nominatim w
pętli przy każdym wyświetleniu (limit usługi: 1 zapytanie na sekundę), ikony pinezek ładują się z
`cdnjs.cloudflare.com`, a `geocodeAddress` nie ma limitu czasu. Obszar ryzyka „Integracje
zewnętrzne” ma w specyfikacji ocenę `tak`.

## Decyzja

1. Kafelki: `https://tile.openstreetmap.org/{z}/{x}/{y}.png` z atrybucją „© autorzy OpenStreetMap”
   (link do `openstreetmap.org/copyright`) na każdej mapie. Bez nowych zależności i bez zmiany wersji
   (ADR-029).
2. Jeden wspólny moduł mapy `src/components/mapa/` (kontener z atrybucją, ikony pinezek z
   `leaflet/dist/images` importowane do bundla, pinezka numerowana) używany przez W-79, W-80 i W-81;
   `DeliveryMap.tsx` przechodzi na ten moduł.
3. Wyszukiwanie (Nominatim) wyłącznie na kliknięcie „Znajdź na mapie” (W-79 R5) i przy przypisaniu
   kierowcy do lokalizacji bez współrzędnych (ADR-035 pkt 3). Nigdy przy wyświetlaniu mapy.
   `geocodeAddress` dostaje limit czasu 8 s (`AbortController`), `countrycodes=pl`, `limit=1`,
   nagłówek identyfikujący aplikację bez danych osobowych, rozróżnia wynik pusty od błędu (różne
   komunikaty W-79), a błąd loguje `console.warn` z kodem, bez adresu.
4. Testy nie zależą od sieci OSM: Vitest z atrapą `geocodeAddress` i lekką atrapą kontenera mapy;
   Playwright przechwytuje `nominatim.openstreetmap.org` (`page.route`) i kafelki
   (`tile.openstreetmap.org`, pusta odpowiedź), sprawdza zapisane współrzędne i brak zapytań do
   Nominatim przy wyświetleniu trasy.
5. Nawigacja: link `https://www.google.com/maps/dir/?api=1&destination=LAT,LNG` (bez współrzędnych:
   zakodowany adres), otwierany w nowej karcie z `rel="noopener noreferrer"`; bez klucza Google.
6. Widok „Mapa punktów” (W-81) w matrycy widoków (ADR-031 pkt 5): klucz `admin.mapa_punktow` w
   `src/lib/widoki.ts` (grupa „Katalog”, role domyślne `ceo`; administrator ma widoki panelu zawsze) i
   wiersz matrycy `('admin.mapa_punktow', 'ceo')`, `dozwolony = true`, w osobnej migracji
   `<ts>_n14_widok_mapa_punktow.sql` zadania T56 (`db_migracja: true`). Rejestr i matryca zmieniają się
   w jednym PR, więc test zgodności rejestru z migracjami jest zielony po każdym zadaniu; migracja T53
   zostaje bez matrycy. Migracja tylko dodaje wiersz (`on conflict do nothing`), zgodna wstecz: stara
   wersja aplikacji nie zna widoku i go nie pokazuje. Test rejestru
   (`tests/jednostkowe/widoki-rejestr.test.ts`) czyta pary z migracji n12 i n14; liczby w testach
   rejestru, nawigacji i pgTAP n12 rosną o jeden widok i jedną parę (42→43 widoki matrycy, 73→74 pary,
   administrator 18→19 widoków, Prezes 17→18).

## Rozważane opcje

- Google Maps JavaScript API z Places: lepsze wyszukiwanie, ale konto, klucz i karta płatnicza;
  odrzucone przez właściciela.
- MapLibre z kafelkami wektorowymi: nowa zależność i dostawca kafelków; bez korzyści dla N14.
- Własny serwer kafelków i Nominatim: koszt utrzymania nieuzasadniony przy kilkudziesięciu punktach.

## Konsekwencje

- Polityka użycia OSM: ruch rzędu kilkudziesięciu użytkowników mieści się w zasadach kafelków i
  Nominatim; przy wzroście ruchu (produkcja, wielu kierowców) do rozważenia płatny dostawca kafelków
  w zgodnym API Leaflet (zmiana adresu kafelków) — zapis w dokumentacji wydania.
- Dowody (kryteria zadań): walidacja wejścia wyszukiwania (pusty adres), obsługa błędu, limitu (429) i
  limitu czasu z komunikatami W-79; test z atrapą usługi (bez sandboksa dostawcy: OSM nie ma
  środowiska testowego); brak ikon z CDN (`grep cdnjs src/` pusty).
- Dane: do Nominatim trafia tylko adres punktu firmowego, do Google Maps współrzędne albo adres po
  kliknięciu użytkownika.
