---
etap: 06-zadania
status: in-progress
iteracja: 0
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [ ] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (po shctl task create przez orkiestratora; `zadania.yaml` kompletny, `shctl task create --dry-run` kod 0)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie
- [-] Zadania z UI wskazują konkretne pliki designu (nie dotyczy: N4 nie zmienia UI, ekrany F-11, F-16, F-17, F-20, F-22, F-24, F-25 bez zmian, W-20 i W-21 bez ekranu; brak designu zapisany w celu T13)
- [ ] Kamienie milowe są założone jako GitHub Milestones (po shctl task create przez orkiestratora; dry-run zakłada „M7 RPC i granty”)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera)
- [x] Zadania z migracją mają `db:migracja` (T13 `db_migracja: true`)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność (jedno zadanie w cyklu)

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
