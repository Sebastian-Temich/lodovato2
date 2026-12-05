# Plan: lodovato, cykl M2-n1-funkcje-bez-autoryzacji (N1: usunięcie funkcji bez autoryzacji)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `6289167` (zaakceptowana 2026-12-05, punkty 1–7
„Do potwierdzenia” przyjęte z proponowanymi odpowiedziami, `docs/decyzje.md`) oraz karty
`docs/00-intake/funkcje/W-01.md` i `W-02.md`. Wymagania przywołujemy numerami `W-NN`, kryteria kart
jako `W-NN/Kn`. Zadania rozpisuje etap `06-zadania` (`docs/06-zadania/zadania.yaml`).

Poprzedni cykl: `docs/cykle/M1/04-plan/plan.md` (kamienie M1–M3, zadania T1–T9). Ten plan opisuje
tylko zmianę względem niego; architektura, środowiska, ADR-001–004 i „Stack (kontrakt)” obowiązują
dalej, poza zmianami z ADR-005 i ADR-006.

Dane logowania: hasła i adresy e-mail kont z funkcji `qa-*`, z akcji `bootstrap_users` i z
dokumentów, które W-02 usuwa, nie są przepisywane do planu, zadań, commitów, PR ani raportów;
dokumenty opisują je ogólnie („hasła zapisane w kodzie funkcji”).

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions w Deno). N1 usuwa kod z warstwy edge functions, przepisuje testy integracyjne i usuwa dane
logowania z dokumentacji. Frontend (`src/`), polityki, RPC i migracje się nie zmieniają.

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Usługa kont `admin-users` bez akcji `bootstrap_users` | Endpoint `POST /functions/v1/admin-users` (akcje `list_users`, `create_user`, `delete_user`, `reset_password`, `update_role`); w UI `/admin` › Użytkownicy (`src/components/admin/UsersList.tsx`, bez zmian) | brak designu: ekran bez zmian (F-03, `docs/00-analiza/funkcje/F-03.md`) | W-01 | M4 |
| Usunięte funkcje `qa-create-driver`, `qa-cleanup-users`, `qa-reset-passwords` | Endpointy `/functions/v1/qa-*` przestają istnieć; katalog `supabase/functions/` ma tylko `admin-users` i `update-b2b-order` | nie dotyczy: brak ekranu | W-02 | M4 |
| Dokumentacja bez danych logowania | `docs/tested_users.md` (usunięty), `docs/test/POS_test.md` (sekcja danych dostępowych odsyła do konta `pos_leader` z `supabase/seed.sql`) | nie dotyczy | W-02 | M4 |
| Testy regresji E-001 | `pnpm test:integracja` (job CI `integracja`): `tests/integracja/edge-admin-users.test.ts`, `anon.test.ts`, testy B-209–B-212; neutralna fikstura kont `tests/integracja/fikstury/konta.ts`; e2e F-03 `e2e/admin/F-03-uzytkownicy.spec.ts` (job `e2e`) | nie dotyczy | W-01, W-02, W-03 | M4 |

### Model danych

Bez zmian schematu i bez nowych migracji (`db_migracja: false`). Zasada z cyklu M1 obowiązuje:
migracje są zgodne wstecz (expand/contract), istniejących plików migracji się nie zmienia, także
migracji z adresami kont technicznych (`20260423124558`/`…559`, `20260429081307`); ich usunięcie to
zlecenie nowej bazy produkcyjnej. Seed (`supabase/seed.sql`) bez zmian.

### Integracje

Bez zmian i bez nowych usług. Lokalny Supabase w CI serwuje edge functions przez
`supabase functions serve`; po N1 serwuje dwie funkcje.

### Bezpieczeństwo

- **Auth (ADR-005):** usługa kont wykonuje każdą akcję wyłącznie po sprawdzeniu nagłówka
  `Authorization`, `getUser()` i roli `admin` albo `ceo` w `user_roles` (jak dziś dla akcji F-03).
  Akcja `bootstrap_users` znika; jej wywołanie kończy się jak każda nieznana akcja (401 bez sesji,
  403 bez uprawnień, 400 „Nieznana akcja” dla admina). Zestaw ról z dostępem się nie zmienia.
