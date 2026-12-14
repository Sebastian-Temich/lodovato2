# Plan: N14 Mapa lokalizacji

Źródło: `docs/00-intake/specyfikacja.md` w rewizji 7fd21d1. Wymagania przywołujemy numerami `W-NN`.
Etap `04-plan`: krótka architektura i plan kamieni milowych w jednym dokumencie. Zadania rozpisuje
etap `06-zadania` (`docs/06-zadania/zadania.yaml`).

Plan opisuje zmianę względem architektury poprzedniego cyklu
(`docs/cykle/M14-porzadki-e2e/04-plan/plan.md`) i powtarza tylko to, co N14 zmienia.
Numeracja: ADR-035–036, kamienie M21–M22, zadania T53–T57 (N13 skończyło na ADR-034, M20, T52).

Odpowiedzi właściciela na paczkę pytań 1 (2026-12-14, „Zgadzam się” na wszystkie propozycje), wpisane
w karty jako reguły: 1 pinezka opcjonalna (W-79 R2); 2 mapa tylko dla POS i B2B (W-79 R1); 3 „Znajdź na
mapie” i przeciąganie pinezki, adres bez zmian (W-79 R3, R4); 4 jedna mapa trasy dnia z numerami
(W-80 R1); 5 „Nawiguj” do Google Maps (W-80 R2); 6 logistyka: mapa w „Auto” i mapka w „Kompletacji”
(W-80 R3); 7 widok „Mapa punktów” z filtrem, domyślnie administrator i prezes (karta W-81).

## Architektura

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania |
|---|---|---|---|
| Moduł mapy (kontener, atrybucja, ikony z bundla, pinezka numerowana) | Biblioteka `src/components/mapa/`, używana przez W-79–W-81 (ADR-036 pkt 2) | Styl kart designu v2 | W-79, W-80, W-81 |
| Wybór miejsca punktu | `/admin?widok=lokalizacje` (`admin.lokalizacje`), „Dodaj lokalizację” (`AddLocationModal.tsx`) i edycja (`EditLocationModal.tsx`) | `docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/` (okna i karty); mapa: brak w designie, Z1–Z3 | W-79 |
| Mapa trasy i „Nawiguj” | `/logistics?widok=trasy` (`logistyka.trasy`, `LogisticsDriverRoute.tsx`, `DeliveryMap.tsx`) | Jak wyżej; mapa istnieje w kodzie | W-80 |
| Mapa trasy auta | `/logistics?widok=auto` (`logistyka.auto`, `LogisticsVehicle.tsx`) | Jak wyżej; brak w designie | W-80 |
| Mapka zlecenia | `/logistics?widok=kompletacja` (`logistyka.kompletacja`, `LogisticsPickingQueue.tsx`), „Pokaż na mapie” | Jak wyżej; Z5 | W-80 |
| Mapa punktów | Nowy widok `admin.mapa_punktow` w `src/lib/widoki.ts` (grupa „Katalog”, obok „Lokalizacje”) z wierszem matrycy dla Prezesa (ADR-036 pkt 6), `/admin?widok=mapa_punktow`, montowany w `src/pages/AdminDashboard.tsx`; „Szczegóły” otwiera `AdminLocationDetailSheet.tsx` | Układ biurowy designu v2 (`src/components/uklad/`); Z6 | W-81 |

### Model danych

Migracje są zgodne wstecz (expand/contract): poprzednia wersja aplikacji działa na nowym schemacie.
Dwie nowe migracje, każda w zadaniu z `db_migracja: true`:

1. `<ts>_n14_wspolrzedne_lokalizacji.sql` (T53, ADR-035): kolumny `pos_locations.lat` i
   `pos_locations.lng` (`double precision NULL`), ograniczenia zakresu i pary. Bez zmian danych,
   polityk i funkcji.
