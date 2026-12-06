# Wydanie N8: data „dziś” i data dostawy w Europe/Warsaw (techniczne)

Zlecenie N8, issue #79 (T20); ADR-025, ADR-026. Karty W-42, W-43, W-44, wymaganie testowe W-45
(kryteria w specyfikacji). Naprawa B-602 i B-603. Raport zadania: `docs/07-realizacja/T-79.md`.

## Co zmieniono

Ekran liczy „dziś” jako dzień kalendarzowy w Polsce (Europe/Warsaw), a datę dostawy zamówienia
hurtowego bierze z dnia klikniętego w kalendarzu. Jedna wspólna funkcja w nowym module, pięć hooków ją
woła. Baza bez zmian: bez migracji, bez zmian funkcji, polityk, grantów, typów i `supabase/functions/`;
w `supabase/` zmienia się tylko `seed.sql` (dane lokalne i CI).

| Miejsce | Było | Jest | Błąd, wymaganie |
|---|---|---|---|
| `src/lib/dataLokalna.ts` (nowy) | — | `STREFA_POLSKA`, `dzisWarszawa(teraz?)`, `zakresDniaWarszawa(teraz?)`, `dataKalendarza(data)`; `Intl.DateTimeFormat` ze strefą `Europe/Warsaw` i `formatToParts`, przesunięcie strefy liczone dla chwili północy, `format` z `date-fns` dla daty kalendarza; bez aliasu `@/` i bez nowej zależności | ADR-025 pkt 1 |
| `useTodayBatches` (`src/hooks/useBatches.ts`, „Dziś Wyprodukowano”, F-14) | `gte ${UTC}T00:00:00`, `lte ${UTC}T23:59:59` (bez strefy, luka po 23:59:59) | `gte(od)`, `lt(do)` z `zakresDniaWarszawa()` (północ–północ czasu polskiego, koniec wyłącznie, ISO `Z`) | B-602; W-42/K1 |
| `useDriverDeliveries` (`src/hooks/useDeliveries.ts`, „Moja Trasa”, F-18) | `delivery_date = dzień UTC` | `delivery_date = dzisWarszawa()` | B-602; W-42/K2 |
| `useLogisticsDeliveries` (`src/hooks/useLogistics.ts`, „Auto”, F-17) | j.w. | j.w. | B-602; W-42/K2 |
| `useTransferOut` (`src/hooks/useInventory.ts`, „Wydanie towaru”, F-15) | `deliveryDate` = dzień UTC | `deliveryDate = dzisWarszawa()`, ta sama wartość w `rpc('wydaj_z_mrozni', { _delivery_date })` i w zapisie zapasowym `delivery_points` | B-602; W-43/K1 |
| `useAssignToDriver` (`src/hooks/useLogistics.ts`, „Przypisz do kierowcy”, F-16) | j.w. | j.w. dla `rpc('przypisz_trase')` | B-602; W-43/K2 |
| `useSubmitB2BOrder` (`src/hooks/useB2B.ts`, koszyk, F-25) | `deliveryDate.toISOString().split('T')[0]` (w Polsce dzień wcześniej) | `dataKalendarza(deliveryDate)` (części lokalne, bez przeliczania stref) | B-603; W-44/K1, K2 |
| `src/components/warehouse/DemandView.tsx` | nieimportowany ekran z datą UTC | usunięty (odp. 5) | W-43/K5 |
| `supabase/seed.sql` | 16 × `current_date` (linie 232–239, 346–353), komentarz linii 22 „UTC” | `(now() at time zone 'Europe/Warsaw')::date` z tymi samymi `+ n`/`- n`; komentarz z nową regułą | W-45/K3; ADR-026 pkt 1 |

Klucze zapytań, kolumny, kolejność, uprawnienia, wygląd i teksty ekranów bez zmian. Miejsca z czasem
urządzenia (`AdminPOSOverview.tsx`, `CartDrawer.tsx`, `ProductionModal.tsx`, `DriverDashboard.tsx`,
zakresy tygodnia i miesiąca oraz odczyt daty zamówienia w `useB2B.ts`) zostają (odp. 7). Numer partii
liczy dzień polski w bazie od N7 (ADR-023) i zostaje; dzień list zgadza się teraz z dniem w numerze.

