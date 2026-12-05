# Plan: lodovato, cykl M5-n4-rpc-i-granty (N4: RPC SECURITY DEFINER i granty)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `ed80d5c` (zaakceptowana 2026-12-05 z propozycjami
odpowiedzi 1–5, założenia 6–16 bez zmian, `docs/decyzje.md`) oraz karty
`docs/00-intake/funkcje/W-16.md`–`W-20.md`; W-21 bez karty (kryteria W-21/K1–K7 w specyfikacji).
Wymagania przywołujemy numerami `W-NN`, kryteria kart jako `W-NN/Kn`. Zadania rozpisuje etap
`06-zadania` (`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (M1–M3, T1–T9),
`docs/cykle/M2-n1-funkcje-bez-autoryzacji/04-plan/plan.md` (M4, T10),
`docs/cykle/M3-n2-dane-dla-kont-bez-roli/04-plan/plan.md` (M5, T11) i
`docs/cykle/M4-n3-polityki-zapisu/04-plan/plan.md` (M6, T12). Ten plan opisuje tylko zmianę;
architektura, środowiska, ADR-001–012 i „Stack (kontrakt)” obowiązują dalej, z wyjątkiem grantów
`check_negative_stock` z ADR-011, które zastępuje ADR-013. N4 to naprawy w trybie wyjątku od Zasady M1
(ADR-005): wyłącznie pliki z „Zakresu autoryzacji” niżej.

Właściciel sprawdzi aplikację ręcznie lokalnie dopiero po wszystkich zleceniach poprawek (decyzja
2026-12-05), więc odbiór N4 nie ma scenariusza ręcznego: wszystkie scenariusze sprawdza CI.

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions). N4 zmienia wyłącznie warstwę bazy jedną nową migracją (29 × `alter policy … to
authenticated`, `create or replace` trzech RPC, revoke/grant EXECUTE dla 19 funkcji SECURITY DEFINER),
testy pgTAP i integracyjne oraz dokumentację. Frontend (`src/`), edge functions, seed, e2e i zależności
się nie zmieniają: sygnatury i parametry RPC zostają, a ekrany wołają je tylko z ról, które zachowują
dostęp (mapy „Kto woła” w specyfikacji i kartach).

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Załadunek z Mroźni na auto tylko dla ról panelu Logistyka, autor = wywołujący | `POST /rest/v1/rpc/safe_dispatch_move`; w UI `/logistics` → „Zamówienia” (`LogisticsPickingQueue.tsx`, `POSOrderResolver.tsx` → `useDispatchToVehicle`, bez zmian) | brak designu: ekran bez zmian (F-16, F-17, `docs/00-analiza/funkcje/`) | W-16 | M7 |
| Sprawdzanie PIN-u pracownika: działa, tylko kierownik punktu i zarząd | `POST /rest/v1/rpc/verify_employee_pin`; w UI brak wejścia (`PinPadModal.tsx` → `useVerifyPin`, nieosiągalny, F-24) | nie dotyczy: panel bez wejścia (F-24) | W-17 | M7 |
| Braki punktu tylko dla kierownika punktu i zarządu | `POST /rest/v1/rpc/get_pos_live_shortages`; w UI `/pos` licznik i „BRAKI” (`useLatestShortages`), `/admin` „Stan POS” (`useAdminPOSOverview`), bez zmian | brak designu: ekrany bez zmian (F-22, F-20, F-11) | W-18 | M7 |
| Dostępność B2B tylko po zalogowaniu | `POST /rest/v1/rpc/get_b2b_availability`; w UI `/b2b` „Katalog” (`useB2BAvailability`), fikstury e2e F-07, F-10 (`service_role`) | brak designu: ekran bez zmian (F-25) | W-19 | M7 |
| Funkcje SECURITY DEFINER i polityki bez `anon` | Każde `POST /rest/v1/rpc/<funkcja>` i odczyt/zapis tabel z politykami `to public` (`/rest/v1/<tabela>`); edge function `POST /functions/v1/update-b2b-order` (`service_role`); triggery zapisów i rejestracji | nie dotyczy: brak ekranu | W-20 | M7 |
| Testy N4 jako regresja | `shctl db test --projekt lodovato` / job `baza` (`supabase/tests/`); `pnpm test:integracja` / job `integracja` (`anon.test.ts`); job `e2e` (wszystkie panele) | nie dotyczy | W-21 | M7 |

### Model danych

Jedna nowa migracja zgodna wstecz po `20261205175255` (ADR-015):

- 29 polityk tabel `public` z rolą `{public}` → `alter policy … to authenticated` bez zmiany USING i
  WITH CHECK (ADR-013 pkt 3).
- `safe_dispatch_move`, `verify_employee_pin`, `get_pos_live_shortages`: `create or replace` z tą samą
  sygnaturą i typem wyniku, `set search_path = ''`, kontrola `auth.uid()` i aktualnej roli na
  początku treści; `extensions.crypt` w PIN-ie; braki w `plpgsql` z `return query` (ADR-014).
- 19 funkcji SECURITY DEFINER w `public`: `revoke execute … from public, anon`, `grant execute … to
  authenticated, service_role` (ADR-013 pkt 1–2). `get_b2b_availability` tylko granty, treść z N2 bez
  zmian.

Bez nowych tabel, kolumn i funkcji; bez zmian sygnatur funkcji `public`, nazw i wyrażeń polityk;
istniejące migracje i seed bez zmian. Zasada z M1 obowiązuje: migracje zgodne wstecz (expand/contract),
dzisiejszy frontend wszystkich ról działa na nowym schemacie.

### Integracje

Bez zmian i bez nowych usług. Edge functions działają jako `service_role`, które zachowuje EXECUTE.

### Bezpieczeństwo

- **Granty (ADR-013):** żadna funkcja SECURITY DEFINER w `public` nie ma EXECUTE dla PUBLIC ani `anon`;
  `authenticated` i `service_role` mają jawny grant na wszystkich 19 (funkcje ról są wołane w
  wyrażeniach polityk z uprawnieniami zalogowanego; edge function `update-b2b-order` i fikstury e2e
  działają jako `service_role`). Funkcje triggerów: Postgres nie sprawdza EXECUTE przy odpaleniu
  triggera, więc zapisy wszystkich ról i rejestracja działają bez zmian; EXECUTE dla `authenticated`
  zostaje (wywołanie wprost i tak kończy się `0A000`).
- **Polityki (ADR-013 pkt 3):** 29 polityk `to public` przechodzi na `to authenticated` (wybór zamiast
  „sam revoke”): `anon` nie ma żadnej polityki tych tabel, więc dostaje pusty wynik albo odmowę RLS bez
  błędu `42501` na funkcji roli, a dla zalogowanych wyrażenia i wynik są te same. Kryterium: macierz
  9 tożsamości zalogowanych bez zmian, `anon` „nie” wszędzie.
- **Kontrola wywołującego (ADR-014):** pusty `auth.uid()` → `Not authenticated` (także `service_role`);
  rola z `user_roles` w chwili wywołania: załadunek `logistics`, `driver`, `admin`, `ceo`; PIN i braki
  `pos_leader` z przypisaniem do punktu (`has_role` i `is_pos_leader_for_location`) albo zarząd
  (`is_admin_or_ceo`); inaczej `NOT_AUTHORIZED:…`. Kontrola przed odczytem i blokadą. Autor ruchu
  załadunku = wywołujący.
- **Dane osobowe:** PIN porównywany tylko przez skrót (`extensions.crypt`), dostęp do porównania tylko
  kierownik tego punktu i zarząd; PIN nie trafia do komunikatów, logów ani dokumentów (PIN testowy tylko
  z fikstury seeda). Limit prób poza N4 (odpowiedź 3, ryzyko niżej).
- **Dowody:** testy uprawnień pozytywne i negatywne każdej z 8 ról, konta bez roli, `anon` i
  `service_role` w `rpc_safe_dispatch_move.sql`, `rpc_pos.sql`, `rpc_role.sql`, `rpc_b2b.sql`,
  `rpc_triggery.sql`, `rls_macierz.sql`, `katalog.sql` oraz `tests/integracja/anon.test.ts`; asercje
  „aktualnej roli” z rolą usuniętą w transakcji testu; regresja e2e wszystkich paneli.
- **Sekrety:** bez zmian; tylko klucze lokalnego Supabase z `supabase status` w jobach CI.

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD to
Lovable + stara baza Supabase Cloud bez dostępu agentów. N4 niczego nie wdraża i nie stosuje migracji w
chmurze (ADR-015 pkt 5, jak ADR-009 i ADR-012).

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-012](adr/ADR-012-migracja-n3-zgodna-wstecz.md));
N4 korzysta z wyjątku od Zasady M1 z [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md),
zasady zdejmowania oznaczeń z [ADR-003](adr/ADR-003-testy-stanu-obecnego-i-uprawnien.md) i wzorca
`search_path = ''` z [ADR-007](adr/ADR-007-ma-role-w-politykach-i-rpc-n2.md) i
[ADR-011](adr/ADR-011-funkcja-stanu-i-serializacja-wydan.md). Nowe:

- [ADR-013](adr/ADR-013-granty-funkcji-security-definer-n4.md): revoke EXECUTE od PUBLIC i `anon` dla
  19 funkcji SECURITY DEFINER, jawny grant `authenticated` i `service_role`, 29 polityk `to
  authenticated`; funkcje triggerów zachowują `authenticated`; zastępuje granty z ADR-011 (obszar Auth
  i RLS).
- [ADR-014](adr/ADR-014-kontrola-wywolujacego-w-rpc-n4.md): kontrola `auth.uid()` i aktualnej roli w
  `safe_dispatch_move`, `verify_employee_pin`, `get_pos_live_shortages`; pusty `search_path`,
  `extensions.crypt`, braki w plpgsql z `#variable_conflict use_column` (obszary Auth i RLS, Dane
  osobowe).
