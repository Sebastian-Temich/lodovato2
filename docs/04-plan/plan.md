# Plan: N13 Porządki, zmiany na żywo i test całego łańcucha

Źródło: `docs/00-intake/specyfikacja.md` w rewizji 5d518b2. Wymagania przywołujemy numerami `W-NN`.
Etap `04-plan`: krótka architektura i plan kamieni milowych w jednym dokumencie. Zadania rozpisuje
etap `06-zadania` (`docs/06-zadania/zadania.yaml`).

Plan opisuje zmianę względem architektury poprzedniego cyklu
(`docs/cykle/M13-n12-id-design-uprawnienia/04-plan/plan.md`) i powtarza tylko to, co N13 zmienia.
Numeracja: ADR-033–034, kamienie M18–M20, zadania T42–T52 (N12 skończyło na ADR-032, M17, T41).

## Architektura

### Moduły i punkty wejścia

Wszystkie widoki istnieją od N12 (`src/lib/widoki.ts`, aktywny widok w `?widok=`). N13 nie dodaje
tras ani pozycji menu.

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania |
|---|---|---|---|
| Odświeżanie na żywo | Każdy panel po zalogowaniu: `src/components/DashboardLayout.tsx` montuje `useOdswiezanieNaZywo` (ADR-033) | Bez zmian wyglądu | W-71 |
| Kolumna „W trasie” | `/logistics?widok=kompletacja` (`logistyka.kompletacja`), `src/components/logistics/LogisticsPickingQueue.tsx` | `docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/ui_kits/craftos/Logistyka v2.html`, `LogisticsV2.jsx` | W-72 |
| Archiwizacja tras | `/admin?widok=trasy` i `/admin?widok=porzadkowanie`, menu `ArchiveActionMenu`; RPC `archiwizuj_rekord` (ADR-034) | Bez zmian wyglądu | W-73 |
| Pojemność punktu | `/admin?widok=konfiguracja_pos`, `src/components/admin/POSConfigPanel.tsx` | Bez zmian wyglądu | W-74 |
| Drobne błędy B1–B12 | Widoki z karty W-75 (`admin.pulpit`, `b2b.katalog`, `/b2b`, `admin.uprawnienia`, `produkcja.zasilenie`, menu biurowe, `pos.inwentaryzacja`, `pos.stan`, `admin.stan_pos`, `b2b.zamowienia`) | Bez zmian wyglądu | W-75 |
| Uprawnienia kierownika punktu i magazynu | Polityki RLS i funkcja `is_pos_leader_for_location` (ADR-034); ekrany bez zmian | — | W-78 |
| Test łańcucha | `pnpm test:e2e --project=lancuch` (projekt Playwright `lancuch`, `e2e/lancuch/`, tylko chromium), job CI `e2e` | — | W-76 |
| Porządki techniczne | `pnpm typecheck`, `pnpm lint:prog`, migracja contract, repo | — | W-77 |

### Model danych

Migracje są zgodne wstecz (expand/contract): poprzednia wersja aplikacji działa na nowym schemacie.
N13 nie zmienia tabel ani kolumn. Trzy nowe migracje (każda w osobnym zadaniu z `db_migracja: true`):

1. `<ts>_n13_uprawnienia.sql` (T42, ADR-034): funkcja `archiwizuj_rekord`, `is_pos_leader_for_location`
   z warunkiem roli, polityka INSERT `inventory_moves` dla `pos_leader` z warunkiem punktu, polityka
   UPDATE `b2b_orders` i strażnik bez `warehouse`.
2. `<ts>_n13_publikacja_realtime.sql` (T47, ADR-033): dopisanie tabel łańcucha do publikacji
   `supabase_realtime`, idempotentnie.
3. `<ts>_n13_porzadki_bazy.sql` (T51, W-77 pkt 5): krok contract — usunięcie
   `submit_pos_inventory(uuid, jsonb, jsonb, jsonb, uuid)` i `submit_pos_inventory_v2` z 5
   argumentami (ekran woła tylko wersję z 6 argumentami od N9, `usePOSInventory.ts:213`; stara
   aplikacja w Lovable to ta sama wersja kodu), scalenie zdublowanych polityk SELECT `profiles` bez
   zmiany wyniku dla żadnej roli, indeksy `delivery_items(delivery_point_id)` i brakujące z N10.

