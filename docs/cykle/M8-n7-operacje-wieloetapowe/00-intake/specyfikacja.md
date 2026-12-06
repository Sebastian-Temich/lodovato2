# Specyfikacja: N7 Operacje wieloetapowe i numeracja partii

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-06T11:24Z.

## Cel i kontekst

Problem: siedem operacji aplikacji zapisuje dane w wielu osobnych krokach z przeglądarki. Błąd w
połowie zostawia dane niespójne: partię bez stanu w mroźni (B-611), zmienioną ilość partii bez korekty
(B-611), zlecenie wydania bez pozycji albo towar na aucie bez punktu trasy (B-612, B-613), punkt
„dostarczony” bez przeniesienia towaru (B-614 reszta po N6), zamówienie hurtowe bez pozycji albo
rezerwacji (B-615). Część wyników zapisów nie jest sprawdzana, więc ekran pokazuje sukces (B-613).
Numer partii to rok i cztery losowe cyfry: kolizja kończy zapis błędem, po 9000 partiach w roku zapis
jest niemożliwy, a numer nie zawiera daty produkcji (B-601, W-T07). Inwentaryzacja mroźni z dwoma
smakami bez aktywnej partii wycofuje się w całości przez powtórzony numer partii technicznej (B-604).
Korekta ilości partii zapisuje wagę całej partii zamiast różnicy (B-610).

