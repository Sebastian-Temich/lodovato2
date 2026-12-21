---
etap: 06-zadania
status: in-progress
iteracja: 0
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [x] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (4 zadania T69–T72; issue i `index.md` zakłada `shctl task create` na main po merge'u)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie
- [x] Zadania z UI wskazują konkretne pliki designu
- [x] Kamienie milowe są założone jako GitHub Milestones (M27 zakłada `shctl task create` po merge'u; dry-run kod 0)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera)
- [x] Zadania z migracją mają `db:migracja` (T69: `db_migracja: true`)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
