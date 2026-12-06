# ADR-023: Numer partii nadawany w bazie (licznik smaku i dnia, trigger, partie techniczne ADJ-)

Status: proponowana
Data: 2026-12-06

## Kontekst

- W-34 (B-601, B-611), W-36 (B-604); akceptacja właściciela 2026-12-06: numer
  `RRRRMMDD-slug-NN` z datą produkcji w strefie `Europe/Warsaw`, skrótem smaku (`flavors.slug`) i
  kolejnym numerem partii tego smaku w danym dniu, np. `20261206-pistacja-01`; partie techniczne
  korekt `ADJ-` z tego samego licznika, np. `ADJ-20261206-pistacja-01`; istniejące numery bez zmian.
- Założenie W-34 Z3: starsza wersja ekranu na nowej bazie wysyła `LOD-rok-losowe`, a baza nadaje
  własny numer. Uwaga z review specyfikacji (wpis intake N7 w `decyzje.md`): trigger nadający numer
  przy zapisie starszego ekranu **nie może nadpisywać numerów `ADJ-`**.
- `production_batches.batch_number text not null unique`. Partie techniczne zakładają
  `public.adjust_freezer_stock` i `public.adjust_freezer_inventory_bulk` (SECURITY DEFINER, kontrola
  wywołującego z N4, ADR-014) z numerem `'ADJ-' || to_char(now(), 'YYYYMMDDHH24MISS')` (B-604).
- Partie wstawiają też ścieżki systemowe z własnymi numerami: `supabase/seed.sql` (rola `postgres`),
  fikstury e2e i integracyjne przez `service_role`, fikstury pgTAP jako `postgres`. Strażnicy N3–N6
  rozróżniają zapis z API po `current_user = 'authenticated'` (ADR-022, Kontekst).

## Decyzja

1. **`private.nastepny_numer_partii(_flavor_id uuid, _prefiks text) returns text`**: plpgsql
   VOLATILE SECURITY DEFINER, `search_path = ''`, EXECUTE tylko dla `authenticated` (wołana z triggera
   w sesji `authenticated`; schemat `private` nie jest wystawiony w API), bez PUBLIC i `anon`.
   - Dzień `d := (now() at time zone 'Europe/Warsaw')::date`, skrót `s` z `public.flavors.slug`
     (brak smaku: `P0001` „Nieznany smak”).
   - `pg_advisory_xact_lock(hashtextextended('numer_partii:' || _flavor_id || ':' || d, 0))`: blokada
     do końca transakcji na parę (smak, dzień), więc dwie równoległe rejestracje dostają kolejne numery.
   - Kolejny numer: `1 + max(n)` po wszystkich `batch_number` pasujących do
     `^(ADJ-)?{RRRRMMDD}-{slug}-([0-9]+)$` dla tego dnia i smaku (jeden licznik dla partii i partii
     technicznych; DEFINER widzi wszystkie partie niezależnie od RLS wołającego); format `lpad(n, 2,
     '0')` (setna partia ma trzy cyfry, W-34 R3).
   - Wynik `_prefiks || to_char(d, 'YYYYMMDD') || '-' || s || '-' || NN`; `_prefiks` tylko `''` albo
     `'ADJ-'` (inaczej `22023`).
2. **Trigger `nadaj_numer_partii` BEFORE INSERT na `production_batches`** z funkcją
   `private.nadaj_numer_partii()` (SECURITY INVOKER, `search_path = ''`, żeby `current_user` był rolą
   wołającego):
   - `current_user = 'authenticated'` (każdy zapis z ekranu, stary i nowy, także przez
     `public.zarejestruj_partie` INVOKER): numer zawsze nadpisany przez
     `private.nastepny_numer_partii(NEW.flavor_id, '')`, niezależnie od wartości przysłanej
     (`LOD-…`, `ADJ-…`, pusta). Zapis z ekranu nie może więc ani podrobić numeru `ADJ-`, ani
     zderzyć się z licznikiem.
   - Inna rola (SECURITY DEFINER funkcji korekt, seed, migracje, `service_role`, fikstury):
     `NEW.batch_number` zostaje bez zmian; tylko gdy jest `NULL`, trigger nadaje numer bez prefiksu.
     **Numery `ADJ-` z funkcji korekt nie są nadpisywane**, bo funkcje korekt działają jako właściciel
     (`current_user <> 'authenticated'`) i same pobierają numer z licznikiem (pkt 3).
   - Tylko INSERT; UPDATE numeru i istniejące wiersze bez zmian (W-34 R4).
