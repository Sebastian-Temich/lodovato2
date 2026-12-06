# Plan: lodovato, cykl M9-n8-data-lokalna (N8: data „dziś” i data dostawy w strefie Europe/Warsaw)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `514f0ab` (zaakceptowana 2026-12-06 z propozycjami
odpowiedzi 1–7, założenia 8–15 bez zmian, `docs/decyzje.md`) oraz karty
`docs/00-intake/funkcje/W-42.md`–`W-44.md`; W-45 bez karty (kryteria W-45/K1–K9 w specyfikacji).
Wymagania przywołujemy numerami `W-NN`, kryteria kart jako `W-NN/Kn`. Zadania rozpisuje etap
`06-zadania` (`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (M1–M3, T1–T9) i plany N1–N7 w
`docs/cykle/M2-…`–`docs/cykle/M8-n7-operacje-wieloetapowe/04-plan/plan.md` (M4–M10, T10–T19). Ten plan
opisuje tylko zmianę; architektura, środowiska, ADR-001–024 i „Stack (kontrakt)” obowiązują dalej. N8
to naprawa w trybie wyjątku od Zasady M1 (ADR-005): wyłącznie pliki z „Zakresu autoryzacji” niżej.

N8 nie zmienia bazy: ekran liczy dzień polski jedną funkcją i podaje go bazie tak jak dziś, więc ta sama
zmiana działa na starej i nowej bazie (macierz zgodności, ADR-025 pkt 8). Scenariusze odbioru sprawdza
CI (decyzja 2026-12-05); właściciel nic nie robi w chmurze ani w Lovable.

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions). N8 dodaje moduł `src/lib/dataLokalna.ts` (dzień `RRRR-MM-DD` i zakres dnia w
Europe/Warsaw przez `Intl.DateTimeFormat`, data kalendarza przez `date-fns`; ADR-025 pkt 1) i używa go
w pięciu hookach. Tabele, funkcje bazy, polityki, typy, funkcje serwerowe i zależności się nie
zmieniają; seed i fikstury e2e liczą „dziś” tą samą regułą (ADR-026).

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Moduł daty lokalnej | `src/lib/dataLokalna.ts`: `dzisWarszawa`, `zakresDniaWarszawa`, `dataKalendarza` (import z hooków przez `@/lib/dataLokalna`, z fikstur e2e ścieżką względną) | nie dotyczy | W-42, W-43, W-44, W-45 | M11 |
| „Dzisiejsza produkcja” | `/production` → sekcja „Dzisiejsza produkcja” (`TodayProduction.tsx`, bez zmian) → `useTodayBatches` (`src/hooks/useBatches.ts`); API `GET /rest/v1/production_batches` z `production_date=gte.<od>&production_date=lt.<do>` | brak designu: lista bez zmian (F-14, `docs/00-analiza/funkcje/F-14.md`) | W-42 | M11 |
| Punkty auta logistyka | `/logistics` → zakładka „Auto” (`LogisticsVehicle.tsx`, `LogisticsSummary.tsx`, bez zmian) → `useLogisticsDeliveries` (`src/hooks/useLogistics.ts`); API `GET /rest/v1/delivery_points?delivery_date=eq.<dzień>` | brak designu (F-17) | W-42 | M11 |
| „Moja Trasa” kierowcy | `/logistics` → „Moja Trasa” (`DriverDashboard.tsx`, `LogisticsDriverRoute.tsx`, bez zmian) → `useDriverDeliveries` (`src/hooks/useDeliveries.ts`); API j.w. | brak designu (F-18) | W-42 | M11 |
| Wydanie z mroźni | `/warehouse` → „Wydanie towaru” (`TransferForm.tsx`, bez zmian) → `useTransferOut` (`src/hooks/useInventory.ts`); API `rpc/wydaj_z_mrozni` (`_delivery_date`), zapas `delivery_points` (ADR-024) | brak designu (F-15) | W-43 | M11 |
| „Przypisz do kierowcy” | `/logistics` → kolejka kompletacji → `AssignDriverModal.tsx` (bez zmian) → `useAssignToDriver` (`src/hooks/useLogistics.ts`); API `rpc/przypisz_trase` (`_delivery_date`), zapas `delivery_points` | brak designu (F-16) | W-43 | M11 |
| Martwy ekran zapotrzebowań | brak (plik `src/components/warehouse/DemandView.tsx` nieimportowany) → usunięcie (odp. 5) | nie dotyczy | W-43 | M11 |
| Zamówienie hurtowe | `/b2b` → koszyk (`CartDrawer.tsx`, kalendarz bez zmian) → `useSubmitB2BOrder` (`src/hooks/useB2B.ts`); API `rpc/submit_b2b_order` (`_delivery_date`) | brak designu (F-25) | W-44 | M11 |
| Testy N8 jako regresja | job `test` (Vitest jednostkowy), `e2e` (F-14–F-18, F-25 i wszystkie panele), `baza`, `integracja`, `gitleaks` | nie dotyczy | W-45 | M11 |

### Model danych

Bez zmian schematu: bez migracji, bez zmian funkcji bazy (`wydaj_z_mrozni`, `przypisz_trase`,
`submit_b2b_order`, `private.nastepny_numer_partii`), polityk, grantów i
`src/integrations/supabase/types.ts` (ADR-025 pkt 5). Zasada z M1 obowiązuje dalej: migracje zgodne
wstecz (expand/contract); w N8 nie ma żadnej, a walidacja daty dostawy w bazie (odp. 3) wraca w
zleceniu nowej bazy produkcyjnej. `delivery_points.delivery_date DEFAULT CURRENT_DATE` zostaje
(aplikacja zawsze podaje datę). Seed: tylko 16 wyrażeń „dziś” w Europe/Warsaw i komentarz (ADR-026
pkt 1), lokalnie i w CI. Dawne zapisy bez korekty (odp. 4).

### Integracje

Bez zmian. Geokodowanie przy przypisaniu trasy jak dziś. Funkcja serwerowa `update-b2b-order` bez
zmian.

### Bezpieczeństwo

- **Uprawnienia bez zmian:** zmieniają się tylko wartości dat, które ekran wysyła w filtrach i
  argumentach; polityki N2–N7, strażnicy, funkcje INVOKER/DEFINER i granty bez zmian. Obszar „Auth i
  RLS” w specyfikacji: „nie”; `rls_macierz.sql` i `katalog.sql` bez zmian (W-45/K6).
- **Wejście:** daty liczone przez kod, nie wpisywane przez użytkownika; kalendarz jak dziś blokuje dni z
  przeszłości, baza nie waliduje daty (odp. 3).
- **Usunięcie kodu:** `DemandView.tsx` usuwany bez zastępstwa (nieosiągalny z routingu); bez nowych
  tras i tekstów.
- **Dane osobowe:** bez nowych; daty dostaw i produkcji nie są danymi osobowymi. Repo publiczne: w
  testach i dokumentach bez haseł, PIN-ów, adresów e-mail kont testowych i danych osobowych.
- **Sekrety:** bez zmian; w CI tylko klucze lokalnego Supabase.

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD
to Lovable + stara baza Supabase Cloud bez dostępu agentów. N8 niczego nie wdraża i nie zmienia bazy
w chmurze. Zmiana `src/` trafi do Lovable przez synchronizację; publikacja tylko decyzją właściciela,
a po niej naprawa działa na starej bazie bez żadnych kroków w chmurze (ADR-025 pkt 8).

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-024](adr/ADR-024-migracje-i-zapis-zapasowy-n7-zgodne-wstecz.md));
N8 korzysta z wyjątku od Zasady M1 z [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md),
funkcji bazy N7 z [ADR-022](adr/ADR-022-operacje-wieloetapowe-w-funkcjach-bazy-n7.md), numeru partii z
[ADR-023](adr/ADR-023-numer-partii-nadawany-w-bazie-n7.md) i zapisu zapasowego z
[ADR-024](adr/ADR-024-migracje-i-zapis-zapasowy-n7-zgodne-wstecz.md) (wszystkie bez zmian). Nowe:

- [ADR-025](adr/ADR-025-data-lokalna-europe-warsaw-na-ekranie-n8.md): moduł `src/lib/dataLokalna.ts`
  (`Intl`, bez nowej zależności), zakres dnia `gte`/`lt` z przesunięciem liczonym dla chwili północy,
  data punktu trasy w funkcji bazy i zapisie zapasowym, data kalendarza z części lokalnych, baza bez
  zmian, usunięcie `DemandView.tsx`, macierz zgodności (obszar Migracje „do ustalenia” → bez migracji).
- [ADR-026](adr/ADR-026-dane-testowe-z-dniem-polskim-n8.md): seed i fikstury e2e z dniem polskim tą
  samą funkcją, `dane-admin.ts` i `playwright.config.ts` bez zmian, dowód nocnego okna przez
  `page.clock`, e2e B-603 ze strefą polską, testy jednostkowe stref (ryzyko testów i zmiany czasu).

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N7 to M10, więc N8 to kamień M11. Szkielet istnieje z
cyklu M1 (`T1`), więc nie ma kamienia szkieletu. M11 to pionowy przekrój „dzień polski” od ekranu do
danych: trzy listy „dziś”, dwa zapisy punktu trasy i zamówienie hurtowe liczą datę jedną funkcją, a
seed, fikstury i testy potwierdzają to o każdej godzinie przebiegu.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M11 | Data „dziś” i data dostawy w Europe/Warsaw | `src/lib/dataLokalna.ts`; pięć hooków z listy specyfikacji na nowej funkcji; `DemandView.tsx` usunięty; testy B-602 (4) i B-603 (1) bez `test.fails`; testy funkcji (lato, zima, dni zmiany czasu, ostatnia chwila dnia, inne strefy procesu) i zapisu zapasowego; seed i fikstury e2e z dniem polskim; e2e nocnego okna F-14, F-17, F-18 i e2e B-603 F-25; e2e F-14–F-18, F-25 zielone; karty F-14–F-18, F-25 z „Było → ma być”; dokumentacja wydania N8 z macierzą zgodności; CI zielone, bez migracji | W-42, W-43, W-44, W-45 | Plan zaakceptowany przez właściciela |

Poza zakresem kamienia: walidacja daty dostawy w bazie i każda zmiana bazy (odp. 3); korekta dawnych
dat (odp. 4); wczorajsze niedokończone punkty po północy (odp. 6); miejsca z czasem urządzenia (filtr
„dziś” w przeglądzie punktów, najwcześniejsza data kalendarza, nagłówki, okresy raportów klienta,
wyświetlanie dat zamówień; odp. 7); numer zapasowy partii `LOD-rok-…` na starej bazie; reguła
dojrzewania 18 h (T-13, N10); niestabilne e2e F-09/K3, F-15/K3 (N10, chyba że zmiana testów je
stabilizuje); `tsconfig` dla `tests/` i `e2e/`; nowe teksty i wygląd; publikacja w Lovable.

### Zarys zadań dla etapu `06-zadania`

Jedno grube zadanie (ID dalej od `T19`): zmiana ekranu, seed i fikstury muszą wejść razem, bo inaczej
e2e czerwienieją w nocnym oknie albo testy ekranu i danych się rozjeżdżają; wydzielenie seeda i e2e do
drugiego zadania dałoby dwa PR-y z tymi samymi plikami fikstur i specyfikacji e2e (specyfikacja:
„plan może wydzielić drugie zadanie”, rozstrzygnięcie: nie). Szacunek: 1 dzień z review i CI.

| ID | Tytuł | Wymagania i kryteria | Pliki (własne) | Kategoria |
|---|---|---|---|---|
| T20 | Data „dziś” i data dostawy w Europe/Warsaw, dane testowe z dniem polskim i dokumentacja wydania N8 | W-42/K1–K6, W-43/K1–K5, W-44/K1–K4, W-45/K1–K9 | wszystkie pliki z „Zakresu autoryzacji” | frontend |

`T20`: `milestone: M11 Data dziś i data dostawy w Europe/Warsaw`, `typ: bug`, `stack: [react,
supabase]`, `db_migracja: true` (zmiana seeda, bez migracji; job `baza` i `supabase db reset` od
zera), raport `docs/07-realizacja/T-NR.md` z numerami przebiegów CI, `git diff origin/main --
supabase/seed.sql`, porównaniem `db advisors` (bez nowych wpisów) i listą zdjętych oznaczeń. Wszystkie
kryteria są sprawdzalne testem, komendą w CI albo review diffu („Kryteria do potwierdzenia”: brak).

## Zadania właściciela

N8 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”).

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-025, ADR-026) | `06-zadania` | Wiadomość do orkiestratora |
| Nie publikować w Lovable bez osobnej decyzji; przy decyzji uwzględnić macierz zgodności (po publikacji naprawa działa na starej bazie bez zmian w chmurze) | po odbiorze N8 | Dokumentacja wydania N8 opisuje skutki publikacji |
| Odbiór N8 na wynikach CI, raporcie zadania i dokumentacji wydania | zamknięciem zlecenia | Scenariusze O-1–O-8; bez sprawdzenia ręcznego (decyzja 2026-12-05) |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N8 (ADR-002); N8 nie ma stagingu ani wdrożenia |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Produkcja w Lovable ze starym ekranem do publikacji | B-602 i B-603 dalej na produkcji | Przyjęte przez właściciela (specyfikacja); naprawa działa od publikacji bez zmian w bazie (ADR-025 pkt 8) | właściciel |
| Zakres dnia przy zmianie czasu | Partie z godziny na granicy dnia na złej liście | Przesunięcie liczone dla chwili północy (ADR-025 pkt 1); testy 29 marca i 25 października 2026, ostatnia chwila dnia (W-42/K4) | worker T20, reviewer |
| Seed i fikstury rozjeżdżają się z ekranem w przebiegu 22:00–24:00 UTC | Czerwone e2e w nocy przy poprawnym kodzie | Jedna funkcja dla ekranu i fikstur, seed w Europe/Warsaw (ADR-026 pkt 1–2); e2e nocnego okna z `page.clock` (pkt 3) | worker T20 |
| `page.clock` psuje logowanie albo odświeżanie sesji | Test nocnego okna niestabilny | Zegar w przeszłości względem tokenu; zapas: zegar ustawiany po zalogowaniu (ADR-026 pkt 3); opis w raporcie | worker T20 |
| Zmiana seeda zmienia wynik pgTAP lub testów integracyjnych | Czerwone joby `baza`, `integracja` | Testy liczą własne daty `current_date` spójnie w bazie; przy czerwieni eskalacja zamiast zmiany testów (ADR-026 pkt 1) | worker T20 |
| Formatowanie `Intl` różne w WebKit i Chromium | Inny ciąg daty w Safari | `formatToParts` zamiast formatu lokalizacji (ADR-025 pkt 1); e2e chromium i webkit | worker T20 |
| Ekrany z czasem urządzenia przy użytkowniku spoza Polski | Inny dzień w filtrze i kalendarzu niż na listach | Przyjęte (odp. 7); w Polsce ten sam dzień | właściciel |
| Usunięcie `DemandView.tsx` usuwa coś potrzebnego | Brak ekranu | Plik nieimportowany (`grep`); `pnpm build`, `pnpm typecheck` i e2e F-15 zielone (W-43/K5) | worker T20, reviewer |
| Zdjęcie oznaczeń innych błędów | Utrata dowodów kolejnych napraw | W-45/K5; review diffu oznaczeń | worker T20, reviewer |
| Niestabilne e2e F-09/K3, F-15/K3 (backlog N6 #62) | Ponowny przebieg CI | Ponowny przebieg opisany w raporcie (W-45/K6); stabilizacja w N10 | orkiestrator |

### Przewidywane ostrzeżenia advisors po zmianie

N8 nie zmienia schematu, więc lista `detail` joba `baza` ma być identyczna jak na `origin/main`
(porównanie w raporcie, metoda T-37, T-43); każdy nowy wpis to błąd zadania.

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego: scenariusze sprawdza CI na PR zadania T20 (joby `lint`,
`typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks`); właściciel odbiera na wynikach CI,
raporcie zadania i dokumentacji wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Listy „dziś” po północy w Polsce | Job `test`: `dzis-utc.test.ts` z `vi.setSystemTime` 2026-07-01T22:30Z i w południe; partie z 12:00Z i 22:30Z | Partia z 22:30Z na liście, z 12:00Z nie; filtr punktów kierowcy i logistyka `2026-07-02`; w południe wynik jak dziś; 4 testy B-602 bez `test.fails` | W-42/K1–K3, W-45/K1 | M11 |
| O-2 | Funkcja daty przez cały rok i w każdej strefie | Job `test`: `data-lokalna.test.ts` — zima 2026-01-15T23:30Z, 2026-03-29, 2026-10-25, 23:59:59,500 czasu polskiego, `TZ=UTC` i `TZ=America/New_York` | Dzień polski; zakres 23 i 25 godzin; ostatnia chwila w zakresie; wynik niezależny od strefy procesu | W-42/K4, K5, W-45/K2 | M11 |
| O-3 | Nocne okno w przeglądarce | Job `e2e`: F-14, F-17, F-18 z `page.clock` na ostatnie 23:30 UTC, dane dnia polskiego i kontrola z dniem UTC | Dzisiejsza produkcja, punkty auta i „Moja Trasa” pokazują dane dnia polskiego, kontroli nie; chromium i webkit zielone | W-42/K6, W-45/K4 | M11 |
| O-4 | Punkt trasy z dniem polskim na nowej i starej bazie | Job `test`: `wydanie-trasy-operacje.test.ts` dla `useTransferOut` i `useAssignToDriver` o 2026-07-01T22:30Z, `rpc` i atrapa `PGRST202`; istniejące testy; job `e2e`: F-15, F-16 | `_delivery_date` i zapis zapasowy `2026-07-02`; istniejące testy bez zmian oczekiwań; e2e: punkt z dzisiejszą datą polską | W-43/K1–K3 | M11 |
| O-5 | Bez migracji, martwy ekran usunięty | `git diff origin/main -- supabase/migrations/ supabase/functions/ src/integrations/`; `DemandView.tsx`; `pnpm build`, `pnpm typecheck`; job `e2e`: F-15 | Brak zmian migracji, funkcji serwerowych i typów; plik nie istnieje; build, typy i e2e zielone | W-43/K4, K5, W-45/K7 | M11 |
| O-6 | Data dostawy zamówienia hurtowego | Job `test`: `data-dostawy-b2b.test.ts` (strefa Europe/Warsaw, UTC, America/New_York, `new Date(2026, 6, 3)`); job `e2e`: F-25 z `timezoneId: 'Europe/Warsaw'`; `supabase/tests/rpc_b2b.sql` | `_delivery_date = '2026-07-03'` w każdej strefie; zamówienie w bazie z dniem klikniętym w kalendarzu; test B-603 bez `test.fails`; F-25/K1–K3 i `rpc_b2b.sql` zielone bez zmian oczekiwań | W-44/K1–K4, W-45/K1 | M11 |
| O-7 | Seed i fikstury z dniem polskim | `git diff origin/main -- supabase/seed.sql e2e/fikstury/`; `grep` „dziś” UTC w `e2e/`; job `baza` (`supabase db reset` od zera) | W seedzie zmienione tylko 16 wyrażeń `current_date` i komentarz linii 22; fikstury liczą dzień funkcją z `src/lib/dataLokalna.ts`; `dane-admin.ts` bez zmian; reset i pgTAP zielone | W-45/K3, K4 | M11 |
| O-8 | Regresja i granice N8 | `grep` oznaczeń w `tests/`, `e2e/`, `supabase/tests/`; pełny przebieg CI na PR T20; log advisors; `rls_macierz.sql`, `katalog.sql`; `git diff origin/main -- src/`; karty F-14–F-18, F-25; dokumentacja wydania N8 | Brak `test.fails` B-602, B-603; inne oznaczenia (B-114, B-121, B-301, B-320–B-322, B-340, B-401, B-501) bez zmian, testy N7 i B-609 zielone; joby zielone, `lint:prog` w progu; advisors jak na `origin/main`; macierz i katalog bez zmian; diff `src/` tylko w plikach z zakresu; karty z „Było → ma być”; macierz zgodności opisana | W-45/K1, K5–K9 | M11 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M11 cyklu `M9-n8-data-lokalna` (zadanie T20 i ewentualne QA kamienia).
- Zakres: W-42–W-45 w granicy ADR-005, ADR-025 i ADR-026. Zmiany wyłącznie w:
  - nowym `src/lib/dataLokalna.ts`;
  - `src/hooks/useBatches.ts` (`useTodayBatches`), `src/hooks/useDeliveries.ts`
    (`useDriverDeliveries`), `src/hooks/useLogistics.ts` (`useLogisticsDeliveries`,
    `useAssignToDriver`), `src/hooks/useInventory.ts` (`useTransferOut`), `src/hooks/useB2B.ts`
    (`useSubmitB2BOrder`): tylko obliczenie daty i filtr zakresu dnia; bez nowych tekstów, tras i
    wyglądu;
  - usunięciu `src/components/warehouse/DemandView.tsx`;
  - `supabase/seed.sql`: tylko 16 wyrażeń `current_date` w liniach 232–239 i 346–353 oraz komentarz w
    linii 22 (ADR-026 pkt 1);
  - testach jednostkowych: `tests/jednostkowe/dzis-utc.test.ts`, `data-dostawy-b2b.test.ts`,
    `wydanie-trasy-operacje.test.ts` (pomocnik `dzis` i nowe przypadki, bez zmiany oczekiwań
    istniejących testów), nowe `data-lokalna.test.ts` i ewentualnie `data-dostawy-b2b-strefy.test.ts`,
    `pomocnicze/atrapa-supabase.ts` tylko gdy potrzebne (rozszerzenie bez zmiany zachowania
    istniejących testów);
  - e2e: `e2e/fikstury/dane-operacje.ts`, `e2e/fikstury/dane-pos-b2b.ts` (funkcje dat),
    `e2e/operacje/F-14-produkcja.spec.ts`, `F-15-magazyn.spec.ts`,
    `F-16-logistyka-kompletacja.spec.ts`, `F-17-logistyka-auto.spec.ts`, `F-18-kierowca-trasa.spec.ts`,
    `e2e/pos-b2b/F-25-katalog-i-zamowienie-b2b.spec.ts`;
  - kartach `docs/00-analiza/funkcje/F-14.md`, `F-15.md`, `F-16.md`, `F-17.md`, `F-18.md`, `F-25.md`
    („Było → ma być”);
  - dokumentacji wydania N8 (`docs/wydanie/techniczna/wydanie-N8.md`, `docs/wydanie/produktowa/N8.md`)
    i raporcie zadania `docs/07-realizacja/T-NR.md`.
  Zdejmowane oznaczenia: tylko B-602 (4 × `test.fails` w `dzis-utc.test.ts`) i B-603 (1 × w
  `data-dostawy-b2b.test.ts`). Bez migracji, bez zmian `supabase/migrations/`, `supabase/functions/`,
  `supabase/tests/`, `tests/integracja/`, `src/integrations/supabase/types.ts`,
  `e2e/fikstury/dane-admin.ts`, `playwright.config.ts`, `package.json` i lockfile'a. Dostępy: lokalny
  Supabase (`shctl db`) i runnery GitHuba (CI z lokalnym Supabase w Dockerze). Płatne usługi: tylko
  minuty GitHub Actions z limitu konta.
- Inne pliki `src/` (w tym komponenty ekranów i miejsca z czasem urządzenia z odp. 7), inne testy,
  polityki i zależności: zmiana nie jest potrzebna i nie jest objęta zakresem. Gdyby czerwony test
  pokazał, że naprawa wymaga zmiany innego pliku, worker eskaluje zamiast poszerzać zakres.
- Do kiedy: do odbioru zlecenia N8 przez właściciela.
- Wymaga nowej decyzji właściciela: jakikolwiek dostęp do bazy w chmurze; migracja i każda zmiana bazy
  (w tym walidacja daty w `submit_b2b_order`); korekta dawnych dat; publikacja albo zmiany w Lovable;
  zmiana innych plików `src/`, seeda poza wyrażeniami „dziś”, testów pgTAP i integracyjnych,
  zależności; przeniesienie miejsc z czasem urządzenia na czas polski; naprawy innych `B-NNN`
  (N9–N11).

## Gotowość środowiska

`shctl doctor --json` o 2026-12-06T16:18Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 46 GB, `porty.md` jest, kopie Obsidian czyste. Uwaga bez wpływu na plan: repo
`sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e działają tylko w CI (jak w
N1–N7); zmiana `src/`, `supabase/seed.sql` i `e2e/` uruchamia joby `baza`, `integracja` i `e2e`.

## Pytania do właściciela

Brak: decyzje planu wynikają z odpowiedzi 1–7 i założeń 8–15 specyfikacji.

## Następny krok

Właściciel akceptuje plan (ADR-025: jedna funkcja daty polskiej na ekranie, baza bez zmian, macierz
zgodności; ADR-026: seed i fikstury z dniem polskim, dowód nocnego okna w CI; jedno zadanie T20 w
kamieniu M11) wiadomością do orkiestratora „akceptuję plan N8”.
