# Specyfikacja: N8 Data „dziś” i data dostawy w strefie Europe/Warsaw

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-06T15:54Z.

## Cel i kontekst

Problem: aplikacja liczy „dziś” według czasu UTC, a działa w Polsce. Od północy do 1:00 zimą i do
2:00 latem listy „na dziś” pokazują poprzedni dzień (dzisiejsza produkcja, „Moja Trasa” kierowcy,
punkty trasy logistyka), a nowe punkty trasy z wydania i przypisania dostają wczorajszą datę, więc
kierowca ich nie widzi (B-602). Data dostawy zamówienia hurtowego zapisuje się dzień wcześniej niż
wybrana w kalendarzu, o każdej porze, także zamówienie „na dziś” (B-603).

Stan obecny: `docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (wiersze B-602, B-603 i wiersz 8
„Kolejności napraw”: „jedna funkcja daty lokalnej”),
`docs/cykle/M1/wydanie/techniczna/weryfikacja-kodu-M1.md` (wiersze B-602, B-603 z plikami i liniami;
W-T52), karty `docs/00-analiza/funkcje/F-14.md`, `F-15.md`, `F-16.md`, `F-17.md`, `F-18.md`,
`F-25.md`. Poprzedni cykl: `docs/cykle/M8-n7-operacje-wieloetapowe/` (W-34–W-41, ADR-022–ADR-024;
funkcje bazy `wydaj_z_mrozni`, `przypisz_trase` przyjmują datę punktu z ekranu; numer partii z dniem
Europe/Warsaw). Testy dokumentujące błędy: `tests/jednostkowe/dzis-utc.test.ts` (4 × `test.fails`
B-602), `tests/jednostkowe/data-dostawy-b2b.test.ts` (1 × `test.fails` B-603); decyzje T-9 w
`docs/decyzje.md` („poprawne dziś” = Europe/Warsaw).

Gdzie liczy się data „dziś” (kod po N7, `origin/main`):

| Miejsce | Ekran | Dziś | Ocena |
|---|---|---|---|
| `useTodayBatches` (`src/hooks/useBatches.ts:28-33`) | „Dzisiejsza produkcja” (F-14) | `toISOString` → UTC, zakres `T00:00:00`–`T23:59:59` bez strefy | błąd B-602 (W-42) |
| `useDriverDeliveries` (`src/hooks/useDeliveries.ts:13-19`) | „Moja Trasa” (F-18) | UTC | błąd B-602 (W-42) |
| `useLogisticsDeliveries` (`src/hooks/useLogistics.ts:333-339`) | auto logistyka (F-17) | UTC | błąd B-602 (W-42) |
| `useTransferOut` (`src/hooks/useInventory.ts:92`, zapas `:164`) | „Wydanie towaru” (F-15) | UTC → `wydaj_z_mrozni(_delivery_date)` i zapis zapasowy | błąd B-602 (W-43) |
| `useAssignToDriver` (`src/hooks/useLogistics.ts:641`, zapas `:727`) | „Przypisz do kierowcy” (F-16) | UTC → `przypisz_trase(_delivery_date)` i zapis zapasowy | błąd B-602 (W-43) |
| `DemandView.tsx:159` | brak (plik nieimportowany) | UTC, INSERT wprost | martwy kod (W-43, pytanie 5) |
| `useSubmitB2BOrder` (`src/hooks/useB2B.ts:279`) | koszyk klienta hurtowego (F-25) | `toISOString` daty kalendarza → dzień wcześniej | błąd B-603 (W-44) |
| `private.nastepny_numer_partii` (`supabase/migrations/20261206122713_n7_partie.sql:46`) | numer partii (N7, ADR-023) | `(now() at time zone 'Europe/Warsaw')::date` | **poprawne, bez zmian**; test strefy sesji `supabase/tests/n7_partie.sql:321-331` |
| `wydaj_z_mrozni`, `przypisz_trase` (`supabase/migrations/20261206133239_n7_wydanie_i_trasy.sql:122,360`) | — | datę dostaje z ekranu, sama nie liczy | **bez zmian**: naprawa daty w hooku obejmuje funkcję i zapis zapasowy |
| Pomocnicze funkcje testów N7 (`e2e/operacje/F-14-produkcja.spec.ts:22-24`, `tests/integracja/numer-partii-wspolbieznosc.test.ts:36-38`) | — | `Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' })` | **poprawne**; wzorzec dla funkcji ekranu |
| `delivery_points.delivery_date DEFAULT CURRENT_DATE` (`supabase/migrations/20260206140828_…:101`) | — | UTC, ale aplikacja zawsze podaje datę | bez zmian (nieużywane) |
| Seed i fikstury e2e (`supabase/seed.sql:22, 231-239, 345-353`; `e2e/fikstury/dane-operacje.ts:40`, `dane-pos-b2b.ts:31`; `e2e/operacje/F-18-kierowca-trasa.spec.ts:80`) | — | „dziś” UTC „jak w aplikacji” | do zmiany razem z ekranem (W-45), inaczej e2e między 22:00 a 24:00 UTC czerwienieje |
| `AdminPOSOverview.tsx:48`, `CartDrawer.tsx:158`, `ProductionModal.tsx:79`, `DriverDashboard.tsx:101`, `useB2B.ts:60-70, 159` | filtr „dziś”, najwcześniejsza data kalendarza, nagłówki, okresy raportu klienta | czas urządzenia | poza zakresem (pytanie 7): w Polsce ten sam dzień; nie B-602 |

