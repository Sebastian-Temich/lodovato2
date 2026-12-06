# ADR-024: Migracje N7 zgodne wstecz, zapis zapasowy ekranu i funkcji serwerowej na starej bazie

Status: proponowana
Data: 2026-12-06

## Kontekst

- `AGENTS.md`, ADR-004, ADR-009, ADR-012, ADR-015, ADR-018, ADR-021: migracje zgodne wstecz
  (expand/contract), istniejących plików migracji się nie zmienia, migracje tylko lokalnie i w CI.
  Ostatnia migracja: `20261206095804_n6_dostawy.sql`.
- Obszar **Migracje bazy produkcyjnej** ma ocenę `tak`, obszar **Integracje** „do ustalenia”: kod
  `src/` i `supabase/functions/` trafia do Lovable przez synchronizację GitHuba; Lovable może wdrożyć
  zmienioną funkcję serwerową `update-b2b-order` na starą bazę bez publikacji (pytanie 7).
- Odpowiedź 1 właściciela: ekran woła nowe funkcje; gdy ich nie ma, zapisuje krok po kroku jak dziś z
  kontrolą błędu każdego kroku; przy innym błędzie funkcji nic nie zapisuje. Zmienia się dziewięć
  plików `src/` z listy specyfikacji i ewentualnie `src/integrations/supabase/types.ts` (tylko
  dopisanie nowych funkcji, decyzja planu).
- Specyfikacja zakłada „jedną nową migrację”, a szacuje 3–4 zadania dzielące migrację; plan może
  łączyć albo dzielić (Szacunek). `supabase/tests/katalog.sql` utrwala listy i sumy md5 obiektów.
- PostgREST zwraca dla nieistniejącej funkcji kod `PGRST202` (HTTP 404, „Could not find the function
  … in the schema cache”); `supabase-js` przekazuje go w `error.code`.

## Decyzja

1. **Cztery migracje, po jednej na zadanie** (zamiast jednej z całą zmianą): każda w pliku
   `supabase/migrations/<znacznik>_n7_<obszar>.sql` ze znacznikiem UTC z chwili utworzenia (`date -u`,
   późniejszy niż poprzednia migracja N7), idempotentna (`create or replace`, `if exists`), z grantami
   z ADR-022 pkt 4 i komentarzem cofnięcia:
   - `_n7_partie.sql`: ADR-023 (licznik, trigger, funkcje korekt) i `zarejestruj_partie`,
     `zmien_ilosc_partii`;
   - `_n7_wydanie_i_trasy.sql`: `wydaj_z_mrozni`, `zaladuj_zamowienie_b2b`,
     `skompletuj_zapotrzebowanie`, `przypisz_trase`, `lista_kierowcow`, `safe_dispatch_move` (T-49);
   - `_n7_dostawy.sql`: `potwierdz_dostawe`, `potwierdz_odbior`;
   - `_n7_zamowienie_b2b.sql`: `zamien_pozycje_zamowienia_b2b`.
   Zadania idą kolejno (każde zależy od poprzedniego), więc kolejność znaczników i plików wspólnych
   (`katalog.sql`, `types.ts`) jest liniowa. Bez nowych tabel, kolumn, polityk i zmian istniejących
   polityk; zmieniane obiekty wcześniejszych cykli tylko `create or replace` z tą samą sygnaturą:
   `adjust_freezer_stock`, `adjust_freezer_inventory_bulk`, `safe_dispatch_move`. Każda przechodzi
   `supabase db reset` od zera.
2. **Rozpoznanie „brak funkcji”**: zapis zapasowy wyłącznie, gdy `error.code === 'PGRST202'`. Każdy
   inny błąd (`42501`, `P0001`, `22023`, `23xxx`, błąd sieci, przekroczenie czasu, 5xx) kończy mutację
   błędem bez zapisu zapasowego, bo funkcja mogła się wykonać albo odrzuciła zapis celowo (ryzyko
   podwójnych ruchów). Funkcja pomocnicza `czyBrakFunkcjiBazy(error)` jest lokalna w każdym zmienianym
   pliku (lista plików `src/` nie obejmuje nowego modułu wspólnego).
3. **Zapis zapasowy = dzisiejszy przebieg z kontrolą `error` każdego kroku**, bez nowych obiektów bazy
   i bez sprawdzania liczby wierszy (na starej bazie RLS daje 0 wierszy bez błędu, ADR-021 opcja D),
   z dwiema poprawkami z kart: waga korekty ilości według W-35 R3/R4 (Z3) i punkt klienta hurtowego
   typu `b2b` albo `b2b_virtual`, najstarszy (W-38 R5). Lista kierowców przy `PGRST202` jak dziś.
   Kolejność kroków bez zmian; częściowy zapis na starej bazie zostaje możliwy (ryzyko przyjęte).
4. **Typy:** `src/integrations/supabase/types.ts` dostaje wyłącznie nowe wpisy w
   `Database['public']['Functions']` dla funkcji N7 (ręcznie, w formacie generatora, bez
   regeneracji całego pliku i bez zmiany istniejących typów); każde zadanie dopisuje tylko swoje
   funkcje. Dzięki temu `supabase.rpc` jest typowane bez `any` (próg `lint:prog`). Stara baza tych
   typów nie widzi; wywołanie kończy się `PGRST202` i zapisem zapasowym.
