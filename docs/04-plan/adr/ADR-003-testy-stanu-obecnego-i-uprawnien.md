# ADR-003: Testy stanu obecnego bez napraw; dowody dla auth, RLS, RPC i edge functions

Status: proponowana
Data: 2026-12-04

## Kontekst

- Zasada M1 (`docs/00-analiza/raport.md`, „Dług techniczny”): M1 uruchamia, testuje i diagnozuje,
  nie naprawia zachowania aplikacji, bezpieczeństwa ani zależności.
- Obszar ryzyka **Auth i RLS** ma ocenę 🔴: otwarta rejestracja z auto-potwierdzeniem, polityki
  `auth true`, `inventory_moves` i `b2b_*` z zapisem klienta B2B, `safe_dispatch_move` wywoływalny
  przez `anon`, `verify_employee_pin` i `get_pos_live_shortages` bez auth, cztery edge functions bez
  autoryzacji (E-001). Minimalny dowód z procesu: testy uprawnień pozytywne i negatywne dla każdej
  roli.
- Role w aplikacji (`app_role`): `admin`, `ceo`, `production_manager`, `warehouse`, `logistics`,
  `driver`, `pos_leader`, `b2b_client`, plus użytkownik zalogowany bez roli i `anon`.
- Repo ma jeden pusty test. Testy E2E uruchamia wyłącznie CI.

## Decyzja

1. **Testy charakteryzujące.** Test opisuje zachowanie **oczekiwane** (karta F-NN, „Zachowanie do
   zachowania”, wątki „zrobione” z `watki-z-rozmow.md`, zasada bezpieczeństwa). Gdy kod się z nim
   nie zgadza, test zostaje oznaczony jako znany błąd i nie zmienia się kodu:
   - Vitest i Playwright: `test.fails(...)` (test przejdzie dopiero po naprawie i wtedy zmusi do
     zdjęcia oznaczenia); `test.skip` tylko gdy test nie może się wykonać (brak ekranu, F-24);
   - pgTAP: asercja oczekiwanego zachowania w bloku `todo` (`SELECT todo('B-NN', n)`).
   Każde oznaczenie ma identyfikator błędu `B-NN` w nazwie testu, a raport z testów M1 ma dla
   każdego `B-NN` wagę, opis, test i propozycję naprawy.
2. **Trzy poziomy testów bezpieczeństwa:**
   - **baza (pgTAP, `supabase/tests/`, `shctl db test` i job `baza`):** dla każdej tabeli `public` i
     każdej z ról (w tym bez roli i `anon`) przez `set local role` i `request.jwt.claims`: SELECT,
     INSERT, UPDATE, DELETE, pozytywnie (rola może) i negatywnie (rola nie może); dla każdego RPC
     `SECURITY DEFINER` i triggera z tabeli „RPC i triggery” analizy: wywołanie przez `anon`, przez
     zalogowanego bez roli i przez właściwą rolę; stan katalogu (`pg_policies`, `pg_proc.prosecdef`,
     `proconfig`, granty `EXECUTE` dla `PUBLIC`) zapisany jako test;
   - **API (Vitest, `tests/integracja/`, job CI z lokalnym Supabase):** te same scenariusze przez
     supabase-js z kluczem `anon` i sesjami kont z seeda, w tym rejestracja nowego konta i jego
     uprawnienia; tylko scenariusze, których pgTAP nie odda (Auth, Realtime, edge functions);
   - **edge functions (Vitest przeciw `supabase functions serve` w CI):** wywołanie bez nagłówka,
     z kluczem `anon`, z sesją roli bez uprawnień i z sesją admina, dla `admin-users`
     (w tym `bootstrap_users`), `update-b2b-order` i trzech `qa-*`. Testy działają tylko na kontach
     syntetycznych z seeda; adresy e-mail zaszyte w kodzie funkcji nie istnieją lokalnie.
3. **Testy funkcjonalne (Playwright, `e2e/`, job `e2e`):** jedna specyfikacja na kartę F-NN,
   wejście od `/login` kontem danej roli z seeda i nawigacja do punktu wejścia karty; chromium i
   webkit, `workers: 1`, Playwright `1.61.1`.
4. **Weryfikacja kodu** to przegląd statyczny (lint, `tsc`, `pnpm audit`, znane błędy z
   `docs/Poprawki.md`, operacje bez transakcji) z wynikiem w raporcie, bez zmian kodu.
5. Hasła kont testowych w seedzie są jawnymi wartościami tylko dla lokalnej bazy, wspólne dla
   wszystkich kont, opisane jako testowe w `supabase/seed.sql`; nie przypominają haseł produkcyjnych.
   Gdy gitleaks je zgłosi, `T1`/`T2` dopisuje wpis `.gitleaksignore` dla tej linii seeda.

## Rozważane opcje

- **A. Testy charakteryzujące z oznaczeniem znanych błędów (wybrana).** CI zielone, a każdy błąd ma
  test, który zmieni stan po naprawie.
- **B. Testy opisujące stan obecny (asercja zachowania błędnego).** Utrwala luki jako „poprawne”;
  odrzucona.
- **C. Testy czerwone do czasu naprawy.** CI stale czerwone blokuje merge każdego zadania; odrzucona.

## Konsekwencje

- Dowody dla obszaru Auth i RLS w kryteriach zadań `06-zadania`: macierz rola × tabela × operacja
  z wynikiem pozytywnym i negatywnym, lista RPC i edge functions z wywołaniem `anon`.
- Kod aplikacji, polityki, RPC i edge functions w M1 nie zmieniają się; review traktuje każdą taką
  zmianę jako 🔴 wyjście poza plan.
- Zadania po M1 (naprawy) zdejmują oznaczenia `test.fails`/`todo` swoich `B-NN`.
- Cofnięcie: nowy ADR; testy zostają jako regresja.
