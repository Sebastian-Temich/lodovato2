# Specyfikacja: N11 Zależności i lint

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-07T17:01Z.

## Cel i kontekst

Problem: trzy pozycje z wiersza 11 „Kolejności napraw” raportu M1 („Zależności i lint”, 🟡).
Zależności mają znane podatności (B-606, 🟡), zapytania do bazy w kilkunastu plikach omijają typy przez
`(supabase as any)` (B-607, ⚪), a cztery zmienne powinny być stałymi (B-608, ⚪). Do tego, za zgodą
właściciela (pytanie 4), poprawka z backlogu: klient hurtowy przy odmowie zamówienia z powodu braku
towaru widzi ogólny komunikat zamiast konkretnego (wiersz T-91 z 2026-12-07).

Stan obecny: `docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (wiersze B-606, B-607, B-608 i
wiersz 11 „Kolejności napraw”), `docs/cykle/M1/wydanie/techniczna/weryfikacja-kodu-M1.md`
(„Zależności”: tabela 88 wpisów z proponowanymi wersjami i ścieżką prod/dev; „Lint”), karta F-25
(koszyk hurtowy). Poprzedni cykl: `docs/cykle/M11-n10-interfejs-admin-magazyn-b2b/` (W-49–W-56,
ADR-028). Kontrakt stacku i „Zasada M1”: `AGENTS.md`; menedżer pakietów: ADR-001.

### Stan liczb (pomiar intake)

Lokalnie `pnpm install --frozen-lockfile` kończy się w sandboxie sesji intake błędem
`ERR_PNPM_STORE_DIR_OPEN_OPERATION_LOCK` (zapis blokady magazynu pnpm poza dozwolonymi katalogami),
więc `pnpm lint:prog` i `pnpm audit --json` nie zostały uruchomione lokalnie. Liczby wzięte z logów
ostatniego przebiegu CI z jobami `lint` i `audit` przed zleceniem: przebieg 47863495181 (PR z gałęzi
`task/94-…`, 2026-12-07 16:12Z; kod `src/` taki jak na `origin/main` po N10). Plan potwierdza je na
`main` w pierwszym zadaniu.

| Miara | Raport M1 (2026-12-04) | CI przed N11 (2026-12-07) |
|---|---|---|
| `pnpm audit` | 88 wpisów: 4 krytyczne, 42 wysokie, 37 umiarkowanych, 5 niskich | 90 wpisów: 4 krytyczne, 43 wysokie, 38 umiarkowanych, 5 niskich (nowsza baza advisory) |
| `lint:prog`, błędy razem (próg 204) | 204 | 189 („Można obniżyć próg do 189”) |
| `no-explicit-any` | 197 | 182 |
| `prefer-const` | 4 | 4: `useAdminB2BOrders.ts:56`, `useAdminLedger.ts:58`, `useAdminPOSOrders.ts:50`, `useStorageLocationStock.ts:68` |
| Inne błędy | — | 2 × `no-empty-object-type`, 1 × `no-require-imports` (poza B-607/B-608) |
| Ostrzeżenia (nie liczą się do progu) | — | 12 |
| `(supabase as any)` w `src/` | — | 33 wystąpienia w 11 plikach (grep w worktree): `useLogistics.ts` 8, `useInventory.ts` 6, `useStorageLocationStock.ts` 4, `AdminCleanup.tsx` 3, `useAdmin.ts` 3, `useIncomingDeliveries.ts` 3, `useArchive.ts` 2, `useDeliveryRegistry.ts` 1, `useAdminLocationDetails.ts` 1, `useDriverReturns.ts` 1, `useProductionModule.ts` 1 |

### Podatności według drogi naprawy

Na podstawie tabeli „Zależności” z `weryfikacja-kodu-M1.md` i pakietów z logu `audit` przed N11.
Zakresy w `package.json`: `vite ^5.4.19`, `vitest ^3.2.4`, `react-router-dom ^6.30.1`, `zod ^3.25.76`,
`postcss ^8.5.6`, `recharts ^2.15.4`.

| Droga | Pakiety (advisory z poprawką w tej drodze) | Gdzie działa |
|---|---|---|
| A. Aktualizacja w zakresie semver (`pnpm update` bez `--latest`, lock) | `vitest` 3.2.6+ (krytyczna GHSA-5xrq), `vite` 5.4.21+ (GHSA-93m4, g4jq, jqfw), `react-router-dom`/`react-router` 6.30.4+ (GHSA-9jcx, 2j2x), `@remix-run/router` 1.23.3+, `postcss` 8.5.23+, `lodash` 4.18.1+ (przez `recharts`), `rollup` 4.59+, `picomatch` 2.3.2+/4.0.4+, `yaml` 2.8.3+, `ws` 8.23+, `nanoid` 3.3.18+, `brace-expansion` 1.1.21+/2.1.7+, `cross-spawn` 7.1+, `js-yaml` 4.3.2+, `minimatch` 3.1.4+ i 9.0.7+ (część), `flatted`, `form-data`, `browserslist`, `source-map-js`, `ajv`, `@humanfs/node`, `baseline-browser-mapping`, `postcss-selector-parser`, `@tootallnate/once` | przeglądarka: `react-router`, `lodash`; reszta build i narzędzia |
| B. Pakiet pośredni zablokowany zakresem rodzica, poprawka w tej samej wersji głównej pakietu | do ustalenia w 04-plan po `pnpm update` (pytanie 6: nadpisanie wersji w `pnpm-workspace.yaml`) | build i narzędzia |
| C. Poprawka tylko w nowej wersji głównej (poza N11 według pytania 2) | `zod` 3→4 (GHSA-mrhx, przeglądarka); `react-router` 6→7.18 (GHSA-x8j4, 337j, 7m2v, wrjc, przeglądarka; 337j dotyczy tylko SSR); `vite` 5→6.4 (GHSA-587h, 4w7w, 698v, fx2h, r825, rq7h, v6wh, 9jrq; serwer deweloperski) i z nim `esbuild` 0.21→0.25 (GHSA-67mh); `vitest` 3→4 (`@vitest/mocker` GHSA-82fw, qxg6; `vitest` GHSA-82fw); `tinypool` 1→2 (2 × krytyczna, tylko workery Vitest w CI); `glob` 10→12/13 i `minimatch` 9→11 (pośrednie, build) | przeglądarka: `zod`, `react-router`; reszta dev i build |

Rezultat: po N11 `pnpm audit` nie zgłasza żadnej podatności z drogi A (i B przy „tak” na pytanie 6);
pozostałe wpisy (droga C) są wypisane z powodem w dokumentacji wydania N11 i w backlogu (W-57); zapytania
w plikach z `(supabase as any)` używają typów bazy tam, gdzie `types.ts` to pozwala, cztery
`prefer-const` znikają, a próg `lint:prog` spada do nowej liczby błędów (W-58); klient hurtowy widzi
konkretny powód odmowy (W-59); całość potwierdza CI bez zmian oczekiwań istniejących testów (W-60).

Ustalenia wejściowe (`docs/decyzje.md`): stara baza w chmurze bez zmian, repo publiczne, bez
publikacji w Lovable (2026-12-05); pnpm 12.16.1 i `allowBuilds` (ADR-001); Playwright 1.61.1
przypięty w `konfiguracja.md` (WebKit na macOS 14 Intel).

### Numeracja wymagań

Wymagania N11 zaczynają się od W-57: W-56 to wymaganie testowe N10 (bez karty), a kryteria `W-NN/Kn`
w zamkniętych issue zostają. Kamień N11 w planie: M14. Następny ADR: ADR-029.

### Przegląd backlogu i rejestru

| Źródło | Pozycja | Decyzja |
|---|---|---|
| Raport M1, wiersz 11 | B-606, B-607, B-608 | Włączone: W-57, W-58, testy i dowody W-60 |
| `backlog-drobne.md` (2026-12-07, T-91) | `parseB2BError`: surowe `OVERBOOK:` i inne kody bez prefiksu dają ogólny komunikat | Włączone warunkowo: W-59 (pytanie 4) |
| `backlog-drobne.md` (2026-12-05 T-31, 2026-12-06 T-61, 2026-12-07 T-92) | Podpowiedź obniżenia progu `lint:prog` | Włączone: W-58/K3 (próg = liczba po N11) |
| `backlog-drobne.md` (2026-12-07, T-91) | `ProductCatalog.tsx:48`, ostrzeżenie `react-hooks/exhaustive-deps` | Wyłączone: ostrzeżenie, nie błąd progu; poza B-607/B-608 |
| `backlog-drobne.md` (2026-12-04, T-7, T-9) | `pnpm typecheck` nie obejmuje `e2e/` i `tests/` | Wyłączone: osobne zlecenie konfiguracji typów testów |
| `backlog-drobne.md` (2026-12-07, review PR #97) | `callAdminApi` eksportowany z pliku komponentu (`react-refresh/only-export-components`) | Wyłączone: ostrzeżenie, nie błąd progu |
| Log `lint` przed N11 | 2 × `no-empty-object-type`, 1 × `no-require-imports` | Wyłączone: poza B-607/B-608 (ADR-005); przy zmianie pliku w N11 bez nowych błędów |

## Ograniczenia (decyzje właściciela, obowiązujące)

- Produkcja zostaje w Lovable; agent nie edytuje ani nie publikuje w Lovable.
- Stara baza Supabase w chmurze bez zmian i bez zmiany haseł; N11 nie ma migracji.
- ADR-005: zmiany tylko w plikach z „Zakresu autoryzacji” planu N11; zdjęcie oznaczeń tylko B-606,
  B-607, B-608 (żadne z nich nie ma dziś oznaczenia oczekiwanej porażki w testach: kolumna „Test”
  raportu M1 to job `audit` i `lint:prog`).
- Zmiana wersji zależności to zmiana kontraktu stacku (`AGENTS.md`, „Zasada M1”: wersje zależności się
  nie zmieniają): wymaga ADR-029 w 04-plan.
- Odbiór bez ręcznych scenariuszy: weryfikuje CI; właściciel sprawdza ręcznie po wszystkich naprawach.
- Review robi Claude (`konfiguracja.md`, `review`).
- Repo publiczne: w dokumentach i testach żadnych haseł, PIN-ów, e-maili kont testowych, sekretów ani
  danych osobowych.

## Użytkownicy

| Grupa | Potrzeba | Dostęp po zmianie |
|---|---|---|
| Klient hurtowy | Wiedzieć, dlaczego zamówienie nie przeszło | Jak dziś; konkretny komunikat odmowy (W-59) |
| Wszystkie role aplikacji | Aplikacja działa jak przed N11 | Bez zmian zachowania (W-57, W-58: aktualizacje łatek i typy bez zmiany działania) |
| Właściciel | Mniej znanych podatności, czystszy lint | Raport audit i lint przed i po w dokumentacji wydania N11 (W-60) |
| Wykonawcy (agenci) | Typy zapytań, niższy próg lint | Próg `lint:prog` niższy; nowy kod bez `as any` w zapytaniach |

## Zakres

W zakresie:

- aktualizacja zależności w zakresach semver z `package.json` i odświeżenie `pnpm-lock.yaml` (W-57,
  B-606); przy „tak” na pytanie 6 nadpisanie wersji pakietów pośrednich w tej samej wersji głównej;
- lista podatności, które wymagają zmiany wersji głównej, z powodem i propozycją osobnego zlecenia
  (W-57);
- `prefer-const` w czterech plikach (W-58, B-608);
- usunięcie `(supabase as any)` tam, gdzie typy bazy to pozwalają, i obniżenie progu `lint:prog`
  (W-58, B-607 według pytania 3);
- komunikaty odmowy zamówienia hurtowego w `parseB2BError` (W-59, przy „tak” na pytanie 4);
- dowody: audit i lint przed i po, pełne CI zielone (W-60).

Pliki do zmiany (pytanie 1; inne pliki tylko po eskalacji):

| Plik | Wymaganie | Zmiana |
|---|---|---|
| `package.json` | W-57 | Najniższe wersje w zakresach podniesione do wersji z poprawką, bez zmiany wersji głównej i bez nowych pakietów; `packageManager` i `@playwright/test` 1.61.1 bez zmian |
| `pnpm-lock.yaml` | W-57 | Odświeżony przez pnpm 12.16.1 (`pnpm update`/`pnpm install`), bez ręcznej edycji |
| `pnpm-workspace.yaml` | W-57 | Tylko przy „tak” na pytanie 6: `overrides` dla pakietów pośrednich w tej samej wersji głównej; `allowBuilds` bez zmian |
| `src/hooks/useAdminB2BOrders.ts`, `src/hooks/useAdminLedger.ts`, `src/hooks/useAdminPOSOrders.ts`, `src/hooks/useStorageLocationStock.ts` | W-58 | `let` → `const` (B-608); w `useStorageLocationStock.ts` także `(supabase as any)` |
| `src/hooks/useLogistics.ts`, `src/hooks/useInventory.ts`, `src/components/admin/AdminCleanup.tsx`, `src/hooks/useAdmin.ts`, `src/hooks/useIncomingDeliveries.ts`, `src/hooks/useArchive.ts`, `src/hooks/useDeliveryRegistry.ts`, `src/hooks/useAdminLocationDetails.ts`, `src/hooks/useDriverReturns.ts`, `src/hooks/useProductionModule.ts` | W-58 | `(supabase as any)` → typowany klient tam, gdzie tabela, widok albo funkcja jest w `types.ts`; bez zmiany zapytań i zachowania |
| `scripts/lint-prog.mjs` | W-58 | `PROG_DOMYSLNY` = liczba błędów po N11 |
| `src/hooks/useB2B.ts` (`parseB2BError`), `tests/jednostkowe/alokacje-b2b.test.ts`, `tests/integracja/b2b-wspolbieznosc.test.ts` | W-59 | Rozpoznanie kodów bez prefiksu; oczekiwanie testu dla surowego `OVERBOOK:` (linie 63-65) zmienione; nowe przypadki |
| `docs/00-analiza/funkcje/F-25.md` | W-59 | „Było → ma być” |

Poza `src/`: dokumentacja wydania N11 (audit i lint przed i po, lista drogi C) według planu. Bez
zmian: `supabase/` (migracje, funkcje, seed, testy), `src/integrations/supabase/types.ts` (Z2 W-58),
`.github/workflows/` (job `audit` zostaje raportem, pytanie 5), `playwright.config.ts`, `e2e/`,
`AGENTS.md` poza wpisem ADR-029 według planu.

Poza zakresem:

- zmiany wersji głównej (`zod` 4, `react-router` 7, `vite` 6, `vitest` 4 i zależne pakiety
  pośrednie): propozycja osobnego zlecenia według pytania 2;
- pozostałe `no-explicit-any` (poza `(supabase as any)`), `no-empty-object-type`,
  `no-require-imports` i ostrzeżenia eslint: przy zmianach plików w kolejnych zleceniach;
- generowanie `types.ts` od nowa i zmiany bazy;
- zmiana joba CI `audit` na blokujący (pytanie 5);
- zmiana Playwright (przypięty 1.61.1), pnpm, Node;
- zmiany w starej bazie w chmurze, publikacja w Lovable.

## Wymagania

### W-57: Zależności bez podatności naprawialnych w zakresach semver (musi) (bez karty: wymaganie techniczne bez zmiany zachowania dla użytkownika, kryteria tutaj)

Jako właściciel chcę, żeby zależności aplikacji nie miały znanych podatności, które da się usunąć bez
zmiany wersji głównej, aby zmniejszyć ryzyko przed wydaniem, nie zmieniając działania aplikacji.

- W-57/K1: Given `pnpm audit --json` przed N11 (90 wpisów, przebieg CI 47863495181; plan potwierdza na
  `main`), when zmiana jest gotowa, then żaden pozostały wpis nie ma poprawki osiągalnej w zakresie
  `package.json` (droga A), a przy „tak” na pytanie 6 także w tej samej wersji głównej pakietu
  pośredniego (droga B); każdy pozostały wpis jest w liście drogi C z pakietem, wersją, advisory,
  wymaganą wersją główną i ścieżką prod/dev (dokumentacja wydania N11).
- W-57/K2: Given `package.json` po zmianie, when porównanie z `origin/main`, then wersja główna
  każdej zależności bez zmian (m.in. `zod ^3`, `react-router-dom ^6`, `vite ^5`, `vitest ^3`), brak
  nowych i usuniętych pakietów, `packageManager: pnpm@12.16.1` i `@playwright/test` 1.61.1 bez zmian.
- W-57/K3: Given `pnpm-lock.yaml` z pnpm 12.16.1, when job CI instaluje `pnpm install
  --frozen-lockfile`, then instalacja przechodzi; w repo nie ma `package-lock.json` ani `bun.lockb`;
  `allowBuilds` w `pnpm-workspace.yaml` bez zmian (`esbuild`, `@swc/core`).
- W-57/K4: Given aktualizacje `vitest`, `vite` i `react-router-dom` w zakresie, when pełne CI, then
  joby `test`, `build`, `integracja` i `e2e` (chromium, webkit) zielone bez zmian oczekiwań testów
  (W-60/K1).
- W-57/K5: Given lista drogi C, when zmiana jest gotowa, then orkiestrator ma w raporcie zadania
  pozycję do backlogu „Aktualizacje major: zod 4, react-router 7, vite 6, vitest 4” z wpisami
  przeglądarkowymi (`zod`, `react-router`) oznaczonymi jako pierwsze.

### W-58: Lint: stałe i typowane zapytania do bazy (powinno) (bez karty: wymaganie techniczne bez zmiany zachowania dla użytkownika, kryteria tutaj)

Jako wykonawca chcę, żeby zapytania do bazy korzystały z typów bazy, a lint miał niższy próg, aby
błędy typów wychodziły przy kompilacji, a nie u użytkownika.

- W-58/K1: Given cztery `prefer-const` z tabeli „Stan liczb”, when `pnpm lint:prog`, then 0 błędów
  `prefer-const` w repo (B-608).
- W-58/K2: Given 33 wystąpienia `(supabase as any)` w 11 plikach, when zmiana jest gotowa, then każde
  wystąpienie, dla którego tabela, widok albo funkcja jest w `src/integrations/supabase/types.ts`,
  używa typowanego klienta; każde pozostałe ma w raporcie zadania plik, linię i powód (np. obiekt bazy
  bez typu w `types.ts`); `pnpm typecheck` zielony; w zmienianych plikach nie przybywa `any` ani
  `@ts-ignore`/`@ts-expect-error`.
- W-58/K3: Given liczba błędów eslint po zmianie, when `pnpm lint:prog` w CI, then `PROG_DOMYSLNY` w
  `scripts/lint-prog.mjs` równa się tej liczbie, a komunikat to „równo z progiem” (oczekiwane co
  najwyżej 189 − 4 − liczba usuniętych `any`).
- W-58/K4: Given zmienione hooki, when pełne CI, then testy jednostkowe, integracyjne i e2e zielone bez
  zmian oczekiwań (zapytania wysyłają te same żądania co przed N11).

### W-59: Konkretne komunikaty przy odmowie zamówienia hurtowego (powinno)

Jako klient hurtowy chcę zobaczyć, dlaczego zamówienie nie przeszło (za mało towaru, smak wyłączony,
pusty koszyk), aby poprawić koszyk zamiast próbować ponownie na ślepo.

- Given w mroźni 3 kuwety Śmietanki, when klient zamawia 5 i baza odmawia, then komunikat „Brak
  wystarczającej ilości "Śmietanka" (dostępne 3, zamówiono 5). Zaktualizuj koszyk.” (karta W-59, K1
  i K5).
- Given smak wyłączony z oferty hurtowej, when zamówienie, then „Smak "Mango" nie jest już dostępny w
  B2B.” (W-59/K2).

### W-60: Testy i dowody N11 jako regresja (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby po N11 całe CI było zielone, a raport pokazywał stan zależności i lint
przed i po, aby odebrać zlecenie bez ręcznych scenariuszy.

- W-60/K1: Given pełny przebieg CI na PR każdego zadania N11, when joby `lint`, `typecheck`, `test`,
  `build`, `integracja`, `e2e` (chromium, webkit), `gitleaks` i `audit` się kończą, then wszystkie
  wymagane są zielone (`audit` jako raport), a oczekiwania istniejących testów bez zmian, poza
  `tests/jednostkowe/alokacje-b2b.test.ts:63-65` według W-59; job `baza` biegnie tylko przy zmianach w
  `supabase/` (N11 ich nie ma).
- W-60/K2: Given `grep -rnE '^[[:space:]]*(test\.fails?\(|select todo\()' e2e tests supabase/tests src`,
  when zmiana jest gotowa, then wynik pusty, jak po N10.
- W-60/K3: Given `git diff origin/main`, when zmiana jest gotowa, then zmieniają się tylko pliki z
  tabeli „Pliki do zmiany” (i dokumentacja według planu); `supabase/`, `types.ts`,
  `.github/workflows/`, `e2e/` bez zmian.
- W-60/K4: Given dokumentacja wydania N11, when zmiana jest gotowa, then zawiera: liczby `pnpm audit`
  przed i po (krytyczne, wysokie, umiarkowane, niskie), listę drogi C, liczbę błędów `lint:prog` przed
  i po oraz nowy próg; B-606, B-607 i B-608 są oznaczone jako zamknięte (B-607: w zakresie z pytania 3,
  reszta `any` jako znana pozostałość).

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-57 | bez karty | nie dotyczy | nie dotyczy |
| W-58 | bez karty | nie dotyczy | nie dotyczy |
| W-59 | `funkcje/W-59.md` | skrocona (teksty błędów jednej funkcji) | brak designu; koszyk hurtowy (F-25), istniejący komunikat błędu |
| W-60 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana w `package.json`, locku, kilkunastu
plikach `src/`, progu lint i testach, bez migracji.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | Vitest jednostkowy (job `test`: `parseB2BError`, regresja hooków); integracja (job `integracja`: W-59/K5 na lokalnym Supabase, regresja zapytań); e2e Playwright 1.61.1 (job `e2e`, chromium i webkit) jako regresja całej aplikacji po aktualizacjach; `lint:prog`, `typecheck`, `build`; `pnpm audit` (job `audit`, raport) |
| Dodatkowe punkty DoD | Wersja główna zależności bez zmian; lock z pnpm 12.16.1; próg `lint:prog` = liczba po N11; lista drogi C w dokumentacji wydania |
| Ograniczenia runnera | W sandboxie sesji intake `pnpm install` nie działa (blokada magazynu pnpm); worker instaluje w swoim profilu (cache `~/Library/pnpm` dozwolony), a gdy i tam odmowa, liczby i wynik instalacji bierze z CI. Integracja i e2e tylko w CI |
| Kroki ręczne właściciela | Odpowiedź na paczkę pytań, checkpoint specyfikacji i planu, odbiór w CI; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Kontrakt z `AGENTS.md` bez zmiany frameworka ani narzędzi; wersje zależności podniesione w zakresach semver (droga A, przy zgodzie także B); zmiany major odłożone (droga C) | Zamyka większość podatności (w tym krytyczną `vitest` i wpisy `react-router`, `lodash`, `postcss` z przeglądarki i buildu) przy małym ryzyku zmiany działania; aktualizacje łatek przechodzą przez pełne CI z e2e |
| Alternatywa | Pełna aktualizacja do najnowszych wersji (`zod` 4, `react-router` 7, `vite` 6, `vitest` 4) w N11 | Zamyka też drogę C, ale `zod` 4 i `react-router` 7 zmieniają API używane w formularzach i trasach, `vite` 6 i `vitest` 4 zmieniają konfigurację; to przebudowa na kilka zadań z ryzykiem regresji i niezgodności z Lovable; raport M1 każe `zod` 4 robić osobno |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002).

## Design

Nie dotyczy: bez nowych ekranów. Jedyna widoczna zmiana: konkretne komunikaty odmowy w koszyku
hurtowym (W-59), istniejące teksty aplikacji. Właściciel nic nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Odpowiedź na paczkę 6 pytań (niżej), checkpoint specyfikacji i planu; odbiór na podstawie CI.
- Nic w panelu Supabase ani w Lovable. Nowe wersje zależności trafią do Lovable przez synchronizację
  GitHuba (`package.json`, lock); publikacja tylko decyzją właściciela.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | nie | Typy zapytań nie zmieniają żądań ani polityk; `supabase/` bez zmian |
| Płatności | nie | — |
| Dane osobowe | nie | — |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | nie | N11 nie ma migracji |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy; rejestr npm publiczny |
| Zmiana kontraktu stacku: wersje zależności (`AGENTS.md`, „Zasada M1”) | tak | Minimum M. ADR w 04-plan: ADR-029 „Aktualizacje zależności N11 w zakresach semver”. Wiadomo: tabela „Podatności według drogi naprawy”; wersje główne bez zmian (pytanie 2); pnpm 12.16.1, `allowBuilds` i Playwright 1.61.1 bez zmian. Plan rozstrzyga: kolejność (najpierw zależności, potem lint, żeby próg liczyć po aktualizacji `typescript-eslint`/`eslint`), czy `pnpm update` całości czy wybranych pakietów, nadpisania wersji (pytanie 6), wpis zasady aktualizacji do „Stack (kontrakt)” w `AGENTS.md`, zgodność z Lovable (Lovable instaluje z `package.json`; lock z pnpm) |

Ryzyko zmiany działania po aktualizacjach łatek (`vite`, `vitest`, `react-router`, `postcss`,
`@supabase/supabase-js` w zakresie): łagodzi je pełne CI z e2e na chromium i webkit (W-57/K4, W-60/K1).
Aktualizacja `eslint`/`typescript-eslint` w zakresie może zmienić liczbę błędów: próg liczony po
aktualizacji (W-58/K3).

Ryzyko przyjęte (pytanie 2): po N11 zostają podatności drogi C, w tym w przeglądarce `zod`
(wyczerpanie pamięci przy dużych kolekcjach; formularze aplikacji walidują małe dane) i `react-router`
(open redirect przez ścieżkę z ukośnikiem wstecznym w linkach i nawigacji, ReDoS w dopasowaniu tras;
trasy aplikacji są stałe), oraz krytyczne `tinypool` tylko w workerach Vitest w CI.

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 3 (propozycja dla planu: zależności i lista drogi C; lint i typy zapytań z progiem; `parseB2BError` przy „tak” na pytanie 4); plan rozstrzyga podział |
| Czas kalendarzowy | 1 dzień roboczy z review i CI |
| Czas właściciela | ok. 15 min (paczka 6 pytań, checkpoint specyfikacji i planu, odbiór na podstawie CI) |

## Tryb procesu

Tryb M (zlecono 2026-12-07T17:01Z): zmiana wersji zależności to zmiana kontraktu stacku wymagająca
ADR (obszar ryzyka na „tak”), a zlecenie obejmuje trzy obszary kodu, więc proces wymaga trybu M, jak
N1–N10; to nie jest tryb L (trzy znane pozycje, 3 zadania, bez zmian major).

## Pytania do właściciela (paczka 1)

| Nr | Karta | Pytanie | Proponowana odpowiedź | Skutek wyboru |
|---|---|---|---|---|
| 1 | W-57–W-59 | Naprawa wymaga zmiany wersji zależności, plików aplikacji z zapytaniami do bazy, progu lint i komunikatów koszyka hurtowego. Czy zgadzasz się na listę z tabeli „Pliki do zmiany” | Tak: zależności i lock, 14 plików z zapytaniami do bazy i stałymi, próg lint, komunikaty koszyka hurtowego z testami; bez zmian bazy, typów bazy, CI i testów e2e | Bez zgody nie da się zamknąć B-606, B-607, B-608 |
| 2 | W-57 | Część podatności ma poprawkę tylko w nowej wersji głównej: `zod` 4, `react-router` 7, `vite` 6, `vitest` 4 (i zależne pakiety pośrednie). Czy robimy je w N11 | Nie: N11 tylko aktualizacje bez zmiany wersji głównej; zmiany major jako osobne zlecenie z backlogu, najpierw przeglądarkowe `zod` i `react-router` | „Nie”: N11 w 1 dzień, zostaje lista znanych podatności z oceną; „tak”: kilka dodatkowych zadań z przebudową formularzy i tras oraz większe ryzyko regresji |
| 3 | W-58 | Jak szeroko sprzątamy lint | Wszystkie 4 „prefer-const”; usunąć 33 obejścia typów w zapytaniach do bazy tam, gdzie typy bazy na to pozwalają; obniżyć próg lint do nowej liczby błędów; pozostałe około 150 obejść typów (poza zapytaniami) poprawiać przy zmianach plików | Szersze sprzątanie (wszystkie 182) to kilkadziesiąt plików i większe ryzyko zmiany działania bez zmian dla użytkownika |
| 4 | W-59 | Orkiestrator proponuje dołączyć poprawkę z backlogu: przy braku towaru, wyłączonym smaku albo pustym koszyku klient hurtowy widzi ogólny komunikat zamiast konkretnego. Dołączyć do N11 | Tak, dołączyć jako osobne wymaganie W-59 | „Tak”: klient widzi powód odmowy, jedno małe zadanie; „nie”: wiersz zostaje w backlogu |
| 5 | W-57, W-60 | Czy sprawdzenie podatności w CI ma po N11 blokować zmiany (czerwony przebieg przy podatności) | Nie, zostaje raportem: po N11 nadal będą podatności wymagające zmian major (pytanie 2), więc blokada czerwieniłaby każdy PR; liczby przed i po trafią do dokumentacji wydania | „Tak” wymaga progu (np. tylko krytyczne w przeglądarce) i zmiany CI, poza listą plików |
| 6 | W-57 | Gdy pakiet pośredni ma poprawkę w tej samej wersji głównej, ale pakiet nadrzędny go blokuje, czy wolno wymusić wersję poprawki (nadpisanie w konfiguracji pnpm) | Tak, tylko w tej samej wersji głównej pakietu pośredniego, każde nadpisanie wypisane w ADR-029 z powodem | „Tak”: mniej podatności po N11; „nie”: takie wpisy przechodzą do listy pozostałości |

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (pytanie, zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-57, W-58, W-59 | Lista plików | Tak, tabela „Pliki do zmiany” | pytanie 1 |
| 2 | W-57 | Zmiany major (`zod` 4, `react-router` 7, `vite` 6, `vitest` 4) | Poza N11, osobne zlecenie z backlogu | pytanie 2 |
| 3 | W-58 | Zakres lint | 4 × `prefer-const`; `(supabase as any)` gdzie typy pozwalają; próg = nowa liczba; reszta przy zmianach plików | pytanie 3 |
| 4 | W-59 (Z1) | `parseB2BError` w N11 | Tak, W-59 | pytanie 4 |
| 5 | W-57, W-60 | Job `audit` | Zostaje raportem (nieblokujący) | pytanie 5 |
| 6 | W-57 | Nadpisania wersji pakietów pośrednich | Tak, w tej samej wersji głównej, wypisane w ADR-029 | pytanie 6 |
| 7 | W-58 | `types.ts` | Bez zmian; obiekt bez typu zostaje z obejściem i powodem w raporcie | luka bez pytania |
| 8 | W-58 | Inne błędy lint (`no-empty-object-type`, `no-require-imports`) i ostrzeżenia | Poza N11 (ADR-005: tylko B-606–B-608) | luka bez pytania |
| 9 | W-59 (Z2) | Konto bez prawa do zamówień hurtowych | Ogólny komunikat, jak dziś | luka bez pytania |
| 10 | W-59 (Z3) | Nazwa smaku z dwukropkiem przy braku towaru | Nazwa do ostatniego dwukropka, jak przy limicie alokacji | luka bez pytania |
| 11 | specyfikacja | Liczby przed N11 | Z CI (przebieg 47863495181), bo `pnpm install` w sandboxie intake jest zablokowany; plan potwierdza na `main` | luka bez pytania |
| 12 | specyfikacja | Numer pierwszej karty N11 | W-57 (W-56 to wymaganie testowe N10) | luka bez pytania |
| 13 | specyfikacja | Priorytety | W-57 i W-60 „musi” (🟡 B-606), W-58 i W-59 „powinno” (⚪ i backlog) | luka bez pytania |
