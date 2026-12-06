---
etap: 06-zadania
status: in-progress
iteracja: 0
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [ ] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (po shctl task create przez orkiestratora; `zadania.yaml` kompletny: T20 w M11)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji (M11: T20, 6 kryteriów)
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu (T20, kryterium 4: e2e F-14..F-18 i F-25 wchodzą od /production, /logistics, /warehouse, /b2b)
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie (jedno zadanie: ekran, seed i fikstury muszą wejść razem, plan „Zarys zadań”)
- [-] Zadania z UI wskazują konkretne pliki designu (nie dotyczy: N8 zmienia obliczenie daty w hookach bez zmian wyglądu, tekstów i tras; brak designu zapisany w celu T20, ekrany F-14..F-18, F-25 bez zmian)
- [ ] Kamienie milowe są założone jako GitHub Milestones (po shctl task create przez orkiestratora; zadanie wskazuje „M11 Data dziś i data dostawy w Europe/Warsaw”)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera) (T20: `frontend`, `[react, supabase]`)
- [x] Zadania z migracją mają `db:migracja` (T20 `db_migracja: true` za zmianę `supabase/seed.sql`; bez migracji schematu)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność (jedno zadanie w cyklu; pliki = „Zakres autoryzacji” planu)

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
