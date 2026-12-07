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
- [x] Ważne decyzje i obszary ryzyka mają ADR w `adr/` (ADR-029: zmiana kontraktu stacku, wersje zależności)
- [x] Sekcja „Stack (kontrakt)” w `AGENTS.md` jest uzupełniona (wiersz „Zasada M1”: aktualizacje zależności tylko zleceniem z ADR, ADR-029)

## Funkcjonalność

- [x] Każde wymaganie ze specyfikacji ma kamień milowy
- [x] Każda funkcja ma wskazany punkt wejścia (strona, trasa, komenda, endpoint)
- [x] Pierwszy kamień zaczyna się od szkieletu projektu, ostatni kończy dokumentacją wydania (kolejny cykl: szkielet istnieje z cyklu M1, `T1`; jedyny kamień M14 kończy się dokumentacją wydania N11 w zadaniu T29)

## Checklisty jakości

- [x] Migracje zgodne wstecz są zasadą modelu danych (N11 bez migracji; zasada z M1 obowiązuje)
- [x] Zadania właściciela są w planie: konta prod i staging, DNS, `STAGING_DB_URL`, zmienne prod w Vercel oraz kroki typu projektu

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
- [ ] Właściciel zaakceptował plan
<!-- tylko-tryb:L -->
- [ ] Checkpoint 1 zaliczony
<!-- /tylko-tryb -->