Rezultat: listy „dziś” i data nowego punktu trasy liczone jedną funkcją według czasu polskiego (W-42,
W-43); data dostawy zamówienia hurtowego równa dniowi wybranemu w kalendarzu (W-44); testy B-602 i
B-603 jako zwykłe testy regresji, dane testowe niezależne od godziny przebiegu CI (W-45). Baza bez
zmian (pytanie 3).

Ustalenia wejściowe (`docs/decyzje.md`): stara baza w chmurze bez zmian, repo publiczne, bez
publikacji w Lovable (2026-12-05); „poprawne dziś” w testach to Europe/Warsaw (T-9, 2026-12-04); data
„dziś” punktu trasy w funkcjach N7 z ekranu, polska strefa w N8 (T-68, 2026-12-06); numer partii z
dniem Europe/Warsaw (akceptacja specyfikacji N7, ADR-023).

### Numeracja wymagań

Wymagania N8 zaczynają się od W-42: W-41 to wymaganie testowe N7 (bez karty, kryteria `W-41/K1..K10`
w zamkniętych zadaniach), a kryteria `W-NN/Kn` w zamkniętych issue zostają.

### Przegląd backlogu i rejestru (pozycje odesłane do N8)

| Źródło | Pozycja | Decyzja |
|---|---|---|
| Raport M1, wiersz 8 | B-602, B-603 | Włączone: W-42, W-43 (B-602), W-44 (B-603), W-45 (testy) |
| `decyzje.md` T-68 (2026-12-06), wydanie N7 „Znany stan” | Data „dziś” punktu trasy z ekranu (`toISOString`), polska strefa w N8 | Włączone: W-43 (hooki wołające `wydaj_z_mrozni` i `przypisz_trase` oraz ich zapis zapasowy) |
| Plany i specyfikacje N5–N7 („Poza zakresem”: data „dziś” w czasie polskim, B-602) | Ta sama pozycja | Włączone: W-42, W-43 |
| `decyzje.md` T-9 (2026-12-04) | Strefa „poprawnego dziś” w testach = Europe/Warsaw; test B-603 ustawia strefę procesu | Włączone jako reguła: W-42 R1, W-45 |
| `weryfikacja-kodu-M1.md` B-603 | Walidacja daty w `submit_b2b_order` (propozycja naprawy z M1) | Wyłączone do decyzji: pytanie 3 (zmiana bazy psułaby starszy ekran na nowej bazie) |
| `backlog-drobne.md` T-9 | `src/types/production.ts` z kodem demonstracyjnym | Wyłączone: zamknięte w N7 (W-34 Z4); do zamknięcia przez orkiestratora |
| `backlog-drobne.md` T-13 | „DOJRZEWANIE” bez progu 18 h w „Dzisiejszej produkcji” | Wyłączone: ten sam ekran co W-42, ale to reguła dojrzewania, a nie data (N10) |
| `backlog-drobne.md` N6 #62, orkiestrator 2026-12-05 | Niestabilne e2e F-09/K3, F-15/K3 | Wyłączone: N10 (B-322) albo stabilizacja przy zmianie testów; W-45/K6 wymaga zielonego e2e, ewentualny ponowny przebieg opisany w raporcie |
| `backlog-drobne.md` T-7, T-9, T-11, T-13, T-14, T-31, T-37 | Brak `tsconfig` dla `tests/` i `e2e/` | Wyłączone: zmiana konfiguracji wspólnej, poza tematem dat |
| Pozostałe otwarte pozycje `backlog-drobne.md` | Bez związku z datą lokalną (uprawnienia, alerty, dostępność, lint, advisors) | Wyłączone: nie dotyczą N8 |

