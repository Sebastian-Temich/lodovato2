# Plan: lodovato, cykl M1 (uruchomienie lokalne i testy stanu obecnego)

Źródło: etap `00-intake` pominięty (decyzja orkiestratora 2026-12-04 w `docs/decyzje.md`).
Specyfikacją jest zaakceptowana analiza `docs/00-analiza/raport.md` w rewizji `b9f62ab` (część dla
właściciela „Proponowany pierwszy kamień milowy”, część dla wykonawcy z „Zasadą M1”, ustaleniami RLS
i RPC, stanem testów i „Długiem technicznym”) oraz karty stanu obecnego
`docs/00-analiza/funkcje/F-01.md`–`F-26.md`. Wymagania przywołujemy jako `Z-NN` (zakres M1, niżej) i
`F-NN` (karty funkcji). Zadania rozpisuje etap `06-zadania` (`docs/06-zadania/zadania.yaml`).

Nazewnictwo: „M1” w analizie to całe to zlecenie (pierwszy cykl). Kamienie milowe cyklu mają numery
M1–M3, a następne zlecenie zacznie od M4.

## Zakres M1 (wymagania)

| Nr | Wymaganie | Źródło |
|---|---|---|
| Z-01 | Aplikacja i lokalny Supabase uruchamiają się według instrukcji w `README.md` (`shctl db start`, `pnpm dev`), bez chmury | raport, „Zakres”; ADR-002 |
| Z-02 | `supabase db reset` od zera przechodzi (migracja `logistics`), seed z danymi syntetycznymi daje konto każdej roli i dane dla każdej karty | raport, „Schemat w chmurze”; ADR-004 |
| Z-03 | Jeden menedżer pakietów (pnpm, ADR-001), `.env.example`, porty z bloku 55521–55529 | raport, „Dług techniczny”; ADR-001 |
| Z-04 | CI na PR: lint (próg 204 błędów, bez wzrostu), typecheck, test, build, gitleaks, check-dod, `pnpm audit` (raport), `baza` (reset, pgTAP), `e2e` (Playwright z lokalnym Supabase) | raport, „Testy i CI” |
| Z-05 | Testy bezpieczeństwa: RLS każdej tabeli dla każdej roli (pozytywne i negatywne), RPC `SECURITY DEFINER`, edge functions, rejestracja | raport, „RLS”, „RPC”, „Funkcje serwerowe”; ADR-003 |
| Z-06 | Testy funkcjonalne w przeglądarce dla każdej karty F-01–F-26, z wejściem od punktu wejścia roli | raport, „Mapa funkcji” |
| Z-07 | Weryfikacja kodu: lint, typy, zależności, znane błędy z `docs/Poprawki.md`, operacje bez transakcji, wątki z rozmów „zrobione” i „sprzeczne” | raport, „Dług techniczny”, „Rozmowy” |
| Z-08 | Raport z testów M1: błędy `B-NN` według wagi z testem, który je dokumentuje, i proponowana kolejność napraw | raport, „Proponowany pierwszy kamień” |

**Zasada M1 (granica każdego zadania):** zmiany kodu tylko te potrzebne do uruchomienia i testów:
migracja `logistics`, `supabase/config.toml` (porty), seed, `.env.example`, menedżer pakietów, CI,
nowe pliki testów i dokumentacja. Kod aplikacji (`src/`), polityki, RPC, edge functions i wersje
zależności się nie zmieniają. Test, który wykaże błąd, dostaje oznaczenie znanego błędu `B-NN`
(ADR-003), a naprawa idzie zadaniem po M1.

## Architektura

Architektura aplikacji zostaje bez zmian (opis: raport, „Architektura obecna”): SPA React 18 + Vite
rozmawia bezpośrednio z Supabase (Auth, Postgres z RLS, Realtime, 5 edge functions w Deno). M1 dodaje
wokół niej warstwę uruchomienia i testów.

### Moduły i punkty wejścia

Funkcje aplikacji (stan obecny; M1 ich nie zmienia, tylko testuje od punktu wejścia). Makiet nie ma:
wzorcem wyglądu jest obecny kod (`src/components/<moduł>`), testy nie oceniają wyglądu.

