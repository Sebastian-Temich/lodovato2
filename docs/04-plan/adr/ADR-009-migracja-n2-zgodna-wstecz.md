# ADR-009: Jedna migracja N2 zgodna wstecz, niestosowana w chmurze

Status: proponowana
Data: 2026-12-05

## Kontekst

- `AGENTS.md` i ADR-004: migracje są zgodne wstecz (expand/contract), istniejących plików migracji się
  nie zmienia. Ostatnia migracja w repo: `20260513062910_e3ce28d3-….sql`.
- Obszar ryzyka **Migracje bazy produkcyjnej** ma ocenę „do ustalenia”: migracje z repo trafiają do
  projektu Lovable przez synchronizację GitHuba; nie wiadomo, czy Lovable stosuje je w starej bazie w
  chmurze. Decyzja właściciela 2026-12-05 (odpowiedź 6): poprawka tylko w repo i bazie lokalnej; stara
  baza w chmurze zostaje z luką do nowej bazy produkcyjnej.
- Frontend się nie zmienia, więc poprzednia (i jedyna) wersja aplikacji musi działać na nowym
  schemacie dla wszystkich ról.

## Decyzja

1. **Jedna nowa migracja** `supabase/migrations/<znacznik>_n2_dane_dla_kont_bez_roli.sql`, ze znacznikiem
   czasu UTC z chwili utworzenia (późniejszym niż `20260513062910`), w jednej transakcji, w kolejności:
   schemat `private` i `private.has_any_role()` z grantami (ADR-007 pkt 1); `alter policy` 11 tabel,
   `alerts` i `b2b_orders` (ADR-007 pkt 2–4); `create or replace` `submit_b2b_order` i
   `get_b2b_availability` (ADR-007 pkt 5–6); granty kolumnowe `profiles` (ADR-008). Istniejące pliki
   migracji bez zmian; seed bez zmian.
2. **Zgodność wstecz.** Migracja tylko zawęża dostęp kont bez roli i ról bez potrzeby, nie usuwa ani nie
   zmienia kolumn, tabel, sygnatur funkcji ani nazw polityk; dzisiejszy frontend wszystkich ról działa
   bez zmian (dowód: job `e2e` wszystkich paneli i komórki 8 ról w `rls_macierz.sql`). Migracja jest
   idempotentna względem ponownego `supabase db reset` (`create schema if not exists`, `create or
   replace`).
3. **Dowody.** Job `baza`: `supabase db reset` od zera (wszystkie migracje i seed), pgTAP, `db lint`
   bez nowych błędów; `db advisors` (raport) bez nowych ostrzeżeń względem ostatniego przebiegu na
   `main`, porównanie w raporcie zadania. Lokalnie `shctl db reset` i `shctl db test --projekt lodovato`.
4. **Chmura i Lovable.** Agenci nie stosują migracji w żadnej bazie poza lokalną i CI i nie publikują w
   Lovable. Jeśli Lovable po synchronizacji zaproponuje zastosowanie migracji w bazie, właściciel nie
   zatwierdza bez osobnej decyzji (ryzyko w planie, zadanie właściciela).

## Rozważane opcje

- **A. Jedna migracja z całą zmianą N2 (wybrana).** Jedna jednostka do review i cofnięcia; jedno
  zadanie zmienia te same pliki testów (`rls_macierz.sql`, `katalog.sql`).
- **B. Osobne migracje per wymaganie (W-04–W-07).** Odrzucona: bez korzyści przy jednym zadaniu, a
  `katalog.sql` i tak dostaje jedną aktualizację sum.
- **C. Edycja migracji z Lovable, które tworzą polityki.** Odrzucona: łamie zasadę niezmieniania
  istniejących migracji i rozjeżdża repo z historią bazy w chmurze.

## Konsekwencje

- Stara baza w chmurze dalej wydaje dane firmy i alerty kontom bez roli (ryzyko przyjęte, odpowiedź 6),
  do zlecenia nowej bazy produkcyjnej, które zastosuje migracje z repo od zera.
- Cofnięcie: nowa migracja odwracająca zmiany (ADR-007, ADR-008, „Cofnięcie”); bez edycji tej migracji
  po scaleniu.
