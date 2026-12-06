---
etap: 06-zadania
status: in-progress
iteracja: 0
akceptacja_wlasciciela: false
---

# DoD: Zadania

## Dokumentacja

- [ ] `zadania.yaml` jest kompletny, a `index.md` zsynchronizowany z issue (po shctl task create przez orkiestratora; `zadania.yaml` kompletny: T21 w M12)

## Funkcjonalność

- [x] Każdy kamień planu ma zadania z celem i kryteriami akceptacji (M12: T21, 6 kryteriów z W-46/K1..K8, W-47/K1..K4, W-48/K1..K8 i scenariuszy O-1..O-8)
- [x] Kryteria każdego zadania z funkcją obejmują podpięcie do punktu wejścia lub routingu (T21, kryterium 3: e2e F-16 wchodzi od /logistics → „Zamówienia” → „Skompletuj” → okno „Kompletacja: nazwa punktu”; kryterium 4: e2e F-21 wchodzi od /pos → „INWENTARYZACJA” → „Zapisz inwentaryzację”)
- [x] Zadania są grube: jedna funkcja albo strona to jedno zadanie (jedno zadanie: migracja, ekran i testy muszą wejść razem, plan „Zarys zadań”)
- [-] Zadania z UI wskazują konkretne pliki designu (nie dotyczy: N9 nie zmienia wyglądu formularza ani okna kompletacji; brak designu zapisany w celu T21, jedyny nowy tekst „Brakuje N szt. — produkt suchy, poza kompletacją z mroźni” z ADR-027 pkt 4)
- [ ] Kamienie milowe są założone jako GitHub Milestones (po shctl task create przez orkiestratora; zadanie wskazuje „M12 Inwentaryzacja punktu”)

## Checklisty jakości

- [x] Zadania mają kategorię i stack (warstwy skilli workera) (T21: `baza`, `[react, supabase]`)
- [x] Zadania z migracją mają `db:migracja` (T21 `db_migracja: true`: jedna nowa migracja `*_n9_inwentaryzacja.sql`)
- [x] Zadania mają rozłączne zakresy plików albo jawną zależność (jedno zadanie w cyklu; pliki = „Zakres autoryzacji” planu)

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