- [ADR-015](adr/ADR-015-migracja-n4-zgodna-wstecz.md): jedna migracja zgodna wstecz, niestosowana w
  chmurze; `katalog.sql` zmieniany tylko dla obiektów N4 (obszar Migracje).

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N1 to M4, N2 to M5, N3 to M6, więc N4 to kamień M7.
Szkielet istnieje z cyklu M1 (`T1`), więc nie ma kamienia szkieletu. M7 to jeden pionowy przekrój
ścieżki „osoba niezalogowana nie wywoła żadnej funkcji z uprawnieniami właściciela, trzy RPC sprawdzają
wywołującego, a ekrany wszystkich ról działają jak dziś”: migracja, testy uprawnień od API (pgTAP,
REST), regresja e2e od paneli ról, karty stanu obecnego i dokumentacja wydania N4.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M7 | RPC i granty | Nowa migracja (ADR-013–015); B-111, B-112, B-115, B-116, B-117, B-118, B-120 (pgTAP) i B-205, B-206, B-207, B-213 (integracja) jako zwykłe zielone testy regresji z nowymi asercjami ról i aktualnej roli; `katalog.sql` bez funkcji SECURITY DEFINER wykonywalnych przez PUBLIC i `anon`, zmieniony tylko dla obiektów N4; `rls_macierz.sql` bez zmian dla zalogowanych, `anon` „nie”; karty F-11, F-16, F-22, F-24, F-25 z „Było → ma być”; dokumentacja wydania N4; CI zielone (`lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks`) | W-16, W-17, W-18, W-19, W-20, W-21 | Plan zaakceptowany przez właściciela |