Seed `supabase/seed.sql` bez zmian; dane testu łańcucha powstają w fiksturach e2e.

### Integracje

Supabase Realtime (Postgres Changes) z `@supabase/supabase-js` już w zależnościach (ADR-033). Edge
function `update-b2b-order`: tylko komunikat błędu bez treści błędu bazy (W-77 pkt 5). Bez nowych usług.

### Bezpieczeństwo

- Auth i RLS (obszar ryzyka `tak`): ADR-034. Archiwizacja przez funkcję SECURITY DEFINER z kontrolą
  roli i listą tabel; administrator nie dostaje ogólnego UPDATE tras. Kierownik punktu: rola i
  przypisanie jednocześnie. Magazyn: bez UPDATE zamówień B2B. Dowody: pgTAP z testami pozytywnymi i
  negatywnymi dla 8 ról (`n13_uprawnienia.sql`) i integracja prezesa.
- Realtime: zdarzenie tylko unieważnia zapytanie, dane wracają przez zapytanie ekranu z RLS SELECT
  (ADR-033 pkt 3); Realtime i tak filtruje zdarzenia politykami SELECT.
- Sekrety i dane osobowe: bez nowych; testy łańcucha używają kont z fikstury `e2e/fikstury/konta.ts`
  i danych z fikstur, bez haseł ani e-maili w nowych plikach.

### Środowiska i droga na produkcję

Bez zmian względem poprzednich cykli (ADR-002): LOCAL i CI na lokalnym Supabase (z Realtime: CI
uruchamia `supabase start -x studio,imgproxy,logflare,vector`), brak PREVIEW i STAGING, PROD to
Lovable + stara baza Supabase Cloud bez dostępu agentów. Kod N13 trafi do Lovable przez synchronizację
GitHuba. Na starej bazie bez migracji N13 nowy kod działa: brak tabel w publikacji daje zapas
pollingu 30 s (ADR-033 pkt 4), brak `archiwizuj_rekord` daje zapas UPDATE z kontrolą wierszy
(ADR-034 pkt 2). Publikacja i migracja bazy w chmurze tylko osobną decyzją właściciela.

### Decyzje

- ADR-033 Odświeżanie na żywo między rolami (N13) — `adr/ADR-033-odswiezanie-na-zywo-n13.md`
- ADR-034 Uprawnienia N13 — `adr/ADR-034-uprawnienia-n13.md`

Obowiązują dalej ADR-001–032, w szczególności ADR-002 (lokalny Supabase), ADR-003 i ADR-005 (testy,
zakres napraw), ADR-017 (strażnik zamówień B2B, zmieniony przez ADR-034 pkt 5 tylko dla `warehouse`),
ADR-031 (matryca widoków) i ADR-032 (układy).

## Kamienie milowe

Projekt ma szkielet od M1; N13 nie zaczyna od szkieletu. Kamienie to pionowe przekroje błędów, zmian na
żywo i testu łańcucha; ostatnie zadanie M20 to dokumentacja wydania.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M18 | Błędy i uprawnienia | Archiwizacja tras działa dla zarządu i zawsze zgłasza błąd przy braku zmiany; kierownik punktu tylko w swoim punkcie z rolą; magazyn bez zmian zamówień B2B; kolumna „W trasie”; pojemność punktu; drobne błędy B1–B12. Zadania T42–T46 | W-72, W-73, W-74, W-75, W-78 | Plan zaakceptowany |
| M19 | Zmiany na żywo | Tabele łańcucha w publikacji; jeden mechanizm odświeżania w każdym panelu z zapasem pollingu; dotychczasowe subskrypcje zastąpione. Zadania T47–T48 | W-71 | Plan zaakceptowany (niezależny od M18 poza `katalog.sql`: T47 po T42) |
| M20 | Test łańcucha, porządki i wydanie | Test łańcucha z 7 panelami zielony w CI; błędy wykryte testem naprawione; typy testów, próg lint, dostępność, martwy kod, porządki bazy i repo; dokumentacja wydania. Zadania T49–T52 | W-76, W-77 | M18 i M19 zamknięte |

### Zarys zadań (rozpisuje `06-zadania`)