- **Dowody (ADR-005):** testy uprawnień pozytywne i negatywne dla każdej akcji `admin-users`: bez
  nagłówka, kluczem anon, sesją `warehouse` (rola bez uprawnień) i sesją admina, z asercją skutku w
  bazie (odczyt kluczem `service_role` lokalnego Supabase), także dla usuniętych funkcji `qa-*`.
- **Dane osobowe (ADR-006):** usunięcie adresów e-mail i haseł kont z bieżącej wersji kodu i
  dokumentacji, bez przepisywania historii git; testy i fikstury nie zawierają tych wartości ani ich
  skrótów; logi testów bez adresów kont; skan sekretów (`gitleaks`) zielony.
- **Sekrety:** bez zmian; tylko klucze lokalnego Supabase z `supabase status` w jobie CI.

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (`docs/cykle/M1/04-plan/plan.md`, ADR-002): LOCAL i CI na lokalnym
Supabase, brak PREVIEW i STAGING, PROD to Lovable + stara baza Supabase Cloud bez dostępu agentów.
N1 niczego nie wdraża: zmiana trafia do repo (i przez synchronizację do projektu Lovable jako kod),
ale funkcje w starej bazie w chmurze zostają w obecnej wersji do zlecenia nowej bazy produkcyjnej
(decyzja właściciela 2026-12-05).

### Decyzje

ADR z cyklu M1 obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md),
[ADR-002](adr/ADR-002-lokalny-supabase-i-droga-na-produkcje.md),
[ADR-003](adr/ADR-003-testy-stanu-obecnego-i-uprawnien.md),
[ADR-004](adr/ADR-004-migracje-i-seed-m1.md)), z wyjątkami:

- [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md): zasada M1 „bez napraw” nie
  obowiązuje w zakresie zlecenia N1 (zmiana wiersza „Zasada M1” w `AGENTS.md`); pkt 6 ADR-003
  (fikstura kont `qa-*`) zastąpiony neutralną fiksturą kont; testy uprawnień każdej akcji usługi kont
  i oczekiwane odpowiedzi usuniętych funkcji (obszar ryzyka Auth i RLS).
- [ADR-006](adr/ADR-006-dane-logowania-kont-w-repo.md): usunięcie danych logowania kont z bieżącego
  kodu i dokumentacji bez przepisywania historii git; test B-212 bez zapisywania wartości (obszar
  ryzyka Dane osobowe).

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: cykl M1 skończył na M3, więc N1 to kamień M4. Szkielet
istnieje z cyklu M1 (`T1`: pnpm, CI, Playwright, lokalny Supabase), więc nie ma osobnego kamienia
szkieletu. Kamień M4 to jeden pionowy przekrój ścieżki „administrator zarządza kontami, a nikt inny
nie zmieni konta”: kod usługi, testy uprawnień od endpointu, regresja e2e od `/admin` › Użytkownicy,
dokumentacja i dokumentacja wydania N1.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M4 | Usługa kont bez furtki i repo bez funkcji `qa-*` | `admin-users` bez `bootstrap_users`; katalogi `qa-*` i `docs/tested_users.md` usunięte, `POS_test.md` bez danych logowania; testy B-605, B-208–B-212 i B-214 jako zwykłe zielone testy regresji; testy uprawnień każdej akcji usługi kont (pozytywne i negatywne); neutralna fikstura kont; karta F-03 zaktualizowana („Znane problemy”, „Było → ma być”); dokumentacja wydania N1; CI zielone (w tym `integracja`, `e2e`, `gitleaks`) | W-01, W-02, W-03 | Plan zaakceptowany przez właściciela |

Poza zakresem kamienia: zmiany w starej bazie w chmurze (funkcje wdrożone tam, hasła kont),
przepisywanie historii git, publikacja w Lovable i wdrożenie funkcji, nowa baza produkcyjna i konta
techniczne z migracji, pozostałe błędy z raportu M1 (N2–N11, w tym `update-b2b-order` i RPC), zmiana
zestawu ról z dostępem do usługi kont, zmiany `src/`, polityk, RPC, migracji i zależności.