| Moduł / funkcja | Punkt wejścia | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| F-01 Logowanie, rejestracja, aktywacja, oczekiwanie | `/login`, `/aktywacja`, `/oczekiwanie`; `/` → `/login` | brak makiet, obecny UI | Z-05, Z-06 | M1 (logowanie ról), M2 (rejestracja) |
| F-02 Admin: pulpit | `/admin` › Pulpit | brak makiet, obecny UI | Z-06 | M3 |
| F-03 Admin: użytkownicy i role | `/admin` › Użytkownicy (edge function `admin-users`) | brak makiet, obecny UI | Z-05, Z-06 | M2 (funkcja), M3 (UI) |
| F-04 Katalog smaków | `/admin` › Produkty, `/production` › Smaki | brak makiet, obecny UI | Z-06 | M3 |
| F-05 Lokalizacje i zespoły | `/admin` › Lokalizacje | brak makiet, obecny UI | Z-06 | M3 |
| F-06 Konfiguracja POS, magazyn suchy | `/admin` › Konfig. POS, Mag. Suchy | brak makiet, obecny UI | Z-06 | M3 |
| F-07 Mroźnia i macierz stanów | `/admin` › Mroźnia, Stan | brak makiet, obecny UI | Z-06 | M3 |
| F-08 Korekty stanów, dziennik | `/admin` › Korekty, Dziennik | brak makiet, obecny UI | Z-06 | M3 |
| F-09 Obsługa zamówień B2B | `/admin` › B2B (edge function `update-b2b-order`) | brak makiet, obecny UI | Z-05, Z-06 | M2 (funkcja), M3 (UI) |
| F-10 Alokacje B2B | `/admin` › Alokacje | brak makiet, obecny UI | Z-06 | M3 |
| F-11 Zapotrzebowania i stan punktów | `/admin` › POS, Stan POS | brak makiet, obecny UI | Z-06 | M3 |
| F-12 Blokada partii | `/admin` › Bezpieczeństwo | brak makiet, obecny UI | Z-06 | M3 |
| F-13 Rejestr tras, porządkowanie | `/admin` › Trasy, Porządkowanie | brak makiet, obecny UI | Z-06 | M3 |
| F-14 Produkcja | `/production` | brak makiet, obecny UI | Z-06 | M3 |
| F-15 Magazyn | `/warehouse` | brak makiet, obecny UI | Z-06 | M3 |
| F-16 Logistyka: panel, mroźnia, kompletacja | `/logistics` › Panel, Mroźnia, Zamówienia | brak makiet, obecny UI | Z-06 | M3 |
| F-17 Logistyka: auto i dostawa z podpisem | `/logistics` › Auto | brak makiet, obecny UI | Z-06 | M3 |
| F-18 Kierowca: trasa, mapa, potwierdzenie | `/logistics` › Moja Trasa (rola `driver`) | brak makiet, obecny UI | Z-06 | M3 |
| F-19 Logistyka: zwroty i straty z auta | `/logistics` › Zwroty | brak makiet, obecny UI | Z-06 | M3 |
| F-20 POS: ekran główny, stan, historia | `/pos` | brak makiet, obecny UI | Z-06 | M3 |
| F-21 POS: inwentaryzacja i zapotrzebowanie | `/pos` › INWENTARYZACJA (RPC `submit_pos_inventory_v2`) | brak makiet, obecny UI | Z-05, Z-06 | M2 (RPC), M3 (UI) |
| F-22 POS: braki, magazyn suchy | `/pos` › BRAKI, MAGAZYN SUCHY (RPC `get_pos_live_shortages`) | brak makiet, obecny UI | Z-05, Z-06 | M2 (RPC), M3 (UI) |
| F-23 Potwierdzanie odbioru dostaw | `/pos` › DOSTAWY, `/b2b` › Dostawy | brak makiet, obecny UI | Z-06 | M3 |
| F-24 POS: raport dzienny, PIN, zgłoszenia | brak (martwy kod); RPC `verify_employee_pin` | brak makiet | Z-05, Z-07 | M2 (RPC), M3 (test `skip` z `B-NN`) |
| F-25 B2B: katalog i zamówienie | `/b2b` › Katalog (RPC `submit_b2b_order`, `get_b2b_availability`) | brak makiet, obecny UI | Z-05, Z-06 | M2 (RPC), M3 (UI) |
| F-26 B2B: pulpit, zamówienia, anulowanie | `/b2b` › Pulpit, Zamówienia | brak makiet, obecny UI | Z-06 | M3 |