3. **Funkcje korekt** `public.adjust_freezer_stock` i `public.adjust_freezer_inventory_bulk`:
   `create or replace` z tą samą sygnaturą, typem wyniku, SECURITY DEFINER, grantami (bez `anon`,
   ADR-013) i kontrolą wywołującego z N4 (ADR-014); jedyna zmiana treści: numer partii technicznej z
   `private.nastepny_numer_partii(flavor, 'ADJ-')` zamiast `now()` (W-36). W pętli inwentaryzacji
   każdy smak bez partii dostaje własny numer; ta sama transakcja dwa razy dla tego samego smaku daje
   `…-01` i `…-02` (blokada transakcyjna jest ponownie wchodząca). Ekran korekt bez zmian (W-36 Z2).
4. **Ekran:** `public.zarejestruj_partie` (ADR-022) wstawia partię bez numeru z przeglądarki (wartość
   zastępcza), a zwraca numer z bazy; `generateBatchNumber` i nieimportowany `ProductionContext.tsx`
   usunięte (W-34 Z4). Zapis zapasowy na starej bazie wysyła `LOD-rok-losowe` jak dziś (ADR-024).
5. **Dowody:** pgTAP (B-601, B-604, B-611 w nazwach): format i kolejność `…-01`, `…-02` dla dwóch
   rejestracji; numer `ADJ-…` dwóch smaków w jednej inwentaryzacji i dwóch korekt tego samego smaku;
   licznik wspólny (partia po korekcie dostaje następny numer); zapis jako `authenticated` z
   `batch_number = 'ADJ-…'` albo `'LOD-…'` dostaje numer z licznika (bez prefiksu); wstawienie jako
   `postgres`/`service_role` z własnym numerem zostaje bez zmian; dzień według `Europe/Warsaw` (np.
   `now()` ustawione w teście na 23:30 UTC daje datę następnego dnia). Test współbieżny w
   `tests/integracja/` (dwa równoległe wywołania `zarejestruj_partie` tego samego smaku dają różne,
   kolejne numery, B-601).

## Rozważane opcje

- **A. Licznik przez `max` po numerach w blokadzie doradczej, trigger tylko dla `authenticated`
  (wybrana).** Bez nowej tabeli, numer czytelny, starszy ekran działa; ścieżki systemowe zachowują
  swoje numery, więc `ADJ-`, seed i fikstury się nie zmieniają.
- **B. Trigger pomija numery zaczynające się od `ADJ-`.** Odrzucona: ekran (dowolny klient z rolą
  produkcji) mógłby zapisać własny numer `ADJ-…` poza licznikiem i zająć numer korekty.
- **C. Osobna tabela liczników (smak, dzień) z `insert … on conflict do update`.** Odrzucona: nowa
  tabela z politykami i grantami (W-41/K4, macierz) dla tej samej gwarancji, którą daje blokada.
- **D. Sekwencja Postgres.** Odrzucona: nie daje numeru „kolejnego w dniu dla smaku”.
- **E. Numer nadawany tylko w `zarejestruj_partie`, bez triggera.** Odrzucona: starszy ekran na nowej
  bazie dalej losowałby numer (B-601 otwarty) wbrew Z3.

## Konsekwencje

- Na nowej bazie każda partia z ekranu ma numer z licznikiem, także ze starszej wersji ekranu; e2e
  F-14 sprawdza nowy format. Testy, które wstawiają partie jako `authenticated` z ustalonym numerem i
  potem go szukają, zmieniają tylko tę asercję (opis w raporcie zadania).
- Licznik szuka numerów dnia i smaku po dwóch stałych prefiksach: `batch_number like
  'RRRRMMDD-slug-%'` i `batch_number like 'ADJ-RRRRMMDD-slug-%'` (wartości wyliczone w funkcji), a
  numer kolejny bierze z końcówki po ostatnim `-`. Wydajność nie jest wymaganiem N7: przy setkach
  partii dziennie koszt jest pomijalny i bez nowego indeksu.
- Na starej bazie numer zostaje `LOD-rok-losowe` do czasu nowej bazy produkcyjnej (ryzyko przyjęte).
- Cofnięcie: migracja cofająca usuwa trigger i obie funkcje `private` i przywraca treść funkcji korekt
  z migracji `20260423114825_…` i `20260421114658_…` w wersji po N4; nadane numery zostają.
