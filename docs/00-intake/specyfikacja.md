# Specyfikacja: N3 polityki zapisu (klient B2B, odbiorca dostawy, raporty punktu)

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-05T16:30Z.

## Cel i kontekst

Problem: polityki RLS zapisu kilku tabel są szersze niż potrzebują ekrany aplikacji. Klient hurtowy
zapisuje ruchy magazynowe dowolnego typu (B-102), dopisuje pozycje zamówienia z dowolną ceną i do
zamówienia w dowolnym statusie (B-103, B-104) i zmienia dowolne kolumny rezerwacji (B-105). Odbiorca
dostawy (kierownik punktu, klient hurtowy) zmienia każdą kolumnę dostawy, w tym kierowcę i podpis
(B-106). Raport dzienny i raport braków punktu zapisuje każdy zalogowany dla dowolnego punktu (B-109).
Trigger blokujący ujemny stan liczy stan tylko z ruchów widocznych dla zapisującego (B-119), a dwa
równoległe wydania tej samej partii mogą razem zejść poniżej zera (B-609).

Stan obecny: `docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (wiersze B-102, B-103, B-104,
B-105, B-106, B-109, B-119, B-609, B-502 i N3 w „Kolejności napraw”), karty
`docs/00-analiza/funkcje/F-14.md`–`F-19.md` (ruchy magazynowe ról operacyjnych), `F-23.md`
(potwierdzanie odbioru), `F-24.md` (raport dzienny), `F-25.md`, `F-26.md` (zamówienia i anulowanie
klienta hurtowego), macierz `supabase/tests/rls_macierz.sql`. Poprzednie cykle: `docs/cykle/M1/`
(testy stanu obecnego, ADR-003), `docs/cykle/M2-n1-funkcje-bez-autoryzacji/` (N1, W-01–W-03,
ADR-005: wyjątek od Zasady M1 dla napraw), `docs/cykle/M3-n2-dane-dla-kont-bez-roli/` (N2, W-04–W-08,
ADR-007 `private.has_any_role()`, ADR-009 migracja zgodna wstecz niestosowana w chmurze).

Rezultat: każda rola zapisuje tylko to, czego używają jej ekrany. Zamówienia, pozycje i rezerwacje
klient hurtowy zmienia wyłącznie przez złożenie zamówienia (RPC) i anulowanie; odbiorca dostawy
potwierdza tylko odbiór; raport punktu zapisuje kierownik tego punktu (i zarząd); stan magazynu
pilnuje trigger niezależny od uprawnień zapisującego i odporny na równoległe wydania. Ekrany
wszystkich ról działają jak dziś, a testy, które w M1 dokumentowały te luki jako oczekiwane porażki,
są zwykłymi zielonymi testami regresji.

Ustalenia wejściowe (`docs/decyzje.md`): stara baza w chmurze bez zmian, repo publiczne, bez
publikacji w Lovable (2026-12-05); sprawdzenie ręczne dopiero po wszystkich naprawach (2026-12-05,
akceptacja N2); do rozważenia później macierz uprawnień ustawiana przez admina (2026-12-04).

### Numeracja wymagań

Wymagania N3 zaczynają się od W-09. `W-08` jest zajęte przez wymaganie testowe N2 (bez karty, kryteria
`W-08/K1..K5` w zamkniętym zadaniu #37), więc kolejny wolny numer to W-09 (skill `sh-intake`, „Tryb
M”: numeracja dalej, bo kryteria `W-NN/Kn` w zamkniętych issue zostają).

## Ograniczenia (decyzje właściciela, obowiązujące)

- Produkcja zostaje na Lovable; agent nie edytuje ani nie publikuje w Lovable.
- Stara baza Supabase w chmurze bez zmian: migracja N3 działa tylko lokalnie i w CI, nie jest
  stosowana w chmurze. Jeśli Lovable po synchronizacji zaproponuje zastosowanie migracji, właściciel
  jej nie zatwierdza.
- ADR-005 (wyjątek od Zasady M1 w zakresie autoryzacji planu), ADR-007 (`private.has_any_role()`),
  ADR-009 (jedna migracja zgodna wstecz, niestosowana w chmurze) obowiązują.
- Odbiór bez ręcznych scenariuszy: scenariusze odbioru N3 są weryfikowane w CI; właściciel sprawdzi
  aplikację ręcznie po wszystkich naprawach.
- Repo publiczne: w dokumentach i testach żadnych haseł, e-maili kont testowych, sekretów ani danych
  osobowych.

## Użytkownicy

| Grupa | Potrzeba | Uprawnienia zapisu po zmianie |
|---|---|---|
| Administrator, Prezes | Pełne zarządzanie, wejście do wszystkich paneli | Bez zmian (ruchy, pozycje, rezerwacje, raporty punktu dla dowolnego punktu) |
| Kierownik produkcji | Rejestracja i korekta partii | Bez zmian (ruchy magazynowe) |
| Magazyn | Wydania, zwroty, straty z mroźni | Bez zmian (ruchy magazynowe) |
| Logistyka, kierowca | Załadunek, dostawy, zwroty i straty z auta | Bez zmian (ruchy magazynowe, dostawy, rezerwacje logistyki) |
| Kierownik punktu | Potwierdzenie odbioru dostawy, raporty punktu | Potwierdzenie odbioru dostawy do swojego punktu tylko w polach potwierdzenia; raporty tylko swojego punktu; ruchy bez zmian |
| Klient hurtowy | Zamówienie, anulowanie, potwierdzenie odbioru | Zamówienie tylko przez złożenie zamówienia; zwolnienie rezerwacji własnego zamówienia; potwierdzenie odbioru tylko w polach potwierdzenia; traci zapis ruchów magazynowych, pozycji i rezerwacji wprost |
| Konto bez roli, osoba niezalogowana | Brak | Bez zmian (raporty punktu: traci zapis) |

## Zakres

W zakresie:

- zapis ruchów magazynowych tylko przez role operacyjne i zarząd; klient hurtowy bez zapisu (W-09);
- trigger stanu magazynu liczący stan z pełnej ewidencji niezależnie od uprawnień zapisującego oraz
  blokada równoległych wydań tej samej partii (W-10, B-119 i B-609);
- pozycje zamówienia hurtowego tylko przez złożenie zamówienia i panel zarządu (W-11);
- rezerwacje: klient hurtowy tylko zwalnia rezerwacje własnego zamówienia (W-12);
- odbiorca dostawy zmienia tylko pola potwierdzenia odbioru, zachowanie kierowcy bez zmian (W-13);
- raporty punktu tylko dla punktu, który zapisujący prowadzi (oraz zarząd) (W-14);
- jedna nowa migracja zgodna wstecz (istniejące pliki migracji bez zmian), przepisanie testów pgTAP z
  tymi B-NNN z oczekiwanej porażki na zwykłe testy, nowy test współbieżności B-609 (W-15);
- „Było → ma być” w kartach stanu obecnego F-23, F-24, F-25, F-26.

Poza zakresem:

- przepływ potwierdzenia odbioru kierowca/odbiorca, w tym B-502 i B-614 (zlecenie N6 po decyzji
  W-T31); N3 nie zmienia tego, co ustawia kierowca;
- typy ruchów magazynowych przypisane do ról i lokalizacji (np. kierownik punktu zapisuje ruch dla
  cudzego punktu) oraz macierz uprawnień ustawiana przez admina („Do potwierdzenia” nr 1);
- zmiany zamówienia klienta hurtowego (status, kolumny `b2b_orders`) i uprawnienia logistyki do
  zamówień (zlecenie N5); edycja zamówienia przez funkcję `update-b2b-order` i jej transakcja (B-615,
  N7);
- pozostałe operacje wieloetapowe bez transakcji (N7) i RPC SECURITY DEFINER bez kontroli roli, w tym
  `safe_dispatch_move` (N4);
- stosowanie migracji w starej bazie w chmurze i publikacja w Lovable (ograniczenia wyżej);
- zmiany ekranów i frontendu.

## Wymagania

### W-09: Ruchy magazynowe zapisują tylko role operacyjne (musi)

Jako właściciel chcę, żeby ruchy magazynowe zapisywały tylko role, które obsługują towar, aby klient
hurtowy nie mógł zdjąć towaru z mroźni ani dopisać go sobie.

- Given klient hurtowy, when zapisuje ruch magazynowy dowolnego typu wprost, then odmowa i brak ruchu
  (B-102).
- Given kierownik produkcji, magazyn, logistyka, kierowca, kierownik punktu, Administrator albo
  Prezes, when zapisują ruch z ekranu swojego panelu, then działa jak dziś.

### W-10: Stan magazynu pilnowany niezależnie od zapisującego i przy równoległych wydaniach (musi)

Jako właściciel chcę, żeby blokada ujemnego stanu liczyła stan z całej ewidencji i działała przy
równoległych wydaniach, aby żadna rola ani zbieg w czasie nie wydał więcej, niż jest w partii.

- Given dowolna rola z prawem zapisu ruchów, when wydaje z lokalizacji więcej niż stan partii, then
  odmowa „Niewystarczający stan magazynowy” (B-119).
- Given dwa równoczesne wydania tej samej partii z tej samej lokalizacji, każde w granicach stanu, a
  razem ponad stan, when oba się kończą, then przechodzi najwyżej tyle, ile jest w partii, a stan nie
  spada poniżej zera (B-609).

### W-11: Pozycje zamówienia hurtowego tylko przez zamówienie (musi)

Jako właściciel chcę, żeby pozycje zamówienia hurtowego powstawały tylko przy składaniu zamówienia
(z ceną smaku) i w panelu zarządu, aby klient nie dopisał pozycji z własną ceną ani do zamówienia
już realizowanego.

- Given klient hurtowy, when dopisuje pozycję do własnego zamówienia wprost (z dowolną ceną, w
  dowolnym statusie zamówienia), then odmowa (B-103, B-104).
- Given klient hurtowy, when składa zamówienie w panelu B2B, then pozycje zapisują się z ceną smaku
  jak dziś; Given Administrator albo Prezes, when edytuje zamówienie, then działa jak dziś.

### W-12: Rezerwacje zmienia system i zarząd, klient tylko je zwalnia (musi)

Jako właściciel chcę, żeby klient hurtowy nie zmieniał ilości ani nie wznawiał rezerwacji, aby
rezerwacje odpowiadały zamówieniom i nie blokowały towaru innym klientom.

- Given klient hurtowy, when zmienia ilość rezerwacji własnego zamówienia, wznawia rezerwację
  anulowanego zamówienia albo tworzy rezerwację wprost, then odmowa albo brak zmiany (B-105).
- Given klient hurtowy, when anuluje zamówienie w panelu B2B, then zamówienie ma status anulowane, a
  jego rezerwacje są nieaktywne jak dziś.

### W-13: Odbiorca dostawy potwierdza tylko odbiór (musi)

Jako właściciel chcę, żeby odbiorca dostawy (kierownik punktu, klient hurtowy) mógł zmienić w dostawie
tylko potwierdzenie odbioru, aby nie przepinał kierowcy ani nie podmieniał podpisu.

- Given kierownik punktu albo klient hurtowy, when zmienia w dostawie do swojej lokalizacji kierowcę,
  podpis albo inne pole poza potwierdzeniem odbioru, then odmowa albo brak zmiany (B-106).
- Given ten sam odbiorca, when potwierdza odbiór na ekranie „Dostawy”, then działa jak dziś; Given
  kierowca, when oznacza swoją dostawę jako dostarczoną, then działa jak dziś (bez zmian do decyzji
  W-T31).

### W-14: Raporty punktu tylko dla własnego punktu (musi)

Jako właściciel chcę, żeby raport dzienny i raport braków punktu zapisywał kierownik tego punktu
(oraz zarząd), aby inne konta nie fałszowały danych punktów.

- Given rola inna niż kierownik punktu i zarząd albo konto bez roli, when zapisuje raport punktu,
  then odmowa (B-109).
- Given kierownik punktu, when zapisuje raport dla punktu, którego nie prowadzi, albo przenosi swój
  raport na cudzy punkt, then odmowa; Given kierownik punktu, when zapisuje raport swojego punktu,
  then działa jak dziś.
- Given konto wpisane jako kierownik punktu, któremu odebrano rolę kierownika punktu, when zapisuje
  albo poprawia raport tego punktu, then odmowa (liczy się aktualna rola razem z przypisaniem).

### W-15: Testy N3 jako zwykłe testy regresji (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby testy luk N3 były zwykłymi zielonymi testami, aby powrót luki czerwienił
CI, a regresja ról była widoczna.

- W-15/K1: Given `supabase/tests/`, when szukamy `todo` z B-102, B-103, B-104, B-105, B-106, B-109,
  B-119, then nie ma żadnego, a asercje z tymi numerami istnieją jako zwykłe testy i są zielone w
  jobie `baza`.
- W-15/K2: Given `rls_macierz.sql`, when zmiana jest gotowa, then tabela `luki` jest pusta (bez
  wpisów B-102 i B-109), kolumna `dostep` opisuje stan po zmianie, a komórki ról, które według kart
  W-09–W-14 zachowują dostęp, są takie jak przed zmianą.
- W-15/K3: Given `tests/integracja/`, when zmiana jest gotowa, then istnieje zwykły test współbieżności
  z B-609 w nazwie (W-10/K3) i jest zielony w jobie `integracja`.
- W-15/K4: Given oznaczenia innych błędów (np. B-502 `test.fail()` w e2e F-23, B-114, B-117, B-120),
  when zmiana jest gotowa, then zostają bez zmian względem `origin/main`.
- W-15/K5: Given pełny przebieg CI na PR, when joby `lint`, `typecheck`, `test`, `baza`, `integracja`,
  `e2e` (chromium, webkit), `gitleaks` się kończą, then wszystkie są zielone, a `db advisors` nie ma
  nowych ostrzeżeń względem ostatniego przebiegu na `main`.
- W-15/K6: Given karty stanu obecnego F-23, F-24, F-25, F-26, when zmiana jest gotowa, then mają
  wypełnione „Było → ma być” z kryteriami W-09–W-14.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-09 | `funkcje/W-09.md` | pelna (uprawnienia) | brak designu; panele produkcji, magazynu, logistyki bez zmian (F-14–F-19) |
| W-10 | `funkcje/W-10.md` | skrocona (bez ekranu, reguła bazy) | nie dotyczy: komunikat błędu jak dziś |
| W-11 | `funkcje/W-11.md` | pelna (uprawnienia, ceny) | brak designu; panel B2B i panel zarządu bez zmian (F-25, F-09) |
| W-12 | `funkcje/W-12.md` | pelna (uprawnienia) | brak designu; panel B2B, anulowanie bez zmian (F-26) |
| W-13 | `funkcje/W-13.md` | pelna (uprawnienia, podpis odbiorcy) | brak designu; ekrany „Dostawy” punktu i klienta hurtowego bez zmian (F-23) |
| W-14 | `funkcje/W-14.md` | skrocona (aplikacja nie ma ekranu raportu, F-24) | nie dotyczy: brak ekranu |
| W-15 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana tylko w migracji SQL, testach i
kartach stanu obecnego.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | pgTAP (`supabase/tests/`, job `baza`: migracje na czystej bazie, `db lint`, `db advisors`); Vitest integracyjny (`tests/integracja/`, job `integracja`, w tym test współbieżności B-609); regresja e2e wszystkich paneli (Playwright, job `e2e`, chromium i webkit) |
| Dodatkowe punkty DoD | Brak `todo` z numerami N3; tabela `luki` pusta; komórki ról zachowujących dostęp bez zmian; nowa migracja bez zmiany istniejących plików; `katalog.sql` z nowymi sumami tylko zmienionych polityk i funkcji |
| Ograniczenia runnera | Lokalnie `shctl db test` (pgTAP) poza sandboxem; integracja i e2e tylko w CI |
| Kroki ręczne właściciela | Checkpoint specyfikacji i planu, odbiór w CI; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Bez zmian: kontrakt z `AGENTS.md`; nowe wyrażenia polityk zapisu i reguły zapisu w bazie (polityki, triggery albo granty) jedną nową migracją SQL; funkcja stanu jako SECURITY DEFINER z pustym `search_path` | Zgodne z raportem M1 („zamówienia i rezerwacje tylko przez RPC; trigger stanu jako SECURITY DEFINER”) i z wzorcem N2 (ADR-007, ADR-009); frontend bez zmian, bo ekrany już używają RPC i dozwolonych pól |
| Alternatywa | Przeniesienie wszystkich zapisów ruchów, potwierdzeń i raportów do nowych RPC z kontrolą roli i zmiana hooków `src/` | Większa zmiana frontendu i ryzyko regresji wszystkich paneli przy zleceniu bez zmian ekranów; sensowna razem z N6 i N7 (operacje w transakcji) |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002). Migracja nie
jest stosowana w chmurze w tym zleceniu.

## Design

Nie dotyczy: zmiana nie zmienia ekranów. Panele produkcji, magazynu, logistyki, punktu i klienta
hurtowego działają jak w F-14–F-26; właściciel nic nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Checkpoint specyfikacji (lista „Do potwierdzenia” niżej) i planu; odbiór na podstawie CI.
- Nic w panelu Supabase ani w Lovable. Jeżeli Lovable po synchronizacji zaproponuje zastosowanie
  nowej migracji w bazie, nie zatwierdzać.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak | Minimum M. ADR w 04-plan: polityki zapisu N3 (ruchy, pozycje, rezerwacje, dostawy, raporty punktu) i trigger stanu. Wiadomo: INSERT `inventory_moves` dopuszcza `b2b_client` (migracja „BUG-015”, dziś nieużywane przez ekrany); `b2b_order_items` i `b2b_reservations` mają INSERT/UPDATE klienta przez własność zamówienia; `delivery_points` ma UPDATE odbiorcy bez ograniczenia kolumn, a kierowca i odbiorca są tą samą rolą Postgres (`authenticated`), więc sam grant kolumnowy ograniczyłby też kierowcę; raporty punktu mają politykę ALL `reported_by = auth.uid()`, a `is_pos_leader_for_location` sprawdza tylko przypisanie do punktu, nie aktualną rolę; `check_negative_stock` jest INVOKER bez `search_path`. Plan rozstrzyga: mechanizm per tabela (wyrażenie polityki, trigger BEFORE UPDATE czy grant), zachowanie testów „bez zmian” (no-op UPDATE w macierzy, F-26 zwolnienie rezerwacji, F-23 potwierdzenie odbiorcy), blokadę równoległych wydań (blokada wiersza albo `pg_advisory_xact_lock`), nowe sumy `katalog.sql`, dowód „bez regresji” (macierz ról, e2e wszystkich paneli) |
| Płatności | nie | — (cena pozycji B-103 to dane zamówienia, nie płatność) |
| Dane osobowe | nie | Zmiana tylko zawęża zapis; podpis odbiorcy w dostawie przestaje być zmienialny przez odbiorcę, nowego przetwarzania nie ma |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | do ustalenia | Minimum M. ADR w 04-plan: nowa migracja N3 zgodna wstecz, niestosowana w chmurze (jak ADR-009). Wiadomo: migracje z repo trafiają do Lovable przez synchronizację GitHuba; frontend się nie zmienia, więc obecna wersja aplikacji musi działać na nowym schemacie dla wszystkich ról. Plan rozstrzyga: zgodność wstecz (hooki `src/` z mapy w W-09, W-12, W-13), kolejność po migracji N2, zapis ryzyka synchronizacji |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy; klucze lokalne z `supabase status` w CI |

Ryzyko przyjęte przez właściciela (ograniczenia wyżej): stara baza w chmurze zachowuje luki N3 do
czasu nowej bazy produkcyjnej.

Ryzyko regresji: hooki frontendu zapisują wprost do tych tabel (mapa w kartach W-09, W-12, W-13); po
zmianie część zapisów, których ekrany nie używają, kończy się odmową albo zmianą 0 wierszy. Dowód:
job `e2e` wszystkich paneli i komórki macierzy ról zachowujących dostęp.

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 1 (jedna migracja i te same pliki testów pgTAP; podział dałby konflikty w `rls_macierz.sql` i `katalog.sql`); test współbieżności B-609 w tym samym zadaniu |
| Czas kalendarzowy | 1–2 dni robocze z review i CI |
| Czas właściciela | ok. 30 min (checkpoint specyfikacji i planu, odbiór na podstawie CI) |

## Tryb procesu

Tryb M (zlecono 2026-12-05T16:30Z): zmiana polityk RLS i migracja to obszary ryzyka, a proces wymaga
dla nich trybu M bez podziału na S.

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-09 (Z1) | Czy przy okazji przypisujemy typy ruchów do ról (np. kierownik punktu tylko sprzedaż i korekta, tylko dla swojego punktu)? | Nie w N3: odcinamy tylko klienta hurtowego; mapa ról i typów ruchów z karty W-09 jest wejściem do przyszłej macierzy uprawnień | luka, pytanie do checkpointu |
| 2 | W-11 (Z1) | Czy klient hurtowy może sam zmieniać złożone zamówienie (dopisywać pozycje)? | Nie: pozycje powstają tylko przy składaniu zamówienia z ceną smaku; zmianę zamówienia robi zarząd w panelu jak dziś; klient może anulować | luka, pytanie do checkpointu |
| 3 | W-12 (Z1) | Co klient hurtowy może robić z rezerwacjami? | Tylko zwolnić rezerwacje własnego zamówienia (jak przy anulowaniu); nie tworzy ich wprost, nie zmienia ilości i nie wznawia; dzisiejszy test „klient rezerwuje do swojego zamówienia” zmienia oczekiwanie na odmowę | luka, pytanie do checkpointu |
| 4 | W-13 (Z1) | Co odbiorca dostawy może zmienić w dostawie? | Tylko potwierdzenie odbioru i jego czas; kierowca działa jak dziś, a przepływ dwuetapowy (kto i kiedy potwierdza) rozstrzyga decyzja W-T31 w zleceniu N6 | luka, pytanie do checkpointu |
| 5 | W-14 (Z1) | Czy Administrator i Prezes zapisują raporty dowolnego punktu? | Tak, jak dziś (mają wejście do panelu punktu); kierownik punktu tylko dla punktów, które prowadzi; pozostałe role i konta bez roli nie | luka, pytanie do checkpointu |
| 6 | W-10 (Z1) | B-609 (wyścig równoległych wydań) w N3 czy w N7 | W N3: ta sama funkcja triggera jest przepisywana dla B-119, blokada to mała zmiana w tej samej migracji, a jej brak wymagałby drugiej zmiany funkcji i sum w `katalog.sql` w N7; test w istniejącym wzorcu `b2b-wspolbieznosc.test.ts` | luka bez pytania (zdecyduj sam) |
| 7 | W-12 (Z2) | Czy klient zwalnia rezerwacje tylko zamówienia anulowanego? | Bez nowego warunku statusu: zwolnienie rezerwacji własnego zamówienia jak dziś (test F-26 bez zmian); dodatkowe reguły po decyzji o macierzy uprawnień | luka bez pytania (zdecyduj sam) |
| 8 | W-13 (Z2) | Czy odbiorca może cofnąć potwierdzenie odbioru? | Jak dziś (N3 ogranicza kolumny, nie zmienia reguł wartości); reguły potwierdzenia rozstrzyga N6 po W-T31 | luka bez pytania (zdecyduj sam) |
| 9 | W-09 (Z2), W-11 (Z2), W-12 (Z3), W-13 (Z3) | Komunikat odrzuconego zapisu | Ogólna odmowa z bazy bez nowego tekstu na ekranie; ekrany nie wykonują odrzucanych zapisów | luka bez pytania (zdecyduj sam) |
| 10 | W-14 (Z2) | Zmiana istniejącego raportu | Te same zasady co zapis: raport nie może trafić na punkt, którego zapisujący nie prowadzi | luka bez pytania (zdecyduj sam) |
| 13 | W-14 (Z3) | Konto, któremu odebrano rolę kierownika punktu, a które nadal jest wpisane przy punkcie | Nie zapisuje ani nie poprawia raportów: warunek to aktualna rola kierownika punktu i przypisanie do punktu jednocześnie; zarząd według aktualnej roli | luka bez pytania (zdecyduj sam) |
| 11 | W-15 | Karty stanu obecnego nie opisują tych luk | Zadanie dopisuje „Było → ma być” w F-23, F-24, F-25, F-26 | luka bez pytania (zdecyduj sam) |
| 12 | specyfikacja | Numer pierwszej karty N3 | W-09, bo W-08 jest wymaganiem testowym N2 z kryteriami w zamkniętym zadaniu #37 | luka bez pytania (zdecyduj sam) |
