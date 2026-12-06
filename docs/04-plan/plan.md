# Plan: lodovato, cykl M7-n6-dostawy (N6: dostawy i potwierdzanie odbioru)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `2a95ac4` (zaakceptowana 2026-12-06 z propozycjami
odpowiedzi 1–7, założenia 8–15 bez zmian, `docs/decyzje.md`) oraz karty
`docs/00-intake/funkcje/W-28.md`–`W-32.md`; W-33 bez karty (kryteria W-33/K1–K8 w specyfikacji).
Wymagania przywołujemy numerami `W-NN`, kryteria kart jako `W-NN/Kn`. Zadania rozpisuje etap
`06-zadania` (`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (M1–M3, T1–T9),
`docs/cykle/M2-n1-funkcje-bez-autoryzacji/04-plan/plan.md` (M4, T10),
`docs/cykle/M3-n2-dane-dla-kont-bez-roli/04-plan/plan.md` (M5, T11),
`docs/cykle/M4-n3-polityki-zapisu/04-plan/plan.md` (M6, T12),
`docs/cykle/M5-n4-rpc-i-granty/04-plan/plan.md` (M7, T13) i
`docs/cykle/M6-n5-logistyka-b2b/04-plan/plan.md` (M8, T14). Ten plan opisuje tylko zmianę;
architektura, środowiska, ADR-001–018 i „Stack (kontrakt)” obowiązują dalej. N6 to naprawy w trybie
wyjątku od Zasady M1 (ADR-005): wyłącznie pliki z „Zakresu autoryzacji” niżej.

W odróżnieniu od N1–N5 zlecenie zmienia też ekran (cztery pliki `src/`, decyzja właściciela z
akceptacji specyfikacji, pytanie 2), więc każda zmiana ma działać na starej i nowej bazie. Rozszerza
uprawnienia odbiorców (`pos_leader`, `b2b_client`) i zawęża potwierdzanie odbioru, więc dowodem jest
para testów: pozytywny dla nowej reguły i negatywne dla wszystkiego obok niej. Scenariusze odbioru N6
sprawdza CI (decyzja 2026-12-05).

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions). N6 zmienia warstwę bazy jedną nową migracją (CHECK stanów punktu trasy, 2 polityki `to
authenticated`, 3 nowe funkcje w `private`, 2 nowe triggery BEFORE UPDATE, rozszerzenie strażnika N5)
oraz cztery pliki ekranu: dwa hooki dostawy (bez potwierdzania odbioru za odbiorcę, sprawdzanie
błędów), hook listy i potwierdzenia odbioru (stan `partial`, sprawdzanie błędów, bez zgadywania zamówienia przy
braku `order_id`) i zapytanie o punkt
klienta hurtowego. Edge functions, seed, zależności, typy Supabase i istniejące migracje się nie
zmieniają; ekran nie woła nowych obiektów bazy (ADR-021).

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Dostawa z auta logistyka: pełna, częściowa, nieudana | `/logistics` (`ProtectedRoute`: `logistics`, `driver`, `admin`, `ceo`) → zakładka „Auto” (`LogisticsVehicle.tsx`, `DeliveryExecution`) → `useConfirmLogisticsDelivery` (`src/hooks/useLogistics.ts`); API `PATCH /rest/v1/delivery_points`, `POST /rest/v1/inventory_moves`, `PATCH /rest/v1/b2b_orders`, `pos_requests` | brak designu: ekran i teksty bez zmian (F-17, `docs/00-analiza/funkcje/F-17.md`) | W-28, W-29, W-32 | M9 |
| Dostawa kierowcy | `/logistics` → „Moja Trasa” (`LogisticsDriverRoute.tsx`) i `/driver` (`DriverDashboard.tsx`) → `useConfirmDelivery` (`src/hooks/useDeliveries.ts`); API jak wyżej | brak designu: ekrany bez zmian (F-18) | W-29, W-32 | M9 |
| Lista „Dostawy do potwierdzenia” punktu i potwierdzenie odbioru | `/pos` → kafelek „DOSTAWY” (licznik „N do potwierdzenia”) → lista → „Potwierdź odbiór” (`useIncomingDeliveries`, `useConfirmReceipt` w `src/hooks/useIncomingDeliveries.ts`); API `GET`/`PATCH /rest/v1/delivery_points`, `GET /rest/v1/transfer_orders`, `PATCH /rest/v1/pos_requests` | brak designu: ekran bez zmian (F-23) | W-29, W-30, W-32 | M9 |
| Zakładka „Dostawy” klienta hurtowego | `/b2b` → zakładka `deliveries` („Dostawy”) → `useB2BLocation` (`src/pages/B2BDashboard.tsx`) → `B2BIncomingDeliveries` (`src/components/b2b/IncomingDeliveries.tsx`, bez zmian) → `useConfirmReceipt`; API `GET /rest/v1/pos_locations`, `PATCH /rest/v1/b2b_orders` | brak designu: ekran bez zmian (F-23, część klienta) | W-29, W-30, W-31, W-32 | M9 |
| Testy N6 jako regresja | `shctl db test --projekt lodovato` / job `baza` (`supabase/tests/`); job `test` (Vitest jednostkowy); job `e2e` (`e2e/operacje/F-17-…`, `F-18-…`, `e2e/pos-b2b/F-23-…` i wszystkie panele); job `integracja` (regresja) | nie dotyczy | W-33 | M9 |

### Model danych

Jedna nowa migracja zgodna wstecz po `20261205232732` (ADR-021), bez nowych tabel i kolumn:

- CHECK `delivery_points.status in ('pending','delivered','partial','failed')` zamiast
  `('pending','delivered')` (ADR-019 pkt 1; poszerzenie, istniejące wiersze go spełniają).
- `private.straz_potwierdzenia_odbioru()` (SECURITY INVOKER) i trigger BEFORE UPDATE na
  `delivery_points` (ADR-019 pkt 2): kierowca punktu nie zmienia potwierdzenia (wartości pominięte bez
  błędu), odbiorca nie cofa potwierdzenia (`42501`), zarząd jak dziś.
- `private.zamowienia_odbiorcy(text)` (SECURITY DEFINER, `stable`, `search_path = ''`): zbiór
  zapotrzebowań (`'pos'`) albo zamówień (`'b2b'`) powiązanych przez `transfer_orders.order_id` z
  dostawą `delivered`/`partial` do lokalizacji wołającego (ADR-020 pkt 1).
- 2 polityki UPDATE `to authenticated` (ADR-020 pkt 2):

  | Tabela | Operacja | Rola | Warunek (USING i WITH CHECK) |
  |---|---|---|---|
  | `pos_requests` | UPDATE | `pos_leader` | aktualna rola, kierownik lokalizacji, `id` w `zamowienia_odbiorcy('pos')`; przejście: strażnik |
  | `b2b_orders` | UPDATE | `b2b_client` | aktualna rola, `client_id = auth.uid()`, `id` w `zamowienia_odbiorcy('b2b')`; przejście: strażnik |

- `private.straz_zapotrzebowan_punktu()` (SECURITY INVOKER) i trigger BEFORE UPDATE na `pos_requests`
  (ADR-020 pkt 3): poza zarządem i logistyką tylko kolumna `status`, tylko `in_route → delivered`
  powiązanego zapotrzebowania (albo ten sam stan).
- `private.straz_zamowien_b2b()` (N5, `create or replace`, ta sama sygnatura): dodatkowe przejście
  klienta `in_route → delivered` powiązanego zamówienia (ADR-020 pkt 4).

Istniejące polityki (nazwy, role, wyrażenia), funkcje `public`, triggery, seed i typy Supabase bez
zmian. Zasada z M1 obowiązuje: migracje zgodne wstecz (expand/contract); dzisiejszy frontend wszystkich
ról działa na nowym schemacie, a nowy frontend na starej bazie (macierz zgodności, ADR-021 pkt 3).

### Integracje

Bez zmian i bez nowych usług. Edge function `update-b2b-order` działa jako `service_role` (strażnicy
jej nie dotyczą); `submit_b2b_order`, `check_negative_stock` i triggery rezerwacji jak dziś.

### Bezpieczeństwo

- **Zasada najmniejszych uprawnień:** odbiorca dostaje jedno przejście stanu (`in_route → delivered`)
  tylko dla zapotrzebowania albo zamówienia powiązanego wprost z dostarczoną dostawą do swojego punktu;
  bez innych kolumn, bez dopasowania zgadywanego (W-30 Z2). Ponieważ baza sprawdza powiązanie z
  dowolną dostarczoną dostawą lokalizacji, ekran nie zgaduje wiersza: `useConfirmReceipt` traci ścieżkę
  zapasową bez `order_id` i przy jego braku zapisuje tylko potwierdzenie odbioru (ADR-021 pkt 2). Warunki według aktualnej roli (`has_role`
  w chwili zapytania), w postaci `(select …)` (initplan).
- **Uprawnienia ról po zmianie:**
  - `pos_leader`: potwierdza odbiór dostawy do swojego punktu (`false → true`, bez cofania); domyka
    powiązane zapotrzebowanie `in_route → delivered`.
  - `b2b_client`: jak kierownik dla swojego punktu `b2b`/`b2b_virtual` i własnego zamówienia;
    anulowanie złożonego zamówienia jak po N5.
  - `driver`, `logistics` jako kierowca punktu: zapis dostawy (stan, data, podpis, ruchy, stan
    zamówienia jak po N5), bez potwierdzania odbioru (pominięte bez błędu); `logistics` zmienia
    zapotrzebowania jak dziś.
  - `warehouse`: jak po N3 (tylko kolumny potwierdzenia punktu), bez cofania potwierdzenia.
  - `admin`, `ceo`, `service_role`, `submit_b2b_order`, triggery: jak dziś (zarząd cofa potwierdzenie).
  - `production_manager`, konto bez roli: jak dziś (pusty wynik albo odmowa; nowe polityki wymagają
    aktualnej roli); `anon` jak po N4 (brak dostępu).
- **Wyjątek w W-30/K4 (rejestr 2026-12-06):** złożone zamówienie klienta (`submitted`, dawne `pending`)
  jest widoczne do zapisu przez „Clients update submitted orders” (ADR-017), więc zapis `delivered`
  albo innej kolumny daje błąd strażnika `42501` i wiersz bez zmian, a nie 0 zmienionych wierszy.
  Pełna tabela odpowiedzi: ADR-020 pkt 5.
- **Konto kierowcy będące odbiorcą** nie potwierdza własnej dostawy (reguła kierowcy ma
  pierwszeństwo, ADR-019 pkt 3; pytanie 2).
- **Ekran:** bez nowych obiektów bazy, tras, tekstów i danych; błędy zapisu pokazuje istniejącymi
  komunikatami (W-32), bez danych osobowych w logach. Klucz `anon` w kliencie jak dziś.
- **Dane osobowe:** bez nowego dostępu (podpis, nazwa i adres punktu jak dziś; odbiorca widzi tylko
  swoje dostawy). Komunikaty strażników bez identyfikatorów. Repo publiczne: w testach tylko fikstury
  z seeda, bez haseł, PIN-ów i adresów e-mail kont testowych w dokumentach.
- **Dowody:** `supabase/tests/rls_dostawy_odbior.sql` (nowy: testy pozytywne i negatywne każdej
  reguły dla odbiorców, kierowcy, logistyki, magazynu, zarządu, konta z odebraną rolą i
  `service_role`), `rls_macierz.sql`, `katalog.sql`; testy jednostkowe hooków (W-32); e2e F-17, F-18,
  F-23 i regresja wszystkich paneli; `rls_logistyka_b2b.sql`, `rpc_b2b.sql`, testy integracyjne.
- **Sekrety:** bez zmian; tylko klucze lokalnego Supabase z `supabase status` w jobach CI.

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD to
Lovable + stara baza Supabase Cloud bez dostępu agentów. N6 niczego nie wdraża i nie stosuje migracji w
chmurze (ADR-021 pkt 6). Zmiana `src/` trafi do edytora Lovable przez synchronizację GitHuba;
publikacja tylko decyzją właściciela.

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-018](adr/ADR-018-migracja-n5-zgodna-wstecz.md));
N6 korzysta z wyjątku od Zasady M1 z [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md),
zasady zdejmowania oznaczeń z [ADR-003](adr/ADR-003-testy-stanu-obecnego-i-uprawnien.md), schematu
`private` i wzorca `(select …)` z [ADR-007](adr/ADR-007-ma-role-w-politykach-i-rpc-n2.md), wzorca
strażnika z [ADR-010](adr/ADR-010-polityki-zapisu-n3.md), polityk `to authenticated` z
[ADR-013](adr/ADR-013-granty-funkcji-security-definer-n4.md) oraz funkcji zbioru i strażnika
zamówień z [ADR-016](adr/ADR-016-uprawnienia-logistyki-zamowienia-i-trasy-n5.md) i
[ADR-017](adr/ADR-017-straznik-zamowien-b2b-n5.md). Nowe:

- [ADR-019](adr/ADR-019-dwuetapowe-potwierdzenie-odbioru-n6.md): stany punktu trasy `partial` i
  `failed`, strażnik potwierdzenia odbioru (kierowca pomijany bez błędu, odbiorca bez cofania), konto
  kierowcy będące odbiorcą (obszar Auth i RLS).
- [ADR-020](adr/ADR-020-odbiorca-domyka-zapotrzebowanie-i-zamowienie-n6.md): funkcja
  `zamowienia_odbiorcy`, 2 polityki odbiorców, strażnik zapotrzebowań, rozszerzenie strażnika N5,
  tabela odpowiedzi z wyjątkiem złożonego zamówienia klienta (obszar Auth i RLS).
- [ADR-021](adr/ADR-021-migracja-i-ekrany-n6-zgodne-wstecz.md): jedna migracja zgodna wstecz,
  niestosowana w chmurze; cztery pliki ekranu bez nowych obiektów bazy; macierz zgodności „stary/nowy
  ekran × stara/nowa baza”; `katalog.sql` tylko dla obiektów N6; cofnięcie (obszar Migracje).

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N5 to M8, więc N6 to kamień M9. Szkielet istnieje z cyklu
M1 (`T1`), więc nie ma kamienia szkieletu. M9 to jeden pionowy przekrój ścieżki „logistyk albo
kierowca zapisuje dostawę (pełną, częściową, nieudaną) bez potwierdzania odbioru, kierownik punktu
albo klient hurtowy widzi dostawę na swojej liście, potwierdza odbiór i domyka zapotrzebowanie albo
zamówienie, a błędy zapisu są widoczne”: migracja, cztery pliki ekranu, testy uprawnień od API
(pgTAP), testy jednostkowe hooków, e2e od paneli `/logistics`, `/driver`, `/pos` i `/b2b`, karty stanu
obecnego i dokumentacja wydania N6.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M9 | Dostawy i potwierdzanie odbioru | Nowa migracja (ADR-019–021); zmiany `useDeliveries.ts`, `useLogistics.ts`, `useIncomingDeliveries.ts`, `B2BDashboard.tsx`; e2e F-17/K2, F-17/K3, „F-23/K1 B-502”, „F-23/K2 B-503”, „F-23/K2 B-504”, „F-23/K2 B-505” bez `test.fail()`, test „F-23/K1” stanu faktycznego zastąpiony; `rls_dostawy_odbior.sql` z testami pozytywnymi i negatywnymi W-28–W-30; testy jednostkowe W-32 (B-614); `rls_macierz.sql` zmieniony tylko w dwóch komórkach; `katalog.sql` tylko dla obiektów N6; karty F-17, F-18, F-23 z „Było → ma być”; dokumentacja wydania N6 z macierzą zgodności; CI zielone (`lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks`) | W-28, W-29, W-30, W-31, W-32, W-33 | Plan zaakceptowany przez właściciela |

Poza zakresem kamienia: przeniesienie towaru dopiero po potwierdzeniu odbiorcy (wariant B), rozbieżności,
reklamacje, terminy i przypomnienia; stan „dostarczone częściowo” zamówienia i zapotrzebowania;
wspólny zapis dostawy w jednej transakcji, sprawdzanie liczby zmienionych wierszy (B-614 reszta,
B-611–B-613: N7 albo nowa baza produkcyjna); podpis przy dostawie (W-T30), częściowa dostawa w
„Moja Trasa”; data „dziś” w czasie polskim (B-602, N8); sprawdzanie roli odbiorcy przy potwierdzeniu
(macierz uprawnień); stosowanie migracji w chmurze, publikacja w Lovable, zmiany `src/` poza czterema
plikami, edge functions, seeda i zależności.

Zarys zadań dla etapu `06-zadania`: jedno grube zadanie `T15` (ID dalej od `T14` z cyklu N5),
`milestone: M9 Dostawy i potwierdzanie odbioru`, `typ: bug`, `kategoria: bezpieczenstwo`, `stack:
[supabase, react]`, `db_migracja: true`. Jedno zadanie, bo e2e B-502–B-505 zależą jednocześnie od
migracji i zmian ekranu, a W-28–W-33 zmieniają te same pliki testów (`rls_macierz.sql`, `katalog.sql`,
`F-23-potwierdzanie-odbioru-dostaw.spec.ts`); podział dałby czerwone testy pośrednie i konflikty. Jest
też ostatnim zadaniem, więc zawiera dokumentację wydania N6 (`docs/wydanie/techniczna/wydanie-N6.md`,
`docs/wydanie/produktowa/N6.md`). Raport zadania nazwany numerem issue (`docs/07-realizacja/T-NR.md`).
Kryteria (w zadaniu zgrupowane do 6 punktów, każdy z identyfikatorami): W-28/K1–K4, W-29/K1–K6,
W-30/K1–K5 (z wyjątkiem z ADR-020 pkt 5) i test regresji W-30 Z2 (potwierdzenie dostawy bez
`order_id` nie zmienia otwartego zapotrzebowania ani zamówienia innej dostawy, ADR-021 pkt 2), W-31/K1–K3, W-32/K1–K3, W-33/K1–K8, `supabase db reset` od
zera i zgodność wstecz (macierz ADR-021 pkt 3). Wszystkie kryteria są sprawdzalne testem, komendą w CI
albo review diffu („Kryteria do potwierdzenia”: brak).

## Zadania właściciela

N6 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”). Poza decyzjami nie ma zadań właściciela.

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-019, ADR-020, ADR-021) i odpowiedź na pytania 1–2 niżej | `06-zadania` | Wiadomość do orkiestratora; bez odpowiedzi obowiązują propozycje |
| Nie zatwierdzać w Lovable zastosowania migracji N6 w bazie, jeśli Lovable je zaproponuje | do zlecenia nowej bazy produkcyjnej | ADR-021 pkt 6 |
| Nie publikować w Lovable bez osobnej decyzji; przy decyzji uwzględnić wiersz „Nowy ekran × Stara baza” macierzy zgodności | po odbiorze N6 | Dokumentacja wydania N6 opisuje skutki publikacji |
| Odbiór N6 na wynikach CI, raporcie zadania i dokumentacji wydania | zamknięciem zlecenia | Scenariusze O-1–O-8; bez sprawdzenia ręcznego (decyzja 2026-12-05) |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N6 (ADR-002); N6 nie ma stagingu ani wdrożenia |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Stara baza w chmurze bez N6 | Częściowa dostawa i domykanie zamówień przez odbiorcę nie działają w produkcji | Przyjęte przez właściciela (specyfikacja, „Ryzyko przyjęte”); naprawa przez zlecenie nowej bazy produkcyjnej | właściciel |
| Lovable po synchronizacji proponuje zastosowanie migracji N6 w bazie w chmurze | Zmiana starej bazy bez decyzji | ADR-021 pkt 6; zadanie właściciela „nie zatwierdzać” | właściciel |
| Nowy ekran opublikowany na starej bazie daje fałszywe błędy | Logistyk, kierowca albo odbiorca widzi błąd mimo poprawnego zapisu | Ekran sprawdza tylko `error`, nie liczbę wierszy (ADR-021 pkt 2, D); W-32/K3 test jednostkowy „0 wierszy bez błędu = sukces”; macierz zgodności | worker `T15`, reviewer |
| Stary ekran na nowej bazie dostaje błąd przy dostawie | Kierowca nie zapisze dostawy po migracji | Potwierdzenie kierowcy pomijane bez błędu (ADR-019 pkt 2.3, opcja B odrzucona); W-29/K5 pgTAP dla `driver` i `logistics` | worker `T15`, reviewer |
| Strażnicy zbyt szerocy | Zarząd, logistyka, magazyn, `update-b2b-order`, anulowanie klienta albo dostawa kierowcy przestają działać | `current_user`, wyjątki zarządu i logistyki (ADR-019, ADR-020); W-30/K5; `rls_logistyka_b2b.sql`, `rpc_b2b.sql`, `edge-update-b2b-order.test.ts`; e2e F-16, F-17, F-18, F-26, panel admina | worker `T15`, reviewer |
| Polityki odbiorców zbyt szerokie | Odbiorca zmienia cudze albo niepowiązane zamówienie lub inne przejście | Funkcja zbioru z `order_id`, stanem dostawy i lokalizacją; testy negatywne W-30/K3, K4 (z wyjątkiem `submitted`), konto z odebraną rolą; macierz bez zmian poza dwiema komórkami | worker `T15`, reviewer |
| Ścieżka zapasowa `useConfirmReceipt` zgaduje zamówienie przy dostawie bez `order_id` | Potwierdzenie starej dostawy domyka zapotrzebowanie albo zamówienie innej, dostarczonej dostawy (polityka N6 dopuszcza zapis) | Ścieżka zapasowa usunięta (ADR-021 pkt 2, opcja E); test regresji z dwiema dostawami (O-5) | worker `T15`, reviewer |
| Zmiana strażnika N5 (`create or replace`) psuje przejścia N5 | Logistyka, kierowca albo klient tracą przejścia z N5 | ADR-020 pkt 4: tylko dodatkowy warunek; `rls_logistyka_b2b.sql` bez zmian i zielony; treść N5 wskazana w komentarzu do cofnięcia | worker `T15`, reviewer |
| Sprawdzanie błędów w hookach zmienia przebieg ekranu | Błąd po pierwszym zapisie zostawia dostawę częściowo zapisaną (jak dziś), ale teraz z komunikatem | Przyjęte (pytanie 4, B-614 częściowo); kolejność zapisów bez zmian; odświeżenie list także po błędzie; dokumentacja wydania | właściciel |
| Sondy `rls_macierz.sql` zmienione tak, że ukrywają zmianę innych ról | Regresja bez czerwonego testu | ADR-020 pkt 7: nowe sondy na bazie bez N6 dają te same komórki pozostałych tożsamości co stare | worker `T15`, reviewer |
| Sumy md5 w `katalog.sql` zaktualizowane „na ślepo” | Test katalogu przestaje pilnować niezamierzonych zmian | ADR-021 pkt 4: suma reszty bez N2–N6 równa na `origin/main` i po migracji, `straz_zamowien_b2b` jako jedyny zmieniony obiekt wcześniejszego cyklu z komentarzem | worker `T15`, reviewer |
| Zdjęcie oznaczeń innych błędów (B-114, B-401, B-501, B-602) | Utrata dowodów kolejnych napraw | W-33/K5; review diffu oznaczeń | worker `T15`, reviewer |
| Zmiana `src/` poza czterema plikami albo wywołanie nowego obiektu bazy | Ekran nie działa na starej bazie po publikacji | W-33/K8, W-31/K3: `git diff origin/main -- src/` w raporcie i review | worker `T15`, reviewer |

### Przewidywane ostrzeżenia advisors po zmianie

Porównanie listy `detail` joba `baza` z ostatnim przebiegiem na kodzie z `main` (metoda T-37, T-43):

- **Pojawi się (wynika z ADR-020 opcja D, pytanie 1):** `multiple_permissive_policies` dla roli
  `authenticated` i pary `pos_requests` UPDATE (dotąd jedna polityka permisywna, po N6 dwie).
- **Zmieni opis (lista nazw polityk):** istniejący wpis `multiple_permissive_policies` dla
  `b2b_orders` UPDATE.
- **Bez zmian:** pozostałe wpisy. Każdy inny nowy wpis (np. `auth_rls_initplan` dla polityk N6,
  `function_search_path_mutable`) jest błędem zadania do poprawy. Jeśli wersja CLI zgłasza osobny lint
  dla funkcji SECURITY DEFINER w schemacie innym niż `public`, wpis dla
  `private.zamowienia_odbiorcy` jest przewidziany (jak w N5 dla `private.zamowienia_kierowcy`).

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego: scenariusze sprawdza CI na PR `T15` (joby `baza`, `test`,
`integracja`, `e2e`, `gitleaks`) i QA kamienia M9; właściciel odbiera na wynikach CI, raporcie zadania
i dokumentacji wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Częściowa dostawa i „Nie dostarczono” z auta | Job `e2e`: F-17/K2 (2 z 4), F-17/K3, F-17/K1, F-17/K4, F-18; job `baza`: zapis `partial`, `failed` i wartości spoza CHECK | Punkt `partial` z ruchem 2 szt. i zapotrzebowaniem `delivered`; punkt `failed` bez ruchów, zapotrzebowanie `in_route`; inna wartość `23514`; pełna dostawa jak dziś; e2e bez `test.fail` | W-28/K1–K4 | M9 |
| O-2 | Dostawa kierowcy czeka na potwierdzenie punktu | Job `e2e`: „F-23/K1 B-502” (kierowca w „Moja Trasa”, potem `/pos` kafelek „DOSTAWY”), zastąpiony test „F-23/K1”; nowy test logistyka „Auto” pełna i częściowa (e2e albo pgTAP z B-502) | Kafelek „1 do potwierdzenia”, dostawa na liście, `recipient_confirmed=false`; dostawy z „Auto” (pełna i częściowa) na liście odbiorcy | W-29/K1–K3, K6 | M9 |
| O-3 | Stara wersja ekranu kierowcy na nowej bazie | Job `baza`: `driver` i `logistics` jako kierowca punktu zapisują `delivered`/`partial` z `recipient_confirmed=true` i datą; `admin`, `ceo` zapisują potwierdzenie | Bez błędu; stan i `delivered_at` zapisane, potwierdzenie i jego data bez zmian, punkt na liście odbiorcy; zarząd jak dziś | W-29/K5 | M9 |
| O-4 | Odbiorca tylko potwierdza, nie cofa | Job `baza`: `pos_leader`, `b2b_client` (punkt `b2b_virtual`) `false → true`; `true → false` przez odbiorców, konto z odebraną rolą i `warehouse`; `true → true`; `admin`, `ceo` cofają | Potwierdzenie zapisane; cofnięcie `42501` i wiersz bez zmian; powtórne potwierdzenie bez błędu z pierwszą datą; zarząd jak dziś | W-29/K4 | M9 |
| O-5 | Potwierdzenie domyka zapotrzebowanie i zamówienie, ale tylko powiązane z potwierdzaną dostawą | Job `e2e`: „F-23/K2 B-503” (kierownik na ekranie), „F-23/K2 B-505” (klient przez zakładkę „Dostawy”, bez obejścia hooka); job `baza`: pozytywne `pos_leader` i `b2b_client` dla dostawy `delivered` i `partial`, ten sam stan; test regresji (W-30 Z2, B-503/B-505 w nazwie): dwie dostawy do tej samej lokalizacji, potwierdzana bez `order_id` i druga z `order_id` powiązanym z otwartym (`in_route`) zapotrzebowaniem, osobno zamówieniem B2B; job `test`: hook bez `order_id` nie wywołuje UPDATE `pos_requests`/`b2b_orders`; job `e2e` albo `integracja`: ten sam przebieg sesją odbiorcy na lokalnej bazie | Zapotrzebowanie i zamówienie powiązane z potwierdzaną dostawą `delivered`; zapis tego samego stanu bez błędu; po potwierdzeniu dostawy bez `order_id` otwarte zapotrzebowanie i zamówienie zostają `in_route`; e2e bez `test.fail` | W-30/K1, K2, W-30 Z2 | M9 |
| O-6 | Odbiorca nie zmienia niczego innego | Job `baza`: wiersz powiązany: inne przejście, zmiana `notes` (`42501`, wiersz bez zmian); wiersz niewidoczny: niepowiązany, dostawa `pending`/`failed`, cudzy punkt, cudzy klient, konto z odebraną rolą (0 wierszy, dane bez zmian); wyjątek: złożone zamówienie klienta (`submitted`) zapis `delivered` i `notes` (`42501` strażnika, wiersz bez zmian, ADR-020 pkt 5); `admin`, `ceo`, `logistics`, `driver`, `warehouse`, `service_role` jak po N5; `rls_logistyka_b2b.sql`, `rpc_b2b.sql`; job `e2e`: F-16, F-17, F-18, F-26 | Wyniki zgodne z tabelą odpowiedzi ADR-020 pkt 5; testy N5 zielone bez zmian | W-30/K3–K5 | M9 |
| O-7 | Klient hurtowy widzi swoje dostawy; błędy zapisu widoczne | Job `e2e`: „F-23/K2 B-504”; test klienta bez punktu („Brak przypisanej lokalizacji B2B”); job `test`: testy jednostkowe hooków z B-614 (błąd zapisu stanu zamówienia przy dostawie kierowcy, logistyka i odbiorze; 0 wierszy bez błędu); review `git diff origin/main -- src/` | Klient widzi „Dostawa od: …” i potwierdza („Odbiór potwierdzony!”); bez punktu komunikat jak dziś; mutacja z błędem kończy się błędem (komunikat ekranu), 0 wierszy to sukces; diff tylko w czterech plikach, bez nowych obiektów bazy | W-31/K1–K3, W-32/K1–K3 | M9 |
| O-8 | Luki N6 pilnowane przez CI, reszta bez zmian | `grep` oznaczeń w `e2e/` i `supabase/tests/`; `rls_macierz.sql`; `katalog.sql`; pełny przebieg CI na PR `T15`; log advisors i `db lint`; `git diff origin/main -- src/ supabase/migrations/ src/integrations/supabase/types.ts`; karty F-17, F-18, F-23 | Brak `test.fail()` z B-405, B-502–B-505; oznaczenia B-114, B-401, B-501, B-602 bez zmian; macierz zmieniona tylko w komórkach UPDATE `pos_requests`×`pos_leader` i `b2b_orders`×`b2b_client`, `anon` „nie” wszędzie; katalog: reszta jak na `origin/main`; joby `lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks` zielone, `lint:prog` w progu; advisors bez nowych wpisów poza przewidzianymi; istniejące migracje i typy bez zmian; karty z „Było → ma być” | W-33/K1–K8 | M9 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M9 cyklu `M7-n6-dostawy` (zadanie `T15` i QA kamienia).
- Zakres: W-28–W-33 w granicy ADR-005, ADR-019, ADR-020 i ADR-021. Zmiany wyłącznie w:
  - jednej nowej migracji `supabase/migrations/<znacznik>_n6_dostawy.sql`;
  - `src/hooks/useDeliveries.ts`, `src/hooks/useLogistics.ts`, `src/hooks/useIncomingDeliveries.ts`,
    `src/pages/B2BDashboard.tsx` (tylko funkcje `useConfirmDelivery`, `useConfirmLogisticsDelivery`,
    `useIncomingDeliveries`, `useConfirmReceipt`, `useB2BLocation`; bez wywołań nowych obiektów bazy,
    tekstów i wyglądu; w `useConfirmReceipt` usunięcie ścieżki zapasowej bez `order_id`, ADR-021
    pkt 2);
  - `supabase/tests/` (`rls_dostawy_odbior.sql` nowy; `rls_macierz.sql` tylko komórki UPDATE
    `pos_requests`×`pos_leader` i `b2b_orders`×`b2b_client`, ich sondy z ADR-020 pkt 7 i komentarze;
    `katalog.sql` tylko obiekty N6 i wiersz `straz_zamowien_b2b`; `rls_luki.sql`, `rls_wlasnosc.sql`
    tylko asercje, których oczekiwanie N6 zmienia, z opisem w raporcie);
  - testach jednostkowych: nowy plik `tests/jednostkowe/dostawy-bledy-zapisu.test.ts` (B-614 w
    nazwach), w razie potrzeby rozszerzenie atrapy `tests/jednostkowe/pomocnicze/atrapa-supabase.ts`
    bez zmiany zachowania dla istniejących testów;
  - testach integracyjnych `tests/integracja/` tylko wtedy, gdy N6 zmienia ich oczekiwanie (opis w
    raporcie), oraz nowym pliku `tests/integracja/dostawy-bez-powiazania.test.ts`, jeśli test regresji
    W-30 Z2 (O-5) worker umieszcza w jobie `integracja` zamiast w e2e F-23;
  - e2e: `e2e/operacje/F-17-logistyka-auto.spec.ts`, `e2e/operacje/F-18-kierowca-trasa.spec.ts`,
    `e2e/pos-b2b/F-23-potwierdzanie-odbioru-dostaw.spec.ts`, `e2e/pos-b2b/nawigacja.ts` i
    `e2e/fikstury/dane-pos-b2b.ts` (zdjęcie `test.fail()` z B-405, B-502–B-505, zastąpienie testu
    „F-23/K1” stanu faktycznego, nowe testy N6, pomocnicze funkcje dla tych testów; istniejące funkcje
    pomocnicze bez zmiany zachowania dla innych testów);
  - kartach `docs/00-analiza/funkcje/F-17.md`, `F-18.md`, `F-23.md` („Było → ma być”);
  - dokumentacji wydania N6 (`docs/wydanie/techniczna/wydanie-N6.md`, `docs/wydanie/produktowa/N6.md`)
    i raporcie zadania `docs/07-realizacja/T-NR.md`.
  Zdejmowane oznaczenia: tylko B-405, B-502, B-503, B-504, B-505. Dostępy: lokalny Supabase
  (`shctl db`) i runnery GitHuba (CI z lokalnym Supabase w Dockerze). Płatne usługi: tylko minuty
  GitHub Actions z limitu konta.
- Edge functions, seed, typy Supabase, inne pliki `src/` (w tym komponenty ekranów) i fikstury poza
  wymienionymi: zmiana nie jest potrzebna i nie jest objęta zakresem. Gdyby czerwony test pokazał, że
  ekran wykonuje zapis spoza kart albo że naprawa wymaga zmiany innego pliku `src/`, worker eskaluje
  zamiast poszerzać polityki, strażników albo zakres plików.
- Do kiedy: do odbioru zlecenia N6 przez właściciela.
- Wymaga nowej decyzji właściciela: jakikolwiek dostęp do bazy w chmurze i zastosowanie w niej
  migracji; publikacja albo zmiany w Lovable; zmiana innych plików `src/`, edge functions, seeda,
  zależności, typów Supabase, istniejących migracji, istniejących polityk i funkcji `public`; nowe
  funkcje bazy wołane z ekranu (transakcja dostawy, B-614 reszta); sprawdzanie liczby zmienionych
  wierszy na ekranie; uprawnienia odbiorców szersze niż karty; zmiany przejść N5 innych niż
  dodatkowe przejście klienta; naprawy innych `B-NNN` (N7–N11).

## Gotowość środowiska

`shctl doctor --json` o 2026-12-06T06:10Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 48 GB, `porty.md` jest. Uwagi bez wpływu na plan: kopia Obsidian `lodovato`
różni się od `origin` i repo `sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e
działają tylko w CI (jak w N1–N5); job `e2e` uruchomi się, bo zmiana `src/`, `supabase/migrations/` i
`e2e/` nie pasuje do wzorców `WZORCE_BEZ_E2E` w `ci.yml`, a job `baza` pasuje do `WZORCE_BAZA`.

## Pytania do właściciela

| Nr | Pytanie | Proponowana odpowiedź |
|---|---|---|
| 1 | `db advisors` zgłosi nowe `multiple_permissive_policies` dla `pos_requests` UPDATE, bo N6 dodaje osobną politykę kierownika punktu obok polityki zarządu i logistyki (W-33/K6 mówi „bez nowych ostrzeżeń”) | Przyjąć jako znane, jak w N4 i N5: osobna polityka nie zmienia wyrażeń istniejących i daje proste cofnięcie; ostrzeżenie dotyczy wydajności, a tabela jest mała |
| 2 | Konto, które jest jednocześnie kierowcą dostawy i jej odbiorcą (np. kierownik punktu z rolą kierowcy), nie potwierdzi odbioru własnej dostawy: potwierdza inny odbiorca tej lokalizacji albo zarząd | Przyjąć (ADR-019 pkt 3): reguła kierowcy ma pierwszeństwo jak w N3, a dwuetapowy odbiór ma sens tylko przy dwóch osobach; seed i fikstury nie mają takich kont |

## Następny krok

Właściciel akceptuje plan (ADR-019: stany punktu i dwuetapowe potwierdzenie odbioru; ADR-020: odbiorca
domyka zapotrzebowanie i zamówienie; ADR-021: jedna migracja niestosowana w chmurze i cztery pliki
ekranu zgodne ze starą bazą) i odpowiada na pytania 1–2 wiadomością do orkiestratora „akceptuję plan
N6”.
