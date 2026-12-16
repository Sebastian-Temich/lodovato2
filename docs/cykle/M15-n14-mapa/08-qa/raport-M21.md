# Raport QA: M21 Miejsce punktu i nawigacja

Data: 2026-12-15T14:06Z
Commit: be1dfca

## Zakres

Kamień M21 zlecenia N14 (cykl M15-n14-mapa). Zamknięte issue:

- #190 Migracja współrzędnych lokalizacji (pos_locations.lat/lng) z pgTAP (T53)
- #191 Wybór miejsca punktu na mapie w oknach lokalizacji i wspólny moduł mapy (T54)
- #192 Mapa trasy kierowcy, „Nawiguj”, mapa auta i mapka zlecenia w logistyce (T55)

Pominięte („not planned”): brak.

Przepływy i scenariusze:

- scenariusze odbioru O-1–O-6 z planu (`docs/04-plan/plan.md`), pokryte testami zadań: pgTAP
  `n14_wspolrzedne.sql` (job `baza` na PR #195), `e2e/admin/W-79-mapa-lokalizacji.spec.ts`,
  `e2e/operacje/W-80-mapa-trasy.spec.ts` i testy komponentów;
- przepływ między funkcjami W-79 → W-80 (nowy test QA): punkt przypisany do trasy bez pinezki,
  administrator uzupełnia pinezkę, a otwarta trasa logistyki pokazuje ją bez przeładowania (zmiany na
  żywo, ADR-033), „Nawiguj” przechodzi z adresu na współrzędne, bez zapytań do Nominatim —
  `e2e/qa/M21-pinezka-po-przypisaniu.spec.ts`.

## Wyniki testów

Komenda: job `e2e` na PR #200 (`pnpm test:e2e`, Playwright 1.61.1, `workers: 1`), run 49562989522,
head d8a2af7.

| Obszar | Wynik | Uwagi |
|---|---|---|
| E2E chromium | pass | Pełny zestaw razem z webkit i `lancuch`: 317/317 w 10,5 min |
| E2E webkit | pass | jw.; bez testów niestabilnych (żaden test nie potrzebował powtórki) |
| Integracja | pass | Job `integracja` na PR #200 zielony; job `baza` pominięty (brak zmian w `supabase/`), migracja T53 sprawdzona w jobie `baza` na PR #195 |
| Testy QA (`e2e/qa/`) | pass | `M21-pinezka-po-przypisaniu.spec.ts`: chromium 1,7 s, webkit 2,3 s. W pierwszym przebiegu (run 49559118921) test był czerwony przez błędny warunek wstępny testu (trasa bez żadnej pinezki pokazuje inny stan pusty mapy); poprawiono test w d8a2af7, aplikacja bez zmian |

Test łańcucha (`e2e/lancuch/`, projekt `lancuch`): pass, 33,1 s. `qa-staging`: brak `staging_url`,
job to odnotowuje (staging przy produkcji, decyzja właściciela).

## Zgodność z wymaganiami

| Wymaganie | Wynik | Dowód |
|---|---|---|
| W-79 | spełnione | K1–K2: `e2e/admin/W-79-mapa-lokalizacji.spec.ts` (atrapa Nominatim) i `e2e/qa/M22-pinezka-na-mapie-punktow.spec.ts`; K3–K5: testy komponentów `AddLocationModal`/`EditLocationModal` (job `test`, PR #196); K6: pgTAP `n14_wspolrzedne.sql` (job `baza`, PR #195) |
| W-80 | spełnione | K1, K3: `e2e/operacje/W-80-mapa-trasy.spec.ts` (numerowane pinezki, zero zapytań do Nominatim, „Bez lokalizacji na mapie”); K2, K4: testy jednostkowe T55 i `e2e/qa/M21-pinezka-po-przypisaniu.spec.ts` (pinezka dodana po przypisaniu widoczna na trasie bez przeładowania, „Nawiguj” ze współrzędnymi); K5–K6: testy komponentów `LogisticsVehicle`/`LogisticsPickingQueue` i e2e T55 |

Bezpieczeństwo: `gitleaks git --redact` na commitach gałęzi QA — brak wycieków. Testy QA używają
danych syntetycznych (`unikalny(...)`, adresy publiczne), bez loginów i haseł w treści.

## Zgłoszenia

| Issue | Waga | Przyczyna | Opis |
|---|---|---|---|
| brak | | | |

## Drobne uwagi

Uwagi ⚪ z review zadań M21 trafiły już do `docs/backlog-drobne.md` przez `shctl task close`; QA nie
znalazło nowych.

- brak

## Przyczyny

| Źródło | Wymaganie | Kod | Test | Design | Bez przyczyny |
|---|---|---|---|---|---|
| QA M21 | 0 | 0 | 0 | 0 | 0 |

## Werdykt

PASS: oba wymagania kamienia spełnione, pełne E2E w chromium i webkit zielone, przepływ W-79 → W-80
działa na żywo, bez błędów 🔴 i 🟡.
