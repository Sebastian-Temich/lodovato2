# ADR-035: Współrzędne lokalizacji i źródło miejsca punktu trasy (N14)

Status: proponowana
Data: 2026-12-14

## Kontekst

N14 (W-79, W-80) daje punktom POS i B2B miejsce na mapie wskazane przez administratora. Dziś
`pos_locations` ma tylko adres tekstowy. `delivery_points` ma kolumny `lat` i `lng` (migracja
`20260306155214_…`), wypełniane przy przypisaniu kierowcy z wyszukiwania adresu (`useLogistics.ts`,
`geocodeAddress` przed RPC `przypisz_trase`, ADR-022), a `DeliveryMap.tsx` dla punktów bez
współrzędnych szuka adresu przy każdym wyświetleniu. Review specyfikacji (PR #187) wskazało przypadek:
administrator uzupełnia albo przesuwa pinezkę po przypisaniu kierowcy, a punkt trasy ma stare
współrzędne albo żadnych.

Obszar ryzyka „Migracje bazy produkcyjnej” ma w specyfikacji ocenę `tak`.

## Decyzja

1. Migracja expand `<ts>_n14_wspolrzedne_lokalizacji.sql` dodaje do `public.pos_locations` kolumny
   `lat double precision NULL` i `lng double precision NULL` (te same nazwy co w `delivery_points`) z
   ograniczeniami: `lat` od −90 do 90, `lng` od −180 do 180, obie puste albo obie wypełnione
   (`CHECK ((lat IS NULL) = (lng IS NULL))`). Bez wartości domyślnych, bez zmiany istniejących wierszy,
   bez nowych polityk: kolumny dziedziczą polityki SELECT i UPDATE `pos_locations` (odczyt dla ról z
   dostępem jak dziś, zapis tylko administrator i prezes). Mapa dla typów `pos` i `b2b_virtual`
   (W-79 R1) to reguła ekranu, nie ograniczenie bazy; zmiana typu na inny czyści współrzędne w
   zapisie z ekranu (W-79 R6).
2. Źródło miejsca punktu trasy przy wyświetlaniu (rozstrzyga uwagę review): ekran trasy, „Auto” i
   „Kompletacja” biorą współrzędne z lokalizacji odbiorcy (`delivery_points.location_id` →
   `pos_locations.lat/lng`, odczyt na żywo), a dopiero gdy lokalizacja ich nie ma, z
   `delivery_points.lat/lng` (stare punkty). Pinezka uzupełniona albo przesunięta po przypisaniu
   kierowcy działa od razu, bez migracji danych tras.
3. Przypisanie kierowcy (`useLogistics.ts`) przekazuje do `przypisz_trase` współrzędne lokalizacji
   odbiorcy, a `geocodeAddress` woła tylko, gdy lokalizacja ich nie ma (zgodność wstecz, W-80 R5).
   Sygnatura `przypisz_trase` bez zmian.
4. Zmiany na żywo (ADR-033): `pos_locations` jest już w mapie `src/lib/naZywo.ts`; klucze zapytań tras,
   „Auto” i „Kompletacji” dopisuje zadanie W-80, żeby zmiana pinezki odświeżała mapę.
5. Typy: `src/integrations/supabase/types.ts` dostaje tylko dwie kolumny `pos_locations`.

## Rozważane opcje

- Kolumna `geography(Point)` z PostGIS: wymaga rozszerzenia i zmian zapytań; dla kilkudziesięciu
  punktów bez zapytań przestrzennych zbędna.
- Kopia współrzędnych tylko przy przypisaniu (bez odczytu z lokalizacji): pinezka uzupełniona po
  przypisaniu nie trafia do trwającej trasy; odrzucone (uwaga review).
- Aktualizacja `delivery_points` wyzwalaczem po zmianie lokalizacji: zmienia dane historyczne tras i
  dodaje logikę w bazie; odczyt na żywo z pkt 2 daje ten sam efekt prościej.

## Konsekwencje

- Zgodność wstecz: stara aplikacja (Lovable) nie czyta nowych kolumn; istniejące lokalizacje i punkty
  tras działają bez zmian.
- Dowody (kryteria zadań): `supabase db reset` od zera; pgTAP `n14_wspolrzedne.sql`: kolumny,
  ograniczenia zakresu i pary, zapis przez administratora i Prezesa (`is_admin_or_ceo`), odmowa zapisu dla ról bez UPDATE
  `pos_locations`, odczyt kierowcy i logistyka; `katalog.sql` z nowymi kolumnami.
- Cofnięcie: kolumny są opcjonalne; ekran bez nich wraca do wyszukiwania adresu. Usunięcie kolumn
  dopiero w kolejnym wydaniu (contract) po decyzji.