Elementy dodawane w M1 (punkty wejścia dla workerów i CI):

| Element | Punkt wejścia | Wymagania | Kamień |
|---|---|---|---|
| Uruchomienie lokalne | `shctl db start` + `shctl db reset`, `pnpm dev` (port Vite 55526), sekcja „Uruchomienie” w `README.md` | Z-01, Z-03 | M1 |
| Baza testowa | `supabase/migrations/20260305230826_*.sql`, `supabase/seed.sql`, `supabase/config.toml` | Z-02 | M1 |
| CI | `.github/workflows/ci.yml` (nowy; `sh.yml` zostaje bez zmian) | Z-04 | M1 |
| Testy bazy | `supabase/tests/*.sql` (pgTAP), `shctl db test`, job `baza` | Z-05 | M2 |
| Testy integracyjne i edge functions | `tests/integracja/*.test.ts`, `pnpm test:integracja` (osobny config Vitest), job `integracja` | Z-05 | M2 |
| Testy e2e | `e2e/*.spec.ts`, `playwright.config.ts`, `pnpm test:e2e`, job `e2e` | Z-06 | M1 (smoke), M3 |
| Raport z testów | `docs/wydanie/techniczna/raport-testow-M1.md`, `docs/wydanie/produktowa/M1.md` | Z-07, Z-08 | M3 |

### Model danych

Schemat bez zmian (33 tabele `public`, ledger `inventory_moves` tylko do zapisu, widoki
`security_invoker`). Migracje są zgodne wstecz (expand/contract): poprzednia wersja aplikacji działa na
nowym schemacie, a istniejących plików migracji się nie zmienia. Jedyna migracja M1 dodaje
`logistics` do `app_role` przez `ADD VALUE IF NOT EXISTS` (no-op w chmurze, ADR-004). Seed tylko
syntetyczny. Bazy produkcyjnej nigdy nie odtwarza się z migracji.

### Integracje

Bez zmian i bez nowych usług: Supabase Auth (e-mail i hasło; lokalnie e-maile w Mailpit na porcie
55524), Realtime, mapa Leaflet z kafelkami OpenStreetMap (testy e2e nie zależą od kafelków: sprawdzają
listę punktów trasy, nie mapę). Brak płatności i storage.

### Bezpieczeństwo

- **Auth:** e-mail i hasło Supabase, role z `user_roles`; rejestracja otwarta (w obecnej produkcji
  zostaje, decyzja z 2026-12-04). M1 tylko dokumentuje luki testami (ADR-003), nie naprawia ich.
- **Dostęp do danych:** RLS na wszystkich tabelach; testy macierzy rola × tabela × operacja i RPC.
- **Sekrety:** w repo tylko klucz `anon` (publiczny) w `.env`; lokalne klucze z `shctl db status`
  w `.env.local` (poza repo); CI bierze klucze z `supabase status` w jobie. Żadnych sekretów w GitHub
  Secrets w M1. Hasła w `docs/tested_users.md` i w `supabase/functions/qa-*` nie są w M1 usuwane
  (naprawa po M1, E-001), raport testów ich nie cytuje.
- **Dane osobowe:** seed wyłącznie z domeną `@example.test`; testy, logi CI i raport bez danych z
  chmury i bez adresów e-mail zaszytych w migracjach i funkcjach.

### Środowiska i droga na produkcję

| Środowisko | Opis w tym projekcie |
|---|---|
| LOCAL | Supabase przez `shctl db` (porty 55521–55529), Vite na 55526, `.env.local`; jedyne środowisko M1 |
| CI | Runner GitHuba ubuntu-24.04: Supabase CLI w Dockerze runnera, reset od zera + seed, pgTAP, testy integracyjne, `functions serve`, e2e na `vite preview` |
| PREVIEW | Brak w M1 (podgląd edytora Lovable po synchronizacji widzi tylko właściciel) |
| STAGING | Brak w M1 (`staging_url` pusty, brak `STAGING_DB_URL`) |
| PROD | Obecnie Lovable + stara baza Supabase Cloud, bez zmian i bez dostępu agentów. Docelowo nowy projekt Supabase Cloud (UE) z migracją bazy lokalnej i przeniesieniem danych, publikacja tylko przez właściciela, potem Vercel: osobne zlecenie (ADR-002) |

