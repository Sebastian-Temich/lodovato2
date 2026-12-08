# Plan: lodovato, cykl N11 (zależności i lint)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `0d5d112` (zaakceptowana 2026-12-07 z
proponowanymi odpowiedziami 1–6, założenia 7–13 bez zmian, `docs/decyzje.md`) oraz karta
`docs/00-intake/funkcje/W-59.md`; W-57, W-58 i W-60 bez kart (kryteria `W-NN/Kn` w specyfikacji).
Wymagania przywołujemy numerami `W-NN`, kryteria jako `W-NN/Kn`. Zadania rozpisuje etap `06-zadania`
(`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (M1–M3, T1–T9) i plany N1–N10 w
`docs/cykle/M2-…`–`docs/cykle/M11-n10-interfejs-admin-magazyn-b2b/04-plan/plan.md` (M4–M13, T10–T25).
Ten plan opisuje tylko zmianę; architektura, środowiska, ADR-001–028 i „Stack (kontrakt)” obowiązują
dalej. N11 to naprawa w trybie wyjątku od Zasady M1 (ADR-005): wyłącznie pliki z „Zakresu
autoryzacji” niżej. Zmiana wersji zależności zmienia kontrakt stacku: ADR-029.

N11 zamyka trzy pozycje wiersza 11 „Kolejności napraw” raportu M1: podatności zależności (B-606),
`(supabase as any)` w zapytaniach (B-607) i cztery `prefer-const` (B-608), oraz poprawkę z backlogu:
konkretne komunikaty odmowy zamówienia hurtowego (W-59, T-91). Bez migracji i bez zmian bazy. Odbiór
na wynikach CI (decyzja 2026-12-05); właściciel nic nie robi w chmurze ani w Lovable.

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions). N11 zmienia wersje zależności w zakresach semver (build, testy, przeglądarka), typy
zapytań w hookach bez zmiany wysyłanych żądań, próg lint i odczyt komunikatu błędu w koszyku
hurtowym.

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Zależności i lock | `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` (`overrides`); komendy `pnpm install --frozen-lockfile`, `pnpm audit --json`; job CI `audit` (raport) i wszystkie joby PR (zmiana locka uruchamia też `baza` i `e2e`) | nie dotyczy | W-57 | M14 |
| Stałe w hookach (B-608) | `src/hooks/useAdminB2BOrders.ts`, `useAdminLedger.ts`, `useAdminPOSOrders.ts`, `useStorageLocationStock.ts` (hooki ekranów panelu `/admin`, bez zmian ekranów); komenda `pnpm lint:prog` | nie dotyczy: bez zmian ekranu | W-58 | M14 |
| Typowane zapytania (B-607) | 11 plików z `(supabase as any)` (tabela „Stan liczb” specyfikacji): hooki logistyki, magazynu, panelu admina, dostaw, archiwizacji, produkcji i `src/components/admin/AdminCleanup.tsx` (panel `/admin`); typy z `src/integrations/supabase/types.ts` (bez zmian); komendy `pnpm typecheck`, `pnpm lint:prog` | nie dotyczy: bez zmian ekranu | W-58 | M14 |
| Próg lint | `scripts/lint-prog.mjs` (`PROG_DOMYSLNY`), job CI `lint`; test `tests/jednostkowe/lint-prog.test.ts` (pytanie 1) | nie dotyczy | W-58 | M14 |
| Komunikaty odmowy zamówienia hurtowego | `/b2b` → koszyk → „Złóż zamówienie” → `useSubmitB2BOrder` (`src/hooks/useB2B.ts:361`, bez zmian wywołania) → `parseB2BError` (`src/hooks/useB2B.ts:291-328`) → toast „Błąd” w `src/pages/B2BDashboard.tsx` (bez zmian) | brak designu: istniejący toast koszyka (F-25, karta W-59 „Design i ADR”) | W-59 | M14 |
| Dowody N11 jako regresja | pełne CI na PR zadań (`lint`, `typecheck`, `test`, `build`, `integracja`, `baza` przy zmianie locka, `e2e` chromium i webkit, `gitleaks`, `audit` raport); dokumentacja wydania N11 | nie dotyczy | W-60 | M14 |

### Model danych

Bez zmian: bez migracji, bez zmian `supabase/` i `src/integrations/supabase/types.ts`. Zasada z M1
obowiązuje dalej: migracje zgodne wstecz (expand/contract). Typowanie zapytań (W-58) nie zmienia
tabel, kolumn, filtrów ani wywołań RPC; obiekt bazy bez wpisu w `types.ts` zostaje z obejściem i
powodem w raporcie zadania (założenie 7 specyfikacji). Kod działa na starej bazie w chmurze tak jak
przed N11 (kody błędów `submit_b2b_order` są te same od N2).

### Integracje

Bez zmian. Rejestr npm (publiczny) tylko w instalacji pakietów; bez nowych kont i kluczy.

### Bezpieczeństwo

- **Łańcuch dostaw (obszar „Zmiana kontraktu stacku”: tak, ADR-029):** aktualizacje tylko w zakresach
  semver z `package.json` przez pnpm 12.16.1; lock generowany przez pnpm, bez ręcznej edycji;
  `allowBuilds` bez zmian (`esbuild`, `@swc/core`), więc żaden nowy pakiet nie uruchamia skryptów
  instalacji; `overrides` tylko w tej samej wersji głównej, każde w tabeli ADR-029. Dowody: `pnpm
  audit --json` przed i po, porównanie `package.json` z `origin/main`, pełne CI.
- **Auth i RLS:** bez zmian (ocena „nie”): typy nie zmieniają żądań ani polityk; regresję łapią testy
  integracyjne i e2e ról.
- **Dane osobowe:** bez nowych. Repo publiczne: w raportach, testach i dokumentacji bez haseł, PIN-ów,
  adresów e-mail kont testowych i danych z seeda.
- **Sekrety:** bez zmian; w CI tylko klucze lokalnego Supabase.
- **Pozostałe podatności (droga C):** przyjęte przez właściciela (odp. 2), wypisane w dokumentacji
  wydania i backlogu (ADR-029 pkt 7).

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD to
Lovable + stara baza Supabase Cloud bez dostępu agentów. Nowe wersje zależności trafią do Lovable przez
synchronizację GitHuba (`package.json`; Lovable nie stosuje `overrides` z `pnpm-workspace.yaml`,
ADR-029 pkt 9). Publikacja tylko decyzją właściciela.

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-028](adr/ADR-028-migracja-n10-limit-alokacji-i-braki-suche.md));
N11 korzysta z wyjątku od Zasady M1 z
[ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md) i menedżera pakietów z ADR-001
(bez zmian). Nowy:

- [ADR-029](adr/ADR-029-aktualizacje-zaleznosci-n11-w-zakresach-semver.md): punkt odniesienia audit i
  lint zmierzony na `main` pełnym przebiegiem CI przed pierwszym zadaniem; kolejność zależności →
  lint (próg liczony po aktualizacji); `pnpm update` bez `--latest` dla wszystkich zależności, wersje
  główne, `packageManager`, Playwright 1.61.1 i `allowBuilds` bez zmian; wycofanie pojedynczej
  aktualizacji bez advisory, gdy czerwieni CI; `overrides` w `pnpm-workspace.yaml` tylko z selektorem
  tej samej wersji głównej, wypisane w tabeli ADR; kryterium zgodności (audit bez wpisów dróg A i B,
  pełne CI zielone bez zmian oczekiwań); lista drogi C do backlogu; zdanie w „Zasadzie M1”
  `AGENTS.md`; Lovable; cofnięcie przez rewert PR.

Dodatkowe ADR nie są potrzebne: W-58 to zmiany typów bez zmiany zachowania, W-59 to zmiana jednej
funkcji ekranu (karta: „ADR nie dotyczy”).

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N10 to M13, więc N11 to kamień M14. Szkielet istnieje z
cyklu M1 (`T1`), więc nie ma kamienia szkieletu. Jeden kamień: zadania są małe, każde jest pionowym
przekrojem swojego obszaru (zmiana, testy, raport) i trafiają do jednego odbioru właściciela.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M14 | Zależności i lint | Zależności podniesione w zakresach semver (ADR-029), `pnpm audit` bez wpisów dróg A i B, lista drogi C; 0 `prefer-const`; `(supabase as any)` zastąpione typowanym klientem tam, gdzie `types.ts` pozwala; próg `lint:prog` równy liczbie błędów po N11; konkretne komunikaty odmowy zamówienia hurtowego; karta F-25 z „Było → ma być”; dokumentacja wydania N11 z audit i lint przed i po; CI zielone | W-57, W-58, W-59, W-60 | Plan zaakceptowany przez właściciela i pełny przebieg CI na `main` (punkt odniesienia, ADR-029 pkt 1) |

Poza zakresem kamienia: zmiany wersji głównej (`zod` 4, `react-router` 7, `vite` 6, `vitest` 4 i
zależne); pozostałe `no-explicit-any` poza `(supabase as any)`, `no-empty-object-type`,
`no-require-imports` i ostrzeżenia eslint; generowanie `types.ts`; job `audit` blokujący; zmiana
Playwright, pnpm, Node; `supabase/`, `.github/workflows/`, `e2e/`; stara baza w chmurze, publikacja w
Lovable.

### Zarys zadań dla etapu `06-zadania`

Cztery zadania (ID dalej od `T25`). Kolejność wynika z uwagi z review specyfikacji: cel liczby błędów
lint liczy się od stanu po aktualizacji zależności, nie od 189. T26 i T28 mogą iść równolegle (pliki
rozłączne); T27 czeka na T26 i T28 (liczy próg na kodzie po obu); T29 jest ostatnie.

| ID | Tytuł | Wymagania i kryteria | Pliki (własne) | Zależności | Kategoria |
|---|---|---|---|---|---|
| T26 | Zależności w zakresach semver i lista podatności major (B-606) | W-57/K1–K5; punkt odniesienia audit i lint na `main` (ADR-029 pkt 1); W-60/K1 dla swojego PR | `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` (tylko `overrides`), ADR-029 (tylko tabela „Nadpisania”) | T1 | bezpieczenstwo |
| T28 | Konkretne komunikaty odmowy zamówienia hurtowego (W-59) | W-59/K1–K5 | `src/hooks/useB2B.ts` (`parseB2BError`), `tests/jednostkowe/alokacje-b2b.test.ts`, `tests/integracja/b2b-wspolbieznosc.test.ts`, `docs/00-analiza/funkcje/F-25.md` | T1 | frontend |
| T27 | Stałe i typowane zapytania do bazy, próg lint (B-607, B-608) | W-58/K1–K4 | 14 plików `src/` z tabeli „Pliki do zmiany” (W-58), `scripts/lint-prog.mjs`, `tests/jednostkowe/lint-prog.test.ts` (tylko asercja progu, pytanie 1) | T26, T28 | refaktoryzacja |
| T29 | Dokumentacja wydania N11 | W-60/K1–K4 (całość po T26–T28) | `docs/wydanie/techniczna/wydanie-N11.md`, `docs/wydanie/produktowa/N11.md` | T26, T27, T28 | testy |

Ustalenia dla zadań (wiążące w `06-zadania`):

- `milestone: M14 Zależności i lint`; `typ: bug` (T26–T28), `typ: docs` (T29); `stack: [react,
  supabase]`; `db_migracja: false` we wszystkich.
- **Punkt odniesienia (T26):** przed dispatchem T26 orkiestrator uruchamia pełny przebieg CI na
  `main` (`workflow_dispatch`). Worker T26 zapisuje w raporcie numer przebiegu, `pnpm audit` według
  wagi (i pakietów) oraz liczbę błędów `lint:prog` według reguł „przed”; różnice wobec specyfikacji
  (90 wpisów, 189 błędów z przebiegu 47863495181 gałęzi `task/94`) opisuje, a dalej obowiązują liczby
  z `main`.
- **Liczba po zależnościach (T26):** raport T26 podaje liczbę błędów `lint:prog` po aktualizacji
  (`N_po_T26`) i liczbę błędów per reguła; próg 204 w T26 bez zmian (pkt 4 ADR-029 przy przekroczeniu).
- **Próg (T27):** `PROG_DOMYSLNY` = liczba błędów eslint na gałęzi T27 zaktualizowanej o `main` po
  scaleniu T26 i T28; komunikat CI „równo z progiem”. Kryterium liczbowe: najwyżej `N_po_T26` − 4 −
  liczba usuniętych `(supabase as any)` (W-58/K3 z liczbą bazową z T26 zamiast 189). Asercja
  `PROG_DOMYSLNY` w `lint-prog.test.ts` zmieniona na nową wartość (po odpowiedzi na pytanie 1);
  pozostałe przypadki testu bez zmian.
- **Typowanie (T27):** zamiana `(supabase as any)` na `supabase` bez zmiany nazw tabel, kolumn,
  filtrów, kolejności wywołań i kształtu wyniku; bez nowych `any`, `as unknown as`,
  `@ts-ignore`/`@ts-expect-error` w zmienianych plikach. Wystąpienie, którego nie da się otypować bez
  zmiany zachowania albo `types.ts`, zostaje z obejściem i wierszem w raporcie (plik, linia, powód).
- **W-59 (T28):** kod bazy rozpoznawany po wyszukaniu (na początku komunikatu albo po prefiksie), nazwa
  smaku przy `OVERBOOK` do ostatniego dwukropka (Z3), `NOT_AUTHORIZED` i nieznane — ogólny komunikat
  (Z2); teksty bez zmian (R2). Zmiana oczekiwania tylko w `alokacje-b2b.test.ts:63-65`; nowe przypadki
  K1, K2 (bez prefiksu), K3 (z prefiksem `P0001: `), K4 (W-50/K6 bez zmian). W
  `b2b-wspolbieznosc.test.ts` nowa asercja K5 (`parseB2BError(error.message)` daje „Brak
  wystarczającej ilości …”); istniejące asercje (`/^OVERBOOK:/`) bez zmian.
- **CI:** zmiana `package.json`/locka uruchamia też job `baza` (`WZORCE_BAZA` w `ci.yml`); w T26 ma być
  zielony, choć `supabase/` się nie zmienia (doprecyzowanie W-60/K1: „`baza` tylko przy zmianach w
  `supabase/`”). T27–T29 nie zmieniają locka.
- **T29:** tabela `pnpm audit` przed (z T26) i po (pełny przebieg CI na PR T29 albo ostatni przebieg
  `audit` na PR T27) według wagi; lista drogi C z ADR-029 pkt 7; błędy `lint:prog` przed (`main`), po
  T26 i po T27 oraz nowy próg; nadpisania z ADR-029; B-606, B-607 (w zakresie odp. 3, reszta `any` jako
  znana pozostałość), B-608 jako zamknięte; `grep` W-60/K2 pusty; `git diff` W-60/K3.
- Każde zadanie: raport `docs/07-realizacja/T-NR.md` z numerami przebiegów CI. Oznaczeń oczekiwanej
  porażki do zdjęcia nie ma (B-606–B-608 nie mają ich w testach; `grep` W-60/K2 pusty jak po N10).
- Szacunek: 1 dzień roboczy z review i CI.

Kryteria niesprawdzalne testem: brak (wszystkie sprawdza CI, komenda albo review diffu; „Kryteria do
potwierdzenia” w `06-zadania`: brak).

## Zadania właściciela

N11 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”).

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-029, zadania T26–T29 w M14) i odpowiedź na pytanie 1 | `06-zadania` | Wiadomość do orkiestratora |
| Nie publikować w Lovable bez osobnej decyzji; przy decyzji uwzględnić, że Lovable dostaje nowe wersje z `package.json`, a nie stosuje `overrides` | po odbiorze N11 | ADR-029 pkt 9 |
| Odbiór N11 na wynikach CI, raportach zadań i dokumentacji wydania; ręczne sprawdzenie po wszystkich naprawach (decyzja 2026-12-05) | zamknięciem zlecenia | Scenariusze O-1–O-8 |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N11 (ADR-002); N11 nie ma stagingu ani wdrożenia |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Aktualizacja w zakresie zmienia działanie (`vite`, `vitest`, `react-router`, Radix, `@supabase/supabase-js`, `typescript`) | Czerwone testy albo regresja w przeglądarce | Pełne CI z e2e chromium i webkit; wycofanie pojedynczego pakietu bez advisory (ADR-029 pkt 4); pakiet z advisory — eskalacja | worker T26, reviewer |
| Aktualizacja `eslint`/`typescript-eslint` zmienia liczbę błędów | Próg nieadekwatny albo czerwony `lint` w T26 | Kolejność T26 → T27; próg liczy T27 po T26 i T28 (ADR-029 pkt 2); w T26 próg 204 bez zmian | worker T26, T27 |
| Liczby ze specyfikacji nie z `main` (commity Lovable po N10) | Błędny punkt odniesienia | Pełny przebieg CI na `main` przed T26 (ADR-029 pkt 1) | orkiestrator, worker T26 |
| `pnpm install` w sandboxie workera zablokowany (blokada magazynu pnpm) | Worker nie odświeży locka lokalnie | Profil workera ma cache `~/Library/pnpm` i katalogi blokad pnpm; przy odmowie eskalacja (bez locka nie da się zamknąć W-57) | worker T26 |
| Nadpisanie wymusza wersję niezgodną z rodzicem | Błąd buildu lub testów | Tylko selektor tej samej wersji głównej; nadpisanie czerwieniące CI wraca do drogi C (ADR-029 pkt 5) | worker T26 |
| Typowany klient ujawnia błędy typów wymagające zmiany logiki | Pokusa zmiany zapytania | Zmiana tylko rzutowania; wystąpienie bez czystego typu zostaje z powodem w raporcie (W-58/K2); review diffu | worker T27, reviewer |
| Zmiana progu bez zgody na zmianę testu `lint-prog.test.ts` | Czerwony `test` albo rozjazd z W-60/K1 | Pytanie 1 do właściciela | właściciel |
| Pozostałe podatności drogi C | Znane wpisy w przeglądarce (`zod`, `react-router`) i narzędziach | Przyjęte (odp. 2); lista w dokumentacji wydania i backlogu | właściciel |
| Lovable nie stosuje `overrides` | Inne wersje pakietów pośrednich w buildzie Lovable | Nadpisania dotyczą narzędzi i pakietów pośrednich; Lovable bierze najnowsze w zakresach (ADR-029 pkt 9) | właściciel |

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego w odbiorze: scenariusze sprawdza CI na PR zadań T26–T29;
właściciel odbiera na wynikach CI, raportach zadań i dokumentacji wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Punkt odniesienia na `main` | Pełny przebieg CI na `main` przed T26; raport T26 | Numer przebiegu, `pnpm audit` według wagi i błędy `lint:prog` według reguł „przed” zapisane; różnice wobec specyfikacji opisane | W-57/K1, W-58/K3, W-60/K4 | M14 |
| O-2 | Audit po aktualizacji | Job `audit` na PR T26 (`pnpm audit --json`); tabela drogi C w raporcie T26 | Brak wpisów z poprawką w zakresie `package.json` i przez nadpisanie; każdy pozostały wpis na liście drogi C (pakiet, wersja, advisory, wersja główna, prod/dev); pozycja do backlogu „Aktualizacje major …” z `zod` i `react-router` na początku | W-57/K1, K5 | M14 |
| O-3 | Wersje główne i lock | `git diff origin/main -- package.json pnpm-workspace.yaml`; job instalacji `pnpm install --frozen-lockfile`; `ls package-lock.json bun.lockb` | Te same pakiety i wersje główne, `packageManager: pnpm@12.16.1`, `@playwright/test` `1.61.1`, `allowBuilds` bez zmian; `overrides` tylko z tabeli ADR-029; instalacja przechodzi; brak innych lockfile'ów | W-57/K2, K3 | M14 |
| O-4 | Regresja po aktualizacji | Pełne CI na PR T26: `lint` (próg 204), `typecheck`, `test`, `build`, `integracja`, `baza`, `e2e` (chromium, webkit), `gitleaks` | Wszystkie zielone bez zmian oczekiwań testów; `audit` jako raport | W-57/K4, W-60/K1 | M14 |
| O-5 | Stałe i typowane zapytania | `pnpm lint:prog` (job `lint`), `grep -rn "(supabase as any)" src` na PR T27, `pnpm typecheck`; raport T27 | 0 `prefer-const`; każde pozostałe `(supabase as any)` w raporcie z plikiem, linią i powodem; w zmienianych plikach bez nowych `any` i `@ts-ignore`/`@ts-expect-error`; typecheck zielony | W-58/K1, K2 | M14 |
| O-6 | Nowy próg lint | Job `lint` i `test` (`lint-prog.test.ts`) na PR T27 | „równo z progiem”; `PROG_DOMYSLNY` ≤ `N_po_T26` − 4 − liczba usuniętych `(supabase as any)`; testy jednostkowe, integracyjne i e2e zielone bez zmian oczekiwań | W-58/K3, K4 | M14 |
| O-7 | Komunikaty odmowy zamówienia hurtowego | Job `test`: `alokacje-b2b.test.ts`; job `integracja`: `b2b-wspolbieznosc.test.ts` na PR T28 | `OVERBOOK:Śmietanka:dostępne 3, zamówiono 5` → „Brak wystarczającej ilości "Śmietanka" (dostępne 3, zamówiono 5). Zaktualizuj koszyk.”; `NOT_B2B`, `INACTIVE`, `NOT_FOUND`, `EMPTY_CART` bez i z prefiksem → teksty karty; `ALLOCATION_*`, blokada, pusty, `NOT_AUTHORIZED`, nieznany — jak przed N11; prawdziwy komunikat bazy z odmowy równoległego zamówienia → „Brak wystarczającej ilości …” | W-59/K1–K5 | M14 |
| O-8 | Granice N11 i dokumentacja wydania | `grep -rnE '^[[:space:]]*(test\.fails?\(|select todo\()' e2e tests supabase/tests src`; `git diff origin/main --stat` po T29; dokumentacja wydania N11 | `grep` pusty; zmienione tylko pliki z „Zakresu autoryzacji”; `supabase/`, `types.ts`, `.github/workflows/`, `e2e/` bez zmian; dokumentacja z audit przed i po (według wagi), listą drogi C, nadpisaniami, `lint:prog` przed, po T26 i po T27, nowym progiem i B-606–B-608 jako zamkniętymi | W-60/K2–K4 | M14 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M14 cyklu N11 (zadania T26–T29 i ewentualne QA kamienia) oraz pełny przebieg CI na
  `main` przed T26 (punkt odniesienia).
- Zakres: W-57–W-60 w granicy ADR-005 i ADR-029. Zmiany wyłącznie w:
  - `package.json` (dolne granice w zakresach, bez zmiany wersji głównej, bez nowych i usuniętych
    pakietów; `packageManager` i `@playwright/test` bez zmian), `pnpm-lock.yaml` (tylko przez pnpm
    12.16.1), `pnpm-workspace.yaml` (tylko sekcja `overrides` według ADR-029 pkt 5; `allowBuilds` bez
    zmian), tabela „Nadpisania” w ADR-029 — T26;
  - `src/hooks/useB2B.ts` (tylko `parseB2BError`), `tests/jednostkowe/alokacje-b2b.test.ts`
    (oczekiwanie w liniach 63-65 i nowe przypadki), `tests/integracja/b2b-wspolbieznosc.test.ts` (nowa
    asercja W-59/K5, istniejące bez zmian), `docs/00-analiza/funkcje/F-25.md` („Było → ma być”) — T28;
  - `src/hooks/useAdminB2BOrders.ts`, `useAdminLedger.ts`, `useAdminPOSOrders.ts`,
    `useStorageLocationStock.ts`, `useLogistics.ts`, `useInventory.ts`, `useAdmin.ts`,
    `useIncomingDeliveries.ts`, `useArchive.ts`, `useDeliveryRegistry.ts`, `useAdminLocationDetails.ts`,
    `useDriverReturns.ts`, `useProductionModule.ts` i `src/components/admin/AdminCleanup.tsx` (tylko
    `let` → `const` i `(supabase as any)` → typowany klient), `scripts/lint-prog.mjs` (tylko
    `PROG_DOMYSLNY` i komentarz), `tests/jednostkowe/lint-prog.test.ts` (tylko asercja wartości
    `PROG_DOMYSLNY` i nazwa tego przypadku; po odpowiedzi „tak” na pytanie 1) — T27;
  - `docs/wydanie/techniczna/wydanie-N11.md`, `docs/wydanie/produktowa/N11.md` — T29;
  - raporty zadań `docs/07-realizacja/T-NR.md` — każde zadanie.
  Oznaczeń oczekiwanej porażki do zdjęcia nie ma; istniejące testy bez zmiany oczekiwań poza
  `alokacje-b2b.test.ts:63-65` (W-59) i asercją progu w `lint-prog.test.ts` (pytanie 1). Bez zmian:
  `supabase/` (migracje, funkcje, seed, testy), `src/integrations/supabase/types.ts`,
  `.github/workflows/`, `scripts/ci-zakres.sh`, `e2e/`, `playwright.config.ts`, `eslint.config.js`,
  `tsconfig*.json`, `vite.config.ts`, `vitest*.config.ts`, inne pliki `src/` i `tests/`. Dostępy:
  rejestr npm (publiczny), lokalny Supabase (`shctl db`) i runnery GitHuba. Płatne usługi: tylko
  minuty GitHub Actions z limitu konta.
- Gdyby aktualizacja wymagała zmiany pliku spoza listy (konfiguracja, test, kod), worker najpierw
  wycofuje aktualizację pakietu bez advisory (ADR-029 pkt 4), a przy pakiecie z advisory eskaluje
  zamiast poszerzać zakres.
- Do kiedy: do odbioru zlecenia N11 przez właściciela.
- Wymaga nowej decyzji właściciela: zmiana wersji głównej dowolnej zależności, `pnpm`, Node albo
  Playwright; nadpisanie poza tą samą wersją główną; zmiana `allowBuilds`; job `audit` blokujący;
  zmiana `types.ts`, `supabase/`, CI albo e2e; sprzątanie innych błędów lint; dostęp do bazy w chmurze;
  publikacja albo zmiany w Lovable; naprawy innych `B-NNN`.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-07T19:37Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 46 GB, `porty.md` jest. Uwagi bez wpływu na plan: kopia Obsidian `lodovato`
różni się od origin, repo `sh-test-adopt` do usunięcia (orkiestrator). `pnpm install` w sandboxie sesji
intake był zablokowany (specyfikacja, „Stan liczb”); punkt odniesienia daje pełny przebieg CI na
`main` (ADR-029 pkt 1). Testy integracyjne i e2e działają tylko w CI.

## Pytania do właściciela

| Nr | Pytanie | Proponowana odpowiedź | Skutek wyboru |
|---|---|---|---|
| 1 | Test `tests/jednostkowe/lint-prog.test.ts` sprawdza, że próg lint to 204. Obniżenie progu (W-58/K3) wymaga zmiany tej jednej asercji, a pliku nie ma na liście „Pliki do zmiany”. Czy dopisać go do zakresu | Tak: T27 zmienia tylko asercję wartości progu (i nazwę tego przypadku) na nową liczbę; pozostałe przypadki testu bez zmian; wyjątek dopisany do W-60/K1 obok `alokacje-b2b.test.ts:63-65` | „Tak”: próg obniżony, test pilnuje nowej wartości; „nie”: próg zostaje 204 (W-58/K3 niespełnione, B-607 i B-608 zamknięte bez obniżenia progu) |

Decyzje techniczne do wglądu przy akceptacji (ADR-029): punkt odniesienia z pełnego przebiegu CI na
`main`; `pnpm update` całości w zakresach z wycofaniem pojedynczych pakietów bez advisory przy
czerwieni; `overrides` z selektorem wersji głównej, wypisane w tabeli ADR przez T26; zdanie o
aktualizacjach w „Zasadzie M1” `AGENTS.md`.

## Następny krok

Właściciel akceptuje plan (ADR-029: aktualizacje w zakresach semver z punktem odniesienia na `main`,
nadpisaniami tylko w tej samej wersji głównej i cofnięciem przez rewert; zadania T26–T29 w kamieniu
M14) i odpowiada na pytanie 1 wiadomością do orkiestratora „akceptuję plan N11, pytanie 1: tak”.