`backlog-drobne.md` nie ma innych wpisów z odesłaniem do N8 (`grep N8` znajduje tylko wpisy w
`decyzje.md` i archiwach cykli wymienione wyżej).

## Ograniczenia (decyzje właściciela, obowiązujące)

- Produkcja zostaje w Lovable; agent nie edytuje ani nie publikuje w Lovable.
- Stara baza Supabase w chmurze bez zmian; migracje (jeśli pytanie 3 da „tak”) tylko lokalnie i w CI.
- ADR-005 (wyjątek od Zasady M1 dla zakresu autoryzacji planu), ADR-022–ADR-024 (funkcje bazy N7 i
  zapis zapasowy) obowiązują.
- Zmiana ekranu musi działać na starej i nowej bazie (macierz zgodności w „Ryzykach”).
- Odbiór bez ręcznych scenariuszy: scenariusze odbioru N8 są weryfikowane w CI.
- Repo publiczne: w dokumentach i testach żadnych haseł, PIN-ów, e-maili kont testowych, sekretów ani
  danych osobowych.

## Użytkownicy

| Grupa | Potrzeba | Dostęp po zmianie |
|---|---|---|
| Produkcja | „Dzisiejsza produkcja” z właściwego dnia | Jak dziś; dzień polski (W-42) |
| Kierowca | „Moja Trasa” z punktami na dziś | Jak dziś; dzień polski, punkty z nocnych wydań widoczne (W-42, W-43) |
| Logistyka | Punkty trasy auta, przypisanie trasy | Jak dziś; dzień polski (W-42, W-43) |
| Magazyn | Wydanie towaru z mroźni | Jak dziś; punkt trasy z dniem polskim (W-43) |
| Klient hurtowy | Zamówienie z wybraną datą dostawy | Jak dziś; zapisuje się wybrany dzień (W-44) |
| Administrator, Prezes, kierownik punktu | Podgląd zamówień i dostaw | Jak dziś; widzą poprawne daty nowych zapisów |
| Konto bez roli, osoba niezalogowana | Ekran oczekiwania, logowanie | Jak po N4, bez zmian |

## Zakres

W zakresie:

- jedna funkcja daty lokalnej na ekranie: „dziś” i zakres dnia w Europe/Warsaw, bez nowej zależności
  (W-42 Z6);
- listy „dziś”: dzisiejsza produkcja, „Moja Trasa”, punkty trasy logistyka (W-42, B-602 odczyt);
- data nowego punktu trasy przy wydaniu z mroźni i przypisaniu trasy, w wywołaniu funkcji bazy i w
  zapisie zapasowym (W-43, B-602 zapis, T-68);
- data dostawy zamówienia hurtowego równa dniowi z kalendarza (W-44, B-603);
- testy B-602 i B-603 z oczekiwanej porażki na zwykłe testy, nowe testy funkcji daty (lato, zima,
  zmiana czasu, strefa procesu), seed i fikstury e2e z dniem polskim, e2e daty dostawy w przeglądarce
  ze strefą polską (W-45);
- „Było → ma być” w kartach stanu obecnego F-14, F-15, F-16, F-17, F-18, F-25.

