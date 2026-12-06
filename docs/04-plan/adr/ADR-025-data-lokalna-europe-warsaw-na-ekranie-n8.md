# ADR-025: Data lokalna Europe/Warsaw na ekranie i zgodność „stary/nowy ekran × stara/nowa baza” (N8)

Status: proponowana
Data: 2026-12-06

## Kontekst

- Specyfikacja N8 (rewizja `514f0ab`), karty W-42–W-44, akceptacja właściciela 2026-12-06
  (odpowiedzi 1–7) i wpis intake N8 w `docs/decyzje.md`: „dziś” zawsze według Europe/Warsaw (odp. 2),
  zmiana tylko plików ekranu z listy specyfikacji bez zmian bazy (odp. 1, 3), bez korekty dawnych dat
  (odp. 4), usunięcie nieimportowanego `DemandView.tsx` (odp. 5), bez wczorajszych punktów po północy
  (odp. 6), miejsca z czasem urządzenia bez zmian (odp. 7); granica dnia od północy do północy z
  wyłącznym końcem, `Intl.DateTimeFormat` bez nowej biblioteki, datę punktu trasy liczy ekran, data
  dostawy to kliknięty dzień bez przeliczania stref.
- Kod po N7: „dziś” z `new Date().toISOString().split('T')[0]` (UTC) w `useTodayBatches`,
  `useDriverDeliveries`, `useLogisticsDeliveries`, `useTransferOut`, `useAssignToDriver` (B-602);
  `useSubmitB2BOrder` wysyła `deliveryDate.toISOString()` daty kalendarza (B-603). Zakres dnia
  produkcji to `T00:00:00`–`T23:59:59` bez strefy, porównywany przez PostgREST w strefie sesji UTC
  (luka po 23:59:59).
- Funkcje N7 `wydaj_z_mrozni`, `przypisz_trase` przyjmują `_delivery_date` z ekranu (ADR-022), a na
  starej bazie ekran zapisuje krok po kroku po `PGRST202` (ADR-024). Numer partii liczy dzień
  Europe/Warsaw w bazie (ADR-023) i zostaje.
- Obszar „Migracje bazy produkcyjnej” ma w specyfikacji ocenę „do ustalenia”; specyfikacja żąda ADR o
  dacie lokalnej i macierzy zgodności. Wyjątek od Zasady M1: ADR-005 (zmiana tylko plików z „Zakresu
  autoryzacji” planu).

## Decyzja

1. **Jeden moduł daty ekranu:** nowy plik `src/lib/dataLokalna.ts`, bez importów przez alias `@/` (żeby
   fikstury e2e mogły go importować ścieżką względną, ADR-026) i bez nowej zależności. Eksporty:
   - `STREFA_POLSKA = 'Europe/Warsaw'`;
   - `dzisWarszawa(teraz: Date = new Date()): string` — dzień kalendarzowy w Polsce `RRRR-MM-DD`,
     z `Intl.DateTimeFormat` ze strefą `Europe/Warsaw` i `formatToParts` (rok, miesiąc, dzień złożone
     jawnie, bez zależności od kolejności pól w danych lokalizacji);
   - `zakresDniaWarszawa(teraz: Date = new Date()): { od: string; do: string }` — `od` to północ dnia
     polskiego, `do` to północ następnego dnia polskiego (koniec wyłącznie), obie jako chwile ISO
     `toISOString()` (UTC, `Z`). To te same chwile co `…T00:00:00+02:00` z karty W-42; postać `Z`
     nie ma znaku `+` w adresie zapytania PostgREST. Przesunięcie strefy liczone dla chwili północy z
     `Intl` (nie stałe +1/+2), więc dzień zmiany czasu ma 23 albo 25 godzin (R2, W-42/K4);
   - `dataKalendarza(data: Date): string` — `format(data, 'yyyy-MM-dd')` z `date-fns` (już w
     zależnościach): dzień z części lokalnych daty zwróconej przez kalendarz, bez przeliczania stref
     (W-44 Z3).
2. **Listy „dziś” (W-42):** `useTodayBatches` filtruje `production_date` przez `gte(od)` i `lt(do)` z
   `zakresDniaWarszawa()` (zamiast `gte`/`lte` bez strefy); `useDriverDeliveries` i
   `useLogisticsDeliveries` filtrują `delivery_date` wartością `dzisWarszawa()`. Klucze zapytań,
   kolumny, kolejność i uprawnienia bez zmian; nowy dzień po odświeżeniu zapytania jak dziś.
3. **Data punktu trasy (W-43):** w `useTransferOut` i `useAssignToDriver` jedna stała
   `deliveryDate = dzisWarszawa()` użyta w `rpc('wydaj_z_mrozni' | 'przypisz_trase', { _delivery_date })`
   i w zapisie zapasowym `delivery_points.delivery_date` (ADR-024 pkt 2–3 bez zmian). Sygnatury funkcji
   bazy bez zmian.
