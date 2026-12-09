# Wydanie N12: numer zamówienia B2B, design v2, matryca uprawnień (techniczne)

Zlecenie N12, kamienie M15–M17, zadania T30–T41 (issue #115–#126); ADR-030, ADR-031, ADR-032.
Wymagania W-61–W-70 (karty `docs/00-intake/funkcje/W-61.md`–`W-69.md`; W-70 bez karty, kryteria w
`docs/00-intake/specyfikacja.md`). Plan: `docs/04-plan/plan.md`. Raporty zadań:
`docs/07-realizacja/T-115.md`–`T-126.md`. Dowody granic całego N12 (wyjście komend): `T-126.md`,
„Dowody”.

## Co zmieniono

Kolejność według merge'a na `main`. Commity zadań na `main` to squash-merge PR. Punkt odniesienia
„przed N12”: `3f3235b` (ostatni commit `main` przed merge'em pierwszego zadania N12, rodzic `0dac80b`).

| Zadanie (issue), PR, commit | Wymagania | Zmiana | Pliki (skrót) |
|---|---|---|---|
| T30 (#115), PR #127, `0dac80b` | W-61/K1–K8, K10 | Migracja numeru zamówienia B2B: kolumna, funkcje, numery wsteczne, triggery, nowe treści `submit_b2b_order` i `zaladuj_zamowienie_b2b` | `supabase/migrations/20261208221840_n12_numer_zamowienia_b2b.sql`, pgTAP `n12_numer_zamowienia.sql`, `katalog.sql`, `n7_wydanie_trasy.sql` (jedna asercja notatki, E-002), test integracyjny, `types.ts` |
| T32 (#116), PR #128, `12257d3` | W-62/K1, K2, K5, K6 | Fundament v2: czcionka Inter z repo, tokeny stanów i smaków, rejestr widoków, hook roli, układy, pomocnik e2e `otworzWidok`, podział F-23 | `src/assets/fonts/`, `src/index.css`, `tailwind.config.ts`, `src/lib/widoki.ts`, `src/hooks/useWidokiRoli.ts`, `src/components/uklad/`, `e2e/wspolne/menu.ts`, pomocniki `nawigacja.ts` |
| T36 (#119), PR #130, `264fac4` | W-64/K1–K3 | Panel Magazynu v2, stan według smaku | `WarehouseDashboard.tsx`, `src/components/warehouse/` (`StanWedlugSmaku`, `InventoryList`), W-64 e2e |
| T34 (#118), PR #131, `8c2b0cf` | W-69/K1, K5–K8, K10; W-70/K2 | Migracja matrycy uprawnień: dwie tabele, RLS, dwie funkcje | `supabase/migrations/20261209101500_n12_uprawnienia_widokow.sql`, pgTAP `n12_uprawnienia_widokow.sql`, `rls_macierz.sql`, `katalog.sql`, test integracyjny, `widoki-rejestr.test.ts`, `types.ts` |
| T31 (#117), PR #129, `f52e934` | W-61/K9, K11, K12 | Numer na ekranach klienta, administratora, logistyki i kierowcy; zapas na starej bazie | `src/lib/numerZamowienia.ts`, komponenty b2b, admin, logistyki i kierowcy, hooki tylko w zakresie numeru, e2e F-09, F-13, F-16, F-18, F-25, F-26 (E-003) |
| T38 (#120), PR #133, `93b587d` | W-66/K1–K4 | Panel Produkcji v2: kafelki z wyszukiwarką i filtrem, rejestracja partii w panelu obok listy | `ProductionDashboard.tsx`, `src/components/production/` (`ProductionModal.tsx` usunięty), F-14, W-66 e2e, F-04 (jedna linia, E-005) |
| T39 (#121), PR #132, `0912630` | W-67/K1–K4, W-62/K4 | Punkt sprzedaży v2: układ dotykowy, Start z zadaniami dnia, inwentaryzacja smak po smaku | `POSDashboard.tsx`, `src/components/pos/` (`ActionGrid.tsx` usunięty), F-20–F-24, W-67 e2e, F-06 (E-005) |
| T33 (#122), PR #134, `bcf6cab` | W-63/K1–K5, W-62/K3 | Panel Administratora i Prezesa v2: menu 5 grup, Pulpit „Wymaga uwagi”, pasek etapów B2B | `AdminDashboard.tsx`, `KPICards.tsx`, `AlertsList.tsx`, `src/components/admin/pulpit/`, F-02, F-06, F-07, F-09, F-11, W-63 e2e |
| T37 (#123), PR #135, `f3fca93` | W-65/K1–K4 | Panel Logistyki i Kierowcy v2: kompletacja w kolumnach, dolny pasek na telefonie | `LogisticsDashboard.tsx`, `LogisticsPickingQueue.tsx`, `DeliveryDetail.tsx`, F-16, F-18, F-19, F-12 (E-005), W-65 e2e |
| T35 (#125), PR #137, `3e6620b` | W-69/K2–K4, K9 | Ekran „Uprawnienia”, egzekwowanie matrycy w menu, trasach i po logowaniu, strona „Brak dostępnych widoków” | `AdminUprawnienia.tsx`, `useUprawnieniaWidokow.ts`, `useWidokiRoli.ts` (źródło), `ProtectedRoute.tsx`, `App.tsx`, `types/auth.ts`, `Login.tsx`, `AuthContext.tsx`, `PendingApproval.tsx`, `BrakWidokow.tsx`, W-69 e2e, `widoki.test.ts` (E-006), `PanelAdmina.test.tsx` (E-007) |
| T40 (#124), PR #136, `c0f4b8d` | W-68/K1–K4 | Panel Klienta B2B v2: pasek dotykowy, koszyk jako ekran albo obok katalogu, pasek koszyka, pasek etapów zamówienia | `B2BDashboard.tsx`, `src/components/b2b/` (`CartDrawer.tsx` usunięty), F-25, W-68 e2e, F-04, F-07, F-10 (E-005, E-008) |
| T41 (#126) | W-70/K1–K5 (całość) | Ta dokumentacja i sprawdzenie granic | `docs/wydanie/techniczna/wydanie-N12.md`, `docs/wydanie/produktowa/N12.md`, `docs/07-realizacja/T-126.md` |

Bez zmian w całym N12 (`git diff --name-only 3f3235b HEAD` na tych ścieżkach wypisuje tylko dwie
nowe migracje): istniejące migracje, `supabase/seed.sql`, `supabase/config.toml`,
`supabase/functions/`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.github/workflows/`,
`scripts/`, `playwright.config.ts`, `vite.config.ts`, `vitest.config.ts`,
`vitest.integracja.config.ts`, `eslint.config.js`, `tsconfig*.json`, `index.html`, `e2e/fikstury/`,
`docs/00-intake/zrodla/`.

## Migracje

Dwie nowe migracje, obie zgodne wstecz (expand). Stosowane tylko lokalnie (`shctl db`) i w CI (job
`baza`); w bazie w chmurze nie były stosowane.

### `20261208221840_n12_numer_zamowienia_b2b.sql` (T30, ADR-030)

| Obiekt | Rodzaj | Opis |
|---|---|---|
| `public.b2b_orders.order_number` | kolumna `text NOT NULL` | Dodana jako nullable, wypełniona numerami wstecznymi, potem `NOT NULL` |
| `b2b_orders_order_number_key` | `UNIQUE` | Numer unikalny |
| `b2b_orders_order_number_format` | `CHECK` | `^[0-9]{8}_[a-z0-9]{1,30}(_[0-9]+)?$` |
| `private.normalizuj_nazwe_zamowienia(text)` | funkcja, `immutable`, INVOKER, `search_path = ''` | `translate` polskich liter wielkich i małych, `lower`, usunięcie `[^a-z0-9]`, `left 30`; pusto albo `null` → `klient` |
| `private.nazwa_klienta_zamowienia(uuid)` | funkcja, `stable`, INVOKER, `search_path = ''` | Nazwa najstarszego punktu `b2b`/`b2b_virtual` klienta (remis po `id`), inaczej `profiles.name`, inaczej `null` |
| `private.nadaj_numer_zamowienia_b2b()` | funkcja triggera, SECURITY DEFINER, `search_path = ''` | Dzień `coalesce(new.created_at, now())` w Europe/Warsaw, blokada `pg_advisory_xact_lock(hashtextextended('b2b_order_number:' || baza, 0))`, następna końcówka `_2`, `_3`; wartość z wywołania zawsze nadpisana |
| `private.chron_numer_zamowienia_b2b()` | funkcja triggera, INVOKER | Zmiana numeru → `ORDER_NUMBER_IMMUTABLE` dla każdej roli, także `service_role` |
| `nadaj_numer_zamowienia_b2b` | trigger `BEFORE INSERT` na `b2b_orders` | Nadaje numer każdemu nowemu zamówieniu (RPC, seed, fikstury) |
| `chron_numer_zamowienia_b2b` | trigger `BEFORE UPDATE OF order_number` | Numer stały |
| `public.submit_b2b_order` | `create or replace`, ta sama sygnatura, SECURITY DEFINER, granty bez zmian | Jedyna zmiana: pole `order_number` w wyniku (także przy odpowiedzi idempotentnej) |
| `public.zaladuj_zamowienie_b2b` | `create or replace`, ta sama sygnatura, SECURITY INVOKER jak w N7 | Jedyna zmiana: notatka ruchu `Załadunek B2B <numer>` |

Cztery funkcje `private`: `revoke all … from public, anon, authenticated`. Bez nowych polityk RLS i bez
zmian grantów tabeli. Numery wsteczne: jedno `update` z `row_number() over (partition by baza order
by created_at, id)`, także dla zamówień zarchiwizowanych i z `client_id null`.

### `20261209101500_n12_uprawnienia_widokow.sql` (T34, ADR-031)

| Obiekt | Rodzaj | Opis |
|---|---|---|
| `public.uprawnienia_widokow` | tabela, RLS | `(widok, rola)` PK, `dozwolony boolean default true`, `zmieniono`; CHECK `uprawnienia_widokow_bez_admina` (`rola <> 'admin'`) i `uprawnienia_widokow_klucz` (`^[a-z0-9_]+\.[a-z0-9_]+$`); 73 wiersze dozwolonych par, wszystkie `true` |
| `public.uprawnienia_widokow_historia` | tabela, RLS, tylko dopisywanie | `id` identity, `kiedy`, `kto` (FK `auth.users`, `on delete set null`), `widok`, `rola`, `stara`, `nowa`; indeks `uprawnienia_widokow_historia_kto_idx` |
| „Admins and own role read view permissions (N12)” | polityka SELECT `to authenticated` | `has_role((select auth.uid()), 'admin') or has_role((select auth.uid()), rola)` |
| „Admins read view permission history (N12)” | polityka SELECT `to authenticated` | Tylko administrator |
| Granty | `revoke` | `insert, update, delete, truncate` od `public, anon, authenticated` na obu tabelach; `anon` bez SELECT; sekwencja historii bez grantów dla ról aplikacji |
| `public.zapisz_uprawnienia_widokow(jsonb, bigint)` | funkcja, SECURITY DEFINER, `search_path = ''` | Tylko administrator (`NOT_AUTHORIZED`, 42501); walidacja par (`NIEDOZWOLONE`, 22023); blokada doradcza; pozycje równe bieżącym pomijane; wersja `coalesce(max(id), 0)` historii (`KONFLIKT_WERSJI`); `update` i jeden wpis historii na zmienione pole |
| `public.wersja_uprawnien_widokow()` | funkcja, SECURITY DEFINER, `search_path = ''` | Bieżąca wersja, tylko administrator |

Obie funkcje: `revoke all … from public, anon`, `grant execute … to authenticated`.

## Zgodność wstecz: macierze

### Numer zamówienia (ADR-030 pkt 12)

| Ekran \ Baza | Stara baza (chmura, bez N12) | Nowa baza (lokalna/CI, z N12) |
|---|---|---|
| Stary ekran (przed N12) | Jak dziś. Dowód: kod sprzed N12 (`3f3235b`) jest identyczny z `81f6645` (`git diff --stat 81f6645 3f3235b -- src supabase e2e tests …` pusty), pełny przebieg CI 48055577650 (N11) | Kolumnę i pole wyniku RPC ignoruje; zamówienia dostają numer w bazie. Dowód: PR #127 (T30), przebieg 48179384541: migracja z ekranami sprzed T31 i istniejące e2e (chromium, webkit) zielone; istniejące pgTAP wstawiające zamówienia wprost zielone bez zmian (wyjątek: oczekiwana notatka w `n7_wydanie_trasy.sql:374`, E-002) |
| Nowy ekran (N12) | Dzisiejszy skrót UUID (8 pierwszych albo 4 ostatnie znaki), bez błędu i pustego ekranu (W-61/K12). Dowód: `tests/jednostkowe/numer-zamowienia.test.ts` (28 testów: brak pola, `null`, pusty → skrót; `42703` i `PGRST204` → jedno ponowienie bez kolumny dla `useB2BOrders`, `useAcceptedOrders`, `AdminCleanup`, `useDriverDeliveries`; `useSubmitB2BOrder` i `useAdminB2BOrders` bez numeru), `src/components/driver/DeliveryDetail.test.tsx` (dostawa bez numeru bez błędu) | Pełny numer wszędzie (W-61/K9, K11). Dowód: PR #129 (T31), przebieg 48258298355: e2e F-09, F-13, F-16, F-18 (W-61/K11), F-25 (K3), F-26 |

### Matryca uprawnień (ADR-031 pkt 6)

| Ekran \ Baza | Stara baza (bez tabel matrycy) | Nowa baza (z tabelami matrycy) |
|---|---|---|
| Stary ekran (przed T35) | Jak dziś (role z `allowedRoles` w `App.tsx`). Dowód jak w wierszu numeru: przebieg 48055577650 | Tabel nie zna, działa jak dziś. Dowód: PR #131 (T34), przebieg 48256713281: migracja matrycy z ekranami bez odczytu matrycy, e2e i `logowanie/role.spec.ts` zielone |
| Nowy ekran (N12) | Błąd odczytu (`PGRST205`, `42P01` albo inny) → dzisiejsze uprawnienia z rejestru, bez błędu na ekranie; ekran „Uprawnienia” pokazuje „Nie udało się wczytać uprawnień.” i nie pozwala zapisać. Dowód: `src/hooks/useWidokiRoli.test.tsx` (błędy PGRST205, 42P01 i 08006 → rejestr; administrator bez odczytu bazy), `src/components/admin/AdminUprawnienia.test.tsx` („Nie udało się wczytać uprawnień.” bez przełączników i „Zapisz”) | Widoki według matrycy; wartości startowe = dostęp sprzed N12 (W-69/K2). Dowód: PR #137 (T35), przebieg 48274117381: `e2e/admin/W-69-uprawnienia.spec.ts` (K3, K4), `e2e/logowanie/role.spec.ts` i `F-01` bez zmian; `useWidokiRoli.test.tsx`: dla 6 tras i 8 ról `ProtectedRoute` daje te same role co tabela tras sprzed N12 |

Aplikacja nigdy nie blokuje wszystkich widoków przez błąd odczytu matrycy: matryca tylko zawęża.

## Ryzyko RLS (W-69/K10, ADR-031 pkt 7)

Matryca ukrywa widoki w menu i blokuje wejście przez trasę albo link `?widok=`. RLS danych, polityki,
granty i RPC paneli się nie zmieniły. **Wyłączenie widoku nie odbiera roli danych tego widoku przez
API**: użytkownik z wiedzą techniczną odczyta przez klucz `anon` i swoją sesję to samo, co jego rola
czytała przed N12. Ryzyko przyjął właściciel (odpowiedź 6 specyfikacji).

Dowód świadomego przyjęcia: `tests/integracja/uprawnienia-widokow.test.ts`, test K10 (job
`integracja`, przebieg 48256713281): administrator wyłącza `magazyn.straty`, konto Magazynu widzi
`dozwolony: false` we własnym wierszu matrycy, a zapytania o stan mroźni (`current_stock`) i ruchy strat
(`inventory_moves`, `type = loss`) zwracają to samo co przed wyłączeniem. Ekran „Uprawnienia” mówi to
wprost: „Nie zmienia dostępu do danych w bazie.” Zmiana RLS według matrycy wymaga osobnego zlecenia.

Inne granice matrycy: administrator zawsze widzi wszystko (`rola <> 'admin'` w tabeli); zapis tylko
przez funkcję z kontrolą `has_role(…, 'admin')` (Prezes bez zapisu); para widok × rola spoza dzisiejszego
dostępu do danych nie istnieje w tabeli, więc matryca nie może rozszerzyć dostępu (`NIEDOZWOLONE`).

## Rejestr widoków i klucze

`src/lib/widoki.ts` (T32) to jedno źródło dla menu, tras, przekierowań i matrycy: 42 widoki matrycy i
`admin.uprawnienia` (tylko administrator, poza matrycą). Format klucza `panel.zakladka`, a wartość
`?widok=` to część po kropce (np. `/warehouse?widok=straty`). `tests/jednostkowe/widoki-rejestr.test.ts`
sprawdza, że rejestr i migracja mają te same 73 pary.

| Panel (trasa) | Role z dostępem do danych | Grupy menu v2 | Klucze |
|---|---|---|---|
| `admin` (`/admin`) | ceo (administrator zawsze) | Operacje, Stany, Katalog, Kontrola, System | `admin.pulpit`, `admin.zamowienia_b2b`, `admin.zamowienia_pos`, `admin.trasy`, `admin.mroznia`, `admin.stan_pos`, `admin.stan_globalny`, `admin.magazyn_suchy`, `admin.produkty`, `admin.lokalizacje`, `admin.alokacje`, `admin.dziennik`, `admin.korekty`, `admin.bezpieczenstwo`, `admin.porzadkowanie`, `admin.uzytkownicy`, `admin.konfiguracja_pos`; `admin.uprawnienia` tylko administrator |
| `produkcja` (`/production`) | production_manager, ceo | Produkcja, Katalog, Historia | `produkcja.zasilenie`, `produkcja.mroznia`, `produkcja.smaki`, `produkcja.historia` |
| `magazyn` (`/warehouse`) | warehouse, ceo | Mroźnia, Ruchy | `magazyn.stan`, `magazyn.wydanie`, `magazyn.zwroty`, `magazyn.straty` |
| `logistyka` (`/logistics`) | logistics, driver, ceo | Dzień, Ruchy | `logistyka.pulpit`, `logistyka.kompletacja`, `logistyka.auto`, `logistyka.trasy`, `logistyka.zwroty`, `logistyka.mroznia` |
| `pos` (`/pos`) | pos_leader, ceo | Pasek, Więcej | `pos.start`, `pos.stan`, `pos.inwentaryzacja`, `pos.dostawy`, `pos.braki`, `pos.magazyn_suchy`, `pos.historia` |
| `b2b` (`/b2b`) | b2b_client, ceo | Pasek | `b2b.start`, `b2b.katalog`, `b2b.zamowienia`, `b2b.dostawy` |

Razem 73 pary: Prezes 42, production_manager 4, warehouse 4, logistics 6, driver 6, pos_leader 7,
b2b_client 4. Hooki w `src/hooks/useWidokiRoli.ts`: `useWidokiRoli(panel)` (widoki roli w kolejności
rejestru; od T35 z matrycy, odświeżanie co 60 s i przy powrocie do okna) i `useAktywnyWidok(panel)`
(`?widok=`; brak albo nieznany → pierwszy dostępny). Przekierowanie po logowaniu: `sciezkaStartowa` w
`src/types/auth.ts` (pierwszy włączony widok roli, `/brak-widokow` przy braku, `/oczekiwanie` bez
roli).

Nowa zakładka w przyszłości: wpis w rejestrze i migracja wierszy matrycy. Klucz z rejestru bez wiersza
w bazie jest włączony dla ról z dostępem do danych panelu (ADR-031 pkt 5, R7).

## Układy

`src/components/uklad/` (T32) na shadcn/ui i lucide-react, bez nowych zależności:

| Układ | Panele | Nawigacja |
|---|---|---|
| `UkladBiurowy` | Administrator i Prezes, Magazyn, Produkcja, Logistyka i Kierowca | Od 1024 px boczne menu w grupach (`MenuBoczne`, `PozycjaMenu`), poniżej 1024 px przycisk „Menu” z listą od dołu (`ArkuszDolny`); wariant `pasekNaTelefonie` (Logistyka): do 767 px dolny pasek |
| `UkladDotykowy` | Punkt sprzedaży, Klient B2B | Do 767 px dolny pasek, od 768 px szyna z boku; najwyżej 5 pozycji, reszta w „Więcej” |

Elementy pomocnicze: `DuzyLicznik` (plus i minus 56 px), `KartaZadania`, `KafelLiczby`, `TytulSekcji`,
`NaglowekStrony`, `useZapytanieMedialne`, tony v2 w `ton.ts`. Kontrakt dla e2e: każda pozycja nawigacji
ma `data-widok="<klucz>"`, korzeń układu `data-uklad`; aktywna pozycja `aria-current="page"`, licznik
pomijany przy zerze. `e2e/wspolne/menu.ts` (`otworzWidok`) działa na starym i nowym wyglądzie (mapa
`DZISIAJ` dzisiejszych etykiet). Nagłówek `DashboardLayout.tsx` bez zmian (układy go owijają). Czcionka:
`src/assets/fonts/Inter-latin.woff2` i `Inter-latin-ext.woff2` (SIL OFL 1.1, `LICENSE.txt`), w
`dist/assets/` po buildzie, bez Google Fonts. Ekrany logowania, oczekiwania, aktywacji i błędu bez zmian.

## `lint:prog` przed i po (W-70/K4)

| Stan | Błędy | Próg | `no-explicit-any` | `prefer-const` | `no-empty-object-type` | `no-require-imports` | Ostrzeżenia | Źródło |
|---|---|---|---|---|---|---|---|---|
| Przed N12 (`3f3235b`, kod = `81f6645`) | 152 | 152 | 149 | 0 | 2 | 1 | 12 | przebieg 48055577650, job `lint` 147440222116: „lint: 152 błędów, równo z progiem 152.”; raport T-115 (152 na gałęzi T30) |
| Po N12 (`HEAD`) | **147** | 152 | 144 | 0 | 2 | 1 | 12 | lokalnie na gałęzi T41: „✖ 159 problems (147 errors, 12 warnings)”, „lint: 147 błędów, próg 152.”; ten sam wynik w jobie `lint` 148205939116 (przebieg 48276017437, PR #136 T40) |

Liczba błędów nie rosła w żadnym zadaniu (raporty T-115–T-125) i spadła o 5 (`no-explicit-any`):
T38 −1 (usunięty `ProductionModal.tsx`), T39 −3 (`InventoryForm.tsx`), T40 −1 (`catch (err: any)` w
`B2BDashboard.tsx`); 148 w raportach T-123 i T-125 to stan po T38 i T39. Próg w
`scripts/lint-prog.mjs` zostaje 152 (plik poza zakresem N12); można go obniżyć do 147 osobnym zadaniem.

## Baza: pgTAP, `db lint`, `db advisors` (W-70/K2)

Job `baza` biegł tylko na PR zadań z migracją (zmiana w `supabase/`); pozostałe PR go pomijały.

| Zadanie | Przebieg, job | Wynik |
|---|---|---|
| T30 | 48179384541 (ostatni commit PR #127); raport: 48177080431, job 147869947797 | Migracje od zera z seedem, pgTAP zielone (`n12_numer_zamowienia.sql` 46 asercji, `katalog.sql` 47); `db lint`: ostrzeżenia tylko w funkcjach sprzed N12 (w `zaladuj_zamowienie_b2b` to samo co przed N12, linia z N7); `db advisors`: tylko wydajność na obiektach sprzed N12, 0 bezpieczeństwa |
| T34 | 48256713281 (ostatni commit PR #131); raport: 48254706853, job 148133497032 | Obie migracje N12 od zera z seedem; pgTAP „Result: PASS” (`n12_uprawnienia_widokow.sql` 47, `katalog.sql` 50, `rls_macierz.sql`, `n12_numer_zamowienia.sql`); `db lint` tej samej długości co przed T30; `db advisors`: 139 wpisów, 0 `SECURITY`, 0 `ERROR`, jak przed N12 (przebieg 47797116256) |

Lokalnie (`shctl db reset`, `shctl db test`): T30 „Files=20, Tests=2301”, T34 „Files=21, Tests=2431 …
Result: PASS”. Od T34 `supabase/` się nie zmieniało (`git diff --name-only 8c2b0cf HEAD -- supabase`
pusty), więc stan bazy po obu migracjach jest ten sam co w przebiegu 48256713281.

## Testy i CI (W-70/K1)

Każdy PR T30–T40 ma zielony pełny przebieg na swoim ostatnim commicie: workflow CI (`zakres`, `lint`,
`typecheck`, `test`, `build`, `audit`, `integracja`, `e2e` w chromium i webkit, `baza` przy zmianie
`supabase/`) i workflow SH (`check-dod`, `gitleaks`). Źródło: `gh pr view NR --json statusCheckRollup`.

| Zadanie | PR | Ostatni commit PR | CI | SH | `baza` |
|---|---|---|---|---|---|
| T30 (#115) | #127 | `485d19e` | 48179384541 | 48179384382 | zielony |
| T32 (#116) | #128 | `e373ec6` | 48250796637 | 48250796704 | pominięty |
| T36 (#119) | #130 | `b20f182` | 48255535994 | 48255536123 | pominięty |
| T34 (#118) | #131 | `d60c579` | 48256713281 | 48256713304 | zielony |
| T31 (#117) | #129 | `ba95999` | 48258298355 | 48258298353 | pominięty |
| T38 (#120) | #133 | `3677d4a` | 48264579232 | 48264579206 | pominięty |
| T39 (#121) | #132 | `b534a06` | 48264930881 | 48264930872 | pominięty |
| T33 (#122) | #134 | `d7705ca` | 48266549866 | 48266549656 | pominięty |
| T37 (#123) | #135 | `ebc3a2f` | 48271671814 | 48271671205 | pominięty |
| T35 (#125) | #137 | `a51223d` | 48274117381 | 48274117336 | pominięty |
| T40 (#124) | #136 | `72189bf` | 48276017437 | 48276017225 | pominięty |

**Przebieg na kodzie równym `HEAD`.** CI na PR testuje połączenie gałęzi z `main` z chwili
przebiegu (`refs/pull/N/merge`), a push na `main` uruchamia tylko `zakres` (smoke). Ostatnie dwa pełne
przebiegi testowały:

- 48274117381 (T35): `Merge a51223d… into f3fca93…` (`main` z T37, bez T40);
- 48276017437 (T40): `Merge 72189bf… into f3fca93…` (`main` z T37, bez T35).

Kod `HEAD` = `f3fca93` + T35 + T40 i nie miał pełnego przebiegu CI w tym połączeniu. Pliki T35 i T40 są
rozłączne (`git diff --name-only f3fca93 3e6620b` i `3e6620b c0f4b8d`, raport T-126). Lokalnie na
`HEAD`: `lint:prog`, `typecheck`, `test` (42 pliki, 487 testów) i `build` zielone. E2E i integracji nie
da się uruchomić lokalnie; dowodem dla `HEAD` będzie przebieg `workflow_dispatch` (pełny zakres) na
gałęzi T41, który uruchamia orkiestrator (raport T-126, „Ryzyka”).

Niestabilne testy e2e (zielone przy ponowieniu, `retries: 1`, poza zmianami N12): `F-06/K1` (webkit,
PR #129, #132, #133) i `F-17 B-602` (webkit, PR #129). Oznaczeń oczekiwanej porażki brak (W-70/K3):
`grep -rnE '^[[:space:]]*(test\.fails?\(|select todo\()' e2e tests supabase/tests src` pusty na `HEAD`.

### Zmienione oczekiwania istniejących testów

Oczekiwania co do danych (stany, ilości, statusy, zapisy, komunikaty) zmieniły się tylko w formacie
numeru zamówienia. Pozostałe zmiany istniejących testów to selektory, nawigacja i kroki interakcji
zmienionego układu.

| Zadanie | Format numeru (oczekiwanie) | Tylko selektory, nawigacja, kroki |
|---|---|---|
| T30 | `supabase/tests/n7_wydanie_trasy.sql:374`: notatka `Załadunek B2B #…` → `'Załadunek B2B ' || order_number` (E-002) | — |
| T31 | `e2e/admin/F-09` (wiersz po pełnym numerze), `F-13` (numer w porządkowaniu, B-340), `e2e/operacje/F-16` (numer na kafelku i w alercie), `e2e/pos-b2b/F-25` (numer w potwierdzeniu i na liście), `F-26` (numer z `b2b_orders.order_number`, regex formatu ADR-030; E-003); `F-18` dostał nowy test W-61/K11 | — |
| T32 | — | `F-14`, `F-15` (klik zakładki → `otworzWidok`), podział F-23 na część punktu i `F-23-odbior-dostaw-b2b.spec.ts` (testy przeniesione dosłownie), `e2e/admin/nawigacja.ts`, `e2e/pos-b2b/nawigacja.ts` (delegują do `otworzWidok`) |
| T33 | — | `F-02` (kafle `[data-kpi]`, aktywna pozycja `aria-current`, karta „Wymaga uwagi”; nowy test W-63/K2), `F-06` (kafel), `F-07`, `F-09` (czekanie na `[data-uklad]`), `F-11` (`region` zamiast `tabpanel`) |
| T36 | — | brak (F-15 bez zmian) |
| T37 | — | `F-16`, `F-18`, `F-19` (wejście przez `otworzWidok`), `F-12` (E-005) |
| T38 | — | `F-14` (`region` panelu zamiast `dialog`; dodana kontrola partii na liście dzisiejszych), `F-04` (E-005) |
| T39 | — | `F-20`–`F-24` (zadania Startu zamiast kafelków, kroki inwentaryzacji z `DuzyLicznik`), `F-06` (E-005) |
| T40 | — | `F-25` (przycisk Koszyka, `region` zamiast `dialog`), `F-04`, `F-07`, `F-10` (`otworzWidok`, `[data-uklad]` zamiast `tabpanel`; E-005, E-008) |
| T35 | — | `tests/jednostkowe/widoki.test.ts` (stała tabela tras zamiast parsowania `App.tsx`, E-006), `src/components/admin/pulpit/PanelAdmina.test.tsx` (atrapa `AdminUprawnienia`, E-007) |

## Uruchomienie lokalne

Bez zmian względem `README.md`, „Uruchomienie”; nowe migracje stosuje `shctl db reset`:

1. `pnpm install --frozen-lockfile` (lock bez zmian w N12).
2. `shctl db start --projekt lodovato`, potem `shctl db reset --projekt lodovato` (wszystkie migracje z
   obiema migracjami N12 i `supabase/seed.sql`; zamówienia seeda dostają numery).
3. `.env.local` z `shctl db status --projekt lodovato` (wzór `.env.example`).
4. `pnpm dev --port 55526 --strictPort`.

Nigdy baza w chmurze (ADR-002). Czcionka ładuje się z aplikacji, więc działa też bez internetu.

## Cofnięcie

Kolejność od ostatniej zmiany. Commity zadań to squash-merge, więc `git revert SHA` bez `-m`. Po każdym
kroku pełne CI (`workflow_dispatch`).

1. **Ekran matrycy (ADR-031 pkt 10, część ekranu):** rewert PR #137 (`3e6620b`, T35). Wraca
   `allowedRoles` w `App.tsx`; `useWidokiRoli` znowu czyta rejestr. Tabele matrycy zostają nieużywane.
2. **Panele v2 (ADR-032 pkt 13):** rewert PR paneli w dowolnej kolejności: #136 (`c0f4b8d`, T40),
   #135 (`f3fca93`, T37), #134 (`bcf6cab`, T33), #132 (`0912630`, T39), #133 (`93b587d`, T38), #130
   (`264fac4`, T36). Każdy panel wraca do dzisiejszego wyglądu; `otworzWidok` działa w obu stanach.
   Wspólne pliki: T35 zmienia `AdminDashboard.tsx` po T33 (stąd krok 1 przed rewertem T33); T33 i T40
   zmieniają specy admina po T31, T38 i T39 (`F-04`, `F-06`, `F-07`, `F-09`), więc rewert idzie od
   najpóźniejszego PR. Zmiany e2e z E-005 cofają się razem z PR panelu, który je wprowadził.
3. **Numer na ekranach (ADR-030 pkt 14, ekran):** rewert PR #129 (`f52e934`, T31) po rewertach T33,
   T37 i T40, które później zmieniły te same pliki (`LogisticsPickingQueue.tsx`, `DeliveryDetail.tsx`,
   `B2BOrderList.tsx`, `B2BDashboard.tsx`, `F-09`, `F-16`, `F-18`, `F-25`).
4. **Fundament (ADR-032 pkt 13):** rewert PR #128 (`12257d3`, T32) dopiero po rewertach wszystkich
   paneli i T35 (rejestr, hook, układy i pomocniki e2e są ich podstawą). Wraca Google Fonts.
5. **Baza matrycy (ADR-031 pkt 10):** nowa migracja z `drop function` `zapisz_uprawnienia_widokow` i
   `wersja_uprawnien_widokow` oraz `drop table` obu tabel (historia zmian przepada — do potwierdzenia
   przez właściciela przy cofnięciu). Nie zmieniać pliku `20261209101500_…`. Nowy ekran po cofnięciu
   bazy działa na dzisiejszych uprawnieniach z rejestru (macierz wyżej).
6. **Baza numeru (ADR-030 pkt 14):** nowa migracja z `drop trigger` obu triggerów, `drop function`
   czterech funkcji `private` (dwie funkcje triggerów i dwie pomocnicze), treściami
   `submit_b2b_order` i `zaladuj_zamowienie_b2b` skopiowanymi z N10 i N7 oraz `drop constraint`
   `b2b_orders_order_number_key` i `b2b_orders_order_number_format`. **Kolumna `order_number`
   zostaje** (contract dopiero w kolejnym wydaniu). Nowy ekran po cofnięciu bazy pokazuje numer albo,
   bez kolumny, skrót UUID.

Kroki 5 i 6 są niezależne od kroków 1–4 (macierze zgodności). Cofnięcie samego wyglądu nie wymaga zmian
bazy.

## Skutki publikacji w Lovable i migracji w chmurze

Kod trafia do Lovable przez synchronizację z GitHubem. Publikacja i migracja starej bazy w chmurze tylko
osobną decyzją właściciela (`docs/decyzje.md`); N12 nie robi żadnej z nich.

- **Publikacja bez migracji bazy:** nowe ekrany działają; numer zamówienia to dzisiejszy skrót
  identyfikatora; każda rola ma uprawnienia sprzed N12; ekran „Uprawnienia” pokazuje „Nie udało się
  wczytać uprawnień.” i nie zapisuje.
- **Migracja bazy bez publikacji:** stara aplikacja działa jak dziś; zamówienia dostają numery w bazie
  (niewidoczne na starych ekranach); notatka załadunku z RPC ma już numer; tabele matrycy nieużywane.
- **Obie:** pełny numer i matryca. Obie migracje trzeba zastosować w kolejności znaczników czasu.
- **Zależności:** bez zmian (`package.json`, lock), więc build Lovable jak dziś. Czcionka i ikony z repo
  i obecnych paczek.
- Jeśli Lovable zaproponuje zmianę bazy albo zależności, właściciel jej nie zatwierdza bez osobnej
  decyzji.

## Znany stan

- Kolumna „W trasie” w kompletacji jest pusta: dzisiejsze hooki nie pobierają zamówień `in_route`
  (T-123, „Ryzyka”); pokazanie ich wymaga zmiany `useLogistics.ts` osobnym zadaniem.
- Kafel KPI Pulpitu prowadzący do widoku wyłączonego w matrycy jest aktywnym przyciskiem bez skutku
  (T-125, „Drobne uwagi”).
- Martwy kod: `src/components/b2b/OrderHistory.tsx`, `PinPadModal.tsx`, `DailyReportForm.tsx`,
  `SalesPanel.tsx`, `ReportShortageForm.tsx`, `src/pages/DriverDashboard.tsx` (niepodpięty),
  `ROLE_ROUTES` w `src/types/auth.ts`.
- Mapa dzisiejszych etykiet `DZISIAJ` w `e2e/wspolne/menu.ts`, `KAFELKI_POS`, `ZakladkaB2B` i wariant
  „Panel Zarządzania” w pomocnikach e2e opisują już nieistniejące zakładki; do usunięcia w kolejnym
  cyklu (ADR-032, „Konsekwencje”).
- `pnpm typecheck` nie obejmuje `e2e/` ani `tests/` (`tsconfig.app.json`); błąd typu w e2e wychodzi
  dopiero w CI. Zastany błąd typów `e2e/fikstury/dane-operacje.ts(604,42)` przy `tsc --strict`.
- Wygląd widoków Auto, Trasy (oś czasu), Zwroty i puste w Logistyce, Mroźni i Smaków w Produkcji oraz
  historii partii „dzień po dniu” to dzisiejsze komponenty w nowym układzie (kryteria tego nie wymagały).
- Niestabilne e2e webkit: `F-06/K1`, `F-17 B-602` (sprzed N12).
- Paczka JS 1,37 MB (ostrzeżenie `vite build` o chunku > 500 kB), czcionki 48 i 85 kB.
- Zależności i lock bez zmian względem N11; job `audit` jest raportem (nie blokuje) i był zielony na
  każdym PR. Liczby wpisów po N12 nie były liczone osobno (stan N11: `wydanie-N11.md`).