Stan obecny: `docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (wiersze B-601, B-604,
B-609–B-615 i N7 w „Kolejności napraw”), `docs/cykle/M1/wydanie/techniczna/weryfikacja-kodu-M1.md`
(„Operacje wieloetapowe”, tabela z plikami i liniami), `docs/00-analiza/watki-z-rozmow.md` (W-T07,
„Otwarte pytania” pkt 9), karty `docs/00-analiza/funkcje/F-08.md`, `F-09.md`, `F-14.md`, `F-15.md`,
`F-16.md`, `F-17.md`, `F-18.md`, `F-23.md`. Poprzednie cykle: `docs/cykle/M4-n3-polityki-zapisu/`
(W-10, ADR-011: funkcja stanu SECURITY DEFINER z blokadą wydań, B-609), `docs/cykle/M5-n4-rpc-i-granty/`
(ADR-013, ADR-014: granty i kontrola wywołującego w funkcjach), `docs/cykle/M6-n5-logistyka-b2b/`
(ADR-016–ADR-018: logistyka, trasy, strażnik zamówień), `docs/cykle/M7-n6-dostawy/` (ADR-019–ADR-021,
W-32: B-614 częściowo, transakcja odłożona do N7; `docs/07-realizacja/T-61.md`).

Kto i skąd zapisuje te dane (z kodu `src/` i `supabase/functions/`):

| Operacja | Ekran | Hook albo funkcja | Zapisy dziś | Błąd |
|---|---|---|---|---|
| Rejestracja partii | okno „Produkcja” (F-14) | `useAddBatch` (`src/hooks/useBatches.ts`) | INSERT `production_batches` (numer z przeglądarki) → INSERT `inventory_moves` `production` | B-611, B-601 |
| Zmiana ilości partii | „Dzisiejsza produkcja” (F-14) | `useUpdateBatchQuantity` (j.w.) | UPDATE `production_batches.quantity` → INSERT `inventory_moves` `correction` | B-611, B-610 |
| Korekta i inwentaryzacja mroźni | „Korekty” admina (F-08) | RPC `adjust_freezer_stock`, `adjust_freezer_inventory_bulk` | partia techniczna `ADJ-` z `now()` | B-604 |
| Wydanie z mroźni | „Wydanie towaru” magazynu (F-15) | `useTransferOut` (`src/hooks/useInventory.ts`) | 5 zapisów: zlecenie, pozycja, ruch, punkt trasy, pozycja punktu | B-612 |
| Załadunek i przypisanie trasy | kolejka kompletacji logistyki (F-16) | `useDispatchToVehicle`, `useAssignToDriver` (`src/hooks/useLogistics.ts`), `POSOrderResolver.tsx`, `useDriversWithTrucks` (`src/hooks/useDrivers.ts`) | pętle ruchów, zlecenie, punkt trasy, pozycje, stan; części wyników nie sprawdza | B-613 |
| Potwierdzenie dostawy i odbioru | „Auto”, „Moja Trasa”, „DOSTAWY”, „Dostawy” (F-17, F-18, F-23) | `useConfirmLogisticsDelivery`, `useConfirmDelivery`, `useConfirmReceipt` | punkt, ruchy, stan zamówienia; błędy widoczne od N6 | B-614 reszta |
| Edycja zamówienia hurtowego | edycja w „Zamówieniach B2B” admina (F-09) | funkcja serwerowa `update-b2b-order` | DELETE pozycji i rezerwacji → INSERT; martwy kod z interpolacją | B-615 |

Rezultat: każda z tych operacji zapisuje się w całości albo wcale (W-34, W-35, W-37–W-40); numer
partii nadaje baza w formacie z decyzji właściciela (W-34, W-36); inwentaryzacja mroźni nie wycofuje
się przez numer partii technicznej (W-36); waga korekty odpowiada różnicy (W-35); lista kierowców
pokazuje tylko osoby z rolą (W-38). Testy dokumentujące te błędy są zwykłymi testami regresji (W-41).

Ustalenia wejściowe (`docs/decyzje.md`): stara baza w chmurze bez zmian, repo publiczne, bez
publikacji w Lovable (2026-12-05); B-609 przeniesiony do N3 i naprawiony tam (intake N3, ADR-011,
PR #40–#43); „Przypisz” przez polityki bez zmiany ekranu, B-613 i sprawdzanie liczby zmienionych
wierszy w N7 (akceptacja N5 i intake N5, PR #52); lista kierowców bez filtra roli to znany stan N5,
poprawka w N7 (plan N5, PR #53); B-614 częściowo, transakcja do N7 albo nowej bazy (akceptacja N6, PR
#58). Pytanie 9 z analizy (format numeru partii) nie jest rozstrzygnięte w `decyzje.md`: pytanie 2.

### Numeracja wymagań

Wymagania N7 zaczynają się od W-34: W-33 to wymaganie testowe N6 (bez karty, kryteria `W-33/K1..K8` w
zamkniętym zadaniu), a kryteria `W-NN/Kn` w zamkniętych issue zostają.

### Przegląd backlogu i rejestru (pozycje odesłane do N7)

| Źródło | Pozycja | Decyzja |
|---|---|---|
| Raport M1, wiersz N7 | B-609 (wyścig równoległych wydań) | Wyłączony: naprawiony w N3 (W-10, ADR-011, decyzja intake 2026-12-05); W-41 pilnuje tylko regresji |
| `backlog-drobne.md` T-55, plan N5 (PR #53), review PR #52; `decyzje.md` plan N5 i akceptacja N5 | Lista kierowców bez filtra roli; przypisanie konta bez roli dostaje odmowę po przeniesieniu towaru | Włączone: W-38 (R2, R4) |
| `backlog-drobne.md` plan N5 (PR #53) | Dostawa zamówienia, które nie przeszło na „w drodze”, dostaje odmowę bez komunikatu | Włączone: W-38 R3 (stan sprawdzany w tej samej operacji) i W-39 R4 |
| `decyzje.md` intake N5 (PR #52) | B-613 i sprawdzanie liczby zmienionych wierszy w N7 | Włączone: W-38 R3, W-39 R4 |
| `backlog-drobne.md` T-49 | `safe_dispatch_move`: nieznany rodzaj ruchu daje błąd typu dopiero przy zapisie (zakres N7, W-16 Z2) | Włączone: W-38 Z5 |
| `backlog-drobne.md` T-13 | `useTransferOut` zostawia osierocone zlecenie; `useAssignToDriver` przenosi towar przed zapisem zlecenia | Włączone: W-37, W-38 |
| `backlog-drobne.md` T-9 | Martwy kod `generateBatchNumber` i `ProductionContext` | Włączone: W-34 Z4 (jedyne inne źródło numeru partii) |
| `backlog-drobne.md` review #62 | pgTAP `rls_dostawy_odbior.sql`: brak odczytu „dane bez zmian” w jednym przypadku | Włączone: W-41/K7 (ten sam plik testów dostaw) |
| `backlog-drobne.md` T-55 | `useIncomingDeliveries` dla klienta B2B daje 0 wierszy (B-505) | Wyłączone: naprawione w N6 (W-30); do zamknięcia przez orkiestratora |
| `backlog-drobne.md` T-61 | `useB2BLocation` pomija błąd zapytania | Wyłączone: obsługa błędów interfejsu klienta, N10 (bez operacji wieloetapowej) |
| `backlog-drobne.md` T-10 | Alerty logistyki | Wyłączone: rozstrzygnięte w N5 |
| `backlog-drobne.md` T-13 | „DOJRZEWANIE” bez progu 18 h | Wyłączone: interfejs produkcji, poza tematem N7 (N10) |
| `backlog-drobne.md` T-61, T-31 | Obniżenie progu `lint:prog` | Wyłączone: plik wspólny wszystkich zadań, osobna decyzja |
| `backlog-drobne.md` N6 #62, orkiestrator | Niestabilne e2e F-09/K3, F-15/K3 | Wyłączone: N10 (B-322) albo stabilizacja przy zmianie testów; W-41/K6 wymaga zielonego e2e, ewentualny ponowny przebieg opisany w raporcie |

## Ograniczenia (decyzje właściciela, obowiązujące)

- Produkcja zostaje w Lovable; agent nie edytuje ani nie publikuje w Lovable.
- Stara baza Supabase w chmurze bez zmian: migracja N7 działa tylko lokalnie i w CI. Jeśli Lovable po
  synchronizacji zaproponuje zastosowanie migracji, właściciel jej nie zatwierdza.
- ADR-005 (wyjątek od Zasady M1 dla zakresu autoryzacji planu), ADR-011, ADR-013, ADR-014,
  ADR-016–ADR-021 obowiązują.
- Zmiany ekranu i funkcji serwerowej muszą działać na starej i nowej bazie (pytanie 1, pytanie 7):
  nowe funkcje bazy, których stara baza nie ma, wołane są z zapisem zapasowym.
- Odbiór bez ręcznych scenariuszy: scenariusze odbioru N7 są weryfikowane w CI.
- Repo publiczne: w dokumentach i testach żadnych haseł, PIN-ów, e-maili kont testowych, sekretów ani
  danych osobowych.

## Użytkownicy

| Grupa | Potrzeba | Dostęp po zmianie |
|---|---|---|
| Produkcja | Rejestracja partii, zmiana ilości dzisiejszej partii | Jak dziś; partia i ruch razem, numer z bazy (W-34), waga korekty proporcjonalna (W-35) |
| Administrator, Prezes | Korekty i inwentaryzacja mroźni, edycja zamówień hurtowych, pełne zarządzanie | Jak dziś; inwentaryzacja bez wycofania (W-36), edycja zamówienia w jednej operacji (W-40) |
| Magazyn | Wydanie towaru z mroźni | Jak dziś; wydanie w jednej operacji (W-37), lista kierowców z rolą (W-38) |
| Logistyka | Kompletacja, załadunek, przypisanie trasy, dostawa z auta | Jak po N5 i N6; etapy w jednej operacji (W-38, W-39), lista kierowców z rolą |
| Kierowca | Dostawa w „Moja Trasa” | Jak po N6; dostawa w jednej operacji (W-39) |
| Kierownik punktu, klient hurtowy | Potwierdzenie odbioru | Jak po N6; odbiór w jednej operacji (W-39); klient z punktem nowego rodzaju dostaje punkty trasy ze swoim adresem (W-38) |
| Konto bez roli, osoba niezalogowana | Ekran oczekiwania, logowanie | Jak po N4: brak dostępu, także do nowych funkcji |

## Zakres

W zakresie:

- rejestracja partii w jednej operacji z numerem nadawanym przez bazę (W-34, B-611, B-601);
- zmiana ilości dzisiejszej partii w jednej operacji z proporcjonalną wagą korekty (W-35, B-611,
  B-610);
- unikalny numer partii technicznej przy korekcie i inwentaryzacji mroźni (W-36, B-604);
- wydanie z mroźni w jednej operacji (W-37, B-612);
- załadunek, kompletacja zapotrzebowania punktu i przypisanie trasy w jednej operacji, lista kierowców
  tylko z rolą, punkt klienta hurtowego obu rodzajów, kontrola rodzaju ruchu w funkcji załadunku
  (W-38, B-613, T-55, T-49);
- potwierdzenie dostawy i odbioru w jednej operacji z zachowaniem reguł N6 (W-39, B-614 reszta);
- edycja zamówienia hurtowego w jednej operacji, usunięcie martwego kodu z interpolacją (W-40, B-615);
- jedna nowa migracja zgodna wstecz (nowe funkcje bazy, `create or replace` dwóch funkcji korekt z tą
  samą sygnaturą; istniejące pliki migracji, tabele i polityki bez zmian), zmiany plików `src/` z
  listy niżej i funkcji `update-b2b-order`, zapis zapasowy na starej bazie, przepisanie testów B-601 z
  oczekiwanej porażki na zwykłe testy, nowe testy pozytywne i negatywne (W-41);
- „Było → ma być” w kartach stanu obecnego F-08, F-09, F-14, F-15, F-16, F-17, F-18, F-23.

Pliki `src/` do zmiany (pytanie 1; inne pliki tylko po eskalacji):

| Plik | Wymaganie | Zmiana |
|---|---|---|
| `src/hooks/useBatches.ts` | W-34, W-35 | `useAddBatch`, `useUpdateBatchQuantity`: nowa funkcja bazy, zapis zapasowy |
| `src/hooks/useInventory.ts` | W-37 | `useTransferOut`: j.w. |
| `src/hooks/useLogistics.ts` | W-38, W-39 | `useDispatchToVehicle`, `useAssignToDriver` (w tym punkt klienta obu rodzajów), `useConfirmLogisticsDelivery` |
| `src/components/logistics/POSOrderResolver.tsx` | W-38 | kompletacja zapotrzebowania punktu jedną funkcją |
| `src/hooks/useDrivers.ts` | W-38 | `useDriversWithTrucks`: lista z funkcji bazy z filtrem roli, zapas jak dziś |
| `src/hooks/useDeliveries.ts` | W-39 | `useConfirmDelivery` |
| `src/hooks/useIncomingDeliveries.ts` | W-39 | `useConfirmReceipt` (założenie W-39 Z2) |
| `src/types/production.ts` | W-34 | usunięcie martwego `generateBatchNumber` i danych demonstracyjnych używanych tylko przez martwy kontekst (W-34 Z4) |
| `src/contexts/ProductionContext.tsx` | W-34 | usunięcie martwego pliku (nieimportowany; W-34 Z4) |
| `src/integrations/supabase/types.ts` | W-34–W-39 | tylko dopisanie sygnatur nowych funkcji, jeśli plan wybierze typy generowane zamiast typów lokalnych w hookach (decyzja w ADR planu; bez zmian istniejących typów) |

Poza `src/`: `supabase/functions/update-b2b-order/index.ts` (W-40), nowa migracja, testy
(`supabase/tests/`, `tests/jednostkowe/`, `tests/integracja/`, `e2e/` według planu).

Poza zakresem:

- data przydatności na partii i kuwety 2 kg (druga część pytania 9 z analizy), etykiety i kody QR;
- zmiana numerów istniejących partii i wag zapisanych korekt;
- data „dziś” w czasie polskim w punktach trasy i dostawach (B-602, B-603: N8);
- przeniesienie wydawania towaru z magazynu do logistyki, usunięcie roli kierowcy (pytania 1 i 2 z
  analizy);
- sprawdzanie dostępności towaru przy edycji zamówienia przez administratora (W-T50);
- zmiany zasad dostaw i odbioru z N6, termin na potwierdzenie, reklamacje;
- nowe teksty i wygląd ekranów;
- stosowanie migracji w starej bazie w chmurze, publikacja w Lovable, wdrażanie funkcji serwerowej w
  chmurze.

## Wymagania

### W-34: Nowa partia zapisuje się w całości i dostaje unikalny numer (musi)

Jako produkcja chcę, żeby rejestracja partii zapisywała partię i jej stan w mroźni razem, z numerem,
który się nie powtarza i mówi, kiedy partia powstała, aby stan mroźni był zgodny z produkcją, a numer
spełniał oczekiwania sanepidu.

- Given błąd zapisu ruchu do mroźni, when rejestracja, then nie ma ani partii, ani ruchu (B-611).
- Given dwie partie tego samego smaku w tym samym dniu, when obie zapisane, then numery są różne i w
  formacie z pytania 2 (B-601).

### W-35: Zmiana ilości dzisiejszej partii zapisuje się w całości z poprawną wagą (musi)

Jako produkcja chcę, żeby zmiana ilości partii i korekta mroźni zapisywały się razem z wagą
zmienionych sztuk, aby stan i waga w mroźni były prawdziwe.

- Given partia 3 szt. o wadze 12000 g, when zmiana na 2, then korekta 1 szt. z wagą -4000 g (B-610).
- Given korekta odrzucona, when zmiana ilości, then ilość partii bez zmian (B-611).

### W-36: Inwentaryzacja mroźni z kilkoma smakami bez partii nie wycofuje się (musi)

Jako administrator chcę zapisać inwentaryzację mroźni z wieloma smakami bez aktywnej partii, aby nie
powtarzać jej po błędzie.

- Given dwa smaki bez aktywnej partii, when inwentaryzacja zbiorcza, then obie korekty zapisane,
  partie techniczne z różnymi numerami (B-604).

### W-37: Wydanie towaru z mroźni zapisuje się w całości (musi)

Jako magazyn chcę, żeby wydanie zapisywało zlecenie, przeniesienie na auto i punkt trasy razem, aby
kierowca zawsze widział towar, który ma na aucie.

- Given za mało towaru, when wydanie, then żadnego zlecenia, ruchu ani punktu trasy (B-612).
- Given wystarczający stan, when wydanie, then zlecenie z pozycją, ruch i punkt trasy z pozycją.

### W-38: Załadunek i przypisanie trasy zapisują się w całości, lista kierowców tylko z rolą (musi)

Jako logistyk chcę, żeby załadunek i przypisanie trasy zapisywały się w całości, a lista kierowców
pokazywała tylko osoby z rolą, aby towar nie zostawał na aucie bez punktu trasy, a błąd nie był
ukryty.

- Given kierowca bez roli, when przypisanie trasy, then odmowa i towar zostaje na aucie logistyka
  (B-613).
- Given auta prowadzone przez kierowcę i konto bez roli, when lista kierowców, then tylko kierowca
  (T-55).
- Given klient z punktem nowego rodzaju, when przypisanie, then punkt trasy ma punkt klienta.

### W-39: Potwierdzenie dostawy i odbioru zapisuje się w całości (musi)

Jako kierowca, logistyk albo odbiorca chcę, żeby potwierdzenie zapisywało się w całości, aby punkt
„dostarczony” zawsze oznaczał towar u odbiorcy.

- Given ruch odrzucony przez stan auta, when potwierdzenie dostawy, then punkt i zamówienie bez zmian
  (B-614).
- Given reguły N6, when potwierdzenia, then testy N6 zielone bez zmian oczekiwań.

### W-40: Zmiana pozycji zamówienia hurtowego przez administratora zapisuje się w całości (musi)

Jako administrator chcę, żeby zmiana ilości w zamówieniu hurtowym zastępowała pozycje i rezerwacje
razem, aby zamówienie nie zostało bez pozycji albo rezerwacji.

- Given błąd wstawienia pozycji, when edycja, then pozycje i rezerwacje jak przed edycją (B-615).
- Given kod funkcji, when review, then brak interpolacji danych z żądania w tekst zapytania (B-615).

### W-41: Testy N7 jako zwykłe testy regresji (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby testy błędów N7 były zwykłymi zielonymi testami, a każda nowa funkcja bazy
miała testy pozytywne i negatywne, aby powrót błędu albo zbyt szerokie uprawnienia czerwieniły CI.

- W-41/K1: Given `tests/jednostkowe/numer-partii.test.ts`, when zmiana jest gotowa, then testy B-601
  nie mają `test.fails` (test `generateBatchNumber` usunięty razem z martwym kodem, W-34 Z4), a nowe
  testy jednostkowe hooków (B-611, B-612, B-613, B-614 w nazwach) sprawdzają wywołanie funkcji bazy,
  zapis zapasowy przy jej braku i brak zapisu zapasowego przy innym błędzie.
- W-41/K2: Given `supabase/tests/`, when zmiana jest gotowa, then każda nowa funkcja bazy ma test
  pozytywny i co najmniej jeden negatywny, w tym konto bez aktualnej roli i `anon`; negatywne asercje
  według mechanizmu: odmowa (`42501`) albo błąd stanu sprawdzają błąd i brak nowych wierszy we
  wszystkich tabelach operacji (licznik jak `pg_temp.skutek_zamowienia` z T-37), a nie tylko brak
  zmiany jednej tabeli; test „wszystko albo nic” wymusza błąd ostatniego kroku.
- W-41/K3: Given `katalog.sql`, when zmiana jest gotowa, then sumy md5 i listy obiektów spoza N7 mają
  tę samą wartość co na `origin/main` (wzorzec N2–N6), nowe funkcje SECURITY DEFINER mają
  `search_path = ''` i nie mają EXECUTE dla PUBLIC i `anon` (ADR-013).
- W-41/K4: Given `rls_macierz.sql`, when zmiana jest gotowa, then komórki macierzy są takie jak na
  `origin/main` (N7 nie zmienia polityk tabel), a `anon` ma „nie” wszędzie.
- W-41/K5: Given oznaczenia innych błędów (np. B-114, B-121, B-301, B-320–B-322, B-340, B-401, B-501,
  B-602), when zmiana jest gotowa, then zostają bez zmian względem `origin/main`; test B-609
  (`tests/integracja/wydania-wspolbieznosc-B-609.test.ts`) zielony.
- W-41/K6: Given pełny przebieg CI na PR, when joby `lint`, `typecheck`, `test`, `baza`, `integracja`,
  `e2e` (chromium, webkit), `gitleaks` się kończą, then wszystkie są zielone, `lint:prog` nie
  przekracza progu, a `db advisors` nie ma nowych ostrzeżeń względem ostatniego przebiegu joba `baza`
  na PR zmieniającym `supabase/` (z wyjątkami opisanymi w raporcie i przyjętymi w planie).
- W-41/K7: Given `supabase/tests/rls_dostawy_odbior.sql`, when zmiana jest gotowa, then przypadek
  „klient nie domyka zamówienia z dostawą nie dostarczoną” ma też odczyt „dane bez zmian” (backlog,
  review #62).
- W-41/K8: Given karty stanu obecnego F-08, F-09, F-14, F-15, F-16, F-17, F-18, F-23, when zmiana jest
  gotowa, then mają wypełnione „Było → ma być” z kryteriami W-34–W-40.
- W-41/K9: Given `git diff origin/main`, when zmiana jest gotowa, then w `src/` zmieniają się tylko
  pliki z tabeli „Pliki `src/` do zmiany”, w `supabase/functions/` tylko `update-b2b-order`, a
  istniejące pliki migracji bez zmian.
- W-41/K10: Given macierz zgodności „stary ekran / nowa baza” i „nowy ekran / stara baza”, when
  zmiana jest gotowa, then każdy wiersz ma test: stary przebieg krok po kroku na nowej bazie
  (istniejące e2e i pgTAP sondy zapisów wprost) oraz zapis zapasowy nowego ekranu (testy jednostkowe
  z atrapą „brak funkcji”), a dokumentacja wydania N7 opisuje macierz.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-34 | `funkcje/W-34.md` | pelna (stan mroźni, numeracja, zapis zapasowy) | brak designu; okno „Produkcja” bez zmian (F-14) |
| W-35 | `funkcje/W-35.md` | pelna (stan i waga, kilka zapisów) | brak designu; „Dzisiejsza produkcja” bez zmian (F-14) |
| W-36 | `funkcje/W-36.md` | skrocona (zmiana tylko w bazie) | brak designu; „Korekty” bez zmian (F-08) |
| W-37 | `funkcje/W-37.md` | pelna (pięć zapisów, uprawnienia) | brak designu; „Wydanie towaru” bez zmian (F-15) |
| W-38 | `funkcje/W-38.md` | pelna (wieloetapowy przebieg, uprawnienia, lista ról) | brak designu; kolejka kompletacji i „Przypisz do kierowcy” bez zmian (F-16) |
| W-39 | `funkcje/W-39.md` | pelna (stan, uprawnienia trzech ról, reguły N6) | brak designu; „Auto”, „Moja Trasa”, „DOSTAWY”, „Dostawy” bez zmian (F-17, F-18, F-23) |
| W-40 | `funkcje/W-40.md` | pelna (funkcja serwerowa, uprawnienia zarządu) | brak designu; edycja zamówienia bez zmian (F-09) |
| W-41 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana w migracji SQL, plikach `src/` z
tabeli wyżej, jednej funkcji serwerowej, testach i kartach stanu obecnego.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | pgTAP (`supabase/tests/`, job `baza`: migracje na czystej bazie, `db lint`, `db advisors`); Vitest jednostkowy (job `test`: hooki, zapis zapasowy z atrapą „brak funkcji”); Vitest integracyjny (job `integracja`: funkcja `update-b2b-order`, współbieżność numeru partii, regresja `anon` i B-609); e2e Playwright (job `e2e`, chromium i webkit): F-14, F-15, F-16, F-17, F-18, F-23, F-09 i regresja wszystkich paneli |
| Dodatkowe punkty DoD | Brak `test.fails` z B-601; każda nowa funkcja bazy z testem negatywnym i bez EXECUTE dla `anon`; macierz zgodności z testami; `src/` tylko w plikach z tabeli; nowa migracja bez zmiany istniejących plików |
| Ograniczenia runnera | Lokalnie lint, typy, testy jednostkowe, build i `shctl db test` (pgTAP) poza sandboxem; integracja i e2e tylko w CI |
| Kroki ręczne właściciela | Odpowiedź na paczkę pytań, checkpoint specyfikacji i planu, odbiór w CI; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Bez zmian: kontrakt z `AGENTS.md`. Jedna nowa migracja SQL z funkcjami bazy dla każdej operacji (rejestracja partii, zmiana ilości, wydanie, załadunek, kompletacja zapotrzebowania, przypisanie trasy, lista kierowców, potwierdzenie dostawy, potwierdzenie odbioru, zamiana pozycji zamówienia), funkcją pomocniczą numeru partii w `private` (blokada na smak i dzień) i `create or replace` funkcji korekt z tą samą sygnaturą. Funkcje SECURITY DEFINER z `search_path = ''`, kontrolą wywołującego i roli według ADR-014 albo INVOKER tam, gdzie mają działać istniejące polityki (wybór w ADR planu); EXECUTE tylko dla `authenticated` (i `service_role` dla W-40). Hooki wołają funkcje przez `supabase.rpc`, a przy braku funkcji (stara baza) wykonują dzisiejszy zapis krok po kroku z kontrolą błędu każdego kroku | Transakcja „wszystko albo nic” jest możliwa tylko w bazie; zapis zapasowy utrzymuje działanie po publikacji w Lovable na starej bazie, a starszy ekran działa na nowej bazie, bo tabele i polityki się nie zmieniają (pytanie 1) |
| Alternatywa | Funkcje bazy bez zapisu zapasowego: ekran woła tylko nowe funkcje, a publikacja w Lovable czeka na nową bazę produkcyjną | Mniej kodu w ekranie i jedna ścieżka do testów, ale każda publikacja w Lovable przed nową bazą psuje produkcję, rejestrację partii i dostawy; wybór dla zlecenia nowej bazy produkcyjnej |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002). Migracja nie
jest stosowana w chmurze w tym zleceniu.

## Design

Nie dotyczy: zmiana nie zmienia wyglądu ani tekstów ekranów. Widoczne skutki to nowy format numeru
nowych partii (pytanie 2) i krótsza lista kierowców (pytanie 5); właściciel nic nie dostarcza do
`docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Odpowiedź na paczkę 7 pytań (niżej), checkpoint specyfikacji i planu; odbiór na podstawie CI.
- Nic w panelu Supabase ani w Lovable. Jeżeli Lovable po synchronizacji zaproponuje zastosowanie
  nowej migracji w bazie, nie zatwierdzać. Zmiany ekranu i funkcji serwerowej N7 trafią do Lovable
  przez synchronizację; publikacja tylko decyzją właściciela. Jeżeli Lovable sam wdraża zmienione
  funkcje serwerowe, edycja zamówienia hurtowego po synchronizacji działa zapisem zapasowym na starej
  bazie (pytanie 7).

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak | Minimum M. ADR w 04-plan: funkcje bazy operacji wieloetapowych N7 (kontrola wywołującego i ról). Wiadomo: dziś zapisy wprost podlegają politykom N3–N6 i strażnikom (ADR-010, ADR-017, ADR-019, ADR-020), a funkcja SECURITY DEFINER je omija, więc musi powtórzyć te same warunki (rola, przypisanie do punktu i auta, przejścia stanów, kierowca z rolą) albo działać jako INVOKER; lista kierowców wymaga odczytu ról innych kont (`user_roles` czyta dziś tylko właściciel wiersza i zarząd); W-40 woła funkcję z kluczem `service_role` funkcji serwerowej. Plan rozstrzyga: DEFINER czy INVOKER dla każdej funkcji, kontrola wywołującego, granty, zachowanie strażników i triggera stanu (ADR-011), dowód „bez regresji” (macierz bez zmian, e2e wszystkich paneli, advisors) |
| Płatności | nie | — |
| Dane osobowe | nie | Bez nowego dostępu do danych osobowych: lista kierowców zwraca imię i auto jak dziś, bez ról i adresów e-mail; podpis i adres punktu jak dziś |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | tak | Minimum M. ADR w 04-plan: migracja N7 i zmiany ekranu zgodne wstecz z zapisem zapasowym. Wiadomo: migracje i kod z repo trafiają do Lovable przez synchronizację GitHuba; stara wersja ekranu musi działać na nowym schemacie (zapisy krok po kroku: tabele, polityki i strażniki bez zmian; numer partii nadaje baza), a nowa wersja ekranu na starej bazie (brak funkcji → zapis zapasowy jak po N6, B-601, B-611–B-615 zostają na starej bazie otwarte); funkcje korekt zmieniane `create or replace` z tą samą sygnaturą. Plan rozstrzyga: rozpoznanie „brak funkcji” (kod PostgREST `PGRST202`/404) bez zapisu zapasowego przy innych błędach, kolejność po migracji N6, sposób cofnięcia (migracja usuwająca nowe funkcje i przywracająca treść funkcji korekt), macierz zgodności „stary/nowy ekran × stara/nowa baza” |
| Upload plików, integracje zewnętrzne | do ustalenia | Funkcja serwerowa `update-b2b-order` może zostać wdrożona przez Lovable na starą bazę bez publikacji (pytanie 7): zapis zapasowy i test braku funkcji bazy; geokodowanie adresu przy przypisaniu trasy bez zmian (przed zapisem, błąd daje puste współrzędne jak dziś). ADR w 04-plan: zgodność funkcji serwerowej ze starą bazą (część ADR migracji N7) |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy; klucze lokalne z `supabase status` w CI |

