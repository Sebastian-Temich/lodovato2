# Wydanie N18: Hasła i konta (techniczne)

Zlecenie N18 „Hasła i konta”, kamień M28, zadania T75–T79 (issue #260–#264); ADR-043. Wymagania W-92–W-96
(`docs/00-intake/specyfikacja.md`, karty `docs/00-intake/funkcje/W-92.md`–`W-95.md`; W-96 to reguła w
specyfikacji). Plan: `docs/04-plan/plan.md`. Raporty zadań: `docs/07-realizacja/T-260.md`–`T-264.md`.

N18 ma jedną nową migrację, nową funkcję brzegową `konto-haslo` i zmiany w dwóch istniejących. Nie ma nowych
zależności, zmiennych aplikacji, zmian portów, konfiguracji ani workflow CI.

**Najważniejsze przy produkcji:** migracja, funkcje brzegowe i publikacja aplikacji idą w jednym kroku, a po
migracji każde istniejące konto musi ustawić własne hasło ([kolejność](#migracje-i-kolejność-przy-produkcji)).

## Co zmieniono

Kolejność według merge'a na `main`. Commity zadań to squash-merge PR. Punkt odniesienia „przed N18”: `a391f78`
(rodzic `a57a65a`, pierwszego commita cyklu).

| Zadanie (issue), PR, commit | Wymagania | Zmiana |
|---|---|---|
| T75 (#260), PR #265, `cfdae0f` | W-92, W-93 | Migracja `20261221230500_n18_haslo_tymczasowe.sql`: stan hasła, blokada sesji, zgoda na założenie konta; `admin-users` prosi o zgodę |
| T76 (#261), PR #266, `b09f788` | W-92, W-93, W-96 | „Nowy Użytkownik” i „Resetuj Hasło” z hasłem tymczasowym i „Wygeneruj”; zasada hasła na serwerze i w oknach; 403 dla zablokowanej sesji w `admin-users` i `update-b2b-order` |
| T77 (#262), PR #267, `d718d9a` | W-92, W-93, W-95 | Logowanie bez rejestracji, strona `/ustaw-haslo`, funkcja `konto-haslo`, „Zapomniałeś hasła?” bez e-maila; `/aktywacja` usunięta |
| T78 (#263), PR #268, `92b17ed` | W-94 | „Zmień hasło” obok „Wyloguj” w każdym panelu i na `/brak-widokow` |
| T79 (#264), PR #269, `b9c7d85` | O-9 | Instrukcje, zrzuty, dokumentacja techniczna, ten dokument i dokument produktowy |

### Konta i logowanie

| Element | Przed N18 | Po N18 |
|---|---|---|
| Założenie konta | „Zarejestruj się” albo administrator | Tylko administrator. `signUp` z pominięciem ekranu odrzuca wyzwalacz `straz_zakladania_kont` |
| Zgoda na konto | — | `admin-users` zapisuje jednorazową zgodę na adres (5 minut) w `private.zgody_zalozenia`; wyzwalacz ją zużywa |
| Błąd przy zakładaniu | Konto mogło zostać bez roli | Konto powstaje razem z rolą albo wcale |
| Pierwsze logowanie | Od razu panel | `/ustaw-haslo`; bez własnego hasła nie ma dostępu do danych, także przez API |
| „Zapomniałeś hasła?” | E-mail z linkiem, bez ekranu do ustawienia hasła | Informacja o kontakcie z administratorem |
| Zasada hasła | 6 znaków | 8–72 (limit w bajtach UTF-8), litera i cyfra; na ekranie i w funkcjach brzegowych |

### Hasła i sesje

| Element | Przed N18 | Po N18 |
|---|---|---|
| Zmiana własnego hasła | Brak | „Zmień hasło” z obecnym hasłem; inne urządzenia tracą dostęp do danych od razu |
| „Resetuj” | Nowe hasło, stare sesje działały dalej | Hasło tymczasowe, natychmiastowa blokada danych, usunięcie sesji |
| Blokada w bazie | — | `private.sesja_zablokowana()` w pomocnikach ról i w polityce restrykcyjnej na 35 tabelach `public` |
| Logi | Treść błędu | Przy hasłach i zakładaniu kont: krok, kod błędu i identyfikator konta |

Opis działania: `docs/techniczna/architektura.md` („Hasła i konta (N18)”), `baza-i-rls.md` („Blokada sesji
(N18)”) i `funkcje-brzegowe.md`.

## Instrukcje i zrzuty (T79)

| Plik | Zmiana |
|---|---|
| `docs/uzytkownik/README.md` | Logowanie, pierwsze logowanie, zmiana hasła, zapomniane hasło i komunikaty; bez rejestracji |
| 7 instrukcji ról | Rozdział „Hasło i pierwsze logowanie”, bo „Instrukcja” w aplikacji pokazuje tylko plik roli |
| `docs/uzytkownik/administrator.md` | „Dodaj użytkownika” i „Zresetuj hasło” z hasłem tymczasowym, nowe komunikaty |
| `tests/jednostkowe/instrukcja-pokrycie.test.ts` | Testy: trzy przebiegi hasła i zrzuty w każdej instrukcji, bez samodzielnej rejestracji |
| `e2e/zrzuty/` | 8 nowych zrzutów: 6 w `konto/` i dwa okna administratora; test wymaga pustych pól |
| `docs/uzytkownik/zrzuty/` | Artefakt `zrzuty-dokumentacji` z workflow „Zrzuty”, run 51012374577: 8 nowych i 63 odświeżone, bo „Zmień hasło” zmieniło nagłówek każdego panelu |

## Migracje i kolejność przy produkcji

| Plik | Co robi | Zgodność wstecz |
|---|---|---|
| `20261221230500_n18_haslo_tymczasowe.sql` | Dwie tabele `private`, dwa wyzwalacze na `auth.users`, funkcje i 7 RPC, nowe treści `has_role`, `is_admin_or_ceo` i `has_any_role`, 35 polityk restrykcyjnych; istniejące konta dostają hasło tymczasowe | Niczego nie usuwa, sygnatury bez zmian. Dla konta z własnym hasłem starsza aplikacja działa. Konto z hasłem tymczasowym nie zobaczy w niej danych, bo nie ma ona ekranu „Ustaw własne hasło” |

**N18 niczego nie wdraża.** Kod trafia do Lovable przez synchronizację z GitHubem, a publikuje go wyłącznie
właściciel. Starej bazy w chmurze nie zmieniamy (ADR-002), więc wydanie wymaga nowego projektu Supabase.

Kolejność (zlecenie produkcyjne, razem z właścicielem):

1. **Kopia** bazy docelowej, przed jakąkolwiek migracją.
2. **Wcześniejsze migracje** z repo po kolei, razem z N16 i N17
   ([wydanie N17](../../cykle/M18-n17-poprawki-przed-produkcja/wydanie/techniczna/wydanie-N17.md)).
3. **Ustawienia Auth** w panelu Supabase, tylko właściciel:

   | Ustawienie | Wartość | Po co |
   |---|---|---|
   | Rejestracja użytkowników | Wyłączona | Druga ochrona obok wyzwalacza |
   | Minimalna długość hasła | 8 | Zamyka zmianę hasła z pominięciem `konto-haslo` |
   | Wymagane znaki | Litery i cyfry | Jak wyżej |
   | Bezpieczna zmiana hasła | Włączona | Jak wyżej |

   `supabase/config.toml` celowo nie ma sekcji `[auth]` (ADR-002, ADR-043), więc repo tych ustawień nie
   przeniesie.
4. **Jeden krok, zanim pracownicy dostaną dostęp:**
   1. migracja `20261221230500_n18_haslo_tymczasowe.sql`;
   2. funkcje brzegowe `konto-haslo` (nowa), `admin-users` i `update-b2b-order`; `scripts/deploy-prod.sh` ich nie
      wdraża, robi to właściciel osobno;
   3. publikacja aplikacji.
5. **Pierwszy administrator**, gdy baza nie ma żadnego: `docs/techniczna/wdrozenie-i-przekazanie.md`, „Pierwsze
   uruchomienie nowej bazy”, krok 6. Konto w panelu Supabase też wymaga zgody (`konto_zgoda_zalozenia`).
6. **Hasła pracowników.** Migracja nie zmienia samych haseł: kto zna dotychczasowe, loguje się nim i ustawia
   nowe. Pozostałym administrator nadaje hasło przez „Resetuj” i przekazuje je poza aplikacją.
7. **Kontrola:**
   - logowanie kontem z hasłem tymczasowym otwiera „Ustaw własne hasło”, a potem panel;
   - „Zmień hasło” i „Resetuj” działają;
   - ekran logowania nie ma rejestracji, a `signUp` z kluczem publicznym jest odrzucony;
   - w bazie nie ma konta bez stanu hasła: `select count(*) from auth.users u left join private.stan_hasla s on
     s.user_id = u.id where s.user_id is null` zwraca 0.

Przerwa między migracją a publikacją blokuje wszystkich: do panelu nie wejdzie nikt, także administrator.

## Testy i CI

Źródło: `gh pr view NR --json headRefOid,mergeCommit,statusCheckRollup`.

| Zadanie | PR | Ostatni commit PR | CI | SH |
|---|---|---|---|---|
| T75 (#260) | #265 | `b0804e6` | 50931376239 zielony, z `baza` | 50931376180 |
| T76 (#261) | #266 | `ee9ef04` | 50986712560 zielony, z `baza` | 50986712888 |
| T77 (#262) | #267 | `258883e` | 50996853961 zielony, z `baza` | 50996853919 |
| T78 (#263) | #268 | `3ecc6ef` | 51006565262 zielony, `baza` pominięta (bez zmian w `supabase/`) | 51006565233 |
| T79 (#264) | #269 | wynik w raporcie `T-264.md` | — | — |

„Zielony” oznacza joby `lint`, `typecheck`, `test`, `build`, `audit`, `integracja` i `e2e`. PR etapów #257, #258 i
#259 zmieniały same dokumenty, więc joby testowe były w nich pominięte.

Wcześniejsze czerwone przebiegi:

- `baza` na PR #265: jedna asercja `n16_dostawa_odbiorcy.sql` zależy od godziny i pada między 23:00 a 24:00 UTC.
  Ponowiona na tym samym commicie była zielona.
- `e2e` na PR #268 (run 51002114175): cztery testy W-94 mierzyły wysokość okna w trakcie animacji. Poprawiono
  test, nie aplikację.
- Znane testy niestabilne w webkit przechodziły w powtórce.

| Sprawdzenie | Wynik | Przed N18 (`wydanie-N17.md`) |
|---|---|---|
| pgTAP po T75 (`T-260.md`) | 2907 asercji | 2808 |
| `pnpm lint:prog` | 134 błędy, próg 143 | 134 |
| `pnpm test` po T78 (`T-263.md`) | 89 plików, 1159 testów | 81 plików, 1045 testów |

Wyniki po T79 są w `docs/07-realizacja/T-264.md`.

**QA M28:** PASS (`docs/08-qa/raport-M28.md`, PR #270, testowany `cfb724f`). Run 51020459780:

- E2E: chromium 236/236, webkit 236/236, `lancuch` 1/1. W webkit W-90/K2 (z N17) padł raz na błędzie
  przeglądarki przy `page.goto` („WebKit encountered an internal error”) i przeszedł w powtórce.
- Integracja: 132/132 w 16 plikach.
- Nowy test `e2e/qa/M28-cykl-hasla-konta.spec.ts` przeszedł za pierwszym razem w obu przeglądarkach. Sprawdza dwa
  przepływy. Pierwszy: „Dodaj użytkownika” z „Wygeneruj”, potem „Ustaw własne hasło” i drugie urządzenie, które
  traci dostęp po „Zmień hasło”. Drugi: „Zapomniałeś hasła?”, potem „Resetuj” i własne hasło; stare hasła nie działają.
- W-92–W-96 są spełnione, O-1–O-9 sprawdzone. Nie ma zgłoszeń 🔴 ani 🟡.
- gitleaks: 934 commity, bez wycieków.

pgTAP w QA pochodzi z joba `baza` na PR #265–#267, bo na PR QA ten job się nie uruchamia (`supabase/` bez zmian).

## Granice

Scenariusz O-9. Sprawdzenie: `git diff --stat a391f78 b941c07` (`b941c07` = `main` przy starcie T79):
**103 pliki, 6984 dodane i 1049 usuniętych linii**.

| Sprawdzenie | Wynik |
|---|---|
| `git diff --name-status --diff-filter=MDR a391f78 b941c07 -- supabase/migrations` | Pusty: istniejące migracje bez zmian |
| `git diff --name-status a391f78 b941c07 -- supabase` | Jedna nowa migracja; funkcje `konto-haslo` (nowa), `admin-users`, `update-b2b-order` i `_shared/haslo.ts`; `seed.sql`; testy `n18_hasla.sql` (nowy), `katalog.sql`, `n13_porzadki.sql` |
| `git diff --stat a391f78 b941c07 -- package.json pnpm-lock.yaml pnpm-workspace.yaml supabase/config.toml .github scripts` oraz pliki konfiguracji Vite, Vitest, Playwright, ESLint, Tailwind i TypeScript, `index.html`, `.env.example` | Pusty: bez zależności, portów, workflow i konfiguracji |

Samo T79 zmienia `docs/uzytkownik/`, `docs/techniczna/`, `docs/wydanie/`, `e2e/zrzuty/`, `README.md`,
`tests/jednostkowe/instrukcja-pokrycie.test.ts` i dodaje raport `T-264.md`. Nie zmienia `src/` ani `supabase/`.

Po T79: QA M28 (PR #270) dodało `e2e/qa/M28-cykl-hasla-konta.spec.ts`, `docs/08-qa/raport-M28.md` i pola
`docs/08-qa/DoD.md`. PR wydania dodaje wynik QA w obu dokumentach wydania oraz dopisek o ikonie kłódki na
telefonie w `docs/uzytkownik/magazyn.md` i `produkcja.md` (uwaga z review PR #269).

### Porównanie z „Zakresem autoryzacji” planu

| Pliki | Ocena |
|---|---|
| Migracja, funkcje, ekrany, fikstury i nowe testy z kolumny „Pliki (własne)” planu | W zakresie |
| `supabase/tests/n13_porzadki.sql` (T75) | Poza listą planu; decyzja w `T-260.md` |
| `supabase/functions/admin-users/konta.ts`, `tests/jednostkowe/dane-na-ekranach.test.tsx` (T76) | Poza listą planu; decyzje w `T-261.md` |
| `supabase/functions/konto-haslo/zmiana.ts` (T77) | Poza listą planu; decyzja w `T-262.md` |
| `tests/integracja/w94-dwa-urzadzenia.test.ts` (T78) | Nowy test kryterium zadania, dopuszczony planem (`T-263.md`) |
| `tests/jednostkowe/instrukcja-pokrycie.test.ts` (T79) | Test kryterium 1 issue #264; decyzja w `T-264.md` |

### Pozostałe pliki w diffie

| Pliki | Skąd |
|---|---|
| `docs/00-intake/`, `docs/04-plan/`, `docs/06-zadania/`, wiersz N18 w `AGENTS.md` | Etapy zlecenia, PR #257–#259 |
| `docs/cykle/M18-n17-poprawki-przed-produkcja/`, szablony `DoD.md`, odnośniki do wydania N17 w `docs/techniczna/` i `README.md`, `docs/konfiguracja.md` | Start cyklu: przeniesienie dokumentów N17 |
| `CHANGELOG.md`, `docs/Projekt.md`, `docs/historia.md`, `docs/decyzje.md`, `docs/metryki.md`, `docs/backlog-drobne.md`, `docs/06-zadania/index.md` | Pliki wspólne orkiestratora |

## Uruchomienie i wdrożenie

Uruchomienie lokalne bez zmian: `README.md`, „Uruchomienie”. Po przejściu na N18 wykonaj
`shctl db reset --projekt lodovato` (od zera, z seedem). Samo `shctl db migrate` nada hasło tymczasowe także
kontom testowym, które już są w bazie. Seed ma jedno konto z hasłem tymczasowym do sprawdzenia pierwszego
logowania; opisuje je `supabase/seed.sql`.

## Cofnięcie

Próbnego cofnięcia nie uruchamiano.

| Co cofnąć | Jak | Skutek |
|---|---|---|
| „Zmień hasło” (T78) | `git revert 92b17ed` | Bez bazy. Hasło zmienia wtedy tylko administrator przez „Resetuj” |
| Sama aplikacja do N17 | Poprzednia wersja na hostingu | Tylko doraźnie. Osoby z własnym hasłem pracują, ale konta z hasłem tymczasowym, także nowe i po „Resetuj”, nie zobaczą danych |
| Całe N18 | Aplikacja i funkcje brzegowe z N17 oraz nowa migracja cofająca | Hasła ustawione przez użytkowników zostają. Rejestrację nadal blokuje ustawienie w panelu Supabase, jeśli je włączono |

Migracja cofająca, w tej kolejności: `drop policy "Blokada sesji (N18)"` z każdej tabeli `public`; treść
`has_role` i `is_admin_or_ceo` z `20260206140828`, `has_any_role` z `20261205122310`; `drop trigger`
`straz_zakladania_kont` i `zaloz_stan_hasla` na `auth.users`; `drop function` RPC i funkcji `private` N18;
`drop table` `private.zgody_zalozenia` i `private.stan_hasla`. Pliku migracji N18 nie usuwa się, więc commitu T75
nie cofa się przez `git revert`. W tym samym PR trzeba usunąć `n18_hasla.sql`, cofnąć wpisy w `katalog.sql` i
poprawić dokumentację.

## Znany stan

- Lokalnie i w CI Supabase Auth nie pilnuje zasady hasła. Osoba z własnym hasłem może bezpośrednim wywołaniem API
  ustawić słabsze. Na produkcji zamykają to ustawienia z kroku 3.
- Próby logowania w `konto-haslo` wychodzą z serwera funkcji. Gdy wiele osób naraz ustawia hasła, mogą trafić na
  limit Supabase Auth („Za dużo prób”). Pierwsze logowania warto rozłożyć w czasie albo sprawdzić limit w panelu.
- Zasada w panelu Supabase może nie uznawać polskich liter za litery. Hasło, w którym jedyne litery są polskie,
  mogłoby wtedy zostać odrzucone mimo spełnienia naszej zasady. Do sprawdzenia na nowym projekcie.
- Po „Resetuj” otwarty panel pracownika pokazuje puste dane, a nie komunikat, aż do odświeżenia strony.
- Zapomniane hasło jedynego administratora wymaga dostępu do panelu Supabase, dlatego potrzebne są co najmniej
  dwa konta administratora.