Odstępstwa od drogi na produkcję z `proces.md`: hosting `lovable` (publish przez właściciela) zamiast
`scripts/deploy-prod.sh`; brak stagingu i preview w tym cyklu; obecnej bazy w chmurze nie migrujemy.

### Decyzje

- [ADR-001](adr/ADR-001-menedzer-pakietow.md): jeden menedżer pakietów, pnpm z wersjami z
  `package-lock.json` (`pnpm import`), sprawdzenie podglądu Lovable przez właściciela.
- [ADR-002](adr/ADR-002-lokalny-supabase-i-droga-na-produkcje.md): wyłącznie lokalny Supabase w
  rozwoju i CI; produkcja w nowym projekcie Supabase Cloud, osobnym zleceniem.
- [ADR-003](adr/ADR-003-testy-stanu-obecnego-i-uprawnien.md): testy charakteryzujące z oznaczeniem
  znanych błędów `B-NN`; dowody dla auth, RLS, RPC i edge functions (obszar ryzyka Auth i RLS).
- [ADR-004](adr/ADR-004-migracje-i-seed-m1.md): migracja `logistics` jako no-op w chmurze, seed
  syntetyczny (obszary ryzyka Migracje i Dane osobowe).

## Kamienie milowe

Każdy kamień daje działający rezultat jednej ścieżki: uruchomienie i logowanie (M1), dowody
bezpieczeństwa (M2), przebiegi funkcji i raport (M3). Szacunek: 8–10 grubych zadań.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M1 | Szkielet i uruchomienie lokalne | pnpm, porty, migracja `logistics`, seed syntetyczny, `.env.example`, README „Uruchomienie”; `ci.yml` z lint (próg), typecheck, test, build, audit (raport), `baza` i `e2e`; smoke e2e: konto każdej roli loguje się na `/login` i trafia do swojego panelu, konto bez roli na `/oczekiwanie` (F-01) | Z-01, Z-02, Z-03, Z-04, F-01 | Plan zaakceptowany; zgoda na porty lokalne (decyzja 2026-12-04) |
| M2 | Testy bezpieczeństwa | pgTAP: macierz RLS rola × tabela × operacja, RPC i triggery z analizy, granty `PUBLIC`; testy integracyjne: rejestracja i uprawnienia nowego konta, wywołania `anon`; testy edge functions (5 funkcji); każdy wykryty błąd jako `B-NN` | Z-05; F-01, F-03, F-09, F-21, F-22, F-24, F-25 (RPC i funkcje) | QA kamienia M1 zaliczone |
| M3 | Testy funkcjonalne, weryfikacja kodu i raport | e2e Playwright dla każdej karty F-02–F-26 od punktu wejścia roli (pogrupowane per panel); weryfikacja kodu (Z-07); raport z testów M1 z listą `B-NN` według wagi i kolejnością napraw; dokumentacja wydania | Z-06, Z-07, Z-08; F-02–F-26 | QA kamienia M2 zaliczone |

Poza zakresem wszystkich kamieni: naprawy błędów i luk (także 🔴), aktualizacje zależności, zmiany UI i
logiki, nowe funkcje (np. z wątków rozmów), Vercel, zmiany w chmurze i publikacja w Lovable.

Zarys zadań dla etapu `06-zadania` (ostateczny podział tam):

- M1: `T1` szkielet (pnpm, CI z jobem `baza`, Playwright, porty, migracja `logistics` z ADR-004,
  bo bez niej `supabase db reset` w CI `T1` się wywraca, `.env.example`, README;
  `db_migracja: true`), `T2` baza testowa (seed syntetyczny, smoke logowania ról F-01;
  `db_migracja: true`, bez migracji).
- M2: `T3` pgTAP RLS i RPC (`db_migracja: true`, bo dodaje `supabase/tests/`), `T4` testy
  integracyjne Auth, rejestracji i edge functions (z fiksturą kont `qa-*` z ADR-003 pkt 6).
- M3: `T5` e2e panelu admina (F-02–F-13), `T6` e2e produkcji, magazynu i logistyki (F-14–F-19),
  `T7` e2e POS i B2B (F-20–F-26), `T8` weryfikacja kodu (Z-07), `T9` raport z testów i dokumentacja
  wydania (zależy od wszystkich).

## Zadania właściciela