2. `<ts>_n14_widok_mapa_punktow.sql` (T56, ADR-036 pkt 6): wiersz matrycy widoków
   `('admin.mapa_punktow', 'ceo')`, włączony. Tylko dodanie wiersza; tabela, polityki i funkcje matrycy
   bez zmian.

Źródło miejsca punktu trasy przy wyświetlaniu: lokalizacja odbiorcy, a bez niej
`delivery_points.lat/lng` (ADR-035 pkt 2). `przypisz_trase` bez zmiany sygnatury; ekran przekazuje
współrzędne lokalizacji, a wyszukiwanie adresu tylko bez nich (ADR-035 pkt 3). Seed `supabase/seed.sql`
bez zmian: dane testowe z pinezkami powstają w fiksturach e2e.

### Integracje

OpenStreetMap: kafelki i Nominatim bez konta i klucza (ADR-036). Wyszukiwanie tylko na kliknięcie i
przy przypisaniu kierowcy do lokalizacji bez współrzędnych; limit czasu 8 s; testy z atrapą usługi.
Google Maps tylko jako link „Nawiguj”. Bez nowych zależności (Leaflet i react-leaflet są w projekcie).

### Bezpieczeństwo

- Auth i RLS (ocena `nie`): współrzędne dziedziczą polityki `pos_locations` (odczyt dla zalogowanych,
  zapis administrator i prezes, `is_admin_or_ceo`). pgTAP sprawdza zapis administratora i Prezesa
  oraz odmowę dla ról bez UPDATE (ADR-035).
- Widok W-81 w matrycy widoków (ADR-031): administrator zawsze, Prezes przez wiersz matrycy z migracji
  T56, który administrator może wyłączyć na ekranie „Uprawnienia” (ADR-036 pkt 6).
- Dane osobowe: brak (punkty firmowe); do Nominatim trafia tylko adres punktu, logi bez adresu
  (ADR-036 pkt 3). Sekrety: brak.

### Środowiska i droga na produkcję

Bez zmian (ADR-002): LOCAL i CI na lokalnym Supabase, PROD to Lovable i stara baza bez dostępu agentów.
Kod N14 trafi do Lovable przez synchronizację GitHuba; na starej bazie bez kolumn N14 ekran musi
działać: zapytania o `lat/lng` lokalizacji obsługują brak kolumny jak brak współrzędnych (zapas jak
ADR-033 pkt 4). Staging i nowa baza w chmurze: zlecenie produkcyjne (decyzja 2026-12-14).

### Decyzje

- ADR-035 Współrzędne lokalizacji i źródło miejsca punktu trasy — `adr/ADR-035-wspolrzedne-lokalizacji-n14.md`
- ADR-036 Mapy OpenStreetMap i wyszukiwanie adresów — `adr/ADR-036-mapy-openstreetmap-n14.md`

Obowiązują dalej ADR-001–034, w szczególności ADR-002, ADR-022 (`przypisz_trase`), ADR-029 (wersje
zależności), ADR-031 (matryca widoków), ADR-032 (układy) i ADR-033 (zmiany na żywo).

## Kamienie milowe

Projekt ma szkielet od M1; N14 nie zaczyna od szkieletu. Kamienie to pionowe przekroje; ostatnie
zadanie M22 to dokumentacja wydania.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M21 | Miejsce punktu i nawigacja | Administrator wskazuje pinezkę punktu POS i B2B; kierowca i logistyka widzą trasę na mapie bez wyszukiwania i nawigują do pinezki; pinezka uzupełniona po przypisaniu działa od razu. Zadania T53–T55 | W-79, W-80 | Plan zaakceptowany |
| M22 | Mapa punktów i wydanie | Widok „Mapa punktów” z filtrem; dokumentacja wydania N14. Zadania T56–T57 | W-81 | M21 zamknięty (wspólny moduł mapy z T54) |

### Zarys zadań (rozpisuje `06-zadania`)