| ID | Zadanie | Kamień | Wymagania | Zależności | db | Pliki (własne) |
|---|---|---|---|---|---|---|
| T42 | Migracja uprawnień N13 (funkcja archiwizacji, kierownik punktu, magazyn) z pgTAP | M18 | W-73/K3–K4, W-78/K1–K4 | — | tak | `supabase/migrations/<ts>_n13_uprawnienia.sql`, `supabase/tests/n13_uprawnienia.sql`, `supabase/tests/rls_macierz.sql`, `rls_logistyka_b2b.sql`, `katalog.sql` (wpisy N13), `src/integrations/supabase/types.ts` (funkcja) |
| T43 | Archiwizacja tras na ekranie (RPC, kontrola wierszy, toast błędu) i poprawiona fikstura | M18 | W-73/K1, K2, K5, K6 | T42 | nie | `src/hooks/useArchive.ts`, `src/components/common/ArchiveActionMenu.tsx`, `e2e/fikstury/dane-admin.ts`, `e2e/admin/F-13-*.spec.ts`, `tests/integracja/archiwizacja-tras.test.ts`, testy komponentu |
| T44 | Kolumna „W trasie” w Kompletacji | M18 | W-72/K1–K4 | — | nie | `src/hooks/useLogistics.ts` (nowe zapytanie, bez zmiany `useAcceptedOrders`/`usePOSOrders`), `src/components/logistics/LogisticsPickingQueue.tsx`, `e2e/operacje/W-72-*.spec.ts`, testy komponentu |
| T45 | Pojemność punktu i drobne błędy panelu administratora i klienta B2B (B1–B4, B8, B11, B12) | M18 | W-74/K1–K4, W-75/K1–K2 (te pozycje) | — | nie | `src/components/admin/POSConfigPanel.tsx`, `src/components/admin/pulpit/`, `src/components/admin/KPICards.tsx`, `src/hooks/useB2B.ts` (limit alokacji), `src/pages/B2BDashboard.tsx`, `src/hooks/useUprawnieniaWidokow.ts`, `src/components/b2b/EditB2BOrderModal.tsx`, `src/components/b2b/B2BOrderList.tsx`, testy |
| T46 | Drobne błędy produkcji, punktu i menu (B5, B6, B7, B9, B10) | M18 | W-75/K1, K3 (te pozycje) | — | nie | `src/components/production/TodayProduction.tsx`, `src/components/uklad/UkladBiurowy.tsx`, `src/lib/odmiana.ts` (nowy), `src/components/pos/DryStorageForm.tsx`, `src/components/pos/InventoryForm.tsx`, `src/components/admin/AdminPOSOverview.tsx`, `StanWedlugSmaku.tsx`, testy |
| T47 | Migracja publikacji realtime z pgTAP | M19 | W-71/K1, K3 | T42 | tak | `supabase/migrations/<ts>_n13_publikacja_realtime.sql`, `supabase/tests/n13_realtime.sql`, `katalog.sql` (wpis) |
| T48 | Mechanizm odświeżania na żywo w panelach | M19 | W-71/K4, K5 | T47, T44, T45, T46 | nie | `src/hooks/useOdswiezanieNaZywo.ts`, `src/lib/naZywo.ts`, `src/components/DashboardLayout.tsx`, `src/hooks/useB2B.ts` i `src/pages/B2BDashboard.tsx` (usunięcie `useB2BRealtime`), `src/hooks/usePOS.ts` i `src/pages/POSDashboard.tsx` (usunięcie `usePOSRealtime`), `src/hooks/useAdminPOSOverview.ts`, testy |
| T49 | Test łańcucha z 7 panelami i naprawa wykrytych błędów | M20 | W-71/K2, W-76/K1–K7 | T43, T44, T48 | nie | `e2e/lancuch/`, `e2e/fikstury/dane-lancuch.ts`, `playwright.config.ts` (projekt `lancuch` tylko chromium), poprawki wykrytych błędów w plikach z „Zakresu autoryzacji” |
| T50 | Porządki techniczne kodu i testów (typy testów, próg lint, dostępność, martwy kod, niestabilne e2e) | M20 | W-77/K1–K4 | T49 | nie | `tsconfig.test.json` (nowy), `package.json` (skrypt `typecheck`), `scripts/lint-prog.mjs` (próg), pliki z W-77 pkt 1, 3, 4, 7 |
| T51 | Porządki bazy i repo (contract funkcji inwentaryzacji, polityki `profiles`, indeksy, edge function, `.temp`, `[inbucket]`, `.env.example`) | M20 | W-77/K5–K6 | T47 | tak | `supabase/migrations/<ts>_n13_porzadki_bazy.sql`, `supabase/tests/katalog.sql`, `rpc_pos_inventory.sql`, `supabase/functions/update-b2b-order/`, `.gitignore`, `supabase/.temp/` (usunięcie), `supabase/config.toml` (tylko `[inbucket]`, bez portów), `.env.example` |
| T52 | Dokumentacja wydania N13 | M20 | wszystkie (sprawdzenie granic) | T42–T51 | nie | `docs/wydanie/techniczna/wydanie-N13.md`, `docs/wydanie/produktowa/N13.md`, `README.md` („Uruchomienie” bez zmian; „Środowiska” o realtime) |

