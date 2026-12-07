---
etap: 06-zadania
status: in-progress
iteracja: 0
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [ ] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (po shctl task create przez orkiestratora; `zadania.yaml` kompletny: T22–T25 w M13)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji (M13: T22 6 kryteriów, T23 5, T24 5, T25 6; kryteria W-49/K1..K5, W-50/K1..K10, W-51/K1..K4, W-52/K1..K3, W-53/K1..K5, W-54/K1..K4, W-55/K1, K2, K4 (K3 wariant B nie dotyczy), W-56/K1..K8 i scenariusze O-1..O-8)
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu (T22: e2e F-10 wchodzi od /b2b → katalog; T23: e2e F-03, F-07, F-06 (z pulpitem), F-09 wchodzą od /admin → „Użytkownicy”, „Mroźnia”, „Mag. Suchy” → „Braki”, „B2B” → „Edytuj”; T24: e2e F-15 od /warehouse → „Wydanie Towaru”; T25: e2e F-13 od /admin → „Archiwizuj”)
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie (cztery zadania z planu „Zarys zadań”: baza z katalogiem B2B, panel admina, wydanie towaru, karta F-13 z dokumentacją wydania)
- [-] Zadania z UI wskazują konkretne pliki designu (nie dotyczy: N10 nie ma designu, ekrany bez zmian wyglądu; brak designu zapisany w celu każdego zadania, jedyny nowy element to pole „Ilość (szt.)” w stylu formularza, karta W-49)
- [ ] Kamienie milowe są założone jako GitHub Milestones (po shctl task create przez orkiestratora; zadania wskazują „M13 Interfejs panelu admina, magazynu i B2B”)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera) (T22 `baza`, T23 i T24 `frontend`, T25 `testy`; wszystkie `[react, supabase]`)
- [x] Zadania z migracją mają `db:migracja` (T22 `db_migracja: true`: jedna nowa migracja `*_n10_alokacje_i_braki_suche.sql`; T23–T25 bez migracji)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność (pliki = „Zakres autoryzacji” planu; jedyny wspólny `e2e/fikstury/dane-admin.ts` (T22, T23, tylko dopisanie) objęty zależnością T23 → T22)

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