## Bez migracji i zmian bazy

- `git diff origin/main -- supabase/migrations/ supabase/functions/ supabase/tests/
  tests/integracja/ src/integrations/` pusty (W-43/K4, W-45/K7); `delivery_points.delivery_date
  DEFAULT CURRENT_DATE` zostaje, bo aplikacja zawsze podaje datę.
- Seed zmienia tylko dane lokalne i CI; stara baza w chmurze bez zmian.
- Walidacja daty dostawy w `submit_b2b_order`: nie w N8 (odp. 3).

## Macierz zgodności (ADR-025 pkt 8, W-45/K9)

| Ekran \ Baza | Stara baza (chmura, bez N7) | Nowa baza (lokalna, CI, z N7) |
|---|---|---|
| Stary ekran (Lovable przed publikacją) | Jak dziś: B-602 i B-603 otwarte do publikacji. Dowód: N8 nie zmienia bazy (`git diff` wyżej pusty) | Jak dziś: baza bez zmian w N8 (ten sam dowód) |
| Nowy ekran (N8) | Naprawa działa: listy i data dostawy nie wymagają niczego od bazy, a zapis zapasowy wydania i trasy po `PGRST202` dostaje datę polską. Dowód: `tests/jednostkowe/wydanie-trasy-operacje.test.ts`, „B-602 W-43/K1: stara baza (PGRST202) po północy czasu PL → zapis zapasowy punktu trasy z datą 2026-07-02” i „B-602 W-43/K2: stara baza (PGRST202) …” (oba z `vi.setSystemTime('2026-07-01T22:30:00Z')`); listy: `dzis-utc.test.ts` (B-602), data dostawy: `data-dostawy-b2b.test.ts`, `data-dostawy-b2b-strefy.test.ts` (B-603) | Naprawa działa: funkcje N7 dostają datę polską z ekranu. Dowód: „B-602 W-43/K1: … wydaj_z_mrozni dostaje _delivery_date 2026-07-02”, „B-602 W-43/K2: … przypisz_trase …”; e2e F-14–F-18 i F-25 na lokalnym Supabase w CI |

## Testy i CI

- Vitest jednostkowy (job `test`):
  - `tests/jednostkowe/data-lokalna.test.ts` (nowy, 15 testów): lato 2026-07-01T22:30Z → `2026-07-02`,
    zima 2026-01-15T23:30Z → `2026-01-16`, 2026-03-29 (zakres 23 h), 2026-10-25 (25 h), 23:59:59,500
    czasu polskiego w zakresie, północ już nie, granica roku, `process.env.TZ` = `UTC` i
    `America/New_York` (wynik jak w Europe/Warsaw, z kontrolą, że strefa procesu się zmieniła),
    `dataKalendarza` w czterech strefach (W-42/K4, K5, W-45/K2).
  - `dzis-utc.test.ts`: 4 testy B-602 bez `test.fails` (pomocnik czyta `lt`), plus partia z 00:30 po
    północy i postać zakresu; testy w południe bez zmian oczekiwań (W-42/K1–K3, W-45/K1).
  - `data-dostawy-b2b.test.ts`: test B-603 bez `test.fails`; `data-dostawy-b2b-strefy.test.ts` (nowy):
    B-603 w `UTC` i `America/New_York` (W-44/K1, K2).
  - `wydanie-trasy-operacje.test.ts`: pomocnik `dzis` z `dzisWarszawa`, istniejące testy N7 bez zmiany
    oczekiwań, cztery nowe testy B-602 (rpc i zapis zapasowy obu hooków, W-43/K1–K3).
