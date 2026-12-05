# ADR-018: Jedna migracja N5 zgodna wstecz, niestosowana w chmurze, i aktualizacja `katalog.sql`

Status: proponowana
Data: 2026-12-06

## Kontekst

- `AGENTS.md`, ADR-004, ADR-009, ADR-012, ADR-015: migracje zgodne wstecz (expand/contract),
  istniejących plików migracji się nie zmienia. Ostatnia migracja w repo:
  `20261205200013_n4_rpc_i_granty.sql` (N4).
- Obszar ryzyka **Migracje bazy produkcyjnej** ma ocenę „do ustalenia”: migracje z repo trafiają do
  Lovable przez synchronizację GitHuba. Decyzje właściciela 2026-12-05: stara baza w chmurze bez zmian,
  bez publikacji w Lovable; migracja tylko lokalnie i w CI.
- Frontend się nie zmienia (`src/`, `src/integrations/supabase/types.ts`): obecna wersja aplikacji musi
  działać na nowym schemacie dla wszystkich ról. Schemat `private` nie jest wystawiony przez Data API,
  więc nowe funkcje nie zmieniają typów.
- `supabase/tests/katalog.sql` (po N4) utrwala: listę polityk z rolami, listę funkcji `public` z
  `prosecdef` i `proconfig`, granty EXECUTE dla PUBLIC i `anon`, sumy md5 „reszty” polityk, funkcji i
  triggerów `straz_%` oraz osobne sumy obiektów N2, N3 i N4, schemat `private` (N2, N3).

## Decyzja

1. **Jedna nowa migracja** `supabase/migrations/<znacznik>_n5_logistyka_b2b.sql`, znacznik UTC z
   chwili utworzenia (`date -u`, późniejszy niż `20261205200013`), w kolejności:
   (a) `private.zamowienia_kierowcy()` z grantami (ADR-016 pkt 2), bo używają jej polityki kierowcy i
   strażnik;
   (b) 11 polityk N5 (`drop policy if exists` + `create policy`, ADR-016 pkt 1–4);
   (c) `private.straz_zamowien_b2b()` z grantami i trigger `straz_zamowien_b2b` (`drop trigger if
   exists` + `create trigger`, ADR-017).
   Migracja jest idempotentna i przechodzi `supabase db reset` od zera. Istniejące migracje i seed bez
   zmian.
2. **Zgodność wstecz.** Bez zmian tabel, kolumn, CHECK, istniejących polityk (nazwy i wyrażenia),
   sygnatur i treści funkcji `public`. Migracja dodaje uprawnienia `logistics` i `driver` (to, czego
   ekran już używa) i zawęża tylko zapisy wprost, których ekrany nie wykonują (klient: inne zmiany niż
   anulowanie; logistyka i kierowca: inne niż stan do przodu). Dowód: e2e wszystkich paneli,
   komórki pozostałych tożsamości w `rls_macierz.sql`, `rpc_b2b.sql`, `edge-update-b2b-order.test.ts`.
3. **`katalog.sql` tylko dla obiektów N5**, z komentarzem „N5, ADR-016/ADR-017”:
   - Lista polityk: 11 nowych wierszy `{authenticated}`; wiersze istniejących bez zmian.
   - Tymczasowa tabela `polityki_n5` (11 nazw); suma „reszty” polityk liczona bez N2–N5 ma tę samą
     wartość na `origin/main` i po migracji (żadna polityka N5 nie jest wspólna z N2–N4, więc asercje
     N2–N4 się nie zmieniają); osobna suma md5 (`cmd`, `roles`, `qual`, `with_check`) 11 polityk N5.
   - Schemat `private`: lista funkcji z dwiema nowymi (`zamowienia_kierowcy` SECURITY DEFINER,
     `straz_zamowien_b2b` SECURITY INVOKER, obie `search_path=""`). Asercje, które dziś wybierają
     funkcje i triggery wzorcem `straz_%` (granty, sumy treści, `pg_get_triggerdef`), dostają wiersz
     `straz_zamowien_b2b` z komentarzem „N5”; wartości wierszy N3 bez zmian. Osobna suma md5 treści
     `zamowienia_kierowcy`. Nowa asercja: funkcje SECURITY DEFINER w `private` nie mają EXECUTE dla
     PUBLIC ani `anon` (W-27/K4), obie nowe funkcje mają EXECUTE dla `authenticated`. Funkcje N2 i N3
     w `private` bez zmian.
   - Funkcje `public` i granty `public`: bez zmian (N5 nie dodaje funkcji w `public`).
4. **Dowody.** Job `baza`: `supabase db reset` od zera, pgTAP (`rls_logistyka_b2b.sql`,
   `rls_macierz.sql`, `katalog.sql`, pozostałe pliki bez zmian i zielone), `db lint` bez nowych błędów,
   `db advisors` porównany z ostatnim przebiegiem `baza` na kodzie z `main` (metoda T-37, T-43): nowe
   są tylko wpisy przewidziane w planie („Przewidywane ostrzeżenia advisors”). Lokalnie
   `shctl db reset` i `shctl db test --projekt lodovato`. Jobs `integracja` i `e2e` w CI.
5. **Chmura i Lovable.** Jak ADR-009 pkt 4, ADR-012 pkt 5 i ADR-015 pkt 5: agenci nie stosują migracji
   poza lokalną bazą i CI i nie publikują w Lovable; propozycji zastosowania migracji w Lovable
   właściciel nie zatwierdza.

## Rozważane opcje

- **A. Jedna migracja z całą zmianą N5 (wybrana).** Jedna jednostka review i cofnięcia; jedno zadanie
  na tych samych plikach testów (`rls_macierz.sql`, `katalog.sql`).
- **B. Dwie migracje (polityki osobno od strażnika).** Odrzucona: między nimi logistyka miałaby UPDATE
  dowolnych kolumn zamówień; jedno zadanie i tak zmienia oba obszary.
- **C. Edycja migracji Lovable z politykami tych tabel.** Odrzucona: łamie zasadę niezmieniania
  migracji i rozjeżdża repo z historią bazy w chmurze.

## Konsekwencje

- Stara baza w chmurze zachowuje dzisiejsze braki (logistyka nie obsługuje zamówień hurtowych,
  klient zmienia dowolne pola złożonego zamówienia) do zlecenia nowej bazy produkcyjnej (ryzyko
  przyjęte przez właściciela).
- Cofnięcie: nowa migracja `drop trigger if exists straz_zamowien_b2b on public.b2b_orders`, `drop
  policy if exists` 11 polityk N5, `drop function if exists private.straz_zamowien_b2b()` i
  `private.zamowienia_kierowcy()` (w tej kolejności); bez edycji migracji N5 po scaleniu. Polityki
  istniejące przed N5 nie wymagają przywracania (N5 ich nie zmienia).
