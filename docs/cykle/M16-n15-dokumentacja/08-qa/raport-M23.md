# Raport QA: M23 Instrukcja w aplikacji i zrzuty

Data: 2026-12-17T14:34Z
Commit: c61b983

## Zakres

Kamień M23 zlecenia N15 (cykl M16-n15-dokumentacja). Zamknięte issue:

- #205 Widok „Instrukcja” w każdym panelu poza matrycą widoków (T58)
- #206 Automat zrzutów ekranu dokumentacji w CI (T59)

Pominięte („not planned”): brak.

Przepływy i scenariusze:

- scenariusze odbioru O-1, O-3, O-4 i O-5 z planu: testy układów i menu T58
  (`e2e/instrukcja/W-82-menu.spec.ts`, testy `widoki` i `BrakWidokow`), workflow `zrzuty.yml` na PR #211
  (61 zrzutów, maski na danych kont sprawdzone na zrzutach `uzytkownicy`, `bezpieczenstwo`, `dziennik`);
- O-2 w części M23 (nagłówek, spis rozdziałów, rola z adresu ignorowana):
  `e2e/instrukcja/W-82-strona.spec.ts`;
- przepływ menu → instrukcja → spis rozdziałów → zrzut (nowy test QA): kierownik punktu na telefonie
  390×844 otwiera „Instrukcję”, klika „Dostawy” w „Spisie rozdziałów”, rozdział jest w widoku, adres
  zostaje na `/pos?widok=instrukcja`, zrzut ma opis i się wczytał —
  `e2e/qa/M23-M24-instrukcja-przeplyw.spec.ts`;
- przepływ przełącznika ról przez wszystkie 8 ról (nowy test QA): administrator wybiera kolejno każdą
  rolę w „Pokaż instrukcję roli”, nagłówek „Instrukcja: ROLA”, żaden zrzut nie jest zastępowany
  komunikatem o braku, pierwszy zrzut się wczytuje — ten sam plik.

## Wyniki testów

Komenda: job `e2e` na PR #215 (`pnpm test:e2e`, Playwright 1.61.1, `workers: 1`), run 50077554827,
head a9f1fd8.

| Obszar | Wynik | Uwagi |
|---|---|---|
| E2E chromium | pass | 178/178; cały zestaw z webkit i `lancuch`: 357/357 w 14,8 min |
| E2E webkit | pass | 178/178; F-16/K2 bywa niestabilny (znany, w backlogu), w tym przebiegu zielony |
| Integracja | pass | Job `integracja` na PR #215 zielony; N15 bez migracji (job `baza` pominięty) |
| Testy QA (`e2e/qa/`) | pass | `M23-M24-instrukcja-przeplyw.spec.ts`: 2 testy, zielone w chromium i webkit |

`qa-staging`: brak `staging_url`, job to odnotowuje (staging przy produkcji, decyzja właściciela).

## Zgodność z wymaganiami

| Wymaganie | Wynik | Dowód |
|---|---|---|
| W-82 (K1–K5) | spełnione | K1 „Instrukcja” ostatnia w każdym wariancie menu, na telefonie w „Więcej”: `e2e/instrukcja/W-82-menu.spec.ts`, testy `widoki-rejestr`; K2 instrukcja własnej roli i K4 ignorowanie roli z adresu: `W-82-strona.spec.ts`; K3 przełącznik tylko admin/prezes: `W-82-strona.spec.ts` i test QA (8 ról); K5 poza matrycą, „Brak dostępnych widoków”: testy `widoki` i `BrakWidokow` |
| W-83 (część M23) | spełnione | Workflow `zrzuty.yml` (PR #211): zrzut każdego widoku każdego panelu, warianty telefon/tablet, maski danych kont; zrzuty wczytują się w instrukcji (`W-82-zrzut.spec.ts`, test QA) |

Bezpieczeństwo: zrzuty z danymi kont obejrzane, e-maile i konto w nagłówku zamaskowane; gitleaks w CI
zielony.

## Zgłoszenia

| Issue | Waga | Przyczyna | Opis |
|---|---|---|---|
| brak | | | |

## Drobne uwagi

Uwagi ⚪ z review zadań M23 trafiły już do `docs/backlog-drobne.md` przez `shctl task close`; QA nie
znalazło nowych.

- brak

## Przyczyny

| Źródło | Wymaganie | Kod | Test | Design | Bez przyczyny |
|---|---|---|---|---|---|
| QA M23 | 0 | 0 | 0 | 0 | 0 |

## Werdykt

PASS: W-82/K1–K5 i część W-83 z M23 spełnione, pełne E2E w chromium i webkit zielone, przepływy menu →
instrukcja → zrzut i przełącznik ról działają, bez błędów 🔴 i 🟡.
