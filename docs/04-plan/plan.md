# Plan: lodovato, cykl N9 (inwentaryzacja punktu: ilości braków w zapotrzebowaniu i pusta inwentaryzacja)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `8d79b80` (zaakceptowana 2026-12-06 z propozycjami
odpowiedzi 1–7, założenia 8–12 bez zmian, `docs/decyzje.md`) oraz karty
`docs/00-intake/funkcje/W-46.md` i `W-47.md`; W-48 bez karty (kryteria W-48/K1–K8 w specyfikacji).
Wymagania przywołujemy numerami `W-NN`, kryteria kart jako `W-NN/Kn`. Zadania rozpisuje etap
`06-zadania` (`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (M1–M3, T1–T9) i plany N1–N8 w
`docs/cykle/M2-…`–`docs/cykle/M9-n8-data-lokalna/04-plan/plan.md` (M4–M11, T10–T20). Ten plan opisuje
tylko zmianę; architektura, środowiska, ADR-001–026 i „Stack (kontrakt)” obowiązują dalej. N9 to
naprawa w trybie wyjątku od Zasady M1 (ADR-005): wyłącznie pliki z „Zakresu autoryzacji” niżej.

N9 zmienia jedną funkcję bazy (nowa treść, ta sama sygnatura) i trzy pliki ekranu. Ilość braku
naprawiają oba końce (odp. 2), więc nowy ekran działa poprawnie także na starej bazie, a nowa baza
poprawnie obsługuje stary ekran (macierz zgodności, ADR-027 pkt 8). Scenariusze odbioru sprawdza CI
(decyzja 2026-12-05); właściciel nic nie robi w chmurze ani w Lovable.

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions). N9 to pionowa ścieżka „inwentaryzacja → zapotrzebowanie → kompletacja”: formularz
kierownika punktu (`InventoryForm.tsx`) → `useSubmitInventory` (`src/hooks/usePOSInventory.ts`) →
`rpc/submit_pos_inventory_v2` (6 argumentów, nowa treść) → tabele `pos_requests`,
`pos_request_shortage_items` → okno „Kompletacja” logistyka (`POSOrderResolver.tsx`) →
`rpc/skompletuj_zapotrzebowanie` (N7, bez zmian).

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Zapis inwentaryzacji w bazie | API `POST /rest/v1/rpc/submit_pos_inventory_v2` (6 argumentów, nowa migracja `supabase/migrations/<znacznik>_n9_inwentaryzacja.sql`) | nie dotyczy | W-46 | M12 |
| Wysyłka inwentaryzacji z ekranu | `/pos` → kafelek „INWENTARYZACJA” → `InventoryForm.tsx` → `useSubmitInventory` (`src/hooks/usePOSInventory.ts`): `_shortages[].quantity` | brak designu: formularz bez zmian wyglądu (F-21, `docs/00-analiza/funkcje/F-21.md`) | W-46 | M12 |
| Pusta inwentaryzacja | `/pos` → „INWENTARYZACJA” → „Zapisz inwentaryzację” (`src/components/pos/InventoryForm.tsx`, warunek przed zapisem) | brak designu: istniejący komunikat „Pusta inwentaryzacja” (F-21) | W-47 | M12 |
| Okno kompletacji zapotrzebowania | `/logistics` → zakładka „Zamówienia” → „Skompletuj” przy zapotrzebowaniu punktu → okno „Kompletacja: nazwa punktu” (`src/components/logistics/POSOrderResolver.tsx`) → `rpc/skompletuj_zapotrzebowanie` (bez zmian) | brak designu: okno bez zmian wyglądu poza informacją o produktach suchych (ADR-027 pkt 4; F-16, `docs/00-analiza/funkcje/F-16.md`) | W-46 | M12 |
| Testy N9 jako regresja | job `baza` (pgTAP `rpc_pos_inventory.sql`, `katalog.sql`), `test` (Vitest), `e2e` (F-16, F-21; chromium, webkit), `integracja`, `lint`, `typecheck`, `gitleaks` | nie dotyczy | W-48 | M12 |

### Model danych

Bez zmian schematu: bez nowych tabel, kolumn, indeksów, polityk i grantów. Jedna nowa migracja
`supabase/migrations/<znacznik UTC>_n9_inwentaryzacja.sql` z `create or replace` sześcioargumentowej
`public.submit_pos_inventory_v2` (ADR-027 pkt 1–2): ilość pozycji z `shortage_qty` (jedno źródło braku
z wykrywaniem i filtrem, Z7), dzień anulowania w Europe/Warsaw (R4), `search_path = ''` z pełnymi
nazwami. Sygnatura, wartości domyślne, wynik, SECURITY DEFINER, kontrola uprawnień i granty bez zmian,
więc `src/integrations/supabase/types.ts` się nie zmienia. Wersja pięcioargumentowa i v1 bez zmian.

Zasada z M1 obowiązuje: migracje zgodne wstecz (expand/contract). N9 jest zgodna wstecz, bo stary
ekran woła tę samą sygnaturę z tymi samymi polami (pole `quantity` jest opcjonalne i pomijane), a nowy
ekran wysyła pole, które stara baza czyta. Cofnięcie: nowa migracja z poprzednią treścią (ADR-027
pkt 9). Dawne zapotrzebowania bez korekty (odp. 4). Seed bez zmian.

### Integracje

Bez zmian. Funkcje serwerowe (`supabase/functions/`) bez zmian.

### Bezpieczeństwo

- **Uprawnienia bez zmian:** kontrola „zalogowany i kierownik punktu albo zarząd” w treści funkcji,
  SECURITY DEFINER i granty N4 (bez EXECUTE dla PUBLIC i `anon`) zostają; testy uprawnień w
  `rpc_pos_inventory.sql` bez zmian oczekiwań, `rls_macierz.sql` bez zmian. Obszar „Auth i RLS” w
  specyfikacji: „nie”.
- **Utwardzenie:** `search_path = ''` i pełne nazwy w przepisanej funkcji SECURITY DEFINER (wzorzec
  ADR-013, ADR-014, ADR-022; ADR-027 pkt 2).
- **Wejście:** braki liczy urządzenie kierownika, jak dziś (liczenie w bazie poza zakresem); baza
  pomija pozycje z `shortage_qty` ≤ 0 albo bez tego pola; `quantity` z ekranu nie wpływa na nową bazę.
- **Dane osobowe:** bez nowych. Repo publiczne: w testach i dokumentach bez haseł, PIN-ów, adresów
  e-mail kont testowych i danych osobowych (identyfikatory kont z seeda tylko jako UUID, jak w
  istniejących testach).
- **Sekrety:** bez zmian; w CI tylko klucze lokalnego Supabase.

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD
to Lovable + stara baza Supabase Cloud bez dostępu agentów. Migracja N9 tylko lokalnie i w CI, nigdy
w chmurze, bez zmiany haseł. Zmiana `src/` trafi do Lovable przez synchronizację; publikacja tylko
decyzją właściciela, a po niej ilości i okno kompletacji działają na starej bazie bez kroków w chmurze
(ADR-027 pkt 8).

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-026](adr/ADR-026-dane-testowe-z-dniem-polskim-n8.md));
N9 korzysta z wyjątku od Zasady M1 z [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md),
grantów i wzorca funkcji z [ADR-013](adr/ADR-013-granty-funkcji-security-definer-n4.md) i
[ADR-014](adr/ADR-014-kontrola-wywolujacego-w-rpc-n4.md), funkcji bazy N7 z
[ADR-022](adr/ADR-022-operacje-wieloetapowe-w-funkcjach-bazy-n7.md) i
[ADR-024](adr/ADR-024-migracje-i-zapis-zapasowy-n7-zgodne-wstecz.md) oraz reguły dnia z
[ADR-023](adr/ADR-023-numer-partii-nadawany-w-bazie-n7.md) (wszystkie bez zmian). Nowy:

- [ADR-027](adr/ADR-027-migracja-n9-inwentaryzacja-zgodna-wstecz.md): jedna migracja z nową treścią
  funkcji (ilość z `shortage_qty`, dzień polski zakresem od północy lokalnej, `search_path = ''`),
  granty bez zmian, ilość przesyłana przez ekran, okno kompletacji od jednej kuwety z produktami
  suchymi informacyjnie (brzmienie „Brakuje N szt. — produkt suchy, poza kompletacją z mroźni”),
  warunek pustej inwentaryzacji, test dnia polskiego w pgTAP parą wierszy wokół północy, wyłączenie w
  `katalog.sql`, macierz zgodności i cofnięcie.

Dodatkowe ADR nie są potrzebne: W-47 to zmiana jednego warunku w formularzu (karta: „ADR nie
dotyczy”), a dane testowe nie zmieniają reguły (bez zmian seeda).

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N8 to M11, więc N9 to kamień M12. Szkielet istnieje z
cyklu M1 (`T1`), więc nie ma kamienia szkieletu. M12 to pionowy przekrój ścieżki „kierownik zapisuje
inwentaryzację → logistyk kompletuje zapotrzebowanie”: baza, ekran obu ról, testy i dokumentacja.

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M12 | Inwentaryzacja punktu: ilości braków i pusta inwentaryzacja | Migracja N9 (ADR-027); `useSubmitInventory` przesyła `quantity`; okno kompletacji od jednej kuwety z produktami suchymi informacyjnie; formularz odrzuca brak smaków; `todo('B-121')` i `test.fail(true, "B-501")` zdjęte; nowe testy pgTAP (ilość, `shortage_qty` kontra `quantity`, pomijanie zerowych braków, dzień polski), jednostkowy (ilość przesyłana przez ekran) i e2e (F-16 z ilościami i produktem suchym, F-21 z ilością w bazie); `katalog.sql` z wyłączeniem jednego przeciążenia; karty F-21 i F-16 z „Było → ma być”; dokumentacja wydania N9 z macierzą zgodności; CI zielone | W-46, W-47, W-48 | Plan zaakceptowany przez właściciela |

Poza zakresem kamienia: korekta dawnych zapotrzebowań z ilością 0 (odp. 4); sprawdzanie pustej
inwentaryzacji w bazie (odp. 5); inwentaryzacja punktu bez lodów (odp. 6); liczenie braków przez bazę;
wydawanie produktów suchych w kompletacji i ręczna zmiana ilości; komunikat po ponownym wysłaniu tej
samej inwentaryzacji; wersja pięcioargumentowa i v1; zmiany w starej bazie, publikacja w Lovable;
nowe teksty poza informacją o produktach suchych; inne `B-NNN` (B-114, B-301, B-320–B-322, B-340,
B-401).

### Zarys zadań dla etapu `06-zadania`

Jedno grube zadanie (ID dalej od `T20`): migracja, ekran i testy muszą wejść razem, bo zdjęcie
`todo('B-121')` wymaga migracji, e2e W-46/K6 wymaga nowego okna, a `katalog.sql` zmienia się razem z
treścią funkcji. Wydzielenie B-501 do drugiego zadania (specyfikacja: „plan może wydzielić”) dałoby dwa
PR-y z tym samym plikiem `e2e/pos-b2b/F-21-inwentaryzacja.spec.ts` i kartą F-21 (rozstrzygnięcie:
nie). Szacunek: 1 dzień z review i CI.

| ID | Tytuł | Wymagania i kryteria | Pliki (własne) | Kategoria |
|---|---|---|---|---|
| T21 | Inwentaryzacja punktu: ilości braków w zapotrzebowaniu, kompletacja od jednej kuwety, pusta inwentaryzacja i dokumentacja wydania N9 | W-46/K1–K8, W-47/K1–K4, W-48/K1–K8 | wszystkie pliki z „Zakresu autoryzacji” | baza |

`T21`: `milestone: M12 Inwentaryzacja punktu`, `typ: bug`, `stack: [react, supabase]`,
`db_migracja: true` (nowa migracja; kryterium `supabase db reset` od zera i zgodność wstecz), raport
`docs/07-realizacja/T-NR.md` z numerami przebiegów CI, obiema wartościami sumy `katalog.sql`
(`origin/main` z wyłączeniem i po migracji), porównaniem `db advisors` (bez nowych wpisów) i listą
zdjętych oznaczeń. Wszystkie kryteria są sprawdzalne testem, komendą w CI albo review diffu
(„Kryteria do potwierdzenia”: brak).

## Zadania właściciela

N9 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”).

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-027, jedno zadanie T21 w M12) | `06-zadania` | Wiadomość do orkiestratora |
| Nie publikować w Lovable bez osobnej decyzji; przy decyzji uwzględnić macierz zgodności (po publikacji ilości i okno kompletacji działają na starej bazie bez zmian w chmurze; dzień anulowania na starej bazie nadal UTC) | po odbiorze N9 | Dokumentacja wydania N9 opisuje skutki publikacji |
| Nie zatwierdzać w Lovable propozycji zastosowania migracji N9 do starej bazy | cały czas | ADR-027 pkt 10 |
| Odbiór N9 na wynikach CI, raporcie zadania i dokumentacji wydania | zamknięciem zlecenia | Scenariusze O-1–O-8; bez sprawdzenia ręcznego (decyzja 2026-12-05) |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N9 (ADR-002); N9 nie ma stagingu ani wdrożenia |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Produkcja w Lovable ze starym ekranem do publikacji | B-121 i B-501 dalej na produkcji | Przyjęte przez właściciela (specyfikacja); od publikacji ilości działają na starej bazie (ADR-027 pkt 3, 8) | właściciel |
| Stary ekran na nowej bazie: stare okno wymaga pełnego pokrycia także produktów suchych | Logistyk nie skompletuje zapotrzebowania z brakiem suchym | Dotyczy tylko okresu nowej bazy ze starym ekranem; przyjęte w specyfikacji; opisane w macierzy dokumentacji wydania | właściciel |
| Pominięta kwalifikacja nazwy po `search_path = ''` | Błąd funkcji w czasie wykonania | `db lint` w jobie `baza`; pgTAP przez wszystkie gałęzie (pozycje, suche, braki, korekta ruchu); e2e F-21 (ADR-027 pkt 2) | worker T21, reviewer |
| Test dnia polskiego zależny od godziny przebiegu | Fałszywie zielony albo czerwony test | Para wierszy wokół północy dnia polskiego rozróżnia reguły o każdej godzinie; druga asercja ze strefą sesji `America/New_York` (ADR-027 pkt 6) | worker T21 |
| Zmiana zachowania logistyki: załadunek niepełny | Logistyk ładuje mniej niż brak | Zamierzone (odp. 3); odznaka i „Postęp kompletacji” pokazują brakujące kuwety (W-46/K6) | właściciel |
| Suma `katalog.sql` pilnuje mniej (bez treści jednego przeciążenia) | Niewykryta zmiana tej funkcji w przyszłości | Testy zachowania W-46/K1–K3, K5, K8; wyłączenie po nazwie i argumentach, nie po nazwie (W-48/K8) | worker T21, reviewer |
| Zmiana warunku pustej inwentaryzacji blokuje poprawny zapis | Kierownik nie zapisze inwentaryzacji z jednym smakiem | W-47/K3 (F-21/K1 bez zmian oczekiwań); W-47/K4 (diff tylko warunku) | worker T21 |
| Zdjęcie oznaczeń innych błędów | Utrata dowodów kolejnych napraw | W-48/K2; review diffu oznaczeń | worker T21, reviewer |
| Niestabilne e2e F-09/K3, F-15/K3 (backlog N6 #62) | Ponowny przebieg CI | Ponowny przebieg opisany w raporcie; stabilizacja w N10 | orkiestrator |

### Przewidywane ostrzeżenia advisors po zmianie

N9 nie dodaje tabel, polityk ani funkcji; nowa treść z `search_path = ''` nie dodaje wpisu
`function_search_path_mutable` (ścieżka jest ustawiona, jak dziś). Lista `detail` joba `baza` ma być
identyczna jak na `origin/main` (porównanie w raporcie, metoda T-37, T-43); każdy nowy wpis to błąd
zadania.

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego: scenariusze sprawdza CI na PR zadania T21 (joby `lint`,
`typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks`); właściciel odbiera na wynikach CI,
raporcie zadania i dokumentacji wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Ilość braku w zapotrzebowaniu (nowa baza) | Job `baza`: `rpc_pos_inventory.sql` — brak klasyka czekoladowego `shortage_qty` 2 bez `quantity`; pozycja `shortage_qty` 2 i `quantity` 5; pozycja tylko z `quantity` 3; braki 0 i 4; brak braków | Ilość 2; ilość 2; brak zapotrzebowania i `has_shortages` fałszywe; jedna pozycja z ilością 4; brak zapotrzebowania; `todo('B-121')` zdjęte | W-46/K1–K3, W-48/K1 | M12 |
| O-2 | Ilość przesyłana przez ekran (stara baza) | Job `test`: nowy test Vitest `useSubmitInventory` z atrapą `rpc` (B-121 w nazwie) | Każda pozycja `_shortages` ma `quantity` równe `shortage_qty`; pozostałe pola i argumenty bez zmian | W-46/K4, W-48/K7 | M12 |
| O-3 | Zastępowanie zapotrzebowania według dnia polskiego | Job `baza`: zapotrzebowania punktu z „wczoraj 23:30” i „dziś 00:30” czasu polskiego, inwentaryzacja z brakiem; powtórzenie ze strefą sesji `America/New_York` | „Dziś 00:30” `cancelled`, „wczoraj 23:30” `submitted`, jedno nowe otwarte dzisiejsze; wynik niezależny od strefy sesji | W-46/K5 | M12 |
| O-4 | Kompletacja od jednej kuwety, produkty suche informacyjnie | Job `e2e` (chromium, webkit): `F-16-logistyka-kompletacja.spec.ts` — zapotrzebowanie z brakiem kategorii 2 i produktu suchego 1, otwarcie okna, wybór jednej kuwety, załadunek | „0/2” przy kategorii, „Brakuje 1 szt. — produkt suchy, poza kompletacją z mroźni”, „0/2 szt.”, przycisk nieaktywny; po jednej kuwecie aktywny, „Towar skompletowany i załadowany”; F-16/K1–K4 zielone | W-46/K6 | M12 |
| O-5 | Inwentaryzacja w przeglądarce zapisuje ilość | Job `e2e`: `F-21-inwentaryzacja.spec.ts` — kierownik zapisuje inwentaryzację z brakiem (B-121 w nazwie) | Pozycja zapotrzebowania w bazie ma ilość równą brakowi z podglądu; F-21/K1, K2 zielone bez zmian oczekiwań | W-46/K7, W-46/K8 | M12 |
| O-6 | Pusta inwentaryzacja | Job `e2e`: F-21/K4 i F-21/K4 B-501 (smak usunięty, produkty suche z poprzedniej inwentaryzacji); F-21/K1 | „Pusta inwentaryzacja”, liczba inwentaryzacji bez zmian; bez `test.fail(true, "B-501")`; zapis z jednym smakiem jak dziś; diff `InventoryForm.tsx` tylko w warunku | W-47/K1–K4, W-48/K1 | M12 |
| O-7 | Migracja zgodna wstecz i katalog | Job `baza` (`supabase db reset` od zera, pgTAP, `db lint`, `db advisors`); `git diff origin/main -- supabase/ src/integrations/`; `katalog.sql` | Jeden nowy plik migracji z komentarzem cofnięcia; istniejące migracje, `functions/`, seed, `types.ts` bez zmian; suma bez jednego przeciążenia równa wartości z `origin/main`; zmieniony tylko wiersz `search_path` tego przeciążenia; uprawnienia i idempotencja zielone; advisors jak na `origin/main` | W-46/K8, W-48/K4, K5, K8 | M12 |
| O-8 | Regresja i granice N9 | `grep` oznaczeń w `tests/`, `e2e/`, `supabase/tests/`; pełny przebieg CI na PR T21; `rls_macierz.sql`; `git diff origin/main -- src/`; karty F-21, F-16; dokumentacja wydania N9 | Inne oznaczenia (B-114, B-301, B-320–B-322, B-340, B-401) bez zmian, testy N7 (W-41) i N8 (W-45) zielone; joby zielone, `lint:prog` w progu; macierz RLS bez zmian; diff `src/` tylko w trzech plikach; karty z „Było → ma być”; macierz zgodności opisana | W-48/K2, K3, K4, K6, K7 | M12 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M12 cyklu N9 (zadanie T21 i ewentualne QA kamienia).
- Zakres: W-46–W-48 w granicy ADR-005 i ADR-027. Zmiany wyłącznie w:
  - nowej migracji `supabase/migrations/<znacznik UTC>_n9_inwentaryzacja.sql` (tylko `create or
    replace` sześcioargumentowej `submit_pos_inventory_v2`, ADR-027 pkt 1–2, komentarz cofnięcia);
  - `src/hooks/usePOSInventory.ts` (`useSubmitInventory`: tylko pole `quantity` w `_shortages`);
  - `src/components/logistics/POSOrderResolver.tsx` (warunek przycisku, licznik bez produktów suchych,
    informacja o produktach suchych z nazwą z `useDryProducts`, ADR-027 pkt 4);
  - `src/components/pos/InventoryForm.tsx` (tylko warunek pustej inwentaryzacji);
  - `supabase/tests/rpc_pos_inventory.sql` (zdjęcie `todo('B-121')`, nowe przypadki W-46/K1–K3, K5;
    istniejące testy bez zmiany oczekiwań; `plan(N)` według liczby testów);
  - `supabase/tests/katalog.sql` (tylko warunek wyłączenia jednego przeciążenia i wartość sumy z
    komentarzem oraz wiersz `search_path` tego przeciążenia, ADR-027 pkt 7);
  - testach jednostkowych: nowy `tests/jednostkowe/inwentaryzacja-ilosc.test.ts`;
    `tests/jednostkowe/pomocnicze/atrapa-supabase.ts` tylko gdy potrzebne (rozszerzenie bez zmiany
    zachowania istniejących testów);
  - e2e: `e2e/pos-b2b/F-21-inwentaryzacja.spec.ts` (zdjęcie `test.fail(true, "B-501")`, nowy test
    W-46/K7), `e2e/operacje/F-16-logistyka-kompletacja.spec.ts` (nowy test W-46/K6; istniejące bez
    zmiany oczekiwań), `e2e/fikstury/dane-operacje.ts` (typ braku `dry` w `zapotrzebowanie` i
    ewentualnie produkt suchy) i `e2e/fikstury/dane-pos-b2b.ts` (odczyt pozycji zapotrzebowania punktu);
  - kartach `docs/00-analiza/funkcje/F-21.md` i `F-16.md` („Było → ma być”);
  - dokumentacji wydania N9 (`docs/wydanie/techniczna/wydanie-N9.md`, `docs/wydanie/produktowa/N9.md`)
    i raporcie zadania `docs/07-realizacja/T-NR.md`.
  Zdejmowane oznaczenia: tylko B-121 (`todo('B-121', 1)` w `rpc_pos_inventory.sql`) i B-501
  (`test.fail(true, "B-501")` w `F-21-inwentaryzacja.spec.ts`); numery zostają w nazwach testów. Bez
  zmian istniejących migracji, `supabase/functions/`, `supabase/seed.sql`, `supabase/config.toml`,
  `supabase/tests/rls_macierz.sql`, `tests/integracja/`, `src/integrations/supabase/types.ts`,
  `src/hooks/useDryStorage.ts`, `src/hooks/useLogistics.ts`, `e2e/fikstury/dane-admin.ts`,
  `e2e/fikstury/konta.ts`, `playwright.config.ts`, `package.json` i lockfile'a. Dostępy: lokalny
  Supabase (`shctl db`) i runnery GitHuba (CI z lokalnym Supabase w Dockerze). Płatne usługi: tylko
  minuty GitHub Actions z limitu konta.
- Inne pliki `src/`, inne testy, polityki, funkcje bazy i zależności: zmiana nie jest potrzebna i nie
  jest objęta zakresem. Gdyby czerwony test pokazał, że naprawa wymaga zmiany innego pliku, worker
  eskaluje zamiast poszerzać zakres.
- Do kiedy: do odbioru zlecenia N9 przez właściciela.
- Wymaga nowej decyzji właściciela: jakikolwiek dostęp do bazy w chmurze i zmiana jej haseł;
  zastosowanie migracji poza lokalną bazą i CI; korekta dawnych zapotrzebowań; sprawdzanie pustej
  inwentaryzacji w bazie; inwentaryzacja punktu bez lodów; zmiana wersji pięcioargumentowej albo v1;
  publikacja albo zmiany w Lovable; zmiana innych plików `src/`, seeda, zależności; nowe teksty poza
  informacją o produktach suchych; naprawy innych `B-NNN` (N10, N11).

## Gotowość środowiska

`shctl doctor --json` o 2026-12-06T21:29Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 47 GB, `porty.md` jest. Uwagi bez wpływu na plan: kopia Obsidian `lodovato`
różni się od origin, repo `sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e działają
tylko w CI (jak w N1–N8); zmiana `supabase/`, `src/` i `e2e/` uruchamia joby `baza`, `integracja` i
`e2e`.

## Pytania do właściciela

Brak: decyzje planu wynikają z odpowiedzi 1–7 i założeń 8–12 specyfikacji. Dwie decyzje planu do
wglądu przy akceptacji (ADR-027): `search_path = ''` w przepisanej funkcji (zgodnie z N4/N7) i
brzmienie informacji o produktach suchych „Brakuje N szt. — produkt suchy, poza kompletacją z mroźni”.

## Następny krok

Właściciel akceptuje plan (ADR-027: jedna migracja zgodna wstecz z ilością z `shortage_qty`, dniem
polskim i pustym `search_path`, ilość przesyłana przez ekran, kompletacja od jednej kuwety z produktami
suchymi informacyjnie, macierz zgodności; jedno zadanie T21 w kamieniu M12) wiadomością do
orkiestratora „akceptuję plan N9”.