Pliki `src/` do zmiany (pytanie 1; inne pliki tylko po eskalacji):

| Plik | Wymaganie | Zmiana |
|---|---|---|
| nowy `src/lib/dataLokalna.ts` (nazwa według planu) | W-42–W-44 | funkcja „dziś w Europe/Warsaw” (`RRRR-MM-DD`) i zakres dnia jako chwile z przesunięciem strefy; ewentualnie data kalendarza z części lokalnych |
| `src/hooks/useBatches.ts` | W-42 | `useTodayBatches`: zakres dnia z funkcji (`gte` północ, `lt` następna północ) |
| `src/hooks/useDeliveries.ts` | W-42 | `useDriverDeliveries`: filtr `delivery_date` z funkcji |
| `src/hooks/useLogistics.ts` | W-42, W-43 | `useLogisticsDeliveries` (filtr) i `useAssignToDriver` (`_delivery_date` i zapis zapasowy) |
| `src/hooks/useInventory.ts` | W-43 | `useTransferOut`: `_delivery_date` i zapis zapasowy |
| `src/hooks/useB2B.ts` | W-44 | `useSubmitB2BOrder`: `_delivery_date` z części lokalnych daty kalendarza |
| `src/components/warehouse/DemandView.tsx` | W-43 | usunięcie nieimportowanego pliku (pytanie 5) albo bez zmian |

Poza `src/`: `supabase/seed.sql` (tylko wyrażenia „dziś” w Europe/Warsaw, bez zmiany danych),
testy (`tests/jednostkowe/`, `e2e/fikstury/`, `e2e/` według planu). Bez migracji, funkcji serwerowych
i `src/integrations/supabase/types.ts`.

Poza zakresem:

- walidacja daty dostawy w bazie (pytanie 3) i każda zmiana bazy;
- poprawianie dat już zapisanych (pytanie 4);
- wczorajsze niedokończone punkty trasy na liście po północy (pytanie 6);
- miejsca z datą według zegara urządzenia: filtr „dziś” w przeglądzie punktów, najwcześniejsza data
  kalendarza, nagłówki, okresy raportów klienta hurtowego, wyświetlanie dat zamówień (pytanie 7);
- numer zapasowy partii `LOD-rok-…` na starej bazie (rok z zegara urządzenia; numer z bazy od N7);
- reguła dojrzewania 18 h w „Dzisiejszej produkcji” (T-13, N10);
- nowe teksty i wygląd ekranów; stosowanie czegokolwiek w starej bazie w chmurze, publikacja w Lovable.

## Wymagania

### W-42: Listy „dziś” pokazują dzień według czasu polskiego (musi)

Jako produkcja, kierowca albo logistyk chcę widzieć na listach „na dziś” partie i punkty z dzisiejszego
dnia w Polsce, aby po północy nie pracować na wczorajszej liście.

- Given chwila 00:30 czasu polskiego latem, when lista dzisiejszej produkcji, then partia z 14:00
  poprzedniego dnia nie jest na liście, a partia z 00:30 jest (B-602).
- Given chwila 00:30 czasu polskiego, when „Moja Trasa” i punkty auta logistyka, then pokazują punkty
  z datą nowego dnia (B-602).

### W-43: Nowy punkt trasy dostaje datę dnia według czasu polskiego (musi)

Jako magazyn albo logistyk chcę, żeby punkt trasy z wydania i przypisania miał dzisiejszą datę w
Polsce, aby kierowca widział go w „Mojej Trasie” także w nocy.

- Given chwila 00:30 czasu polskiego, when wydanie z mroźni albo przypisanie trasy, then punkt trasy ma
  datę nowego dnia, na nowej bazie i w zapisie zapasowym na starej (B-602).

### W-44: Zamówienie hurtowe zapisuje datę dostawy wybraną w kalendarzu (musi)

Jako klient hurtowy chcę, żeby zamówienie miało dokładnie ten dzień dostawy, który wybrałem, aby
logistyka dowiozła je we właściwym dniu.

- Given klient w Polsce wybiera 3 lipca, when składa zamówienie, then zamówienie ma datę dostawy 3
  lipca (B-603).