| Zadanie | Przed | Uwagi |
|---|---|---|
| Porty lokalne dla sesji agentów (`sandbox.network.allowLocalBinding`) | `T1` | Zgoda z 2026-12-04 (pytanie 3); komendę podaje orkiestrator |
| GitHub Actions dla prywatnego repo: minuty i limit wydatków > 0 | `T1` | Joby `baza`, `integracja` i `e2e` uruchamiają Supabase w Dockerze (ok. 10–20 min na PR) |
| Sprawdzenie podglądu w edytorze Lovable po merge'u `T1` (bez Publish) | `T2` | ADR-001; przy błędzie budowania wracamy do npm nowym ADR |
| E-001 w panelu Supabase: usunięcie funkcji `qa-*`, zmiana haseł kont | przed upublicznieniem repo | Ryzyko przyjęte 2026-12-04; nie blokuje M1 |
| Konta prod na kontach klienta: nowy projekt Supabase Cloud (UE), później Vercel | zleceniem produkcyjnym | Poza M1 (ADR-002) |
| Projekt Supabase staging i `STAGING_DB_URL` w GitHub Secrets | zleceniem produkcyjnym | Poza M1: M1 nie ma stagingu |
| Domena i DNS, zmienne prod w Vercel | przeniesieniem na Vercel | Poza M1; dziś domena Lovable |
| Publikacja w Lovable, przeniesienie danych firmy do nowej bazy | zleceniem produkcyjnym | Wyłącznie właściciel, nowa decyzja |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Build Lovable nie działa z samym `pnpm-lock.yaml` | Podgląd edytora Lovable się nie buduje | ADR-001: `pnpm import` bez zmian wersji, sprawdzenie po `T1`, plan awaryjny npm | właściciel (sprawdzenie), orkiestrator (nowy ADR) |
| Lovable stosuje nowe pliki `supabase/` w chmurze | Zmiana działającej bazy | ADR-004: jedyna migracja to no-op `IF NOT EXISTS`; `config.toml` bez `[auth]` i `[functions]` | orkiestrator (review), właściciel |
| Seed nie pokrywa wszystkich przebiegów kart | Karta bez testu e2e | Kryterium `T2`: dane dla każdej karty F-NN; brakujące dane dopisuje zadanie e2e w `supabase/seed.sql` tylko po `T2` (jeden właściciel pliku na raz, zależność) | planista (`06-zadania`) |
| `shctl db` nie serwuje edge functions | Brak testów funkcji lokalnie | ADR-002/003: testy funkcji tylko w CI (`supabase functions serve` w jobie) | orkiestrator (propozycja dla systemu) |
| E2E tylko w CI, webkit wolny | Długie iteracje workerów | `workers: 1`, specyfikacje per panel, zadania e2e w M3 równolegle | worker |
| Repo różni się od chmury (już `logistics`, typy) | Ustalenia M1 nie dotyczą 1:1 chmury | ADR-002: raport zaznacza „stan z repo”; porównanie w zleceniu produkcyjnym | właściciel (decyzja przy produkcji) |
| Luki E-001 i RLS działają dziś w chmurze | Przejęcie kont, odczyt danych | Przyjęte 2026-12-04; M1 dostarcza testy i kolejność napraw, naprawy pierwszym zleceniem po M1 | właściciel |
| Commit z Lovable na `main` w trakcie zadań | Konflikty, przywrócony lockfile | `gh pr update-branch`; lockfile usuwa najbliższe zadanie (ADR-001) | orkiestrator |

## Scenariusze odbioru

