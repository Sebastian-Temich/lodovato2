# Wydanie N9: inwentaryzacja punktu, ilości braków i kompletacja (techniczne)

Zlecenie N9, issue #85 (T21); ADR-027. Karty W-46, W-47, wymaganie testowe W-48 (kryteria w
specyfikacji). Naprawa B-121 i B-501. Raport zadania: `docs/07-realizacja/T-85.md`.

## Co zmieniono

Jedna nowa migracja i trzy pliki `src/`. Bez nowych tabel, kolumn, polityk, grantów i funkcji; bez
zmian `src/integrations/`, `supabase/functions/`, `supabase/seed.sql`, `supabase/config.toml`.

| Miejsce | Było | Jest | Błąd, wymaganie |
|---|---|---|---|
| `supabase/migrations/20261206215626_n9_inwentaryzacja.sql` (nowa) | `public.submit_pos_inventory_v2(uuid, jsonb, jsonb, jsonb, uuid, integer)` z `20260421104304_8df17e89-6719-4443-9534-57a35c3dd030.sql`: ilość pozycji z `s->>'quantity'`, anulowanie dzisiejszego zapotrzebowania od `date_trunc('day', now())` (strefa sesji, UTC), `search_path = public` | `CREATE OR REPLACE` z tą samą sygnaturą, wartościami domyślnymi, wynikiem `jsonb`, `plpgsql` i SECURITY DEFINER; tylko trzy zmiany: ilość `COALESCE((s->>'shortage_qty')::integer, 0)` przy tym samym filtrze `shortage_qty > 0` i wykryciu `_has_shortages`; dzień anulowania jako zakres `created_at` od północy do północy Europe/Warsaw; `search_path = ''` i pełne nazwy. Bez `grant`/`revoke` (granty N4 zostają). Komentarz cofnięcia w nagłówku | B-121; W-46/K1–K3, K5, W-48/K5; ADR-027 pkt 1, 2, 9 |
| `src/hooks/usePOSInventory.ts` (`useSubmitInventory`) | `_shortages` bez `quantity` | każda pozycja `_shortages` dostaje `quantity: s.shortage_qty`; reszta argumentów i obsługa błędów bez zmian | B-121; W-46/K4; ADR-027 pkt 3 |
| `src/components/logistics/POSOrderResolver.tsx` (okno „Kompletacja: nazwa punktu”) | „Postęp kompletacji” sumuje wszystkie braki; „Załaduj na pojazd” aktywny dopiero przy pełnym pokryciu każdej pozycji, także `dry` | braki lodów (`classic`, `category`) i produkty suche (`dry`) osobno; postęp tylko z braków lodów; przycisk aktywny od jednej kuwety i gdy nic się nie zapisuje; pozycja `dry` z nazwą z `useDryProducts` (gdy brak — `reference_key`) i tekstem „Brakuje N szt. — produkt suchy, poza kompletacją z mroźni”, bez listy smaków i odznaki | W-46/K6; ADR-027 pkt 4 |
| `src/components/pos/InventoryForm.tsx` | pusta inwentaryzacja: `order.length === 0 && Object.keys(dryValues).length === 0` | `order.length === 0`; tekst komunikatu bez zmian | B-501; W-47/K1, K4; ADR-027 pkt 5 |

Zapis kompletacji (`skompletuj_zapotrzebowanie`, zapis zapasowy ADR-024), wersja pięcioargumentowa
`submit_pos_inventory_v2`, `submit_pos_inventory` (v1), `useDryStorage.ts` i `useLogistics.ts` bez
zmian.

## Macierz zgodności (ADR-027 pkt 8, W-48/K7)