Zarys zadań dla etapu `06-zadania` (ostateczny podział tam): jedno grube zadanie `T10` (ID dalej od
`T9` z cyklu M1), `milestone: M4 Usługa kont bez furtki i repo bez funkcji qa-*`, `typ: fix`,
`kategoria: bezpieczenstwo`, `stack: [supabase]`, `db_migracja: false`. Jedno zadanie, bo W-01–W-03
zmieniają te same pliki testów i fikstury (podział dałby konflikty); jest też ostatnim zadaniem, więc
zawiera dokumentację wydania N1 (`docs/wydanie/techniczna/wydanie-N1.md`,
`docs/wydanie/produktowa/N1.md`). Pliki: `supabase/functions/admin-users/index.ts`, usuwane
`supabase/functions/qa-*/`, `tests/integracja/` (testy edge, `anon.test.ts`, `rejestracja.test.ts`,
`b2b-wspolbieznosc.test.ts`, fikstura `konta-qa.ts` → `konta.ts`), `docs/tested_users.md`,
`docs/test/POS_test.md`, `docs/00-analiza/funkcje/F-03.md`, dokumentacja wydania. Kryteria: W-01/K1–K5,
W-02/K1–K4 i kryteria W-03 ze specyfikacji; W-02/K3 (brak loginu i hasła w `POS_test.md`) sprawdza
review ręcznie, bo test nie może znać usuniętych wartości.

## Zadania właściciela

N1 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”).

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-005, ADR-006) | `06-zadania` | Wiadomość do orkiestratora |
| Odbiór N1 na wynikach CI i dokumentacji wydania | zamknięciem zlecenia | Scenariusze O-1–O-6 |
| Usunięcie funkcji `qa-*` i starej `admin-users` z bazy w chmurze, zmiana haseł kont | zleceniem nowej bazy produkcyjnej | Poza N1; ryzyko przyjęte 2026-12-05 |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N1 (ADR-002); N1 nie ma stagingu ani wdrożenia |
| Publikacja w Lovable | po decyzji właściciela | Poza N1; agent nie publikuje |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Funkcje bez autoryzacji nadal działają w starej bazie w chmurze, a hasła i adresy zostają w historii publicznego repo | Przejęcie kont w obecnej produkcji | Przyjęte przez właściciela 2026-12-05; usunięcie w zleceniu nowej bazy | właściciel |
| Synchronizacja Lovable przenosi zmianę `supabase/functions/` do projektu Lovable | Lovable może wdrożyć nową wersję `admin-users` (bez furtki) albo zostawić stare `qa-*` w chmurze | Zmiana tylko usuwa kod; nowa wersja `admin-users` zachowuje akcje F-03, więc ewentualne wdrożenie nie psuje panelu; stan chmury poza N1 | właściciel (obserwacja), orkiestrator |
| Brama `functions serve` odpowiada na usuniętą funkcję innym kodem niż 404 (np. 401 bez nagłówka) | Test B-209–B-211 zbyt ścisły albo zbyt luźny | ADR-005: asercja „odmowa (401 albo 404), nigdy 2xx, brak skutku w Auth i `user_roles`”; 404 sprawdzane dla wywołania z kluczem i sesją | worker `T10` |
| Usunięta fikstura `konta-qa.ts` jest używana przez `rejestracja`, `b2b-wspolbieznosc`, `anon` | Czerwone testy niezwiązane z N1 | ADR-005: wspólne pomocnicze przeniesione do `fikstury/konta.ts` bez danych z kodu `qa-*`; job `integracja` w całości zielony | worker `T10` |
| Wartości haseł lub adresów trafiają do commitu, PR albo raportu przy usuwaniu | Nowy wyciek w publicznym repo | ADR-006: diff tylko usuwa; opisy ogólne; `gitleaks` na PR; review sprawdza diff ręcznie | worker `T10`, reviewer |
| Zmiana testów zdejmuje oznaczenia innych błędów (np. B-213 w `anon.test.ts`) | Utrata dowodów N2–N11 | ADR-005: zdejmowane tylko oznaczenia B-605, B-208–B-212, B-214; pozostałe `test.fails` zostają | worker `T10`, reviewer |

## Scenariusze odbioru