| ID | Zadanie | Kamień | Wymagania | Zależności | db | Pliki (własne) |
|---|---|---|---|---|---|---|
| T53 | Migracja współrzędnych lokalizacji z pgTAP | M21 | W-79/K6 | — | tak | `supabase/migrations/<ts>_n14_wspolrzedne_lokalizacji.sql`, `supabase/tests/n14_wspolrzedne.sql`, `supabase/tests/katalog.sql` (wpis kolumn), `src/integrations/supabase/types.ts` (dwie kolumny) |
| T54 | Wybór miejsca punktu na mapie i moduł mapy | M21 | W-79/K1–K5 | T53 | nie | `src/components/mapa/` (nowy), `src/lib/geocode.ts`, `src/components/admin/AddLocationModal.tsx`, `src/components/admin/EditLocationModal.tsx`, `src/components/admin/LocationsList.tsx`, `src/hooks/useAdmin.ts` (dodanie i edycja lokalizacji oraz lista lokalizacji z `lat/lng`), testy komponentów, `e2e/admin/W-79-*.spec.ts` |
| T55 | Mapa trasy, „Nawiguj”, mapa auta i mapka zlecenia | M21 | W-80/K1–K6 | T54 | nie | `src/components/driver/DeliveryMap.tsx`, `src/components/logistics/LogisticsDriverRoute.tsx`, `LogisticsVehicle.tsx`, `LogisticsPickingQueue.tsx`, `src/hooks/useDeliveries.ts`, `src/hooks/useLogistics.ts` (przypisanie: współrzędne lokalizacji), `src/lib/naZywo.ts` (klucze), testy, `e2e/operacje/W-80-*.spec.ts` |
| T56 | Widok „Mapa punktów” z wierszem matrycy | M22 | W-81/K1–K4 | T54, T55 | tak | `supabase/migrations/<ts>_n14_widok_mapa_punktow.sql`, `supabase/tests/n14_widok_mapa_punktow.sql` (nowy), `supabase/tests/n12_uprawnienia_widokow.sql` (liczby par i widoków), `src/lib/widoki.ts` (wpis widoku), `src/pages/AdminDashboard.tsx`, `src/components/admin/MapaPunktow.tsx` (nowy), `tests/jednostkowe/widoki-rejestr.test.ts` (pary z migracji n12 i n14), `tests/jednostkowe/widoki.test.ts` (liczby), testy panelu administracji, `e2e/admin/W-81-*.spec.ts` |
| T57 | Dokumentacja wydania N14 | M22 | wszystkie (sprawdzenie granic) | T53–T56 | nie | `docs/wydanie/techniczna/wydanie-N14.md`, `docs/wydanie/produktowa/N14.md`, `docs/uzytkownik/` (administrator, kierowca, logistyka: mapa), `README.md` („Środowiska”: OSM) |

Pary wspólnych plików rozwiązane zależnością: `types.ts` i `katalog.sql` tylko T53; `src/components/mapa/`
i `geocode.ts` właścicielem T54, T55 i T56 tylko z nich korzystają; `useLogistics.ts`, `naZywo.ts` tylko
T55; `useAdmin.ts` i `LocationsList.tsx` tylko T54 (T56 czyta listę lokalizacji z `lat/lng` z T54);
`widoki.ts`, `AdminDashboard.tsx`, testy rejestru widoków i `n12_uprawnienia_widokow.sql` tylko T56;
testy panelu administracji po T55 (T56 zależy od T55). Migracje T53 i T56 idą osobno (`db_migracja`).

## Zadania właściciela

