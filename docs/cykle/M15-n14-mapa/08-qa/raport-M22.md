# Raport QA: M22 Mapa punktów i wydanie

Data: 2026-12-15T14:06Z
Commit: be1dfca

## Zakres

Kamień M22 zlecenia N14 (cykl M15-n14-mapa). Zamknięte issue:

- #193 Widok „Mapa punktów” w panelu administracji z wierszem matrycy widoków (T56)
- #194 Dokumentacja wydania N14 (T57)

Pominięte („not planned”): brak.

Przepływy i scenariusze:

- scenariusze odbioru O-7 i O-8 z planu: pgTAP `n14_widok_mapa_punktow.sql` (job `baza` na PR #198),
  `e2e/admin/W-81-mapa-punktow.spec.ts` (wejście z menu), dokumentacja wydania (PR #199: migracje,
  cofnięcie, zasady OSM; ikony bez CDN);
- przepływ między funkcjami W-79 → W-81 (nowy test QA): administrator dodaje punkt POS z adresem i
  „Znajdź na mapie”, a widok „Mapa punktów” pokazuje jego pinezkę; filtr B2B ją ukrywa, POS pokazuje
  ponownie; po dodaniu brak nowych zapytań do Nominatim —
  `e2e/qa/M22-pinezka-na-mapie-punktow.spec.ts`.

## Wyniki testów

Komenda: job `e2e` na PR #200 (`pnpm test:e2e`, Playwright 1.61.1, `workers: 1`), run 49562989522,
head d8a2af7.

| Obszar | Wynik | Uwagi |
|---|---|---|
| E2E chromium | pass | Pełny zestaw razem z webkit i `lancuch`: 317/317 w 10,5 min |
| E2E webkit | pass | jw.; bez testów niestabilnych |
| Integracja | pass | Job `integracja` na PR #200 zielony; migracja T56 sprawdzona w jobie `baza` na PR #198 |
| Testy QA (`e2e/qa/`) | pass | `M22-pinezka-na-mapie-punktow.spec.ts`: chromium 1,3 s, webkit 3,3 s; zielony w obu przebiegach |

`qa-staging`: brak `staging_url`, job to odnotowuje (staging przy produkcji, decyzja właściciela).

## Zgodność z wymaganiami

| Wymaganie | Wynik | Dowód |
|---|---|---|
| W-81 | spełnione | K1 (widok w menu administracji, wejście z menu) i K2 (filtr B2B/POS): `e2e/admin/W-81-mapa-punktow.spec.ts` i `e2e/qa/M22-pinezka-na-mapie-punktow.spec.ts`; K3 („Szczegóły”, licznik punktów bez pinezki): testy komponentu `MapaPunktow` (job `test`, PR #198); K4 (para Mapa punktów–Prezes w matrycy): pgTAP `n14_widok_mapa_punktow.sql`, `n12_uprawnienia_widokow.sql` i `tests/jednostkowe/widoki-rejestr.test.ts` |

Granice N14 (O-8): dokumentacja wydania `docs/wydanie/techniczna/wydanie-N14.md` opisuje migracje i
cofnięcie; istniejące migracje bez zmian. Bezpieczeństwo: `gitleaks git --redact` na commitach gałęzi
QA — brak wycieków; dokumentacja wydania sprawdzona pod kątem e-maili, haseł i PIN-ów — brak.

## Zgłoszenia

| Issue | Waga | Przyczyna | Opis |
|---|---|---|---|
| brak | | | |

## Drobne uwagi

Uwagi ⚪ z review zadań M22 trafiły już do `docs/backlog-drobne.md` przez `shctl task close`; QA nie
znalazło nowych.

- brak

## Przyczyny

| Źródło | Wymaganie | Kod | Test | Design | Bez przyczyny |
|---|---|---|---|---|---|
| QA M22 | 0 | 0 | 0 | 0 | 0 |

## Werdykt

PASS: W-81 spełnione, pełne E2E w chromium i webkit zielone, przepływ W-79 → W-81 działa, bez błędów
🔴 i 🟡.
