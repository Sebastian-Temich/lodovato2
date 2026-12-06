# Wydanie N7: operacje wieloetapowe i numeracja partii (techniczne)

Zlecenie N7, issue #67 (T16), #68 (T17), #69 (T18), #70 (T19); ADR-022, ADR-023, ADR-024. Karty
W-34..W-40, wymaganie testowe W-41 (kryteria w specyfikacji). Raporty zadań:
`docs/07-realizacja/T-67.md`, `T-68.md`, `T-69.md`, `T-70.md`.

## Co zmieniono

Siedem operacji, które zapisywały dane w kilku krokach z przeglądarki albo z funkcji serwerowej, jest
teraz jedną funkcją bazy w jednej transakcji (wszystko albo nic). Numer partii nadaje baza. Ekran i
funkcja serwerowa wołają nowe funkcje, a na starej bazie (bez N7) zapisują krok po kroku jak przed N7,
z kontrolą błędu każdego kroku (zapis zapasowy, ADR-024 pkt 2–3).

| Operacja | Funkcja bazy | Zmieniany kod | Błąd, wymaganie |
|---|---|---|---|
| Rejestracja partii (F-14) | `zarejestruj_partie` | `src/hooks/useBatches.ts` (`useAddBatch`) | B-611, B-601; W-34 |
| Zmiana ilości dzisiejszej partii (F-14) | `zmien_ilosc_partii` | `useBatches.ts` (`useUpdateBatchQuantity`) | B-611, B-610; W-35 |
| Korekta i inwentaryzacja mroźni (F-08) | `adjust_freezer_stock`, `adjust_freezer_inventory_bulk` (`create or replace`, numer `ADJ-` z licznika) | brak (ekran bez zmian) | B-604; W-36 |
| Wydanie z mroźni (F-15) | `wydaj_z_mrozni` | `src/hooks/useInventory.ts` (`useTransferOut`), lista kierowców `src/hooks/useDrivers.ts` | B-612; W-37 |
| Załadunek, kompletacja, przypisanie trasy (F-16) | `zaladuj_zamowienie_b2b`, `skompletuj_zapotrzebowanie`, `przypisz_trase`, `lista_kierowcow`, kontrola rodzaju ruchu w `safe_dispatch_move` | `src/hooks/useLogistics.ts`, `src/components/logistics/POSOrderResolver.tsx`, `useDrivers.ts` | B-613, T-55, T-49; W-38 |
| Potwierdzenie dostawy i odbioru (F-17, F-18, F-23) | `potwierdz_dostawe`, `potwierdz_odbior` | `src/hooks/useDeliveries.ts`, `useLogistics.ts`, `src/hooks/useIncomingDeliveries.ts` | B-614 (reszta po N6); W-39 |
| Edycja zamówienia hurtowego (F-09) | `zamien_pozycje_zamowienia_b2b` | `supabase/functions/update-b2b-order/index.ts`, nowy `zamiana-pozycji.ts` | B-615; W-40 |

Poza tym: usunięty martwy kod numeru partii (`generateBatchNumber`, dane demonstracyjne w
`src/types/production.ts`, nieimportowany `src/contexts/ProductionContext.tsx`; W-34 Z4) i martwy kod
funkcji serwerowej wklejający dane żądania w tekst SQL (W-40/K3). `src/integrations/supabase/types.ts`
dostał wyłącznie wpisy `Functions` dziesięciu nowych funkcji `public` (ADR-024 pkt 4).

W `src/` zmieniło się dokładnie dziewięć plików z tabeli „Pliki `src/` do zmiany” specyfikacji
(`git diff --name-status 0c751d8 -- src/`, gdzie `0c751d8` to `main` przed T16), w
`supabase/functions/` tylko `update-b2b-order` (W-41/K9). Wygląd i teksty ekranów bez zmian; widoczne
skutki to numer nowych partii (`RRRRMMDD-slug-NN`) i lista kierowców tylko z rolą.

## Cztery migracje i zgodność wstecz

