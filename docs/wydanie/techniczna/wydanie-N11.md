# Wydanie N11: zależności i lint (techniczne)

Zlecenie N11, kamień M14, issue #104 (T28), #103 (T26), #105 (T27) i #106 (T29); ADR-029. Wymagania
W-57–W-60 (W-57, W-58 i W-60 bez karty, kryteria w `docs/00-intake/specyfikacja.md`; W-59 z kartą
`docs/00-intake/funkcje/W-59.md`). Naprawa B-606, B-607 (w zakresie odpowiedzi 3) i B-608. Raporty
zadań: `docs/07-realizacja/T-104.md`, `T-103.md`, `T-105.md`, `T-106.md`.

## Co zmieniono

Bez migracji, bez zmian `supabase/`, `src/integrations/supabase/types.ts`, `.github/workflows/`,
`scripts/ci-zakres.sh` i `e2e/`. Zakres plików od `main` sprzed N11 (`ef9945d`, ostatni commit przed
merge'em pierwszego zadania N11, #104) do końca N11: `docs/07-realizacja/T-106.md`, „Dowody”.

| Zadanie, PR | Pliki | Zmiana | Wymaganie, błąd |
|---|---|---|---|
| T28 (#104), PR #107, `0c77031` | `src/hooks/useB2B.ts` (tylko `parseB2BError`), `tests/jednostkowe/alokacje-b2b.test.ts`, `tests/integracja/b2b-wspolbieznosc.test.ts`, `docs/00-analiza/funkcje/F-25.md` | Kod odmowy (`OVERBOOK`, `NOT_B2B`, `INACTIVE`, `NOT_FOUND`, `EMPTY_CART`) wyszukiwany na początku komunikatu albo po prefiksie zakończonym spacją (np. `P0001: `), a nie przez zdjęcie pierwszego „X:”; przy `OVERBOOK` nazwa smaku do ostatniego dwukropka. Teksty komunikatów bez zmian. Zmienione oczekiwanie tylko w `alokacje-b2b.test.ts:63-65` | W-59/K1–K5 |
| T26 (#103), PR #108, `0046a95` | `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` (sekcja `overrides`), ADR-029 (tabela „Nadpisania”) | `pnpm update` bez `--latest` (pnpm 12.16.1): przesunięte dolne granice zakresów, ta sama wersja główna, te same pakiety; `packageManager: pnpm@12.16.1`, `@playwright/test` `1.61.1` i `allowBuilds` bez zmian; jedno nadpisanie (niżej) | W-57/K1–K5; B-606 |
| T27 (#105), PR #109, `2cc6f27` | 14 plików `src/` (`AdminCleanup.tsx`, `useAdmin.ts`, `useAdminB2BOrders.ts`, `useAdminLedger.ts`, `useAdminLocationDetails.ts`, `useAdminPOSOrders.ts`, `useArchive.ts`, `useDeliveryRegistry.ts`, `useDriverReturns.ts`, `useIncomingDeliveries.ts`, `useInventory.ts`, `useLogistics.ts`, `useProductionModule.ts`, `useStorageLocationStock.ts`), `scripts/lint-prog.mjs`, `tests/jednostkowe/lint-prog.test.ts` | 4 × `let` → `const`; 33 × `(supabase as any)` → `supabase` (typowany klient, te same tabele, kolumny, filtry i kształt wyniku); `PROG_DOMYSLNY` 204 → 152; w teście zmieniona tylko asercja progu i nazwa tego przypadku | W-58/K1–K4; B-607, B-608 |
| T29 (#106) | `docs/wydanie/techniczna/wydanie-N11.md`, `docs/wydanie/produktowa/N11.md` | Ta dokumentacja | W-60/K4 |

## `pnpm audit` przed i po (W-60/K4)

| Waga | Przed N11 (`main` `63cb4d6`, przebieg 48047831801, job `audit` 147413617377) | Po N11 (PR #109 T27, przebieg 48055577650, job `audit` 147440221937) |
|---|---|---|
| Krytyczne | 4 | 2 |
| Wysokie | 43 | 3 |
| Umiarkowane | 38 | 13 |
| Niskie | 5 | 1 |
| Razem | 90 | 19 |

„Po” to ostatni job `audit` na PR T27: od tego przebiegu (commit `81f6645`) do końca N11 zmieniają się
tylko pliki `docs/` i `*.md`, więc zależności i lock są te same (`git diff --name-only 81f6645 HEAD`
w raporcie T-106). Ten sam wynik (19: 2/3/13/1) dał job `audit` na PR T26 (przebieg 48049902664, job
147420747541) i lokalny `pnpm audit --json` w T26. Job `audit` jest raportem (`continue-on-error`,
odpowiedź 5 specyfikacji), nie blokuje PR.

Przed N11 według pakietów (liczba wpisów): `brace-expansion` 14, `vite` 11, `minimatch` 8,
`react-router` 6, `js-yaml` 5, `picomatch` 4, `postcss` 4, `cross-spawn` 3, `glob` 3, `nanoid` 3, `ws` 3,
`tinypool` 2, `vitest` 2, `@remix-run/router` 2, `browserslist` 2, `flatted` 2, `lodash` 2,
`@vitest/mocker` 2, `postcss-selector-parser` 2, `form-data` 1, `rollup` 1, `source-map-js` 1, `zod` 1,
`@humanfs/node` 1, `ajv` 1, `baseline-browser-mapping` 1, `esbuild` 1, `yaml` 1, `@tootallnate/once` 1.
Po N11: `vite` 8, `react-router` 4, `tinypool` 2, `@vitest/mocker` 2, `zod` 1, `esbuild` 1, `vitest` 1.

## Pozostałe podatności: droga C (ADR-029 pkt 7, W-57/K1, K5)

Każdy wpis ma poprawkę tylko w nowej wersji głównej, poza N11 (odpowiedź 2 specyfikacji). Źródło:
`docs/07-realizacja/T-103.md`, tabela drogi C.

| Pakiet | Wersja | Advisory (waga) | Poprawka | Wymagana wersja główna | prod/dev |
|---|---|---|---|---|---|
| `zod` | 3.25.76 | GHSA-mrhx-c7xc-m3w5 (wysoka) | >=4.6.6 | `zod` 4 | prod (przeglądarka) |
| `react-router` | 6.30.6 | GHSA-x8j4-g9rr-8j87 (wysoka) | >=7.18.3 | `react-router(-dom)` 7 | prod (przeglądarka) |
| `react-router` | 6.30.6 | GHSA-wrjc-x8rr-h8h6 (umiarkowana) | >=7.18.0 | `react-router(-dom)` 7 | prod (przeglądarka) |
| `react-router` | 6.30.6 | GHSA-337j-9hxr-rhxg (umiarkowana; tylko SSR, aplikacja to SPA) | >=7.18.0 | `react-router(-dom)` 7 | prod (przeglądarka) |
| `react-router` | 6.30.6 | GHSA-7m2v-44vx-v55w (umiarkowana) | >=7.18.3 | `react-router(-dom)` 7 | prod (przeglądarka) |
| `tinypool` | 1.1.1 | GHSA-5gmw-xhrv-c9v3 (krytyczna) | >=2.1.1 | `tinypool` 2 (z `vitest` 4) | dev (workery Vitest) |
| `tinypool` | 1.1.1 | GHSA-85c8-ppgw-ccpr (krytyczna) | >=2.1.2 | `tinypool` 2 (z `vitest` 4) | dev (workery Vitest) |
| `vite` | 5.4.21 | GHSA-587h-7wmj-h5pm (wysoka) | >=6.4.4 | `vite` 6 | dev (serwer deweloperski) |
| `vite` | 5.4.21 | GHSA-4w7w-66w2-5vf9 (umiarkowana) | >=6.4.2 | `vite` 6 | dev |
| `vite` | 5.4.21 | GHSA-v6wh-96g9-6wx3 (umiarkowana) | >=6.4.3 | `vite` 6 | dev |
| `vite` | 5.4.21 | GHSA-698v-4r3x-3vcv (umiarkowana) | >=6.4.4 | `vite` 6 | dev |
| `vite` | 5.4.21 | GHSA-r825-w8mm-5pxw (umiarkowana) | >=6.4.4 | `vite` 6 | dev |
| `vite` | 5.4.21 | GHSA-rq7h-c2jc-7f22 (umiarkowana) | >=6.4.4 | `vite` 6 | dev |
| `vite` | 5.4.21 | GHSA-fx2h-pf6j-xcff (umiarkowana) | >=6.4.3 | `vite` 6 | dev |
| `vite` | 5.4.21 | GHSA-9jrq-w75r-8gcw (niska) | >=6.4.4 | `vite` 6 | dev |
| `esbuild` | 0.21.5 | GHSA-67mh-4wv8-2f99 (umiarkowana) | >=0.25.0 | `esbuild` 0.25 (z `vite` 6; `vite` 5 wymaga `^0.21.3`) | dev (serwer deweloperski) |
| `vitest` | 3.2.7 | GHSA-82fw-gwwq-j7x9 (umiarkowana) | >=4.1.11 | `vitest` 4 | dev |
| `@vitest/mocker` | 3.2.7 | GHSA-82fw-gwwq-j7x9 (umiarkowana) | >=4.1.11 | `vitest` 4 | dev |
| `@vitest/mocker` | 3.2.7 | GHSA-qxg6-89mg-rqv8 (umiarkowana) | >=4.1.12 | `vitest` 4 | dev |

Razem 19 wpisów: 2 krytyczne, 3 wysokie, 13 umiarkowanych, 1 niski. W przeglądarce działają tylko
`zod` i `react-router` (5 wpisów); reszta to narzędzia budowania i testów. `glob` 10 i `minimatch` 9,
które specyfikacja zaliczała do drogi C, zniknęły po `pnpm update` (rodzice nie ciągną już podatnych
wersji).

Pozycja do backlogu z raportu T26 (W-57/K5), przeglądarkowe na początku: **Aktualizacje major: zod 4,
react-router 7, vite 6, vitest 4.** Najpierw `zod` 4 i `react-router`/`react-router-dom` 7, potem `vite`
6 z `esbuild` 0.25 oraz `vitest` 4 z `@vitest/mocker` 4 i `tinypool` 2. Każda zmiana major osobnym
zleceniem z nowym ADR.

## Nadpisania (ADR-029 pkt 5, droga B)

| Pakiet | Selektor | Wersja | Advisory | Rodzic | prod/dev |
|---|---|---|---|---|---|
| `postcss-selector-parser` | `postcss-selector-parser@^6` | `^6.1.5` (lock: 6.1.6) | GHSA-rj75-hqrm-r3gf (umiarkowana; podatne `<6.1.5`) | `@tailwindcss/typography` 0.5.20 (przypina dokładnie 6.0.10) | dev |

Wpis w `pnpm-workspace.yaml`, sekcja `overrides`: `'postcss-selector-parser@^6': ^6.1.5`. Działa tylko
w pnpm (lokalnie i w CI). Innych nadpisań nie ma.

## `lint:prog` przed i po (W-58/K3, W-60/K4)

| Stan | Błędy | Próg | `no-explicit-any` | `prefer-const` | `no-empty-object-type` | `no-require-imports` | Źródło |
|---|---|---|---|---|---|---|---|
| Przed N11 (`main` `63cb4d6`) | 189 | 204 | 182 | 4 | 2 | 1 | przebieg 48047831801, job `lint` 147413617375 |
| Po T26 (zależności) | 189 | 204 | 182 | 4 | 2 | 1 | przebieg 48049902664, job `lint` 147420747624; raport T-103 |
| Po T27 (stałe, typowany klient, próg) | 152 | **152** | 149 | 0 | 2 | 1 | przebieg 48055577650, job `lint` 147440222116: „lint: 152 błędów, równo z progiem 152.” |

Ostrzeżenia (nie liczą się do progu): 12 we wszystkich trzech stanach. Aktualizacja `eslint`
9.39.5, `@eslint/js` 9.39.5, `typescript-eslint` 8.74.0 i `typescript` 5.9.3 w T26 nie zmieniła liczby
błędów. Nowy próg 152 = 189 − 4 (`prefer-const`) − 33 (`(supabase as any)`), równo z górną granicą
W-58/K3 (`PROG_DOMYSLNY` w `scripts/lint-prog.mjs`).

## Błędy zamknięte

| Błąd | Co | Stan po N11 | Dowód |
|---|---|---|---|
| B-606 | Zależności z podatnościami naprawialnymi bez zmiany wersji głównej | **Zamknięty.** 71 z 90 wpisów usuniętych (droga A i B); 19 pozostałych to droga C (tabela wyżej), ryzyko przyjęte przez właściciela (odpowiedź 2) | T26, PR #108; job `audit` 48049902664 i 48055577650 |
| B-607 | Obejścia typów `any` | **Zamknięty w zakresie odpowiedzi 3:** 33 × `(supabase as any)` w 11 plikach zastąpione typowanym klientem, `grep -rn "(supabase as any)" src` pusty. Znana pozostałość: 149 × `no-explicit-any` poza zapytaniami (np. `(r: any)` w `map`, `let q: any` w `useDeliveryRegistry.ts:23`), poprawiane przy zmianach plików; próg 152 pilnuje, żeby nie przybywało | T27, PR #109; raport T-105 |
| B-608 | Cztery `prefer-const` | **Zamknięty.** 0 błędów `prefer-const` | T27, PR #109; job `lint` 147440222116 |

Poza N11 zostają też 2 × `no-empty-object-type` (`src/components/ui/command.tsx`, `textarea.tsx`) i 1 ×
`no-require-imports` (`tailwind.config.ts`) — poza B-606–B-608 (ADR-005).

## Testy i CI

- Oczekiwane porażki (W-60/K2): `grep -rnE '^[[:space:]]*(test\.fails?\(|select todo\()' e2e tests
  supabase/tests src` daje pusty wynik przed N11 (jak po N10) i po N11. N11 nie zdejmował oznaczeń.
- Oczekiwania istniejących testów bez zmian, poza `tests/jednostkowe/alokacje-b2b.test.ts:63-65`
  (W-59, T28) i asercją `PROG_DOMYSLNY` w `tests/jednostkowe/lint-prog.test.ts` (pytanie 1 planu, T27).
- Vitest (job `test`): 19 plików, 218 testów (T28 dodał przypadki W-59 w `alokacje-b2b.test.ts`, 30
  testów w pliku).
- Job `baza` biegł tylko w T26 (zmiana `package.json` i locka uruchamia `WZORCE_BAZA`) i był zielony;
  `supabase/` się nie zmieniało.

Przebiegi CI zadań N11 (wszystkie wymagane joby zielone):

| Zadanie | PR | Przebiegi (CI; SH: `check-dod`, `gitleaks`) | Uwagi |
|---|---|---|---|
| Punkt odniesienia | — | 48047831801 (`workflow_dispatch` na `main`, `63cb4d6`) | Wszystkie joby zielone, w tym `baza`, `integracja`, `e2e` |
| T28 (#104) | #107 | 48000280532; 48000280540 | `baza` pominięty (bez zmian w `supabase/`); `integracja` (W-59/K5) 147253499267, `e2e` 147253499236 |
| T26 (#103) | #108 | 48049902664; 48049902769 | `baza` 147420747510 zielony; `e2e` 243 passed, 3 flaky (F-15/K3 chromium i webkit, F-06/K1 webkit; niestabilność sprzed N11) |
| T27 (#105) | #109 | 48055577650; 48055578069 | `baza` pominięty; `lint` „równo z progiem 152”; `integracja` 147440222169, `e2e` 147440222297 |
| T29 (#106) | #110 | 48061982560; 48061982509 (kolejne przebiegi w raporcie T-106) | Tylko dokumentacja: `scripts/ci-zakres.sh` pomija joby kodu dla `docs/*` i `*.md` |

## Uruchomienie lokalne

Bez zmian: `README.md`, „Uruchomienie”. Po pobraniu N11 `pnpm install --frozen-lockfile` (nowy lock).
`shctl db start --projekt lodovato`, `shctl db reset --projekt lodovato`, `.env.local` z `shctl db
status`, `pnpm dev --port 55526 --strictPort`. Nigdy baza w chmurze (ADR-002).

## Cofnięcie (ADR-029 pkt 10)

Bez migracji i bez zmian danych; cofnięcie to rewert PR, w tej kolejności:

1. **T27 przed T26:** rewert PR #109 (`2cc6f27`) przywraca `(supabase as any)`, `let` i próg 204 (z
   asercją testu). Rewert T26 bez T27 zostawiłby próg 152 przy kodzie po aktualizacji; liczba błędów
   się nie zmienia (189 przed i po T26), ale ADR-029 pkt 10 każe sprawdzić próg w CI po rewercie
   zależności, więc najpierw T27.
2. **T26:** rewert PR #108 (`0046a95`) przywraca `package.json`, `pnpm-lock.yaml` i
   `pnpm-workspace.yaml` z `main` sprzed N11 (90 wpisów audit). Cofnięcie samego nadpisania: usunięcie
   wpisu z `overrides` i `pnpm install`.
3. **T28 niezależnie:** rewert PR #107 (`0c77031`) przywraca ogólny komunikat dla surowych kodów odmowy.

Commity N11 na `main` to squash-merge, więc `git revert SHA` bez `-m`. Po każdym rewercie pełne CI
(zmiana locka uruchamia też `baza`).

## Skutki publikacji w Lovable (ADR-029 pkt 9)

Kod trafia do Lovable przez synchronizację z GitHubem; publikacja tylko decyzją właściciela
(`docs/decyzje.md`). N11 nie zmienia bazy, więc publikacja działa na obecnej bazie w chmurze.

- **Zależności:** Lovable instaluje z `package.json` własnym menedżerem i dostaje nowe dolne granice
  (m.in. `@supabase/supabase-js ^2.120.0`, `@tanstack/react-query ^5.108.6`, `react-router-dom
  ^6.30.6`, Radix, `vite ^5.4.21`), bez zmiany wersji głównej. Nie czyta `pnpm-lock.yaml` ani
  `pnpm-workspace.yaml`: **nie stosuje `overrides`**, więc `@tailwindcss/typography` dostanie tam
  `postcss-selector-parser` 6.0.10 (dev, build CSS, GHSA-rj75-hqrm-r3gf), a pozostałe pakiety pośrednie
  najnowsze w zakresach rodziców, mogące różnić się od locka.
- **Komunikaty odmowy (W-59):** działają po publikacji na obecnej bazie; kody `submit_b2b_order` są te
  same od N2.
- **Typowany klient i `const` (T27):** zmiana tylko typów, żądania do bazy te same.
- **Do publikacji:** produkcja zostaje ze starym ekranem i starymi wersjami pakietów (90 wpisów audit,
  ogólny komunikat odmowy zamówienia hurtowego).
- **Migracje i baza:** brak; jeśli Lovable zaproponuje zmianę bazy albo zależności, właściciel jej nie
  zatwierdza bez osobnej decyzji.

## Znany stan

- 19 wpisów `pnpm audit` drogi C (tabela wyżej), w tym w przeglądarce `zod` i `react-router`; kolejne
  zlecenie: aktualizacje major z nowym ADR.
- 149 × `no-explicit-any`, 2 × `no-empty-object-type`, 1 × `no-require-imports`, 12 ostrzeżeń eslint.
- `pnpm update` zgłasza przestarzałe `eslint` 9 i `recharts` 2 (zalecane wersje główne 10 i 3) oraz
  pośrednie `abab`, `domexception`, `whatwg-encoding` z `jsdom` 20: poza N11.
- E2E: pojedyncze testy webkit i F-15/K3 bywają niestabilne (zielone przy ponowieniu, `retries: 1`),
  niezależnie od N11 (raport T-103, „Drobne uwagi”).
- Paczka JS 1,34 MB (ostrzeżenie `vite build` o chunku > 500 kB), bez zmian.