### W-45: Testy N8 jako zwykłe testy regresji, dane testowe z dniem polskim (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby testy B-602 i B-603 były zwykłymi zielonymi testami, a testy nie zależały od
godziny przebiegu CI, aby powrót błędu czerwienił CI, a poprawny kod nie czerwienił go w nocy.

- W-45/K1: Given `tests/jednostkowe/dzis-utc.test.ts` i `tests/jednostkowe/data-dostawy-b2b.test.ts`,
  when zmiana jest gotowa, then testy B-602 (4) i B-603 (1) nie mają `test.fails` i są zielone (nazwa
  pliku `dzis-utc` może zostać albo zmienić się według planu; numery B-602, B-603 zostają w nazwach
  testów).
- W-45/K2: Given nowa funkcja daty lokalnej, when testy jednostkowe, then pokrywają lato (UTC+2), zimę
  (UTC+1), oba dni zmiany czasu 2026 (29 marca, 25 października), ostatnią chwilę dnia i proces w
  strefie innej niż polska (W-42/K4, K5).
- W-45/K3: Given `supabase/seed.sql`, when zmiana jest gotowa, then wyrażenia „dziś” w danych dnia
  (`current_date` w `b2b_orders.delivery_date` i `delivery_points.delivery_date`) liczą dzień w
  Europe/Warsaw (np. `(now() at time zone 'Europe/Warsaw')::date`), komentarz w linii 22 opisuje nową
  regułę, a reszta seeda (konta, identyfikatory, ilości) jest bez zmian (`git diff` w raporcie).
- W-45/K4: Given fikstury e2e (`dzisUtc` w `e2e/fikstury/dane-operacje.ts` i `dane-pos-b2b.ts`,
  „jutro” w `e2e/operacje/F-18-kierowca-trasa.spec.ts:80`, daty w `e2e/fikstury/dane-admin.ts` według
  planu), when zmiana jest gotowa, then liczą dzień jedną funkcją w Europe/Warsaw, a e2e F-14, F-15,
  F-16, F-17, F-18, F-25 przechodzą też w przebiegu z zegarem ustawionym między 22:00 a 24:00 UTC (np.
  `page.clock` Playwrighta albo test fikstury z podaną chwilą; sposób w planie).
- W-45/K5: Given oznaczenia innych błędów (np. B-114, B-121, B-301, B-320–B-322, B-340, B-401,
  B-501), when zmiana jest gotowa, then zostają bez zmian względem `origin/main`; testy N7 (W-41) i
  B-609 zielone.
- W-45/K6: Given pełny przebieg CI na PR, when joby `lint`, `typecheck`, `test`, `baza`, `integracja`,
  `e2e` (chromium, webkit), `gitleaks` się kończą, then wszystkie są zielone, `lint:prog` nie
  przekracza progu, `katalog.sql` i `rls_macierz.sql` bez zmian, a `db advisors` bez nowych ostrzeżeń
  (zmienia się tylko seed).
- W-45/K7: Given `git diff origin/main`, when zmiana jest gotowa, then w `src/` zmieniają się tylko
  pliki z tabeli „Pliki `src/` do zmiany”, w `supabase/` tylko `seed.sql` (i migracja wyłącznie przy
  odpowiedzi „tak” na pytanie 3), a `supabase/functions/` i istniejące migracje bez zmian.
- W-45/K8: Given karty stanu obecnego F-14, F-15, F-16, F-17, F-18, F-25, when zmiana jest gotowa,
  then mają wypełnione „Było → ma być” z kryteriami W-42–W-44.