Poza zakresem kamienia: limit prób PIN-u i wejście do panelu sprzedaży (F-24, odpowiedź 3); warunek
aktualnej roli w `submit_pos_inventory*` i politykach `point_employees`, `delivery_points` (osobne
zlecenie albo macierz uprawnień); typy ruchów i lokalizacje w `safe_dispatch_move` oraz transakcja
całego załadunku (N7); zawężenie dostępności B2B do klientów i zarządu oraz limit alokacji B-114 (N10);
`alter default privileges`; stosowanie migracji w chmurze i publikacja w Lovable; zmiany `src/`,
ekranów, e2e, edge functions, seeda i zależności.

Zarys zadań dla etapu `06-zadania`: jedno grube zadanie `T13` (ID dalej od `T12` z cyklu N3),
`milestone: M7 RPC i granty`, `typ: bug`, `kategoria: bezpieczenstwo`, `stack: [supabase]`,
`db_migracja: true`. Jedno zadanie, bo W-16–W-21 zmieniają tę samą migrację i te same pliki testów
(`katalog.sql`, `rpc_pos.sql`, `anon.test.ts`); podział dałby konflikty w `katalog.sql` i w grantach.
Jest też ostatnim zadaniem, więc zawiera dokumentację wydania N4 (`docs/wydanie/techniczna/wydanie-N4.md`,
`docs/wydanie/produktowa/N4.md`). Raport zadania nazwany numerem issue (`docs/07-realizacja/T-NR.md`).
Kryteria (w zadaniu zgrupowane do 6 punktów, każdy z identyfikatorami): W-16/K1–K8, W-17/K1–K7,
W-18/K1–K6, W-19/K1–K3, W-20/K1–K5, W-21/K1–K7, `supabase db reset` od zera i zgodność wstecz.
Wszystkie kryteria są sprawdzalne testem albo komendą w CI („Kryteria do potwierdzenia”: brak).

