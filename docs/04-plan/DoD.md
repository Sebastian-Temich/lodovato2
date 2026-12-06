---
etap: 04-plan
status: in-progress
iteracja: 0
akceptacja_wlasciciela: true
---

# DoD: Plan

Jeden dokument `plan.md`: krótka architektura i plan kamieni milowych (szablon `docs/_szablony/plan.md`).

## Dokumentacja

- [x] `plan.md` ma krótką architekturę: moduły, model danych, bezpieczeństwo, środowiska
- [x] `plan.md` ma kamienie milowe jako pionowe przekroje
- [x] `plan.md` ma 5–10 scenariuszy odbioru, zakres autoryzacji i jeden następny krok
- [x] Ważne decyzje i obszary ryzyka mają ADR w `adr/`
- [x] Sekcja „Stack (kontrakt)” w `AGENTS.md` jest uzupełniona (bez zmian w N8: moduł daty na `Intl` i `date-fns` już w zależnościach, bez nowej biblioteki; wyjątek od Zasady M1 z ADR-005)

## Funkcjonalność

- [x] Każde wymaganie ze specyfikacji ma kamień milowy
- [x] Każda funkcja ma wskazany punkt wejścia (strona, trasa, komenda, endpoint)
- [x] Pierwszy kamień zaczyna się od szkieletu projektu, ostatni kończy dokumentacją wydania (kolejny cykl: szkielet istnieje z cyklu M1, `T1`; jedyny kamień M11 kończy się dokumentacją wydania N8 w zadaniu T20)

## Checklisty jakości

- [x] Migracje zgodne wstecz są zasadą modelu danych (N8 bez migracji, ADR-025 pkt 5)
- [x] Zadania właściciela są w planie: konta prod i staging, DNS, `STAGING_DB_URL`, zmienne prod w Vercel oraz kroki typu projektu

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
- [ ] Właściciel zaakceptował plan
<!-- tylko-tryb:L -->
- [ ] Checkpoint 1 zaliczony
<!-- /tylko-tryb -->
