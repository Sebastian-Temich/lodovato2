# ADR-034: Uprawnienia N13 — archiwizacja tras, kierownik punktu, magazyn a zamówienia B2B

Status: proponowana
Data: 2026-12-09

## Kontekst

Trzy luki z kart W-73 i W-78 (odpowiedzi właściciela 4 i 6 z 2026-12-09):

1. **Archiwizacja tras (W-73).** `delivery_points` nie ma polityki UPDATE dla `admin` i `ceo`
   (`supabase/tests/rls_macierz.sql:265`: UPDATE `{logistics,driver,pos_leader,b2b_client}`). Wspólne
   menu archiwizacji (`src/components/common/ArchiveActionMenu.tsx`, `src/hooks/useArchive.ts:43-61`)
   robi zwykły UPDATE kolumn `archived_at`, `archived_by`, `archive_reason` i nie sprawdza liczby
   zmienionych wierszy, więc 0 wierszy kończy się toastem „Zarchiwizowano”. Wyzwalacz
   `public.guard_archive_columns()` (`20260421211829_…sql`) odrzuca zmianę tych kolumn przez inne
   role niż `admin`/`ceo`. Fikstura `e2e/fikstury/dane-admin.ts:906` ustawia `driver_id = admin`, więc
   test F-13/K3 przechodzi przez politykę „Drivers can update own deliveries”.
2. **Kierownik punktu (W-78, backlog 59, 65).** Polityka „Operational roles can insert moves”
   (`inventory_moves`, ostatnio `20261205175255_n3_polityki_zapisu.sql:60`) wpuszcza `pos_leader` bez
   warunku lokalizacji. `public.is_pos_leader_for_location(uid, location)` (ostatnia definicja
   `20260416131456_…sql:22`, SQL, SECURITY DEFINER) sprawdza tylko przypisanie
   (`pos_locations.leader_id = uid`, `type = 'pos'`), nie rolę; używają jej polityki `delivery_points`,
   `point_employees`, punktowe i RPC (`submit_pos_inventory*`, `potwierdz_odbior`).
3. **Magazyn a zamówienia B2B (W-78, backlog 69).** `warehouse` ma politykę UPDATE `b2b_orders`
   (macierz `rls_macierz.sql:249`), a strażnik `private.straz_zamowien_b2b()`
   (`20261205232732_n5_logistyka_b2b.sql:163-166`) przepuszcza `warehouse` jak zarząd. Żaden ekran
   magazynu nie zmienia zamówień (`src/hooks/useInventory.ts:326` tylko czyta).

## Decyzja

1. **Archiwizacja przez funkcję bazy, nie przez nową politykę.** Migracja
   `<ts>_n13_uprawnienia.sql` dodaje `public.archiwizuj_rekord(p_tabela text, p_id uuid, p_archiwizuj
   boolean, p_powod text)` SECURITY DEFINER, `search_path = ''`, `GRANT EXECUTE` tylko
   `authenticated`:
   - dozwolone tabele: `delivery_points`, `b2b_orders`, `pos_requests`, `transfer_orders` (te same, co
     mają `guard_archive_columns`); inna nazwa → `22023`;
   - wymaga `public.is_admin_or_ceo(auth.uid())`, inaczej `42501` „Brak uprawnień do tej operacji.”;
   - zmienia wyłącznie `archived_at`, `archived_by`, `archive_reason` (archiwizacja albo przywrócenie);
     brak wiersza albo wiersz już w docelowym stanie → `P0002` z komunikatem z karty W-73;
   - zwraca `jsonb` z `id` i stanem archiwum.
   Polityk `delivery_points` nie zmieniamy: administrator nie dostaje ogólnego UPDATE (W-73/K4), a
   sonda macierzy `rls_macierz.sql:265` (`set name = name`) **zostaje bez zmian**. To rozstrzyga uwagę
   z review PR #140: W-73/K6 nie zmienia komórek `admin`/`ceo` macierzy; nowe oczekiwania trafiają do
   osobnego pliku pgTAP `supabase/tests/n13_uprawnienia.sql` i do `katalog.sql` (nowa funkcja).
2. **Ekran.** `useArchive` woła `archiwizuj_rekord` dla wszystkich czterech tabel. Zapas dla starej
   bazy bez funkcji (`PGRST202`): dotychczasowy UPDATE z `.select()` i sprawdzeniem liczby wierszy; 0
   wierszy → błąd (W-73 R4, Z2). `ArchiveActionMenu` pokazuje toast błędu z treścią z karty.
