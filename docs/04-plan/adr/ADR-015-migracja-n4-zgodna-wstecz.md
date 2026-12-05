# ADR-015: Jedna migracja N4 zgodna wstecz, niestosowana w chmurze, i aktualizacja `katalog.sql`

Status: proponowana
Data: 2026-12-05

## Kontekst

- `AGENTS.md`, ADR-004, ADR-009 i ADR-012: migracje zgodne wstecz (expand/contract), istniejących plików
  migracji się nie zmienia. Ostatnia migracja w repo: `20261205175255_n3_polityki_zapisu.sql` (N3).
- Obszar ryzyka **Migracje bazy produkcyjnej** ma ocenę „do ustalenia”: migracje z repo trafiają do
  Lovable przez synchronizację GitHuba. Decyzje właściciela 2026-12-05: stara baza w chmurze bez zmian,
  bez publikacji w Lovable; migracja tylko lokalnie i w CI.
- Frontend się nie zmienia; sygnatury RPC i typy `src/integrations/supabase/types.ts` zostają, więc
  obecna wersja aplikacji musi działać na nowym schemacie dla wszystkich ról.
- `supabase/tests/katalog.sql` (po N3) utrwala: listę polityk z rolami, listę funkcji `public` z
  `prosecdef` i `proconfig`, granty EXECUTE dla PUBLIC i `anon` (dziś „wszystkie 21”), sumy md5
  „reszty” polityk i funkcji (bez obiektów N2 i N3) oraz osobne sumy obiektów N2 i N3. Granty (ACL) nie
  wchodzą do `pg_get_functiondef`, więc revoke nie zmienia sum treści funkcji; `alter policy … to`
  zmienia kolumnę `roles`, która wchodzi do sum polityk.

## Decyzja

1. **Jedna nowa migracja** `supabase/migrations/<znacznik>_n4_rpc_i_granty.sql`, znacznik UTC z chwili
   utworzenia (późniejszy niż `20261205175255`), w kolejności:
   (a) `alter policy … to authenticated` dla 29 polityk `{public}` (ADR-013 pkt 3), żeby po (c) żadna
   polityka dostępna dla `anon` nie wołała funkcji bez EXECUTE;
   (b) `create or replace` trzech RPC (ADR-014);
   (c) `revoke execute … from public, anon` i `grant execute … to authenticated, service_role` dla 19
   funkcji SECURITY DEFINER z pełnymi sygnaturami (ADR-013 pkt 1), po (b), bo `create or replace`
   zachowuje granty, ale kolejność czyni migrację czytelną i odporną na ponowne uruchomienie.
   Migracja jest idempotentna (`create or replace`, `alter policy`, `revoke`/`grant`) i przechodzi
   `supabase db reset` od zera. Istniejące migracje i seed bez zmian.
2. **Zgodność wstecz.** Bez zmian tabel, kolumn, nazw polityk, wyrażeń USING/WITH CHECK, sygnatur i
   typów wyników funkcji `public`. Zawężenie dotyczy tylko `anon` (żaden ekran nie czyta jako `anon`) i
   wywołań RPC przez role, których ekrany ich nie wołają. Kolejność po N3 bez zależności poza
   `check_negative_stock` (granty z N3 zastępuje ADR-013); N4 nie zmienia treści obiektów N2 i N3 poza
   rolą trzech polityk (pkt 3). Dowód: e2e wszystkich paneli i komórki zalogowanych w
   `rls_macierz.sql`.
3. **`katalog.sql` tylko dla obiektów N4**, z komentarzem „N4, ADR-013/ADR-014”:
   - Lista polityk: 29 wierszy zmienia rolę z `{public}` na `{authenticated}`; nazwy, operacje i liczba
     polityk bez zmian.
   - Tymczasowa tabela `polityki_n4` (29 nazw). Suma „reszty” polityk liczona bez polityk N2, N3 i N4
     ma tę samą wartość na `origin/main` i po migracji (worker liczy ją na obu). Nowa asercja: 29
     polityk N4 ma `roles = {authenticated}`, a suma md5 z (`cmd`, `qual`, `with_check`) bez `roles`
     jest równa sumie policzonej na `origin/main` (wyrażenia bez zmian). Trzy polityki wspólne z N2/N3
     („Clients create orders”, „POS leader manages own reports”, „POS leader manages shortage reports”)
     przechodzą z asercji N2/N3 do asercji N4 (tam liczona jest rola); pozostałe wiersze N2 i N3 z tymi
     samymi wartościami.
   - Lista funkcji `public`: trzy RPC z `proconfig = {search_path=""}`; reszta wierszy bez zmian. Suma
     „reszty” treści funkcji liczona bez N2, N3 i trzech funkcji N4 ma tę samą wartość na
     `origin/main` i po migracji; osobne sumy md5 treści trzech RPC. `get_b2b_availability`: suma N2
     bez zmian (treść nietknięta).
   - Granty: test „EXECUTE dla PUBLIC” i „EXECUTE dla anon” oczekuje, że jedynymi funkcjami `public` z
     tym uprawnieniem są dwie funkcje SECURITY INVOKER (`to_date_immutable`,
     `update_updated_at_column`); opis bez „luki B-111, B-115..B-118”. Nowa asercja: lista funkcji
     SECURITY DEFINER z EXECUTE dla PUBLIC albo `anon` pusta (W-20/K2), a wszystkie 19 mają EXECUTE
     dla `authenticated` i `service_role`.
   - Schemat `private` (N2, N3) bez zmian i bez zmian w asercjach.
4. **Dowody.** Job `baza`: `supabase db reset` od zera, pgTAP, `db lint` bez nowych błędów (znika błąd
   `verify_employee_pin` z B-120), `db advisors` bez nowych wpisów względem ostatniego przebiegu `baza`
   na kodzie z `main` (porównanie listy `detail` w raporcie zadania, metoda z T-37 i T-43). Lokalnie
   `shctl db reset` i `shctl db test --projekt lodovato`.
5. **Chmura i Lovable.** Jak ADR-009 pkt 4 i ADR-012 pkt 5: agenci nie stosują migracji poza lokalną
   bazą i CI i nie publikują w Lovable; propozycji zastosowania migracji w Lovable właściciel nie
   zatwierdza.

## Rozważane opcje

- **A. Jedna migracja z całą zmianą N4 (wybrana).** Jedna jednostka review i cofnięcia; jedno zadanie
  na tych samych plikach testów (`katalog.sql`, `rpc_pos.sql`, `rls_macierz.sql`).
- **B. Dwie migracje (granty i polityki osobno od RPC).** Odrzucona: między nimi stan pośredni
  (revoke bez `to authenticated` daje `anon` błędy polityk); jedno zadanie i tak zmienia oba obszary.
- **C. Edycja migracji Lovable, które tworzą funkcje i polityki.** Odrzucona: łamie zasadę
  niezmieniania migracji i rozjeżdża repo z historią bazy w chmurze.

## Konsekwencje

- Stara baza w chmurze zachowuje luki N4 (w tym anonimowy załadunek) do zlecenia nowej bazy
  produkcyjnej (ryzyko przyjęte przez właściciela).
- Cofnięcie: nowa migracja odwracająca (ADR-013, ADR-014 „Cofnięcie”), bez edycji tej migracji po
  scaleniu.
