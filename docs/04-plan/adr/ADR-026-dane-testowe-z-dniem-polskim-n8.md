# ADR-026: Dane testowe z dniem polskim i testy niezależne od godziny przebiegu CI (N8)

Status: proponowana
Data: 2026-12-06

## Kontekst

- Runner CI działa w UTC. Seed (`supabase/seed.sql:22, 232-239, 346-353`, `current_date`) i fikstury
  e2e (`dzisUtc` w `e2e/fikstury/dane-operacje.ts:39` i `dane-pos-b2b.ts:30`,
  `dzisiajNajwyzejGodzinTemu` z północą UTC w `dane-operacje.ts:53`, „jutro” UTC w
  `e2e/operacje/F-18-kierowca-trasa.spec.ts:80`) liczą „dziś” w UTC „jak w aplikacji”. Po ADR-025
  ekran liczy dzień polski, więc w przebiegu między 22:00 a 24:00 UTC dane i ekran rozjechałyby się
  (ryzyko testów w specyfikacji; W-45/K3, K4).
- Testy jednostkowe `vi.setSystemTime` w `tests/jednostkowe/dzis-utc.test.ts` (4 × `test.fails` B-602)
  i `data-dostawy-b2b.test.ts` (1 × `test.fails` B-603, `process.env.TZ = 'Europe/Warsaw'`);
  `tests/jednostkowe/wydanie-trasy-operacje.test.ts:50` liczy oczekiwaną datę w UTC przy prawdziwym
  zegarze.
- Wpis intake N8 i odpowiedzi 1–7 (`docs/decyzje.md`, 2026-12-06): seed i fikstury liczą „dziś” w
  Europe/Warsaw, reszta seeda bez zmian; W-45/K4 zostawia planowi sposób dowodu na nocne okno; W-45/K7:
  w `supabase/` zmienia się tylko `seed.sql`.

## Decyzja

1. **Seed:** w `supabase/seed.sql` wyłącznie 16 wyrażeń `current_date` w `b2b_orders.delivery_date`
   (linie 232–239) i `delivery_points.delivery_date` (346–353) zastąpione przez
   `(now() at time zone 'Europe/Warsaw')::date` (z tymi samymi `+ n`/`- n`) oraz komentarz w linii 22
   z nową regułą. Konta, identyfikatory, ilości, chwile `now() - interval …` i reszta pliku bez zmian
   (`git diff` w raporcie). Testy pgTAP (`supabase/tests/`) i integracyjne bez zmian: liczą własne
   daty przez `current_date` spójnie w bazie. Jeśli job `baza` albo `integracja` czerwieni przez seed,
   worker eskaluje zamiast zmieniać te testy (W-45/K7).
2. **Fikstury e2e: jedna funkcja.** Fikstury importują `dzisWarszawa` z `src/lib/dataLokalna.ts`
   ścieżką względną (`../../src/lib/dataLokalna`), tą samą funkcją co ekran:
   - `dane-operacje.ts`: `dzisUtc` zastąpione eksportem dnia polskiego (np. `dzisWarszawa`),
     `dzisiajNajwyzejGodzinTemu` przycina do minuty po północy polskiej (z `zakresDniaWarszawa`),
     „jutro” w `:314` jako dzień polski chwili za 24 h; komentarz sekcji dat z nową regułą;
   - `dane-pos-b2b.ts`: `dzisUtc` zastąpione dniem polskim (ta sama funkcja);
   - `F-14-produkcja.spec.ts`: lokalna funkcja dnia polskiego (`:22-24`) zastąpiona wspólną;
   - `F-15-magazyn.spec.ts`, `F-16-logistyka-kompletacja.spec.ts`: import nowej nazwy, oczekiwania bez
     zmian znaczenia („punkt trasy ma dzisiejszą datę”);
   - `F-18-kierowca-trasa.spec.ts:80`: „jutro” jako dzień polski + 1.
   `e2e/fikstury/dane-admin.ts` **bez zmian**: jego daty to ±1 doba (zamówienia jutro, punkt z
   wczoraj), nie trafiają na listy W-42, a ekrany administratora liczą dzień czasem urządzenia (poza
   zakresem, odp. 7) w przeglądarce CI w UTC. `playwright.config.ts` bez zmian (przeglądarka CI w UTC,
   jak dziś).
