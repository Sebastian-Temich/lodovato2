# Wydanie N13: porządki, zmiany na żywo i test całego łańcucha (techniczne)

Zlecenie N13, kamienie M18–M20, zadania T42–T52 (issue #143–#153); ADR-033, ADR-034. Wymagania
W-71–W-78 (karty `docs/00-intake/funkcje/W-71.md`–`W-75.md`, `W-78.md`; W-76 i W-77 bez kart, kryteria
w `docs/00-intake/specyfikacja.md`). Plan: `docs/04-plan/plan.md`. Raporty zadań:
`docs/07-realizacja/T-143.md`–`T-153.md`. Dowody granic całego N13 (wyjście komend): `T-153.md`,
„Testy”.

## Co zmieniono

Kolejność według merge'a na `main`. Commity zadań na `main` to squash-merge PR. Punkt odniesienia
„przed N13”: `8a6df9b` (ostatni commit `main` przed merge'em pierwszego zadania N13, rodzic `b14c326`).

| Zadanie (issue), PR, commit | Wymagania | Zmiana | Pliki (skrót) |
|---|---|---|---|
| T42 (#143), PR #156, `b14c326` | W-73/K3–K4, W-78/K1–K4 | Migracja uprawnień: `archiwizuj_rekord`, kierownik punktu z rolą, ruchy tylko z udziałem swojego punktu, magazyn bez zmian zamówień B2B | `supabase/migrations/20261209180000_n13_uprawnienia.sql`, pgTAP `n13_uprawnienia.sql` (133 asercje), `rls_macierz.sql`, `rls_logistyka_b2b.sql`, `katalog.sql`, `rls_dostawy_odbior.sql` i `rpc_triggery.sql` (decyzja w T-143), `types.ts` (funkcja), `czcionka-lokalna.test.ts` (ścieżka) |
| T44 (#144), PR #154, `b5b866d` | W-72/K1–K4 | Kolumna „W trasie” w Kompletacji: nowe zapytanie `useZamowieniaWTrasie` (klucz `logistics-w-trasie`) | `src/hooks/useLogistics.ts`, `LogisticsPickingQueue.tsx`, e2e `W-72-w-trasie.spec.ts`, testy komponentu |
| T45 (#145), PR #155, `1ac57fe` | W-74/K1–K4, W-75/K1–K2 (B1–B4, B8, B11, B12) | Pojemność punktu, kafel wyłączonego widoku, jedna liczba złożonych zamówień, limit alokacji stronami i z błędem, błąd danych klienta, matryca bez odświeżania przy niezapisanych zmianach, ilość > 0, pełna nazwa etapu | `POSConfigPanel.tsx`, `KPICards.tsx`, `pulpit/`, `useB2B.ts`, `B2BDashboard.tsx`, `useUprawnieniaWidokow.ts`, `AdminUprawnienia.tsx` (decyzja w T-145), `EditB2BOrderModal.tsx`, `B2BOrderList.tsx`, testy |
| T47 (#148), PR #157, `d1fe484` | W-71/K1, K3 | Migracja publikacji realtime: 9 tabel łańcucha w `supabase_realtime` | `supabase/migrations/20261209180100_n13_publikacja_realtime.sql`, pgTAP `n13_realtime.sql` (38), `katalog.sql` |
| T43 (#147), PR #159, `b1495f6` | W-73/K1, K2, K5, K6 | Archiwizacja i przywracanie przez RPC z kontrolą błędu, zapas UPDATE dla starej bazy, fikstura trasy innego kierowcy | `src/hooks/useArchive.ts`, `ArchiveActionMenu.tsx`, `e2e/fikstury/dane-admin.ts`, `F-13`, `tests/integracja/archiwizacja-tras.test.ts`, testy |
| T51 (#150), PR #160, `095ba6e` | W-77/K5–K6 | Migracja porządków bazy (contract funkcji inwentaryzacji, polityki `profiles`, indeksy), komunikat 500 `update-b2b-order`, `.temp`, `[local_smtp]`, `.env.example` | `supabase/migrations/20261209180200_n13_porzadki_bazy.sql`, pgTAP `n13_porzadki.sql`, `katalog.sql`, `rpc_pos_inventory.sql`, `supabase/functions/update-b2b-order/index.ts`, `edge-update-b2b-order.test.ts`, `.gitignore`, `config.toml`, `.env.example` |
| T46 (#146), PR #158, `a08cb0e` | W-75/K1, K3 (B5, B6, B7, B9, B10) | Znacznik dojrzewania, menu po zmianie szerokości, odmiana „brak/braki/braków”, komunikat ponownej inwentaryzacji (E-009), pusty wynik wyszukiwania smaku | `TodayProduction.tsx`, `UkladBiurowy.tsx`, `src/lib/odmiana.ts`, `DryStorageForm.tsx`, `InventoryForm.tsx`, `AdminPOSOverview.tsx`, `StanWedlugSmaku.tsx`, F-21 i F-22 (tekst z odmianą), testy |
| T48 (#149), PR #161, `1b7284b` | W-71/K4, K5 | Jeden mechanizm odświeżania na żywo w `DashboardLayout`; usunięte `useB2BRealtime`, `usePOSRealtime` i kanał `useAdminPOSOverview` | `src/hooks/useOdswiezanieNaZywo.ts`, `src/lib/naZywo.ts`, `DashboardLayout.tsx`, `useB2B.ts`, `usePOS.ts`, `useAdminPOSOverview.ts`, `B2BDashboard.tsx`, `POSDashboard.tsx`, testy |
| T49 (#151), PR #162, `e254ddc` | W-71/K2, W-76/K1–K7 | Test łańcucha z 7 panelami (projekt Playwright `lancuch`, tylko chromium); poprawka stanu punktu u prezesa (ruchy po inwentaryzacji) | `e2e/lancuch/lancuch.spec.ts`, `e2e/fikstury/dane-lancuch.ts`, `playwright.config.ts`, `src/hooks/stanEfektywny.ts`, `useAdmin.ts` |
| T50 (#152), PR #163, `5f4f00c` | W-77/K1–K4 | `tsconfig.test.json` w `pnpm typecheck`, próg lint 143, nazwy dostępne, martwy kod, e2e (mapa starego wyglądu, F-15/K3, komentarze) | `tsconfig.test.json`, `package.json` (skrypt `typecheck`), `scripts/lint-prog.mjs`, komponenty admina, b2b, uklad, `ui/sheet.tsx`, usunięte pliki martwego kodu, `e2e/wspolne/menu.ts`, pomocnicze e2e |
| T52 (#153) | O-8 (W-71–W-78) | Ta dokumentacja i sprawdzenie granic | `docs/wydanie/techniczna/wydanie-N13.md`, `docs/wydanie/produktowa/N13.md`, `README.md` („Środowiska”), `docs/07-realizacja/T-153.md` |

Bez zmian w całym N13 (`git diff --name-status 8a6df9b HEAD` na tych ścieżkach wypisuje tylko trzy nowe
migracje): istniejące migracje, `supabase/seed.sql`, `.github/workflows/`, `pnpm-lock.yaml`,
`pnpm-workspace.yaml`, `vite.config.ts`, `vitest.config.ts`, `vitest.integracja.config.ts`,
`eslint.config.js`, `index.html`, `docs/00-intake/zrodla/`. Wersje zależności bez zmian (`package.json`:
tylko skrypt `typecheck`). `supabase/config.toml`: tylko `[inbucket]` → `[local_smtp]`, porty bez zmian.

## Migracje

Trzy nowe migracje, zgodne wstecz (expand, a contract tylko dla funkcji, których aplikacja nie woła).
Stosowane tylko lokalnie (`shctl db`) i w CI (job `baza`); w bazie w chmurze nie były stosowane.
Kolejność stosowania: według znaczników czasu.

### `20261209180000_n13_uprawnienia.sql` (T42, ADR-034)

| Obiekt | Rodzaj | Opis |
|---|---|---|
| `public.archiwizuj_rekord(p_tabela text, p_id uuid, p_archiwizuj boolean, p_powod text default null)` | funkcja nowa, plpgsql, SECURITY DEFINER, `search_path = ''`, zwraca `jsonb` | Tabele tylko `delivery_points`, `b2b_orders`, `pos_requests`, `transfer_orders` (inna → `22023`); wymaga `is_admin_or_ceo(auth.uid())` (inaczej `42501` „Brak uprawnień do tej operacji.”); powód 3–1000 znaków po `trim`; zmienia wyłącznie `archived_at`, `archived_by`, `archive_reason`; 0 zmienionych wierszy (brak rekordu, już w stanie docelowym) → `P0002`. Nazwa tabeli przez `format('%I')` z listy |
| Granty `archiwizuj_rekord` | `revoke all … from public, anon, service_role`; `grant execute … to authenticated` | Tylko zalogowani; kontrola roli w treści |
| `public.is_pos_leader_for_location(uuid, uuid)` | `create or replace`, ta sama sygnatura, SQL, STABLE, SECURITY DEFINER, granty N4 | Nowy warunek `has_role(_user_id, 'pos_leader')` obok `leader_id` i `type = 'pos'`; `search_path` pusty (było `public`). Warunek roli dostają wszystkie polityki i RPC, które jej używają (`inventory_moves`, `pos_inventories`, `pos_requests`, `dry_stock_reports`, `point_employees`, `delivery_points`, `submit_pos_inventory_v2`) |
| „Operational roles can insert moves” (`inventory_moves`) | `alter policy` | Gałąź `pos_leader`: rola i punkt kierownika w `from_location` albo `to_location`; pozostałe role jak w N3 |
| „Warehouse can update order status” (`b2b_orders`) | `drop policy` | Magazyn bez UPDATE zamówień B2B; jego SELECT zostaje |
| `private.straz_zamowien_b2b()` | `create or replace` | Treść z N6 bez wyjątku `has_role(…, 'warehouse')` |

### `20261209180100_n13_publikacja_realtime.sql` (T47, ADR-033 pkt 1)

| Obiekt | Rodzaj | Opis |
|---|---|---|
| Publikacja `supabase_realtime` | `alter publication … add table`, idempotentnie (blok `do`, pomija tabele obecne w `pg_publication_tables`) | Dopisane: `production_batches`, `inventory_moves`, `pos_requests`, `pos_request_items`, `b2b_order_items`, `delivery_points`, `delivery_items`, `transfer_orders`, `pos_locations`. Zostają sprzed N13: `b2b_reservations`, `b2b_orders`, `flavors`, `pos_inventories`, `pos_inventory_items`. Razem 14 tabel `public` |
| Tożsamość replikacji | bez zmian (domyślna) | Bez `REPLICA IDENTITY FULL`: zdarzenie tylko unieważnia zapytania, więc `delete` z samym kluczem wystarcza |

### `20261209180200_n13_porzadki_bazy.sql` (T51, W-77 grupa 5)

| Obiekt | Rodzaj | Opis |
|---|---|---|
| `public.submit_pos_inventory(uuid, jsonb, jsonb, jsonb, uuid)` | `drop function` (contract) | Nikt jej nie woła (`grep` w `src/` i `supabase/functions/`) |
| `public.submit_pos_inventory_v2(uuid, jsonb, jsonb, jsonb, uuid)` (5 argumentów) | `drop function` (contract) | Zostaje wersja z 6 argumentami (`_empty_containers default 0`, N9), wołana przez `usePOSInventory.ts:213` od N9; wywołanie z 5 argumentami trafia teraz w nią zamiast kończyć się `42725` |
| Polityki SELECT `profiles` | `drop policy` ×3, `create policy` | Usunięte „Admins can view all profiles”, „Users can view own profile”, „Operational roles can view profiles”; nowa „Users read own profile, operational roles read all (N13)” (`to authenticated`, `(select auth.uid())`, `has_role` logistics/warehouse/driver). Odczyt administratora daje polityka ALL „Admins can manage all profiles” (bez zmian). Wynik odczytu każdej z 8 ról i konta bez roli bez zmian (`n13_porzadki.sql`) |
| Indeksy | `create index if not exists` | `idx_delivery_items_delivery_point_id`, `idx_dry_stock_reports_location_created`, `idx_dry_stock_report_items_report_id`, `idx_b2b_orders_client_created`, `idx_b2b_order_items_flavor_id` |

Poza migracjami: edge function `update-b2b-order` zwraca przy błędzie 500 ogólny komunikat „Nie udało się
zapisać zmian zamówienia” (szczegół błędu bazy tylko w `console.error` funkcji). Funkcja w chmurze zmienia
się dopiero przy jej wdrożeniu, które jest decyzją właściciela.

## Mapa realtime (ADR-033)

Jeden kanał na zalogowaną sesję: `useOdswiezanieNaZywo(user.id, user.role)` w
`src/components/DashboardLayout.tsx`, przez który przechodzi każdy panel z `src/lib/widoki.ts`
(`UkladBiurowy`: administrator, produkcja, magazyn, logistyka i kierowca; `UkladDotykowy`: punkt i
klient B2B). Nazwa kanału `na-zywo:<id użytkownika>:<licznik>`; `postgres_changes`, `event: '*'`, bez
filtrów, po jednej subskrypcji na tabelę z mapy `src/lib/naZywo.ts`.

| Tabela (publikacja) | Grupa kluczy TanStack Query unieważnianych po zdarzeniu |
|---|---|
| `production_batches`, `inventory_moves` (N13) | Stan: `current_stock`, `freezer_summary`, `batches`, `production_history`, `freezer-stock-by-batch`, `storage-location-stock`, `admin-freezer-data`, `admin-stock-matrix`, `admin-kpis`, `admin-alerts`, `admin-locations`, `admin-location-details`, `admin-pos-overview`, `pos-stock`, `pos-location-summary`, `pos-latest-shortages`, `incoming-deliveries`, `pos-delivery-history`, `truck-stock`, `truck-stock-detailed`, `logistics-truck-stock`, `ripening-flavors`, `b2b-products`, `b2b-availability` |
| `b2b_orders` (sprzed N13) | Zamówienia B2B: `logistics-accepted-orders`, `admin-b2b-orders`, `admin-kpis`, `admin-freezer-data`, `admin-locations`, `b2b-orders`, `b2b-availability`, `b2b-allocations`, `pending_orders`, `freezer_summary`; plus `logistics-w-trasie` |
| `b2b_reservations` (sprzed N13), `b2b_order_items` (N13) | Zamówienia B2B (jak wyżej, bez `logistics-w-trasie`) |
| `pos_requests` (N13) | Zapotrzebowania: `logistics-pos-orders`, `logistics-accepted-orders`, `pos-requests`, `admin-pos-orders`, `admin-pos-overview`, `admin-pos-detail`, `admin-pos-inventory-detail`, `admin-location-details`, `admin-locations`, `admin-kpis`; plus `logistics-w-trasie` |
| `pos_request_items` (N13) | Zapotrzebowania (jak wyżej, bez `logistics-w-trasie`) |
| `pos_inventories`, `pos_inventory_items` (sprzed N13) | Zapotrzebowania plus `pos-stock`, `pos-inventories`, `pos-inventory-detail`, `pos-latest-shortages`, `pos-last-inventory-values`, `pos-location-summary` |
| `delivery_points`, `transfer_orders` (N13) | Dostawy: `driver-deliveries`, `logistics-deliveries`, `logistics-accepted-orders`, `incoming-deliveries`, `pos-delivery-history`, `delivery-registry`, `truck-stock`, `logistics-truck-stock`, `b2b-orders`, `pos-requests`, `pos-stock`, `pos-location-summary`, `pos-latest-shortages`, `admin-pos-overview`, `admin-kpis`; plus `logistics-w-trasie` |
| `delivery_items` (N13) | Dostawy (jak wyżej, bez `logistics-w-trasie`) |
| `flavors` (sprzed N13) | `b2b-products`, `b2b-availability`, `flavors`, `flavors-active`, `admin-flavors`, `freezer_summary`, `admin-freezer-data`, `ripening-flavors` |
| `pos_locations` (N13) | `admin-locations`, `admin-location-details`, `admin-pos-overview`, `admin-pos-inventory-detail`, `pos-location`, `pos-location-summary`, `pos-stock`, `pos-inventories`, `pos-latest-shortages`, `pos-last-inventory-values`, `pos-requests`, `incoming-deliveries`, `pos-delivery-history`, `b2b-location` |

Zasady (ADR-033 pkt 3–6):

- Zdarzenie tylko unieważnia klucze (`invalidateQueries`, prefiks); zdarzenia z 300 ms
  (`OKNO_LACZENIA_MS`) dają jedno unieważnienie na klucz. Treść zdarzenia nie trafia do cache: dane wraca
  zapytanie ekranu z RLS SELECT, a Realtime i tak wysyła zdarzenie tylko roli, której polityka SELECT
  obejmuje wiersz (W-71/K3, `n13_realtime.sql`).
- Zapas: do pierwszego `SUBSCRIBED` i po każdym `CHANNEL_ERROR`, `TIMED_OUT`, `CLOSED` co 30 s
  (`ODSWIEZANIE_ZAPASOWE_MS`) unieważniane są wszystkie klucze mapy; po powrocie do `SUBSCRIBED` od razu
  jedno unieważnienie. Bez komunikatu na ekranie, z ostrzeżeniem w konsoli. Dotychczasowe
  `refetchInterval: 30_000` hooków dostaw i `useZamowieniaWTrasie` zostają.
- Formularze (koszyk B2B, inwentaryzacja, edycja zamówienia) nie resetują się po unieważnieniu
  (`na-zywo-formularze.test.tsx`). Klucze ekranów spoza łańcucha (matryca uprawnień, dziennik korekt,
  użytkownicy, konfiguracja) celowo poza mapą.
- Wylogowanie, odmontowanie i zmiana roli zamykają kanał (`removeChannel`).
- Nowa tabela łańcucha = wpis w publikacji (nowa migracja) i w `src/lib/naZywo.ts`; nowe zapytanie
  łańcucha = jego klucz w mapie (`tests/jednostkowe/na-zywo.test.ts` sprawdza zgodność mapy z migracją).

## Zgodność nowego kodu ze starą bazą

Stara baza w chmurze nie ma migracji N13 (ani wcześniejszych od M1, ADR-002). Macierz według zapasów
z ADR-033 pkt 4 i ADR-034 pkt 2:

| Ekran \ Baza | Stara baza (bez migracji N13) | Nowa baza (lokalna/CI, z N13) |
|---|---|---|
| Stary ekran (przed N13) | Jak dziś | Archiwizacja zwykłym UPDATE jak dziś (dla trasy innego kierowcy dalej bez skutku); magazyn traci zmianę zamówień B2B, a osoba przypisana do punktu bez roli `pos_leader` dostęp do punktu (żaden ekran tego nie wykonuje, ADR-034 „Konsekwencje”); stare subskrypcje B2B i punktu dostają zdarzenia jak dziś; inwentaryzacja woła wersję 6-argumentową, więc contract jej nie dotyka. Dowód: PR #156, #157, #160 (migracje z ekranami sprzed T43/T48), pełne e2e zielone |
| Nowy ekran (N13) | **Na żywo:** dla 5 tabel z dawnej publikacji zdarzenia przychodzą; dla 9 tabel N13 nie przychodzą. Według ADR-033 pkt 4 kanał przechodzi wtedy w zapas (co 30 s wszystkie klucze mapy); jeśli serwer Realtime przyjmie subskrypcję tabel spoza publikacji bez błędu (`SUBSCRIBED`), zapas się nie włącza i widoki tych tabel odświeżają się jak przed N13 (`refetchInterval` 30 s w dostawach i kolumnie „W trasie”, ponowne pobranie przy powrocie do karty). Nie sprawdzone na starej bazie (brak dostępu agentów). **Archiwizacja:** RPC kończy się `PGRST202`, więc zapasowy UPDATE z `.select('id')`; 0 wierszy (np. trasa innego kierowcy, bo zarząd nie ma polityki UPDATE `delivery_points`) → toast „Błąd archiwizacji” zamiast fałszywego sukcesu. Dowód: `src/hooks/useArchive.test.ts` (`PGRST202` z 0 i 1 wierszem), `ArchiveActionMenu.test.tsx`. **Pozostałe:** kolumna „W trasie”, stan punktu u prezesa, B1–B12 i nazwy dostępne czytają istniejące tabele i działają; uprawnienia kierownika i magazynu zostają jak przed N13 (luki W-78 zamyka dopiero migracja) | Pełne N13. Dowód: przebieg 48401691989 (PR #163, kod równy `HEAD`): e2e z testem łańcucha, integracja, pgTAP |

## Ryzyko: limit połączeń Realtime na produkcji

- Każda otwarta karta zalogowanej osoby trzyma jedno połączenie WebSocket z jednym kanałem i 14
  subskrypcjami `postgres_changes`. Osoba z dwoma kartami to dwa połączenia. Test łańcucha otwiera
  naraz 7 kontekstów i kilka kart na kontekst.
- Plan Supabase ma limit jednoczesnych połączeń Realtime i wiadomości na sekundę. Wartości dla planu
  docelowego trzeba sprawdzić przy zleceniu produkcyjnym (nowy projekt Supabase Cloud UE, ADR-002); N13
  ich nie sprawdzało i nie ma do nich dostępu.
- Przy kilkunastu użytkownikach i kilkuset zmianach dziennie (ADR-033 „Konsekwencje”) obciążenie jest
  małe. Każde zdarzenie wywołuje jednak ponowne zapytania aktywnych widoków u każdego subskrybenta
  (okno 300 ms łączy serie), a `postgres_changes` sprawdza polityki SELECT dla każdego subskrybenta przy
  każdej zmianie.
- Po przekroczeniu limitu nowe połączenie nie dochodzi do `SUBSCRIBED`, więc działa zapas 30 s: aplikacja
  zostaje poprawna, tylko wolniejsza. Bez komunikatu na ekranie (W-71 Z2), ostrzeżenie w konsoli.
- Na produkcji ta sama migracja publikacji musi być zastosowana w bazie docelowej (inaczej jak w macierzy
  wyżej: „nowy ekran, stara baza”).
- Działania przy zleceniu produkcyjnym: limit planu wobec liczby kont i kart; ewentualnie zamykanie kanału
  w karcie w tle albo zmniejszenie liczby tabel w mapie.

## `lint:prog` przed i po (W-77/K2)

| Stan | Błędy | Próg | `no-explicit-any` | `no-empty-object-type` | `no-require-imports` | Ostrzeżenia | Źródło |
|---|---|---|---|---|---|---|---|
| Przed N13 (`8a6df9b`) | 147 | 152 | 144 | 2 | 1 | 12 | `wydanie-N12.md` (stan po N12, kod bez zmian do `8a6df9b`); raporty T-143, T-144, T-148 („147 błędów przy progu 152”) |
| Po N13 (`HEAD`) | **143** | **143** | 140 | 2 | 1 | 12 | lokalnie na gałęzi T52: „✖ 155 problems (143 errors, 12 warnings)”, „lint: 143 błędów, równo z progiem 143.”; job `lint` w przebiegu 48401691989 |

Spadek o 4 błędy `no-explicit-any`: T45 −2 (`POSConfigPanel.tsx`, raport T-145: 145), T43 −2
(`catch (e: any)` → `unknown` w `ArchiveActionMenu.tsx`, raport T-147: 143 przy progu 152).
Pozostałe zadania bez nowych błędów (raporty). T50 obniżyło próg w `scripts/lint-prog.mjs` do 143
(`tests/jednostkowe/lint-prog.test.ts`).

## Baza: pgTAP, `db lint`, `db advisors`

Job `baza` biegł na PR zmieniających `supabase/` albo `package.json`; pozostałe PR go pomijały.

| Zadanie | PR, przebieg | Wynik |
|---|---|---|
| T42 | #156, 48327301917 | Migracje od zera z seedem; pgTAP zielone; lokalnie `shctl db test`: 22 pliki, 2573 asercje (`n13_uprawnienia.sql` 133) |
| T47 | #157, 48339095683 | pgTAP „Result: PASS” (`n13_realtime.sql` 38, `katalog.sql` 53); lokalnie 23 pliki, 2612 asercji; `db advisors` tylko `WARN` na obiektach sprzed N13 (raport T-148) |
| T51 | #160, 48350564089 | pgTAP zielone; lokalnie 24 pliki, 2626 asercji; `db advisors`: znikają `unindexed_foreign_keys` dla `delivery_items`, `dry_stock_report_items`, `b2b_order_items`; zostaje `multiple_permissive_policies` dla `profiles` SELECT (polityka ALL administratora i nowa polityka); bez ostrzeżenia `[inbucket]` |
| T50 | #163, 48401691989 | Job `baza` uruchomiony przez zmianę `package.json`; zielony na kodzie równym `HEAD` |

Ostrzeżenie advisora dla `archiwizuj_rekord` (SECURITY DEFINER z EXECUTE dla `authenticated`) to ten sam
wzorzec co istniejące RPC projektu (raport T-143, „Ryzyka”).

## Testy i CI

Każdy PR N13 ma zielony pełny przebieg na swoim ostatnim commicie: workflow CI (`zakres`, `lint`,
`typecheck`, `test`, `build`, `audit`, `integracja`, `e2e`, `baza` przy zmianie `supabase/` albo
`package.json`) i workflow SH (`check-dod`, `gitleaks`). Źródło: `gh pr view NR --json statusCheckRollup`.

| Zadanie (issue) | PR | Ostatni commit PR | CI | SH | `baza` |
|---|---|---|---|---|---|
| T42 (#143) | #156 | `88dea83` | 48327301917 | 48327302085 | zielony |
| T44 (#144) | #154 | `80bb674` | 48333866930 | 48333867000 | pominięty |
| T45 (#145) | #155 | `d1c66fc` | 48334864212 | 48334865055 | pominięty |
| T47 (#148) | #157 | `5c99423` | 48339095683 | 48339095856 | zielony |
| T43 (#147) | #159 | `90d5c9a` | 48340162826 | 48340162484 | pominięty |
| T51 (#150) | #160 | `ec671f8` | 48350564089 | 48350564061 | zielony |
| T46 (#146) | #158 | `07d708b` | 48368399388 | 48368399137 | pominięty |
| T48 (#149) | #161 | `b7c63d8` | 48374601784 | 48374601921 | pominięty |
| T49 (#151) | #162 | `77aa5c5` | 48395225694 | 48395225565 | pominięty |
| T50 (#152) | #163 | `7ab8076` | 48401691989 | 48401691632 | zielony |

**Przebieg na kodzie równym `HEAD`.** Przebieg 48401691989 (PR #163) testował `7ab8076`, który zawiera
wszystkie wcześniejsze zadania N13 (`git merge-base --is-ancestor e254ddc 7ab8076`), a
`git diff 7ab8076 5f4f00c` na `src`, `e2e`, `tests`, `supabase`, `package.json`, `playwright.config.ts`,
`scripts`, `tsconfig.test.json` jest pusty. Po nim na `main` weszły tylko pliki wspólne orkiestratora i ta
dokumentacja. Lokalnie na gałęzi T52: `lint:prog` (143/143), `typecheck`, `test` (56 plików, 642 testy) i
`build` zielone.

Test łańcucha (W-76): przebieg 48388569112 (PR #162) zielony, projekt `lancuch` 29,1 s (limit 10 min),
cały `e2e` 301 testów w 10,5 min bez ponowień; czasy kroków K1–K7 w raporcie T-151. Jeden błąd wykryty
testem naprawiony w N13 (stan punktu u prezesa, `stanEfektywny.ts`); żaden nie wymagał nowej funkcji
(S-Z1).

Oznaczeń oczekiwanej porażki brak: `grep -rnE '^[[:space:]]*(test\.(fails?|fixme)\(|select todo\()' e2e
tests supabase/tests src` pusty na `HEAD`. Jedyny `test.skip` łańcucha to okno ±15 min wokół północy w
Polsce (W-76 R5). Niestabilny e2e: W-72/K3 w webkit (`WebKit encountered an internal error` przy
`page.goto`, przeszedł w retry, przebieg 48384573667).

### Zmienione oczekiwania istniejących testów

| Zadanie | Zmiana oczekiwania (celowa) |
|---|---|
| T42 | `rls_macierz.sql`: `warehouse` × UPDATE `b2b_orders` „nie”, sonda INSERT ruchu kierownika do Mroźni „nie”, nowe przypadki `pos_leader`; `rls_logistyka_b2b.sql`: strażnik bez magazynu; `katalog.sql`: nowe sumy md5 i lista funkcji; `rls_dostawy_odbior.sql` (lider bez roli `ok:0`, magazyn nie zmienia zamówienia) i `rpc_triggery.sql` (sonda B-119 do punktu kierownika) — pliki spoza listy specyfikacji, uzasadnienie w T-143 |
| T47 | `katalog.sql`: skład publikacji (14 tabel), `plan(53)` |
| T51 | `katalog.sql`: bez trzech polityk `profiles` i dwóch funkcji inwentaryzacji, nowa polityka N13, liczba funkcji DEFINER `[22, 20]`; `rpc_pos_inventory.sql`: tylko wersja 6-argumentowa |
| T43 | Fikstura `wstawTraseFikstury` z wymaganym `kierowcaId` (dawna linia 906); F-13/K3 sprawdza trasę innego kierowcy |
| T46 | F-21 i F-22: tekst komunikatu z odmianą („1 brak zgłoszony”, `Wykryto \d+ (brak|braki|braków) — …`) |
| T50 | `lint-prog.test.ts`: próg 143; `edycja-zamowienia-b2b.test.tsx`: `order_number` w fiksturze; e2e: lokator F-15/K3 i komentarze (bez zmiany oczekiwań) |
| T42, T44, T45 | `czcionka-lokalna.test.ts`: tylko ścieżka do designu v2 po przeniesieniu do `docs/cykle/` |

## Uruchomienie lokalne

Bez zmian względem `README.md`, „Uruchomienie”; nowe migracje stosuje `shctl db reset`:

1. `pnpm install --frozen-lockfile` (lock bez zmian w N13).
2. `shctl db start --projekt lodovato`, potem `shctl db reset --projekt lodovato` (wszystkie migracje z
   trzema migracjami N13 i `supabase/seed.sql`). Lokalny Supabase ma Realtime.
3. `.env.local` z `shctl db status --projekt lodovato` (wzór `.env.example`).
4. `pnpm dev --port 55526 --strictPort`. Dwa panele obok siebie: dwa okna przeglądarki w trybie
   prywatnym albo dwa profile, zalogowane na różne konta seeda.

Nigdy baza w chmurze (ADR-002).

## Cofnięcie

Kolejność od ostatniej zmiany. Commity zadań to squash-merge, więc `git revert SHA` bez `-m`. Po każdym
kroku pełne CI (`workflow_dispatch`). Kod (kroki 1–4) i baza (kroki 5–7) cofają się niezależnie: każdy
ekran N13 działa na bazie bez migracji N13 (macierz wyżej).

1. **Porządki kodu (T50):** rewert PR #163 (`5f4f00c`). Wraca martwy kod, próg 152 i `typecheck` bez
   `tsconfig.test.json`. Wspólne pliki z wcześniejszymi zadaniami (`POSConfigPanel.tsx`,
   `EditB2BOrderModal.tsx`, `ArchiveActionMenu.tsx`, `StanWedlugSmaku.tsx`, `useLogistics.ts`, F-21,
   F-22), więc rewert T50 idzie przed rewertami T43, T44, T45 i T46.
2. **Test łańcucha i stan punktu u prezesa (T49):** rewert PR #162 (`e254ddc`). „Stan globalny” i
   „Całkowity Stan” wracają do samego widoku `location_effective_stock` (bez ruchów po inwentaryzacji).
3. **Mechanizm na żywo (ADR-033, „Konsekwencje”):** rewert PR #161 (`1b7284b`, T48). Wracają
   `useB2BRealtime`, `usePOSRealtime` i kanał `useAdminPOSOverview`; inne widoki znowu wymagają
   przeładowania. Szybsze cofnięcie bez rewertu: usunięcie wywołania `useOdswiezanieNaZywo` w
   `DashboardLayout.tsx` (wtedy żadnego odświeżania na żywo, także w B2B i punkcie).
4. **Ekrany M18:** rewert w dowolnej kolejności, po krokach 1–3: PR #158 (`a08cb0e`, T46), #159
   (`b1495f6`, T43), #155 (`1ac57fe`, T45; po T48, bo T48 zmienia później `useB2B.ts` i `B2BDashboard.tsx`),
   #154 (`b5b866d`, T44; po T50, bo T50 zmienia `useLogistics.ts`). Rewert T43 przywraca zwykły UPDATE
   archiwizacji (cichy brak skutku dla trasy innego kierowcy).
5. **Porządki bazy (T51):** nowa migracja odtwarzająca dwie usunięte funkcje inwentaryzacji (treści z
   migracji N9 i wcześniejszych, granty N4) tylko gdy jakiś klient ich potrzebuje (aplikacja nie), polityki
   SELECT `profiles` sprzed N13 (treści z migracji źródłowych, wynik odczytu ten sam) i `drop index` pięciu
   indeksów (opcjonalne, nie zmieniają wyników). Edge function: rewert pliku i wdrożenie funkcji.
   `.gitignore`, `.temp` i `[local_smtp]` bez potrzeby cofania.
6. **Publikacja realtime (T47):** nowa migracja `alter publication supabase_realtime drop table
   public.production_batches, public.inventory_moves, public.pos_requests, public.pos_request_items,
   public.b2b_order_items, public.delivery_points, public.delivery_items, public.transfer_orders,
   public.pos_locations;` (komentarz w migracji). Nowy ekran przechodzi wtedy w stan „stara baza”.
7. **Uprawnienia (T42, ADR-034 „Konsekwencje”):** nowa migracja przywracająca treść
   `is_pos_leader_for_location` z `20260416131456`, WITH CHECK „Operational roles can insert moves” z
   `20261205175255_n3_polityki_zapisu.sql`, politykę „Warehouse can update order status” z
   `20260306002409` i treść `private.straz_zamowien_b2b()` z `20261206095804_n6_dostawy.sql`.
   `archiwizuj_rekord` zostaje do kolejnego wydania (expand/contract); nowy ekran nadal z niej korzysta.
   Wracają luki W-78 (kierownik bez roli, ruchy cudzych punktów, magazyn zmienia zamówienia).

Żadnej z istniejących migracji nie zmieniamy; cofnięcie bazy to zawsze nowa migracja.

## Skutki publikacji w Lovable i migracji w chmurze

Kod trafia do Lovable przez synchronizację z GitHubem. Publikacja i migracja starej bazy w chmurze tylko
osobną decyzją właściciela (`docs/decyzje.md`); N13 nie robi żadnej z nich.

- **Publikacja bez migracji bazy:** ekrany N13 działają (macierz wyżej). Na żywo tylko dla 5 tabel
  dawnej publikacji, reszta jak przed N13 albo co 30 s. Archiwizacja trasy innego kierowcy przez zarząd
  pokazuje „Błąd archiwizacji” zamiast fałszywego sukcesu (sama archiwizacja wymaga migracji). Luki
  uprawnień kierownika i magazynu zostają.
- **Migracja bazy bez publikacji:** stara aplikacja działa jak dziś; magazyn i przypisani do punktu bez
  roli kierownika tracą zapisy, których ekrany nie wykonują.
- **Obie:** pełne N13. Trzy migracje N13 trzeba zastosować w kolejności znaczników czasu i po wszystkich
  wcześniejszych migracjach repo (stara baza nie ma migracji od M1, więc to decyzja zlecenia
  produkcyjnego, ADR-002).
- **Zależności:** bez zmian (`package.json` poza skryptem, lock), więc build Lovable jak dziś.
- **Edge function `update-b2b-order`:** zmiana komunikatu 500 trafia do chmury tylko przy wdrożeniu funkcji.
- Jeśli Lovable zaproponuje zmianę bazy albo zależności, właściciel jej nie zatwierdza bez osobnej
  decyzji.

## Znany stan

- `useAdminLocations` (lista lokalizacji, kolumna stanu) i odczyt samego `location_effective_stock` bez
  stronicowania liczą stan punktu z inwentaryzacji bez późniejszych ruchów (T-151, „Drobne uwagi”).
- `LogisticsPickingQueue.tsx` wydaje zamówienia punktów ścieżką B2B (`zaladuj_zamowienie_b2b`), bo nie
  przekazywało `isB2B`; zachowanie sprzed N13 (T-152, „Drobne uwagi”).
- `src/integrations/supabase/types.ts` nadal opisuje usunięte `submit_pos_inventory` i przeciążenie
  5-argumentowe `submit_pos_inventory_v2` (T-150); `supabase gen types` nie był uruchamiany.
- `profiles` SELECT: nadal dwie polityki permisywne (ALL administratora i nowa), ostrzeżenie advisora
  `multiple_permissive_policies`.
- `tsconfig.test.json` ma `strictNullChecks: false` jak aplikacja (T-152, „Decyzje”).
- `ui/dialog.tsx` ma angielskie „Close” (sr-only); `LocationsList.tsx` ma przyciski w przycisku
  akordeonu.
- Licznik przy menu „Zamówienia B2B” liczy z zarchiwizowanymi (`useAdminKPIs`), a Pulpit już jedną
  liczbą bez nich (T-145).
- Komunikat B9 (ponowna inwentaryzacja) opiera się na sprawdzeniu przed zapisem; przy jednoczesnym zapisie
  drugiego kierownika tego punktu może opisać stan sprzed jego zapisu (T-146).
- Kolumna „W trasie”: zamówienia `in_route` bez zamkniętego punktu trasy (stare dane) zostają w kolumnie
  bez końca (T-144).
- `refetchInterval: 30_000` w hookach dostaw zostaje obok mechanizmu na żywo (ADR-033 pkt 4).
- Paczka JS 1,38 MB (ostrzeżenie `vite build` o chunku > 500 kB), czcionki 48 i 85 kB.
