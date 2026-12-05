# Plan: lodovato, cykl M4-n3-polityki-zapisu (N3: polityki zapisu klienta hurtowego, odbiorcy dostawy i raportów punktu)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `8b0db29` (zaakceptowana 2026-12-05 z propozycjami
odpowiedzi 1–5, założenia 6–13 bez zmian, `docs/decyzje.md`) oraz karty
`docs/00-intake/funkcje/W-09.md`–`W-14.md`; W-15 bez karty (kryteria W-15/K1–K6 w specyfikacji).
Wymagania przywołujemy numerami `W-NN`, kryteria kart jako `W-NN/Kn`. Zadania rozpisuje etap
`06-zadania` (`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (M1–M3, T1–T9),
`docs/cykle/M2-n1-funkcje-bez-autoryzacji/04-plan/plan.md` (M4, T10) i
`docs/cykle/M3-n2-dane-dla-kont-bez-roli/04-plan/plan.md` (M5, T11). Ten plan opisuje tylko zmianę;
architektura, środowiska, ADR-001–009 i „Stack (kontrakt)” obowiązują dalej. N3 to naprawy w trybie
wyjątku od Zasady M1 (ADR-005): wyłącznie pliki z „Zakresu autoryzacji” niżej.

Właściciel sprawdzi aplikację ręcznie lokalnie dopiero po wszystkich zleceniach poprawek (decyzja
2026-12-05), więc odbiór N3 nie ma scenariusza ręcznego: wszystkie scenariusze sprawdza CI.

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions). N3 zmienia wyłącznie warstwę bazy jedną nową migracją (3 × `alter policy`, 2 × `drop
policy`, funkcja triggera stanu, 2 strażników kolumn BEFORE UPDATE w schemacie `private`), testy pgTAP i
integracyjne oraz dokumentację. Frontend (`src/`), edge functions, seed, e2e i zależności się nie
zmieniają: ekrany już używają RPC i dozwolonych pól (mapy hooków w kartach W-09, W-12, W-13).

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Zapis ruchów magazynowych tylko przez role operacyjne | PostgREST `POST /rest/v1/inventory_moves` (sesja `authenticated`); w UI `/production`, `/warehouse`, `/logistics`, `/pos` (hooki `useBatches.ts`, `useInventory.ts`, `useLogistics.ts`, `useDeliveries.ts`, bez zmian) | brak designu: ekrany bez zmian (F-14–F-19, `docs/00-analiza/funkcje/`) | W-09 | M6 |
| Blokada ujemnego stanu niezależna od zapisującego i odporna na równoległe wydania | Trigger `block_negative_stock` na `inventory_moves` (każdy zapis ruchu wprost i przez RPC `safe_dispatch_move`, `submit_pos_inventory_v2`); w UI komunikat „Niewystarczający stan magazynowy” na ekranach wydań | nie dotyczy: komunikat jak dziś | W-10 | M6 |
| Pozycje zamówienia hurtowego tylko przez zamówienie | `POST /rest/v1/rpc/submit_b2b_order` (klient, `/b2b`), `POST /functions/v1/update-b2b-order` (zarząd, `/admin`); `POST /rest/v1/b2b_order_items` tylko zarząd | brak designu: ekrany bez zmian (F-25, F-09) | W-11 | M6 |
| Rezerwacje: klient tylko zwalnia | `PATCH /rest/v1/b2b_reservations` (krok 2 `useCancelB2BOrder`, `src/hooks/useB2B.ts`, lista zamówień `/b2b`, bez zmian); tworzenie przez `submit_b2b_order` | brak designu: ekran bez zmian (F-26) | W-12 | M6 |
| Odbiorca dostawy potwierdza tylko odbiór | `PATCH /rest/v1/delivery_points` (`useConfirmReceipt`: `/pos` kafelek „DOSTAWY”, `/b2b` zakładka „Dostawy”; kierowca: `useConfirmDelivery`, `useConfirmLogisticsDelivery`, bez zmian) | brak designu: ekrany bez zmian (F-23, F-17, F-18) | W-13 | M6 |
| Raporty punktu tylko dla własnego punktu | `POST`/`PATCH /rest/v1/pos_daily_reports` i `/rest/v1/pos_shortage_reports` (hooki `useSubmitDailyReport`, `useSubmitShortage` bez ekranu) | nie dotyczy: brak ekranu (F-24) | W-14 | M6 |
| Testy N3 jako regresja | `shctl db test --projekt lodovato` / job `baza` (`supabase/tests/`); `pnpm test:integracja` / job `integracja` (nowy test B-609); job `e2e` (wszystkie panele) | nie dotyczy | W-15 | M6 |

### Model danych

Jedna nowa migracja zgodna wstecz po `20261205122310` (ADR-012):

- `inventory_moves`: `alter policy "Operational roles can insert moves"` bez `b2b_client` (ADR-010 pkt 1);
  `create or replace public.check_negative_stock()` jako SECURITY DEFINER z `set search_path = ''` i
  `pg_advisory_xact_lock` per (partia, lokalizacja wydania) (ADR-011).
- `b2b_order_items`: `drop policy "Clients create order items"` (ADR-010 pkt 2).
- `b2b_reservations`: `drop policy "Clients create reservations"`; trigger BEFORE UPDATE
  `straz_rezerwacji_klienta` (`private.straz_rezerwacji_klienta()`): klient hurtowy bez roli
  zarządu/logistyki zmienia tylko `is_active` z `true` na `false` (ADR-010 pkt 3).
- `delivery_points`: trigger BEFORE UPDATE `straz_odbiorcy_dostawy`
  (`private.straz_odbiorcy_dostawy()`): kto nie jest kierowcą tej dostawy ani zarządem, zmienia tylko
  `recipient_confirmed` i `recipient_confirmed_at`; kierowca bez zmian (ADR-010 pkt 4).
- `pos_daily_reports`, `pos_shortage_reports`: `alter policy` z WITH CHECK „aktualna rola `pos_leader`
  i przypisanie do punktu albo zarząd”; USING i `is_pos_leader_for_location` bez zmian (ADR-010 pkt 5).

Bez nowych tabel i kolumn, bez zmian sygnatur funkcji `public`; istniejące migracje i seed bez zmian.
Zasada z M1 obowiązuje: migracje zgodne wstecz (expand/contract), dzisiejszy frontend wszystkich ról
działa na nowym schemacie.

### Integracje

Bez zmian i bez nowych usług.

### Bezpieczeństwo

- **Auth i RLS (ADR-010):** zapis każdej z pięciu tabel tylko dla ról, których ekrany go używają.
  Ograniczenia kolumn tam, gdzie kierowca/odbiorca i klient/logistyka dzielą rolę Postgres
  `authenticated`, robią strażnicy BEFORE UPDATE (SECURITY INVOKER, `set search_path = ''`, poza API w
  `private`), działający tylko dla `current_user = 'authenticated'`, więc RPC SECURITY DEFINER, trigger
  zwalniający rezerwacje i edge functions z `service_role` działają jak dziś. Raport punktu wymaga
  aktualnej roli `pos_leader` razem z przypisaniem (`has_role` i `is_pos_leader_for_location`) albo
  zarządu; funkcja przypisania bez zmian, więc inne polityki jej używające bez zmian.
- **Stan magazynu (ADR-011):** blokada ujemnego stanu liczy pełną ewidencję (SECURITY DEFINER, pusty
  `search_path`), a wydania tej samej partii z tej samej lokalizacji idą po kolei (blokada
  transakcyjna).
- **Dowody:** testy uprawnień pozytywne i negatywne każdej z 8 ról, konta bez roli i `anon` w
  `rls_macierz.sql` (stan po zmianie, tabela `luki` pusta, komórki ról zachowujących dostęp bez zmian),
  `rls_luki.sql` (B-102–B-106, B-109 bez `todo`, nowe asercje kolumn i odebranej roli),
  `rls_wlasnosc.sql`, `rpc_triggery.sql` (B-119: atrybuty funkcji, blokada w treści, 7 ról, polityka
  restrykcyjna SELECT w transakcji testu), nowy test integracyjny B-609; regresja e2e wszystkich paneli.
- **Dane osobowe:** bez nowego przetwarzania; komunikaty odmowy strażników bez danych osobowych; testy
  bez adresów poza `@example.test`.
- **Sekrety:** bez zmian; tylko klucze lokalnego Supabase z `supabase status` w jobach CI.

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD to
Lovable + stara baza Supabase Cloud bez dostępu agentów. N3 niczego nie wdraża i nie stosuje migracji w
chmurze (ADR-012 pkt 5, jak ADR-009).

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-009](adr/ADR-009-migracja-n2-zgodna-wstecz.md));
N3 korzysta z wyjątku od Zasady M1 z [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md),
zasady zdejmowania oznaczeń z [ADR-003](adr/ADR-003-testy-stanu-obecnego-i-uprawnien.md) i schematu
`private` z [ADR-007](adr/ADR-007-ma-role-w-politykach-i-rpc-n2.md). Nowe:

- [ADR-010](adr/ADR-010-polityki-zapisu-n3.md): zawężone polityki zapisu (ruchy, pozycje, rezerwacje,
  raporty punktu) i strażnicy kolumn BEFORE UPDATE odbiorcy dostawy i rezerwacji klienta zależni od
  `current_user` i kierowcy dostawy; wiersz bez zmian w macierzy zostaje „tak” (obszar Auth i RLS).
- [ADR-011](adr/ADR-011-funkcja-stanu-i-serializacja-wydan.md): `check_negative_stock` SECURITY DEFINER
  z pustym `search_path` i `pg_advisory_xact_lock` per (partia, lokalizacja); dowód B-119 polityką
  restrykcyjną w transakcji testu, B-609 testem integracyjnym i asercją katalogu (obszar Auth i RLS).
- [ADR-012](adr/ADR-012-migracja-n3-zgodna-wstecz.md): jedna migracja zgodna wstecz, niestosowana w
  chmurze; `katalog.sql` zmieniany tylko dla obiektów N3 (obszar Migracje).

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N1 to M4, N2 to M5, więc N3 to kamień M6. Szkielet istnieje
z cyklu M1 (`T1`), więc nie ma kamienia szkieletu. M6 to jeden pionowy przekrój ścieżki „każda rola
zapisuje tylko to, czego używają jej ekrany, a ekrany wszystkich ról działają jak dziś”: migracja, testy
uprawnień od API, test współbieżności, regresja e2e od paneli ról, karty stanu obecnego i dokumentacja
wydania N3.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M6 | Polityki zapisu ról | Nowa migracja (ADR-010–012); B-102, B-103, B-104, B-105, B-106, B-109, B-119 (pgTAP) jako zwykłe zielone testy regresji i nowy test współbieżności B-609 (integracja); `rls_macierz.sql` opisuje stan po zmianie, tabela `luki` pusta, komórki ról zachowujących dostęp bez zmian; `katalog.sql` zmieniony tylko dla obiektów N3; karty F-23, F-24, F-25, F-26 z „Było → ma być”; dokumentacja wydania N3; CI zielone (`lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks`) | W-09, W-10, W-11, W-12, W-13, W-14, W-15 | Plan zaakceptowany przez właściciela |

Poza zakresem kamienia: typy ruchów per rola i lokalizacja oraz macierz uprawnień admina (odpowiedź 1);
przepływ potwierdzenia odbioru, B-502 i B-614 (N6 po W-T31); zmiany zamówienia przez klienta i
uprawnienia logistyki do zamówień (N5); `update-b2b-order` i transakcje operacji wieloetapowych (B-615,
N7); RPC SECURITY DEFINER bez kontroli roli, w tym `safe_dispatch_move` (N4); stosowanie migracji w
chmurze i publikacja w Lovable; zmiany `src/`, ekranów, e2e, edge functions, seeda i zależności.

Zarys zadań dla etapu `06-zadania`: jedno grube zadanie `T12` (ID dalej od `T11` z cyklu N2),
`milestone: M6 Polityki zapisu ról`, `typ: bug`, `kategoria: bezpieczenstwo`, `stack: [supabase]`,
`db_migracja: true`. Jedno zadanie, bo W-09–W-15 zmieniają tę samą migrację i te same pliki testów
(`rls_macierz.sql`, `rls_luki.sql`, `katalog.sql`); podział dałby konflikty. Jest też ostatnim zadaniem,
więc zawiera dokumentację wydania N3 (`docs/wydanie/techniczna/wydanie-N3.md`,
`docs/wydanie/produktowa/N3.md`). Raport zadania nazwany numerem issue (`docs/07-realizacja/T-NR.md`).
Kryteria (w zadaniu zgrupowane do 6 punktów, każdy z identyfikatorami): W-09/K1–K4, W-10/K1–K4,
W-11/K1–K4, W-12/K1–K5, W-13/K1–K5, W-14/K1–K6, W-15/K1–K6, `supabase db reset` od zera i zgodność
wstecz. Wszystkie kryteria są sprawdzalne testem albo komendą w CI („Kryteria do potwierdzenia”: brak).

## Zadania właściciela

N3 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”). Poza decyzjami nie ma zadań właściciela.

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-010, ADR-011, ADR-012) | `06-zadania` | Wiadomość do orkiestratora |
| Nie zatwierdzać w Lovable zastosowania migracji N3 w bazie, jeśli Lovable je zaproponuje | do zlecenia nowej bazy produkcyjnej | ADR-012 pkt 5; zastosowanie wymaga osobnej decyzji |
| Odbiór N3 na wynikach CI, raporcie zadania i dokumentacji wydania | zamknięciem zlecenia | Scenariusze O-1–O-8; bez sprawdzenia ręcznego (decyzja 2026-12-05) |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N3 (ADR-002); N3 nie ma stagingu ani wdrożenia |
| Publikacja w Lovable | po decyzji właściciela | Poza N3; agent nie publikuje |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Stara baza w chmurze zachowuje luki N3 | Klient hurtowy i odbiorcy mogą dalej omijać ekrany w obecnej produkcji | Przyjęte przez właściciela 2026-12-05; naprawa przez zlecenie nowej bazy produkcyjnej | właściciel |
| Lovable po synchronizacji proponuje zastosowanie migracji N3 w bazie w chmurze | Zmiana starej bazy bez decyzji | ADR-012 pkt 5; zadanie właściciela „nie zatwierdzać”; migracja zgodna wstecz | właściciel |
| Strażnik dostaw blokuje kierowcę albo przebieg systemowy | F-17/F-18 czerwone, kierowca nie oznacza dostawy | ADR-010 pkt 4: wyjątek dla kierowcy tej dostawy, zarządu i `current_user` innego niż `authenticated`; `rls_luki.sql` kierowca „tak”; e2e F-17, F-18 zielone, B-502 `test.fail()` bez zmian | worker `T12` |
| Krok 2 anulowania (`is_active = false`) kończy się błędem po zwolnieniu przez trigger statusu | Klient widzi błąd przy anulowaniu (F-26) | ADR-010 pkt 3: wiersz bez zmian przechodzi; asercja B-105 obu kroków anulowania; e2e F-26 zielone | worker `T12` |
| Strażnik rezerwacji blokuje trigger zwalniający, `submit_b2b_order` albo `update-b2b-order` | Rezerwacje nie zwalniają się albo zamówienie nie powstaje | ADR-010 pkt 3: strażnik tylko dla `current_user = 'authenticated'`; `rpc_b2b.sql`, `b2b-wspolbieznosc.test.ts`, `edge-update-b2b-order.test.ts`, e2e F-25/F-26 zielone | worker `T12` |
| Odebranie roli `pos_leader` w teście wpływa na inne asercje | Fałszywe porażki | Zmiana `user_roles` w podtransakcji testu i przywrócenie (W-14/K5, K6) | worker `T12` |
| Advisory lock powoduje zakleszczenie przy transakcji z kilkoma wydaniami w różnej kolejności | Błąd „deadlock detected” w rzadkiej operacji | ADR-011 „Konsekwencje”; Postgres przerywa jedną transakcję; `rpc_pos_inventory.sql` i `rpc_safe_dispatch_move.sql` zielone; porządek operacji w N7 | worker `T12`, orkiestrator (N7) |
| Test współbieżności B-609 przechodzi przypadkiem bez blokady | Fałszywe poczucie naprawy | ADR-011 pkt 4: deterministyczna asercja `pg_advisory_xact_lock` w treści funkcji i test widoczności; ≥5 powtórzeń w teście integracyjnym | worker `T12`, reviewer |
| `db advisors` zgłasza nowe ostrzeżenie dla SECURITY DEFINER `check_negative_stock` | W-15/K5 czerwone | ADR-011: bez odbierania grantów (W-10/K2); eskalacja pytania z propozycją przyjęcia ostrzeżenia jako znanego | worker `T12`, właściciel |
| Sumy md5 w `katalog.sql` zaktualizowane „na ślepo” | Test katalogu przestaje pilnować niezamierzonych zmian | ADR-012 pkt 3: suma reszty bez zmian, osobne sumy tylko obiektów N3, lista polityk traci dokładnie 2 nazwy | worker `T12`, reviewer |
| Zdjęcie oznaczeń innych błędów (B-502, B-114, B-117, B-120) | Utrata dowodów N4–N7 | W-15/K4; review diffu oznaczeń | worker `T12`, reviewer |
| Przyszła migracja z Lovable przywraca szersze polityki | Powrót luk N3 | Testy B-102–B-109, B-119 w jobie `baza` czerwienią CI | orkiestrator |

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego: scenariusze sprawdza CI na PR `T12` (joby `baza`, `integracja`,
`e2e`, `gitleaks`) i QA kamienia M6; właściciel odbiera na wynikach CI, raporcie zadania i dokumentacji
wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Klient hurtowy nie zapisuje ruchów, role operacyjne jak dziś | Job `baza`: B-102 w `rls_luki.sql`, INSERT `inventory_moves` w `rls_macierz.sql`; job `e2e`: F-14–F-19, F-23, F-26 | Odmowa dla `b2b_client`, `bez_roli`, `anon`; „tak” dla 7 ról; e2e paneli zielone | W-09/K1–K4 | M6 |
| O-2 | Blokada stanu dla każdej roli i niezależna od widoczności | Job `baza`: `rpc_triggery.sql` (B-119: katalog, 7 ról × 9999 szt., polityka restrykcyjna SELECT, wywołanie wprost); job `e2e`: F-15/K3, F-17 | `P0001` „Niewystarczający stan magazynowy” dla każdej roli i przy zerowej widoczności; funkcja SECURITY DEFINER z pustym `search_path`; wydanie 1 szt. `ok:1` | W-10/K1, K2, K4 | M6 |
| O-3 | Równoległe wydania tej samej partii | Job `integracja`: test z B-609 w nazwie, ≥5 powtórzeń | W każdym powtórzeniu jedno wydanie przechodzi, drugie dostaje „Niewystarczający stan magazynowy”, suma = 0 | W-10/K3, W-15/K3 | M6 |
| O-4 | Pozycje zamówienia tylko przez zamówienie | Job `baza`: B-103, B-104, INSERT `b2b_order_items` w macierzy, `rpc_b2b.sql`; job `integracja`: `edge-update-b2b-order.test.ts`; job `e2e`: F-25 | Klient: odmowa wprost; składanie z ceną smaku jak dziś; zarząd edytuje jak dziś | W-11/K1–K4 | M6 |
| O-5 | Klient tylko zwalnia rezerwacje | Job `baza`: B-105 (ilość, wznowienie, anulowanie w dwóch krokach), `rls_wlasnosc.sql` (INSERT „nie”), komórki `admin`/`ceo`/`logistics`; job `e2e`: F-26 | Ilość bez zmian, wznowienie odrzucone, INSERT odrzucony; anulowanie bez błędu i rezerwacje nieaktywne; zarząd i logistyka jak dziś | W-12/K1–K5 | M6 |
| O-6 | Odbiorca dostawy zmienia tylko potwierdzenie | Job `baza`: B-106 (`driver_id`, `signature_data`, `status`, `location_id`, `address`), asercje F-23 odbiorców i kierowcy; job `e2e`: F-23 (B-502 `test.fail()` bez zmian), F-17, F-18 | Odmowa i wiersz bez zmian; potwierdzenie odbiorcy i dostarczenie przez kierowcę jak dziś | W-13/K1–K5 | M6 |
| O-7 | Raporty punktu tylko dla własnego punktu i z aktualną rolą | Job `baza`: B-109 (cudzy punkt, przeniesienie, odebrana rola: INSERT i UPDATE, przywrócona rola), INSERT raportów w macierzy, `rls_wlasnosc.sql` | „Tak” tylko `admin`, `ceo` i `pos_leader` swojego punktu; odmowa po odebraniu roli; „tak” po przywróceniu | W-14/K1–K6 | M6 |
| O-8 | Luki N3 pilnowane przez CI | `grep` oznaczeń w `supabase/tests/` i `tests/integracja/`; tabela `luki`; `katalog.sql`; pełny przebieg CI na PR `T12`; log advisors; karty F-23–F-26 | Brak `todo` z B-102–B-106, B-109, B-119; `luki` pusta; oznaczenia innych błędów bez zmian; joby `lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks` zielone; advisors bez nowych ostrzeżeń; karty z „Było → ma być” | W-15/K1–K6 | M6 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M6 cyklu `M4-n3-polityki-zapisu` (zadanie `T12` i QA kamienia).
- Zakres: W-09–W-15 w granicy ADR-005, ADR-010, ADR-011 i ADR-012. Zmiany wyłącznie w: jednej nowej
  migracji `supabase/migrations/<znacznik>_n3_polityki_zapisu.sql`; `supabase/tests/` (`rls_macierz.sql`,
  `rls_luki.sql`, `rls_wlasnosc.sql`, `rpc_triggery.sql`, `katalog.sql`); nowym teście
  `tests/integracja/<nazwa>-B-609.test.ts` (fikstury w `tests/integracja/fikstury/` tylko przez
  dopisanie nowych funkcji pomocniczych, bez zmiany istniejących); kartach
  `docs/00-analiza/funkcje/F-23.md`, `F-24.md`, `F-25.md`, `F-26.md`; dokumentacji wydania N3
  (`docs/wydanie/techniczna/wydanie-N3.md`, `docs/wydanie/produktowa/N3.md`) i raporcie zadania
  `docs/07-realizacja/T-NR.md`. Zdejmowane oznaczenia: tylko B-102, B-103, B-104, B-105, B-106, B-109,
  B-119. Dostępy: lokalny Supabase (`shctl db`) i runnery GitHuba (CI z lokalnym Supabase w Dockerze).
  Płatne usługi: tylko minuty GitHub Actions z limitu konta.
- `src/`, `e2e/`: zmiana nie jest potrzebna i nie jest objęta zakresem. Gdyby czerwony test pokazał, że
  ekran wykonuje odrzucany zapis, worker eskaluje zamiast zmieniać.
- Do kiedy: do odbioru zlecenia N3 przez właściciela.
- Wymaga nowej decyzji właściciela: jakikolwiek dostęp do bazy w chmurze i zastosowanie w niej migracji;
  publikacja albo zmiany w Lovable; zmiana `src/`, `e2e/`, edge functions, seeda, zależności, istniejących
  migracji i funkcji `is_pos_leader_for_location`; typy ruchów per rola; zmiany przepływu potwierdzenia
  odbioru (B-502, N6); naprawy innych `B-NNN` (N4–N11); odebranie grantów `check_negative_stock`.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-05T16:57Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 50 GB, `porty.md` jest, kopia Obsidian lodovato czysta i aktualna. Uwaga bez
wpływu na plan: repo `sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e działają tylko
w CI (jak w N1 i N2); job `e2e` uruchomi się, bo zmiana `supabase/migrations/` nie pasuje do wzorców
`WZORCE_BEZ_E2E` w `ci.yml`, a job `baza` pasuje do `WZORCE_BAZA`.

## Następny krok

Właściciel akceptuje plan (ADR-010: zawężone polityki i strażnicy kolumn; ADR-011: funkcja stanu
SECURITY DEFINER z blokadą wydań; ADR-012: jedna migracja niestosowana w chmurze) wiadomością do
orkiestratora „akceptuję plan N3”.