3. **Kierownik punktu: rola w funkcji pomocniczej.** `create or replace` `is_pos_leader_for_location`
   z warunkiem `public.has_role(_user_id, 'pos_leader')` obok przypisania (ta sama sygnatura, ten sam
   język i `SECURITY DEFINER`, granty z N4 bez zmian; `search_path` ustawione na `''` z pełnymi
   nazwami jak w funkcjach N4). Wszystkie polityki i RPC, które jej używają, dostają warunek
   roli bez osobnych zmian (W-78 R2). Zadanie sprawdza w migracjach, czy RPC punktu nie mają własnej
   kopii warunku przypisania; jeśli mają, dostają ten sam warunek roli.
4. **Kierownik punktu: ruchy tylko z udziałem swojego punktu.** `alter policy "Operational roles can
   insert moves"`: gałąź `pos_leader` wymaga `public.is_pos_leader_for_location(auth.uid(),
   from_location) or public.is_pos_leader_for_location(auth.uid(), to_location)` (W-78 R1, Z2);
   pozostałe role bez zmian. RPC SECURITY DEFINER zapisujące ruchy (`potwierdz_dostawe`,
   `wydaj_z_mrozni` itd.) działają jak dziś (nie przechodzą przez politykę INSERT wołającego).
5. **Magazyn bez zmian zamówień B2B.** `warehouse` znika z polityki UPDATE `b2b_orders` (zadanie
   wskazuje nazwę polityki w migracjach; `alter policy` albo `drop` + `create` z tymi samymi pozostałymi
   rolami) i z wyjątku w `private.straz_zamowien_b2b()` (`create or replace` z tą samą logiką bez
   `warehouse`). SELECT `b2b_orders` dla `warehouse` zostaje.
6. **Testy (dowody dla Auth i RLS).** `supabase/tests/n13_uprawnienia.sql`: dla każdej z 8 ról
   pozytywny albo negatywny wynik `archiwizuj_rekord` (W-73/K2–K3), brak zmiany innych kolumn
   (W-73/K4), ruch kierownika w swoim i cudzym punkcie, przypisanie bez roli (W-78/K1–K2), UPDATE
   magazynu (W-78/K3). Celowe zmiany oczekiwań (spec, „Dodatkowe punkty DoD”):
   `rls_macierz.sql` komórka `warehouse` × `b2b_orders` UPDATE i komórka `pos_leader` × `inventory_moves`
   INSERT, jeśli sonda wskazuje cudzy punkt; `katalog.sql` (nowa funkcja, zmienione polityki);
   `rls_logistyka_b2b.sql` (strażnik bez `warehouse`); fikstura `e2e/fikstury/dane-admin.ts:906`
   (trasa innego kierowcy). Integracja: prezes archiwizuje i przywraca przez API (W-73/K2).

## Rozważane opcje

- **Polityka UPDATE `delivery_points` dla `admin`/`ceo`** z ograniczeniem kolumn wyzwalaczem: prostsze
  w ekranie, ale daje zarządowi ogólny UPDATE (zmienia komórkę macierzy i wymaga drugiego strażnika
  kolumn, W-73/K4); odrzucone.
- **Osobna funkcja tylko dla tras**: węższa, ale wspólne menu archiwizacji i tak potrzebuje kontroli
  liczby wierszy dla pozostałych tabel; jedna funkcja dla czterech tabel z `guard_archive_columns`
  jest spójniejsza.
- **Warunek roli dopisany do każdej polityki osobno** zamiast w `is_pos_leader_for_location`: więcej
  miejsc do pominięcia; odrzucone.

## Konsekwencje

- Zgodność wstecz: nowa funkcja i zmienione polityki nie zmieniają schematu tabel. Stara aplikacja
  (Lovable) archiwizuje trasy tak jak dziś (zwykły UPDATE: dla zarządu dalej bez skutku — stan sprzed
  N13), a kierownik i magazyn tracą tylko zapisy, których żaden ekran nie wykonuje.
- Ryzyko: osoba przypisana do punktu bez roli `pos_leader` (np. po zmianie roli) traci zapis w
  punkcie — zamierzone (W-78 R2). Seed i fikstury e2e przypisują punkty kontom z rolą `pos_leader`;
  zadanie to sprawdza.
- Cofnięcie: migracja przywracająca poprzednie definicje polityk, funkcji pomocniczej i strażnika
  (treść z `20261205175255`, `20260416131456`, `20261205232732`); funkcja `archiwizuj_rekord` zostaje
  do kolejnego wydania (expand/contract).
