# Plan: lodovato, cykl M6-n5-logistyka-b2b (N5: logistyka a zamówienia B2B)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `dfbd48f` (zaakceptowana 2026-12-06 z propozycjami
odpowiedzi 1–6, założenia 7–18 bez zmian, `docs/decyzje.md`) oraz karty
`docs/00-intake/funkcje/W-22.md`–`W-26.md`; W-27 bez karty (kryteria W-27/K1–K8 w specyfikacji).
Wymagania przywołujemy numerami `W-NN`, kryteria kart jako `W-NN/Kn`. Zadania rozpisuje etap
`06-zadania` (`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (M1–M3, T1–T9),
`docs/cykle/M2-n1-funkcje-bez-autoryzacji/04-plan/plan.md` (M4, T10),
`docs/cykle/M3-n2-dane-dla-kont-bez-roli/04-plan/plan.md` (M5, T11),
`docs/cykle/M4-n3-polityki-zapisu/04-plan/plan.md` (M6, T12) i
`docs/cykle/M5-n4-rpc-i-granty/04-plan/plan.md` (M7, T13). Ten plan opisuje tylko zmianę;
architektura, środowiska, ADR-001–015 i „Stack (kontrakt)” obowiązują dalej. N5 to naprawy w trybie
wyjątku od Zasady M1 (ADR-005): wyłącznie pliki z „Zakresu autoryzacji” niżej.

W odróżnieniu od N2–N4 zlecenie rozszerza uprawnienia (`logistics`, `driver`), więc dowodem jest para
testów: pozytywny dla nowej reguły i negatywne dla wszystkiego obok niej. Właściciel sprawdzi aplikację
ręcznie dopiero po wszystkich zleceniach poprawek (decyzja 2026-12-05), więc scenariusze odbioru N5
sprawdza CI.

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions). N5 zmienia wyłącznie warstwę bazy jedną nową migracją (11 nowych polityk `to
authenticated`, 2 funkcje w `private`, 1 trigger BEFORE UPDATE na `b2b_orders`), testy pgTAP, karty
stanu obecnego i dokumentację. Frontend (`src/`), edge functions, seed, zależności i istniejące
migracje się nie zmieniają: ekrany już wykonują dokładnie te odczyty i zapisy, a baza dziś ich nie
przepuszcza albo przepuszcza za dużo (klient).

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Kolejka zamówień hurtowych logistyki | `/logistics` (`ProtectedRoute`: `logistics`, `driver`, `admin`, `ceo`) → zakładki „Zamówienia” (`LogisticsPickingQueue.tsx`) i „Panel” (`LogisticsSummary.tsx`) → `useAcceptedOrders`; API `GET /rest/v1/b2b_orders`, `GET /rest/v1/b2b_order_items` | brak designu: ekran bez zmian (F-16, F-12, `docs/00-analiza/funkcje/`) | W-22 | M8 |
| Stan zamówienia: przyjęcie, spakowanie, załadunek, dostawa logistyka | `/logistics` → „Zamówienia” („Przyjmij zamówienie”, „Spakowane”, „Załaduj”: `useUpdateOrderStatus`, `useDispatchToVehicle`) i „Auto” (`LogisticsVehicle.tsx` → `useConfirmLogisticsDelivery`); API `PATCH /rest/v1/b2b_orders` | brak designu: ekrany bez zmian (F-16, F-17) | W-23 | M8 |
| Dostawa kierowcy zamówienia z własnego punktu | `/logistics` → „Moja Trasa” (`LogisticsDriverRoute.tsx`, `DriverDashboard.tsx` → `useConfirmDelivery`); API `GET`/`PATCH /rest/v1/b2b_orders` | brak designu: ekran bez zmian (F-18) | W-23 | M8 |
| Przypisanie trasy kierowcy | `/logistics` → „Zamówienia” → okno „Przypisz do kierowcy” (`AssignDriverModal.tsx`, `handleAssign` → `useAssignToDriver`); API `POST /rest/v1/transfer_orders`, `delivery_points`, `delivery_items`, `transfer_order_items`, `GET /rest/v1/delivery_points` | brak designu: okno bez zmian (F-16, F-18) | W-24 | M8 |
| Alert o wydaniu w fazie dojrzewania | `/logistics` → „Zamówienia” → okno „Towar w fazie dojrzewania” → „Załaduj mimo to” (`confirmRipeningDispatch`); API `POST /rest/v1/alerts`; odczyt na pulpicie zarządu `/admin` (F-02, bez zmian) | brak designu: okno i pulpit bez zmian (F-16, F-02) | W-25 | M8 |
| Anulowanie złożonego zamówienia przez klienta | `/b2b` → „Moje zamówienia” → anulowanie (`useCancelB2BOrder`); API `PATCH /rest/v1/b2b_orders` | brak designu: ekran bez zmian (F-26) | W-26 | M8 |
| Testy N5 jako regresja | `shctl db test --projekt lodovato` / job `baza` (`supabase/tests/`); job `e2e` (`e2e/operacje/F-16-…`, `F-17-…`, `e2e/admin/F-12-…` i wszystkie panele); job `integracja` (regresja) | nie dotyczy | W-27 | M8 |

### Model danych

Jedna nowa migracja zgodna wstecz po `20261205200013` (ADR-018), bez nowych tabel, kolumn i CHECK:

- `private.zamowienia_kierowcy()` (SECURITY DEFINER, `stable`, `search_path = ''`): zbiór
  identyfikatorów zamówień hurtowych powiązanych z punktami trasy wołającego kierowcy (ADR-016 pkt 2).
- 11 polityk `to authenticated` (ADR-016 pkt 1–4):

  | Tabela | Operacja | Rola | Warunek |
  |---|---|---|---|
  | `b2b_orders` | SELECT | `logistics` | aktualna rola |
  | `b2b_orders` | SELECT | `driver` | aktualna rola i `id in (select private.zamowienia_kierowcy())` |
  | `b2b_orders` | UPDATE | `logistics` | aktualna rola (USING i WITH CHECK); przejścia: strażnik |
  | `b2b_orders` | UPDATE | `driver` | jak SELECT kierowcy (USING i WITH CHECK); przejście: strażnik |
  | `b2b_order_items` | SELECT | `logistics` | aktualna rola |
  | `transfer_orders` | INSERT | `logistics` | rola, `created_by = auth.uid()`, `recipient_type in ('b2b','pos')` |
  | `transfer_order_items` | INSERT | `logistics` | rola, zlecenie z `created_by = auth.uid()` |
  | `delivery_points` | INSERT | `logistics` | rola, zlecenie z `created_by = auth.uid()`, `driver_id` z aktualną rolą `driver` albo `logistics` |
  | `delivery_points` | SELECT | `logistics` | aktualna rola (wszystkie punkty, karta W-24 R5) |
  | `delivery_items` | INSERT | `logistics` | rola, punkt ze zleceniem z `created_by = auth.uid()` |
  | `alerts` | INSERT | `logistics` | rola, `type = 'warning'`, `is_resolved = false` |

- `private.straz_zamowien_b2b()` (SECURITY INVOKER, `search_path = ''`) i trigger `straz_zamowien_b2b`
  BEFORE UPDATE na `b2b_orders` (ADR-017): tylko `current_user = 'authenticated'` bez zarządu i
  magazynu; dopuszcza zmianę wyłącznie `status` (i `updated_at`), zapis bez zmian oraz przejścia:
  logistyka według W-23 R2, kierowca `in_route → delivered` dla zamówienia z własnego punktu, klient
  `pending|submitted → cancelled` dla własnego zamówienia.

Istniejące polityki (nazwy, role, wyrażenia), funkcje `public`, triggery i seed bez zmian. Zasada z M1
obowiązuje: migracje zgodne wstecz (expand/contract), dzisiejszy frontend wszystkich ról działa na
nowym schemacie.

### Integracje

Bez zmian i bez nowych usług. Edge function `update-b2b-order` działa jako `service_role` (omija RLS i
strażnika), `submit_b2b_order` i trigger rezerwacji jako właściciel funkcji (strażnik ich nie dotyczy).

### Bezpieczeństwo

- **Zasada najmniejszych uprawnień:** tylko operacje, które ekrany panelu „Logistyka” i „Moja Trasa”
  już wykonują; bez UPDATE i DELETE logistyki na zleceniach, punktach, pozycjach i alertach; bez
  odczytu alertów; bez zmiany pozycji zamówień. Warunki według aktualnej roli (`has_role` z
  `user_roles` w chwili zapytania), w postaci `(select …)` (initplan).
- **Uprawnienia ról po zmianie:**
  - `logistics`: odczyt wszystkich zamówień hurtowych i pozycji, zmiana tylko stanu do przodu, zapis
    zlecenia, pozycji, punktu trasy i pozycji dostawy w granicach własnego zlecenia, odczyt wszystkich
    punktów tras, zapis nowego ostrzeżenia.
  - `driver`: odczyt i `in_route → delivered` zamówienia z własnego punktu trasy; bez kolejki zamówień.
  - `b2b_client`: w złożonym zamówieniu tylko anulowanie (albo zapis bez zmian); odczyt jak dziś.
  - `admin`, `ceo`, `warehouse`, `service_role`, `submit_b2b_order`, trigger rezerwacji: jak dziś.
  - `production_manager`, `pos_leader`, konto bez roli: jak dziś (pusty wynik albo odmowa); `anon` jak
    po N4 (brak dostępu).
- **Wyjątek kierowcy w W-22 (uwaga 1 z review specyfikacji):** „pusty wynik” z drugiego kryterium W-22
  w specyfikacji nie obejmuje zamówień powiązanych z własnym punktem trasy kierowcy (karty W-22 R3,
  W-23 R6); dla pozostałych zamówień kierowca dostaje pusty wynik. Sprawdzają to W-22/K3 i W-23/K4
  (ADR-016 pkt 2).
- **Lista kierowców (uwaga 2 z review specyfikacji, znany stan):** okno „Przypisz” pokazuje każdego
  lidera auta; przypisanie konta bez aktualnej roli `driver` ani `logistics` dostaje odmowę (W-24 R4)
  po przeniesieniu towaru na jego auto (B-613, N7). Zapis w dokumentacji wydania N5 i propozycja do
  backlogu (filtr listy po roli wymaga zmiany ekranu).
- **Strażnik N3 dostaw i N4:** N5 nie dodaje UPDATE `delivery_points`, więc `straz_odbiorcy_dostawy`
  działa jak dziś (logistyk jako kierowca własnego punktu przechodzi jak dotąd). Wszystkie nowe
  polityki są `to authenticated` (ADR-013 pkt 3); nowe funkcje bez EXECUTE dla PUBLIC i `anon`, z
  EXECUTE dla `authenticated` (polityki i trigger wołają je z uprawnieniami zalogowanego).
- **Dane osobowe:** logistyka zacznie widzieć wszystkie punkty tras (adres, nazwa odbiorcy, podpis) i
  uwagi zamówień, jak magazyn (karty W-22 R2, W-24 R5). Zawężenie kolumn bez zmiany ekranu jest
  niemożliwe (ekrany czytają `*`, grant kolumnowy objąłby wszystkich zalogowanych); zawężenie wierszy
  jest możliwe, ale sprzeczne z zaakceptowaną kartą: pytanie 2 niżej. Komunikaty strażnika bez danych
  osobowych i identyfikatorów; brak nowych logów. Repo publiczne: w testach tylko fikstury z seeda
  (bez haseł, PIN-ów i adresów e-mail kont testowych w dokumentach).
- **Dowody:** `supabase/tests/rls_logistyka_b2b.sql` (nowy, testy pozytywne i negatywne każdej reguły
  dla 8 ról, konta bez roli, konta z odebraną rolą i `service_role`), `rls_macierz.sql`, `katalog.sql`;
  regresja e2e wszystkich paneli, `rpc_b2b.sql`, testy integracyjne.
- **Sekrety:** bez zmian; tylko klucze lokalnego Supabase z `supabase status` w jobach CI.

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD to
Lovable + stara baza Supabase Cloud bez dostępu agentów. N5 niczego nie wdraża i nie stosuje migracji w
chmurze (ADR-018 pkt 5).

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-015](adr/ADR-015-migracja-n4-zgodna-wstecz.md));
N5 korzysta z wyjątku od Zasady M1 z [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md),
zasady zdejmowania oznaczeń z [ADR-003](adr/ADR-003-testy-stanu-obecnego-i-uprawnien.md), schematu
`private` i wzorca `(select …)` z [ADR-007](adr/ADR-007-ma-role-w-politykach-i-rpc-n2.md), wzorca
strażnika z [ADR-010](adr/ADR-010-polityki-zapisu-n3.md) i polityk `to authenticated` z
[ADR-013](adr/ADR-013-granty-funkcji-security-definer-n4.md). Nowe:

- [ADR-016](adr/ADR-016-uprawnienia-logistyki-zamowienia-i-trasy-n5.md): 11 polityk N5 dla
  `logistics` i `driver`, funkcja zamówień kierowcy, warunki przypisania trasy i alertu, dane osobowe
  punktów tras, EXPLAIN przed i po (obszary Auth i RLS, Dane osobowe).
- [ADR-017](adr/ADR-017-straznik-zamowien-b2b-n5.md): strażnik przejść stanu i kolumn `b2b_orders`
  dla logistyki, kierowcy i klienta, bez wpływu na zarząd, magazyn i wywołania systemowe (obszar Auth
  i RLS).
- [ADR-018](adr/ADR-018-migracja-n5-zgodna-wstecz.md): jedna migracja zgodna wstecz, niestosowana w
  chmurze; `katalog.sql` zmieniany tylko dla obiektów N5 (obszar Migracje).

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N1 to M4, N2 to M5, N3 to M6, N4 to M7, więc N5 to kamień
M8. Szkielet istnieje z cyklu M1 (`T1`), więc nie ma kamienia szkieletu. M8 to jeden pionowy przekrój
ścieżki „logistyk z aktualną rolą prowadzi zamówienie hurtowe od kolejki przez przypisanie do dostawy,
kierowca oznacza dostawę swojego zamówienia, klient tylko anuluje, a pozostałe role działają jak
dziś”: migracja, testy uprawnień od API (pgTAP), e2e od paneli `/logistics` i `/b2b`, karty stanu
obecnego i dokumentacja wydania N5.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M8 | Logistyka a zamówienia B2B | Nowa migracja (ADR-016–018); e2e F-12/K2, F-16/K1–K4 i „F-17/K1 (zamówienie B2B)” bez `test.fail()` z B-341, B-402, B-403, B-404, B-406; `rls_logistyka_b2b.sql` z testami pozytywnymi i negatywnymi W-22–W-26; `rls_macierz.sql` zmieniony tylko w komórkach z kart; `katalog.sql` zmieniony tylko dla obiektów N5; EXPLAIN przed i po w raporcie; karty F-02, F-12, F-16, F-17, F-18, F-26 z „Było → ma być”; dokumentacja wydania N5; CI zielone (`lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks`) | W-22, W-23, W-24, W-25, W-26, W-27 | Plan zaakceptowany przez właściciela |

Poza zakresem kamienia: wspólna transakcja przypisania i załadunku, sprawdzanie liczby zmienionych
wierszy na ekranie i filtr listy kierowców po roli (N7: B-613, B-611); potwierdzanie odbioru i W-T31,
stany punktu „częściowa” i „nie dostarczono” (N6: B-405, B-502–B-505, B-614); kolejka zamówień dla
kierowcy; odczyt alertów przez logistykę i zapis alertów przez inne role; zawężenie zapisu zamówień przez
magazyn (macierz uprawnień); anulowanie i odrzucanie przez logistykę; data „dziś” w czasie polskim
(B-602); stosowanie migracji w chmurze, publikacja w Lovable, zmiany `src/`, edge functions, seeda i
zależności.

Zarys zadań dla etapu `06-zadania`: jedno grube zadanie `T14` (ID dalej od `T13` z cyklu N4),
`milestone: M8 Logistyka a zamówienia B2B`, `typ: bug`, `kategoria: bezpieczenstwo`, `stack:
[supabase]`, `db_migracja: true`. Jedno zadanie, bo W-22–W-27 zmieniają tę samą migrację i te same
pliki testów (`rls_macierz.sql`, `katalog.sql`, `F-16-logistyka-kompletacja.spec.ts`); podział dałby
konflikty w macierzy i sumach katalogu. Jest też ostatnim zadaniem, więc zawiera dokumentację wydania
N5 (`docs/wydanie/techniczna/wydanie-N5.md`, `docs/wydanie/produktowa/N5.md`). Raport zadania nazwany
numerem issue (`docs/07-realizacja/T-NR.md`). Kryteria (w zadaniu zgrupowane do 6 punktów, każdy z
identyfikatorami): W-22/K1–K5, W-23/K1–K9, W-24/K1–K6, W-25/K1–K5, W-26/K1–K4, W-27/K1–K8, EXPLAIN przed
i po, `supabase db reset` od zera i zgodność wstecz. Wszystkie kryteria są sprawdzalne testem albo
komendą w CI („Kryteria do potwierdzenia”: brak).

## Zadania właściciela

N5 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”). Poza decyzjami nie ma zadań właściciela.

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-016, ADR-017, ADR-018) i odpowiedź na pytania 1–2 niżej | `06-zadania` | Wiadomość do orkiestratora; bez odpowiedzi obowiązują propozycje |
| Nie zatwierdzać w Lovable zastosowania migracji N5 w bazie, jeśli Lovable je zaproponuje | do zlecenia nowej bazy produkcyjnej | ADR-018 pkt 5; zastosowanie wymaga osobnej decyzji |
| Odbiór N5 na wynikach CI, raporcie zadania i dokumentacji wydania | zamknięciem zlecenia | Scenariusze O-1–O-8; bez sprawdzenia ręcznego (decyzja 2026-12-05) |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N5 (ADR-002); N5 nie ma stagingu ani wdrożenia |
| Publikacja w Lovable | po decyzji właściciela | Poza N5; agent nie publikuje |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Stara baza w chmurze bez N5 | Logistyka w produkcji dalej nie obsługuje zamówień hurtowych, klient zmienia dowolne pola złożonego zamówienia | Przyjęte przez właściciela (specyfikacja, „Ryzyko przyjęte”); naprawa przez zlecenie nowej bazy produkcyjnej | właściciel |
| Lovable po synchronizacji proponuje zastosowanie migracji N5 w bazie w chmurze | Zmiana starej bazy bez decyzji | ADR-018 pkt 5; zadanie właściciela „nie zatwierdzać”; migracja zgodna wstecz | właściciel |
| Strażnik zbyt szeroki | Zarząd, magazyn, `update-b2b-order`, złożenie zamówienia albo zwolnienie rezerwacji przestają działać | ADR-017 pkt 1: `current_user`, wyjątki zarządu i magazynu; asercje W-23/K5 i W-26/K4 (`admin`, `ceo`, `warehouse`, `service_role`, `submit_b2b_order`, rezerwacje); `rpc_b2b.sql`, `edge-update-b2b-order.test.ts`, `b2b-wspolbieznosc.test.ts`; e2e F-07, F-10, F-25, F-26, panel admina | worker `T14`, reviewer |
| Strażnik zbyt wąski | „Przyjmij”, „Spakowane”, „Załaduj”, przypisanie, dostawa albo anulowanie dostają odmowę | Lista przejść z W-23 R2 w ADR-017; zapis bez zmian przepuszczany (K9); `updated_at` pomijane; asercje W-23/K1, K4, W-26/K1; e2e F-16, F-17, F-18, F-26 | worker `T14` |
| Inna ścieżka zmienia `b2b_orders` z sesji `authenticated` (trigger lub funkcja SECURITY INVOKER) | Strażnik blokuje proces systemowy | ADR-017 pkt 6: worker przegląda migracje i opisuje wynik w raporcie; e2e wszystkich paneli | worker `T14`, reviewer |
| Polityki zbyt szerokie | Logistyk albo kierowca czyta lub zapisuje więcej niż karty | Testy negatywne każdej reguły (W-27/K2): cudze `created_by`, typ `warehouse`, `driver_id` bez roli, cudze zlecenie i punkt, alert `error`/`info`/rozwiązany, kierowca i niepowiązane zamówienie, konto z odebraną rolą; macierz bez nowych komórek poza kartami | worker `T14`, reviewer |
| Wydajność polityk kierowcy i logistyki | Wolna kolejka „Zamówienia” albo „Moja Trasa” | ADR-016 pkt 2 i 6: funkcja zbioru liczona raz, `(select …)`, EXPLAIN przed i po w raporcie; indeks tylko przy planie per wiersz | worker `T14`, reviewer |
| Logistyka widzi wszystkie punkty tras z adresami i podpisami | Szerszy dostęp do danych osobowych (jak magazyn) | Karta W-24 R5 zaakceptowana; ADR-016 pkt 5; pytanie 2 (zawężenie wierszy) | właściciel |
| Przypisanie lidera auta bez roli `driver`/`logistics` (uwaga 2 z review) | Odmowa po przeniesieniu towaru na auto, towar bez punktu trasy | Znany stan w dokumentacji wydania N5; propozycja do backlogu; N7 (transakcja, filtr listy) | orkiestrator |
| Częściowe zapisy przypisania (B-613) | Błąd w środku zostawia część rekordów | Poza N5 (N7); po N5 przypisanie częściej dochodzi do końca | właściciel |
| Decyzja N6 (W-T31) | „Dostarczone” przechodzi na potwierdzenie odbiorcy | N6 zawęża polityki i strażnika nowym ADR (W-23 R5, ADR-016 „Konsekwencje”) | orkiestrator |
| Sondy `rls_macierz.sql` zmienione tak, że ukrywają zmianę innych ról | Regresja bez czerwonego testu | ADR-016 pkt 6: worker pokazuje, że nowe sondy na bazie bez N5 dają te same komórki pozostałych tożsamości co stare | worker `T14`, reviewer |
| Sumy md5 w `katalog.sql` zaktualizowane „na ślepo” | Test katalogu przestaje pilnować niezamierzonych zmian | ADR-018 pkt 3: suma reszty bez N2–N5 równa na `origin/main` i po migracji, osobne sumy obiektów N5, wiersze N3 bez zmian | worker `T14`, reviewer |
| Zdjęcie oznaczeń innych błędów (B-405, B-502, B-505, B-114, B-401) | Utrata dowodów kolejnych napraw | W-27/K5; review diffu oznaczeń | worker `T14`, reviewer |

### Przewidywane ostrzeżenia advisors po zmianie

Porównanie listy `detail` joba `baza` z ostatnim przebiegiem na kodzie z `main` (metoda T-37, T-43):

- **Pojawią się (wynikają z ADR-016, pytanie 1):** `multiple_permissive_policies` dla roli
  `authenticated` i par: `alerts` INSERT, `transfer_orders` INSERT, `transfer_order_items` INSERT,
  `delivery_points` INSERT, `delivery_items` INSERT (dotąd jedna polityka permisywna, po N5 dwie).
- **Zmienią opis (lista nazw polityk):** istniejące wpisy `multiple_permissive_policies` dla
  `b2b_orders` SELECT i UPDATE, `b2b_order_items` SELECT, `delivery_points` SELECT.
- **Bez zmian:** pozostałe wpisy. Każdy inny nowy wpis (np. `auth_rls_initplan` dla polityk N5,
  `function_search_path_mutable`, `authenticated_security_definer_function_executable` dla funkcji w
  `public`) jest błędem zadania do poprawy. Jeśli wersja CLI zgłasza osobny lint dla funkcji SECURITY
  DEFINER w schemacie innym niż `public`, wpis dla `private.zamowienia_kierowcy` jest przewidziany
  (jak w N4 dla `authenticated`).

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego: scenariusze sprawdza CI na PR `T14` (joby `baza`, `integracja`,
`e2e`, `gitleaks`) i QA kamienia M8; właściciel odbiera na wynikach CI, raporcie zadania i dokumentacji
wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Logistyk widzi zamówienia hurtowe w kolejce | Job `baza`: `rls_logistyka_b2b.sql` (B-402: `logistics`, `logistics` z odebraną rolą, `production_manager`, `pos_leader`, bez roli, kierowca dla zamówienia niepowiązanego); `rls_macierz.sql`; job `e2e`: F-16/K1, F-16/K2, F-12/K2 | `logistics` widzi zamówienie i pozycje; pozostali pusty wynik; `warehouse`, `admin`, `ceo`, `b2b_client` jak dziś; e2e zielone bez `test.fail` | W-22/K1–K5 | M8 |
| O-2 | Logistyk przesuwa stan tylko do przodu | Job `baza`: każde przejście z W-23 R2; `accepted→submitted`, `submitted→cancelled`, `submitted→rejected`, `delivered→in_route`, `submitted→delivered`; zmiana `notes`, `delivery_date`, `client_id`; zapis bez zmian; konto z odebraną rolą; job `e2e`: F-16/K1, K3, K4, „F-17/K1 (zamówienie B2B)” | Przejścia R2 zapisane; pozostałe `42501` i wiersz bez zmian; zapis bez zmian bez błędu; bez roli wiersz bez zmian; e2e zielone (`accepted`, `in_route`, `delivered`) | W-23/K1–K3, K6–K9 | M8 |
| O-3 | Kierowca oznacza dostawę swojego zamówienia | Job `baza`: `driver` z punktem powiązanym z zamówieniem `in_route` → `delivered`; zamówienie niepowiązane; inne przejście i zmiana `notes` na powiązanym; kierowca z odebraną rolą; job `e2e`: F-18 | Zapis dla powiązanego; 0 wierszy dla niepowiązanego; `42501` dla innej zmiany; bez roli bez zmian; e2e zielone | W-23/K4, K8 | M8 |
| O-4 | Logistyk przypisuje załadowane zamówienie kierowcy | Job `baza`: zlecenie własne `b2b`/`pos`, cudze `created_by`, typ `warehouse`; punkt dla kierowcy z rolą, dla konta bez roli `driver`/`logistics`; pozycje do własnego i cudzego zlecenia lub punktu; odczyt nowego punktu; zmiana i usunięcie cudzego zlecenia i punktu; job `e2e`: F-16/K4, F-18 | Rekordy własne powstają i punkt jest czytelny; pozostałe `42501` bez rekordu; cudze zlecenia i punkty bez zmian; e2e zielone (punkt kierowcy na dziś, zapotrzebowanie `in_route`) | W-24/K1–K3, K5, K6 | M8 |
| O-5 | Inne role i konto bez roli nie przypisują tras | Job `baza`: `logistics` z odebraną rolą, `driver`, `production_manager`, `pos_leader`, `b2b_client`, bez roli zapisują zlecenie, punkt, pozycje; `warehouse`, `admin`, `ceo` jak dziś; `rls_macierz.sql` | `42501` bez rekordu dla 6 tożsamości; zarząd i magazyn jak dziś; macierz bez nowych komórek poza `logistics` | W-24/K4, W-27/K3 | M8 |
| O-6 | Alert dojrzewania zapisuje tylko logistyka i tylko ostrzeżenie | Job `baza`: `logistics` `warning` nierozwiązany, `error`, `info`, `warning` rozwiązany, odczyt, zmiana i usunięcie; konto z odebraną rolą, `driver`, `warehouse`, `production_manager`, `pos_leader`, `b2b_client`, bez roli; `admin`, `ceo`, `service_role`; job `e2e`: F-16/K3, F-02 | Ostrzeżenie powstaje, logistyka go nie czyta; pozostałe próby `42501` albo bez zmian; zarząd jak dziś; e2e zielone (jeden alert „DOJRZEWANIA” z końcówką numeru zamówienia) | W-25/K1–K5 | M8 |
| O-7 | Klient tylko anuluje złożone zamówienie, procesy systemowe jak dziś | Job `baza`: klient `submitted → cancelled`, `notes`, `delivery_date`, `status = 'pending'`, zapis bez zmian; `admin`, `ceo`, `warehouse`, `service_role` zmieniają `notes` i anulują; `submit_b2b_order`; zwolnienie rezerwacji przy anulowaniu i dostawie; job `integracja`: `edge-update-b2b-order.test.ts`, `b2b-wspolbieznosc.test.ts`; job `e2e`: F-26, F-07, F-10, F-25, panel admina | Anulowanie działa, rezerwacje zwolnione; inne zmiany klienta `42501` i wiersz bez zmian; zapis bez zmian bez błędu; zarząd, magazyn, `service_role` i złożenie zamówienia jak dziś; e2e i integracja zielone | W-26/K1–K4, W-23/K5 | M8 |
| O-8 | Luki N5 pilnowane przez CI, reszta bez zmian | `grep` oznaczeń w `e2e/` i `supabase/tests/`; `katalog.sql` (sumy reszty jak na `origin/main`, obiekty N5, granty nowych funkcji); pełny przebieg CI na PR `T14`; log advisors i `db lint`; EXPLAIN przed i po w raporcie; `git diff origin/main -- src/ supabase/migrations/`; karty F-02, F-12, F-16, F-17, F-18, F-26 | Brak `test.fail()` z B-341, B-402, B-403, B-404, B-406; oznaczenia B-405, B-502, B-505, B-114, B-401 bez zmian; `anon` „nie” wszędzie; joby `lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks` zielone; advisors bez nowych wpisów poza przewidzianymi; `src/` i istniejące migracje bez zmian; karty z „Było → ma być” | W-27/K1–K8 | M8 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M8 cyklu `M6-n5-logistyka-b2b` (zadanie `T14` i QA kamienia).
- Zakres: W-22–W-27 w granicy ADR-005, ADR-016, ADR-017 i ADR-018. Zmiany wyłącznie w: jednej nowej
  migracji `supabase/migrations/<znacznik>_n5_logistyka_b2b.sql`; `supabase/tests/`
  (`rls_logistyka_b2b.sql` nowy, `rls_macierz.sql` tylko komórki z kart, sondy INSERT z ADR-016 pkt 6 i
  komentarze, `katalog.sql` tylko obiekty N5; `rls_wlasnosc.sql`: asercja „klient B2B zmienia swoje
  złożone zamówienie” (`set notes = 'rls'`) zmienia oczekiwanie na „nie” z odwołaniem do W-26, jak
  rezerwacja klienta w N3; inne asercje `rls_wlasnosc.sql` i `rls_luki.sql` tylko wtedy, gdy N5 zmienia
  ich oczekiwanie, z opisem w raporcie); `e2e/operacje/F-16-logistyka-kompletacja.spec.ts`,
  `e2e/operacje/F-17-logistyka-auto.spec.ts`, `e2e/admin/F-12-blokada-partii.spec.ts` (tylko
  zdjęcie `test.fail()` z B-341, B-402, B-403, B-404, B-406 i komentarze, te same oczekiwania);
  kartach `docs/00-analiza/funkcje/F-02.md`, `F-12.md`, `F-16.md`, `F-17.md`, `F-18.md`, `F-26.md`;
  dokumentacji wydania N5 (`docs/wydanie/techniczna/wydanie-N5.md`, `docs/wydanie/produktowa/N5.md`) i
  raporcie zadania `docs/07-realizacja/T-NR.md`. Zdejmowane oznaczenia: tylko B-341, B-402, B-403,
  B-404, B-406. Dostępy: lokalny Supabase (`shctl db`) i runnery GitHuba (CI z lokalnym Supabase w
  Dockerze). Płatne usługi: tylko minuty GitHub Actions z limitu konta.
- `src/`, edge functions, seed, fikstury e2e: zmiana nie jest potrzebna i nie jest objęta zakresem.
  Gdyby czerwony test pokazał, że ekran wykonuje zapis spoza kart (np. inną kolumnę albo przejście),
  worker eskaluje zamiast poszerzać polityki albo strażnika.
- Do kiedy: do odbioru zlecenia N5 przez właściciela.
- Wymaga nowej decyzji właściciela: jakikolwiek dostęp do bazy w chmurze i zastosowanie w niej
  migracji; publikacja albo zmiany w Lovable; zmiana `src/`, edge functions, seeda, zależności,
  istniejących migracji, istniejących polityk i funkcji `public`; uprawnienia logistyki albo kierowcy
  szersze niż karty (anulowanie, odrzucanie, UPDATE i DELETE zleceń, punktów, alertów, odczyt alertów);
  zawężenie magazynu; zawężenie odczytu punktów tras dla logistyki (pytanie 2); naprawy innych
  `B-NNN` (N6–N11).

## Gotowość środowiska

`shctl doctor --json` o 2026-12-05T23:08Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 49 GB, `porty.md` jest, kopie Obsidian czyste. Uwaga bez wpływu na plan: repo
`sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e działają tylko w CI (jak w
N1–N4); job `e2e` uruchomi się, bo zmiana `supabase/migrations/` i `e2e/` nie pasuje do wzorców
`WZORCE_BEZ_E2E` w `ci.yml`, a job `baza` pasuje do `WZORCE_BAZA`.

## Pytania do właściciela

| Nr | Pytanie | Proponowana odpowiedź |
|---|---|---|
| 1 | `db advisors` zgłosi nowe `multiple_permissive_policies` dla pięciu par (tabela, INSERT), bo N5 dodaje osobne polityki logistyki obok polityk magazynu i zarządu (W-27/K6 mówi „bez nowych ostrzeżeń”) | Przyjąć jako znane, jak ostrzeżenie N4 (ADR-016 opcja A): osobne polityki nie zmieniają wyrażeń magazynu i zarządu i dają proste cofnięcie; ostrzeżenie dotyczy wydajności, a tabele są małe |
| 2 | Czy logistyka ma widzieć wszystkie punkty tras (karta W-24 R5, jak magazyn), czy tylko punkty ze swoich zleceń i własne | Wszystkie, zgodnie z zaakceptowaną kartą; zawężenie wierszy (mniej danych osobowych, ekrany logistyki by działały) wymaga poprawki karty W-24 przed zadaniami i może wejść do macierzy uprawnień |

## Następny krok

Właściciel akceptuje plan (ADR-016: 11 polityk N5 dla logistyki i kierowcy; ADR-017: strażnik
przejść stanu zamówień hurtowych; ADR-018: jedna migracja niestosowana w chmurze) i odpowiada na
pytania 1–2 wiadomością do orkiestratora „akceptuję plan N5”.