- W-45/K9: Given macierz zgodności z „Ryzyk”, when zmiana jest gotowa, then dokumentacja wydania N8
  opisuje ją, a wiersz „nowy ekran / stara baza” ma dowód: testy jednostkowe zapisu zapasowego z datą
  polską (W-43/K1, K2).

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-42 | `funkcje/W-42.md` | pelna (trzy panele trzech ról, granica dnia, zmiana czasu) | brak designu; „Dzisiejsza produkcja” (F-14), auto logistyka (F-17), „Moja Trasa” (F-18) bez zmian |
| W-43 | `funkcje/W-43.md` | skrocona (jedna wartość w dwóch zapisach) | brak designu; „Wydanie towaru” (F-15), „Przypisz do kierowcy” (F-16) bez zmian |
| W-44 | `funkcje/W-44.md` | skrocona (jedna wartość w jednym zapisie) | brak designu; koszyk klienta hurtowego (F-25) bez zmian |
| W-45 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana w kilku plikach `src/`, seedzie,
testach i kartach stanu obecnego.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | Vitest jednostkowy (job `test`: funkcja daty, hooki z `vi.setSystemTime` i strefą procesu); e2e Playwright (job `e2e`, chromium i webkit): F-14, F-15, F-16, F-17, F-18, F-25, w tym przeglądarka ze strefą Europe/Warsaw; pgTAP i integracja (joby `baza`, `integracja`) jako regresja po zmianie seeda |
| Dodatkowe punkty DoD | Brak `test.fails` z B-602 i B-603; dane testowe niezależne od godziny przebiegu; `src/` tylko w plikach z tabeli; bez migracji (chyba że pytanie 3 „tak”) |
| Ograniczenia runnera | Lokalnie lint, typy, testy jednostkowe, build i `shctl db test` poza sandboxem; integracja i e2e tylko w CI; runner CI działa w UTC, więc błąd strefy widać tylko w testach z jawną strefą albo zegarem |
| Kroki ręczne właściciela | Odpowiedź na paczkę pytań, checkpoint specyfikacji i planu, odbiór w CI; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Bez zmian: kontrakt z `AGENTS.md`. Jedna funkcja ekranu oparta na `Intl.DateTimeFormat` ze strefą `Europe/Warsaw` (dzień `RRRR-MM-DD`) i przesunięciu strefy dla zakresu dnia; data kalendarza przez `format` z `date-fns` (już w zależnościach). Baza bez zmian: ekran podaje datę funkcjom N7 jak dziś | Bez nowej zależności i zmiany lockfile'a; ten sam wzorzec co pomocnicze funkcje testów N7; jedna ścieżka dla nowej i starej bazy, bo baza nic nie liczy |
| Alternatywa | `date-fns-tz` (albo `@date-fns/tz`) na ekranie; albo „dziś” liczone w bazie (domyślna data w funkcjach N7, widok albo funkcja „dziś” dla list) | Biblioteka to nowa zależność i zmiana lockfile'a dla dwóch prostych obliczeń. Liczenie w bazie wymaga migracji, a stara baza w chmurze jej nie dostanie, więc ekran i tak potrzebowałby zapasu; wybór dla zlecenia nowej bazy produkcyjnej |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002).

## Design

Nie dotyczy: zmiana nie zmienia wyglądu ani tekstów ekranów. Widoczny skutek to właściwy dzień na
listach i w datach od północy do 1:00/2:00 czasu polskiego oraz właściwa data dostawy zamówień
hurtowych; właściciel nic nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Odpowiedź na paczkę 7 pytań (niżej), checkpoint specyfikacji i planu; odbiór na podstawie CI.
- Nic w panelu Supabase ani w Lovable. Zmiany ekranu N8 trafią do Lovable przez synchronizację;
  publikacja tylko decyzją właściciela. Po publikacji ekran działa na starej bazie bez zmian w bazie.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | nie | Bez zmian polityk, funkcji i grantów; zmieniają się tylko wartości dat wysyłane przez ekran |