## Zadania właściciela

N4 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”). Poza decyzjami nie ma zadań właściciela.

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-013, ADR-014, ADR-015) | `06-zadania` | Wiadomość do orkiestratora |
| Nie zatwierdzać w Lovable zastosowania migracji N4 w bazie, jeśli Lovable je zaproponuje | do zlecenia nowej bazy produkcyjnej | ADR-015 pkt 5; zastosowanie wymaga osobnej decyzji |
| Odbiór N4 na wynikach CI, raporcie zadania i dokumentacji wydania | zamknięciem zlecenia | Scenariusze O-1–O-8; bez sprawdzenia ręcznego (decyzja 2026-12-05) |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N4 (ADR-002); N4 nie ma stagingu ani wdrożenia |
| Publikacja w Lovable | po decyzji właściciela | Poza N4; agent nie publikuje |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Stara baza w chmurze zachowuje luki N4 (anonimowy załadunek, PIN, braki, role) | Obecna produkcja dalej podatna | Przyjęte przez właściciela 2026-12-05; naprawa przez zlecenie nowej bazy produkcyjnej | właściciel |
| Lovable po synchronizacji proponuje zastosowanie migracji N4 w bazie w chmurze | Zmiana starej bazy bez decyzji | ADR-015 pkt 5; zadanie właściciela „nie zatwierdzać”; migracja zgodna wstecz | właściciel |
| Revoke odbiera EXECUTE zalogowanym albo `service_role` | Polityki RLS kończą się `42501`, ekrany wszystkich ról i `update-b2b-order` padają | ADR-013 pkt 1: jawny `grant … to authenticated, service_role` dla 19 funkcji; asercja `katalog.sql`; `rls_macierz.sql` zalogowanych bez zmian; `edge-update-b2b-order.test.ts`, e2e wszystkich paneli | worker `T13` |
| `alter policy … to authenticated` zmienia wynik dla zalogowanych albo wyrażenie | Regresja dostępu | Bez USING i WITH CHECK w `alter policy`; suma md5 wyrażeń 29 polityk równa sumie z `origin/main` (ADR-015 pkt 3); macierz zalogowanych bez zmian | worker `T13`, reviewer |
| Trigger przestaje działać po revoke (`handle_new_user` na `auth.users`, stan, rezerwacje, archiwum, produkcja) | Rejestracja albo zapisy ról padają | Postgres nie sprawdza EXECUTE przy odpaleniu triggera; `authenticated` i `service_role` zachowują EXECUTE; `rpc_triggery.sql` (zapisy 7 ról), `rejestracja.test.ts`, e2e F-14–F-19, F-26 | worker `T13` |
| Zmiana `get_pos_live_shortages` na plpgsql zmienia wynik (konflikt nazw kolumn `returns table`) | „BRAKI” i „Stan POS” pokazują inne liczby albo błąd `ambiguous` | ADR-014 pkt 4: `#variable_conflict use_column`, zapytanie bez zmian; `results_eq` pełnego zbioru wierszy Rynku z wartościami z `origin/main`; e2e F-20, F-22, F-11 | worker `T13`, reviewer |
| Pusty `search_path` w trzech RPC: niekwalifikowana nazwa (typ `inventory_move_type`, `crypt`) | `42883`/`42704` w załadunku albo PIN-ie | ADR-014 pkt 1: wszystkie nazwy z prefiksem; `db lint` bez nowych błędów; asercje pozytywne każdej roli; e2e F-16, F-17 | worker `T13` |
| Kierowca albo logistyk z jedną rolą traci załadunek | Panel „Logistyka” nie ładuje towaru | Odpowiedź 1: `logistics`, `driver`, `admin`, `ceo`; asercje W-16/K3 dla 4 ról; e2e F-16, F-17 | worker `T13` |
| Zarząd nie widzi braków któregoś punktu w „Stanie POS” | Widok zarządu przerwany przez odmowę jednego punktu | `is_admin_or_ceo` niezależnie od punktu (karta W-18, przypadki brzegowe); W-18/K3; e2e F-11 | worker `T13` |
| Zgadywanie PIN-ów przez kierownika punktu albo zarząd bez limitu prób | Ujawnienie PIN-u pracownika przez osobę uprawnioną | Odpowiedź 3: limit w zleceniu panelu sprzedaży (F-24); panel bez wejścia; dostęp tylko kierownik tego punktu i zarząd | właściciel |
| `db advisors` zgłasza ostrzeżenia o funkcjach SECURITY DEFINER wykonywalnych przez `authenticated` (lint `authenticated_security_definer_function_executable`, jeśli wersja CLI go ma) | W-21/K6 czerwone przez „nowe” wpisy | Przewidywanie niżej; wpisy wynikające z ADR-013 (zaakceptowana odpowiedź 5) worker zapisuje w raporcie jako znane, bez eskalacji | worker `T13`, reviewer |
| Sumy md5 w `katalog.sql` zaktualizowane „na ślepo” | Test katalogu przestaje pilnować niezamierzonych zmian | ADR-015 pkt 3: suma reszty bez N2–N4 równa na `origin/main` i po migracji, osobne sumy obiektów N4, sumy wyrażeń 29 polityk z `origin/main` | worker `T13`, reviewer |
| Zdjęcie oznaczeń innych błędów (B-114, B-502 i pozostałe N5–N11) | Utrata dowodów kolejnych napraw | W-21/K5; review diffu oznaczeń | worker `T13`, reviewer |
| Przyszła migracja z Lovable dodaje funkcję z domyślnym EXECUTE dla PUBLIC i `anon` albo politykę `to public` | Powrót luk N4 | `katalog.sql` (lista funkcji z EXECUTE dla `anon`, lista polityk z rolami) czerwieni CI | orkiestrator |