| Migracja | Zadanie | Co dodaje albo zmienia | Zgodna wstecz | Faza |
|---|---|---|---|---|
| `20261206122713_n7_partie.sql` | T16, #67 | `private.nastepny_numer_partii` (licznik z blokadą na smak i dzień), trigger `nadaj_numer_partii` (BEFORE INSERT na `production_batches`, `private.nadaj_numer_partii`), `create or replace` `adjust_freezer_stock` i `adjust_freezer_inventory_bulk` (te same sygnatury), `zarejestruj_partie`, `zmien_ilosc_partii` | tak: stary ekran zapisuje partię i ruch jak dziś, numer `LOD-…` z sesji `authenticated` nadpisuje trigger | expand (nowe funkcje i trigger) |
| `20261206133239_n7_wydanie_i_trasy.sql` | T17, #68 | `wydaj_z_mrozni`, `zaladuj_zamowienie_b2b`, `skompletuj_zapotrzebowanie`, `przypisz_trase`, `lista_kierowcow`; `create or replace` `safe_dispatch_move` (ta sama sygnatura, kontrola `_type` → `22023`) | tak: stary ekran wysyła tylko `dispatch`, polityki i tabele bez zmian | expand |
| `20261206141849_n7_dostawy.sql` | T18, #69 | `potwierdz_dostawe`, `potwierdz_odbior` | tak: polityki i strażnicy N6 bez zmian, stary ekran zapisuje krok po kroku | expand |
| `20261206145955_n7_zamowienie_b2b.sql` | T19, #70 | `zamien_pozycje_zamowienia_b2b` | tak: stara funkcja serwerowa zapisuje kluczem `service_role` wprost do tabel jak dziś | expand |

Wspólne dla czterech migracji (ADR-024 pkt 1): bez nowych tabel, kolumn, indeksów i polityk, bez zmian
istniejących polityk (`rls_macierz.sql` bez zmian, W-41/K4); istniejące pliki migracji i seed bez zmian;
`create or replace` i `if exists`, więc `supabase db reset` od zera przechodzi; każda migracja ma w
nagłówku treść migracji cofającej. Z obiektów wcześniejszych cykli zmieniają się tylko
`adjust_freezer_stock`, `adjust_freezer_inventory_bulk` i `safe_dispatch_move` (sumy md5 przeszły do
asercji N7 w `katalog.sql`, suma „reszty” funkcji `public` bez N2–N7
`bcba4e685b500a1e2aba4f3a0a3cb4fa` taka sama na `main` przed N7 i po T19, W-41/K3).

## Funkcje: INVOKER i trzy DEFINER (ADR-022)

| Funkcja | Bezpieczeństwo | Kto może | Granty |
|---|---|---|---|
| `zarejestruj_partie`, `zmien_ilosc_partii` | INVOKER | jak polityki tabel (produkcja, zarząd; magazyn jak dziś) | `authenticated` |
| `wydaj_z_mrozni` | INVOKER | magazyn, zarząd; kierowca z aktualną rolą `driver`/`logistics` prowadzący auto | `authenticated` |
| `zaladuj_zamowienie_b2b`, `skompletuj_zapotrzebowanie`, `przypisz_trase` | INVOKER | logistyka, zarząd, z autem prowadzonym przez wołającego; kierowca z rolą | `authenticated` |
| `potwierdz_dostawe` | INVOKER | kierowca punktu z rolą `driver`/`logistics` | `authenticated` |
| `potwierdz_odbior` | INVOKER | kierownik punktu, klient hurtowy, zarząd jako lider lokalizacji (reguły N6) | `authenticated` |
| `private.nadaj_numer_partii` (trigger) | INVOKER | wywołuje trigger | `authenticated` |
| `lista_kierowcow` | **DEFINER**, `stable` | logistyka, magazyn, zarząd; zwraca tylko id, imię, auto | `authenticated`, `service_role` (domyślny) |
| `zamien_pozycje_zamowienia_b2b` | **DEFINER** | tylko zarząd (`is_admin_or_ceo` wołającego) | tylko `authenticated` (bez `service_role`, ADR-022 pkt 4) |
| `private.nastepny_numer_partii` | **DEFINER** | trigger numeru i funkcje korekt; schemat `private` niewystawiony | `authenticated` |

