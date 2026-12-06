# Plan: lodovato, cykl M8-n7-operacje-wieloetapowe (N7: operacje wieloetapowe i numeracja partii)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `91f7c96` (zaakceptowana 2026-12-06 z propozycjami
odpowiedzi 1–7, założenia 8–19 bez zmian, `docs/decyzje.md`) oraz karty
`docs/00-intake/funkcje/W-34.md`–`W-40.md`; W-41 bez karty (kryteria W-41/K1–K10 w specyfikacji).
Wymagania przywołujemy numerami `W-NN`, kryteria kart jako `W-NN/Kn`. Zadania rozpisuje etap
`06-zadania` (`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (M1–M3, T1–T9) i plany N1–N6 w
`docs/cykle/M2-…`–`docs/cykle/M7-n6-dostawy/04-plan/plan.md` (M4–M9, T10–T15). Ten plan opisuje tylko
zmianę; architektura, środowiska, ADR-001–021 i „Stack (kontrakt)” obowiązują dalej. N7 to naprawy w
trybie wyjątku od Zasady M1 (ADR-005): wyłącznie pliki z „Zakresu autoryzacji” niżej.

N7 po raz pierwszy każe ekranowi wołać nowe funkcje bazy (odpowiedź 1), więc każda zmiana ma dwa
przebiegi: funkcja bazy na nowej bazie i zapis zapasowy krok po kroku na starej bazie (`PGRST202`).
Scenariusze odbioru sprawdza CI (decyzja 2026-12-05); właściciel nic nie robi w chmurze ani w Lovable.

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions). N7 dodaje warstwę funkcji bazy dla siedmiu operacji wieloetapowych: osiem funkcji
SECURITY INVOKER (uprawnienia z istniejących polityk i strażników, ADR-022), dwie SECURITY DEFINER w
`public` z kontrolą wywołującego (lista kierowców, zamiana pozycji zamówienia B2B, ADR-022 pkt 3),
licznik numeru partii jako trzecia funkcja SECURITY DEFINER w `private` z triggerem (ADR-023 pkt 1–2)
i poprawki trzech istniejących funkcji `create or replace` z tą samą sygnaturą.
Ekran woła funkcje przez `supabase.rpc`, a przy `PGRST202` wykonuje dzisiejszy zapis z kontrolą
błędów (ADR-024). Tabele, kolumny, polityki, seed i zależności się nie zmieniają.

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Rejestracja partii | `/production` → okno „Produkcja” (`ProductionModal.tsx`) → `useAddBatch` (`src/hooks/useBatches.ts`); API `POST /rest/v1/rpc/zarejestruj_partie` (zapas: `production_batches`, `inventory_moves`) | brak designu: okno bez zmian (F-14, `docs/00-analiza/funkcje/F-14.md`) | W-34 | M10 |
| Zmiana ilości dzisiejszej partii | `/production` → „Dzisiejsza produkcja” (`TodayProduction.tsx`) → `useUpdateBatchQuantity`; API `rpc/zmien_ilosc_partii` | brak designu (F-14) | W-35 | M10 |
| Korekta i inwentaryzacja mroźni | `/admin` → „Korekty” (`useAdminAdjustment.ts`, bez zmian) → `rpc/adjust_freezer_stock`, `rpc/adjust_freezer_inventory_bulk` | brak designu (F-08) | W-36 | M10 |
| Wydanie z mroźni | `/warehouse` → „Wydanie towaru” (`TransferForm.tsx`) → `useTransferOut` (`src/hooks/useInventory.ts`), lista kierowców `useDriversWithTrucks` (`src/hooks/useDrivers.ts`); API `rpc/wydaj_z_mrozni`, `rpc/lista_kierowcow` | brak designu (F-15) | W-37, W-38 | M10 |
| Załadunek, kompletacja zapotrzebowania, „Przypisz do kierowcy” | `/logistics` → kolejka kompletacji (`LogisticsPickingQueue.tsx`, okno `POSOrderResolver.tsx`, `AssignDriverModal.tsx`) → `useDispatchToVehicle`, `useAssignToDriver` (`src/hooks/useLogistics.ts`); lista kierowców także w `/warehouse` → widok zapotrzebowań (`DemandView.tsx`); API `rpc/zaladuj_zamowienie_b2b`, `rpc/skompletuj_zapotrzebowanie`, `rpc/przypisz_trase`, `rpc/lista_kierowcow`, `rpc/safe_dispatch_move` | brak designu (F-16) | W-38 | M10 |
| Potwierdzenie dostawy i odbioru | `/logistics` → „Auto” (`useConfirmLogisticsDelivery`), „Moja Trasa” (`LogisticsDriverRoute.tsx`, `DriverDashboard.tsx`; `useConfirmDelivery`, `src/hooks/useDeliveries.ts`), `/pos` kafelek „DOSTAWY” i `/b2b` zakładka „Dostawy” (`useConfirmReceipt`, `src/hooks/useIncomingDeliveries.ts`); API `rpc/potwierdz_dostawe`, `rpc/potwierdz_odbior` | brak designu (F-17, F-18, F-23) | W-39 | M10 |
| Edycja zamówienia hurtowego | `/admin` → „Zamówienia B2B” → edycja (`EditB2BOrderModal.tsx`, `useUpdateB2BOrderItems`, bez zmian) → edge function `POST /functions/v1/update-b2b-order` → `rpc/zamien_pozycje_zamowienia_b2b` | brak designu (F-09) | W-40 | M10 |
| Testy N7 jako regresja | job `baza` (`supabase/tests/`), `test` (Vitest jednostkowy), `integracja`, `e2e` (F-08, F-09, F-14–F-18, F-23 i wszystkie panele), `gitleaks` | nie dotyczy | W-41 | M10 |

### Model danych

Cztery nowe migracje zgodne wstecz po `20261206095804`, po jednej na zadanie (ADR-024 pkt 1), bez
nowych tabel, kolumn i polityk:

- `_n7_partie.sql`: `private.nastepny_numer_partii(uuid, text)` (DEFINER, blokada doradcza na smak i
  dzień `Europe/Warsaw`), `private.nadaj_numer_partii()` i trigger BEFORE INSERT
  `nadaj_numer_partii` na `production_batches` (numer nadpisywany tylko dla `current_user =
  'authenticated'`, więc numery `ADJ-` funkcji korekt, seeda i fikstur zostają; ADR-023 pkt 2);
  `create or replace` `adjust_freezer_stock` i `adjust_freezer_inventory_bulk` (numer `ADJ-` z
  licznika); `public.zarejestruj_partie`, `public.zmien_ilosc_partii` (INVOKER).
- `_n7_wydanie_i_trasy.sql`: `public.wydaj_z_mrozni`, `public.zaladuj_zamowienie_b2b`,
  `public.skompletuj_zapotrzebowanie`, `public.przypisz_trase` (INVOKER), `public.lista_kierowcow`
  (DEFINER, `stable`); `create or replace public.safe_dispatch_move` (kontrola `_type`, `22023`).
- `_n7_dostawy.sql`: `public.potwierdz_dostawe`, `public.potwierdz_odbior` (INVOKER).
- `_n7_zamowienie_b2b.sql`: `public.zamien_pozycje_zamowienia_b2b(uuid, jsonb)` (DEFINER, tylko
  zarząd).

Każda nowa funkcja: `search_path = ''`, bez EXECUTE dla PUBLIC i `anon`, EXECUTE dla `authenticated`.
Istniejące polityki, strażnicy, trigger stanu, seed i istniejące migracje bez zmian. Zasada z M1
obowiązuje: migracje zgodne wstecz (expand/contract); dzisiejszy ekran działa na nowym schemacie, a
nowy ekran na starej bazie (macierz zgodności, ADR-024 pkt 6). Typy: tylko dopisane wpisy funkcji N7
w `src/integrations/supabase/types.ts` (ADR-024 pkt 4).

### Integracje

Bez nowych usług. Edge function `update-b2b-order` woła nową funkcję bazy tokenem użytkownika, a przy
`PGRST202` (stara baza, np. po wdrożeniu przez Lovable bez publikacji) zapisuje jak dziś przez klienta
`service_role` z kontrolą błędów usuwania i wstawiania; logika w `zamiana-pozycji.ts` testowalnym w
Vitest (ADR-024 pkt 5). Geokodowanie adresu przy przypisaniu trasy jak dziś, przed wywołaniem funkcji
(błąd daje puste współrzędne).

### Bezpieczeństwo

- **Uprawnienia bez zmian ról:** funkcje INVOKER wykonują te same zapisy jako wołający, więc działają
  polityki N3–N6, strażnicy (`current_user = 'authenticated'`) i trigger stanu (ADR-022 pkt 2).
  Nowe reguły tylko z kart: 0 zmienionych wierszy stanu = błąd i wycofanie (poza stanem docelowym
  już osiągniętym), kierowca z aktualną rolą `driver`/`logistics` prowadzący auto (także przy wydaniu
  przez magazyn), punkt klienta `b2b`/`b2b_virtual` najstarszy, odrzucenie ponownego potwierdzenia.
- **DEFINER tylko trzy razy:** w `public` `lista_kierowcow` (wołający `logistics`, `warehouse`,
  zarząd; wynik bez ról i e-maili) i `zamien_pozycje_zamowienia_b2b` (`is_admin_or_ceo`), wzorzec
  ADR-014 (ADR-022 pkt 3); w `private` licznik `nastepny_numer_partii` (ADR-023 pkt 1), niewystawiony
  w API, wołany z triggera i funkcji korekt, zwraca tylko numer.
- **Numer partii:** zapis z ekranu nie wybiera numeru (trigger), więc nie podrobi numeru `ADJ-`;
  licznik DEFINER czyta wszystkie partie tylko w celu wyliczenia numeru.
- **Funkcja serwerowa:** bez interpolacji danych żądania w SQL (B-615), dane jako parametry `jsonb`;
  autoryzacja z N1 bez zmian; `service_role` tylko w zapisie zapasowym jak dziś.
- **Dane osobowe:** bez nowego dostępu (imię kierowcy i auto jak dziś, podpis i adres punktu jak
  dziś); komunikaty błędów bez identyfikatorów i parametrów. Repo publiczne: w testach tylko fikstury
  z seeda, bez haseł, PIN-ów i adresów e-mail kont testowych w dokumentach.
- **Dowody:** pgTAP każdej funkcji z testem pozytywnym, negatywnymi dla ról spoza uprawnionych,
  konta z rolą usuniętą w transakcji testu i `anon`, licznikiem wierszy wszystkich tabel operacji i
  testem „wszystko albo nic”; `rls_macierz.sql` bez zmian; `katalog.sql` tylko obiekty N7; testy
  jednostkowe hooków (funkcja, `PGRST202` → zapas, inny błąd → bez zapasu); e2e wszystkich paneli.
- **Sekrety:** bez zmian; tylko klucze lokalnego Supabase z `supabase status` w jobach CI.

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD
to Lovable + stara baza Supabase Cloud bez dostępu agentów. N7 niczego nie wdraża, nie stosuje
migracji w chmurze i nie wdraża funkcji serwerowej (ADR-024 pkt 9). Zmiana `src/` i
`supabase/functions/` trafi do Lovable przez synchronizację; publikacja tylko decyzją właściciela.

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-021](adr/ADR-021-migracja-i-ekrany-n6-zgodne-wstecz.md));
N7 korzysta z wyjątku od Zasady M1 z [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md),
blokady stanu z [ADR-011](adr/ADR-011-funkcja-stanu-i-serializacja-wydan.md), grantów z
[ADR-013](adr/ADR-013-granty-funkcji-security-definer-n4.md), kontroli wywołującego z
[ADR-014](adr/ADR-014-kontrola-wywolujacego-w-rpc-n4.md) i reguł dostaw z ADR-019–ADR-021. Nowe:

- [ADR-022](adr/ADR-022-operacje-wieloetapowe-w-funkcjach-bazy-n7.md): funkcje operacji SECURITY
  INVOKER (polityki i strażnicy N3–N6 działają), dwa wyjątki DEFINER w `public`, liczba zmienionych wierszy,
  kierowca z rolą, kontrola `_type` w `safe_dispatch_move` (obszar Auth i RLS).
- [ADR-023](adr/ADR-023-numer-partii-nadawany-w-bazie-n7.md): licznik numeru partii (smak, dzień
  `Europe/Warsaw`), trigger tylko dla zapisu z ekranu, numery `ADJ-` funkcji korekt nienadpisywane
  (uwaga review W-34 Z3), funkcje korekt (obszar Migracje, Auth i RLS).
- [ADR-024](adr/ADR-024-migracje-i-zapis-zapasowy-n7-zgodne-wstecz.md): cztery migracje w kolejnych
  zadaniach, rozpoznanie `PGRST202`, zapis zapasowy, typy w `types.ts`, funkcja serwerowa na starej
  bazie, macierz zgodności, `katalog.sql`, cofnięcie (obszary Migracje i Integracje).

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N6 to M9, więc N7 to kamień M10. Szkielet istnieje z
cyklu M1 (`T1`), więc nie ma kamienia szkieletu. M10 to ścieżka towaru od produkcji do odbiorcy, w
której każdy etap zapisuje się w całości: produkcja rejestruje partię z numerem z bazy i poprawia jej
ilość, magazyn wydaje towar albo logistyk ładuje i przypisuje trasę kierowcy z rolą, kierowca lub
logistyk potwierdza dostawę, odbiorca potwierdza odbiór, a administrator koryguje mroźnię i edytuje
zamówienie hurtowe. Każde zadanie kamienia to pionowy przekrój jednej grupy operacji (migracja,
pliki ekranu, testy od API i od paneli, karty stanu obecnego).

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M10 | Operacje wieloetapowe i numeracja partii | Cztery migracje N7 (ADR-022–024); zmienione pliki `src/` z „Zakresu autoryzacji” i `update-b2b-order`; testy B-601 bez `test.fails`; pgTAP każdej nowej funkcji (pozytywne, negatywne, „wszystko albo nic”); testy jednostkowe zapisu zapasowego; test współbieżny numeru partii; e2e F-08, F-09, F-14–F-18, F-23 zielone; `rls_macierz.sql` bez zmian; `katalog.sql` tylko dla obiektów N7; karty F-08, F-09, F-14–F-18, F-23 z „Było → ma być”; dokumentacja wydania N7 z macierzą zgodności; CI zielone | W-34, W-35, W-36, W-37, W-38, W-39, W-40, W-41 | Plan zaakceptowany przez właściciela |

Poza zakresem kamienia: data przydatności i kuwety 2 kg, etykiety i QR; zmiana istniejących numerów
partii i wag; data „dziś” w czasie polskim w punktach trasy (B-602, B-603: N8); przeniesienie
wydawania do logistyki, usunięcie roli kierowcy; dostępność towaru przy edycji zamówienia (W-T50);
zmiany zasad N6; nowe teksty i wygląd; stosowanie migracji w chmurze, publikacja w Lovable,
wdrażanie funkcji serwerowej; usunięcie zapisu zapasowego (zlecenie nowej bazy produkcyjnej).

### Zarys zadań dla etapu `06-zadania`

Cztery grube zadania (ID dalej od `T15`), wszystkie `milestone: M10 Operacje wieloetapowe i
numeracja partii`, `typ: bug`, `stack: [supabase, react]`, `db_migracja: true`, w łańcuchu
`T16 → T17 → T18 → T19` (wspólne `katalog.sql`, `types.ts`, kolejność znaczników migracji;
`useLogistics.ts` w T17 i T18). Raport każdego zadania `docs/07-realizacja/T-NR.md` z numerem issue.

| ID | Tytuł | Wymagania i kryteria | Pliki (własne) | Kategoria |
|---|---|---|---|---|
| T16 | Partie i korekty mroźni w jednej operacji z numerem z bazy | W-34/K1–K7, W-35/K1–K6, W-36/K1–K4; W-41/K1 (`numer-partii.test.ts`), K2–K4, K10 dla swoich funkcji, K8 dla F-08, F-14 | `_n7_partie.sql`; `src/hooks/useBatches.ts`, `src/types/production.ts`, usunięcie `src/contexts/ProductionContext.tsx`; `types.ts` (wpisy T16); `supabase/tests/n7_partie.sql`; `tests/jednostkowe/numer-partii.test.ts`, `partie-operacje.test.ts`; `tests/integracja/numer-partii-wspolbieznosc.test.ts`; `e2e/operacje/F-14-produkcja.spec.ts`, `e2e/admin/F-08-korekty-dziennik.spec.ts`; karty F-08, F-14 | baza |
| T17 | Wydanie, załadunek i przypisanie trasy w jednej operacji, lista kierowców z rolą | W-37/K1–K6, W-38/K1–K9; W-41/K2–K4, K10 dla swoich funkcji, K8 dla F-15, F-16 | `_n7_wydanie_i_trasy.sql`; `src/hooks/useInventory.ts`, `src/hooks/useLogistics.ts` (`useDispatchToVehicle`, `useAssignToDriver`), `src/components/logistics/POSOrderResolver.tsx`, `src/hooks/useDrivers.ts`; `types.ts` (wpisy T17); `supabase/tests/n7_wydanie_trasy.sql`; `tests/jednostkowe/wydanie-trasy-operacje.test.ts`; e2e F-15, F-16; karty F-15, F-16 | baza |
| T18 | Potwierdzenie dostawy i odbioru w jednej operacji | W-39/K1–K7; W-41/K7, K2–K4, K10 dla swoich funkcji, K8 dla F-17, F-18, F-23 | `_n7_dostawy.sql`; `src/hooks/useDeliveries.ts`, `src/hooks/useLogistics.ts` (`useConfirmLogisticsDelivery`), `src/hooks/useIncomingDeliveries.ts`; `types.ts` (wpisy T18); `supabase/tests/n7_dostawy.sql`, `rls_dostawy_odbior.sql` (tylko K7); `tests/jednostkowe/dostawy-operacje.test.ts`; e2e F-17, F-18, F-23 (bez zmian oczekiwań); karty F-17, F-18, F-23 | baza |
| T19 | Edycja zamówienia hurtowego w jednej operacji i dokumentacja wydania N7 | W-40/K1–K6; W-41/K5, K6, K9, K10 (macierz w dokumentacji) i K2–K4 dla swojej funkcji, K8 dla F-09 | `_n7_zamowienie_b2b.sql`; `supabase/functions/update-b2b-order/index.ts`, nowy `zamiana-pozycji.ts`; `types.ts` (wpis T19); `supabase/tests/n7_zamowienie_b2b.sql`; `tests/jednostkowe/zamowienie-b2b-operacje.test.ts`; `tests/integracja/edge-update-b2b-order.test.ts` (nowe przypadki, autoryzacja bez zmian oczekiwań); e2e F-09; karta F-09; `docs/wydanie/techniczna/wydanie-N7.md`, `docs/wydanie/produktowa/N7.md` | bezpieczenstwo |

Pliki współdzielone w łańcuchu (każde zadanie zmienia tylko swoje wiersze, po merge'u poprzedniego):
`supabase/tests/katalog.sql`, `src/integrations/supabase/types.ts`,
`tests/jednostkowe/pomocnicze/atrapa-supabase.ts` (rozszerzenie o `rpc` z `PGRST202` w T16, bez
zmiany zachowania istniejących testów). Wszystkie kryteria są sprawdzalne testem, komendą w CI albo
review diffu („Kryteria do potwierdzenia”: brak).

## Zadania właściciela

N7 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”).

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-022, ADR-023, ADR-024) i odpowiedź na pytania 1–2 niżej | `06-zadania` | Wiadomość do orkiestratora; bez odpowiedzi obowiązują propozycje |
| Nie zatwierdzać w Lovable zastosowania migracji N7 w bazie, jeśli Lovable je zaproponuje | do zlecenia nowej bazy produkcyjnej | ADR-024 pkt 9 |
| Nie publikować w Lovable bez osobnej decyzji; przy decyzji uwzględnić wiersz „Nowy ekran × Stara baza” macierzy zgodności (także funkcja serwerowa, którą Lovable może wdrożyć sam) | po odbiorze N7 | Dokumentacja wydania N7 opisuje skutki publikacji |
| Odbiór N7 na wynikach CI, raportach zadań i dokumentacji wydania | zamknięciem zlecenia | Scenariusze O-1–O-9; bez sprawdzenia ręcznego (decyzja 2026-12-05) |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N7 (ADR-002); N7 nie ma stagingu ani wdrożenia |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Stara baza w chmurze bez N7 | Operacje dalej mogą zapisać się częściowo, numer partii losowy | Przyjęte przez właściciela (specyfikacja); zapis zapasowy z kontrolą błędów; naprawa przez nową bazę produkcyjną | właściciel |
| Zapis zapasowy po częściowo udanej funkcji | Podwójne ruchy i zlecenia | Zapas tylko przy `PGRST202` (ADR-024 pkt 2); test jednostkowy „inny błąd → bez zapasu” dla każdego hooka i `zamiana-pozycji.ts` | worker T16–T19, reviewer |
| Funkcja szersza albo węższa niż dzisiejsze polityki | Rola dostaje więcej albo traci przebieg | INVOKER (ADR-022 pkt 2), `rls_macierz.sql` bez zmian, testy N3–N6 i e2e wszystkich paneli zielone, pgTAP ról spoza uprawnionych | worker T16–T19, reviewer |
| Trigger numeru nadpisuje numery `ADJ-`, seed albo fikstury | Inwentaryzacja dalej błędna, czerwone testy | Nadpisywanie tylko dla `current_user = 'authenticated'` (ADR-023 pkt 2); pgTAP zapisu jako `postgres`/`service_role` i funkcji korekt | worker T16, reviewer |
| Współbieżne rejestracje tego samego smaku | Kolizja numeru | Blokada doradcza (smak, dzień); test integracyjny współbieżny | worker T16 |
| Sprawdzanie 0 wierszy odrzuca poprawne przebiegi | Logistyk lub odbiorca dostaje błąd mimo poprawnego stanu | Stan docelowy już osiągnięty = bez błędu (ADR-022 pkt 2); testy N6 i e2e F-16–F-18, F-23 bez zmian oczekiwań | worker T17, T18, reviewer |
| Lista kierowców przez DEFINER odsłania dane | Wyciek ról lub e-maili | Wynik tylko imię i auto; kontrola wołającego; pgTAP odmowy dla innych ról i `anon` | worker T17, reviewer |
| Kierowca bez roli w liście magazynu | Wydanie przez magazyn odrzucone, choć dziś przechodzi | Zgodne z odpowiedzią 5; lista pokazuje tylko kierowców z rolą, więc ekran nie podsuwa takiej osoby | właściciel |
| Lovable wdraża nową funkcję serwerową na starą bazę | Edycja zamówienia nie działa | Zapis zapasowy przy `PGRST202` (ADR-024 pkt 5); test jednostkowy `zamiana-pozycji.ts` | worker T19, reviewer |
| Ręczne wpisy w `types.ts` niezgodne z funkcjami | Błąd typów albo złe argumenty RPC | Wpisy z sygnatur migracji; `pnpm typecheck`; testy jednostkowe sprawdzają nazwę i argumenty `rpc` | worker T16–T19 |
| Sumy md5 w `katalog.sql` zmienione „na ślepo” | Katalog przestaje pilnować niezamierzonych zmian | ADR-024 pkt 8: reszta bez N2–N7 równa na `origin/main`; zmienione obiekty wcześniejszych cykli tylko trzy, z komentarzem | worker T16–T19, reviewer |
| Zdjęcie oznaczeń innych błędów | Utrata dowodów kolejnych napraw | W-41/K5; review diffu oznaczeń | worker T19, reviewer |
| Łańcuch czterech zadań wydłuża N7 | Dłuższy czas kalendarzowy | Szacunek 3–4 dni utrzymany; każde zadanie samodzielne w review | orkiestrator |

### Przewidywane ostrzeżenia advisors po zmianie

Porównanie listy `detail` joba `baza` z ostatnim przebiegiem na kodzie z `main` (metoda T-37, T-43):

- **Może się pojawić (wersja CLI z lintem funkcji SECURITY DEFINER wykonywalnych przez
  `authenticated`):** wpisy dla `public.lista_kierowcow` i `public.zamien_pozycje_zamowienia_b2b`
  (pytanie 2) oraz, jak w N5 i N6, dla `private.nastepny_numer_partii`.
- **Bez zmian:** pozostałe wpisy (N7 nie dodaje polityk). Każdy inny nowy wpis (np.
  `function_search_path_mutable`, `auth_rls_initplan`) jest błędem zadania do poprawy.

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego: scenariusze sprawdza CI na PR zadań T16–T19 (joby `baza`,
`test`, `integracja`, `e2e`, `gitleaks`); właściciel odbiera na wynikach CI, raportach zadań i
dokumentacji wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Rejestracja partii w całości, numer z bazy | Job `baza`: `zarejestruj_partie` dwa razy tego samego smaku; wymuszony błąd ruchu; konto bez roli, z odebraną rolą, `anon`; zapis jako `authenticated` z numerem `LOD-…`/`ADJ-…`; job `integracja`: dwie równoległe rejestracje; job `e2e`: F-14 | Numery `RRRRMMDD-slug-01`, `-02`; po błędzie brak partii i ruchu; odmowa `42501` bez wierszy; numer z ekranu zastąpiony licznikiem; współbieżnie różne kolejne numery; e2e zielone z nowym formatem | W-34/K1–K7 | M10 |
| O-2 | Zmiana ilości z wagą proporcjonalną | Job `baza`: 3 szt./12000 g → 2; partia bez wagi; zmniejszenie poniżej stanu; konto bez roli; job `test`: zapas z wagą R3/R4; job `e2e`: F-14/K3 | Korekta 1 szt. −4000 g; pusta waga; po odrzuceniu ilość bez zmian i brak korekty; odmowa bez zmian | W-35/K1–K6 | M10 |
| O-3 | Inwentaryzacja z dwoma smakami bez partii | Job `baza`: `adjust_freezer_inventory_bulk` z dwoma smakami; dwie korekty tego samego smaku w jednej transakcji; konto spoza zarządu; review diffu `useAdminAdjustment.ts`; job `e2e`: F-08 | Obie korekty zapisane, różne numery `ADJ-…`; odmowa jak po N4; ekran bez zmian | W-36/K1–K4 | M10 |
| O-4 | Wydanie z mroźni w całości | Job `baza`: wydanie 3 z 5; 3 z 2; kierowca bez roli; magazyn bez roli; job `test`: zapas i inny błąd; job `e2e`: F-15 | Zlecenie, pozycja, ruch, punkt i pozycja punktu; przy błędzie brak wierszy w pięciu tabelach; `42501` bez wierszy | W-37/K1–K6 | M10 |
| O-5 | Załadunek, kompletacja i przypisanie trasy w całości | Job `baza`: załadunek z brakiem drugiej pozycji; kompletacja z brakiem smaku; przypisanie do kierowcy z rolą i bez; zamówienie w złym stanie; klient z punktem `b2b_virtual`; `safe_dispatch_move` z nieznanym `_type`; testy N4 i N5 zielone; job `test`: zapas trzech hooków; job `e2e`: F-16 | Etap zapisany w całości albo brak ruchów i stan bez zmian; kierowca bez roli `42501`, towar na aucie logistyka; punkt trasy z lokalizacją klienta; `22023` przed zapisem | W-38/K1–K4, K6–K9 | M10 |
| O-6 | Lista kierowców tylko z rolą | Job `baza`: auta kierowcy, logistyka i konta bez roli; wołający magazyn, logistyka, zarząd, produkcja, konto bez roli, `anon`; job `test`: `PGRST202` → lista jak dziś | Dwie osoby z rolą; odmowa dla ról spoza listy i `anon`; zapas jak dziś | W-38/K5 | M10 |
| O-7 | Potwierdzenie dostawy i odbioru w całości, reguły N6 bez zmian | Job `baza`: pełna dostawa; ilość ponad stan auta; częściowa i „Nie dostarczono”; odbiór z błędem domknięcia; cudza dostawa, inny punkt, konto bez roli; `rls_dostawy_odbior.sql` z odczytem „dane bez zmian” (K7); job `test`: `dostawy-bledy-zapisu.test.ts` bez zmian oczekiwań i nowe testy zapasu; job `e2e`: F-17, F-18, F-23 | Punkt, ruchy i zamówienie razem albo bez zmian; wyniki N6 (W-28/K1, K2) bez zmian; `42501` bez zmian danych | W-39/K1–K7, W-41/K7 | M10 |
| O-8 | Edycja zamówienia hurtowego w całości, także na starej bazie | Job `baza`: 2 → 3 pozycje; nieistniejący smak; konto spoza zarządu, `anon`; job `integracja`: `edge-update-b2b-order.test.ts` (401, 401, 403 bez zmian; edycja przez funkcję); job `test`: `zamiana-pozycji.ts` z `PGRST202` i błędem usuwania; review diffu `index.ts`; job `e2e`: F-09 | 3 pozycje i 3 aktywne rezerwacje; po błędzie stan sprzed edycji; odmowa bez zmian; zapas sprawdza błędy usuwania; brak interpolacji | W-40/K1–K6 | M10 |
| O-9 | Regresja i granice N7 | `grep` oznaczeń w `tests/`, `e2e/`, `supabase/tests/`; `rls_macierz.sql`; `katalog.sql`; pełny przebieg CI na PR T19; log advisors i `db lint`; `git diff origin/main -- src/ supabase/functions/ supabase/migrations/`; karty F-08, F-09, F-14–F-18, F-23; dokumentacja wydania | Brak `test.fails` z B-601; inne oznaczenia (B-114, B-121, B-301, B-320–B-322, B-340, B-401, B-501, B-602) bez zmian, B-609 zielony; macierz bez zmian, `anon` „nie” wszędzie; katalog: reszta jak na `origin/main`; joby zielone, `lint:prog` w progu; advisors bez nowych wpisów poza przewidzianymi; diff tylko w plikach z zakresu; karty i macierz zgodności opisane | W-41/K1–K10 | M10 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M10 cyklu `M8-n7-operacje-wieloetapowe` (zadania T16–T19 i ewentualne QA kamienia).
- Zakres: W-34–W-41 w granicy ADR-005, ADR-022, ADR-023 i ADR-024. Zmiany wyłącznie w:
  - czterech nowych migracjach `supabase/migrations/<znacznik>_n7_partie.sql`,
    `_n7_wydanie_i_trasy.sql`, `_n7_dostawy.sql`, `_n7_zamowienie_b2b.sql`;
  - `src/hooks/useBatches.ts`, `src/hooks/useInventory.ts`, `src/hooks/useLogistics.ts`,
    `src/components/logistics/POSOrderResolver.tsx`, `src/hooks/useDrivers.ts`,
    `src/hooks/useDeliveries.ts`, `src/hooks/useIncomingDeliveries.ts`, `src/types/production.ts`
    (usunięcie `generateBatchNumber` i danych demonstracyjnych używanych tylko przez martwy kontekst),
    usunięcie `src/contexts/ProductionContext.tsx`; bez nowych tekstów, tras i wyglądu;
  - `src/integrations/supabase/types.ts`: tylko dopisanie wpisów funkcji N7 w
    `Database['public']['Functions']` (ADR-024 pkt 4);
  - `supabase/functions/update-b2b-order/index.ts` i nowy
    `supabase/functions/update-b2b-order/zamiana-pozycji.ts`;
  - `supabase/tests/`: nowe `n7_partie.sql`, `n7_wydanie_trasy.sql`, `n7_dostawy.sql`,
    `n7_zamowienie_b2b.sql`; `katalog.sql` tylko obiekty N7 i wiersze trzech zmienianych funkcji;
    `rls_dostawy_odbior.sql` tylko W-41/K7; pozostałe pliki (np. `rls_luki.sql`, `rls_wlasnosc.sql`,
    `rpc_triggery.sql`, `rpc_safe_dispatch_move.sql`) tylko asercje, których oczekiwanie N7 zmienia
    (numer partii z licznika), z opisem w raporcie; `rls_macierz.sql` bez zmian komórek;
  - testach jednostkowych: `tests/jednostkowe/numer-partii.test.ts`, nowe
    `partie-operacje.test.ts`, `wydanie-trasy-operacje.test.ts`, `dostawy-operacje.test.ts`,
    `zamowienie-b2b-operacje.test.ts`, `dostawy-bledy-zapisu.test.ts` tylko przygotowanie atrapy
    („brak funkcji”) bez zmiany oczekiwań, `pomocnicze/atrapa-supabase.ts` (rozszerzenie bez zmiany
    zachowania istniejących testów);
  - testach integracyjnych: nowy `tests/integracja/numer-partii-wspolbieznosc.test.ts`,
    `edge-update-b2b-order.test.ts` (nowe przypadki, oczekiwania autoryzacji bez zmian), inne pliki i
    `tests/integracja/fikstury/` tylko gdy N7 zmienia ich oczekiwanie (opis w raporcie);
  - e2e: `e2e/operacje/F-14-produkcja.spec.ts`, `F-15-magazyn.spec.ts`,
    `F-16-logistyka-kompletacja.spec.ts`, `F-17-logistyka-auto.spec.ts`, `F-18-kierowca-trasa.spec.ts`,
    `e2e/pos-b2b/F-23-potwierdzanie-odbioru-dostaw.spec.ts`, `e2e/admin/F-08-korekty-dziennik.spec.ts`,
    `e2e/admin/F-09-zamowienia-b2b.spec.ts` i `e2e/fikstury/dane-operacje.ts`, `dane-admin.ts`,
    `dane-pos-b2b.ts` (format numeru partii, nowe przypadki; funkcje pomocnicze bez zmiany zachowania
    dla innych testów);
  - kartach `docs/00-analiza/funkcje/F-08.md`, `F-09.md`, `F-14.md`, `F-15.md`, `F-16.md`, `F-17.md`,
    `F-18.md`, `F-23.md` („Było → ma być”);
  - dokumentacji wydania N7 (`docs/wydanie/techniczna/wydanie-N7.md`, `docs/wydanie/produktowa/N7.md`)
    i raportach zadań `docs/07-realizacja/T-NR.md`.
  Zdejmowane oznaczenia: tylko B-601 (`numer-partii.test.ts`); B-604, B-610–B-615 dostają nowe testy
  regresji. Dostępy: lokalny Supabase (`shctl db`) i runnery GitHuba (CI z lokalnym Supabase w
  Dockerze). Płatne usługi: tylko minuty GitHub Actions z limitu konta.
- Inne pliki `src/` (w tym komponenty ekranów, `useAdminAdjustment.ts`, `useAdminB2BOrders.ts`),
  inne edge functions, seed, zależności, istniejące migracje i polityki: zmiana nie jest potrzebna i
  nie jest objęta zakresem. Gdyby czerwony test pokazał, że naprawa wymaga zmiany innego pliku albo
  polityki, worker eskaluje zamiast poszerzać zakres.
- Do kiedy: do odbioru zlecenia N7 przez właściciela.
- Wymaga nowej decyzji właściciela: jakikolwiek dostęp do bazy w chmurze i zastosowanie w niej
  migracji; publikacja albo zmiany w Lovable, wdrożenie funkcji serwerowej; zmiana innych plików
  `src/`, polityk, tabel, seeda, zależności, istniejących migracji; funkcja SECURITY DEFINER poza
  dwiema z ADR-022 pkt 3 i licznikiem `private.nastepny_numer_partii` z ADR-023 pkt 1; uprawnienia szersze niż dziś; usunięcie zapisu zapasowego; naprawy innych
  `B-NNN` (N8–N11).

## Gotowość środowiska

`shctl doctor --json` o 2026-12-06T11:58Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 47 GB, `porty.md` jest. Uwagi bez wpływu na plan: kopia Obsidian `lodovato`
różni się od `origin` i repo `sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e
działają tylko w CI (jak w N1–N6); zmiana `src/`, `supabase/` i `e2e/` uruchamia joby `baza`,
`integracja` i `e2e`.

## Pytania do właściciela

| Nr | Pytanie | Proponowana odpowiedź |
|---|---|---|
| 1 | Specyfikacja mówi o jednej nowej migracji, a plan dzieli N7 na cztery kolejne zadania, każde z własną migracją (partie; wydanie i trasy; dostawy; zamówienie B2B). Zgoda na cztery migracje? | Tak (ADR-024 pkt 1): każde zadanie to osobna, mniejsza zmiana do review i cofnięcia; zasady (zgodność wstecz, tylko lokalnie i w CI, bez zmian tabel i polityk) bez zmian |
| 2 | `db advisors` może zgłosić nowe ostrzeżenia dla dwóch funkcji z szerszym dostępem do odczytu (lista kierowców, zamiana pozycji zamówienia) i funkcji licznika numerów partii, bo wykonują się z uprawnieniami właściciela bazy (W-41/K6 mówi „bez nowych ostrzeżeń”) | Przyjąć jako znane, jak w N4–N6: lista kierowców i zamiana pozycji sprawdzają rolę wołającego na początku i zwracają tylko dane jak dziś (bez nich lista kierowców wymagałaby odsłonięcia ról wszystkich kont); licznik jest niewystawiony w API i zwraca tylko numer partii |

## Następny krok

Właściciel akceptuje plan (ADR-022: operacje w funkcjach bazy z uprawnieniami wołającego; ADR-023:
numer partii z bazy, numery korekt `ADJ-` nienadpisywane; ADR-024: cztery migracje, zapis zapasowy na
starej bazie i macierz zgodności) i odpowiada na pytania 1–2 wiadomością do orkiestratora „akceptuję
plan N7”.
