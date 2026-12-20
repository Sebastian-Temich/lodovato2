# Raport QA: M26 Wspólny panel logistyki i kolumna „Dostarczone”

Data: 2026-12-18T19:42Z
Commit: 15d2428

## Zakres

Kamień M26 zlecenia N16 (cykl M17-n16-dostawy-logistyka), wymagania W-86, W-87 i W-88/K3; ostatni
kamień planu N16.

Zamknięte issue kamienia:

- #223 Kierowca z uprawnieniami logistyka: migracja polityk, straży i funkcji oraz matryca (T66, PR #231)
- #230 „Trasy” wszystkich kierowców i kierowca z pełnym panelem logistyki na ekranie (T66.1, PR #234)
- #224 Kolumna „Dostarczone” i znacznik czekania na potwierdzenie na tablicy logistyki (T67, PR #235)
- #225 Instrukcje ról, zrzuty i dokumentacja wydania N16 (T68, PR #236)

Pominięte („not planned”): brak.

Scenariusze odbioru z planu: O-6 kierowca jak logistyk, O-7 kolumna „Dostarczone”, O-8 granice N16 i
dokumentacja.

Przepływy między funkcjami:

- kierowca na tablicy (W-86) ładuje zamówienie B2B na auto innego kierowcy (W-85/K1) → klient
  potwierdza (W-85/K2, K3) → u kierowcy karta przechodzi z „W trasie” do „Dostarczone” na żywo (W-87/K3),
  towar z auta kierowcy B u klienta (nowy test QA);
- matryca uprawnień administratora → menu kierowcy (W-86/K3);
- „Trasy” wszystkich kierowców → filtr „Kierowca” → mapa trasy dnia (W-86/K6, W-80, QA M21).

## Wyniki testów

| Obszar | Wynik | Uwagi |
|---|---|---|
| E2E chromium | pass 206/206 | `pnpm test:e2e`, job `e2e`, run 50378898658 (PR #237); w tym W-86, W-87 (z W-88/K3), W-80, F-18, M21 i test QA |
| E2E webkit | pass 206/206 | ten sam run, bez testów niestabilnych |
| E2E łańcuch | pass 1/1 | projekt `lancuch` (chromium) |
| Integracja | pass 88/88 (13 plików) | `pnpm test:integracja`, job `integracja`; w tym `tests/integracja/dostarczone-historia.test.ts` (W-87/K2 sesją logistyka) |
| Testy jednostkowe | pass | `pnpm test`, job `test` (m.in. `w86-kierowca-panel.test.tsx`, `KompletacjaKolumny.test.tsx`, `LogisticsPickingQueue.test.tsx`) |
| pgTAP | pass (PR #231) | job `baza` przy T66: `supabase/tests/n16_kierowca_logistyka.sql`, `rls_macierz`, `katalog`; na PR #237 pominięty (bez zmian w `supabase/`) |
| Testy QA (`e2e/qa/`) | pass 2/2 | `e2e/qa/M26-kierowca-laduje-dla-innego.spec.ts` w chromium i webkit (1. przebieg czerwony przez błąd testu, opis w „Drobnych uwagach”) |
| qa-staging, Lighthouse | nie uruchomiono | `staging_url` w `docs/konfiguracja.md` jest pusty |

## Zgodność z wymaganiami

| Wymaganie | Wynik | Dowód |
|---|---|---|
| W-86 | spełnione | K1: `W-86-kierowca.spec.ts` (identyczne menu kierowcy i logistyka), test rejestru widoków; K2: `W-86-kierowca.spec.ts` i test QA M26 (kierowca przyjmuje, pakuje i ładuje, także na auto innego kierowcy); K3: `W-86-kierowca.spec.ts` (wyłączona „Kompletacja” tylko u kierowcy); K4, K5: pgTAP T66 (matryca, polityki, straże i RPC z testami pozytywnymi dla kierowcy i negatywnymi dla innych ról); K6: `W-86-kierowca.spec.ts` (trasy kierowców A i B, filtr „Kierowca”) |
| W-87 | spełnione | K1: `W-87-dostarczone.spec.ts` (piąta kolumna, „Potwierdzono DD.MM GG:MM”), `KompletacjaKolumny.test.tsx`; K2: tamże i `dostarczone-historia.test.ts` (sprzed 8 dni brak karty, zamówienie zostaje); K3: `W-87-dostarczone.spec.ts` i test QA M26 (karta przechodzi bez przeładowania, także u kierowcy); K4: `W-87-dostarczone.spec.ts` i test komponentu (granica 1 d 23 h / 2 d) |
| W-88/K3 | spełnione | `W-87-dostarczone.spec.ts`, „Przyjmij zamówienie” czytelne w 1280 px przy pięciu kolumnach; układ 3 + 2 kolumny potwierdzony przez właściciela 2026-12-18 (`decyzje.md`, wariant A) |
| O-8 (granice N16, dokumentacja) | spełnione | review PR #236: od początku N16 dwie nowe migracje, bez zmian `package.json`, lockfile, `config.toml` i `.github`; instrukcje logistyka, kierowcy, klienta B2B i punktu opisują nowy przebieg; zrzuty z CI; `wydanie-N16.md` z „Cofnięciem” |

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

- (przyczyna: wymaganie) Karta przystanku z „Załaduj” (RPC `zaladuj_z_kierowca`) nosi nazwę klienta
  (`profiles.name`), a przystanek z innych dróg nazwę lokalizacji odbiorcy; w „W trasie” i „Dostarczone”
  ta sama dostawa B2B może więc mieć różne nazwy zależnie od drogi załadunku. Test QA M26 w 1. przebiegu
  (run 50374407997) szukał karty po nazwie lokalizacji; karta W-87 nie mówi, którą nazwę pokazać.

## Przyczyny

Liczba zgłoszeń wszystkich wag; orkiestrator przepisuje ten wiersz do „Przyczyn uwag” w `docs/metryki.md`.

| Źródło | Wymaganie | Kod | Test | Design | Bez przyczyny |
|---|---|---|---|---|---|
| QA M26 | 1 | 0 | 0 | 0 | 0 |

## Werdykt

PASS: W-86, W-87 i W-88/K3 spełnione z dowodem w chromium i webkit, przepływ między funkcjami N16 działa, bez błędów krytycznych i istotnych.
