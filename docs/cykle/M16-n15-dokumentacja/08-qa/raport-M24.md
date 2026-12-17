# Raport QA: M24 Dokumentacja użytkowa, techniczna i wydanie

Data: 2026-12-17T14:34Z
Commit: c61b983

## Zakres

Kamień M24 zlecenia N15 (cykl M16-n15-dokumentacja). Zamknięte issue:

- #207 Dokumentacja techniczna (T61)
- #208 Dokumentacja użytkowa dla 8 ról ze zrzutami (T60)
- #209 Dokumentacja wydania N15 (T62)

Pominięte („not planned”): brak.

Przepływy i scenariusze:

- O-2 w części M24 (zrzut w treści instrukcji): `e2e/instrukcja/W-82-zrzut.spec.ts` i test QA;
- O-6: `docs/uzytkownik/<rola>.md` z rozdziałem na każdy widok roli, ta sama treść w „Instrukcji”;
  `tests/jednostkowe/instrukcja-pokrycie.test.ts` (job `test`);
- O-7: `docs/techniczna/` z rozdziałami W-84; komendy „Uruchomienie” zgodne z jobami CI (sprawdzone w
  review PR #212);
- O-8: `git diff ef80a48 origin/main -- supabase/migrations package.json pnpm-lock.yaml` jest pusty
  (bez migracji i nowych zależności); `grep -rn dangerouslySetInnerHTML src/components/instrukcja
  src/lib/markdown.ts` bez wyników (renderer bez surowego HTML);
- przepływ dokumentacja → instrukcja → zrzut dla wszystkich 8 ról (nowy test QA):
  `e2e/qa/M23-M24-instrukcja-przeplyw.spec.ts`.

## Wyniki testów

Komenda: job `e2e` na PR #215 (`pnpm test:e2e`, Playwright 1.61.1, `workers: 1`), run 50077554827,
head a9f1fd8.

| Obszar | Wynik | Uwagi |
|---|---|---|
| E2E chromium | pass | 178/178; cały zestaw z webkit i `lancuch`: 357/357 w 14,8 min |
| E2E webkit | pass | 178/178; bez niestabilnych w tym przebiegu |
| Integracja | pass | Job `integracja` i `test` (w tym test pokrycia instrukcji) na PR #215 zielone |
| Testy QA (`e2e/qa/`) | pass | `M23-M24-instrukcja-przeplyw.spec.ts`: 2 testy, zielone w chromium i webkit |

`qa-staging`: brak `staging_url`, job to odnotowuje.

## Zgodność z wymaganiami

| Wymaganie | Wynik | Dowód |
|---|---|---|
| W-82/K6 | spełnione | Treść „Instrukcji” z `docs/uzytkownik/<rola>.md`, rozdział na każdy widok: `instrukcja-pokrycie.test.ts`, `W-82-strona.spec.ts`, test QA (8 ról) |
| W-83 | spełnione | Dokumentacja użytkowa 8 ról ze zrzutami z CI (PR #213); test QA: żaden zrzut nie brakuje w żadnej roli |
| W-84 | spełnione | `docs/techniczna/` (PR #212): architektura, uruchomienie, baza i RLS, migracje, role i matryca, funkcje brzegowe, zmiany na żywo, mapy, testy i CI, wdrożenie i przekazanie; dokumentacja wydania N15 (PR #214) |

Bezpieczeństwo: `docs/uzytkownik/`, `docs/techniczna/` i dokumentacja wydania sprawdzone pod kątem
e-maili, haseł i PIN-ów — brak; gitleaks w CI zielony.

## Zgłoszenia

| Issue | Waga | Przyczyna | Opis |
|---|---|---|---|
| brak | | | |

## Drobne uwagi

Uwagi ⚪ z review zadań M24 trafiły już do `docs/backlog-drobne.md` przez `shctl task close`; QA nie
znalazło nowych.

- brak

## Przyczyny

| Źródło | Wymaganie | Kod | Test | Design | Bez przyczyny |
|---|---|---|---|---|---|
| QA M24 | 0 | 0 | 0 | 0 | 0 |

## Werdykt

PASS: W-82/K6, W-83 i W-84 spełnione, granice N15 zachowane, pełne E2E w chromium i webkit zielone, bez
błędów 🔴 i 🟡.