Funkcje INVOKER wykonują te same zapisy co dzisiejszy ekran, jako wołający: polityki N3–N6, strażnicy
`private.straz_*` i trigger stanu działają bez zmian, a do treści dochodzą tylko reguły z kart (liczba
zmienionych wierszy, kierowca z rolą, punkt klienta obu rodzajów, ponowne potwierdzenie). Wszystkie
nowe funkcje mają `search_path = ''`, nie mają EXECUTE dla `PUBLIC` ani `anon`; funkcje DEFINER
sprawdzają `auth.uid()` (brak → `42501` „Not authenticated”) i aktualną rolę przed odczytem i zapisem,
komunikaty bez parametrów (ADR-014). Funkcja serwerowa `update-b2b-order` woła
`zamien_pozycje_zamowienia_b2b` klientem z tokenem użytkownika, więc `auth.uid()` to administrator.

## Macierz zgodności (ADR-024 pkt 6, W-41/K10)

| | Stara baza (chmura, bez N2–N7) | Nowa baza (repo, z N7) |
|---|---|---|
| **Stary ekran** | stan dzisiejszy (B-601, B-604, B-610–B-615) | zapisy krok po kroku jak dziś (tabele, polityki, strażnicy bez zmian); numer partii z licznika; inwentaryzacja bez wycofania (B-604); lista kierowców i wagi jak dziś |
| **Nowy ekran** | `PGRST202` → zapis zapasowy z kontrolą błędów, waga korekty proporcjonalna, punkt klienta obu rodzajów; numer `LOD-…`; lista kierowców jak dziś | operacje w jednej transakcji (W-34–W-39), lista kierowców z rolą |
| **Stara funkcja serwerowa** | stan dzisiejszy (B-615) | zapis kluczem `service_role` wprost do tabel jak dziś |
| **Nowa funkcja serwerowa** | `PGRST202` → zapis jak dziś z kontrolą błędów usuwania i wstawiania | jedna operacja `zamien_pozycje_zamowienia_b2b` |

Test każdego wiersza:

| Wiersz | Testy |
|---|---|
| Stary ekran × nowa baza | pgTAP sondy zapisów wprost: `n7_partie.sql` („W-34 Z3”: numer `LOD-…` nadpisany), `n7_wydanie_trasy.sql`, `n7_dostawy.sql` („W-41/K10”), `rls_macierz.sql`, `rls_logistyka_b2b.sql`, `rls_dostawy_odbior.sql` bez zmian oczekiwań; e2e paneli |
| Nowy ekran × stara baza | testy jednostkowe z atrapą `BRAK_FUNKCJI` (`PGRST202`): `partie-operacje.test.ts`, `wydanie-trasy-operacje.test.ts`, `dostawy-operacje.test.ts`, `dostawy-bledy-zapisu.test.ts`; każdy też „inny błąd → bez zapisu zapasowego” |
| Nowy ekran × nowa baza | pgTAP `n7_partie.sql`, `n7_wydanie_trasy.sql`, `n7_dostawy.sql`; integracja `numer-partii-wspolbieznosc.test.ts`; e2e F-08, F-14, F-15, F-16, F-17, F-18, F-23 |
| Stara funkcja serwerowa × nowa baza | pgTAP `n7_zamowienie_b2b.sql` „W-41/K10: zapis wprost kluczem service_role” |
| Nowa funkcja serwerowa × stara baza | `tests/jednostkowe/zamowienie-b2b-operacje.test.ts` (PGRST202: kolejność kroków, błąd każdego kroku przerywa zapis, błąd usuwania bez wstawiania) |
| Nowa funkcja serwerowa × nowa baza | pgTAP `n7_zamowienie_b2b.sql`; integracja `edge-update-b2b-order.test.ts` (nieistniejący smak → dane jak przed edycją); e2e F-09 |