Ryzyko przyjęte przez właściciela (ograniczenia wyżej): w starej bazie w chmurze operacje dalej
zapisują się krok po kroku (z kontrolą błędów), a numer partii zostaje losowy do czasu nowej bazy
produkcyjnej. Zapis zapasowy to drugi, starszy przebieg w kodzie ekranu: usunąć go w zleceniu nowej
bazy produkcyjnej.

Ryzyko regresji: funkcja SECURITY DEFINER z warunkiem szerszym niż polityki N3–N6 dałaby roli więcej
niż dziś; węższa zablokowałaby dzisiejsze przebiegi. Dowód: pgTAP dla każdej roli i funkcji,
`rls_macierz.sql` bez zmian, e2e paneli produkcji, magazynu, logistyki, kierowcy, punktu, klienta i
admina.

Ryzyko zapisu zapasowego: błędne rozpoznanie „brak funkcji” mogłoby powtórzyć zapis krok po kroku po
częściowo udanej funkcji (podwójne ruchy). Dowód: test jednostkowy „inny błąd funkcji → bez zapisu
zapasowego” dla każdego hooka (W-41/K1).

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 3–4 (partie i korekty W-34–W-36; wydanie, załadunek i przypisanie W-37–W-38; dostawy i odbiór W-39; edycja zamówienia W-40; plan może łączyć, bo wszystkie dzielą migrację) |
| Czas kalendarzowy | 3–4 dni robocze z review i CI |
| Czas właściciela | ok. 30 min (paczka 7 pytań, checkpoint specyfikacji i planu, odbiór na podstawie CI) |

