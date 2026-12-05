# Plan: lodovato, cykl M3-n2-dane-dla-kont-bez-roli (N2: dane firmy i dane osobowe dla kont bez roli)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `60b6c46` (zaakceptowana 2026-12-05: odpowiedzi 1–6 i
założenia 7–10 przyjęte bez zmian, `docs/decyzje.md`) oraz karty `docs/00-intake/funkcje/W-04.md`–`W-07.md`;
W-08 bez karty (kryteria w specyfikacji, tu W-08/K1–K5 w kolejności punktów). Wymagania przywołujemy
numerami `W-NN`, kryteria kart jako `W-NN/Kn`. Zadania rozpisuje etap `06-zadania`
(`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (kamienie M1–M3, T1–T9) i
`docs/cykle/M2-n1-funkcje-bez-autoryzacji/04-plan/plan.md` (kamień M4, T10). Ten plan opisuje tylko
zmianę; architektura, środowiska, ADR-001–006 i „Stack (kontrakt)” obowiązują dalej. Zmiana w N2 to
naprawy w trybie wyjątku od Zasady M1 (ADR-005): wyłącznie pliki z „Zakresu autoryzacji” niżej.

Właściciel sprawdzi aplikację ręcznie lokalnie dopiero po wszystkich zleceniach poprawek (decyzja
2026-12-05), więc odbiór N2 nie ma scenariusza ręcznego: wszystkie scenariusze sprawdza CI.

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions). N2 zmienia wyłącznie warstwę bazy jedną nową migracją (polityki RLS, dwie funkcje RPC,
granty `profiles`), testy pgTAP i integracyjne oraz dokumentację. Frontend (`src/`), edge functions,
seed i zależności się nie zmieniają.

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Dane firmy tylko dla kont z rolą | PostgREST `GET /rest/v1/{11 tabel}` i `POST /rest/v1/rpc/get_b2b_availability` (sesja `authenticated`); w UI ekran `/oczekiwanie` (`src/pages/PendingApproval.tsx`, strażnik `ProtectedRoute.tsx`, bez zmian) i panele ról | brak designu: ekrany bez zmian (F-01, `docs/00-analiza/funkcje/F-01.md`) | W-04 | M5 |
| Alerty tylko dla zarządu | PostgREST `GET /rest/v1/alerts`; w UI `/admin` (lista alertów i liczniki: `AlertsList.tsx`, `KPICards.tsx`, bez zmian) | brak designu: ekran bez zmian (F-02) | W-05 | M5 |
| Zamówienie hurtowe tylko klient hurtowy i zarząd | `POST /rest/v1/rpc/submit_b2b_order` i `POST /rest/v1/b2b_orders`; w UI `/b2b` (`ProtectedRoute allowedRoles={['b2b_client','admin','ceo']}` w `src/App.tsx`, `useB2B.ts`, bez zmian) | brak designu: ekran bez zmian (F-25) | W-06 | M5 |
| E-mail w profilu tylko od systemu | `PATCH /rest/v1/profiles` (sesja `authenticated`); zapis systemowy: trigger `handle_new_user()`, `POST /functions/v1/admin-users` (`create_user`) | nie dotyczy: brak ekranu | W-07 | M5 |
| Testy N2 jako regresja | `shctl db test --projekt lodovato` / job `baza` (`supabase/tests/`); `pnpm test:integracja` / job `integracja` (`tests/integracja/rejestracja.test.ts`); job `e2e` (wszystkie panele) | nie dotyczy | W-08 | M5 |

### Model danych

Jedna nowa migracja zgodna wstecz po `20260513062910` (ADR-009): nowy schemat `private` z funkcją
`private.has_any_role()` (ADR-007), `alter policy` na SELECT 11 tabel (`dry_products`, `flavors`,
`ice_classics`, `location_stocks`, `pos_classic_optimal_levels`, `pos_dry_optimal_levels`,
`pos_ice_optimal_levels`, `production_batches`, `transfer_order_items`, `transfer_orders`,
`pos_locations`), na SELECT `alerts` i na INSERT `b2b_orders`; `create or replace` `submit_b2b_order` i
`get_b2b_availability` z tą samą sygnaturą; grant kolumnowy UPDATE `profiles (name)` (ADR-008). Bez
nowych tabel i kolumn, bez zmian nazw polityk i sygnatur funkcji; istniejące migracje i seed bez zmian.
Zasada z M1 obowiązuje: migracje zgodne wstecz (expand/contract), dzisiejszy frontend wszystkich ról
działa na nowym schemacie.

### Integracje

Bez zmian i bez nowych usług.

### Bezpieczeństwo

- **Auth i RLS (ADR-007):** dane firmy z 11 tabel i `get_b2b_availability` tylko dla sesji z wierszem w
  `user_roles` (`private.has_any_role()`, SECURITY DEFINER poza API, bez rekursji, wzorzec
  `(select …)`); `alerts` tylko `admin` i `ceo`; INSERT `b2b_orders` i `submit_b2b_order` tylko
  `b2b_client`, `admin`, `ceo` (odmowa `NOT_AUTHORIZED:…` przed jakimkolwiek zapisem). Role zachowują
  dzisiejszy odczyt danych firmy (odpowiedź 2). `anon` i `service_role` bez zmian (B-117 w N4).
- **Dowody:** testy uprawnień pozytywne i negatywne każdej z 8 ról i konta bez roli w
  `rls_macierz.sql` (stan po zmianie, komórki 8 ról dla tabel z W-04 bez zmian), `rls_luki.sql`,
  `rpc_b2b.sql` (`submit_b2b_order` dla każdej tożsamości: odmowa dla 5 ról operacyjnych, `bez_roli` i
  `anon`, sukces dla `b2b_client`, `admin`, `ceo`, bo RPC SECURITY DEFINER omija RLS),
  `rejestracja.test.ts` (świeża rejestracja) i porównanie `profiles.email` z kontem Auth po rejestracji i
  po `create_user` (`edge-admin-users.test.ts`);
  regresja e2e wszystkich paneli i `/oczekiwanie`.
- **Dane osobowe (ADR-008):** alerty z imionami i e-mailami rejestracji tylko dla zarządu; e-mail w
  profilu zmienia tylko system (grant kolumnowy); testy czytają z alertów tylko `id`, adresy w testach
  tylko `@example.test`, raport i dokumentacja bez treści alertów i adresów.
- **Sekrety:** bez zmian; tylko klucze lokalnego Supabase z `supabase status` w jobach CI.

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD to
Lovable + stara baza Supabase Cloud bez dostępu agentów. N2 niczego nie wdraża i nie stosuje migracji w
chmurze (odpowiedź 6, ADR-009). Synchronizacja Lovable przeniesie plik migracji do projektu Lovable jako
kod; zastosowanie go w bazie wymaga osobnej decyzji właściciela.

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-006](adr/ADR-006-dane-logowania-kont-w-repo.md));
N2 korzysta z wyjątku od Zasady M1 z [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md)
i z zasady zdejmowania oznaczeń po naprawie z [ADR-003](adr/ADR-003-testy-stanu-obecnego-i-uprawnien.md).
Nowe:

- [ADR-007](adr/ADR-007-ma-role-w-politykach-i-rpc-n2.md): `private.has_any_role()` w politykach SELECT
  11 tabel i w `get_b2b_availability`; `alerts` tylko zarząd; INSERT `b2b_orders` i `submit_b2b_order`
  tylko `b2b_client`, `admin`, `ceo`; dowody i aktualizacja `katalog.sql` (obszar Auth i RLS).
- [ADR-008](adr/ADR-008-email-w-profilu-grant-kolumnowy.md): e-mail w profilu grantem kolumnowym
  (`update (name)`), nie triggerem; logi testów bez danych osobowych (obszar Dane osobowe).
- [ADR-009](adr/ADR-009-migracja-n2-zgodna-wstecz.md): jedna migracja zgodna wstecz, niestosowana w
  chmurze; ryzyko synchronizacji Lovable (obszar Migracje).

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N1 skończyło na M4, więc N2 to kamień M5. Szkielet istnieje
z cyklu M1 (`T1`), więc nie ma kamienia szkieletu. M5 to jeden pionowy przekrój ścieżki „konto bez roli
czeka na rolę i nie widzi niczego poza swoim profilem, a role pracują jak dziś”: migracja, testy
uprawnień od API, regresja e2e od `/oczekiwanie` i paneli, karty stanu obecnego i dokumentacja wydania
N2.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M5 | Dane firmy tylko dla kont z rolą | Nowa migracja (ADR-007–009); B-101, B-107, B-108, B-110, B-113 (pgTAP) i B-201–B-204 (integracja) jako zwykłe zielone testy regresji; `rls_macierz.sql` opisuje stan po zmianie, komórki 8 ról dla tabel z W-04 bez zmian; `katalog.sql` z nowymi sumami; karty F-01, F-02, F-25 z „Było → ma być”; dokumentacja wydania N2; CI zielone (`lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks`) | W-04, W-05, W-06, W-07, W-08 | Plan zaakceptowany przez właściciela |

Poza zakresem kamienia: stosowanie migracji w starej bazie w chmurze i publikacja w Lovable; zawężanie
dostępu poszczególnych ról i macierz uprawnień admina; zamknięcie rejestracji; zapis alertów przez
logistykę (B-403, N5); polityki zapisu klienta hurtowego i alokacje (B-114, N3); RPC bez logowania i
granty `anon`, w tym B-117 (N4); zmiany `src/`, ekranów, edge functions, seeda i zależności.

Zarys zadań dla etapu `06-zadania`: jedno grube zadanie `T11` (ID dalej od `T10` z cyklu N1),
`milestone: M5 Dane firmy tylko dla kont z rolą`, `typ: bug`, `kategoria: bezpieczenstwo`,
`stack: [supabase]`, `db_migracja: true`. Jedno zadanie, bo W-04–W-08 zmieniają tę samą migrację i te
same pliki testów (`rls_macierz.sql`, `katalog.sql`); podział dałby konflikty. Jest też ostatnim
zadaniem, więc zawiera dokumentację wydania N2 (`docs/wydanie/techniczna/wydanie-N2.md`,
`docs/wydanie/produktowa/N2.md`). Raport zadania nazwany numerem issue (`docs/07-realizacja/T-NR.md`,
jak T-31 w N1). Kryteria: W-04/K1–K6, W-05/K1–K3, W-06/K1–K4, W-07/K1–K4, W-08/K1–K5, `supabase db reset`
od zera i zgodność wstecz. Wszystkie kryteria są sprawdzalne testem albo komendą w CI („Kryteria do
potwierdzenia”: brak).

## Zadania właściciela

N2 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”).

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-007, ADR-008, ADR-009) | `06-zadania` | Wiadomość do orkiestratora |
| Nie zatwierdzać w Lovable zastosowania migracji N2 w bazie, jeśli Lovable je zaproponuje | do zlecenia nowej bazy produkcyjnej | Odpowiedź 6, ADR-009; zastosowanie wymaga osobnej decyzji |
| Odbiór N2 na wynikach CI, raporcie zadania i dokumentacji wydania | zamknięciem zlecenia | Scenariusze O-1–O-7; bez sprawdzenia ręcznego (decyzja 2026-12-05) |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N2 (ADR-002); N2 nie ma stagingu ani wdrożenia |
| Publikacja w Lovable | po decyzji właściciela | Poza N2; agent nie publikuje |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Stara baza w chmurze z otwartą rejestracją dalej wydaje dane firmy i alerty kontom bez roli | Wyciek danych firmy i danych osobowych w obecnej produkcji | Przyjęte przez właściciela 2026-12-05 (odpowiedź 6); naprawa przez zlecenie nowej bazy produkcyjnej | właściciel |
| Lovable po synchronizacji proponuje zastosowanie nowej migracji w bazie w chmurze | Zmiana starej bazy bez decyzji | ADR-009 pkt 4; zadanie właściciela „nie zatwierdzać”; migracja zgodna wstecz, więc ewentualne zastosowanie nie psuje aplikacji | właściciel |
| Regresja dostępu roli (np. panel przestaje widzieć dane) | Panel roli pusty | Komórki 8 ról w `rls_macierz.sql` bez zmian (W-04/K4); job `e2e` wszystkich paneli; `alter policy` tylko na wymienionych politykach | worker `T11`, reviewer |
| Warunek „ma rolę” w `get_b2b_availability` odcina `service_role` albo zmienia `anon` | Czerwone e2e F-07/F-10 (fikstury kluczem `service_role`) albo cicha naprawa B-117 poza zakresem | ADR-007 pkt 6: pusty wynik tylko dla sesji `authenticated` bez roli; `todo` B-117 zostaje; e2e F-07, F-10 zielone | worker `T11` |
| Nowe sprawdzenie w `submit_b2b_order` po idempotencji albo rezerwacji | Częściowe zapisy albo odpowiedź idempotentna dla konta bez roli | ADR-007 pkt 5: sprawdzenie zaraz po „Not authenticated”; test braku wierszy w `b2b_orders`, `b2b_order_items`, `b2b_reservations`; `b2b-wspolbieznosc.test.ts` zielony | worker `T11` |
| Przepisanie treści RPC w `create or replace` zmienia coś poza sprawdzeniem | Zmiana zachowania zamówień | ADR-007: treść z ostatniej migracji bez zmian poza nowym warunkiem; review porównuje diff treści; istniejące testy `rpc_b2b.sql` (OVERBOOK, idempotencja) zielone | worker `T11`, reviewer |
| Sumy md5 w `katalog.sql` zaktualizowane „na ślepo” | Test katalogu przestaje pilnować niezamierzonych zmian | Lista polityk, funkcji i grantów `public` w `katalog.sql` bez zmian; nowe md5 tylko po migracji N2, komentarz „N2, ADR-007” | worker `T11`, reviewer |
| Grant kolumnowy `profiles` cofnięty przyszłą migracją Lovable (`grant all`) | Powrót B-107 | Test B-107 w jobie `baza` czerwieni CI (ADR-008) | orkiestrator |
| Zdjęcie oznaczeń innych błędów (B-102, B-109, B-114, B-117) | Utrata dowodów N3–N5 | W-08/K4: oznaczenia innych `B-NNN` bez zmian; review | worker `T11`, reviewer |
| Nowe ostrzeżenia `db advisors` (np. `auth_rls_initplan`) | Wolniejsze zapytania, regresja jakości | Wzorzec `(select …)`; porównanie listy advisors z ostatnim przebiegiem na `main` w raporcie (W-08/K5) | worker `T11` |

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego: scenariusze sprawdza QA kamienia M5 w CI (joby `baza`,
`integracja`, `e2e`, `gitleaks`) na PR `T11`; właściciel odbiera na wynikach CI, raporcie zadania i
dokumentacji wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Konto bez roli nie widzi danych firmy | Job `baza`: `rls_macierz.sql`, `rls_luki.sql` (B-108, B-110), `rpc_b2b.sql` (B-110); job `integracja`: świeża rejestracja czyta `location_stocks` i `pos_locations` (B-202, B-203) | 0 wierszy z każdej z 11 tabel; `get_b2b_availability` pusty wynik albo odmowa; testy bez `todo`/`test.fails` | W-04/K1–K3 | M5 |
| O-2 | Role czytają dane firmy jak dziś | Job `baza`: komórki 8 ról w `rls_macierz.sql` dla tabel z W-04; job `e2e`: panele wszystkich ról | Komórki 8 ról bez zmian względem `main`; e2e wszystkich paneli zielone (chromium, webkit) | W-04/K4, W-04/K6 | M5 |
| O-3 | Ekran oczekiwania i nadanie roli działają | Job `e2e`: F-01 (`/oczekiwanie` z imieniem i e-mailem) i F-03/K2 (nadanie roli, „SPRAWDŹ STATUS”) | Konto bez roli trafia na `/oczekiwanie`, po nadaniu roli przechodzi do panelu bez ponownego logowania | W-04/K5 | M5 |
| O-4 | Alerty tylko dla zarządu | Job `baza`: `alerts` SELECT w macierzy i B-101; job `integracja`: B-201; job `e2e`: F-02 i F-01 (alert o rejestracji w panelu admina) | 6 ról i konto bez roli: 0 wierszy; `admin`, `ceo` widzą alerty; panel zarządzania pokazuje alert jak dziś | W-05/K1–K3 | M5 |
| O-5 | Zamówienie hurtowe tylko klient hurtowy i zarząd | Job `baza`: `rpc_b2b.sql` wywołuje `submit_b2b_order` jako każda tożsamość (`production_manager`, `warehouse`, `logistics`, `driver`, `pos_leader`, `bez_roli`, `anon`, `b2b_client`, `admin`, `ceo`; ADR-007 pkt 8), B-113 w macierzy INSERT `b2b_orders`; job `integracja`: B-204, `b2b-wspolbieznosc`; job `e2e`: F-25 | Konto bez roli i 5 ról operacyjnych: odmowa `NOT_AUTHORIZED` bez wierszy w `b2b_orders`, `b2b_order_items`, `b2b_reservations`; `anon`: „Not authenticated”; `b2b_client`, `admin`, `ceo` składają zamówienie jak dziś (RPC i INSERT) | W-06/K1–K4 | M5 |
| O-6 | E-mail w profilu zmienia tylko system | Job `baza`: B-107 i nowa asercja admin/ceo w `rls_luki.sql`; job `integracja`: `rejestracja.test.ts` i `edge-admin-users.test.ts` porównują `profiles.email` z adresem konta Auth (ADR-008 pkt 2) | UPDATE `email` własnego i cudzego profilu odrzucony (także `admin`, `ceo`); zmiana imienia działa; po rejestracji i po `create_user` `profiles.email` jest równy adresowi konta Auth | W-07/K1–K4 | M5 |
| O-7 | Luki N2 pilnowane przez CI | `grep` oznaczeń w `supabase/tests/` i `tests/integracja/`; tabela `luki`; pełny przebieg CI na PR `T11`; log advisors | Brak `todo` z B-101, B-107, B-108, B-110, B-113 i `test.fails` z B-201–B-204; oznaczenia innych błędów bez zmian; joby `lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks` zielone; advisors bez nowych ostrzeżeń względem `main` | W-08/K1–K5 | M5 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M5 cyklu `M3-n2-dane-dla-kont-bez-roli` (zadanie `T11` i QA kamienia).
- Zakres: W-04–W-08 w granicy ADR-005, ADR-007, ADR-008 i ADR-009. Zmiany wyłącznie w: jednej nowej
  migracji `supabase/migrations/<znacznik>_n2_dane_dla_kont_bez_roli.sql`; `supabase/tests/`
  (`rls_macierz.sql`, `rls_luki.sql`, `rpc_b2b.sql`, `katalog.sql`); `tests/integracja/rejestracja.test.ts` i
  `tests/integracja/edge-admin-users.test.ts` (tylko asercja e-maila profilu po `create_user`, W-07/K3);
  kartach `docs/00-analiza/funkcje/F-01.md`, `F-02.md`, `F-25.md`; dokumentacji wydania N2
  (`docs/wydanie/techniczna/wydanie-N2.md`, `docs/wydanie/produktowa/N2.md`) i raporcie zadania
  `docs/07-realizacja/T-NR.md`. Zdejmowane oznaczenia: tylko B-101, B-107, B-108, B-110, B-113,
  B-201–B-204. Dostępy: lokalny Supabase (`shctl db`) i runnery GitHuba (CI z lokalnym Supabase w
  Dockerze). Płatne usługi: tylko minuty GitHub Actions z limitu konta.
- `src/`: zmiana nie jest potrzebna i nie jest objęta zakresem (frontend nie aktualizuje `profiles`, a
  odmowy dotyczą tylko dróg z pominięciem ekranu). Gdyby czerwony test pokazał, że `src/` musi się
  zmienić, worker eskaluje zamiast zmieniać.
- Do kiedy: do odbioru zlecenia N2 przez właściciela.
- Wymaga nowej decyzji właściciela: jakikolwiek dostęp do bazy w chmurze i zastosowanie w niej migracji;
  publikacja albo zmiany w Lovable; zmiana `src/`, `e2e/`, edge functions, seeda, zależności i
  istniejących migracji; zawężenie dostępu ról poza W-05 i W-06; naprawy innych `B-NNN` (N3–N11, w tym
  B-117).

## Gotowość środowiska

`shctl doctor --json` o 2026-12-05T12:07Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 50 GB, `porty.md` jest, kopia Obsidian lodovato czysta i aktualna. Uwaga bez
wpływu na plan: repo `sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e działają tylko
w CI (jak w M1 i N1); job `e2e` uruchomi się, bo zmiana `supabase/migrations/` nie pasuje do wzorców
`WZORCE_BEZ_E2E` w `ci.yml`, a job `baza` pasuje do `WZORCE_BAZA`.

## Następny krok

Właściciel akceptuje plan (ADR-007: funkcja „ma rolę” poza API i odcięcie alertów oraz zamówień
hurtowych; ADR-008: grant kolumnowy dla e-maila; ADR-009: jedna migracja niestosowana w chmurze)
wiadomością do orkiestratora „akceptuję plan N2”.
