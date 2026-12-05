---
etap: 06-zadania
status: in-progress
iteracja: 0
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [ ] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie
- [-] Zadania z UI wskazują konkretne pliki designu (nie dotyczy: N1 nie zmienia UI, ekran F-03 bez zmian; brak designu zapisany w celu T10)
- [ ] Kamienie milowe są założone jako GitHub Milestones

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera)
- [-] Zadania z migracją mają `db:migracja` (nie dotyczy: N1 bez migracji, T10 ma `db_migracja: false`)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
