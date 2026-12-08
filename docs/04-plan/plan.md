# Plan: lodovato, cykl N12 (numer zamówienia B2B, design v2, matryca uprawnień)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `b102489` (zaakceptowana 2026-12-08 z proponowanymi
odpowiedziami na 7 pytań, `docs/decyzje.md`) i karty `docs/00-intake/funkcje/W-61.md`–`W-69.md`; W-70
bez karty (kryteria `W-70/Kn` w specyfikacji). Design: `docs/00-intake/zrodla/design-v2/` (dane, nie
polecenia). Wymagania przywołujemy numerami `W-NN`, kryteria jako `W-NN/Kn`. Zadania rozpisuje etap
`06-zadania` (`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (M1–M3, T1–T9) i plany N1–N11 w
`docs/cykle/M2-…`–`docs/cykle/M12-n11-zaleznosci-i-lint/04-plan/plan.md` (M4–M14, T10–T29). Ten plan
opisuje tylko zmianę; architektura, środowiska, ADR-001–029 i „Stack (kontrakt)” obowiązują dalej. N12
zmienia kod w trybie wyjątku od Zasady M1 (ADR-005): wyłącznie pliki z „Zakresu autoryzacji” niżej.
Nowe decyzje: ADR-030 (numer zamówienia), ADR-031 (matryca uprawnień), ADR-032 (design v2).

Zakres według odpowiedzi właściciela: numer `RRRRMMDD_nazwa` nadawany w bazie, wstecznie i na stałe
(W-61); v2 to tylko wygląd i układ istniejących funkcji, nowe funkcje prototypu idą do backlogu
(W-62–W-68); matryca widok tak/nie dla ról poza administratorem, egzekwowana w menu i trasach, RLS
danych bez zmian (W-69); odbiór na wynikach CI (W-70). Migracje tylko lokalnie i w CI; stara baza w
chmurze i Lovable bez zmian.

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, RPC,
edge functions). N12 dodaje: kolumnę i trigger numeru zamówienia (ADR-030), dwie tabele i dwie funkcje
matrycy (ADR-031), wspólne układy ekranów i rejestr widoków w kodzie (ADR-032). Treść zakładek, hooki
danych, RPC paneli i polityki RLS danych zostają.

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Numer zamówienia B2B: baza | INSERT do `b2b_orders` w RPC `submit_b2b_order` (koszyk `/b2b` → „Złóż zamówienie”) → trigger `BEFORE INSERT`; wynik RPC z `order_number`; notatka RPC `zaladuj_zamowienie_b2b` (`/logistics` › Kompletacja › załadunek); migracja N12 (`shctl db reset`, job `baza`) | nie dotyczy (baza) | W-61 | M15 |
| Numer zamówienia B2B: ekrany | `/b2b` › potwierdzenie, Zamówienia, historia, okno anulowania; `/admin` › Zamówienia B2B (kolumna „Numer”), Porządkowanie; `/logistics` › Kompletacja (kafelek, alert dojrzewania), Trasy › szczegół dostawy (`LogisticsDriverRoute` → `DeliveryDetail`); funkcja `src/lib/numerZamowienia.ts` | `ui_kits/craftos/B2BV2.jsx` (`Orders`), `LogisticsV2.jsx` (`OrderTile`), `AdminV2.jsx` (`Pipeline`); szczegół dostawy kierowcy bez designu (numer pod nazwą klienta, W-61 Z9) | W-61 | M15 |
| Fundament v2 | `src/index.css` (czcionka z `src/assets/fonts/`, tokeny), `tailwind.config.ts`, rejestr `src/lib/widoki.ts`, hook `src/hooks/useWidokiRoli.ts` (`useWidokiRoli`, `useAktywnyWidok`, parametr `?widok=`), układy `src/components/uklad/`; e2e `e2e/wspolne/menu.ts` | `tokens/*.css`, `fonts/*.woff2`, `readme.md`, `ui_kits/craftos/ShellV2.jsx`, `MobileShell.jsx` | W-62 | M15 |
| Panel Administratora i Prezesa v2 | `/admin` (`src/pages/AdminDashboard.tsx`), boczne menu 5 grup, Pulpit „Wymaga uwagi” | `Admin v2.html`, `AdminV2.jsx` (`NAV`, `Sidebar`, `AttentionCard`, `Pipeline`, `FreezerCard`, `PosNetwork`, `PageHero`) | W-63 | M16 |
| Matryca uprawnień: baza | tabele `uprawnienia_widokow`, `uprawnienia_widokow_historia`; RPC `zapisz_uprawnienia_widokow`, `wersja_uprawnien_widokow`; migracja N12 | nie dotyczy (baza) | W-69 | M16 |
| Matryca uprawnień: ekran i egzekwowanie | `/admin?widok=uprawnienia` (menu „System” › „Uprawnienia”, tylko administrator); `ProtectedRoute` i `App.tsx` (wejście do paneli), `useWidokiRoli` (menu), przekierowanie po logowaniu (`Login.tsx`, `AuthContext.tsx`, `PendingApproval.tsx`), strona „Brak dostępnych widoków” | brak ekranu w designie: `AdminV2.jsx` (`NAV`, grupa „System”), `components/display/Table.jsx`, `components/forms/Switch.jsx`, `components/display/Card.jsx`, `components/feedback/Toast.jsx`, `components/overlays/AlertDialog.jsx`, `components/lodowato/PageHero.jsx` (W-69 Z9) | W-69 | M16 |
| Panel Magazynu v2 | `/warehouse` (`src/pages/WarehouseDashboard.tsx`), menu Mroźnia, Ruchy | `Magazyn v2.html`, `WarehouseV2.jsx` (`groups`, `StockByFlavor`, `BatchPill`, `LossForm`) | W-64 | M17 |
| Panel Logistyki i Kierowcy v2 | `/logistics` (`src/pages/LogisticsDashboard.tsx`), menu Dzień, Ruchy; dolny pasek na telefonie | `Logistyka v2.html`, `LogisticsV2.jsx` (`Board`, `OrderTile`, `TruckCard`, `RouteCard`, `ReturnsView`) | W-65 | M17 |
| Panel Produkcji v2 | `/production` (`src/pages/ProductionDashboard.tsx`), menu Produkcja, Katalog, Historia | `Produkcja v2.html`, `ProductionV2.jsx` (`groups`, `Tile`, `RegisterPanel`, `Stepper`, `TodayList`, `FlavorsView`, `HistoryView`) | W-66 | M17 |
| Punkt sprzedaży v2 | `/pos` (`src/pages/POSDashboard.tsx`), pasek Start, Stan, Inwentaryzacja, Dostawy, Więcej | `Mobile v2.html`, `POSV2.jsx` (`StartView`, `TaskRow`, `StockView`, `InventoryView`, `DeliveriesView`, `MoreView`), `MobileShell.jsx` (`MobileApp`, `BigStepper`, `MSheet`) | W-67 | M17 |
| Klient B2B v2 | `/b2b` (`src/pages/B2BDashboard.tsx`), pasek Start, Katalog, Koszyk, Zamówienia, Dostawy | `Mobile v2.html`, `B2BV2.jsx` (`Catalog`, `ProductRow`, `ProductCard`, `QtyControl`, `CartBody`, `Orders`), `MobileShell.jsx` (`MobileApp`, `MToast`) | W-68 | M17 |
| Testy i regresja N12 | pełne CI na PR zadań (`lint`, `typecheck`, `test`, `build`, `baza`, `integracja`, `e2e` chromium i webkit, `gitleaks`, `audit`); dokumentacja wydania N12 | nie dotyczy | W-70 | M15–M17 |

### Model danych

Zasada z M1 obowiązuje: migracje zgodne wstecz (expand/contract), poprzednia wersja aplikacji działa na
nowym schemacie; istniejące pliki migracji bez zmian. Dwie nowe migracje, w tej kolejności:

1. `…_n12_numer_zamowienia_b2b.sql` (ADR-030): `b2b_orders.order_number text` NOT NULL, UNIQUE, CHECK
   formatu; numery wsteczne w migracji; trigger `BEFORE INSERT` nadaje numer pod blokadą doradczą na
   (dzień Europe/Warsaw, nazwa), trigger `BEFORE UPDATE` chroni numer; `submit_b2b_order` zwraca
   `order_number`; `zaladuj_zamowienie_b2b` pisze numer w notatce. Expand: stara aplikacja kolumnę
   ignoruje; nowa aplikacja na starej bazie pokazuje dzisiejszy skrót UUID (macierz w ADR-030 pkt 12).
2. `…_n12_uprawnienia_widokow.sql` (ADR-031): `uprawnienia_widokow` (73 dozwolone pary widok × rola,
   wszystkie włączone = dzisiejszy dostęp), `uprawnienia_widokow_historia` (tylko dopisywanie),
   funkcje zapisu i wersji. Expand: stara aplikacja tabel nie zna; nowa aplikacja na starej bazie
   używa dzisiejszych uprawnień z rejestru (ADR-031 pkt 6).

Dane osobowe: numer zawiera nazwę punktu albo konta klienta, którą logistyka i kierowca widzą już
dziś; historia matrycy zapisuje identyfikator administratora, widoczny tylko administratorowi. Bez nowej
retencji poza historią matrycy (bez limitu, jak `inventory_moves`).

### Integracje

Bez zmian. Czcionka Inter z plików w repo zamiast Google Fonts (mniej zależności zewnętrznych).

### Bezpieczeństwo

- **Auth i RLS (ryzyko „tak”, ADR-031):** zapis matrycy tylko przez RPC z kontrolą `has_role(…,
  'admin')` (ceo bez zapisu); tabele bez grantów INSERT/UPDATE/DELETE dla `authenticated` i `anon`;
  odczyt matrycy tylko własnej roli (administrator całość), historia tylko administrator. Dowody: pgTAP z
  testami pozytywnymi i negatywnymi dla każdej roli, test integracyjny konfliktu wersji, e2e K2–K4.
- **Granica przyjęta przez właściciela (odp. 6):** matryca ukrywa widoki i blokuje wejście w aplikacji;
  RLS danych bez zmian, więc dane wyłączonego widoku są nadal dostępne przez API roli, która ma je dziś
  (test integracyjny W-69/K10 dokumentuje ryzyko).
- **Numer zamówienia (ADR-030):** nadaje tylko baza (trigger ignoruje wartość z wywołania), numer stały
  dla każdej roli; brak nowych polityk; funkcje triggera SECURITY DEFINER z pustym `search_path` i
  bez EXECUTE dla ról aplikacji.
- **Sekrety:** bez zmian; w CI tylko klucze lokalnego Supabase. Repo publiczne: w testach, raportach i
  dokumentacji bez haseł, PIN-ów, e-maili kont i danych z seeda (nazwy w testach tworzone w fiksturach,
  np. „Kawiarnia Tychy”).

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD to
Lovable + stara baza Supabase Cloud bez dostępu agentów. Kod N12 trafi do Lovable przez synchronizację
GitHuba; obie migracje dają zachowanie zgodne na starej bazie (ADR-030 pkt 12, ADR-031 pkt 6).
Publikacja i migracja bazy w chmurze tylko osobną decyzją właściciela.

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-029](adr/ADR-029-aktualizacje-zaleznosci-n11-w-zakresach-semver.md));
N12 korzysta z wyjątku od Zasady M1 z [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md)
i wzorca numeru partii z ADR-023. Nowe:

- [ADR-030](adr/ADR-030-numer-zamowienia-b2b.md): kolumna `order_number` NOT NULL, UNIQUE i CHECK;
  numer nadawany triggerem `BEFORE INSERT` (wywołanym przez INSERT w `submit_b2b_order`, także seed i
  fikstury) pod blokadą doradczą na (dzień Europe/Warsaw, nazwa); normalizacja `translate` + `[a-z0-9]`
  do 30 znaków, pusta → `klient`; nazwa punktu B2B (najstarszy) albo konta; numery wsteczne po
  `created_at`, `id`; trigger stałości; `submit_b2b_order` zwraca numer; notatka załadunku z numerem;
  zgodność wstecz w obie strony (nowa aplikacja na starej bazie: skrót UUID); cofnięcie bez usuwania
  kolumny.
- [ADR-031](adr/ADR-031-matryca-uprawnien-do-widokow.md): 42 klucze widoków `panel.zakladka` i 73
  dozwolone pary; tabela z samymi dozwolonymi parami (wszystkie włączone na start), historia tylko do
  dopisywania; zapis jedną RPC tylko dla administratora z optymistyczną blokadą (`max(id)` historii);
  odczyt własnej roli; egzekwowanie w `useWidokiRoli`, `ProtectedRoute`, `App.tsx` i przekierowaniu po
  logowaniu; odświeżanie co 60 s; na starej bazie dzisiejsze uprawnienia; RLS danych bez zmian
  (ryzyko jawnie przyjęte).
- [ADR-032](adr/ADR-032-design-v2-fundament-i-uklady.md): Inter z `src/assets/fonts/`, tokeny stanów i
  smaków; rejestr widoków i hook roli tworzone w całości w M15; widok w `?widok=`; układy biurowy i
  dotykowy na shadcn w `src/components/uklad/` z `data-widok`; pomocnik e2e `otworzWidok` działający
  na starym i nowym wyglądzie (panele M17 równolegle, bez wspólnych plików); bez zmian logiki, danych,
  zależności i konfiguracji buildu.

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N11 to M14, więc N12 to M15–M17 (odpowiedź 4). Szkielet
istnieje z cyklu M1 (`T1`), więc nie ma kamienia szkieletu; M15 jest fundamentem dla M16 i M17. Każdy
kamień daje działający przekrój dostępny z punktu wejścia (baza, ekran, testy). M16 i M17 startują po
M15 i mogą iść równolegle; jedyne powiązanie: zadanie egzekwowania matrycy (M16) czeka na panel
Magazynu v2 (M17), bo jego e2e (W-69/K3) sprawdza zakładkę Straty w nowym menu Magazynu.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M15 | Dane i fundament | Każde zamówienie hurtowe ma stały numer `RRRRMMDD_nazwa` (także wstecz), widoczny u klienta, administratora, logistyki i kierowcy (dostawa B2B); czcionka lokalna, tokeny, rejestr widoków, hook roli, układy biurowy i dotykowy gotowe do użycia; pomocnik e2e `otworzWidok`; CI zielone | W-61, W-62, W-70 | Plan zaakceptowany przez właściciela |
| M16 | Administrator i uprawnienia | Panel Administratora i Prezesa w v2 (menu 5 grup, Pulpit „Wymaga uwagi”); matryca uprawnień z historią w bazie i na ekranie „Uprawnienia”, egzekwowana w menu i trasach; po wdrożeniu każda rola widzi to samo co przed N12 | W-63, W-69, W-70 | M15 zamknięty (T30–T32 scalone); T35 dodatkowo po T36 z M17 |
| M17 | Panele ról | Magazyn, Logistyka i Kierowca, Produkcja w układzie biurowym; Punkt sprzedaży i Klient B2B w układzie dotykowym; dane i zasady bez zmian; dokumentacja wydania N12 | W-64, W-65, W-66, W-67, W-68, W-70 | M15 zamknięty (T31 i T32 scalone) |

Poza zakresem kamieni: nowe funkcje z prototypu v2 (Przegląd firmy Prezesa, pulpit i dziennik
magazynu, wydanie z zapotrzebowań, przyjmowanie zwrotów z oceną, bilans mroźni z rezerwacjami, „Do
produkcji”, „Zamów ponownie”) — lista do backlogu w dokumentacji wydania; uprawnienia do akcji i dla
osób; RLS danych według matrycy; wyszukiwanie po numerze; numery zamówień POS; tryb ciemny i nowe logo;
ekrany logowania, oczekiwania, aktywacji i błędu; zmiany starej bazy w chmurze i publikacja w Lovable.

### Zarys zadań dla etapu `06-zadania`

Dwanaście grubych zadań, ID dalej od `T29`. Każde zadanie ma rozłączny zbiór plików albo jawną
zależność (kolumna „Wspólne pliki”). Równoległość: T30 ∥ T32, potem T31; po M15 równolegle T33, T34,
T36–T40; T35 po T33, T34, T36; T41 na końcu.

| ID | Tytuł | Kamień | Wymagania i kryteria | Pliki (własne) | Zależności | Wspólne pliki | Kategoria | db |
|---|---|---|---|---|---|---|---|---|
| T30 | Migracja numeru zamówienia B2B | M15 | W-61/K1–K8, K10 | `supabase/migrations/<ts>_n12_numer_zamowienia_b2b.sql`, `supabase/tests/n12_numer_zamowienia.sql`, `supabase/tests/katalog.sql`, `tests/integracja/numer-zamowienia-wspolbieznosc.test.ts`, `src/integrations/supabase/types.ts` | T1 | `katalog.sql`, `types.ts` z T34 (T34 po T30) | baza | tak |
| T31 | Numer zamówienia na ekranach | M15 | W-61/K9, K11, K12 | `src/lib/numerZamowienia.ts`, `tests/jednostkowe/numer-zamowienia.test.ts`, `src/components/admin/AdminB2BOrders.tsx`, `src/components/admin/AdminCleanup.tsx`, `src/components/b2b/OrderConfirmationModal.tsx`, `src/components/b2b/OrderHistory.tsx`, `src/components/b2b/B2BOrderList.tsx`, `src/pages/B2BDashboard.tsx` (tylko numer), `src/components/logistics/LogisticsPickingQueue.tsx`, `src/hooks/useLogistics.ts` (notatka załadunku oraz `order_number` w `useAcceptedOrders` i typie `AcceptedOrder`), `src/hooks/useB2B.ts` (`order_number` w `useB2BOrders` i wyniku `useSubmitB2BOrder`), `src/types/admin.ts` (`orderNumber` w `B2BOrder`), `src/hooks/useAdminB2BOrders.ts` (`order_number` w mapowaniu na `AdminB2BOrder`), `src/hooks/useDeliveries.ts`, `src/types/driver.ts`, `src/components/driver/DeliveryDetail.tsx`, `src/components/driver/DeliveryDetail.test.tsx`, e2e `admin/F-09`, `admin/F-13`, `operacje/F-16`, `operacje/F-18`, `pos-b2b/F-25` | T30 | z T33 (e2e admin), T37 (logistyka, kierowca, F-16, F-18), T40 (b2b, F-25): te zadania po T31 | frontend | nie |
| T32 | Fundament v2: czcionka, tokeny, rejestr widoków, układy | M15 | W-62/K1, K2, K5, K6 | `src/assets/fonts/`, `src/index.css`, `tailwind.config.ts`, `src/lib/widoki.ts`, `src/hooks/useWidokiRoli.ts`, `src/components/uklad/`, `src/components/DashboardLayout.tsx`, `tests/jednostkowe/czcionka-lokalna.test.ts`, `tests/jednostkowe/widoki.test.ts`, `e2e/wspolne/menu.ts`, `e2e/admin/nawigacja.ts`, `e2e/pos-b2b/nawigacja.ts`, `e2e/operacje/F-14-produkcja.spec.ts` i `F-15-magazyn.spec.ts` (tylko kliknięcie zakładki → `otworzWidok`), podział `e2e/pos-b2b/F-23-…` na część punktu i `F-23-odbior-dostaw-b2b.spec.ts` (bez zmian oczekiwań) | T1 | właściciel rejestru, hooka, układów i pomocników e2e; zadania M16–M17 ich nie zmieniają (poza T35: źródło w `useWidokiRoli.ts`) | frontend | nie |
| T33 | Panel Administratora i Prezesa v2 | M16 | W-63/K1–K5, W-62/K3 | `src/pages/AdminDashboard.tsx`, `src/components/admin/KPICards.tsx`, `src/components/admin/AlertsList.tsx`, `src/components/admin/pulpit/`, testy komponentów pulpitu, `e2e/admin/W-63-panel-v2.spec.ts`, specyfikacje `e2e/admin/F-02`–`F-13` (tylko selektory układu) | T31, T32 | `AdminDashboard.tsx` z T35 (T35 po T33) | frontend | nie |
| T34 | Migracja matrycy uprawnień do widoków | M16 | W-69/K1, K5, K6, K7, K8, K10; W-70/K2 | `supabase/migrations/<ts>_n12_uprawnienia_widokow.sql`, `supabase/tests/n12_uprawnienia_widokow.sql`, `supabase/tests/rls_macierz.sql`, `supabase/tests/katalog.sql`, `src/integrations/supabase/types.ts`, `tests/integracja/uprawnienia-widokow.test.ts`, `tests/jednostkowe/widoki-rejestr.test.ts` | T30, T32 | `katalog.sql`, `types.ts` z T30 | bezpieczenstwo | tak |
| T35 | Ekran Uprawnienia i egzekwowanie matrycy | M16 | W-69/K2, K3, K4, K9 | `src/components/admin/AdminUprawnienia.tsx`, `src/hooks/useUprawnieniaWidokow.ts`, `src/hooks/useWidokiRoli.ts` (źródło z bazy), `src/components/ProtectedRoute.tsx`, `src/App.tsx`, `src/types/auth.ts`, `src/pages/Login.tsx`, `src/contexts/AuthContext.tsx`, `src/pages/PendingApproval.tsx`, `src/pages/BrakWidokow.tsx`, `src/pages/AdminDashboard.tsx` (tylko wpięcie widoku), testy komponentów, `e2e/admin/W-69-uprawnienia.spec.ts` | T33, T34, T36 | `AdminDashboard.tsx` z T33, `useWidokiRoli.ts` z T32 | bezpieczenstwo | nie |
| T36 | Panel Magazynu v2 | M17 | W-64/K1–K3 | `src/pages/WarehouseDashboard.tsx`, `src/components/warehouse/`, testy komponentów, `e2e/operacje/F-15-magazyn.spec.ts`, `e2e/operacje/W-64-magazyn-v2.spec.ts` | T32 | `F-15` z T32 | frontend | nie |
| T37 | Panel Logistyki i Kierowcy v2 | M17 | W-65/K1–K4 | `src/pages/LogisticsDashboard.tsx`, `src/components/logistics/`, `src/components/driver/`, testy komponentów, `e2e/operacje/F-16`–`F-19`, `e2e/operacje/W-65-logistyka-v2.spec.ts` | T31, T32 | pliki logistyki i kierowcy oraz F-16, F-18 z T31 | frontend | nie |
| T38 | Panel Produkcji v2 | M17 | W-66/K1–K4 | `src/pages/ProductionDashboard.tsx`, `src/components/production/`, testy komponentów, `e2e/operacje/F-14-produkcja.spec.ts`, `e2e/operacje/W-66-produkcja-v2.spec.ts` | T32 | `F-14` z T32 | frontend | nie |
| T39 | Punkt sprzedaży v2 | M17 | W-67/K1–K4, W-62/K4 | `src/pages/POSDashboard.tsx`, `src/components/pos/`, testy komponentów, `e2e/pos-b2b/F-20`–`F-24` (część punktu), `e2e/pos-b2b/W-67-punkt-v2.spec.ts` | T32 | `F-23` (część punktu) z T32 | frontend | nie |
| T40 | Panel Klienta B2B v2 | M17 | W-68/K1–K4 | `src/pages/B2BDashboard.tsx`, `src/components/b2b/`, testy komponentów, `e2e/pos-b2b/F-25`, `F-26`, `F-23-odbior-dostaw-b2b.spec.ts`, `e2e/pos-b2b/W-68-klient-b2b-v2.spec.ts` | T31, T32 | pliki b2b i F-25 z T31, F-23 B2B z T32 | frontend | nie |
| T41 | Dokumentacja wydania N12 | M17 | W-70/K1–K5 (całość po T30–T40) | `docs/wydanie/techniczna/wydanie-N12.md`, `docs/wydanie/produktowa/N12.md` | T30–T40 | brak | testy | nie |

Ustalenia dla zadań (wiążące w `06-zadania`):

- `milestone`: `M15 Dane i fundament`, `M16 Administrator i uprawnienia`, `M17 Panele ról`; `typ:
  feature` (T30–T40), `typ: docs` (T41); `stack: [react, supabase]`; `db_migracja: true` tylko T30 i
  T34.
- **Zadania z UI** wskazują w celu konkretne pliki designu z tabeli „Moduły i punkty wejścia” i
  fragmenty kart „Design i ADR”; ekran matrycy bez designu (W-69 Z9: grupa „System”, tabela z
  przełącznikami z komponentów v2).
- **Podpięcie:** każde zadanie z funkcją ma kryterium e2e, które wchodzi od logowania i trasy panelu
  (`/admin`, `/warehouse`, `/logistics`, `/production`, `/pos`, `/b2b`) przez menu (`otworzWidok`), a
  T35 — od `/admin` › „Uprawnienia” i od linku `?widok=` wyłączonego widoku.
- **Zasady paneli (ADR-032 pkt 7):** treść zakładek, hooki danych, mutacje, walidacja i teksty
  komunikatów bez zmian; zmiana oczekiwań istniejących e2e tylko w selektorach i krokach interakcji
  zmienionego układu (W-70/K1) oraz w formacie numeru (T31). Rejestr widoków, hook roli, układy i
  pomocniki e2e są plikami T32; zadanie panelu, które potrzebuje w nich zmiany, eskaluje zamiast
  edytować.
- **W-70 w każdym zadaniu:** pełne CI zielone (K1), `grep` oznaczeń oczekiwanej porażki pusty (K3),
  `pnpm lint:prog` nie powyżej progu z N11 (K4), diff tylko w plikach zadania z „Zakresu autoryzacji”
  (K5); W-70/K2 sprawdza T34 na stanie po obu migracjach (T30 ma własne `supabase db reset` od zera i
  job `baza` jako dowód ADR-030). T41 zbiera wyniki K1–K5 dla całego N12.
- **Migracje (T30, T34):** kryteria `supabase db reset` od zera, job `baza` (pgTAP, `db lint`, `db
  advisors` bez nowych ostrzeżeń), zgodność wstecz według macierzy ADR; `katalog.sql` zmieniany tylko o
  wpisy obiektów N12.
- **Auth i RLS (T34):** testy pozytywne i negatywne dla każdej roli według ADR-031 pkt 9.
- **T41:** dokumentacja techniczna (migracje, macierze zgodności z ADR-030 i ADR-031, ryzyko RLS,
  rejestr widoków, wyniki CI zadań, `lint:prog` przed i po) i produktowa (numer zamówienia, nowy
  wygląd paneli, matryca; lista funkcji prototypu v2 do backlogu z kart W-63–W-68).
- Każde zadanie: raport `docs/07-realizacja/T-NR.md` z numerami przebiegów CI. Oznaczeń oczekiwanej
  porażki do zdjęcia nie ma.
- Szacunek: 3–4 dni robocze z review i CI (12 zadań, do 6 równolegle w M16–M17 przy limicie
  workerów Maca).

Kryteria niesprawdzalne testem: brak w zadaniach workerów. Ocena wyglądu względem designu to ręczny
test właściciela lokalnie po kamieniach (specyfikacja, „Kroki ręczne właściciela”), poza odbiorem
formalnym; w `06-zadania` sekcja „Kryteria do potwierdzenia” wypisze tylko tę jedną pozycję.

## Zadania właściciela

N12 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`: design
v2 dostarczony, pozostałe „nie dotyczy”).

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-030–032, kamienie M15–M17, zadania T30–T41) | `06-zadania` | Wiadomość do orkiestratora |
| Ręczny test wyglądu lokalnie (`pnpm dev` na lokalnym Supabase) | odbiorem każdego kamienia | Niewiążący dla odbioru formalnego (CI); uwagi wracają jako zgłoszenia |
| Nie publikować w Lovable i nie migrować bazy w chmurze bez osobnej decyzji | po odbiorze N12 | Obie migracje są zgodne wstecz w obie strony (ADR-030 pkt 12, ADR-031 pkt 6) |
| Decyzja o funkcjach z prototypu v2 z listy backlogu | po odbiorze N12 | Osobne zlecenie (odpowiedź 3) |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N12 (ADR-002); N12 nie ma stagingu ani wdrożenia |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Matryca nie chroni danych w bazie | Rola z wyłączonym widokiem odczyta jego dane przez API | Przyjęte przez właściciela (odp. 6); test W-69/K10, opis na ekranie i w dokumentacji wydania (ADR-031 pkt 7) | właściciel |
| Błąd w egzekwowaniu odbierze komuś dostęp | Użytkownik bez widoku pracy | Wartości startowe = dziś (K1, K2 e2e ról bez zmian); błąd odczytu → dzisiejsze uprawnienia (ADR-031 pkt 6); administrator zawsze wszystko | worker T34, T35, reviewer |
| Nowy wygląd psuje przepływy | Regresja w panelach | Pełne e2e chromium i webkit, oczekiwania danych bez zmian (W-70/K1); treść zakładek bez zmian (ADR-032 pkt 7) | workerzy T33, T36–T40, reviewer |
| Konflikty plików przy równoległych zadaniach M17 | Konflikty PR, przerwane zadania | Rejestr, hook, układy i pomocniki e2e mają jednego właściciela (T32); zależności w tabeli zadań; podział F-23 w T32 | planista, orkiestrator |
| Współbieżne zamówienia dostają ten sam numer | Błąd unikalności przy składaniu | Blokada doradcza na bazę numeru, test integracyjny K3 (ADR-030 pkt 5) | worker T30 |
| Nowa aplikacja na starej bazie (Lovable) | Błędy ekranów bez kolumny i tabel | Zapas: skrót UUID i dzisiejsze uprawnienia; testy jednostkowe K12 i odczytu matrycy z błędem (ADR-030 pkt 12, ADR-031 pkt 6) | worker T31, T35 |
| `lower()` nie zmienia polskich wielkich liter w kolacji bazy | Zły numer | `translate` wielkich i małych liter przed `lower` (ADR-030 pkt 3); pgTAP K5 | worker T30 |
| Wpisy `katalog.sql` i `types.ts` z dwóch migracji | Konflikt | T34 zależy od T30 | orkiestrator |
| Webkit i rozmiary okna w e2e | Niestabilne testy układu | Rozmiary ustawiane w specyfikacji, `playwright.config.ts` bez zmian; flaky opisany w raporcie jak w N11 | workerzy, reviewer |
| Zakres na granicy trybu L | Przekroczenie czasu | Tylko wygląd istniejących funkcji (odp. 3); 12 zadań; nowe funkcje do backlogu | właściciel |

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego w odbiorze (decyzja 2026-12-05): scenariusze sprawdza CI na PR
zadań T30–T41; właściciel odbiera na wynikach CI, raportach zadań i dokumentacji wydania, a wygląd
ocenia lokalnie poza odbiorem formalnym.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Nadanie numeru | Job `baza` (pgTAP `n12_numer_zamowienia.sql`) i job `integracja` (`numer-zamowienia-wspolbieznosc.test.ts`) na PR T30 | `20261208_kawiarniatychy`, `_2`, `_3`; 00:30 czasu polskiego 9 grudnia → `20261209_…`; normalizacja z karty; równoległe zamówienia bez błędu unikalności; ponowienie: ten sam numer, `idempotent: true` | W-61/K1–K5, K8 | M15 |
| O-2 | Numery wsteczne i stałość | `supabase db reset` od zera z seedem (job `baza`), pgTAP | Każde zamówienie ma unikalny numer, kolumna NOT NULL; zmiana nazwy, daty, pozycji, statusu nie zmienia numeru; zapis numeru przez API odrzucony; notatka „Załadunek B2B <numer>” | W-61/K6, K7, K10, W-70/K2 | M15 |
| O-3 | Numer na ekranach | Job `e2e` (F-09, F-13, F-16, F-18, F-25) i `test` (numer, `DeliveryDetail`) na PR T31; `grep` skrótów UUID zamówienia B2B w `src/` | Pełny numer u klienta, administratora, logistyki i kierowcy (dostawa B2B), dostawa do punktu bez numeru; bez kolumny — skrót UUID bez błędu | W-61/K9, K11, K12 | M15 |
| O-4 | Fundament v2 | Job `build` i `test` (czcionka w `dist/`, brak `fonts.googleapis.com`, menu z rejestru) na PR T32; pełne e2e | Inter z plików aplikacji; menu z grupami, `aria-current`, licznik pominięty przy zerze; ekrany logowania i błędu bez zmian; wszystkie e2e zielone po zmianie pomocników | W-62/K1, K2, K5, K6 | M15 |
| O-5 | Panel Administratora v2 | Job `e2e` (`W-63-panel-v2.spec.ts`, F-02–F-13, 1280 i 390 px) i `test` na PR T33 | 5 grup, 18 pozycji; „Wymaga uwagi” z przejściem do Zamówień B2B i odrzuceniem alertu; „Wszystko zrobione. Nic nie czeka.”; pasek etapów zgodny z listą; na 390 px przycisk „Menu”; Prezes widzi ten sam panel | W-63/K1–K5, W-62/K3 | M16 |
| O-6 | Matryca w bazie | Job `baza` (`n12_uprawnienia_widokow.sql`, `rls_macierz.sql`, `katalog.sql`) i `integracja` (`uprawnienia-widokow.test.ts`) na PR T34 | 73 pary włączone; odczyt i zapis zgodnie z rolą dla każdej roli; 3 zmiany → 3 wpisy historii; historia bez UPDATE i DELETE; para spoza R4 odrzucona; konflikt wersji; dane wyłączonego widoku przez API jak przed N12 | W-69/K1, K5–K8, K10 | M16 |
| O-7 | Matryca na ekranie i w trasach | Job `e2e` (`W-69-uprawnienia.spec.ts`, `logowanie/role.spec.ts`) i `test` na PR T35 | Role widzą to samo co przed N12; Magazyn bez Straty: brak pozycji, link `?widok=straty` → pierwszy dostępny widok; Prezes bez Użytkowników; rola bez widoków → „Brak dostępnych widoków…” | W-69/K2–K4, K9 | M16 |
| O-8 | Panele biurowe ról v2 | Job `e2e` (F-14–F-19, `W-64`, `W-65`, `W-66`) i `test` na PR T36–T38 | Menu w grupach z designu; stan według smaku od najstarszej partii; kompletacja w kolumnach z numerem; panel rejestracji partii obok listy (od dołu na 390 px); logistyka na telefonie z dolnym paskiem; oczekiwania danych bez zmian | W-64/K1–K3, W-65/K1–K4, W-66/K1–K4 | M17 |
| O-9 | Panele dotykowe v2 | Job `e2e` (F-20–F-26, `W-67`, `W-68`, 390 i 1024 px) i `test` na PR T39–T40 | Dolny pasek na telefonie, szyna na tablecie, przyciski plus i minus co najmniej 48 px; zadania dnia na Starcie; inwentaryzacja smak po smaku z tym samym zapisem; pasek „Przejdź do koszyka” z liczbą i sumą; pasek etapów zamówienia | W-67/K1–K4, W-68/K1–K4, W-62/K4 | M17 |
| O-10 | Granice N12 i dokumentacja wydania | `grep -rnE '^[[:space:]]*(test\.fails?\(|select todo\()' e2e tests supabase/tests src`; `pnpm lint:prog`; `git diff origin/main --stat` po T41; dokumentacja wydania | `grep` pusty; błędy lint nie powyżej progu z N11; zmienione tylko pliki z „Zakresu autoryzacji”, istniejące migracje bez zmian; dokumentacja z macierzami zgodności, ryzykiem RLS i listą funkcji v2 do backlogu | W-70/K1, K3–K5 | M17 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamienie M15, M16, M17 cyklu N12 (zadania T30–T41 i ewentualne QA kamieni).
- Zakres: W-61–W-70 w granicach ADR-005 i ADR-030–032. Zmiany wyłącznie w plikach z kolumny „Pliki
  (własne)” tabeli zarysu zadań, w szczególności:
  - nowe migracje `supabase/migrations/<ts>_n12_numer_zamowienia_b2b.sql` (T30) i
    `<ts>_n12_uprawnienia_widokow.sql` (T34); nowe pliki pgTAP `supabase/tests/n12_*.sql`;
    `supabase/tests/katalog.sql` i `rls_macierz.sql` tylko o wpisy obiektów N12;
    `src/integrations/supabase/types.ts` tylko o obiekty N12 (T30, T34); nowe testy integracyjne
    `tests/integracja/numer-zamowienia-wspolbieznosc.test.ts`, `uprawnienia-widokow.test.ts`;
  - `src/`: pliki numeru zamówienia (T31), `src/assets/fonts/`, `src/index.css`, `tailwind.config.ts`,
    `src/lib/widoki.ts`, `src/lib/numerZamowienia.ts`, `src/hooks/useWidokiRoli.ts`,
    `src/hooks/useUprawnieniaWidokow.ts`, `src/components/uklad/`, `src/components/DashboardLayout.tsx`,
    `src/components/ProtectedRoute.tsx`, `src/App.tsx`, `src/types/auth.ts`, `src/types/driver.ts`,
    `src/pages/Login.tsx`, `src/pages/PendingApproval.tsx`, `src/pages/BrakWidokow.tsx`,
    `src/contexts/AuthContext.tsx`, strony paneli `src/pages/{Admin,Warehouse,Logistics,Production,POS,B2B}Dashboard.tsx`,
    katalogi komponentów paneli `src/components/{admin,warehouse,logistics,driver,production,pos,b2b}/`
    (zakres pliku według zadania) oraz hooki i typy danych zamówień tylko w zakresie numeru
    zamówienia i zapasu bez kolumny (`42703`/`PGRST204`, ponowienie bez `order_number`, ADR-030 pkt
    12) — T31: `src/hooks/useLogistics.ts` (notatka załadunku, `order_number` w `useAcceptedOrders` i
    typie `AcceptedOrder`), `src/hooks/useB2B.ts` (`order_number` w `useB2BOrders` i w wyniku
    `useSubmitB2BOrder`), `src/types/admin.ts` (pole numeru w `B2BOrder`),
    `src/hooks/useAdminB2BOrders.ts` (`order_number` w mapowaniu na `AdminB2BOrder`),
    `src/hooks/useDeliveries.ts` (numer zamówienia w zapytaniu trasy), `src/types/driver.ts` (pole
    numeru w `DeliveryPoint`); zapytanie porządkowania w `src/components/admin/AdminCleanup.tsx` tak
    samo;
  - testy: nowe `tests/jednostkowe/*` i testy komponentów zadań, `e2e/wspolne/menu.ts`, pomocniki
    `e2e/admin/nawigacja.ts` i `e2e/pos-b2b/nawigacja.ts` (T32), nowe specyfikacje `e2e/**/W-6*.spec.ts`,
    istniejące specyfikacje e2e tylko w selektorach, krokach interakcji i formacie numeru (W-70/K1);
  - `docs/wydanie/techniczna/wydanie-N12.md`, `docs/wydanie/produktowa/N12.md` (T41) i raporty zadań
    `docs/07-realizacja/T-NR.md`.
  Bez zmian: istniejące migracje, `supabase/seed.sql`, `supabase/config.toml`, edge functions,
  `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.github/workflows/`, `scripts/`,
  `playwright.config.ts`, `vite.config.ts`, `vitest*.config.ts`, `eslint.config.js`, `tsconfig*.json`,
  `index.html`, `docs/00-intake/zrodla/`, hooki danych poza wymienionymi, pozostałe pliki `src/` i
  `tests/`. Dostępy: lokalny Supabase (`shctl db`) i runnery GitHuba. Płatne usługi: tylko minuty
  GitHub Actions z limitu konta.
- Do kiedy: do odbioru zlecenia N12 przez właściciela.
- Wymaga nowej decyzji właściciela: nowe funkcje z prototypu v2; nowa zależność albo zmiana wersji;
  zmiana RLS danych, polityk lub RPC paneli; uprawnienia do akcji albo dla osób; rozszerzenie dostępu
  ról poza dzisiejsze panele; zmiana formatu numeru partii; zmiana `seed.sql`, CI, konfiguracji buildu
  lub testów; dostęp do bazy w chmurze; publikacja albo zmiany w Lovable.

## Gotowość środowiska

`shctl doctor --json` o 2026-12-08T21:43Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 44 GB, `porty.md` jest, kopie Obsidian czyste. Uwaga bez wpływu na plan: repo
`sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e działają tylko w CI; lokalna baza
przez `shctl db` (blok portów 55521–55529).

## Pytania do właściciela

Brak nowych pytań: plan wykonuje odpowiedzi 1–7 z 2026-12-08. Decyzje techniczne do wglądu przy
akceptacji:

| Nr | Decyzja (propozycja) | Dlaczego | Skutek innego wyboru |
|---|---|---|---|
| 1 | Numer nadaje trigger przy zapisie zamówienia (uruchamiany przez `submit_b2b_order`), a nie sama treść funkcji (ADR-030 pkt 5) | Dane testowe i część testów zapisują zamówienia wprost; trigger daje numer każdemu zamówieniu bez zmiany tych testów | Numer tylko w funkcji: zmiana seeda i dziewięciu plików testów bazy |
| 2 | Cofnięcie numeru nie usuwa kolumny (ADR-030 pkt 14) | Zasada expand/contract: usunięcie dopiero w kolejnym wydaniu | Usunięcie od razu: ryzyko dla ekranu, który już ją czyta |
| 3 | Zadanie egzekwowania matrycy (M16) czeka na panel Magazynu v2 (M17) | Test „Magazyn bez Strat” wymaga nowego menu Magazynu | Test na starym panelu: dodatkowa praca w panelu, który i tak zmienia M17 |

## Następny krok

Właściciel akceptuje plan (ADR-030–032; kamienie M15–M17; zadania T30–T41 z zależnościami) wiadomością
do orkiestratora „akceptuję plan N12”.
