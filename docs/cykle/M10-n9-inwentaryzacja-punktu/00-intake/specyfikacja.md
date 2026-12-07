# Specyfikacja: N9 Inwentaryzacja punktu

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-06T21:06Z.

## Cel i kontekst

Problem: po inwentaryzacji punktu aplikacja zakłada zapotrzebowanie dla logistyki, ale każda jego
pozycja ma ilość 0, choć kierownik widzi prawdziwe braki (B-121). Logistyk nie wie, ile kuwet
zawieźć, a okno kompletacji od razu pokazuje komplet. Dodatkowo formularz inwentaryzacji bez
żadnego smaku zapisuje się, gdy ma produkty suche z poprzedniej inwentaryzacji (B-501), wbrew
kryterium karty F-21/K4: powstaje inwentaryzacja bez lodów i zapotrzebowanie na wszystkie klasyki i
kategorie.

Stan obecny: `docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (wiersze B-121, B-501 i wiersz 9
„Kolejności napraw”), opisy w `docs/07-realizacja/T-10.md` (B-121) i `T-14.md` (B-501), karty
`docs/00-analiza/funkcje/F-21.md` (inwentaryzacja i automatyczne zapotrzebowanie) i `F-16.md`
(kompletacja zapotrzebowania przez logistykę); `F-11.md` (lista zapotrzebowań administratora) i
`F-22.md` (braki punktu) bez zmian. Poprzedni cykl: `docs/cykle/M9-n8-data-lokalna/` (W-42–W-45,
ADR-025, ADR-026); funkcje bazy N7 (`skompletuj_zapotrzebowanie`, ADR-022, ADR-024) w
`docs/cykle/M8-n7-operacje-wieloetapowe/`. Testy dokumentujące błędy:
`supabase/tests/rpc_pos_inventory.sql` (`todo('B-121', 1)`), `e2e/pos-b2b/F-21-inwentaryzacja.spec.ts`
(`test.fail(true, "B-501")`).

Przyczyny (kod po N8, `origin/main`):

| Miejsce | Co robi | Ocena |
|---|---|---|
| `submit_pos_inventory_v2` (6 argumentów, `supabase/migrations/20260421104304_…:69-252`), wołana przez aplikację | `pos_request_shortage_items.quantity` z `s->>'quantity'`; aplikacja wysyła tylko `shortage_qty` | błąd B-121 (W-46) |
| `submit_pos_inventory_v2` (5 argumentów, `20260421095417_…:208-212`) | `s->>'shortage_qty'` | poprawne, bez zmian (aplikacja jej nie woła) |
| `useSubmitInventory` (`src/hooks/usePOSInventory.ts:213-236`) | `_shortages` bez `quantity` | do zmiany: przesyła też ilość (W-46, pytanie 2) |
| Ta sama funkcja, anulowanie „dzisiejszego” zapotrzebowania (`…:230-234`) | `date_trunc('day', now())` w strefie sesji UTC | do zmiany: dzień polski (W-46 R4, pytanie 7) |
| `POSOrderResolver.tsx:177-180, 374` | przycisk aktywny tylko przy pełnym pokryciu każdego braku, także produktów suchych, których w oknie nie da się wybrać; dziś przy ilości 0 przechodzi zawsze | do zmiany razem z ilością (W-46 R6, R7, pytanie 3) |
| `InventoryForm.tsx:294` | „pusta” tylko bez smaków i bez produktów suchych | błąd B-501 (W-47) |

Rezultat: logistyka dostaje zapotrzebowania z ilościami braków i kompletuje je bez blokady na
produktach suchych (W-46); inwentaryzacja bez smaku się nie zapisuje (W-47); testy B-121 i B-501 jako
zwykłe testy regresji (W-48).

Ustalenia wejściowe (`docs/decyzje.md`): stara baza w chmurze bez zmian, repo publiczne, bez
publikacji w Lovable (2026-12-05); „poprawne dziś” = Europe/Warsaw (T-9, 2026-12-04; ADR-025 dla
ekranu, ADR-023 dla bazy); odbiór N8 (2026-12-06, PR #81).

### Numeracja wymagań

Wymagania N9 zaczynają się od W-46: W-45 to wymaganie testowe N8 (bez karty, kryteria `W-45/K1..K9`
w zamkniętym zadaniu), a kryteria `W-NN/Kn` w zamkniętych issue zostają.

### Przegląd backlogu i rejestru

| Źródło | Pozycja | Decyzja |
|---|---|---|
| Raport M1, wiersz 9 | B-121, B-501 | Włączone: W-46 (B-121), W-47 (B-501), W-48 (testy) |
| Karta F-21, „Znane problemy” | Braki liczone na urządzeniu, baza ich nie sprawdza | Wyłączone: zmiana modelu (baza liczyłaby braki ze stanów optymalnych); propozycja dla nowej bazy produkcyjnej |
| `decyzje.md` T-9, ADR-023, ADR-025 | Dzień „dziś” = Europe/Warsaw | Włączone jako reguła W-46 R4 (pytanie 7), bo funkcja dostaje nową treść |
| `backlog-drobne.md` | Brak wpisów o inwentaryzacji punktu, B-121 i B-501 (`grep` bez wyników) | Nie dotyczy |

## Ograniczenia (decyzje właściciela, obowiązujące)

- Produkcja zostaje w Lovable; agent nie edytuje ani nie publikuje w Lovable.
- Stara baza Supabase w chmurze bez zmian i bez zmiany haseł; migracja N9 tylko lokalnie i w CI,
  nigdy w chmurze.
- ADR-005: zmiany tylko w plikach z „Zakresu autoryzacji” planu N9; zdjęcie oznaczeń tylko B-121 i
  B-501. ADR-022 i ADR-024 (funkcje bazy N7, zapis zapasowy) obowiązują.
- Zmiana ekranu musi działać na starej i nowej bazie (macierz zgodności w „Ryzykach”).
- Odbiór bez ręcznych scenariuszy: weryfikuje CI; właściciel sprawdza ręcznie po wszystkich naprawach.
- Repo publiczne: w dokumentach i testach żadnych haseł, PIN-ów, e-maili kont testowych, sekretów ani
  danych osobowych.

## Użytkownicy

| Grupa | Potrzeba | Dostęp po zmianie |
|---|---|---|
| Kierownik punktu | Inwentaryzacja i automatyczne zapotrzebowanie | Jak dziś; zapotrzebowanie z ilościami (W-46), pusta inwentaryzacja odrzucona (W-47) |
| Logistyka | Kompletacja zapotrzebowania punktu | Jak dziś; widzi ilości braków, ładuje od jednej kuwety, produkty suche informacyjnie (W-46) |
| Administrator, Prezes | Lista zapotrzebowań i stan punktów (F-11) | Jak dziś; bez zmian ekranów |
| Kierowca, magazyn, produkcja, klient hurtowy | Bez związku z inwentaryzacją | Bez zmian |
| Konto bez roli, osoba niezalogowana | Ekran oczekiwania, logowanie | Jak po N4, bez zmian |

## Zakres

W zakresie:

- ilość pozycji zapotrzebowania równa brakowi: nowa treść funkcji zapisu inwentaryzacji (ta sama
  sygnatura) i ilość przesyłana przez ekran (W-46, B-121);
- zastępowanie dzisiejszego zapotrzebowania według dnia w Polsce w tej samej funkcji (W-46 R4,
  pytanie 7);
- okno kompletacji z ilościami: załadunek od jednej kuwety, produkty suche informacyjnie (W-46 R6,
  R7, pytanie 3);
- pusta inwentaryzacja = brak smaków (W-47, B-501);
- testy B-121 i B-501 z oczekiwanej porażki na zwykłe testy, nowe testy pgTAP, jednostkowe i e2e
  (W-48);
- „Było → ma być” w kartach stanu obecnego F-21 i F-16.

Pliki do zmiany (pytanie 1; inne pliki tylko po eskalacji):

| Plik | Wymaganie | Zmiana |
|---|---|---|
| nowa migracja `supabase/migrations/RRRRMMDDHHMMSS_n9_inwentaryzacja.sql` (nazwa według planu) | W-46 | `create or replace` sześcioargumentowej `submit_pos_inventory_v2`: ilość wyłącznie z `shortage_qty`, tym samym polem co wykrywanie i filtr braków (W-46 Z7), dzień anulowania w Europe/Warsaw; sygnatura, SECURITY DEFINER, kontrola uprawnień i granty bez zmian; cofnięcie w komentarzu |
| `supabase/tests/katalog.sql` | W-46, W-48 | test sumy definicji (`katalog.sql:456-477`): z sumy wyłączone tylko przeciążenie `submit_pos_inventory_v2(uuid, jsonb, jsonb, jsonb, uuid, integer)` (po nazwie i argumentach, nie po samej nazwie), nowa wartość sumy; wiersz `search_path` tej funkcji tylko przy jego zmianie według planu (W-48/K8) |
| `src/hooks/usePOSInventory.ts` | W-46 | `useSubmitInventory`: `_shortages[].quantity = shortage_qty` |
| `src/components/logistics/POSOrderResolver.tsx` | W-46 | warunek przycisku (co najmniej jedna kuweta), licznik bez produktów suchych, informacja o produktach suchych |
| `src/components/pos/InventoryForm.tsx` | W-47 | warunek „Pusta inwentaryzacja” na samych smakach |

Poza `src/`: `supabase/tests/rpc_pos_inventory.sql` (i nowe pliki pgTAP według planu),
`supabase/tests/katalog.sql` (wiersz wyżej), testy (`tests/jednostkowe/`,
`e2e/pos-b2b/F-21-inwentaryzacja.spec.ts`, `e2e/operacje/F-16-logistyka-kompletacja.spec.ts`,
`e2e/fikstury/` według planu), karty F-21 i F-16. Bez zmian: istniejące migracje,
`supabase/functions/`, `src/integrations/supabase/types.ts` (sygnatura się nie zmienia), seed.

Poza zakresem:

- poprawianie zapotrzebowań zapisanych wcześniej z ilością 0 (pytanie 4);
- sprawdzanie pustej inwentaryzacji w bazie (pytanie 5);
- inwentaryzacja punktu bez lodów (pytanie 6);
- liczenie braków przez bazę zamiast na urządzeniu;
- wydawanie produktów suchych w kompletacji; ręczna zmiana ilości w zapotrzebowaniu;
- komunikat po ponownym wysłaniu tej samej inwentaryzacji („Brak braków”, choć zapotrzebowanie
  istnieje);
- wersja pięcioargumentowa i `submit_pos_inventory` (v1): bez zmian;
- zmiany w starej bazie w chmurze, publikacja w Lovable, nowe teksty poza informacją o produktach
  suchych.

## Wymagania

### W-46: Zapotrzebowanie z inwentaryzacji ma ilości braków (musi)

Jako logistyk chcę dostać zapotrzebowanie punktu z ilościami braków, aby zawieźć tyle kuwet, ile
brakuje, a jako kierownik punktu chcę, żeby moje braki dotarły do logistyki bez zmian.

- Given inwentaryzacja z brakiem 2 kuwet czekolady, when zapis, then pozycja zapotrzebowania ma ilość
  2 (B-121), na nowej bazie i na obecnej po publikacji ekranu.
- Given zapotrzebowanie z brakiem kategorii 2 i produktu suchego 1, when logistyk kompletuje, then
  widzi „0/2”, może załadować od jednej kuwety, a produkt suchy nie blokuje załadunku.
- Given otwarte zapotrzebowanie punktu z wczoraj 23:30 czasu polskiego, when inwentaryzacja dziś,
  then wczorajsze zapotrzebowanie nie jest anulowane.

### W-47: Inwentaryzacja bez żadnego smaku nie zapisuje się (musi)

Jako kierownik punktu chcę, żeby formularz bez żadnego smaku odmówił zapisu, aby przez pomyłkę nie
wysłać inwentaryzacji bez lodów i zapotrzebowania na wszystko.

- Given formularz bez smaków, z produktami suchymi z poprzedniej inwentaryzacji, when zapis, then
  „Pusta inwentaryzacja” i nic nie zapisane (B-501).

### W-48: Testy N9 jako zwykłe testy regresji (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby testy B-121 i B-501 były zwykłymi zielonymi testami, aby powrót błędu
czerwienił CI.

- W-48/K1: Given `supabase/tests/rpc_pos_inventory.sql` i `e2e/pos-b2b/F-21-inwentaryzacja.spec.ts`,
  when zmiana jest gotowa, then nie mają `todo('B-121', …)` ani `test.fail(true, "B-501")`, a testy
  są zielone (numery B-121 i B-501 zostają w nazwach testów).
- W-48/K2: Given oznaczenia innych błędów (B-114, B-301, B-320, B-321, B-322, B-340, B-401), when
  zmiana jest gotowa, then zostają bez zmian względem `origin/main`; testy N7 (W-41) i N8 (W-45)
  zielone.
- W-48/K3: Given pełny przebieg CI na PR, when joby `lint`, `typecheck`, `test`, `baza`, `integracja`,
  `e2e` (chromium, webkit), `gitleaks` się kończą, then wszystkie są zielone, `lint:prog` nie
  przekracza progu, `rls_macierz.sql` bez zmian, a `db advisors` bez nowych ostrzeżeń względem
  ostatniego przebiegu `baza` na `main`.
- W-48/K4: Given `git diff origin/main`, when zmiana jest gotowa, then w `src/` zmieniają się tylko
  pliki z tabeli „Pliki do zmiany”, w `supabase/migrations/` jest dokładnie jeden nowy plik, a
  istniejące migracje, `supabase/functions/`, `supabase/seed.sql` i
  `src/integrations/supabase/types.ts` są bez zmian.
- W-48/K5: Given nowa migracja, when `shctl db reset` i job `baza` na czystej bazie, then przechodzi,
  a jej komentarz opisuje cofnięcie (poprzednia treść funkcji z migracji `20260421104304_…`).
- W-48/K6: Given karty stanu obecnego F-21 i F-16, when zmiana jest gotowa, then mają wypełnione
  „Było → ma być” z kryteriami W-46 i W-47.
- W-48/K7: Given macierz zgodności z „Ryzyk”, when zmiana jest gotowa, then dokumentacja wydania N9
  opisuje ją, a wiersz „nowy ekran / stara baza” ma dowód: test jednostkowy ilości przesyłanej przez
  ekran (W-46/K4).
- W-48/K8: Given `supabase/tests/katalog.sql`, when zmiana jest gotowa, then test sumy definicji
  funkcji wyłącza z sumy tylko sześcioargumentowe przeciążenie `submit_pos_inventory_v2` (warunek po
  nazwie i `pg_get_function_identity_arguments`), a nowa wartość sumy jest równa sumie policzonej na
  `origin/main` z tym samym wyłączeniem (dowód w raporcie: obie wartości), więc pięcioargumentowe
  przeciążenie, `submit_pos_inventory` (v1) i pozostałe funkcje nadal są pilnowane; listy funkcji
  SECURITY DEFINER i `search_path` bez zmian, poza wierszem tej funkcji przy zmianie `search_path`
  według planu; `git diff` pliku dotyka tylko tych miejsc.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-46 | `funkcje/W-46.md` | pelna (dwie role, ekran i baza, zgodność baz) | brak designu; formularz inwentaryzacji (F-21) i okno „Kompletacja” (F-16) bez zmian wyglądu |
| W-47 | `funkcje/W-47.md` | skrocona (jeden warunek w formularzu) | brak designu; formularz inwentaryzacji (F-21) bez zmian |
| W-48 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana w trzech plikach `src/`, jednej
nowej migracji, testach i kartach stanu obecnego.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | pgTAP (job `baza`: ilość, dzień anulowania, uprawnienia i idempotencja bez zmian); Vitest jednostkowy (job `test`: ilość przesyłana przez `useSubmitInventory`); e2e Playwright (job `e2e`, chromium i webkit): F-21, F-16 kompletacja; integracja (job `integracja`) jako regresja |
| Dodatkowe punkty DoD | Brak `todo` B-121 i `test.fail` B-501; migracja zgodna wstecz (ta sama sygnatura); `src/` tylko w plikach z tabeli |
| Ograniczenia runnera | Lokalnie lint, typy, testy jednostkowe, build i `shctl db test` poza sandboxem; integracja i e2e tylko w CI |
| Kroki ręczne właściciela | Odpowiedź na paczkę pytań, checkpoint specyfikacji i planu, odbiór w CI; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Bez zmian: kontrakt z `AGENTS.md`. Nowa migracja z `create or replace` sześcioargumentowej funkcji (ilość z `shortage_qty`, jak wykrywanie braków i wersja pięcioargumentowa, dzień `(now() at time zone 'Europe/Warsaw')::date` jak w ADR-023) i ilość przesyłana przez ekran | Baza jest źródłem prawdy (test B-121 sprawdza funkcję bez pola ilości), a ilość z ekranu daje naprawę na starej bazie po publikacji, bez zmian w chmurze |
| Alternatywa | Tylko ekran (wysyła `quantity`, bez migracji) albo tylko baza (migracja, ekran bez zmian) | Tylko ekran: test B-121 zostaje czerwony, a każdy inny klient dalej zapisuje 0, dzień anulowania zostaje w UTC. Tylko baza: obecna produkcja zostaje z ilością 0 do przejścia na nową bazę |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002).

## Design

Nie dotyczy: bez nowych ekranów. Widoczne zmiany: prawdziwe liczby w oknie kompletacji logistyki,
krótka informacja przy produktach suchych (brzmienie w planie) i odmowa zapisu formularza bez smaków
(istniejący komunikat). Właściciel nic nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Odpowiedź na paczkę 7 pytań (niżej), checkpoint specyfikacji i planu; odbiór na podstawie CI.
- Nic w panelu Supabase ani w Lovable. Zmiany ekranu N9 trafią do Lovable przez synchronizację;
  publikacja tylko decyzją właściciela. Po publikacji ilości w zapotrzebowaniach działają na starej
  bazie bez zmian w bazie (przy odpowiedzi „tak” na pytanie 2).

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | nie | Funkcja dostaje nową treść, ale kontrola (kierownik punktu albo zarząd), SECURITY DEFINER i granty z N4 zostają; `katalog.sql` i testy uprawnień w `rpc_pos_inventory.sql` pilnują tego bez zmian oczekiwań |
| Płatności | nie | — |
| Dane osobowe | nie | Bez nowych danych; zapotrzebowania i braki nie są danymi osobowymi |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | tak | Minimum M. ADR w 04-plan: ADR-027 „Migracja N9 zgodna wstecz i ilość z ekranu”. Wiadomo: jedna nowa migracja, `create or replace` z tą samą sygnaturą i grantami (`types.ts` bez zmian), tylko lokalnie i w CI; wersja pięcioargumentowa i v1 bez zmian. Macierz: stary ekran / stara baza — jak dziś (B-121 i B-501 otwarte do publikacji); stary ekran / nowa baza — ilości naprawione przez bazę, B-501 otwarte, stare okno kompletacji wymaga pełnego pokrycia także produktów suchych (dotyczy tylko okresu nowej bazy ze starym ekranem); nowy ekran / stara baza — ilości naprawione przez ekran (pytanie 2), B-501 i okno kompletacji naprawione, dzień anulowania nadal UTC; nowy ekran / nowa baza — wszystko naprawione. Nowa treść zmienia sumę definicji w `katalog.sql`, więc test sumy wyłącza tylko to przeciążenie (W-48/K8). Plan rozstrzyga: `search_path` (dziś `public`, N4 i N7 używają `''`; zmiana wymaga też wiersza w liście `search_path` w `katalog.sql`), sposób testu dnia polskiego w pgTAP, brzmienie informacji o produktach suchych |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy |

Ryzyko przyjęte przez właściciela (ograniczenia wyżej): do publikacji w Lovable produkcja działa ze
starym ekranem, więc B-121 i B-501 zostają tam otwarte; dawne zapotrzebowania mają ilość 0
(pytanie 4).

Ryzyko zmiany zachowania logistyki: po naprawie ilości okno kompletacji przestaje przepuszczać
wszystko; bez reguł R6 i R7 logistyk nie skompletowałby zapotrzebowania z brakiem produktu suchego
albo przy niepełnym stanie mroźni. Dowód: W-46/K6.

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 1 (migracja, trzy pliki ekranu, testy pgTAP, jednostkowe i e2e, karty F-21 i F-16); plan może wydzielić B-501 jako drugie zadanie |
| Czas kalendarzowy | 1 dzień roboczy z review i CI |
| Czas właściciela | ok. 15 min (paczka 7 pytań, checkpoint specyfikacji i planu, odbiór na podstawie CI) |

## Tryb procesu

Tryb M (zlecono 2026-12-06T21:06Z): zmiana obejmuje nową migrację funkcji bazy (obszar „migracje bazy
produkcyjnej” na „tak”) i ekrany dwóch ról, więc proces wymaga trybu M, jak N1–N8; zakres mieści się w
jednym zadaniu.

## Pytania do właściciela (paczka 1)

| Nr | Karta | Pytanie | Proponowana odpowiedź | Skutek wyboru |
|---|---|---|---|---|
| 1 | W-46, W-47 | Naprawa wymaga zmiany plików aplikacji i jednej nowej zmiany bazy. Czy zgadzasz się na listę z tabeli „Pliki do zmiany” | Tak: nowa zmiana bazy (funkcja zapisu inwentaryzacji), wysyłka inwentaryzacji, okno kompletacji logistyki, formularz inwentaryzacji oraz test pilnujący niezmienionych funkcji bazy (wyłączenie tylko zmienianej funkcji); bez zmian funkcji serwerowych, seeda i starej bazy | Bez zgody nie da się naprawić ani B-121, ani B-501 |
| 2 | W-46 | Gdzie naprawiamy ilość w zapotrzebowaniu: w bazie, w aplikacji czy w obu | W obu: baza liczy ilość z braku, a aplikacja dodatkowo ją przesyła | Po publikacji w Lovable logistyka dostaje ilości także z obecnej bazy, bez zmian w chmurze; „tylko baza” zostawia produkcji ilość 0 do przejścia na nową bazę |
| 3 | W-46 | Po naprawie okno kompletacji pokaże np. „0/2” i dziś odblokowałoby załadunek dopiero przy pełnym braku, także produktów suchych, których logistyk w tym oknie nie wybiera. Jak ma działać | Załadunek możliwy od jednej kuwety (licznik pokazuje, ile brakuje); produkty suche widoczne z ilością jako informacja, bez blokady | Logistyk nie utknie przy braku towaru w mroźni ani przy produktach suchych; alternatywa „tylko pełny brak lodów” blokuje kompletację, gdy w mroźni czegoś brakuje |
| 4 | W-46 | Czy poprawiamy zapotrzebowania zapisane wcześniej z ilością 0 | Nie: stara baza zostaje bez zmian, a następna inwentaryzacja punktu i tak zastępuje dzisiejsze zapotrzebowanie | Dawne zapotrzebowania zostają z zerami; poprawne są nowe od publikacji |
| 5 | W-47 | Pusta inwentaryzacja to formularz bez żadnego smaku, nawet z produktami suchymi. Sprawdzamy to tylko w formularzu czy też w bazie | Tylko w formularzu | Bez dodatkowej odmowy w bazie, która na starszej wersji ekranu dałaby niezrozumiały błąd; „także w bazie” to dodatkowa reguła i testy w migracji |
| 6 | W-47 | Punkt, który sprzedał wszystkie lody, dziś nie zapisze smaku z zerem, a po naprawie nie zapisze też samych produktów suchych. Zmieniamy to | Nie w tym zleceniu: zgodnie z kartą inwentaryzacja wymaga co najmniej jednego smaku; jeśli to realny przypadek, osobne zlecenie | Zakres zostaje naprawą B-501; punkt bez lodów zgłasza stan administratorowi poza aplikacją |
| 7 | W-46 | Nowa inwentaryzacja anuluje dzisiejsze otwarte zapotrzebowanie punktu, ale „dziś” liczy według czasu Greenwich: inwentaryzacja w dzień nie anuluje zapotrzebowania z 0:30, a w nocy anuluje wczorajsze. Liczymy dzień polski | Tak, w tej samej zmianie bazy, tą samą regułą co numer partii i listy „dziś” | Punkt ma jedno otwarte zapotrzebowanie na dzień polski; „nie” zostawia możliwość dwóch otwartych zapotrzebowań i podwójnej dostawy po nocnej inwentaryzacji |

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (pytanie, zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-46 (Z1), W-47 (Z1) | Lista plików | Tak, pliki z tabeli „Pliki do zmiany” | pytanie 1 |
| 2 | W-46 (Z2) | Gdzie naprawiamy ilość | Baza i aplikacja | pytanie 2 |
| 3 | W-46 (Z3) | Kompletacja niepełna, produkty suche | Od jednej kuwety; produkty suche informacyjnie | pytanie 3 |
| 4 | W-46 (Z4) | Dawne zapotrzebowania z zerem | Bez poprawek | pytanie 4 |
| 5 | W-47 (Z2) | Pusta inwentaryzacja | Brak smaków; tylko w formularzu | pytanie 5 |
| 6 | W-47 (Z3) | Punkt bez lodów | Bez zmian w N9 | pytanie 6 |
| 7 | W-46 (Z5) | Dzień przy zastępowaniu zapotrzebowania | Dzień polski | pytanie 7 |
| 8 | W-46 (Z6) | Ilość pozycji | Dokładnie brak z podglądu kierownika | zdecyduj sam |
| 9 | W-46 (Z7) | Źródło ilości w nowej bazie | Wyłącznie brak (`shortage_qty`), to samo pole co wykrywanie i filtr braków; ilość z ekranu tylko dla obecnej bazy; pozycja bez braku pomijana | zdecyduj sam |
| 10 | W-47 (Z4) | Zamykanie inwentaryzacji | Bez zmian: jeden zapis, bez zamknięcia i zatwierdzania | luka bez pytania |
| 11 | specyfikacja | Numer pierwszej karty N9 | W-46, bo W-45 jest wymaganiem testowym N8 | luka bez pytania |
| 12 | specyfikacja | Wersja pięcioargumentowa i v1 funkcji | Bez zmian (aplikacja ich nie woła, pięcioargumentowa liczy już poprawnie) | luka bez pytania |