Pary wspólnych plików rozwiązane zależnością: `katalog.sql` (T42 → T47 → T51), `useB2B.ts` (T45 → T48),
`useLogistics.ts`/Kompletacja (T44 → T48), `uklad/` i `DashboardLayout.tsx` (T46 → T48), e2e i typy
(T49 → T50), `e2e/fikstury/dane-admin.ts` tylko T43.

## Zadania właściciela

N13 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`).

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-033–034, kamienie M18–M20, zadania T42–T52) | `06-zadania` | Wiadomość do orkiestratora |
| Decyzja, co z błędem testu łańcucha wymagającym nowej funkcji | odbiorem N13 | Spec S-Z1: trafia do backlogu jako decyzja |
| Nie publikować w Lovable i nie migrować bazy w chmurze bez osobnej decyzji | po odbiorze N13 | Nowy kod działa na starej bazie dzięki zapasom (ADR-033 pkt 4, ADR-034 pkt 2) |
| Konta prod (nowy Supabase Cloud UE), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod | zleceniem produkcyjnym | Poza N13 (ADR-002); limit połączeń Realtime planu Supabase do sprawdzenia przy tym zleceniu |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Zmiana `is_pos_leader_for_location` odbiera zapis kontu przypisanemu do punktu bez roli kierownika w seedzie lub fiksturach | Czerwone pgTAP/e2e punktów | T42 sprawdza seed i fikstury; pgTAP pozytywne dla `pos_leader` z przypisaniem | orkiestrator (T42) |
| Realtime w CI niestabilny albo wolniejszy niż 15 s | Niestabilny test łańcucha | ADR-033 pkt 4 (zapas pollingu 30 s); T49 mierzy czasy i raportuje; `retries` jak w CI | orkiestrator (T49) |
| Test z 7 kontekstami przekracza czas joba `e2e` | Czerwone CI | Tylko chromium (decyzja właściciela), limit 10 min (W-76/K7), osobny projekt Playwright | orkiestrator (T49) |
| Unieważnienia resetują formularze w trakcie wpisywania | Utrata danych użytkownika | ADR-033 pkt 5, W-71/K4 (Vitest koszyka i inwentaryzacji) | orkiestrator (T48) |
| Test łańcucha wykryje błąd poza zakresem istniejących funkcji | N13 nie domyka łańcucha | S-Z1: zgłoszenie do backlogu i decyzja właściciela; test oznacza krok `test.fixme` z numerem pozycji tylko za zgodą właściciela | właściciel |
| Contract funkcji inwentaryzacji łamie starą aplikację | Błąd inwentaryzacji w Lovable | Stara aplikacja to ten sam kod (woła wersję 6-argumentową od N9); T51 sprawdza `grep` w `src/` i edge functions | orkiestrator (T51) |

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego w odbiorze (decyzja 2026-12-05): scenariusze sprawdza CI na PR
zadań T42–T52; właściciel odbiera na wynikach CI, raportach zadań i dokumentacji wydania. Podgląd
lokalny dwóch paneli obok siebie jest opcjonalny.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Archiwizacja tras przez zarząd | Job `baza` (`n13_uprawnienia.sql`), `integracja` (`archiwizacja-tras.test.ts`), `e2e` (F-13 z trasą innego kierowcy), `test` (menu archiwizacji) na PR T42 i T43 | Administrator i prezes archiwizują i przywracają trasę innego kierowcy; inne role odrzucone; inne kolumny bez zmian; brak zmiany → „Błąd archiwizacji” | W-73/K1–K6 | M18 |
| O-2 | Kierownik punktu i magazyn | Job `baza` (`n13_uprawnienia.sql`, `rls_macierz.sql`, `rls_logistyka_b2b.sql`) i pełne e2e na PR T42 | Ruch tylko z udziałem swojego punktu; przypisanie bez roli bez zapisu; magazyn nie zmienia zamówienia; dotychczasowe testy pozytywne ról zielone | W-78/K1–K4 | M18 |
| O-3 | Kolumna „W trasie” | Job `e2e` (`W-72-*.spec.ts`) i `test` na PR T44 | Załadowane zamówienie i zapotrzebowanie na trasie w „W trasie”; znika po dostawie; liczniki Pulpitu bez zmian | W-72/K1–K4 | M18 |
| O-4 | Pojemność punktu i drobne błędy | Job `test` na PR T45 i T46 | Pole pokazuje wartość wybranego punktu i nie zapisuje bez zmiany; B1–B12 zgodnie z kolumną „Po zmianie”; „1 brak”, „2 braki”, „5 braków” | W-74/K1–K4, W-75/K1–K3 | M18 |
| O-5 | Publikacja i mechanizm na żywo | Job `baza` (`n13_realtime.sql`) na PR T47; job `test` (hook: mapowanie, łączenie 300 ms, zapas 30 s, sprzątanie, formularz bez resetu) na PR T48 | Tabele łańcucha w publikacji; jeden kanał na panel; po błędzie kanału odświeżanie co 30 s; koszyk i inwentaryzacja bez utraty wpisów | W-71/K1, K3–K5 | M19 |
| O-6 | Test całego łańcucha | Job `e2e`, projekt `lancuch` na PR T49 | 7 paneli otwartych, bez przeładowania: partia → mroźnia, zamówienie B2B i zapotrzebowanie → Kompletacja i prezes, etapy → klient i kierowca, dostawa → punkt i klient, liczby prezesa zgodne z ruchami; do 15 s na zmianę; bez `test.fail`/`fixme`; poniżej 10 min | W-71/K2, W-76/K1–K7 | M20 |
| O-7 | Porządki techniczne | Joby `typecheck`, `lint`, `test`, `build`, `baza` na PR T50 i T51; `git ls-files supabase/.temp` | Typy `src/`, `tests/`, `e2e/` zielone; próg lint równy liczbie błędów; nazwy dostępne w panelu admina; martwy kod usunięty; tylko `submit_pos_inventory_v2` z 6 argumentami; `.temp` poza repo | W-77/K1–K6 | M20 |
| O-8 | Granice N13 i dokumentacja wydania | `grep -rnE '^[[:space:]]*(test\.(fails?|fixme)\(|select todo\()' e2e tests supabase/tests src`; `git diff` po T52; dokumentacja wydania | `grep` bez nowych wpisów N13; zmienione tylko pliki z „Zakresu autoryzacji”; istniejące migracje bez zmian; dokumentacja z migracjami, planem cofnięcia, ryzykiem Realtime na produkcji i backlogiem decyzji | W-71–W-78 | M20 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamienie M18, M19, M20 zlecenia N13 (zadania T42–T52 i ewentualne QA kamieni).
- Zakres: W-71–W-78 w granicach ADR-005, ADR-033 i ADR-034. Zmiany wyłącznie w plikach z kolumny
  „Pliki (własne)” zarysu zadań, w szczególności:
  - trzy nowe migracje `supabase/migrations/<ts>_n13_*.sql`; nowe pliki pgTAP
    `supabase/tests/n13_*.sql`; zmiany oczekiwań istniejących plików pgTAP tylko w miejscach z
    „Dodatkowych punktów DoD” specyfikacji (`rls_macierz.sql`, `katalog.sql`,
    `rls_logistyka_b2b.sql`, `rpc_pos_inventory.sql`); `src/integrations/supabase/types.ts` tylko o
    obiekty N13 i bez usuniętych funkcji;
  - `src/`: pliki z zarysu (T43–T48, T50) i poprawki błędów wykrytych testem łańcucha (T49) w
    plikach istniejących funkcji łańcucha (hooki i komponenty paneli: `src/hooks/`, `src/components/{admin,warehouse,logistics,driver,production,pos,b2b,common,uklad}/`, `src/pages/`), każda opisana w raporcie;
    usunięcie martwego kodu z W-77 pkt 4;
  - testy: nowe `tests/jednostkowe/*`, `tests/integracja/archiwizacja-tras.test.ts`, testy komponentów
    zadań, `e2e/lancuch/`, `e2e/fikstury/dane-lancuch.ts`, `e2e/fikstury/dane-admin.ts` (trasa innego
    kierowcy), nowe `e2e/**/W-7*.spec.ts`; istniejące specyfikacje e2e tylko w lokatorach niestabilnych
    i komentarzach z W-77 pkt 7;
  - konfiguracja: `playwright.config.ts` (projekt `lancuch`), `tsconfig.test.json`, skrypt `typecheck`
    w `package.json`, próg w `scripts/lint-prog.mjs`, `.gitignore`, `supabase/config.toml` tylko
    sekcja `[inbucket]`, `.env.example` (nazwy zmiennych testów bez wartości), edge function
    `supabase/functions/update-b2b-order/` (komunikat błędu);
  - `docs/wydanie/techniczna/wydanie-N13.md`, `docs/wydanie/produktowa/N13.md`, `README.md`
    („Środowiska”) i raporty zadań `docs/07-realizacja/T-NR.md`.
  Bez zmian: istniejące migracje, `supabase/seed.sql`, porty w `supabase/config.toml`, wersje
  zależności (`package.json` poza skryptem, `pnpm-lock.yaml`, `pnpm-workspace.yaml`),
  `.github/workflows/`, `vite.config.ts`, `vitest*.config.ts`, `eslint.config.js`, `index.html`,
  `docs/00-intake/zrodla/`, pozostałe edge functions i pliki spoza listy. Dostępy: lokalny Supabase
  (`shctl db`) i runnery GitHuba. Płatne usługi: tylko minuty GitHub Actions z limitu konta.
- Do kiedy: do odbioru zlecenia N13 przez właściciela.
- Wymaga nowej decyzji właściciela: nowa funkcja wykryta testem łańcucha (S-Z1); pozycje backlogu „do
  decyzji” (14) i pozostałe porządki z backlogu; nowa zależność albo zmiana wersji; zmiana CI
  (`.github/workflows/`); zmiana `seed.sql`; zmiany uprawnień poza ADR-034; powiadomienia na ekranie;
  dostęp do bazy w chmurze; publikacja albo zmiany w Lovable.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-09T13:49Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 38 GB, `porty.md` jest, kopie Obsidian czyste. Uwaga bez wpływu na plan: repo
`sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne, e2e i Realtime działają tylko w CI;
lokalna baza przez `shctl db` (blok portów 55521–55529).