| Płatności | nie | — |
| Dane osobowe | nie | Bez nowych danych; daty dostaw i produkcji nie są danymi osobowymi |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | do ustalenia | Minimum M. ADR w 04-plan: data lokalna Europe/Warsaw na ekranie i zgodność „stary/nowy ekran × stara/nowa baza”. Wiadomo: proponowany zakres (pytanie 3 „nie”) nie ma migracji; funkcje N7 przyjmują datę z ekranu, numer partii już liczy dzień polski w bazie; seed zmienia się tylko lokalnie i w CI. Macierz: stary ekran / stara baza — jak dziś (B-602, B-603 otwarte do publikacji); stary ekran / nowa baza — jak dziś, bo baza bez zmian; nowy ekran / stara baza — naprawa działa, bo nie wymaga nic od bazy (zapis zapasowy N7 też dostaje datę polską); nowy ekran / nowa baza — naprawa działa. Plan rozstrzyga: funkcja (`Intl` czy biblioteka), zakres dnia przy zmianie czasu, sposób testu e2e w nocnym oknie UTC, a przy pytaniu 3 „tak” walidację w `submit_b2b_order` zgodną wstecz (tolerancja dla starego ekranu, który wysyła dzień wcześniej) |
| Upload plików, integracje zewnętrzne | nie | Geokodowanie przy przypisaniu trasy bez zmian |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy |

Ryzyko przyjęte przez właściciela (ograniczenia wyżej): do publikacji w Lovable produkcja działa ze
starym ekranem, więc B-602 i B-603 zostają tam otwarte; dawne zapisy mają daty jak dziś (pytanie 4).

Ryzyko testów: CI działa w UTC, więc po naprawie seed i fikstury liczące „dziś” w UTC rozjechałyby się
z ekranem w przebiegu między 22:00 a 24:00 UTC (np. przebieg nocny albo ponowny). Dowód: W-45/K3, K4.

Ryzyko zmiany czasu: zakres dnia liczony jako „data + stałe przesunięcie” byłby o godzinę błędny w
dniach zmiany czasu. Dowód: W-42/K4.

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 1 (funkcja daty, pięć hooków, usunięcie martwego pliku, testy, seed i fikstury); plan może wydzielić drugie zadanie na seed i e2e |
| Czas kalendarzowy | 1 dzień roboczy z review i CI |
| Czas właściciela | ok. 15 min (paczka 7 pytań, checkpoint specyfikacji i planu, odbiór na podstawie CI) |

## Tryb procesu

Tryb M (zlecono 2026-12-06T15:54Z): zmiana dotyczy dat w sześciu miejscach ekranu pięciu ról (trzy listy,
trzy zapisy) i danych testowych całego e2e, a obszar „migracje bazy produkcyjnej” jest do ustalenia (pytanie 3),
więc proces wymaga trybu M; przy odpowiedzi „nie” na pytanie 3 zakres mieści się w jednym zadaniu.

## Pytania do właściciela (paczka 1)