Brak stagingu: scenariusze sprawdza QA kamienia w CI (joby `baza`, `integracja`, `e2e`) oraz
właściciel lokalnie według `README.md` albo na wynikach CI i raporcie.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Uruchomienie od zera | `pnpm install`, `shctl db start`, `shctl db reset`, `pnpm dev` według README | Aplikacja na `localhost:55526`, `/` przekierowuje na `/login`, baza z seedem; żadne zapytanie nie idzie do chmury | Z-01, Z-02, Z-03 | M1 |
| O-2 | Logowanie każdej roli | Logowanie kontem z seeda dla każdej roli i kontem bez roli (job `e2e`) | Każda rola w swoim panelu (`/admin`, `/production`, `/warehouse`, `/logistics`, `/pos`, `/b2b`), konto bez roli na `/oczekiwanie` | F-01, Z-06 | M1 |
| O-3 | CI na PR | Otwarcie PR z dowolną zmianą testu | Joby lint (≤ 204 błędy), typecheck, test, build, gitleaks, check-dod, audit (raport), `baza`, `e2e` kończą się; czerwony tylko przy regresji | Z-04 | M1 |
| O-4 | Macierz RLS | `shctl db test` / job `baza` | Dla każdej tabeli i roli wynik pozytywny i negatywny; luki z analizy (np. `alerts`, `b2b_order_items.price`, `inventory_moves` klienta B2B) widoczne jako `todo` z `B-NN` | Z-05 | M2 |
| O-5 | Wywołania bez logowania | Job `integracja`: `safe_dispatch_move`, `verify_employee_pin`, `get_pos_live_shortages` i 5 edge functions wywołane kluczem `anon` | Każde wywołanie ma test; te, które dziś przechodzą bez autoryzacji, są oznaczone `B-NN` (🔴) | Z-05, F-03, F-09, F-24 | M2 |
| O-6 | Rejestracja obcej osoby | Job `integracja`: rejestracja nowego konta, odczyt `alerts`, stanów, adresów, złożenie zamówienia B2B | Test pokazuje zakres dostępu konta bez roli; luki jako `B-NN` | F-01, Z-05 | M2 |
| O-7 | Przebieg produkcja → magazyn → logistyka → POS | Job `e2e`: partia w `/production`, wydanie w `/warehouse`, kompletacja i dostawa w `/logistics`, stan i dostawy w `/pos` | Każdy krok ma test; rozbieżności (np. F-23: odbiorca nie ma czego potwierdzić) jako Playwright `test.fail()` z `B-NN` (oczekiwana porażka = zielony job) | F-14–F-23, Z-06 | M3 |
| O-8 | Przebieg B2B | Job `e2e`: katalog, zamówienie, anulowanie w `/b2b`, obsługa w `/admin` › B2B | Testy przebiegu zielone albo oznaczone `B-NN`; limity alokacji (F-10) sprawdzone | F-09, F-10, F-25, F-26, Z-06 | M3 |
| O-9 | Raport z testów | Lektura `docs/wydanie/techniczna/raport-testow-M1.md` i `docs/wydanie/produktowa/M1.md` | Każdy `B-NN` ma wagę, test, opis i propozycję naprawy; kolejność napraw zaczyna od 🔴; wynik weryfikacji kodu i wątków z rozmów | Z-07, Z-08 | M3 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamienie M1–M3 cyklu M1; kolejne kamienie startują same po QA zbiorczym poprzedniego.
- Zakres: Z-01–Z-08 i karty F-01–F-26 w granicy „Zasady M1”; zmiany wyłącznie w `package.json`,
  lockfile'ach, `pnpm-workspace.yaml`, `supabase/config.toml` (porty), jednej nowej migracji
  `logistics`, `supabase/seed.sql`, `supabase/tests/`, `.env.example`, `.gitleaksignore`,
  `.github/workflows/ci.yml`, plikach konfiguracji testów, `tests/`, `e2e/`, `README.md`,
  `AGENTS.md` (komendy) i `docs/`. Dostępy: lokalny Docker przez `shctl db`, porty lokalne, runnery
  GitHuba. Płatne usługi: tylko minuty GitHub Actions z limitu konta.
- Do kiedy: do odbioru zlecenia M1 (raport z testów).
- Wymaga nowej decyzji właściciela: każda naprawa błędu lub luki (także 🔴) i zmiana `src/`,
  polityk, RPC albo edge functions; aktualizacja zależności (w tym `zod` 4); dostęp do bazy w chmurze
  i jakakolwiek zmiana w niej; publikacja w Lovable; nowy projekt Supabase, staging, Vercel; powrót do
  npm (ADR-001, opcja B); upublicznienie repo.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-04T07:32Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git i
claude zalogowane, wolne 52 GB, `porty.md` jest (blok lodovato 55521–55529 zarezerwowany). Uwagi bez
wpływu na plan: kopia Obsidian lodovato różni się od origin (orkiestrator), repo `sh-test-adopt` do
usunięcia. Ważne dla projektu poza doctorem: porty lokalne agentów (zadanie właściciela przed `T1`) i
minuty Actions dla prywatnego repo.

## Następny krok

Właściciel akceptuje plan (w tym ADR-001: pnpm zamiast npm, ze sprawdzeniem podglądu Lovable po
`T1`) wiadomością do orkiestratora „akceptuję plan M1”.