| Ekran \ Baza | Stara baza (chmura, bez N2–N9) | Nowa baza (lokalna, CI, z N9) |
|---|---|---|
| Stary ekran (Lovable przed publikacją) | Jak dziś: ilości 0 (B-121), B-501 otwarte, okno „0/0” i komplet od razu. Dowód: stara baza i stary ekran się nie zmieniają | Ilości z `shortage_qty` (naprawione w bazie), dzień polski przy anulowaniu; B-501 otwarte; stare okno wymaga pełnego pokrycia także produktów suchych (tylko do publikacji ekranu na nowej bazie; ryzyko przyjęte w specyfikacji). Dowód: pgTAP `rpc_pos_inventory.sql` (stary ekran wysyła braki bez `quantity`: test „B-121: pozycja zapotrzebowania ma ilość równą shortage_qty z inwentaryzacji”) |
| Nowy ekran (N9) | Ilości z przesłanego `quantity` (stara funkcja czyta to pole); okno od jednej kuwety, suche informacyjnie; B-501 naprawione; dzień anulowania nadal UTC. Dowód: test jednostkowy W-46/K4 `tests/jednostkowe/inwentaryzacja-ilosc.test.ts` („B-121: każda pozycja _shortages ma quantity równe shortage_qty”, „B-121: argumenty rpc submit_pos_inventory_v2 jak przed N9, z dodanym tylko quantity w _shortages”); okno i formularz nie zależą od bazy | Wszystko naprawione. Dowody: pgTAP W-46/K1–K3, K5 (`rpc_pos_inventory.sql`), e2e W-46/K6 (`F-16-logistyka-kompletacja.spec.ts`), W-46/K7 i W-47/K1 (`F-21-inwentaryzacja.spec.ts`) |

## Testy i CI

- pgTAP (job `baza`, lokalnie `shctl db test --projekt lodovato`):
  - `supabase/tests/rpc_pos_inventory.sql`: `todo('B-121', 1)` zdjęte, test B-121 zielony jako regresja;
    nowe testy W-46/K2 (`shortage_qty` 2 i `quantity` 5 → 2; samo `quantity` 3 → `has_shortages`
    fałszywe, bez zapotrzebowania i pozycji), W-46/K3 (braki 0 i 4 → jedna pozycja 4; bez braków → bez
    zapotrzebowania), W-46/K5 (para zapotrzebowań `submitted` z `created_at` = północ dnia polskiego
    −30 min i +30 min: „dziś 00:30” `cancelled`, „wczoraj 23:30” `submitted`, jedno nowe otwarte
    dzisiejsze; powtórzone z `set local timezone to 'America/New_York'`); `plan(23)`. Testy
    uprawnień, idempotencji i `DUPLICATE_FLAVOR` bez zmiany oczekiwań. Na starej treści funkcji 7 z
    23 testów czerwonych (B-121, K2, K3, K5 w obu strefach), na nowej wszystkie zielone.
  - `supabase/tests/katalog.sql`: test sumy definicji wyłącza tylko sześcioargumentowe przeciążenie
    (`pg_get_function_identity_arguments`), suma `615699cd8ecad8b0c48bf8052f4e44d5` równa na
    `origin/main` z tym wyłączeniem i po migracji N9 (poprzednia wartość bez wyłączenia:
    `bcba4e685b500a1e2aba4f3a0a3cb4fa`); wiersz `search_path` tego przeciążenia `{"search_path=\"\""}`.
    Listy grantów i SECURITY DEFINER bez zmian; `rls_macierz.sql` bez zmian.
- Vitest (job `test`): `tests/jednostkowe/inwentaryzacja-ilosc.test.ts` (nowy, 4 testy, B-121 w
  nazwach) z atrapą `rpc`; `atrapa-supabase.ts` bez zmian.
- e2e (job `e2e`, chromium i webkit):
  - `F-16-logistyka-kompletacja.spec.ts`: nowy test „W-46/K6: …” od `/logistics` › „Zamówienia” ›
    „Skompletuj”: brak kategorii 2 i produktu suchego 1 (fikstura `dane-operacje.ts` z typem `dry`,
    produkt z seeda) → „0/2”, „Brakuje 1 szt. — produkt suchy, poza kompletacją z mroźni”, „0/2 szt.”,
    przycisk nieaktywny; po jednej kuwecie „1/2”, przycisk aktywny, „Towar skompletowany i
    załadowany”, 1 kuweta na aucie, zapotrzebowanie `ready_for_dispatch`. F-16/K1–K4 bez zmian.
  - `F-21-inwentaryzacja.spec.ts`: nowy test „W-46/K7 B-121: …” od `/pos` › „INWENTARYZACJA”
    (Śmietanka 1/4 → podgląd „brak 3”, pozycja `classic`/`cream` w bazie z ilością 3, odczyt przez
    `dane-pos-b2b.ts`); „F-21/K4 B-501: …” bez `test.fail(true, "B-501")`. F-21/K1, K2, K4 bez zmian.
- Oznaczenia oczekiwanych porażek innych błędów (B-114, B-301, B-320–B-322, B-340, B-401) bez zmian;
  B-121 i B-501 bez oznaczeń (W-48/K1, K2).
