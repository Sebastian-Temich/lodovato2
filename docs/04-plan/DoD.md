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
- [x] Ważne decyzje i obszary ryzyka mają ADR w `adr/` (ADR-030 numer zamówienia B2B i migracja, ADR-031 matryca uprawnień: Auth i RLS oraz migracja, ADR-032 design v2: regresja wyglądu)
- [x] Sekcja „Stack (kontrakt)” w `AGENTS.md` jest uzupełniona (wiersz „Wygląd i nawigacja (N12, ADR-032)”; stack bez zmian)

## Funkcjonalność

- [x] Każde wymaganie ze specyfikacji ma kamień milowy
- [x] Każda funkcja ma wskazany punkt wejścia (strona, trasa, komenda, endpoint)
- [x] Pierwszy kamień zaczyna się od szkieletu projektu, ostatni kończy dokumentacją wydania (kolejny cykl: szkielet istnieje z cyklu M1, `T1`; M15 to fundament N12, M17 kończy się dokumentacją wydania N12 w zadaniu T41)

## Checklisty jakości

- [x] Migracje zgodne wstecz są zasadą modelu danych (dwie migracje N12 expand, macierze zgodności w ADR-030 pkt 12 i ADR-031 pkt 6)
- [x] Zadania właściciela są w planie: konta prod i staging, DNS, `STAGING_DB_URL`, zmienne prod w Vercel oraz kroki typu projektu

## Checkpoint

- [ ] Review etapu dało PASS (zaznacza reviewer, nie autor)
- [ ] Właściciel zaakceptował plan
<!-- tylko-tryb:L -->
- [ ] Checkpoint 1 zaliczony
<!-- /tylko-tryb -->