### Przewidywane ostrzeżenia advisors po zmianie

Porównanie listy `detail` joba `baza` z ostatnim przebiegiem na kodzie z `main` (metoda T-37, T-43):

- **Znikają** (nie wymagają działania): `multiple_permissive_policies` dla ról `anon`, `authenticator` i
  `dashboard_user` na tabelach z kilkoma politykami `{public}` (po zmianie polityki dotyczą tylko
  `authenticated`); `anon_security_definer_function_executable`, jeśli wersja CLI go zgłasza (w N3 nie
  zgłaszała); `db lint`: błąd `verify_employee_pin` (B-120).
- **Bez zmian:** `auth_rls_initplan` (wyrażenia polityk nietknięte), `multiple_permissive_policies` dla
  `authenticated` (ten sam zbiór polityk), pozostałe ostrzeżenia schematu z Lovable.
- **Mogą się pojawić jako „nowe” tylko przez zmianę opisu:** `authenticated_security_definer_function_executable`
  dla funkcji z EXECUTE dla `authenticated` (wynika z ADR-013 i odpowiedzi 5, przyjmowane jako znane,
  bez eskalacji). Każdy inny nowy wpis (np. `function_search_path_mutable`, `security_definer_view`)
  jest błędem zadania do poprawy.

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego: scenariusze sprawdza CI na PR `T13` (joby `baza`, `integracja`,
`e2e`, `gitleaks`) i QA kamienia M7; właściciel odbiera na wynikach CI, raporcie zadania i dokumentacji
wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Załadunek tylko dla ról panelu Logistyka | Job `baza`: `rpc_safe_dispatch_move.sql` (B-111: `anon`, bez roli, `pos_leader`, `warehouse`, `production_manager`, `b2b_client`, `driver` z odebraną rolą; 4 role uprawnione 1 szt.; ponad stan); job `e2e`: F-16, F-17 | Odmowa i brak ruchu dla 7 tożsamości; id ruchu dla `logistics`, `driver`, `admin`, `ceo`; „Insufficient stock” ponad stan; e2e zielone | W-16/K1–K3, K5, K7 | M7 |
| O-2 | Ruch podpisuje wywołujący, bez użytkownika odmowa | Job `baza`: B-112 (`_created_by` konta admin), `service_role` bez `sub`; job `integracja`: B-205 | `created_by` = logistyk; `service_role` → `Not authenticated`, brak ruchu; REST bez nagłówka i kluczem `anon` → 401, `42501` | W-16/K4, K6, K8 | M7 |
| O-3 | PIN działa tylko dla kierownika punktu i zarządu | Job `baza`: `rpc_pos.sql` (B-115, B-120: `anon`, bez roli, `logistics`, `b2b_client`, kierownik innego punktu, kierownik z odebraną rolą, kierownik Rynku poprawny i błędny PIN, `admin`, `ceo`); job `integracja`: B-206, B-213; job `e2e`: F-24 | Odmowa bez danych pracownika dla 6 tożsamości; pracownik z `employee_id` dla kierownika Rynku, `admin`, `ceo`; `NULL` dla błędnego PIN-u; REST 401/`42501`; F-24 bez zmian | W-17/K1–K7 | M7 |
| O-4 | Braki punktu tylko dla kierownika punktu i zarządu | Job `baza`: `rpc_pos.sql` (B-116 zaostrzone: `anon`, bez roli; `logistics`, `b2b_client`, kierownik innego punktu, kierownik z odebraną rolą; kierownik Rynku, `admin`, `ceo`; `results_eq` wierszy Rynku); job `integracja`: B-207; job `e2e`: F-20, F-22, F-11 | Odmowa (nie pusta lista) dla 6 tożsamości; wynik jak przed zmianą (`chocolate:2`, pełny zbiór z `origin/main`) dla 3 uprawnionych; REST 401/`42501`; e2e zielone | W-18/K1–K6 | M7 |
| O-5 | Dostępność B2B tylko po zalogowaniu | Job `baza`: `rpc_b2b.sql` (B-117 `anon`, B-110 bez roli, regresja `b2b_client`, `admin`, `ceo`, `service_role`); job `e2e`: F-25, F-07, F-10 | `anon` → `42501`; bez roli pusta lista; pozostali wynik jak dziś; e2e zielone | W-19/K1–K3 | M7 |
| O-6 | Żadna funkcja z uprawnieniami właściciela bez logowania | Job `baza`: `rpc_role.sql` (B-118: 4 funkcje ról dla `anon`; 8 ról i bez roli dla siebie), `katalog.sql` (granty PUBLIC/`anon`, `authenticated`/`service_role`, 29 polityk `{authenticated}`) | `anon` → `42501` dla 4 funkcji ról; lista funkcji SECURITY DEFINER z EXECUTE dla PUBLIC/`anon` pusta; 19 funkcji z EXECUTE dla `authenticated` i `service_role`; wyniki ról jak dziś | W-20/K1–K3 | M7 |
| O-7 | Ekrany, polityki i triggery zalogowanych jak dziś | Job `baza`: `rls_macierz.sql`, `rpc_triggery.sql`; job `integracja`: `rejestracja.test.ts`, `edge-update-b2b-order.test.ts`, `b2b-wspolbieznosc.test.ts`; job `e2e`: wszystkie panele | Komórki 9 tożsamości zalogowanych bez zmian, `anon` „nie” wszędzie bez błędów funkcji; zapisy z triggerami i rejestracja jak dziś; `update-b2b-order` działa; e2e zielone | W-20/K3–K5, W-21/K4 | M7 |
| O-8 | Luki N4 pilnowane przez CI | `grep` oznaczeń w `supabase/tests/` i `tests/integracja/`; `katalog.sql` (sumy reszty jak na `origin/main`); pełny przebieg CI na PR `T13`; log advisors i `db lint`; karty F-11, F-16, F-22, F-24, F-25 | Brak `todo`/`test.fails` z B-111, B-112, B-115–B-118, B-120, B-205–B-207, B-213; oznaczenia innych błędów (B-114, B-502) bez zmian; joby `lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks` zielone; advisors bez nowych wpisów poza przewidzianymi wyżej; karty z „Było → ma być” | W-21/K1–K3, K5–K7 | M7 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M7 cyklu `M5-n4-rpc-i-granty` (zadanie `T13` i QA kamienia).
- Zakres: W-16–W-21 w granicy ADR-005, ADR-013, ADR-014 i ADR-015. Zmiany wyłącznie w: jednej nowej
  migracji `supabase/migrations/<znacznik>_n4_rpc_i_granty.sql`; `supabase/tests/`
  (`rpc_safe_dispatch_move.sql`, `rpc_pos.sql`, `rpc_role.sql`, `rpc_b2b.sql`, `rpc_triggery.sql` tylko
  dwie asercje `anon` funkcji triggerów i nowe asercje, `rls_macierz.sql` tylko oczekiwania `anon` i
  komentarze, `katalog.sql`); `tests/integracja/anon.test.ts`; kartach
  `docs/00-analiza/funkcje/F-11.md`, `F-16.md`, `F-22.md`, `F-24.md`, `F-25.md`; dokumentacji wydania N4
  (`docs/wydanie/techniczna/wydanie-N4.md`, `docs/wydanie/produktowa/N4.md`) i raporcie zadania
  `docs/07-realizacja/T-NR.md`. Zdejmowane oznaczenia: tylko B-111, B-112, B-115, B-116, B-117, B-118,
  B-120, B-205, B-206, B-207, B-213. Dostępy: lokalny Supabase (`shctl db`) i runnery GitHuba (CI z
  lokalnym Supabase w Dockerze). Płatne usługi: tylko minuty GitHub Actions z limitu konta.