- Przebiegi CI: PR #86, CI 47707748528 i SH 47707748573, wszystkie joby zielone (`lint`, `typecheck`,
  `test`, `build`, `baza`, `integracja`, `e2e`, `audit`, `gitleaks`, `check-dod`); e2e (job
  146267862358) 241 passed, 1 flaky (F-15/K3 w chromium, znany, zielony w ponowieniu), nowe testy N9
  zielone w chromium i webkit. Szczegóły i wyjście komend dowodowych: `docs/07-realizacja/T-85.md`.

## Advisors

Migracja zmienia treść jednej funkcji (bez tabel i polityk). Punkt odniesienia: ostatni nie pominięty
job `baza` PR scalonego do `main` (PR #80, przebieg 47676483117, job 146167419420). Wynik N9 (PR #86,
job 146267862356): 139 wpisów WARN (103 `auth_rls_initplan`, 35 `multiple_permissive_policies`, 1
`duplicate_index`), lista `cache_key` identyczna, bez nowych wpisów (także bez
`function_search_path_mutable`).

## Uruchomienie lokalne

Bez zmian: `README.md`, „Uruchomienie”. `shctl db start --projekt lodovato`, `shctl db reset --projekt
lodovato` (migracje z N9 i seed), `shctl db test --projekt lodovato`, `pnpm dev --port 55526
--strictPort`. Nigdy baza w chmurze (ADR-002).

## Cofnięcie (ADR-027 pkt 9)

- **Baza:** nowa migracja (bez edycji migracji N9) z poprzednią treścią funkcji skopiowaną z
  `supabase/migrations/20260421104304_8df17e89-6719-4443-9534-57a35c3dd030.sql`, linie 69-252 (od
  `CREATE OR REPLACE FUNCTION public.submit_pos_inventory_v2(` z `_empty_containers` do końca pliku:
  `SET search_path TO 'public'`, ilość z `quantity`, dzień UTC), oraz w `supabase/tests/katalog.sql`
  przywrócenie wiersza `search_path` (`{search_path=public}`) i sumy sprzed N9. Granty zostają
  (`CREATE OR REPLACE`). Ekran po cofnięciu bazy działa i dalej zapisuje poprawne ilości (wysyła
  `quantity`).
- **Ekran:** revert PR zadania #85. Dane się nie zmieniają: zapotrzebowania zapisane po N9 mają
  poprawne ilości, dawne zostają z zerami (odp. 4).

## Skutki publikacji w Lovable

Kod `src/` trafia do Lovable przez synchronizację z GitHubem; publikacja tylko decyzją właściciela.
Migracja N9 jest stosowana tylko lokalnie i w CI, nie w bazie w chmurze.

- **Po publikacji ekranu na obecnej bazie (chmura):** ilości braków w zapotrzebowaniu są poprawne
  (ekran wysyła `quantity`), okno kompletacji działa od jednej kuwety z produktami suchymi jako
  informacją, pusta inwentaryzacja się nie zapisuje. **Dzień anulowania dzisiejszego zapotrzebowania
  zostaje według UTC**, bo funkcja w chmurze się nie zmienia. Inwentaryzacja między północą a 1:00
  (zima) albo 2:00 (lato) czasu polskiego wypada jeszcze w poprzednim dniu UTC, więc anuluje
  zapotrzebowanie z wieczora poprzedniego dnia polskiego. Z kolei zapotrzebowanie złożone w tym
  nocnym oknie nie zostanie anulowane przez późniejszą inwentaryzację tego samego dnia polskiego,
  więc punkt może mieć dwa otwarte zapotrzebowania.
- **Do publikacji:** produkcja zostaje ze starym ekranem, więc B-121 i B-501 są tam otwarte.
- **Migracje:** jeśli Lovable zaproponuje zastosowanie migracji albo zmianę bazy, właściciel tego nie
  zatwierdza bez osobnej decyzji (ADR-027 pkt 10).
- **Dawne dane:** zapotrzebowania zapisane wcześniej z ilością 0 zostają bez poprawek (odp. 4).

## Znany stan

- Pusta inwentaryzacja sprawdzana tylko w formularzu; baza dalej przyjmuje puste `_items` (odp. 5).
- Punkt bez lodów (zero kuwet) bez zmian (odp. 6).
- Braki liczy urządzenie kierownika; baza przyjmuje je bez sprawdzenia (poza N9).
