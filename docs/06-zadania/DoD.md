---
etap: 06-zadania
status: in-progress
iteracja: 0
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [ ] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (po shctl task create przez orkiestratora; `zadania.yaml` kompletny, T16–T19, `shctl task create --dry-run` kod 0)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie
- [-] Zadania z UI wskazują konkretne pliki designu (nie dotyczy: N7 zmienia hooki, migracje i funkcję serwerową bez zmian wyglądu, tekstów i tras; brak designu zapisany w celu T16–T19, ekrany F-08, F-09, F-14–F-18, F-23 bez zmian)
- [ ] Kamienie milowe są założone jako GitHub Milestones (po shctl task create przez orkiestratora; dry-run zakłada „M10 Operacje wieloetapowe i numeracja partii”)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera)
- [x] Zadania z migracją mają `db:migracja` (T16–T19 `db_migracja: true`)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność (łańcuch T16 → T17 → T18 → T19 dla wspólnych `supabase/migrations/`, `katalog.sql`, `types.ts`, `atrapa-supabase.ts`, `useLogistics.ts`, fikstur e2e)

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
