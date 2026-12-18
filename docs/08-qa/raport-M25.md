# Raport QA: M25 Dostawa B2B i przyciski

Data: 2026-12-18T15:56Z
Commit: dcab0c7

## Zakres

Kamień M25 zlecenia N16 (cykl M17-n16-dostawy-logistyka), wymagania W-85 i W-88 (bez K3, które jest w M26).

Zamknięte issue kamienia:

- #220 Migracja dostawy przez odbiorcę: „Załaduj” z kierowcą, potwierdzenie odbiorcy, straże, naprawa zamówień (T63, PR #227)
- #221 Przyciski bez uciętego tekstu i nazwy produktów suchych na tablicy logistyki (T65, PR #226)
- #222 Ekrany dostawy: „Załaduj” z wyborem kierowcy, „Dostawy” odbiorcy z potwierdzeniem, przystanek bez podpisu (T64, PR #232)

Pominięte („not planned”): brak. Migracja T66 (#223, PR #231, uprawnienia kierowcy) jest już na `main`,
ale należy do M26 i nie jest tu oceniana; jej skutki są w przebiegu pełnego zestawu e2e.

Scenariusze odbioru z planu: O-1 „Załaduj” z kierowcą, O-2 potwierdzenie przez klienta B2B, O-3
potwierdzenie przez punkt, O-4 nikt poza odbiorcą, O-5 przyciski i nazwy.

Przepływy między funkcjami:

- tablica logistyka („Załaduj” z kierowcą) → trasa kierowcy (przystanek bez potwierdzenia) → „Dostawy”
  odbiorcy (potwierdzenie) → stan auta i odbiorcy, karta znika z „W trasie”;
- zapotrzebowanie punktu → kompletacja → przydział trasy → potwierdzenie w punkcie → stan punktu,
  zapotrzebowanie `delivered`;
- dwóch odbiorców na jednej trasie: potwierdzenie jednego nie zmienia dostawy drugiego (nowy test QA).

## Wyniki testów

| Obszar | Wynik | Uwagi |
|---|---|---|
| E2E chromium | pass 197/197 | `pnpm test:e2e`, job `e2e`, run 50332352213 (PR #233); w tym W-85, F-17, F-18, F-23, W-72, W-88 i test QA |
| E2E webkit | pass 197/197, 1 niestabilny | `e2e/operacje/F-17-logistyka-auto.spec.ts:117` (B-602 „po północy w Polsce”) czerwony w 1. próbie (26 s), zielony w powtórce; znany od 2026-12-10 (T-173, `backlog-drobne.md`), poza obszarem M25 |
| E2E łańcuch | pass 1/1 | projekt `lancuch` (chromium), W-76 z „Załaduj” z kierowcą i potwierdzeniami odbiorców |
| Integracja | pass 86/86 (12 plików) | `pnpm test:integracja`, job `integracja` |
| Testy jednostkowe | pass | `pnpm test`, job `test` (m.in. `LogisticsPickingQueue.test.tsx`, `IncomingDeliveries.test.tsx` B2B i POS, `DeliveryDetail.test.tsx`, `NazwyBrakow.test.tsx`) |
| pgTAP | pass (PR #227) | job `baza` przy T63: `supabase/tests/n16_dostawa_odbiorcy.sql`; na PR #233 pominięty (bez zmian w `supabase/`) |
| Testy QA (`e2e/qa/`) | pass 2/2 | `e2e/qa/M25-dostawa-tylko-odbiorcy.spec.ts` w chromium i webkit |
| qa-staging, Lighthouse | nie uruchomiono | `staging_url` w `docs/konfiguracja.md` jest pusty |

## Zgodność z wymaganiami

| Wymaganie | Wynik | Dowód |
|---|---|---|
| W-85 | spełnione | K1: `W-85-dostawy-odbiorcy.spec.ts` („Wybierz kierowcę.”, karta w „W trasie”, towar na aucie), łańcuch W-76, `LogisticsPickingQueue.test.tsx`; K2, K3: W-85 K1–K3 (okno Z1, „Dostawa potwierdzona.”, towar auto → klient), F-23 B-505, test QA M25; K4: W-85 K4, F-23 K1, łańcuch (zapotrzebowanie `delivered`, stan punktu); K5: pgTAP T63 (stare RPC odmawiają, inne role odmowa) i test QA M25 (cudza dostawa niewidoczna, nietknięta); K6: W-85 K6 (drugie urządzenie: „Ta dostawa jest już potwierdzona.”, jeden ruch), testy komponentu; K7: W-85, F-17, F-18 K2, łańcuch (brak przycisku i podpisu); K8: `IncomingDeliveries.test.tsx` |
| W-88 (K1, K2, K4) | spełnione | K1: `e2e/wyglad/W-88-przyciski.spec.ts` (każdy widok każdej roli, 390/900/1280 px); K2: tamże, rejestracja partii na 390 px; K4: `NazwyBrakow.test.tsx` (nazwa produktu zamiast identyfikatora). K3 w M26 |

## Zgłoszenia

Tylko 🔴 krytyczne i 🟡 istotne; każde staje się issue `typ:qa` przez `shctl task create`.
Przyczyna: `wymaganie` (luka lub sprzeczność w specyfikacji albo karcie), `kod`, `test` (brak albo zły
test), `design` (brak lub niespójność designu).

| Issue | Waga | Przyczyna | Opis |
|---|---|---|---|
| brak | | | |

## Drobne uwagi

Zgłoszenia ⚪ drobne, bez issue; orkiestrator przenosi je do `docs/backlog-drobne.md`. Każda pozycja
zaczyna się od przyczyny, np. `- (przyczyna: design) odstęp nagłówka`.

- (przyczyna: test) `e2e/operacje/F-17-logistyka-auto.spec.ts:117` (B-602, webkit) nadal niestabilny
  w runie 50332352213 (czerwony 26 s, zielony w powtórce 2,4 s); wiersz z 2026-12-10 (T-173) w
  `backlog-drobne.md` pozostaje otwarty, bez nowego wiersza.

## Przyczyny

Liczba zgłoszeń wszystkich wag; orkiestrator przepisuje ten wiersz do „Przyczyn uwag” w `docs/metryki.md`.

| Źródło | Wymaganie | Kod | Test | Design | Bez przyczyny |
|---|---|---|---|---|---|
| QA M25 | 0 | 0 | 1 | 0 | 0 |

## Werdykt

PASS: W-85 i W-88 (K1, K2, K4) spełnione z dowodem w chromium i webkit, bez błędów krytycznych i istotnych; jedyny niestabilny test jest znany i spoza obszaru M25.
