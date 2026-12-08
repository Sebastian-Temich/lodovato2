# ADR-029: Aktualizacje zależności N11 w zakresach semver

Status: proponowana
Data: 2026-12-07

## Kontekst

- Specyfikacja N11 (rewizja `0d5d112`), wymagania W-57 (B-606) i W-60; akceptacja właściciela
  2026-12-07 (`docs/decyzje.md`, wiersz „Akceptacja specyfikacji N11 …”): pliki według listy „Pliki do
  zmiany” (odp. 1); bez zmian wersji głównej, `zod` 4, `react-router` 7, `vite` 6 i `vitest` 4 poza N11
  (odp. 2); job `audit` zostaje raportem (odp. 5); nadpisania wersji (`overrides`) pakietów pośrednich
  tylko w tej samej wersji głównej, każde wypisane w tym ADR (odp. 6).
- Obszar ryzyka „Zmiana kontraktu stacku: wersje zależności” ma ocenę `tak`. `AGENTS.md`, „Zasada M1”:
  wersje zależności się nie zmieniają; wyjątek ADR-005 obejmuje tylko pliki z „Zakresu autoryzacji”
  planu. Menedżer pakietów: pnpm 12.16.1, `allowBuilds` tylko `esbuild` i `@swc/core` (ADR-001).
  Playwright przypięty na 1.61.1 (`konfiguracja.md`, WebKit na macOS 14 Intel).
- Stan przed N11 (specyfikacja, „Stan liczb”): `pnpm audit` 90 wpisów (4 krytyczne, 43 wysokie, 38
  umiarkowanych, 5 niskich), `lint:prog` 189 błędów przy progu 204; liczby z CI gałęzi `task/94-…`
  (przebieg 47863495181), nie z `main`. Na `main` po N10 są commity scalone z Lovable, więc punkt
  odniesienia trzeba zmierzyć na `main`.
- Tabela „Podatności według drogi naprawy” (specyfikacja): droga A — poprawka w zakresie
  `package.json`; droga B — pakiet pośredni zablokowany zakresem rodzica, poprawka w tej samej wersji
  głównej; droga C — poprawka tylko w nowej wersji głównej (poza N11).
- CI (`.github/workflows/ci.yml`, `scripts/ci-zakres.sh`): zmiana `package.json` albo
  `pnpm-lock.yaml` uruchamia wszystkie joby PR, także `baza` (`WZORCE_BAZA`) i `e2e`; `audit` ma
  `continue-on-error: true`.
- Lovable instaluje zależności z `package.json` własnym menedżerem; nie czyta `pnpm-workspace.yaml`
  ani `pnpm-lock.yaml`.

## Decyzja

1. **Punkt odniesienia na `main`.** Przed dispatchem pierwszego zadania N11 orkiestrator uruchamia pełny
   przebieg CI na `main` (`workflow_dispatch`, wszystkie joby). Liczby „przed” (`pnpm audit` według
   wagi i pakietów, błędy `lint:prog` według reguł) worker zadania zależności bierze z logu tego
   przebiegu (`gh run view RUN --log`) i zapisuje w raporcie z numerem przebiegu. Gdy różnią się od
   specyfikacji, obowiązują liczby z `main`.
2. **Kolejność:** najpierw zależności (W-57), potem lint i próg (W-58). Aktualizacja `eslint`,
   `@eslint/js`, `typescript-eslint` i `typescript` w zakresie może zmienić liczbę błędów, więc próg
   liczy zadanie lint na kodzie po scaleniu zależności (i W-59), a nie od 189.
3. **Metoda:** `pnpm update` bez `--latest` dla wszystkich zależności (`dependencies` i
   `devDependencies`) w zakresach z `package.json`, pnpm 12.16.1. Dolne granice zakresów w
   `package.json` przesuwa pnpm na zainstalowane wersje (prefiks `^`/`~` bez zmian, wersja główna bez
   zmian). Bez nowych i usuniętych pakietów, bez ręcznej edycji locka. Bez zmian:
   `packageManager: pnpm@12.16.1`, `@playwright/test` `1.61.1` (dokładna wersja), `allowBuilds`.
   Wybór całości zamiast samych pakietów z advisory: jeden spójny lock, mniej ręcznych wyjątków,
   a pełne CI z e2e na chromium i webkit sprawdza regresję.
4. **Wycofanie pojedynczej aktualizacji.** Gdy aktualizacja pakietu bez advisory (np. `typescript`,
   Radix, `@tanstack/react-query`, `@supabase/supabase-js`) czerwieni CI albo podnosi liczbę błędów
   `lint:prog` ponad próg 204, worker przywraca dla tego pakietu wersję z `main` (`pnpm update
   PAKIET@WERSJA`, dolna granica w `package.json` jak na `main`) i wpisuje to do raportu z powodem.
   Pakietu z advisory drogi A worker nie cofa: czerwień, której nie da się usunąć bez zmiany pliku
   spoza zakresu albo oczekiwań testu, to eskalacja.
