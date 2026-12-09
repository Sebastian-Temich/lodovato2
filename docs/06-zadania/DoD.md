---
etap: 06-zadania
status: done
iteracja: 2
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [x] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (kompletność: 11 zadań T42–T52, `shctl task create --dry-run` kod 0; `index.md` i issue zakłada `shctl task create` na `main` po merge'u tego PR, pole zaznacza orkiestrator)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji (M18: T42–T46, M19: T47–T48, M20: T49–T52; 3–6 kryteriów na zadanie)
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu (T43 `/admin?widok=trasy`, T44 `/logistics?widok=kompletacja`, T45/T46 widoki z karty W-75, T48 `DashboardLayout.tsx`, T49 `pnpm test:e2e --project=lancuch`; T42, T47, T51 RPC/publikacja/migracja przez job `baza`)
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie (W-75 podzielone na dwa zadania według ekranów, bez dzielenia na warstwy)
- [x] Zadania z UI wskazują konkretne pliki designu (T44: `Logistyka v2.html`, `LogisticsV2.jsx`; pozostałe zadania z UI bez zmian wyglądu, zapisane w celu)
- [x] Kamienie milowe są założone jako GitHub Milestones („M18 Błędy i uprawnienia”, „M19 Zmiany na żywo”, „M20 Test łańcucha, porządki i wydanie” zakłada `shctl task create` po merge'u tego PR; pole zaznacza orkiestrator)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera) (kategorie: bezpieczenstwo, frontend, baza, testy, refaktoryzacja; stack `[react, supabase]`)
- [x] Zadania z migracją mają `db:migracja` (`db_migracja: true` tylko T42, T47, T51)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność (pary w nagłówku `zadania.yaml`, każda zgodna z polami `pliki` i `zaleznosci`)

## Checkpoint

- [x] Review etapu dało PASS (zaznacza reviewer, nie autor) (PR #142, iteracja 2, ad5bf39)