Brak stagingu: scenariusze sprawdza QA kamienia M4 w CI (joby `integracja`, `e2e`, `gitleaks`) na PR
`T10`; właściciel odbiera na wynikach CI, raporcie zadania i dokumentacji wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Stara furtka „bootstrap” zamknięta | Job `integracja`: `bootstrap_users` z adresem konta fikstury i nowym hasłem bez nagłówka, kluczem anon, sesją `warehouse`, sesją admina | 401, 401, 403, 400 „Nieznana akcja”; konto loguje się hasłem startowym, role, profil i lista kont bez zmian | W-01/K1, W-03 | M4 |
| O-2 | Obcy nie zarządza kontami | Job `integracja`: `list_users`, `create_user`, `delete_user`, `reset_password`, `update_role` bez nagłówka, kluczem anon i sesją `warehouse` | 401, 401 albo 403; konto nie powstaje, nie znika, hasło i rola bez zmian | W-01/K2 | M4 |
| O-3 | Administrator zarządza kontami jak dziś | Job `integracja`: te akcje sesją admina na koncie fikstury; job `e2e`: `/login` jako admin › `/admin` › Użytkownicy (F-03) | 200 i skutek w bazie (konto powstaje, loguje się nowym hasłem, ma nową rolę, znika); e2e F-03 zielone | W-01/K3, W-01/K5 | M4 |
| O-4 | Funkcji testowych nie ma | Lista `supabase/functions/`; job `integracja`: wywołanie każdej usuniętej funkcji `qa-*` bez nagłówka, kluczem anon i sesją admina | Tylko `admin-users` i `update-b2b-order`; każde wywołanie odrzucone (404 albo 401 bez nagłówka), żadne konto nie powstaje ani nie zmienia hasła | W-02/K1, W-02/K2, W-03 | M4 |
| O-5 | Dokumentacja bez danych logowania | Przegląd `docs/` w review PR `T10`; test B-212 | `docs/tested_users.md` nie istnieje, `docs/test/POS_test.md` odsyła do konta `pos_leader` z lokalnego seeda bez loginu i hasła; test B-212 zielony bez zapisanych wartości | W-02/K3, W-03 | M4 |
| O-6 | Luki pilnowane przez CI | `grep` oznaczeń w `tests/integracja/`; pełny przebieg CI na PR `T10` | Brak `test.fails` z B-605, B-208–B-212, B-214, a testy z tymi numerami są zwykłymi testami; joby `lint`, `typecheck`, `test`, `integracja`, `e2e`, `gitleaks` zielone | W-02/K4, W-03 | M4 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M4 cyklu `M2-n1-funkcje-bez-autoryzacji` (zadanie `T10` i QA kamienia).
- Zakres: W-01–W-03 w granicy ADR-005 i ADR-006. Zmiany wyłącznie w
  `supabase/functions/admin-users/index.ts` (usunięcie bloku `bootstrap_users`), usunięciu katalogów
  `supabase/functions/qa-create-driver/`, `qa-cleanup-users/`, `qa-reset-passwords/`, w
  `tests/integracja/` (testy i fikstury), `docs/tested_users.md` (usunięcie), `docs/test/POS_test.md`
  (sekcja danych dostępowych), `docs/00-analiza/funkcje/F-03.md`, dokumentacji wydania N1 w
  `docs/wydanie/` i raporcie zadania. Dostępy: lokalny Supabase (`shctl db`) i runnery GitHuba (CI z
  lokalnym Supabase w Dockerze). Płatne usługi: tylko minuty GitHub Actions z limitu konta.
- Do kiedy: do odbioru zlecenia N1 przez właściciela.
- Wymaga nowej decyzji właściciela: jakikolwiek dostęp do bazy w chmurze i zmiana w niej (usunięcie
  wdrożonych funkcji, zmiana haseł); przepisywanie historii git; publikacja w Lovable i wdrożenie
  funkcji; zmiana repo na prywatne; zmiana `src/`, polityk, RPC, migracji, seeda i zależności;
  naprawy N2–N11; zmiana ról z dostępem do usługi kont.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-05T10:56Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude
i codex zalogowane, wolne 50 GB, `porty.md` jest, kopia Obsidian lodovato czysta i aktualna. Uwaga bez
wpływu na plan: repo `sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e działają
tylko w CI (jak w M1); job `e2e` uruchomi się, bo zmiana `supabase/functions/` nie pasuje do wzorców
`WZORCE_BEZ_E2E` w `ci.yml`.

## Następny krok

Właściciel akceptuje plan (w tym ADR-005: koniec zasady „bez napraw” dla zakresu N1, i ADR-006: dane
logowania usuwane bez przepisywania historii) wiadomością do orkiestratora „akceptuję plan N1”.
