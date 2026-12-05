# ADR-005: Naprawy N1 poza „Zasadą M1”; neutralna fikstura kont i testy uprawnień usługi kont

Status: proponowana
Data: 2026-12-05

## Kontekst

- `AGENTS.md`, „Stack (kontrakt)”, wiersz „Zasada M1”: kod `src/`, polityki, RPC, edge functions i
  wersje zależności się nie zmieniają, a błąd dostaje oznaczenie oczekiwanej porażki (ADR-003).
  Zlecenie N1 (specyfikacja w rewizji `6289167`, zaakceptowana 2026-12-05) z definicji zmienia edge
  functions: usuwa akcję `bootstrap_users` z `admin-users` i trzy funkcje `qa-*`. Zmiana kontraktu
  wymaga ADR.
- ADR-003 pkt 6: fikstura `tests/integracja/fikstury/konta-qa.ts` w czasie testu czyta adresy kont i
  hasła z kodu funkcji `qa-*` i `admin-users`. Po usunięciu funkcji ten mechanizm nie ma źródła, a jej
  pomocnicze (zakładanie i usuwanie kont, hasło startowe, liczba ról) używają też testy `anon`,
  `rejestracja` i `b2b-wspolbieznosc`.
- Obszar ryzyka **Auth i RLS** ma w specyfikacji ocenę `tak`. Dziś `admin-users` sprawdza sesję i rolę
  `admin`/`ceo` dla akcji F-03, ale testy z M1 pokrywają tylko `list_users`. Minimalny dowód: testy
  uprawnień pozytywne i negatywne dla każdej roli.
- Odpowiedzi właściciela (specyfikacja, „Do potwierdzenia” 1, 2, 4, 7): dostęp bez zmian (Administrator
  i Prezes); `bootstrap_users` po zmianie to nieznana akcja; wywołanie usuniętej funkcji kończy się
  „nie znaleziono” bez skutku, a testy „skutek B-NN” są usuwane; pomocnicze przechodzą do neutralnej
  fikstury.

## Decyzja

1. **Zakres zasady M1.** Wiersz „Zasada M1” w `AGENTS.md` dostaje wyjątek: zlecenie napraw
   zaakceptowane przez właściciela zmienia wyłącznie pliki ze swojego „Zakresu autoryzacji” w planie
   i zdejmuje oznaczenia oczekiwanej porażki tylko swoich `B-NN`. Dla N1 to `admin-users`, katalogi
   `qa-*`, `tests/integracja/`, dokumenty z W-02, karta F-03 i dokumentacja wydania N1
   (`docs/04-plan/plan.md`, „Zakres autoryzacji”). Poza tym zakresem zasada M1 obowiązuje dalej
   (`src/`, polityki, RPC, migracje, zależności, pozostałe `B-NN`).
2. **Oznaczenia.** N1 zdejmuje `test.fails` z B-605, B-208, B-209, B-210, B-211, B-212 i B-214; testy
   z tymi numerami w nazwie zostają jako zwykłe testy regresji. Oznaczenia innych błędów (np. B-213 w
   `anon.test.ts`) zostają bez zmian.
3. **Neutralna fikstura kont (zastępuje pkt 6 ADR-003).** `tests/integracja/fikstury/konta.ts`
   zakłada i usuwa konta fikstury kluczem `service_role` lokalnego Supabase, wyłącznie z adresami
   `@example.test` generowanymi w teście, syntetycznym hasłem startowym i rolami; daje też liczbę ról
   konta. Nie czyta żadnego pliku z `supabase/functions/` i nie zawiera adresów ani haseł z kodu
   `qa-*` i `bootstrap_users`. `konta-qa.ts` jest usuwana, importy przechodzą na `konta.ts`.
4. **Testy uprawnień `admin-users` (dowód Auth).** Dla każdej akcji (`list_users`, `create_user`,
   `delete_user`, `reset_password`, `update_role`, oraz `bootstrap_users` jako nieznanej):
   - negatywne: bez nagłówka `Authorization` → 401, kluczem anon → 401, sesją `warehouse` (rola bez
     uprawnień) → 403; asercja braku skutku odczytem kluczem `service_role` (konto nie powstaje, nie
     znika, logowanie starym hasłem działa, `user_roles` i `profiles` bez zmian);
   - pozytywne: sesją admina akcje F-03 dają 200 i skutek w bazie (W-01/K3); `bootstrap_users` sesją
     admina → 400 „Nieznana akcja” bez skutku (W-01/K1);
   - rola `ceo` ma dostęp jak dziś; jedna asercja pozytywna sesją `ceo` dla `list_users` wystarczy
     jako dowód, że zestaw ról się nie zmienił.
5. **Usunięte funkcje `qa-*` (B-209–B-211).** Testy zostają z numerami `B-NN`: wywołanie każdej
   usuniętej funkcji kluczem anon i sesją admina daje 404, a bez nagłówka odpowiedź nie jest 2xx
   (brama `functions serve` może odpowiedzieć 401 albo 404); w każdym przypadku żadne konto fikstury
   nie zmienia hasła ani roli i nie powstaje nowe konto. Testy „skutek B-208…B-211” są usuwane.
6. **E2E F-03** (`e2e/admin/F-03-uzytkownicy.spec.ts`) zostaje bez zmian jako regresja panelu
   „Użytkownicy” (W-01/K5).

## Rozważane opcje

- **A. Wyjątek od zasady M1 ograniczony zakresem autoryzacji zlecenia (wybrana).** Kolejne zlecenia
  napraw (N2–N11) używają tego samego mechanizmu bez kolejnej zmiany kontraktu.
- **B. Usunięcie zasady M1 z kontraktu.** Odrzucona: pozostałe `B-NN` wciąż mają oznaczenia i zasada
  chroni je przed przypadkowymi naprawami poza zleceniem.
- **C. Zostawić fikstury `qa-*` do testów historycznych.** Odrzucona: wymaga danych z usuniętego kodu
  i trzymałaby dane osobowe w repo (ADR-006).

## Konsekwencje

- `AGENTS.md`, wiersz „Zasada M1”, zmieniony w tym etapie.
- ADR-003 pkt 6 przestaje obowiązywać (dopisek w ADR-003); pozostałe punkty ADR-003 obowiązują.
- Zadanie N1 ma kryteria z dowodami z pkt 4 i 5; review traktuje zmianę poza zakresem autoryzacji N1
  albo zdjęcie oznaczeń innych `B-NN` jako 🔴.
- Cofnięcie: nowy ADR; testy regresji zostają.
