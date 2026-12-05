# ADR-003: Testy stanu obecnego bez napraw; dowody dla auth, RLS, RPC i edge functions

Status: proponowana
Data: 2026-12-04
Pkt 6 (fikstura kont `qa-*`) i zakres zasady „bez napraw” dla zlecenia N1: zastąpione przez ADR-005.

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
   - Vitest (jednostkowe i `tests/integracja/`): `test.fails('B-NN: …', …)`;
   - Playwright (`e2e/`): wywołanie `test.fail(true, 'B-NN')` na początku ciała testu albo
     `test.fail('B-NN: …', async …)` (Playwright nie ma `test.fails`);
   - pgTAP (`supabase/tests/`): asercja oczekiwanego zachowania w bloku `todo`
     (`SELECT todo('B-NN', n)`);
   - we wszystkich trzech: oczekiwana porażka daje wynik zielony (CI przechodzi), a niespodziewane
     przejście testu (np. po naprawie) daje wynik czerwony w Vitest i Playwright i raport „unexpected
     TODO pass” w pgTAP, co zmusza do zdjęcia oznaczenia w zadaniu naprawy;
   - `test.skip` (Vitest, Playwright) tylko gdy test nie może się wykonać (brak ekranu, F-24), z
     `B-NN` w nazwie.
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
     (w tym `bootstrap_users`), `update-b2b-order` i trzech `qa-*`, z asercjami na rzeczywiste skutki
     (pkt 6). Testy działają wyłącznie na lokalnej bazie (CI), nigdy na chmurze.
6. **Tożsamości dla testów funkcji `qa-*` i `bootstrap_users`.** `qa-create-driver`,
   `qa-cleanup-users` i `qa-reset-passwords` działają na adresach e-mail i hasłach zaszytych w swoim
   kodzie. Te adresy są w domenie firmy, a jeden to adres prywatny, więc nie da się ich zastąpić
   domeną `@example.test` bez zmiany kodu funkcji, której M1 nie robi. Mechanizm:
   - osobna fikstura testowa `tests/integracja/fikstury/konta-qa.ts`, **nie** `supabase/seed.sql`
     (seed zostaje w pełni syntetyczny, ADR-004); fikstura nie kopiuje adresów do repo, tylko w czasie
     testu odczytuje stałe z plików `supabase/functions/qa-*/index.ts` (i z `admin-users` dla
     `bootstrap_users`) i zakłada dokładnie te konta w lokalnym Auth kluczem `service_role` z
     `supabase status` w jobie CI; nazwy, hasła startowe i role kont fikstury są syntetyczne;
   - fikstura zakłada konta przed każdym testem funkcji i usuwa je po nim (`beforeEach`/`afterEach`),
     więc testy są od siebie niezależne i nie zostawiają kont w bazie;
   - logi testów i raport nie wypisują adresów ani haseł z kodu funkcji (asercje na liczby i flagi,
     w komunikatach tylko indeks konta);
   - samo zaszycie adresów (dane osobowe) i haseł w kodzie funkcji raport zapisuje jako osobny błąd
     `B-NN` 🔴 (powiązany z E-001), z naprawą „usunąć funkcje `qa-*`” po M1.
   Asercje na rzeczywiste skutki (oprócz kodu odpowiedzi):
   - `qa-reset-passwords`: przed wywołaniem konto fikstury loguje się hasłem startowym; po wywołaniu
     bez autoryzacji logowanie hasłem startowym nie przechodzi (hasło zmienione), a odpowiedź zawiera
     pole hasła (wyciek); oczekiwane zachowanie („bez autoryzacji: 401, hasło bez zmian”) jako
     `test.fails` z `B-NN`;
   - `qa-cleanup-users`: konta z listy usuwanych znikają z `auth.users`, konta z listy zachowywanych
     mają zmienione hasło i przypisaną rolę w `user_roles`, brakujące są tworzone;
   - `qa-create-driver`: powstaje konto z rolą `driver`, profil i zasób przypisany w kodzie funkcji;
     ponowne wywołanie nie tworzy duplikatu;
   - `admin-users` `bootstrap_users`: bez nagłówka `Authorization` zmienia hasło istniejącego konta
     fikstury i przepina `user_roles`/`profiles` (sprawdzone odczytem kluczem `service_role`).
3. **Testy funkcjonalne (Playwright, `e2e/`, job `e2e`):** jedna specyfikacja na kartę F-NN,
   wejście od `/login` kontem danej roli z seeda i nawigacja do punktu wejścia karty; chromium i
   webkit, `workers: 1`, Playwright `1.61.1`.
4. **Weryfikacja kodu** to przegląd statyczny (lint, `tsc`, `pnpm audit`, znane błędy z
   `docs/Poprawki.md`, operacje bez transakcji) z wynikiem w raporcie, bez zmian kodu.
5. Hasła kont testowych w seedzie są jawnymi wartościami tylko dla lokalnej bazy, wspólne dla
   wszystkich kont, opisane jako testowe w `supabase/seed.sql`; nie przypominają haseł produkcyjnych.
   Gdy gitleaks je zgłosi, `T2` (właściciel seeda) dopisuje wpis `.gitleaksignore` dla tej linii seeda.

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
- Zadania po M1 (naprawy) zdejmują oznaczenia (`test.fails`, `test.fail()`, `todo`) swoich `B-NN`.
- Cofnięcie: nowy ADR; testy zostają jako regresja.
