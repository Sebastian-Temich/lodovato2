# ADR-001: Jeden menedżer pakietów: pnpm z wersjami przeniesionymi z package-lock.json

Status: proponowana
Data: 2026-12-04

## Kontekst

- Kontrakt stacku SH (`AGENTS.md`, „Stack (kontrakt)”) dopuszcza wyłącznie pnpm, ze skryptami budowania
  zależności tylko z `allowBuilds` w `pnpm-workspace.yaml`.
- Repo przejęte z Lovable ma trzy lockfile'y naraz: `package-lock.json`, `bun.lock` i `bun.lockb`.
  Analiza (`docs/00-analiza/raport.md`, „Stack i zależności”) zbudowała i przetestowała projekt przez
  `npm ci`; bun nie jest zainstalowany na serwerze. Wersje sprawdzone w analizie pochodzą z
  `package-lock.json`.
- Zasada M1: bez zmian zachowania aplikacji i bez aktualizacji zależności (16 podatności idzie do
  zadania po M1). Zmiana menedżera nie może więc zmienić rozwiązanych wersji pakietów.
- Lovable synchronizuje repo z GitHubem i buduje podgląd oraz publikację własną instalacją. Lovable
  historycznie utrzymuje `bun.lockb`/`bun.lock`; jak zachowa się przy repo z samym `pnpm-lock.yaml`,
  nie da się sprawdzić bez edytora Lovable, do którego agenci nie mają dostępu. Publikacja należy
  wyłącznie do właściciela i jest poza M1.

## Decyzja

1. Menedżerem pakietów projektu (rozwój lokalny, worker, CI) jest **pnpm**, zgodnie z kontraktem.
2. Zadanie szkieletu `T1` tworzy `pnpm-lock.yaml` przez `pnpm import` z `package-lock.json`, żeby
   zachować dokładnie te same rozwiązane wersje co w analizie (bez `pnpm update`, bez `audit fix`).
   Kryterium: `pnpm test`, `pnpm typecheck` i `pnpm build` dają ten sam wynik co `npm` w analizie, a
   liczba błędów lint wynosi nadal 204.
3. Po imporcie `T1` usuwa `package-lock.json`, `bun.lock` i `bun.lockb`, dopisuje `packageManager`
   (pnpm z dokładną wersją) do `package.json` i `pnpm-workspace.yaml` z `allowBuilds` (np. `esbuild`,
   `@swc/core`).
4. Commit z Lovable, który przywróci lockfile buna albo npm, nie jest cofany przez workera; orkiestrator
   zgłasza go w statusie, a usunięcie idzie najbliższym zadaniem (lockfile nie jest wspólnym plikiem).
5. Zgodność z Lovable sprawdza właściciel po merge'u `T1`: czy podgląd w edytorze Lovable nadal się
   buduje (bez publikacji). Jeśli nie, decyzję zastępuje nowy ADR z opcją B poniżej.

## Rozważane opcje

- **A. pnpm z `pnpm import` (wybrana).** Zgodna z kontraktem i profilem workera, jedne komendy w CI i
  u workerów, wersje bez zmian. Ryzyko: nieznane zachowanie buildu Lovable.
- **B. Wyjątek: npm (`package-lock.json`) jako jedyny menedżer.** Propozycja analizy. Pewnie zgodna z
  Lovable (Lovable rozumie npm), ale łamie kontrakt stacku, wymaga osobnych komend w CI, w skillach i u
  reviewera oraz osobnego ADR przy każdym kolejnym zleceniu. Zostaje jako plan awaryjny.
- **C. bun.** Brak na serwerze i poza kontraktem; odrzucona.
- **D. Zostawić trzy lockfile'y.** Niejednoznaczne wersje i niepowtarzalne buildy; odrzucona.

## Konsekwencje

- Komendy projektu w `AGENTS.md` przechodzą z `npm …` na `pnpm …` od merge'u `T1`; do tego czasu
  obowiązują komendy npm z analizy.
- `T1` ma w `pliki` `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` i usuwane lockfile'y.
- Zadanie właściciela: po merge'u `T1` sprawdzić podgląd w edytorze Lovable (bez Publish).
- Aktualizacja podatnych zależności (16 z `npm audit`, w tym `zod` 4.x) pozostaje zadaniem po M1;
  w M1 `pnpm audit` w CI działa wyłącznie jako raport (job nie blokuje).
- Cofnięcie: nowy ADR (opcja B), przywrócenie `package-lock.json` z historii git.