## Tryb procesu

Tryb M (zlecono 2026-12-06T11:24Z): nowe funkcje bazy z uprawnieniami ról, migracja i zmiana ekranów
oraz funkcji serwerowej to obszary ryzyka, a proces wymaga dla nich trybu M bez podziału na S.

## Pytania do właściciela (paczka 1)

| Nr | Karta | Pytanie | Proponowana odpowiedź | Skutek wyboru |
|---|---|---|---|---|
| 1 | W-34, W-35, W-37, W-38, W-39 | Zapis „wszystko albo nic” wymaga nowych funkcji bazy, których stara baza nie ma. Czy ekran może je wołać, z zapisem zapasowym na starej bazie | Tak: ekran woła nową funkcję; gdy jej nie ma (stara baza po publikacji w Lovable), zapisuje krok po kroku jak dziś, sprawdzając błąd każdego kroku; przy każdym innym błędzie funkcji nic nie zapisuje. Zmienia się dziewięć plików ekranu z listy w specyfikacji (hooki partii, wydania, logistyki, kierowców, dostaw, odbioru, okno kompletacji i usunięcie martwego modułu produkcji), ewentualnie też plik typów bazy (tylko dopisanie nowych funkcji); starsza wersja ekranu działa na nowej bazie bez zmian | Naprawa działa na nowej bazie, a publikacja na starej niczego nie psuje; koszt: dwa przebiegi w kodzie do czasu nowej bazy. Wariant „tylko nowe funkcje, publikacja dopiero z nową bazą” jest prostszy, ale blokuje publikację; wariant „ekrany bez zmian” niczego nie naprawia |
| 2 | W-34 | Pytanie 9 z analizy: format numeru partii | Numer nadaje baza: data produkcji w czasie polskim, skrót smaku z panelu smaków i kolejny numer partii tego smaku w danym dniu, np. 20261206-pistacja-01; istniejące partie zachowują numery; data przydatności (plus 3 miesiące) i kuwety 2 kg w osobnym zleceniu | Numer bez kolizji, z datą produkcji (wymóg sanepidu); zmiana widoczna na listach partii i w historii; na starej bazie numer losowy do czasu nowej bazy |
| 3 | W-36 | Numer partii technicznej przy korekcie mroźni smaku bez aktywnej partii | Przedrostek korekty jak dziś i numer z tego samego licznika, np. ADJ-20261206-pistacja-01 | Inwentaryzacja z wieloma takimi smakami zapisuje się w całości; partie techniczne łatwo odróżnić od produkcji; naprawa tylko w bazie, ekran bez zmian |
| 4 | W-35 | Jaka waga w korekcie po zmianie ilości partii | Proporcjonalna do zmienionych sztuk (dla 3 kuwet po 4 kg zmiana o 1 sztukę daje minus 4 kg); partia bez wagi daje korektę bez wagi | Waga w mroźni zgodna z rzeczywistością; dawne korekty bez poprawek |
| 5 | W-37, W-38 | Kogo pokazuje lista kierowców przy wydaniu z mroźni i przypisaniu trasy | Tylko osoby z aktualną rolą kierowcy albo logistyka, które prowadzą auto; na starej bazie lista jak dziś | Koniec odmowy po przeniesieniu towaru dla konta bez roli; konto, któremu zabrano rolę, znika z listy |
| 6 | W-38 | Przypisanie trasy do klienta hurtowego szuka dziś punktu tylko starego rodzaju, więc klient z punktem dodanym w panelu nie widzi dostawy | Szukamy punktu obu rodzajów, jak w zakładce „Dostawy” klienta po N6; przy kilku punktach najstarszy | Dostawy do nowych klientów hurtowych trafiają do ich zakładki „Dostawy”; bez tego naprawa z N6 działa tylko dla dostaw założonych inną drogą |
| 7 | W-40 | Funkcja serwerowa edycji zamówienia hurtowego: Lovable może ją wdrożyć na starą bazę po synchronizacji, bez publikacji | Ta sama zasada co pytanie 1: woła nową funkcję bazy, a gdy jej nie ma, działa jak dziś, ale sprawdza błędy usuwania; nieużywany fragment z wklejaniem danych w zapytanie usuwamy | Edycja zamówienia działa na obu bazach; na nowej w jednej operacji; usunięty fragment nie zmienia działania |

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (pytanie, zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-34 (Z1), W-35 (Z2), W-37 (Z1), W-38 (Z1), W-39 (Z1) | Ekran woła nowe funkcje bazy z zapisem zapasowym na starej bazie; lista plików `src/` | Tak, pliki z tabeli „Pliki `src/` do zmiany” | pytanie 1 |
| 2 | W-34 (Z2) | Format numeru partii | Data produkcji (czas polski), skrót smaku, kolejny numer smaku w dniu, np. 20261206-pistacja-01 | pytanie 2 |
| 3 | W-36 (Z1) | Numer partii technicznej korekty | ADJ- i numer z tego samego licznika | pytanie 3 |
| 4 | W-35 (Z1) | Waga korekty ilości | Proporcjonalna; bez wagi pusta | pytanie 4 |
| 5 | W-37 (Z2), W-38 (Z2) | Lista kierowców | Tylko rola kierowcy albo logistyka; na starej bazie jak dziś | pytanie 5 |
| 6 | W-38 (Z3) | Punkt klienta hurtowego przy przypisaniu trasy | Obu rodzajów; przy kilku najstarszy | pytanie 6 |
| 7 | W-40 (Z1) | Funkcja serwerowa edycji zamówienia | Nowa funkcja bazy z zapisem zapasowym; martwy kod usunięty | pytanie 7 |
| 8 | W-34 (Z3) | Numer, gdy starsza wersja ekranu zapisuje partię na nowej bazie | Baza zawsze nadaje własny numer | zdecyduj sam |
| 9 | W-34 (Z4) | Martwy kod losowania numeru i nieużywany moduł demonstracyjny produkcji | Usuwamy; test martwej funkcji usunięty razem z nią | zdecyduj sam |
| 10 | W-35 (Z3) | Waga w zapisie zapasowym na starej bazie | Ta sama reguła wagi także w zapisie zapasowym | zdecyduj sam |
| 11 | W-36 (Z2) | Ekran korekt | Bez zmian, naprawa tylko w bazie | zdecyduj sam |
| 12 | W-38 (Z4), W-39 (Z3) | Zmiana stanu zamówienia bez zmienionego wiersza | Błąd i wycofanie operacji; 0 wierszy poprawne tylko, gdy zamówienie już było w stanie docelowym | zdecyduj sam |
| 13 | W-38 (Z5) | Kontrola rodzaju ruchu w funkcji załadunku (T-49) | Nieznany rodzaj odrzucany przed zapisem; sygnatura bez zmian | zdecyduj sam |
| 14 | W-39 (Z2) | Potwierdzenie odbioru też jedną operacją | Tak, te same reguły N6 | zdecyduj sam |
| 15 | W-40 (Z2) | Pusta lista pozycji przy edycji | Jak dziś: zamówienie bez pozycji i rezerwacji | zdecyduj sam |
| 16 | specyfikacja | B-609 w zleceniu N7 | Wyłączony: naprawiony w N3 (ADR-011); W-41/K5 pilnuje regresji | luka bez pytania |
| 17 | specyfikacja | Pozycje backlogu odesłane do N7 | Włączone i wyłączone według tabeli „Przegląd backlogu i rejestru” | luka bez pytania |
| 18 | specyfikacja | Numer pierwszej karty N7 | W-34, bo W-33 jest wymaganiem testowym N6 | luka bez pytania |
| 19 | W-37, W-38 | Data „dziś” punktu trasy w nowych funkcjach | Liczona jak dziś (przekazywana z ekranu); strefa czasu w N8 | luka bez pytania |