5. **Nadpisania (`overrides`, droga B).** Po `pnpm update` worker czyta `pnpm audit --json`. Dla
   każdego pozostałego wpisu, którego poprawka jest w tej samej wersji głównej pakietu pośredniego, a
   rodzic blokuje ją zakresem, dodaje w `pnpm-workspace.yaml` sekcję `overrides` z wpisem
   `"PAKIET@^MAJOR": "^WERSJA_Z_POPRAWKĄ"` (selektor ogranicza nadpisanie do tej samej wersji
   głównej; nigdy wpis bez selektora ani podniesienie wersji głównej). Każde nadpisanie wpisuje do
   tabeli „Nadpisania” niżej (pakiet, selektor, wersja, advisory, rodzic, prod/dev). Nadpisanie, które
   czerwieni CI, wraca do listy drogi C z powodem. `allowBuilds` bez zmian; nowy pakiet z natywną
   binarką w wyniku nadpisania to eskalacja.
6. **Kryterium zgodności** (spełnione wszystkie):
   - `pnpm audit --json` po zmianie: żaden wpis nie ma poprawki osiągalnej w zakresie `package.json`
     ani przez nadpisanie z pkt 5; każdy pozostały wpis jest na liście drogi C z pakietem, wersją,
     advisory, wymaganą wersją główną i ścieżką prod/dev (W-57/K1);
   - porównanie `package.json` z `origin/main`: te same pakiety, te same wersje główne,
     `packageManager` i `@playwright/test` bez zmian (W-57/K2);
   - `pnpm install --frozen-lockfile` w CI przechodzi; brak `package-lock.json` i `bun.lockb` (W-57/K3);
   - joby `lint` (w progu 204), `typecheck`, `test`, `build`, `integracja`, `baza`, `e2e` (chromium,
     webkit), `gitleaks` zielone bez zmian oczekiwań testów; `audit` jako raport (W-57/K4, W-60/K1).
7. **Lista drogi C i backlog.** Raport zadania zależności ma tabelę pozostałych wpisów (drogi C) i
   pozycję do backlogu „Aktualizacje major: zod 4, react-router 7, vite 6, vitest 4” z wpisami
   przeglądarkowymi (`zod`, `react-router`) na początku (W-57/K5). Dokumentacja wydania N11 przenosi
   tę listę (W-60/K4).
8. **Kontrakt w `AGENTS.md`.** „Zasada M1” dostaje zdanie: wersje zależności zmienia tylko zlecenie z
   ADR; N11 (ADR-029) podnosi je w zakresach semver bez zmiany wersji głównej, a `overrides` w
   `pnpm-workspace.yaml` dopuszcza tylko w tej samej wersji głównej. Zmiany major wymagają osobnego
   zlecenia i nowego ADR.
9. **Lovable.** Lovable dostaje nowe dolne granice z `package.json` przez synchronizację GitHuba.
   Nadpisania z `pnpm-workspace.yaml` działają tylko w pnpm (lokalnie i w CI); dotyczą pakietów
   pośrednich, a Lovable przy świeżej instalacji i tak bierze najnowsze wersje w zakresach rodziców.
   Publikacja tylko decyzją właściciela, jak dotąd.
10. **Cofnięcie:** rewert PR zadania zależności przywraca `package.json`, `pnpm-lock.yaml` i
    `pnpm-workspace.yaml` z `main` (bez migracji i bez zmian danych); po rewercie próg `lint:prog`
    z zadania lint trzeba sprawdzić w CI (może wymagać rewertu także tego PR). Cofnięcie jednego
    nadpisania: usunięcie wpisu z `overrides` i `pnpm install`.

### Nadpisania

Uzupełnia zadanie zależności N11 (pkt 5) w swoim PR; pusta tabela oznacza brak wpisów drogi B.

| Pakiet | Selektor | Wersja | Advisory | Rodzic | prod/dev |
|---|---|---|---|---|---|
| `postcss-selector-parser` | `postcss-selector-parser@^6` | `^6.1.5` (lock: 6.1.6) | GHSA-rj75-hqrm-r3gf (umiarkowana; podatne `<6.1.5`) | `@tailwindcss/typography` 0.5.20 (przypina dokładnie 6.0.10) | dev |

## Rozważane opcje

- **A. `pnpm update` całości w zakresach (wybrana):** zamyka wszystkie wpisy drogi A jednym krokiem,
  lock spójny; więcej zmienionych wersji, ryzyko regresji łagodzi pełne CI i pkt 4.
- **B. Tylko pakiety z advisory (`pnpm update` po nazwach, także pośrednie):** mniej zmian, ale lista
  pakietów pośrednich zależy od wyniku audit, łatwo pominąć wpis i lock rozjeżdża się z zakresami.
- **C. Pełna aktualizacja do najnowszych wersji (`--latest`):** zamyka też drogę C, ale zmienia API
  `zod` i `react-router` oraz konfigurację `vite` i `vitest`; odrzucona przez właściciela (odp. 2).
- **D. Job `audit` blokujący:** odrzucony (odp. 5); po N11 zostają wpisy drogi C.

## Konsekwencje

- Po N11 zostają znane podatności drogi C (m.in. `zod`, `react-router` w przeglądarce, `vite` serwer
  deweloperski, `tinypool` w workerach Vitest w CI); ryzyko przyjęte przez właściciela, lista w
  dokumentacji wydania i backlogu.
- Lint może zmienić liczbę błędów po aktualizacji `eslint`/`typescript-eslint`: próg ustala zadanie
  lint na kodzie po aktualizacji (pkt 2).
- Zadanie zależności uruchamia wszystkie joby CI, także `baza` (zmiana locka), mimo braku zmian w
  `supabase/`.
- Lovable nie stosuje `overrides`; w przeglądarce działa ten sam kod, a nadpisania dotyczą narzędzi i
  pakietów pośrednich.
