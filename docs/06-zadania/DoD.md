---
etap: 06-zadania
status: in-progress
iteracja: 0
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [x] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (po shctl task create przez orkiestratora; `zadania.yaml` kompletny: T26–T29 w M14, dry-run kod 0)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji (M14: T26 5 kryteriów, T28 5, T27 5, T29 5; kryteria W-57/K1..K5, W-58/K1..K4, W-59/K1..K5, W-60/K1..K4 i scenariusze O-1..O-8)
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu (T28: parseB2BError w ścieżce /b2b → „Złóż zamówienie” → useSubmitB2BOrder, test integracyjny z prawdziwym komunikatem bazy; T26, T27, T29 bez nowej funkcji: punkty wejścia to komendy i joby CI z tabeli planu)
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie (cztery zadania z planu „Zarys zadań”: zależności, komunikaty W-59, lint, dokumentacja wydania)
- [-] Zadania z UI wskazują konkretne pliki designu (nie dotyczy: N11 bez zmian ekranów; W-59 używa istniejącego toastu koszyka, karta „Design i ADR”: brak designu)
- [x] Kamienie milowe są założone jako GitHub Milestones (po shctl task create przez orkiestratora; zadania wskazują „M14 Zależności i lint”)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera) (T26 `bezpieczenstwo`, T28 `frontend`, T27 `refaktoryzacja`, T29 `testy`; wszystkie `[react, supabase]`)
- [-] Zadania z migracją mają `db:migracja` (nie dotyczy: N11 bez migracji, `db_migracja: false` we wszystkich)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność (pliki = „Zakres autoryzacji” planu, zbiory rozłączne; T27 zależy od T26 i T28, T29 od T26–T28, według planu)

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