N14 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`).

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-035–036, kamienie M21–M22, zadania T53–T57) | `06-zadania` | Wiadomość do orkiestratora |
| Uzupełnienie pinezek istniejących punktów w edycji lokalizacji | po wdrożeniu N14 na produkcję | Poza zleceniem; bez pinezki nawigacja po adresie |
| Konta prod (nowy Supabase Cloud UE), staging i `STAGING_DB_URL`, domena i DNS, zmienne prod | zleceniem produkcyjnym | Decyzja 2026-12-14: staging przy produkcji; wraz z nim ocena ruchu do kafelków OSM (ADR-036) |
| Nie publikować w Lovable i nie migrować bazy w chmurze bez osobnej decyzji | po odbiorze N14 | Nowy kod działa na starej bazie bez kolumn N14 |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Leaflet nie renderuje się w jsdom (Vitest) | Brak testów komponentów mapy | Lekka atrapa kontenera mapy w testach, logika (pinezka, współrzędne, linki) poza komponentem Leaflet; e2e w CI z prawdziwym Leaflet | orkiestrator (T54) |
| Testy e2e zależą od sieci OSM | Niestabilne CI | `page.route` dla Nominatim i kafelków (ADR-036 pkt 4) | orkiestrator (T54, T55) |
| Limit Nominatim (1/s) przy wielu kliknięciach albo przypisaniach | Błąd wyszukiwania | Blokada przycisku na czas wyszukiwania i 1 s; przypisanie bez wyszukiwania, gdy lokalizacja ma pinezkę | orkiestrator (T54, T55) |
| Nowy kod na starej bazie bez kolumn (Lovable) | Błąd zapytania lokalizacji | Zapytanie odporne na brak kolumny (zapas), sprawdzone testem z atrapą błędu PostgREST | orkiestrator (T54, T55) |
| Ruch do kafelków OSM po produkcji | Ograniczenie przez OSM | Ocena przy zleceniu produkcyjnym; zmiana adresu kafelków bez zmiany kodu mapy (ADR-036) | właściciel |

## Scenariusze odbioru

Scenariusze sprawdza CI na PR zadań T53–T57; właściciel odbiera na wynikach CI, raportach i
dokumentacji wydania, a opcjonalnie lokalnie (`README.md`, „Uruchomienie”).

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Kolumny współrzędnych | Job `baza` (`n14_wspolrzedne.sql`, `katalog.sql`) na PR T53 | Kolumny opcjonalne; zakres i para wymuszone; zapis administratora i Prezesa, odmowa ról bez UPDATE; stare lokalizacje bez zmian | W-79/K6 | M21 |
| O-2 | Pinezka nowego punktu | Job `e2e` (`W-79-*.spec.ts`, atrapa Nominatim) i `test` na PR T54 | „Znajdź na mapie” stawia pinezkę, „Dodaj” zapisuje współrzędne; adres bez zmian | W-79/K1, K2 | M21 |
| O-3 | Punkt bez pinezki i błędy wyszukiwania | Job `test` na PR T54 | Zapis bez pinezki działa; pusty wynik i błąd mają komunikaty z karty; mroźnia i auto bez mapy | W-79/K3–K5 | M21 |
| O-4 | Trasa kierowcy na mapie | Job `e2e` (`W-80-*.spec.ts`) i `test` na PR T55 | Ponumerowane pinezki w kolejności; zero zapytań do Nominatim przy wyświetleniu; „Brak lokalizacji na mapie” dla punktu bez pinezki | W-80/K1, K3 | M21 |
| O-5 | Nawigacja i przypisanie | Job `test` na PR T55 | „Nawiguj” z współrzędnymi albo adresem; przypisanie bierze współrzędne lokalizacji bez wyszukiwania; pinezka dodana po przypisaniu widoczna na trasie | W-80/K2, K4 | M21 |
| O-6 | Logistyka: auto i zlecenie | Job `test` i `e2e` na PR T55 | Mapa trasy w „Auto”; „Pokaż na mapie” w „Kompletacji” | W-80/K5, K6 | M21 |
| O-7 | Mapa punktów | Job `test`, `baza` (`n14_widok_mapa_punktow.sql`) i `e2e` (`W-81-*.spec.ts`, wejście z menu) na PR T56 | Widok w menu administracji; filtr B2B; „Szczegóły” otwiera lokalizację; licznik punktów bez pinezki; para (Mapa punktów, Prezes) w matrycy i do wyłączenia na ekranie „Uprawnienia” | W-81/K1–K4 | M22 |
| O-8 | Granice N14 i dokumentacja | `git diff` po T57, `grep -rn cdnjs src/`, dokumentacja wydania | Zmienione tylko pliki z „Zakresu autoryzacji”; istniejące migracje bez zmian; ikony bez CDN; dokumentacja z migracją, cofnięciem i zasadami OSM | W-79–W-81 | M22 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamienie M21 i M22 zlecenia N14 (zadania T53–T57 i ewentualne QA kamieni).
- Zakres: W-79–W-81 w granicach ADR-035 i ADR-036. Zmiany wyłącznie w plikach z kolumny „Pliki
  (własne)” zarysu zadań: dwie nowe migracje `supabase/migrations/<ts>_n14_wspolrzedne_lokalizacji.sql`
  (T53) i `<ts>_n14_widok_mapa_punktow.sql` (T56, tylko wiersz matrycy widoków), nowe pgTAP
  `supabase/tests/n14_*.sql`, wpis w `katalog.sql`, dwie kolumny w `types.ts`; pliki `src/` z zarysu,
  nowy katalog `src/components/mapa/`, nowe testy komponentów i `e2e/**/W-79|W-80|W-81-*.spec.ts`;
  istniejące testy tylko tam, gdzie zmienia się zachowanie mapy lub przypisania, oraz liczby widoków i
  par w `tests/jednostkowe/widoki-rejestr.test.ts`, `tests/jednostkowe/widoki.test.ts` i
  `supabase/tests/n12_uprawnienia_widokow.sql` (T56, ADR-036 pkt 6); każda zmiana opisana w raporcie;
  `docs/wydanie/*/N14*`, `docs/uzytkownik/`, `README.md` („Środowiska”), raporty `docs/07-realizacja/T-NR.md`.
  Bez zmian: istniejące migracje, `seed.sql`, porty, wersje zależności (`package.json`,
  `pnpm-lock.yaml`, `pnpm-workspace.yaml`), `.github/workflows/`, konfiguracje Vite, Vitest, ESLint,
  Playwright, pozostałe edge functions i pliki spoza listy. Dostępy: lokalny Supabase i runnery GitHuba;
  usługi OSM tylko z przeglądarki użytkownika, nie z CI. Płatne usługi: brak.
- Do kiedy: do odbioru zlecenia N14 przez właściciela.
- Wymaga nowej decyzji właściciela: inny dostawca map albo klucz; nowa zależność; śledzenie kierowcy,
  optymalizacja trasy; mapa dla innych ról niż w kartach; zmiany uprawnień; dostęp do bazy w chmurze;
  publikacja albo zmiany w Lovable.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-14T22:09Z (UTC): 0 błędów. Docker działa, gh, git, claude i codex
zalogowane, wolne 52 GB, `porty.md` jest. Uwagi bez wpływu na plan: kopia Obsidian lodovato różni się
od origin, repo `sh-test-adopt` do usunięcia (orkiestrator). Testy e2e i integracyjne tylko w CI;
lokalna baza przez `shctl db` (blok portów 55521–55529).

## Pytania do właściciela

Brak nowych pytań. Decyzja techniczna do wglądu przy akceptacji:

| Nr | Decyzja (propozycja) | Dlaczego | Skutek innego wyboru |
|---|---|---|---|
| 1 | Trasa zawsze czyta aktualną pinezkę punktu, a zapisane przy przypisaniu współrzędne tylko jako zapas (ADR-035 pkt 2) | Uzupełnione po wdrożeniu pinezki działają od razu, także na trwających trasach | Kopia tylko przy przypisaniu: nowa pinezka widoczna dopiero w kolejnej trasie |

## Następny krok

Właściciel akceptuje plan (ADR-035–036; kamienie M21–M22; zadania T53–T57 z zależnościami) wiadomością
do orkiestratora „akceptuję plan N14”.