3. **Dowód nocnego okna (W-45/K4, W-42/K6):** w `F-14-produkcja.spec.ts`, `F-17-logistyka-auto.spec.ts`
   i `F-18-kierowca-trasa.spec.ts` po jednym teście „B-602 po północy w Polsce” z
   `page.clock.setFixedTime(chwila)`, gdzie `chwila` to ostatnia miniona chwila 23:30 UTC (latem 01:30, zimą
   00:30 następnego dnia w Polsce; zawsze w oknie 22:00–24:00 UTC i w przeszłości względem tokenu
   sesji). Fikstury tworzą dane dla dnia polskiego `chwila` (partia kilka minut przed `chwila`, punkty z
   `dzisWarszawa(chwila)`) i kontrolę z dniem UTC `chwila` (dzień wcześniej w Polsce); ekran pokazuje
   dane dnia polskiego, a kontroli nie. Jeśli zamrożony zegar psuje logowanie, zegar ustawia się po
   zalogowaniu, przed wejściem na listę (decyzja w raporcie). Pozostałe testy e2e działają na
   prawdziwym zegarze i dzięki pkt 2 nie zależą od godziny.
4. **B-603 w przeglądarce (W-44/K3):** w `e2e/pos-b2b/F-25-katalog-i-zamowienie-b2b.spec.ts` test z
   `test.use({ timezoneId: 'Europe/Warsaw' })` (tylko w tym bloku): klient wybiera dzień w kalendarzu,
   zamówienie w bazie ma ten dzień; chromium i webkit; B-603 w nazwie.
5. **Testy jednostkowe:**
   - `dzis-utc.test.ts` i `data-dostawy-b2b.test.ts`: `test.fails` B-602 (4) i B-603 (1) zmienione na
     zwykłe testy; pomocnik zakresu czyta `lt` zamiast `lte`; nazwy plików zostają, B-602/B-603 w
     nazwach testów;
   - nowy `tests/jednostkowe/data-lokalna.test.ts`: `dzisWarszawa`, `zakresDniaWarszawa`,
     `dataKalendarza` — lato 2026-07-01T22:30Z, zima 2026-01-15T23:30Z, 2026-03-29 (23 h),
     2026-10-25 (25 h), chwila 23:59:59,500 czasu polskiego w zakresie, `process.env.TZ` = `UTC` i
     `America/New_York` (wynik jak w Europe/Warsaw); B-602 w nazwie (W-42/K4, K5, W-45/K2);
   - W-44/K2 (data kalendarza w strefie UTC i America/New_York): w `data-dostawy-b2b.test.ts` albo
     nowym `tests/jednostkowe/data-dostawy-b2b-strefy.test.ts` (osobny proces, gdy zmiana `TZ` w jednym
     pliku jest zawodna);
   - `wydanie-trasy-operacje.test.ts`: pomocnik `dzis` (`:50`) z `dzisWarszawa`, bez zmiany oczekiwań
     istniejących testów (W-43/K3); nowe testy B-602 z `vi.setSystemTime('2026-07-01T22:30:00Z')` dla
     `useTransferOut` i `useAssignToDriver`: `rpc` i zapis zapasowy (`PGRST202`) dostają `2026-07-02`
     (W-43/K1, K2).
6. **Oznaczenia innych błędów** (B-114, B-121, B-301, B-320–B-322, B-340, B-401, B-501 i inne) bez
   zmian względem `origin/main`; testy N7 (W-41) i B-609 zielone (W-45/K5).

## Rozważane opcje

- **Globalne `timezoneId: 'Europe/Warsaw'` w `playwright.config.ts`:** odrzucone — zmienia strefę
  wszystkich ekranów z czasem urządzenia (poza zakresem, odp. 7) i wyświetlanych godzin w testach
  innych kart; plik poza listą specyfikacji.
- **Zaplanowany przebieg CI o 23:30 UTC:** odrzucone jako dowód — nie działa na PR i nie wpływa na
  review; zamrożony zegar daje ten sam dowód w każdym przebiegu.
- **Fikstury w UTC i przesunięcie zegara przeglądarki na południe:** odrzucone — ukrywa błąd zamiast go
  sprawdzać i zostawia rozjazd danych z ekranem.
- **Osobna kopia funkcji dnia w fiksturach:** odrzucone — dwie reguły do utrzymania (R4 karty W-42:
  jedna reguła).

## Konsekwencje

- Wszystkie dane „dziś” (ekran, seed, fikstury) liczą dzień polski; przebieg CI o dowolnej godzinie
  daje ten sam wynik, a powrót błędu B-602 czerwieni testy nocnego okna i jednostkowe.
- Fikstury e2e zależą od pliku `src/lib/dataLokalna.ts`; plik nie może importować przez alias `@/`
  (ADR-025 pkt 1).
- Seed zmienia się tylko lokalnie i w CI; stara baza w chmurze bez zmian.
- `dane-admin.ts` i ekrany z czasem urządzenia zostają w UTC przeglądarki CI; przy przeniesieniu tych
  ekranów na czas polski (osobne zlecenie) zmienią się razem.