- `src/`, `e2e/`, edge functions: zmiana nie jest potrzebna i nie jest objęta zakresem. Gdyby czerwony
  test pokazał, że ekran albo edge function woła funkcję jako `anon` albo z roli, która traci dostęp,
  worker eskaluje zamiast zmieniać.
- Do kiedy: do odbioru zlecenia N4 przez właściciela.
- Wymaga nowej decyzji właściciela: jakikolwiek dostęp do bazy w chmurze i zastosowanie w niej migracji;
  publikacja albo zmiany w Lovable; zmiana `src/`, `e2e/`, edge functions, seeda, zależności, istniejących
  migracji, sygnatur funkcji i wyrażeń polityk; odebranie EXECUTE `authenticated` albo `service_role`;
  `alter default privileges`; limit prób PIN-u i wejście do panelu sprzedaży; warunek aktualnej roli w
  `submit_pos_inventory*` i politykach spoza N4; naprawy innych `B-NNN` (N5–N11).

## Gotowość środowiska

`shctl doctor --json` o 2026-12-05T19:42Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 48 GB, `porty.md` jest. Uwagi bez wpływu na plan: kopia Obsidian lodovato różni
się od origin (orkiestrator), repo `sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e
działają tylko w CI (jak w N1–N3); job `e2e` uruchomi się, bo zmiana `supabase/migrations/` nie pasuje
do wzorców `WZORCE_BEZ_E2E` w `ci.yml`, a job `baza` pasuje do `WZORCE_BAZA`.

## Następny krok

Właściciel akceptuje plan (ADR-013: revoke od PUBLIC i `anon` dla 19 funkcji i polityki `to
authenticated`; ADR-014: kontrola wywołującego i aktualnej roli w trzech RPC; ADR-015: jedna migracja
niestosowana w chmurze) wiadomością do orkiestratora „akceptuję plan N4”.