| Nr | Karta | Pytanie | Proponowana odpowiedź | Skutek wyboru |
|---|---|---|---|---|
| 1 | W-42, W-43, W-44 | Naprawa wymaga zmiany plików ekranu. Czy zgadzasz się na listę z tabeli „Pliki `src/` do zmiany” | Tak: nowy plik z funkcją daty, hooki partii, dostaw kierowcy, logistyki, wydania z mroźni i zamówień hurtowych, oraz usunięcie nieużywanego ekranu zapotrzebowań (pytanie 5); bez zmian bazy, funkcji serwerowych i typów | Naprawa działa na starej i nowej bazie od razu po publikacji; bez zgody nie da się naprawić ani B-602, ani B-603 |
| 2 | W-42, W-43 | Według jakiego czasu liczymy „dziś”: zawsze polskiego czy ustawionego w telefonie | Zawsze polskiego, przez cały rok, niezależnie od ustawień urządzenia | Kierowca z telefonem ustawionym na inną strefę widzi tę samą trasę co reszta; zgodne z dniem w numerze partii z N7 |
| 3 | W-44 | Czy baza ma dodatkowo odrzucać zamówienie hurtowe z datą dostawy z przeszłości (propozycja z raportu M1) | Nie w tym zleceniu: kalendarz dalej blokuje dni z przeszłości; walidacja w bazie w zleceniu nowej bazy produkcyjnej | Bez migracji i bez ryzyka, że starszy ekran (który wysyła dzień wcześniej) dostanie odmowę zamówienia „na dziś”; „tak” oznacza migrację z tolerancją jednego dnia i dodatkowe testy |
| 4 | W-43, W-44 | Czy poprawiamy daty zapisane wcześniej z błędem (zamówienia hurtowe dzień za wcześnie, nocne punkty trasy z wczorajszą datą) | Nie: nie da się odróżnić błędnych zapisów od celowych, a stara baza zostaje bez zmian | Dawne zamówienia i punkty zachowują daty; poprawne są zapisy od publikacji naprawy |
| 5 | W-43 | Nieużywany, stary ekran zapotrzebowań magazynu też zapisuje datę według Greenwich. Usunąć go czy zostawić | Usunąć plik: nikt go nie otwiera, a to ostatnie miejsce z błędną datą | Mniej martwego kodu; bez usunięcia błąd zostaje w kodzie, choć nie działa |
| 6 | W-42 | Po północy „Moja Trasa” pokazuje tylko punkty z nowego dnia; niedokończone wczoraj punkty znikają z listy (jak dziś o 1:00/2:00). Zmieniamy to | Nie w tym zleceniu: lista pokazuje punkty z dzisiejszą datą, jak dziś; pokazywanie niedokończonych punktów to osobna zmiana zasad trasy | Zakres zostaje naprawą daty; kierowca pracujący po północy nadal nie widzi wczorajszych punktów, ale moment zmiany dnia jest właściwy |
| 7 | W-42, W-44 | Kilka miejsc liczy dzień według zegara urządzenia (filtr „dziś” w przeglądzie punktów, najwcześniejsza data kalendarza, nagłówki z datą, okresy raportów klienta). Przenosimy je na czas polski | Nie: w Polsce dają ten sam dzień, a zmiana dotyka kolejnych ekranów; wracamy do nich, jeśli aplikacja będzie używana poza Polską | Mniej zmienianych plików; urządzenie ustawione na inną strefę może w tych miejscach pokazać inny dzień |

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (pytanie, zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-42 (Z1), W-43 (Z1), W-44 (Z1) | Lista plików `src/` | Tak, pliki z tabeli „Pliki `src/` do zmiany” | pytanie 1 |
| 2 | W-42 (Z2), W-43 (Z2) | Strefa „dziś” | Zawsze Europe/Warsaw, niezależnie od urządzenia | pytanie 2 |
| 3 | W-44 (Z2) | Walidacja daty dostawy w bazie | Nie w N8; bez migracji | pytanie 3 |
| 4 | W-44 (Z4); W-42, W-43 („Poza zakresem”) | Poprawianie dawnych dat | Nie | pytanie 4 |
| 5 | W-43 (Z4) | Martwy `DemandView.tsx` | Usunąć | pytanie 5 |
| 6 | W-42 (Z3) | Wczorajsze niedokończone punkty po północy | Bez zmian | pytanie 6 |
| 7 | W-42 (Z4) | Miejsca z czasem urządzenia | Bez zmian | pytanie 7 |
| 8 | W-42 (Z5) | Granica dnia | Od północy do następnej północy czasu polskiego, koniec wyłącznie (bez luki po 23:59:59) | zdecyduj sam |
| 9 | W-42 (Z6) | Nowa biblioteka dat | Nie; `Intl.DateTimeFormat` ze strefą | zdecyduj sam |
| 10 | W-43 (Z3) | Kto liczy datę punktu trasy | Ekran; funkcje N7 bez zmian sygnatur | zdecyduj sam |
| 11 | W-44 (Z3) | Data kalendarza | Dzień kliknięty (części lokalne daty), bez przeliczania stref | zdecyduj sam |
| 12 | specyfikacja | Seed i fikstury e2e | „Dziś” w Europe/Warsaw, reszta seeda bez zmian | luka bez pytania |
| 13 | specyfikacja | Pozycje backlogu i rejestru odesłane do N8 | Według tabeli „Przegląd backlogu i rejestru” | luka bez pytania |
| 14 | specyfikacja | Numer pierwszej karty N8 | W-42, bo W-41 jest wymaganiem testowym N7 | luka bez pytania |
| 15 | specyfikacja | Numer partii i funkcje bazy N7 | Bez zmian: numer partii już liczy dzień polski w bazie, funkcje wydania i trasy dostają datę z ekranu | luka bez pytania |