4. **Data dostawy zamówienia hurtowego (W-44):** `useSubmitB2BOrder` wysyła
   `_delivery_date: dataKalendarza(deliveryDate)`. Nie przeliczamy na Europe/Warsaw: kalendarz zwraca
   północ lokalną klikniętego dnia, więc przeliczenie przesunęłoby dzień w strefach na wschód od
   Polski; dzień widoczny w kalendarzu = dzień zapisany w każdej strefie (W-44/K2).
5. **Baza bez zmian:** bez migracji, bez zmian funkcji (`wydaj_z_mrozni`, `przypisz_trase`,
   `submit_b2b_order`, `private.nastepny_numer_partii`), polityk, grantów, typów
   `src/integrations/supabase/types.ts` i `supabase/functions/`. `delivery_points.delivery_date DEFAULT
   CURRENT_DATE` zostaje (aplikacja zawsze podaje datę). Walidacja daty w `submit_b2b_order`: nie w N8
   (odp. 3). Seed zmienia się tylko lokalnie i w CI (ADR-026).
6. **Martwy kod:** `src/components/warehouse/DemandView.tsx` (nieimportowany, zapis z datą UTC)
   usunięty (odp. 5); `pnpm build`, `pnpm typecheck` i e2e F-15 zielone.
7. **Poza decyzją (bez zmian, odp. 7):** `AdminPOSOverview.tsx:48`, `CartDrawer.tsx:158`,
   `ProductionModal.tsx:79`, `DriverDashboard.tsx:101`, `useB2B.ts:60-70, 159` (czas urządzenia; w
   Polsce ten sam dzień) i numer zapasowy partii `LOD-rok-…` na starej bazie.
8. **Macierz zgodności** (opisuje ją dokumentacja wydania N8, W-45/K9):

   | Ekran \ Baza | Stara baza (chmura, bez N7) | Nowa baza (lokalna/CI, z N7) |
   |---|---|---|
   | Stary ekran (Lovable przed publikacją) | Jak dziś: B-602 i B-603 otwarte do publikacji | Jak dziś: baza bez zmian w N8 |
   | Nowy ekran (N8) | Naprawa działa: listy i data dostawy nie wymagają niczego od bazy; zapis zapasowy wydania i trasy dostaje datę polską (dowód: testy jednostkowe zapasu z `PGRST202`, W-43/K1, K2) | Naprawa działa: funkcje N7 dostają datę polską z ekranu |

9. **Cofnięcie:** rewert PR zadania; dane w bazie się nie zmieniają (nowe zapisy po publikacji mają
   poprawne daty, wcześniejsze zostają, odp. 4).

## Rozważane opcje

- **`date-fns-tz` albo `@date-fns/tz`:** odrzucone — nowa zależność i zmiana lockfile'a dla dwóch
  prostych obliczeń; `Intl` jest w przeglądarkach i w Node (wzorzec pomocniczych funkcji testów N7).
- **„Dziś” liczone w bazie** (domyślna data w funkcjach N7, widok albo funkcja „dziś” dla list):
  odrzucone — wymaga migracji, której stara baza w chmurze nie dostanie, więc ekran i tak potrzebowałby
  własnej funkcji; wybór dla zlecenia nowej bazy produkcyjnej.
- **Stałe przesunięcie (+1 zimą, +2 latem według miesiąca) albo `T00:00:00+02:00` składane ręcznie:**
  odrzucone — błąd o godzinę w dniach zmiany czasu i reguła do utrzymania w kodzie.
- **Parsowanie `toLocaleString` ze strefą do `new Date(...)`:** odrzucone — zależne od formatu
  lokalizacji przeglądarki (WebKit i Chromium różnią się).
- **Data kalendarza przeliczana na Europe/Warsaw:** odrzucone — w strefach na wschód od Polski
  zapisałaby dzień wcześniej niż kliknięty (W-44 Z3).

## Konsekwencje

- Sześć miejsc z listy specyfikacji liczy dzień jedną funkcją; dzień list i punktu trasy zgadza się z
  dniem w numerze partii z bazy (ADR-023).
- Naprawa działa od publikacji w Lovable na starej bazie bez żadnej zmiany w chmurze; do publikacji
  produkcja zostaje z B-602 i B-603 (ryzyko przyjęte przez właściciela).
- Dawne zapisy z błędną datą zostają (odp. 4); nocne niedokończone punkty z wczoraj nie wracają na
  listę po północy (odp. 6).
- Miejsca z czasem urządzenia (odp. 7) zostają; przy użyciu aplikacji poza Polską wracamy do nich.
- Dowody: testy jednostkowe funkcji (lato, zima, 29 marca i 25 października 2026, ostatnia chwila dnia,
  `TZ=UTC` i `TZ=America/New_York`), hooków z `vi.setSystemTime` (B-602, B-603 bez `test.fails`),
  zapisu zapasowego z `PGRST202`, e2e w nocnym oknie i e2e daty dostawy w strefie polskiej (ADR-026).
