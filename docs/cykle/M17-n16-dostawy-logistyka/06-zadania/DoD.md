---
etap: 06-zadania
status: done
iteracja: 0
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [x] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (7 zadań T63–T68 z T66.1 po podziale T66, PR #229; issue i `index.md` zakłada `shctl task create` na main po merge'u)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie
- [x] Zadania z UI wskazują konkretne pliki designu
- [x] Kamienie milowe są założone jako GitHub Milestones (M25, M26 zakłada `shctl task create` po merge'u; dry-run kod 0)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera)
- [x] Zadania z migracją mają `db:migracja` (T63, T66: `db_migracja: true`)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność

## Checkpoint

- [x] Review etapu dało PASS (zaznacza reviewer, nie autor) (PR #219, iteracja 1, commit baf40fc)