5. **Funkcja serwerowa `update-b2b-order`:** logika zamiany pozycji przeniesiona do nowego pliku
   `supabase/functions/update-b2b-order/zamiana-pozycji.ts` bez importów z adresów URL (przyjmuje
   klienta Supabase jako parametr), żeby test jednostkowy Vitest mógł go zaimportować z atrapą
   klienta; `index.ts` zachowuje autoryzację z N1 (401 bez nagłówka i dla `anon`, 403 spoza zarządu)
   i woła `rpc('zamien_pozycje_zamowienia_b2b')` klientem z tokenem użytkownika. Przy `PGRST202`:
   zapis jak dziś przez klienta `service_role` z kontrolą `error` obu DELETE i obu INSERT (błąd → 500,
   W-40 R4). Martwy kod `itemValues`/`resValues` z interpolacją usunięty (B-615). Lovable może wdrożyć
   tę wersję na starą bazę: zachowanie jak dziś plus kontrola błędów; na nowej bazie jedna operacja.
6. **Macierz zgodności** (dowód w raportach zadań i w dokumentacji wydania N7):

   | | Stara baza (chmura, bez N2–N7) | Nowa baza (repo, z N7) |
   |---|---|---|
   | **Stary ekran** | stan dzisiejszy (B-601, B-604, B-610–B-615) | zapisy krok po kroku jak dziś (tabele, polityki, strażnicy bez zmian); numer partii z licznika (ADR-023); inwentaryzacja bez wycofania (B-604); lista kierowców i wagi jak dziś |
   | **Nowy ekran** | `PGRST202` → zapis zapasowy z kontrolą błędów, waga proporcjonalna, punkt klienta obu rodzajów; numer `LOD-…` | operacje w jednej transakcji (W-34–W-40), lista kierowców z rolą |
   | **Funkcja serwerowa nowa** | `PGRST202` → zapis jak dziś z kontrolą błędów usuwania | jedna operacja |

   Testy wierszy: „stary ekran × nowa baza” to istniejące e2e i pgTAP sondy zapisów wprost (bez
   zmian oczekiwań poza numerem partii); „nowy ekran × stara baza” to testy jednostkowe z atrapą
   zwracającą `PGRST202` dla każdego hooka i dla `zamiana-pozycji.ts` (W-41/K10).
7. **Cofnięcie:** nowa migracja na każdą migrację N7 (bez edycji scalonych plików): `drop function if
   exists` nowych funkcji, `drop trigger if exists nadaj_numer_partii`, przywrócenie treści
   `adjust_freezer_*` i `safe_dispatch_move` z wersji N4. Ekran i funkcja serwerowa po cofnięciu
   migracji działają zapisem zapasowym (`PGRST202`), więc cofnięcie bazy nie wymaga rewertu kodu.
8. **`katalog.sql` tylko dla obiektów N7**, z komentarzem „N7, ADR-022/ADR-023”: listy funkcji
   `public` i `private` z nowymi wierszami (`prosecdef`, `proconfig = {search_path=""}`, granty: brak
   EXECUTE dla PUBLIC i `anon`, EXECUTE dla `authenticated`); trigger `nadaj_numer_partii`; osobne sumy
   md5 treści nowych funkcji; wiersze `adjust_freezer_stock`, `adjust_freezer_inventory_bulk`,
   `safe_dispatch_move` przechodzą do sum N7 z komentarzem (jedyne zmieniane obiekty wcześniejszych
   cykli); suma „reszty” bez N2–N7 równa na `origin/main` i po migracji (W-41/K3). `rls_macierz.sql`
   bez zmian (W-41/K4).
9. **Chmura i Lovable:** jak ADR-021 pkt 6. Agenci nie stosują migracji poza lokalną bazą i CI, nie
   wdrażają funkcji serwerowych i nie publikują w Lovable; propozycji zastosowania migracji w Lovable
   właściciel nie zatwierdza.

## Rozważane opcje

- **A. Cztery migracje w czterech kolejnych zadaniach (wybrana).** Każde zadanie to pionowy przekrój
  (baza, ekran, testy) jednej grupy operacji, możliwy do review i cofnięcia osobno; kolejność
  liniowa usuwa konflikty `katalog.sql` i `types.ts`.
- **B. Jedna migracja, jak w specyfikacji.** Odrzucona: wymaga jednego zadania z dziesięcioma
  funkcjami, dziewięcioma plikami ekranu, funkcją serwerową i testami siedmiu ekranów (za duże na
  review) albo zadania „najpierw migracja, potem ekrany” (podział na warstwy, czerwone testy
  pośrednie).
- **C. Cztery zadania równolegle.** Odrzucona: wspólne `katalog.sql`, `types.ts`, `useLogistics.ts`
  (W-38 i W-39) i kolejność znaczników migracji dawałyby konflikty.
- **D. Zapis zapasowy przy każdym 404.** Odrzucona: 404 bez `PGRST202` może pochodzić z bramy albo
  innej przyczyny; zapis zapasowy po częściowo udanej funkcji dawałby podwójne ruchy.
- **E. Typy lokalne w hookach zamiast `types.ts`.** Odrzucona: `supabase.rpc` z nazwą spoza typów
  wymaga rzutowania na `any` (nowe błędy eslint w zmienianych plikach).

## Konsekwencje

- Specyfikacja mówi o jednej migracji; plan ją dzieli (decyzja do rejestru, pytanie 1 planu).
- Zapis zapasowy to drugi przebieg w kodzie ekranu i funkcji serwerowej; usunąć go w zleceniu nowej
  bazy produkcyjnej (specyfikacja, „Ryzyko przyjęte”).
- Na starej bazie B-601, B-604, B-610 (poza wagą zapisu zapasowego), B-611–B-615 zostają otwarte do
  nowej bazy produkcyjnej.