Stara baza w chmurze zostaje ze swoimi błędami (B-601, B-604, B-610 poza wagą zapisu zapasowego,
B-611–B-615) do zlecenia nowej bazy produkcyjnej; nowy kod niczego tam nie psuje.

## Testy i CI

- pgTAP (`supabase/tests/`, job `baza`): nowe `n7_partie.sql`, `n7_wydanie_trasy.sql`,
  `n7_dostawy.sql`, `n7_zamowienie_b2b.sql` z testem pozytywnym, negatywnymi dla każdej roli spoza
  uprawnionych, konta z rolą usuniętą w transakcji i `anon`; każda odmowa sprawdza błąd i brak nowych
  wierszy we wszystkich tabelach operacji; „wszystko albo nic” przez trigger testowy na ostatnim kroku
  (W-41/K2). `katalog.sql` tylko z wierszami N7 (W-41/K3); `rls_macierz.sql` bez zmian (W-41/K4);
  `rls_dostawy_odbior.sql` z odczytem „dane bez zmian” (W-41/K7).
- Vitest jednostkowy (job `test`): `numer-partii.test.ts` bez `test.fails` B-601 (W-41/K1) i cztery
  pliki operacji z atrapą „brak funkcji”.
- Vitest integracyjny (job `integracja`): współbieżność numeru partii, `edge-update-b2b-order.test.ts`
  (autoryzacja bez zmian oczekiwań, nowe przypadki funkcji bazy), regresja B-609.
- e2e (job `e2e`, chromium i webkit): F-08, F-09, F-14–F-18, F-23 i pozostałe panele.
- Oznaczenia oczekiwanych porażek innych błędów (B-114, B-121, B-301, B-320–B-322, B-340, B-401,
  B-501, B-602, B-603) bez zmian względem `main` przed N7 (W-41/K5).
- Przebiegi CI: T16 PR #71 (47650881307, 47650881385), T17 PR #72 (47657161830, 47657161834), T18 PR
  #73 (47661275617, 47661275601), T19 PR #74 (47665424627, 47665424635); wszystkie joby zielone.

## Advisors