- e2e (job `e2e`, chromium i webkit; ADR-026 pkt 2–4): fikstury `dane-operacje.ts` i `dane-pos-b2b.ts`
  oraz specyfikacje F-14–F-18 i F-25 biorą dzień z `src/lib/dataLokalna.ts` ścieżką względną, daty
  pochodne (jutro, wczoraj) to `dzisWarszawa` ± dni kalendarza (`dzienWarszawaZa`), numer partii F-14 to
  `dzisWarszawa(chwila).replaceAll('-', '')`. Dowód nocnego okna: po jednym teście „B-602 po północy w
  Polsce” w F-14, F-17, F-18 z `page.clock.setFixedTime` na ostatnią minioną 23:30 UTC (zegar ustawiany
  po zalogowaniu, potem przeładowanie panelu); dane dnia polskiego są na liście, kontrola z dniem UTC
  (wczoraj w Polsce) nie. F-25: blok z `test.use({ timezoneId: 'Europe/Warsaw' })`, test B-603 sprawdza
  w bazie dzień kliknięty w kalendarzu (W-44/K3).
- pgTAP i integracja (joby `baza`, `integracja`): bez zmian testów; seed z dniem polskim (W-45/K3, K7).
- Oznaczenia oczekiwanych porażek innych błędów (B-114, B-121, B-301, B-320–B-322, B-340, B-401, B-501)
  bez zmian; B-602 i B-603 bez oznaczeń (W-45/K5).
- Przebiegi CI: PR #80 (issue #79), CI 47675092062 i SH 47675092149, wszystkie joby zielone; e2e (job
  146162968739) 237 passed w chromium i webkit, w tym testy nocnego okna F-14, F-17, F-18 i test B-603
  F-25; F-15/K3 niestabilny (znany, backlog N6 #62), zielony w ponowieniu.

## Advisors

Zmienia się tylko seed (dane), więc lista `db advisors` musi być identyczna z punktem odniesienia
(W-45/K6). Punkt odniesienia: ostatni przebieg joba `baza` przed scaleniem do `main` (PR #74, przebieg
47665424627; na pushach do `main` job `baza` jest pomijany). Wynik N8 (PR #80, job 146162968726): 139
wpisów (103 `auth_rls_initplan`, 35 `multiple_permissive_policies`, 1 `duplicate_index`), lista
`cache_key` identyczna, bez nowych wpisów.

## Uruchomienie lokalne

Bez zmian: `README.md`, „Uruchomienie”. `shctl db start --projekt lodovato`, `shctl db reset --projekt
lodovato` (migracje i seed z dniem polskim), `shctl db test --projekt lodovato`, `pnpm dev --port 55526
--strictPort`. Nigdy baza w chmurze (ADR-002).

## Rollback (ADR-025 pkt 9)

Revert PR zadania #79. Baza i dane w niej się nie zmieniają: zapisy po publikacji mają poprawne daty,
wcześniejsze zostają jak były (odp. 4). Brak migracji do cofania.

## Skutki publikacji w Lovable

Kod `src/` trafia do Lovable przez synchronizację z GitHubem; publikacja tylko decyzją właściciela.

- **Po publikacji na starej bazie:** listy „dziś”, data punktu trasy (także zapis zapasowy po
  `PGRST202`) i data dostawy zamówienia hurtowego są poprawne bez żadnej zmiany w chmurze.
- **Do publikacji:** produkcja zostaje ze starym ekranem, więc B-602 i B-603 są tam otwarte (ryzyko
  przyjęte przez właściciela).
- **Migracje:** N8 nie ma migracji; zmiana `seed.sql` nie dotyczy bazy w chmurze. Jeśli Lovable
  zaproponuje cokolwiek w bazie, właściciel tego nie zatwierdza bez osobnej decyzji.
- **Dawne dane:** zamówienia hurtowe zapisane dzień za wcześnie i punkty z datą UTC zostają (odp. 4).

## Znany stan

- Wczorajsze niedokończone punkty trasy nie wracają na listę po północy (odp. 6).
- Miejsca z czasem urządzenia (odp. 7) zostają; przy pracy poza Polską wracamy do nich.
- Walidacja daty dostawy w bazie: poza N8 (odp. 3).