## Pytania do właściciela

Brak nowych pytań: plan wykonuje odpowiedzi 1–6 i akceptację specyfikacji z 2026-12-09. Decyzje
techniczne do wglądu przy akceptacji:

| Nr | Decyzja (propozycja) | Dlaczego | Skutek innego wyboru |
|---|---|---|---|
| 1 | Archiwizacja przez jedną funkcję bazy dla czterech rodzajów rekordów, bez dawania administratorowi ogólnej zmiany tras (ADR-034 pkt 1) | Administrator zmienia tylko archiwum, nic więcej; wspólne menu dostaje kontrolę błędu wszędzie | Zwykła polityka: administrator mógłby zmieniać dowolne pola tras |
| 2 | Jeden mechanizm odświeżania dla wszystkich paneli zamiast osobnych subskrypcji (ADR-033 pkt 2) | Mniej miejsc do pominięcia, jedno sprawdzenie w testach | Osobne subskrypcje: dzisiejsze luki łatwo wrócą |
| 3 | Mechanizm na żywo (M19) po drobnych błędach (M18) w tych samych plikach | Unika konfliktów w hookach zamówień i układzie | Równolegle: konflikty i powtórki review |

## Następny krok

Właściciel akceptuje plan (ADR-033–034; kamienie M18–M20; zadania T42–T52 z zależnościami) wiadomością
do orkiestratora „akceptuję plan N13”.
