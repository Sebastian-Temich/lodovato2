# Wydanie N14: mapa lokalizacji (techniczne)

Zlecenie N14, kamienie M21–M22, zadania T53–T57 (issue #190–#194); ADR-035, ADR-036. Wymagania
W-79–W-81 (karty `docs/00-intake/funkcje/W-79.md`–`W-81.md`). Plan: `docs/04-plan/plan.md`. Raporty
zadań: `docs/07-realizacja/T-190.md`–`T-194.md`. Dowody granic całego N14 (wyjście komend):
`T-194.md`, „Testy”.

## Co zmieniono

Kolejność według merge'a na `main`. Commity zadań na `main` to squash-merge PR. Punkt odniesienia
„przed N14”: `f11513c` (ostatni commit `main` przed merge'em pierwszego zadania N14, rodzic `4a72137`).

| Zadanie (issue), PR, commit | Wymagania | Zmiana | Pliki (skrót) |
|---|---|---|---|
| T53 (#190), PR #195, `4a72137` | W-79/K6 | Migracja: kolumny `pos_locations.lat`, `lng` z ograniczeniami zakresu i pary | `supabase/migrations/20261214223624_n14_wspolrzedne_lokalizacji.sql`, pgTAP `n14_wspolrzedne.sql` (26 asercji), `katalog.sql` (plan 54→56), `types.ts` (dwie kolumny) |
| T54 (#191), PR #196, `253578a` | W-79/K1–K5 | Wspólny moduł mapy, wybór miejsca w oknach „Dodaj lokalizację” i edycji, `wyszukajAdres` z limitem 8 s, zapas dla bazy bez kolumn (42703) | `src/components/mapa/` (nowy), `src/lib/geocode.ts`, `AddLocationModal.tsx`, `EditLocationModal.tsx`, `LocationsList.tsx`, `useAdmin.ts`, `geocode.test.ts`, `w79-mapa-lokalizacji.test.tsx`, e2e `W-79-mapa-lokalizacji.spec.ts` |
| T55 (#192), PR #197, `422fb77` | W-80/K1–K6 | Mapa trasy bez wyszukiwania (ikony z bundla, numery, licznik), „Nawiguj” do Google Maps, mapa w „Auto”, „Pokaż na mapie” w „Kompletacji”, przypisanie kierowcy ze współrzędnymi lokalizacji | `DeliveryMap.tsx`, `DeliveryList.tsx` (decyzja w T-192), `LogisticsDriverRoute.tsx`, `LogisticsVehicle.tsx`, `LogisticsPickingQueue.tsx`, `useDeliveries.ts`, `useLogistics.ts`, `naZywo.ts`, `w80-mapa-trasy.test.tsx`, `w80-przypisanie.test.ts`, `KompletacjaKolumny.test.tsx` (atrapa, decyzja w T-192), e2e `W-80-mapa-trasy.spec.ts` |
| T56 (#193), PR #198, `6844f56` | W-81/K1–K4 | Widok „Mapa punktów” (`admin.mapa_punktow`) z filtrem, migracja wiersza matrycy dla Prezesa | `supabase/migrations/20261215132354_n14_widok_mapa_punktow.sql`, pgTAP `n14_widok_mapa_punktow.sql` (9), `n12_uprawnienia_widokow.sql` (liczby), `widoki.ts`, `AdminDashboard.tsx`, `MapaPunktow.tsx` (nowy), testy rejestru i nawigacji (liczby, decyzja w T-193), e2e `W-81-mapa-punktow.spec.ts`, `W-63-panel-v2.spec.ts`, `e2e/wspolne/menu.ts` |
| T57 (#194) | O-8 (W-79–W-81) | Ta dokumentacja i sprawdzenie granic | `docs/wydanie/techniczna/wydanie-N14.md`, `docs/wydanie/produktowa/N14.md`, `docs/uzytkownik/administrator.md`, `kierowca.md`, `logistyka.md`, `README.md` („Środowiska”), `docs/07-realizacja/T-194.md` |

### Granice (scenariusz O-8)

`git diff --name-status f11513c 436d2dd` (`436d2dd` = `main` przy starcie T57) wypisuje wyłącznie pliki
zadań T53–T56 i pliki wspólne orkiestratora (`CHANGELOG.md`, `docs/Projekt.md`, `docs/historia.md`,
`docs/decyzje.md`, `docs/metryki.md`, `docs/backlog-drobne.md`, `docs/06-zadania/index.md`). Pełna lista
w `T-194.md`.

| Sprawdzenie | Wynik |
|---|---|
| Pliki zadań wobec „Zakresu autoryzacji” planu | W zakresie: pliki z kolumny „Pliki (własne)”, nowe testy, e2e `W-79`/`W-80`/`W-81-*.spec.ts`, liczby widoków i par. Poza dosłowną listą, każdy z decyzją w raporcie zadania: `src/components/driver/DeliveryList.tsx` („Brak lokalizacji na mapie” i „Nawiguj” na liście, T-192), `src/components/logistics/KompletacjaKolumny.test.tsx` (atrapa nowego hooka, T-192), `src/components/admin/pulpit/PanelAdmina.test.tsx`, `src/hooks/useWidokiRoli.test.tsx`, `src/components/admin/AdminUprawnienia.test.tsx`, `e2e/wspolne/menu.ts`, `e2e/admin/W-63-panel-v2.spec.ts` (liczby i klucz nowego widoku, T-193) |
| Istniejące migracje | `git diff --name-status f11513c 436d2dd -- supabase/migrations` → tylko `A` dwóch migracji N14 |
| `seed.sql`, `config.toml` (porty), `.github/`, konfiguracje Vite, Vitest, ESLint, Playwright, `index.html`, `supabase/functions/`, `scripts/` | Bez zmian (ta sama komenda na tych ścieżkach nie wypisuje nic poza dwiema migracjami) |
| Zależności | `git diff --stat f11513c 436d2dd -- package.json pnpm-lock.yaml` pusty; `pnpm-workspace.yaml` bez zmian. Leaflet 1.9.4 i react-leaflet 4.2.1 były w projekcie |
| Ikony bez CDN | `grep -rn cdnjs src/` pusty; ten sam warunek sprawdza test „żaden plik w src/ nie odwołuje się do cdnjs” (`w80-mapa-trasy.test.tsx`) |

## Migracje

Dwie nowe migracje, obie expand (zgodne wstecz). Stosowane tylko lokalnie (`shctl db`) i w CI (job
`baza`); w bazie w chmurze nie były stosowane. Kolejność stosowania: według znaczników czasu, po
wszystkich wcześniejszych migracjach repo.

### `20261214223624_n14_wspolrzedne_lokalizacji.sql` (T53, ADR-035 pkt 1)

| Obiekt | Rodzaj | Opis |
|---|---|---|
| `public.pos_locations.lat` | kolumna nowa, `double precision NULL`, bez wartości domyślnej | Szerokość geograficzna miejsca punktu (stopnie dziesiętne); komentarz kolumny |
| `public.pos_locations.lng` | kolumna nowa, `double precision NULL`, bez wartości domyślnej | Długość geograficzna; komentarz kolumny |
| `pos_locations_lat_zakres` | `check (lat between -90 and 90)` | Naruszenie → `23514` |
| `pos_locations_lng_zakres` | `check (lng between -180 and 180)` | Naruszenie → `23514` |
| `pos_locations_wspolrzedne_para` | `check ((lat is null) = (lng is null))` | Obie puste albo obie wypełnione |

Bez nowych polityk, funkcji i grantów: kolumny dziedziczą polityki `pos_locations` (odczyt dla
zalogowanych z rolą, zapis administrator i Prezes przez `is_admin_or_ceo`). Istniejące wiersze mają NULL.
Bez indeksu na współrzędnych: brak zapytań filtrujących po nich (T-190, „Decyzje”). Mapa tylko dla typów
`pos` i `b2b_virtual` (oraz `b2b`) to reguła ekranu, nie bazy (W-79 R1).

### `20261215132354_n14_widok_mapa_punktow.sql` (T56, ADR-036 pkt 6)

| Obiekt | Rodzaj | Opis |
|---|---|---|
| Wiersz `public.uprawnienia_widokow` `('admin.mapa_punktow', 'ceo', true)` | `insert … on conflict (widok, rola) do nothing` | Prezes widzi widok domyślnie; administrator może go wyłączyć na ekranie „Uprawnienia”. Ponowne zastosowanie nie przywraca wyłączonego widoku. Tabela, polityki, granty i funkcje matrycy bez zmian. Matryca ma teraz 43 widoki i 74 pary |

## Źródło miejsca punktu trasy (ADR-035 pkt 2–3)

| Gdzie | Skąd współrzędne | Zapas |
|---|---|---|
| Trasa kierowcy („Trasy”), „Auto” (`useDriverDeliveries`, `useLogisticsDeliveries`) | Na żywo z lokalizacji odbiorcy: `delivery_points.location_id` → `pos_locations.lat/lng` | Lokalizacja bez współrzędnych (albo ukryta przez RLS, albo baza bez kolumn) → `delivery_points.lat/lng` zapisane przy przypisaniu; bez nich punkt „Brak lokalizacji na mapie” |
| „Pokaż na mapie” w „Kompletacji” (`useMiejscaOdbiorcow`, klucz `logistics-miejsca-odbiorcow`) | Punkt sprzedaży po `location_id`; klient B2B po najstarszej lokalizacji `b2b`/`b2b_virtual` (jak przy przypisaniu) | Odbiorca bez miejsca → przycisk się nie pokazuje |
| Przypisanie kierowcy (`useAssignToDriver` → `przypisz_trase`, sygnatura bez zmian) | Współrzędne lokalizacji odbiorcy przekazane do RPC, bez wyszukiwania | Lokalizacja bez współrzędnych albo baza bez kolumn → `geocodeAddress` jak przed N14; błąd wyszukiwania → punkt bez współrzędnych, przypisanie i tak się udaje |

Pinezka dodana albo przesunięta po przypisaniu działa od razu na trwającej trasie, bez migracji danych
tras. Zmiana `pos_locations` (Realtime, ADR-033) unieważnia też `driver-deliveries`, `logistics-deliveries`
i `logistics-miejsca-odbiorcow` (`src/lib/naZywo.ts`, test „zmiana pos_locations unieważnia klucze tras…”).
Wyświetlenie mapy nigdy nie wyszukuje adresu (W-80 R4; testy W-80/K1, K3 sprawdzają zero wywołań atrapy
`geocodeAddress` i `wyszukajAdres`, e2e liczy zero zapytań do `nominatim.openstreetmap.org`).

## OpenStreetMap: kafelki i wyszukiwanie (ADR-036)

| Usługa | Adres | Kiedy | Co wysyłamy |
|---|---|---|---|
| Kafelki | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` (`ADRES_KAFELKOW_OSM` w `src/components/mapa/stale.ts`) | Przy wyświetleniu każdej mapy, z przeglądarki użytkownika | Adres kafelka (bez danych użytkownika) |
| Nominatim | `nominatim.openstreetmap.org` (`wyszukajAdres` w `src/lib/geocode.ts`) | Tylko na kliknięcie „Znajdź na mapie” (W-79 R5) i przy przypisaniu kierowcy do lokalizacji bez współrzędnych | Tekst adresu punktu firmowego, `countrycodes=pl`, `limit=1` |
| Google Maps | `https://www.google.com/maps/dir/?api=1&destination=LAT,LNG` (bez współrzędnych: zakodowany adres) | Tylko po kliknięciu „Nawiguj”, nowa karta z `rel="noopener noreferrer"` | Współrzędne (6 miejsc po przecinku) albo adres punktu |

Zasady w kodzie:

- Każda mapa ma atrybucję „© autorzy OpenStreetMap” z linkiem do `openstreetmap.org/copyright`
  (`ATRYBUCJA_OSM`, W-79 R7). Atrybucji nie wolno usuwać ani zasłaniać.
- Ikony pinezek z `leaflet/dist/images` w bundlu, bez CDN.
- Wyszukiwanie: limit czasu 8 s (`AbortController`), przycisk zablokowany w trakcie i 1 s po wyszukiwaniu
  (zasada Nominatim: najwyżej 1 zapytanie na sekundę), wynik pusty odróżniony od błędu (różne komunikaty
  W-79), błąd logowany `console.warn` tylko z kodem (`http_429`, `limit_czasu`, `siec`, `odpowiedz`), bez
  adresu. Zamknięcie okna przerywa zapytanie.
- Bez wyszukiwania przy pisaniu i bez automatycznego uzupełniania pinezek istniejących punktów (W-79
  „Poza zakresem”): to masowe zapytania, których zasady Nominatim nie dopuszczają.
- Testy nie wołają OSM: Vitest z atrapą `wyszukajAdres` i `geocodeAddress`, Playwright przechwytuje
  `nominatim.openstreetmap.org` i `tile.openstreetmap.org` (`page.route`). CI nie łączy się z OSM.
- `prefers-reduced-motion: reduce` wyłącza animacje mapy (`src/components/mapa/ruch.ts`, iteracja 2 T54).

### Ruch po produkcji

Usługi OSM są darmowe, bez konta i klucza, ale z zasadami użycia (kafelki: brak masowego pobierania,
widoczna atrybucja; Nominatim: najwyżej 1 zapytanie na sekundę z aplikacji, bez wyszukiwania przy pisaniu).
Przy kilkudziesięciu punktach i kilkunastu użytkownikach (kierowcy oglądają trasę kilka razy dziennie)
ruch mieści się w tych zasadach (ADR-036, „Konsekwencje”). N14 nie mierzyło ruchu na produkcji i nie ma do
niej dostępu.

Do oceny przy zleceniu produkcyjnym (plan, „Ryzyka”; decyzja właściciela 2026-12-14):

- liczba kierowców i otwarć map dziennie wobec zasad kafelków OSM;
- przy wzroście ruchu albo odmowie OSM (kod 403/429 kafelków): płatny dostawca kafelków zgodny z Leaflet,
  co wymaga tylko zmiany `ADRES_KAFELKOW_OSM` i atrybucji w `src/components/mapa/stale.ts`; klucz
  dostawcy to nowa decyzja właściciela (plan, „Zakres autoryzacji”) i nowa zmienna w `.env.example`;
- Nominatim zostaje na wyszukiwanie ręczne; masowe uzupełnienie pinezek wymaga innej usługi i osobnej
  decyzji.

Brak kafelków nie blokuje pracy: pinezki, lista punktów, „Nawiguj” i zapis lokalizacji działają na szarym
tle mapy (W-79, W-80 „Błąd po naszej stronie”).

## Zgodność nowego kodu ze starą bazą

Stara baza w chmurze nie ma migracji N14 (ani wcześniejszych od M1, ADR-002). Kod N14 sam obsługuje brak
kolumn `lat/lng` w `pos_locations`:

| Ekran \ Baza | Stara baza (bez kolumn N14) | Nowa baza (lokalna/CI, z N14) |
|---|---|---|
| Stary ekran (przed N14) | Jak dziś | Nie czyta nowych kolumn ani nowego wiersza matrycy; lokalizacje i trasy jak dziś. Dowód: PR #195 (migracja z ekranami sprzed T54), przebieg 49414567181, pełne e2e zielone |
| Nowy ekran (N14) | **Lokalizacje:** odczyt z `lat, lng` kończy się `42703`, więc `useAdminLocations` czyta ponownie bez tych kolumn i daje `null` (test „stara baza bez kolumn (42703)…”); okna pokazują mapę bez pinezki. Zapis bez pinezki działa jak dziś; zapis z pinezką kończy się błędem („Błąd” przy dodaniu, „Nie udało się zapisać miejsca na mapie. Spróbuj ponownie.” przy edycji), dane punktu bez zmian. **Trasa, „Auto”:** odczyt miejsc lokalizacji z `42703`/`PGRST204` daje pustą mapę miejsc bez błędu, punkty biorą `delivery_points.lat/lng` (zapisane przez stare przypisania); bez nich „Brak lokalizacji na mapie” i nawigacja po adresie, bez wyszukiwania przy wyświetleniu. **Przypisanie kierowcy:** wyszukiwanie adresu jak dziś (test `w80-przypisanie.test.ts`, 42703). **„Kompletacja”:** przycisk „Pokaż na mapie” się nie pokazuje. **„Mapa punktów”:** wszystkie punkty bez miejsca, więc stan pusty z listą „Bez miejsca na mapie”. Stara baza nie ma też tabel matrycy N12, więc widok widzą role z rejestru (administrator i Prezes, wydanie N12, „Matryca uprawnień”). Nie sprawdzone na starej bazie (brak dostępu agentów) | Pełne N14. Dowód: przebieg 49553218998 (PR #198, kod równy `main` przy starcie T57): `test`, `integracja`, `e2e`, `baza` zielone |

Baza z migracjami N12 i N13, ale bez migracji `20261215132354_n14_widok_mapa_punktow.sql`: matryca nie ma
pary Prezesa, więc Prezes nie widzi „Mapy punktów”, administrator tak (T-193, „Ryzyka”).

## Testy i CI

Każdy PR N14 ma zielony pełny przebieg na swoim ostatnim commicie: workflow CI (`zakres`, `lint`,
`typecheck`, `test`, `build`, `audit`, `integracja`, `e2e`, `baza` przy zmianie `supabase/`) i workflow
SH (`check-dod`, `gitleaks`). Źródło: `gh pr view NR --json headRefOid,mergeCommit,statusCheckRollup`.

| Zadanie (issue) | PR | Ostatni commit PR | Merge | CI | SH | `baza` |
|---|---|---|---|---|---|---|
| T53 (#190) | #195 | `d39221d` | `4a72137` | 49414567181 | 49414567279 | zielony |
| T54 (#191) | #196 | `7c9acc8` | `253578a` | 49424397694 | 49424397804 | pominięty |
| T55 (#192) | #197 | `4ba6db9` | `422fb77` | 49543400547 | 49543400660 | pominięty |
| T56 (#193) | #198 | `d1277d0` | `6844f56` | 49553218998 | 49553219004 | zielony |

**Przebieg na kodzie równym `main`.** Przebieg 49553218998 (PR #198) testował `d1277d0`, który zawiera
wcześniejsze zadania N14 (`git merge-base --is-ancestor 422fb77 d1277d0`), a `git diff --stat d1277d0
436d2dd -- src e2e tests supabase package.json pnpm-lock.yaml playwright.config.ts scripts` jest pusty. Po
nim na `main` weszły tylko pliki wspólne orkiestratora i ta dokumentacja. Lokalnie na gałęzi T57:
`lint:prog` (140 przy progu 143), `typecheck`, `test` (72 pliki, 808 testów) i `build` zielone.

| Zadanie | pgTAP lokalnie (`shctl db test`) | Vitest lokalnie (`pnpm test`) |
|---|---|---|
| T53 | 26 plików, 2677 asercji (`n14_wspolrzedne.sql` 26, `katalog.sql` 56) | 65 plików, 708 testów |
| T54 | bez zmian w bazie | 69 plików, 763 testy (iteracja 2) |
| T55 | bez zmian w bazie | 71 plików, 791 testów |
| T56 | 27 plików, 2686 asercji (`n14_widok_mapa_punktow.sql` 9) | 72 pliki, 808 testów |

Job `baza` T53 i T56: migracje od zera z seedem, pgTAP, `db lint` i `db advisors` bez nowych ostrzeżeń.
Advisors dla `pos_locations` zgłaszają tylko `auth_rls_init_plan` trzech polityk sprzed N14 (T-190, „Drobne
uwagi”).

E2E N14 (tylko CI, chromium i webkit): `e2e/admin/W-79-mapa-lokalizacji.spec.ts` (pinezka zapisana w
`pos_locations`, adres bez zmian; „Mroźnia” bez mapy), `e2e/operacje/W-80-mapa-trasy.spec.ts` („Trasy”
kierowcy i „Auto” logistyka, pinezki „Punkt N: NAZWA”, zero zapytań do Nominatim),
`e2e/admin/W-81-mapa-punktow.spec.ts` (wejście z menu, filtr „B2B”, „Szczegóły”). Każdy przechwytuje OSM.

### `lint:prog` przed i po

| Stan | Błędy | Próg | Źródło |
|---|---|---|---|
| Przed N14 (`f11513c`) | 143 | 143 | `wydanie-N13.md` (stan po N13), raport T-190 |
| Po N14 (`436d2dd`) | **140** | 143 | lokalnie na gałęzi T57: „✖ 153 problems (140 errors, 13 warnings)”, „lint: 140 błędów, próg 143.” |

Spadek o 3 błędy `no-explicit-any` w T55 (`useDeliveries.ts`, stary `DeliveryMap.tsx`); jedno nowe
ostrzeżenie `react-refresh/only-export-components` (eksport `linkNawigacji` w `DeliveryMap.tsx`). Próg w
`scripts/lint-prog.mjs` zostaje 143 (zmiana skryptu poza zakresem N14).

### Zmienione oczekiwania istniejących testów

| Zadanie | Zmiana oczekiwania (celowa) |
|---|---|
| T53 | `katalog.sql`: kolumny `lat/lng` i lista CHECK `pos_locations`, `plan(56)` |
| T55 | `KompletacjaKolumny.test.tsx`: atrapa `useMiejscaOdbiorcow` (bez zmiany oczekiwań) |
| T56 | O jeden widok i jedną parę: `widoki.test.ts` (42→43 widoki matrycy, 73→74 pary, administrator 18→19, Prezes 17→18), `widoki-rejestr.test.ts` (pary z migracji n12 i n14), `n12_uprawnienia_widokow.sql` (73→74, 42→43), `PanelAdmina.test.tsx` (menu 18→19), `useWidokiRoli.test.tsx`, `AdminUprawnienia.test.tsx` (43 × 7 przełączników, 74 dozwolone), `W-63-panel-v2.spec.ts` (pozycja w menu) |

## Uruchomienie lokalne

Bez zmian względem `README.md`, „Uruchomienie”; nowe migracje stosuje `shctl db reset`:

1. `pnpm install --frozen-lockfile` (lock bez zmian w N14).
2. `shctl db start --projekt lodovato`, potem `shctl db reset --projekt lodovato` (wszystkie migracje z
   dwiema migracjami N14 i `supabase/seed.sql`). Seed nie ma pinezek: lokalizacje seeda są bez miejsca.
3. `.env.local` z `shctl db status --projekt lodovato` (wzór `.env.example`, bez nowych zmiennych w N14).
4. `pnpm dev --port 55526 --strictPort`. Mapy pobierają kafelki z `tile.openstreetmap.org` z przeglądarki
   (potrzebny internet); bez internetu mapa jest szara, reszta działa.
5. Pinezkę ustawia się w „Lokalizacje” › edycja punktu sprzedaży albo B2B › „Znajdź na mapie” albo
   kliknięcie mapy › „Zapisz”.

Nigdy baza w chmurze (ADR-002).

## Cofnięcie

Kolejność od ostatniej zmiany. Commity zadań to squash-merge, więc `git revert SHA` bez `-m`. Po każdym
kroku pełne CI (`workflow_dispatch`). Kod (kroki 2–3) i kolumny (krok 4) cofają się niezależnie: każdy
ekran sprzed N14 działa na bazie z migracjami N14, a ekran N14 na bazie bez nich (macierz wyżej). Wyjątek:
wiersz matrycy cofa się razem z widokiem (krok 1), bo test zgodności rejestru z migracjami tego wymaga.

1. **Mapa punktów (T56), jeden PR:** rewert PR #198 (`6844f56`), ale bez usunięcia pliku
   `supabase/migrations/20261215132354_n14_widok_mapa_punktow.sql` (migracji, którą baza mogła zastosować,
   nie usuwamy; plik przywracamy w tym samym commicie). W tym samym PR nowa migracja
   `delete from public.uprawnienia_widokow where widok = 'admin.mapa_punktow';` (komentarz w migracji T56),
   test rejestru czyta pary z n12, n14 i migracji cofającej (73 pary), a pgTAP
   `n14_widok_mapa_punktow.sql` zostaje usunięty albo sprawdza brak wiersza. Znika widok w menu
   administratora i Prezesa.
2. **Mapa trasy, „Nawiguj”, „Auto”, „Kompletacja” (T55):** rewert PR #197 (`422fb77`). Wraca wyszukiwanie
   adresów przy każdym wyświetleniu trasy, ikony z `cdnjs` i nawigacja po adresie. Rewert po kroku 1, bo
   T56 korzysta z modułu mapy w tej samej postaci.
3. **Wybór miejsca i moduł mapy (T54):** rewert PR #196 (`253578a`), po krokach 1–2 (T55 i T56 importują
   `src/components/mapa/` i `wyszukajAdres`). Okna lokalizacji wracają do samego adresu. Zapisane
   współrzędne zostają w bazie, ale ekran ich nie czyta.
4. **Kolumny współrzędnych (T53, ADR-035 „Cofnięcie”):** kolumny są opcjonalne i stary kod ich nie czyta,
   więc cofnięcie kodu ich nie wymaga. Usunięcie (contract) dopiero w kolejnym wydaniu, po decyzji
   właściciela, nową migracją: `alter table public.pos_locations drop constraint
   pos_locations_wspolrzedne_para, drop constraint pos_locations_lng_zakres, drop constraint
   pos_locations_lat_zakres, drop column lng, drop column lat;`. Kasuje wszystkie pinezki bez możliwości
   odtworzenia z repo.

Żadnej z istniejących migracji nie zmieniamy; cofnięcie bazy to zawsze nowa migracja.

## Skutki publikacji w Lovable i migracji w chmurze

Kod trafia do Lovable przez synchronizację z GitHubem. Publikacja i migracja starej bazy w chmurze tylko
osobną decyzją właściciela (`docs/decyzje.md`); N14 nie robi żadnej z nich (decyzja 2026-12-14: staging i
baza w chmurze przy zleceniu produkcyjnym).

- **Publikacja bez migracji bazy:** ekrany N14 działają bez pinezek (macierz wyżej). Trasa przestaje
  wyszukiwać adresy przy każdym wyświetleniu: punkty bez `delivery_points.lat/lng` pokazują „Brak
  lokalizacji na mapie” zamiast zgadniętej pinezki, „Nawiguj” prowadzi po adresie. Ustawienie pinezki
  kończy się błędem zapisu.
- **Migracja bazy bez publikacji:** stara aplikacja działa jak dziś (nie zna kolumn ani widoku).
- **Obie:** pełne N14. Dwie migracje N14 trzeba zastosować po wszystkich wcześniejszych migracjach repo
  (stara baza nie ma migracji od M1, więc to decyzja zlecenia produkcyjnego, ADR-002). Potem administrator
  uzupełnia pinezki istniejących punktów ręcznie (plan, „Zadania właściciela”).
- **Zależności:** bez zmian (`package.json`, lock), więc build Lovable jak dziś. Paczka JS 1,41 MB
  (`vite build`: `index-*.js` 1 409,12 kB, gzip 398,02 kB; po N13 1,38 MB).
- **Usługi zewnętrzne:** przeglądarki użytkowników łączą się z `tile.openstreetmap.org`,
  `nominatim.openstreetmap.org` i (po kliknięciu „Nawiguj”) z Google Maps. Bez kluczy i sekretów.
- Jeśli Lovable zaproponuje zmianę bazy, zależności albo dostawcy map, właściciel jej nie zatwierdza bez
  osobnej decyzji.

## Znany stan

- Lokalizacje seeda nie mają pinezek; dane z pinezkami zakładają fikstury e2e (plan, „Model danych”).
- Pinezka POS i B2B w „Mapie punktów” to własna ikona `L.divIcon` w `MapaPunktow.tsx`, nie w module
  `src/components/mapa/` (T-193).
- `ikonaNumerowana` nie ma tekstu alternatywnego w HTML; nazwę dostępną daje `title` markera („Punkt N:
  NAZWA”) (T-192).
- „Pokaż na mapie” nie zmienia etykiety po rozwinięciu; stan daje `aria-expanded` (T-192).
- Licznik „Bez miejsca na mapie: N” bez odmiany (tekst z kryterium W-81/K4), a „Bez lokalizacji na mapie: N
  punkt/punkty/punktów” na trasie z odmianą.
- `useAdminLocations` (lista i „Mapa punktów”) liczy też stany lokalizacji; pierwsze wejście wprost na mapę
  pobiera stany (T-193).
- Polityka „Admins can update locations” ma tylko `USING`; advisors `auth_rls_init_plan` dla polityk
  `pos_locations` (sprzed N14, T-190).
- `scripts/lint-prog.mjs`: próg 143 przy 140 błędach; można go obniżyć osobnym zadaniem.
- Karty W-79–W-81 mają założenia Z1–Z6 w statusie „do potwierdzenia”; zadania wdrożyły proponowane
  odpowiedzi (wygląd i rozmiar map, środek mapy, „Usuń pinezkę”, źródło miejsca, mapka zwinięta, układ
  „Mapy punktów”).