Punkt odniesienia: ostatni job `baza` przed N7 (PR #62, przebieg 47642106904): 139 wpisów, wyłącznie
`auth_rls_initplan`, `multiple_permissive_policies` i `duplicate_index`. Przyjęte w planie (2026-12-06)
możliwe nowe wpisy: `public.lista_kierowcow`, `public.zamien_pozycje_zamowienia_b2b`,
`private.nastepny_numer_partii` (funkcje SECURITY DEFINER z kontrolą wołającego). Każdy inny nowy wpis
to błąd. Wynik: T16–T18 po 139 wpisów bez nowych (raporty T-67, T-68, T-69); T19 (PR #74, przebieg
47665424627): 139 wpisów (103 `auth_rls_initplan`, 35 `multiple_permissive_policies`, 1
`duplicate_index`), bez wpisów dla trzech funkcji DEFINER N7. Całe N7 nie dodało żadnego wpisu
advisors.

## Uruchomienie lokalne

Bez zmian: `README.md`, „Uruchomienie”. `shctl db start --projekt lodovato`, `shctl db reset --projekt
lodovato` (migracje N7 po N6, seed), `shctl db test --projekt lodovato` (pgTAP), `pnpm dev --port 55526
--strictPort`. Edycja zamówienia hurtowego lokalnie wymaga `supabase functions serve` (CI, job
`integracja`). Nigdy baza w chmurze (ADR-002).

## Rollback (ADR-024 pkt 7)

- Przed zastosowaniem migracji w jakiejkolwiek bazie: revert PR.
- Po zastosowaniu: nowa migracja na każdą migrację N7, w odwrotnej kolejności, bez edycji scalonych
  plików (treść w nagłówkach migracji):
  - T19: `drop function if exists public.zamien_pozycje_zamowienia_b2b(uuid, jsonb)`;
  - T18: `drop function if exists` `potwierdz_odbior`, `potwierdz_dostawe`;
  - T17: `drop function if exists` pięciu funkcji i treść `safe_dispatch_move` z
    `20261205200013_n4_rpc_i_granty.sql` (`create or replace`);
  - T16: `drop trigger if exists nadaj_numer_partii`, `drop function if exists` funkcji partii i
    licznika, treść `adjust_freezer_*` z wersji sprzed N7. Nadane numery `RRRRMMDD-slug-NN` zostają.
- Ekran i funkcja serwerowa po cofnięciu migracji działają zapisem zapasowym (`PGRST202`), więc
  cofnięcie bazy nie wymaga rewertu kodu.

## Gdzie migracje działają

Tylko baza lokalna (`shctl db`) i CI (ADR-024 pkt 9). Migracje nie są stosowane w bazie w chmurze,
funkcja serwerowa nie jest wdrażana przez agentów, a agenci nie publikują w Lovable.

## Ryzyko synchronizacji Lovable

Kod `src/` i `supabase/functions/` trafia do projektu Lovable przez synchronizację z GitHubem.

- **Migracje:** jeśli Lovable zaproponuje zastosowanie migracji N7 w bazie, właściciel nie zatwierdza
  tego bez osobnej decyzji (zastosowanie tylko przy nowej bazie produkcyjnej).
- **Publikacja nowego ekranu na starej bazie:** bezpieczna. Każde wywołanie nowej funkcji kończy się
  `PGRST202`, a ekran zapisuje krok po kroku jak dziś z kontrolą błędu każdego kroku. Skutki widoczne:
  błąd zapisu w połowie operacji jest pokazany (wcześniejsze kroki zostają zapisane, jak dziś), waga
  korekty ilości partii jest proporcjonalna, przypisanie trasy klienta hurtowego szuka punktu obu
  rodzajów; numer partii zostaje `LOD-…`, lista kierowców jak dziś.
- **Funkcja serwerowa `update-b2b-order` na starej bazie:** Lovable może ją wdrożyć po synchronizacji
  bez publikacji (pytanie 7). Działa wtedy jak dziś (zapis kluczem `service_role`), a dodatkowo
  sprawdza błędy obu usunięć i obu wstawień i przerywa zapis po pierwszym błędzie (odpowiedź 500,
  ekran „Błąd podczas aktualizacji zamówienia”). Autoryzacja (401, 403) bez zmian.
- **Zapis zapasowy przy innym błędzie:** tylko kod `PGRST202` uruchamia zapis zapasowy; błąd sieci,
  odmowa, błąd danych i każdy inny kod kończą operację błędem bez zapisu, więc nie ma podwójnych ruchów.

## Znany stan

- Na nowej bazie: ilość 0 albo ujemna cena w oknie edycji zamówienia hurtowego daje błąd zamiast
  zapisania pozycji 0 szt. (ADR-022 pkt 3); przypisanie trasy przy za małym stanie auta i kierowca bez
  roli dają błąd (W-38); ponowne potwierdzenie dostawy lub odbioru daje błąd (W-39).
- Dostępność towaru przy edycji zamówienia hurtowego nie jest sprawdzana (W-T50, poza N7).
- Data „dziś” punktu trasy liczona jak dziś na ekranie (B-602, N8).
- Zapis zapasowy to drugi przebieg w kodzie ekranu i funkcji serwerowej; do usunięcia w zleceniu nowej
  bazy produkcyjnej.

## Przekazanie do eksploatacji

- Właściciel: migracje N7 tylko przy nowej bazie produkcyjnej; nie zatwierdza migracji proponowanej
  przez Lovable; publikacja nowego ekranu w Lovable tylko po swojej decyzji.
- Orkiestrator: `n7_*.sql`, `katalog.sql`, `rls_macierz.sql` w jobie `baza` oraz testy operacji w
  jobach `test`, `integracja` i `e2e` są regresją N7.
- Nowa baza produkcyjna: migracje z repo w kolejności, w tym N2–N7; potem usunięcie zapisu zapasowego.
- Poza N7: zlecenia N8..N11 z planu.
