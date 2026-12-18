# Instrukcja: Prezes

Prezes widzi całą firmę: stan mroźni, zamówienia hurtowe, zapotrzebowania punktów, trasy i stan każdego punktu, a liczby
zmieniają się na żywo. Pracuje w panelu administratora i ma te same widoki co administrator, poza widokiem
„Uprawnienia”. Może też zarządzać kontami, katalogiem i korektami.

Logowanie i zasady wspólne dla wszystkich ról są w [spisie treści](README.md).

## Menu

Po zalogowaniu otwiera się „Pulpit”. Na komputerze menu jest stale po lewej stronie, na mniejszym ekranie otwierasz je
przyciskiem „Menu”. Administrator może wyłączyć Prezesowi pojedyncze widoki: znikają wtedy z menu, a kafle Pulpitu, które
do nich prowadzą, są wyszarzone.

| Grupa | Widok | Co tu robisz |
|---|---|---|
| Operacje | [Pulpit](#admin-pulpit) | Sprawdzasz sprawy do decyzji i liczby dnia |
| Operacje | [Zamówienia B2B](#admin-zamowienia_b2b) | Śledzisz zamówienia hurtowe, poprawiasz ilości, anulujesz |
| Operacje | [Zamówienia POS](#admin-zamowienia_pos) | Śledzisz zapotrzebowania punktów |
| Operacje | [Trasy](#admin-trasy) | Przeglądasz rejestr dostaw |
| Operacje | [Mroźnia](#admin-mroznia) | Sprawdzasz stan mroźni i to, co widzą klienci hurtowi |
| Stany | [Stan POS](#admin-stan_pos) | Sprawdzasz stan, inwentaryzacje i braki punktów |
| Stany | [Stan globalny](#admin-stan_globalny) | Widzisz stan każdego smaku w każdej lokalizacji |
| Stany | [Magazyn suchy](#admin-magazyn_suchy) | Sprawdzasz produkty suche i braki w punktach |
| Katalog | [Produkty](#admin-produkty) | Zarządzasz smakami |
| Katalog | [Lokalizacje](#admin-lokalizacje) | Zarządzasz punktami, autami i kierownikami |
| Katalog | [Mapa punktów](#admin-mapa_punktow) | Oglądasz punkty i klientów na mapie |
| Katalog | [Alokacje](#admin-alokacje) | Ustawiasz limity klientów hurtowych |
| Kontrola | [Dziennik](#admin-dziennik) | Przeglądasz wszystkie operacje |
| Kontrola | [Korekty](#admin-korekty) | Poprawiasz stan mroźni |
| Kontrola | [Bezpieczeństwo](#admin-bezpieczenstwo) | Blokujesz partie |
| Kontrola | [Porządkowanie](#admin-porzadkowanie) | Ukrywasz stare, zawieszone rekordy |
| System | [Użytkownicy](#admin-uzytkownicy) | Zakładasz konta i nadajesz role |
| System | [Konfig. POS](#admin-konfiguracja_pos) | Ustawiasz pojemność i stany optymalne punktów |
| Pomoc | Instrukcja | Ta instrukcja i instrukcje innych ról |

## Śledź łańcuch dostaw na żywo

To główny przebieg Prezesa: nie klikasz, tylko patrzysz. Otwórz potrzebne widoki (możesz w kilku kartach przeglądarki) i
nie odświeżaj ich: zmiany pojawią się same w ciągu kilku sekund.

1. Produkcja rejestruje partię: rośnie kafel „Mroźnia PEŁNE” na Pulpicie i liczba smaku w widoku „Mroźnia”.
2. Klient hurtowy składa zamówienie: w widoku „Zamówienia B2B” jest nowy wiersz, a w kaflu „B2B Złożone” większa
   liczba.
3. Kierownik punktu zapisuje inwentaryzację z brakami: w widoku „Zamówienia POS” jest nowy wiersz, a w widoku „Stan
   POS” liczba braków.
4. Logistyka albo kierowca przyjmuje, pakuje i ładuje zamówienie na auto wybranego kierowcy: zmieniają się etapy
   na Pulpicie, a „Mroźnia PEŁNE” maleje.
5. Kierowca wydaje towar, a odbiorca (punkt albo klient hurtowy) potwierdza dostawę w swoim widoku „Dostawy”: w
   widoku „Stan POS” rośnie zajętość, a w widoku „Stan globalny” kolumna punktu.

Wydania, załadunki i dostawy tylko przesuwają towar między lokalizacjami, więc nie zmieniają „SUMY” w widoku „Stan
globalny”.

## Pulpit {#admin-pulpit}

Najważniejszy ekran Prezesa: sprawy do decyzji i liczby dnia.

**Jak wejść:** widok otwiera się po zalogowaniu. Z innego widoku: menu, grupa „Operacje”, „Pulpit”.

![Pulpit Prezesa: liczba spraw do decyzji, karta Wymaga uwagi i etapy zamówień B2B](zrzuty/admin/pulpit.png)

- Nagłówek: data i liczba spraw, np. „2 sprawy wymagają decyzji” albo „brak spraw do decyzji”.
- „Wymaga uwagi”: zamówienia hurtowe czekające na akceptację, aktywne zamówienia punktów i alerty (np. zablokowana
  partia).
- „Zamówienia B2B — etapy”: ile zamówień jest w każdym etapie.
- Kafle: „Mroźnia PEŁNE”, „Mroźnia RESZTKI”, „Całkowity Stan”, „Wartość Magazynu”, „B2B Złożone”, „B2B Przyjęte / W
  trasie”, „Alerty”, „POS Aktywne”, „Dostawy w trasie”, „Braki Suche”.

### Zacznij dzień

1. W karcie „Wymaga uwagi” kliknij „Przejrzyj” przy sprawie. Otworzy się właściwy widok.
2. Załatwiony alert zamknij przyciskiem z ptaszkiem. Pojawi się komunikat „Alert usunięty”.
3. Sprawdź kafle i kliknij „Szczegóły” tam, gdzie liczba cię zaskakuje.

**Przejścia:** między innymi do widoków [Zamówienia B2B](#admin-zamowienia_b2b), [Mroźnia](#admin-mroznia) i
[Trasy](#admin-trasy). Przycisk „Korekta” otwiera widok [Korekty](#admin-korekty), a „Dodaj smak” widok
[Produkty](#admin-produkty).

## Zamówienia B2B {#admin-zamowienia_b2b}

Wszystkie zamówienia klientów hurtowych. Przyjmowaniem i pakowaniem zajmuje się Logistyka.

**Jak wejść:** menu, grupa „Operacje”, „Zamówienia B2B” albo etap zamówień na Pulpicie.

![Widok Zamówienia B2B: filtry i tabela z numerem, klientem, datą dostawy, statusem i akcjami](zrzuty/admin/zamowienia_b2b.png)

Listę zawęzisz filtrem „Aktywne”, „Historia”, „Archiwalne”, „Wszystkie” i listą „Wszystkie statusy”.

### Popraw ilości w zamówieniu

Poprawisz tylko zamówienie ze statusem „Złożone”.

1. Kliknij numer zamówienia, a potem „Edytuj”.
2. W oknie „Edycja zamówienia B2B” zmień ilości (muszą być większe od zera).
3. Kliknij „Zapisz Zmiany”. Pojawi się komunikat „Zaktualizowano ilości w zamówieniu”.

### Anuluj zamówienie

1. Kliknij „Anuluj” przy zamówieniu złożonym, przyjętym albo spakowanym.
2. W oknie „Anulować zamówienie?” kliknij „Anuluj zamówienie”. Zarezerwowany towar wróci do puli.
3. Pojawi się komunikat „Zaktualizowano” z nowym statusem.

**Przejścia:** zamówienie w drodze zobaczysz w widoku [Trasy](#admin-trasy), a limity klienta w widoku
[Alokacje](#admin-alokacje).

## Zamówienia POS {#admin-zamowienia_pos}

Zapotrzebowania punktów. Powstają same po inwentaryzacji z brakami.

**Jak wejść:** menu, grupa „Operacje”, „Zamówienia POS”.

![Widok Zamówienia POS: tabela Zapotrzebowania POS z punktem, datą, statusem i pozycjami](zrzuty/admin/zamowienia_pos.png)

### Sprawdź, czego potrzebuje punkt

1. Znajdź punkt i dzień w tabeli.
2. Odczytaj status: „Złożone”, „Przyjęte”, „Gotowe”, „W dostawie”, „Dostarczone”, „Częściowe” albo „Anulowane”.
3. W kolumnie „Pozycje” sprawdź braki.

**Przejścia:** stan punktu jest w widoku [Stan POS](#admin-stan_pos), a dostawa w widoku [Trasy](#admin-trasy).

## Trasy {#admin-trasy}

„Rejestr Dostaw” wszystkich kierowców.

**Jak wejść:** menu, grupa „Operacje”, „Trasy”.

![Widok Trasy: Rejestr Dostaw z licznikami, zakładkami Wszystkie, POS i B2B oraz kartami w drodze](zrzuty/admin/trasy.png)

### Sprawdź, czy towar dotarł

1. Wybierz zakładkę „Wszystkie”, „POS” albo „B2B”.
2. Znajdź kartę z odbiorcą i kierowcą.
3. Odczytaj stan: „W drodze” (towar na aucie, czeka na potwierdzenie odbiorcy) albo „Potw.” (odbiorca potwierdził
   dostawę).

Dostawę potwierdza wyłącznie odbiorca. Stan „Dost.” mają tylko stare dostawy, zapisane przed tą zmianą.

**Przejścia:** po potwierdzeniu dostawy stan rośnie w widoku [Stan POS](#admin-stan_pos).

## Mroźnia {#admin-mroznia}

„Mroźnia Centralna”: stan każdego smaku i to, co z niego widzą klienci hurtowi.

**Jak wejść:** menu, grupa „Operacje”, „Mroźnia”.

![Widok Mroźnia: smaki z kolumnami PEŁNE, RESZTKI, B2B Widoczne, Rezerw. i Dostępne oraz przełącznikiem B2B](zrzuty/admin/mroznia.png)

### Sprawdź stan i dostępność smaku

1. Odczytaj „PEŁNE” i „RESZTKI” (stan), „Rezerw.” (towar w zamówieniach) i „Dostępne”.
2. Przełącznikiem „B2B” włącz albo wyłącz smak dla klientów hurtowych.
3. W polu „B2B Widoczne” wpisz, ile sztuk mają widzieć klienci. Zmiana zapisuje się od razu.

**Przejścia:** błędny stan poprawisz w widoku [Korekty](#admin-korekty). Stan we wszystkich miejscach pokazuje
[Stan globalny](#admin-stan_globalny).

## Stan POS {#admin-stan_pos}

Stan, inwentaryzacje i braki wszystkich punktów sprzedaży.

**Jak wejść:** menu, grupa „Stany”, „Stan POS”.

![Widok Stan POS: filtry, liczniki statusów i lista punktów z zajętością i przyciskiem Szczegóły](zrzuty/admin/stan_pos.png)

### Znajdź punkt bez dzisiejszej inwentaryzacji

1. W filtrach „Status” i „Inwentaryzacja” zostaw „Wszystkie”.
2. W kolumnie „Ostatnia inwentaryzacja” znajdź punkty z datą wcześniejszą niż dzisiejsza albo z napisem „Brak”.
3. Kliknij „Szczegóły” przy punkcie. Zobaczysz witrynę, szafę i braki.
4. Skontaktuj się z kierownikiem punktu.

Filtr „Starsze niż 24h” pokazuje tylko punkty z dawnym spisem. Pomija punkty bez żadnej inwentaryzacji („Brak”) i te,
które robiły ją wczoraj, ale mniej niż 24 godziny temu.

Przy punkcie widać zajętość, puste kuwety i liczbę braków, np. „2 braki”.

**Przejścia:** zapotrzebowanie punktu jest w widoku [Zamówienia POS](#admin-zamowienia_pos), a jego ustawienia w widoku
[Konfig. POS](#admin-konfiguracja_pos).

## Stan globalny {#admin-stan_globalny}

„Globalny Stan Magazynowy”: smaki w wierszach, lokalizacje w kolumnach. Widok tylko do odczytu.

**Jak wejść:** menu, grupa „Stany”, „Stan globalny”.

![Widok Stan globalny: tabela ze smakami w wierszach, lokalizacjami w kolumnach i sumami](zrzuty/admin/stan_globalny.png)

### Sprawdź, ile towaru jest w firmie

1. Znajdź smak i odczytaj kolumnę „SUMA”.
2. Porównaj lokalizacje: zero jest czerwone, mała liczba pomarańczowa.

Stan punktu uwzględnia dostawy po ostatniej inwentaryzacji.

**Przejścia:** ruchy towaru są w widoku [Dziennik](#admin-dziennik), a szczegóły punktu w widoku
[Stan POS](#admin-stan_pos).

## Magazyn suchy {#admin-magazyn_suchy}

Produkty suche (np. wafle, kubki) i ich braki w punktach.

**Jak wejść:** menu, grupa „Stany”, „Magazyn suchy”.

![Widok Magazyn suchy: zakładki Produkty i Braki, lista produktów i przycisk Dodaj](zrzuty/admin/magazyn_suchy.png)

### Sprawdź braki i dodaj produkt

1. Otwórz zakładkę „Braki” i sprawdź, czego brakuje w punktach.
2. Żeby dodać produkt, w zakładce „Produkty” kliknij „Dodaj”.
3. W oknie „Nowy produkt suchy” wpisz „Nazwa” i „Ilość optymalna” i kliknij „Zapisz”. Pojawi się komunikat „Dodano
   produkt”.

**Przejścia:** ilość optymalną dla jednego punktu ustawisz w widoku [Konfig. POS](#admin-konfiguracja_pos).

## Produkty {#admin-produkty}

„Słownik Produktów”: wszystkie smaki z ceną, kategorią i statusem.

**Jak wejść:** menu, grupa „Katalog”, „Produkty” albo „Dodaj smak” na Pulpicie.

![Widok Produkty: Słownik Produktów z tabelą smaków i przyciskiem Dodaj smak](zrzuty/admin/produkty.png)

### Dodaj smak

1. Kliknij „DODAJ SMAK”.
2. W oknie „Nowy Smak” wpisz „Nazwa smaku”, wybierz „Kategoria” i uzupełnij cenę oraz wagę.
3. Jeśli smak mają kupować klienci hurtowi, zaznacz „Dostępny dla klientów B2B”.
4. Kliknij „DODAJ SMAK”. Pojawi się komunikat „Smak dodany!”.

### Wycofaj smak albo zmień nazwę

1. Żeby wycofać smak, kliknij znacznik „Aktywny”. Zmieni się na „Nieaktywny”.
2. Żeby zmienić nazwę, kliknij trzy kropki przy smaku, wybierz „Edytuj nazwę”, wpisz nazwę i kliknij „Zapisz”.

„Usuń” w tym samym menu pyta o potwierdzenie. Smaku z historią nie da się usunąć („Zablokowano usunięcie”). Na mniejszym
ekranie zamiast trzech kropek są przyciski „Edytuj” i „Usuń”.

**Przejścia:** dostępność smaku dla klientów ustawisz w widoku [Mroźnia](#admin-mroznia).

## Lokalizacje {#admin-lokalizacje}

Punkty sprzedaży, punkty klientów hurtowych, mroźnie, magazyny suche i auta.

**Jak wejść:** menu, grupa „Katalog”, „Lokalizacje”.

![Widok Lokalizacje: sekcje punktów, mroźni i pojazdów z ikonami ołówka i kosza](zrzuty/admin/lokalizacje.png)

### Dodaj lokalizację

1. Kliknij „Dodaj”.
2. W oknie „Dodaj lokalizację” wpisz „Nazwa” i „Adres” i wybierz „Typ”. Dla punktu B2B wybierz „Klient B2B”.
3. Dla punktu sprzedaży i punktu B2B możesz kliknąć „Znajdź na mapie” i ustawić pinezkę.
4. Kliknij „Dodaj”. Pojawi się komunikat „Dodano lokalizację”.

### Przypisz kierownika albo kierowcę

1. Kliknij ikonę ołówka przy punkcie albo aucie.
2. Wybierz osobę z listy. Pole pokazuje obecną osobę, a „— Brak —” usuwa przypisanie.
3. Kliknij „Zapisz”. Pojawi się komunikat „Zapisano lidera lokalizacji”.

### Popraw pinezkę punktu

1. Kliknij ikonę ołówka przy punkcie.
2. Kliknij „Znajdź na mapie” albo właściwe miejsce na mapie. Pinezkę możesz przeciągnąć.
3. Kliknij „Zapisz”. Pojawi się komunikat „Zapisano lokalizację”. Kierowca zobaczy zmianę od razu.

Ikona kosza usuwa lokalizację po potwierdzeniu w oknie „Usunąć lokalizację?”. Lokalizacji z historią nie da się usunąć.

**Przejścia:** wszystkie pinezki zobaczysz w widoku [Mapa punktów](#admin-mapa_punktow). Konto kierownika założysz w
widoku [Użytkownicy](#admin-uzytkownicy).

## Mapa punktów {#admin-mapa_punktow}

Punkty sprzedaży i klienci hurtowi na jednej mapie. Niczego tu nie zmieniasz.

**Jak wejść:** menu, grupa „Katalog”, „Mapa punktów”.

![Widok Mapa punktów: filtry rodzaju i pinezki P oraz B na mapie](zrzuty/admin/mapa_punktow.png)

### Obejrzyj punkty

1. Nad mapą wybierz „Wszystkie”, „POS” albo „B2B”.
2. Kliknij pinezkę („P” to punkt sprzedaży, „B” to klient B2B). Zobaczysz nazwę, adres i przycisk „Szczegóły”.
3. Pod mapą sprawdź listę „Bez miejsca na mapie:”: te punkty nie mają jeszcze pinezki.

**Przejścia:** pinezkę ustawiasz w widoku [Lokalizacje](#admin-lokalizacje).

## Alokacje {#admin-alokacje}

Limity: ile kuwet smaku może zamówić klient hurtowy w tygodniu albo miesiącu. Klient z limitami widzi tylko smaki z
limitem.

**Jak wejść:** menu, grupa „Katalog”, „Alokacje”.

![Widok Alokacje: tabela limitów z kolumnami Klient, Smak, Limit i Okres](zrzuty/admin/alokacje.png)

### Ustaw limit klienta

1. Kliknij „Dodaj”.
2. W oknie „Dodaj alokację” wybierz „Klient B2B” i „Smak”, wpisz „Limit (kuwety)” i wybierz „Okres”.
3. Kliknij „Dodaj alokację”. Pojawi się komunikat „Alokacja dodana”.

Limit usuniesz ikoną kosza i przyciskiem „Usuń” w oknie „Usunąć alokację?”.

**Przejścia:** zamówienia klienta są w widoku [Zamówienia B2B](#admin-zamowienia_b2b).

## Dziennik {#admin-dziennik}

„Dziennik operacji”: kto, kiedy i jaki towar przesunął. Nic tu nie zmienisz.

**Jak wejść:** menu, grupa „Kontrola”, „Dziennik”.

![Widok Dziennik: lista operacji magazynowych z filtrem typu operacji](zrzuty/admin/dziennik.png)

### Sprawdź, co się stało z towarem

1. W filtrze „Typ operacji” wybierz np. „Strata” albo „Korekta”.
2. Odczytaj datę, użytkownika, produkt, partię, ilość, źródło i cel.

Dziennik nie odświeża się na żywo: odśwież stronę, żeby zobaczyć najnowsze operacje.

**Przejścia:** błędny stan poprawisz w widoku [Korekty](#admin-korekty).

## Korekty {#admin-korekty}

Ręczna zmiana stanu mroźni centralnej, gdy liczby nie zgadzają się z rzeczywistością.

**Jak wejść:** menu, grupa „Kontrola”, „Korekty” albo „Korekta” na Pulpicie.

![Widok Korekty: zakładki Szybka korekta, Inwentaryzacja i Historia oraz Podgląd zmiany](zrzuty/admin/korekty.png)

### Popraw stan jednego smaku

1. W zakładce „Szybka korekta” wybierz „Smak”, „Typ partii” i „Tryb”: „SET (nowa wartość)” albo „DELTA ±”.
2. Wpisz liczbę i „Powód korekty” (co najmniej 3 znaki).
3. Sprawdź „Podgląd zmiany” i kliknij „Zapisz korektę”.
4. W oknie „Potwierdź korektę” kliknij „Zatwierdź”. Pojawi się komunikat „Korekta zapisana”.

„Konflikt z rezerwacjami B2B” znaczy, że nowy stan jest niższy niż towar w zamówieniach. Wymuszaj taką korektę tylko, gdy
jesteś pewien.

Cały spis mroźni zapiszesz w zakładce „Inwentaryzacja”, a wcześniejsze korekty są w zakładce „Historia”.

**Przejścia:** nowy stan zobaczysz w widoku [Mroźnia](#admin-mroznia), a operację w widoku
[Dziennik](#admin-dziennik).

## Bezpieczeństwo {#admin-bezpieczenstwo}

Blokada partii, której nie wolno wydać.

**Jak wejść:** menu, grupa „Kontrola”, „Bezpieczeństwo”.

![Widok Bezpieczeństwo: lista Aktywne partie z przyciskami Zablokuj](zrzuty/admin/bezpieczenstwo.png)

### Zablokuj albo odblokuj partię

1. Na liście „Aktywne partie” kliknij „Zablokuj” przy partii.
2. W oknie „Zablokuj partię” wpisz „Powód blokady *” i kliknij „Potwierdź blokadę”. Pojawi się komunikat „Partia
   zablokowana”.
3. Żeby cofnąć blokadę, na liście „Zablokowane partie” kliknij „Odblokuj” i potwierdź w oknie „Odblokować partię?”.

**Przejścia:** alert o blokadzie jest w widoku [Pulpit](#admin-pulpit).

## Porządkowanie {#admin-porzadkowanie}

Stare zamówienia i dostawy, które zawisły w toku.

**Jak wejść:** menu, grupa „Kontrola”, „Porządkowanie”.

![Widok Porządkowanie: liczniki i zakładki starych zamówień B2B, POS i dostaw](zrzuty/admin/porzadkowanie.png)

### Ukryj stary rekord

1. Wybierz zakładkę „B2B >14 dni”, „POS >14 dni” albo „Dostawy >7 dni”.
2. Kliknij trzy kropki przy rekordzie i wybierz „Archiwizuj”.
3. W oknie „Ukryj artefakt testowy” sprawdź powód i kliknij „Usuń artefakt”. Rekord jest ukryty, nie skasowany.

**Przejścia:** ukryty rekord znajdziesz filtrem „Archiwalne” w widokach [Zamówienia B2B](#admin-zamowienia_b2b),
[Zamówienia POS](#admin-zamowienia_pos) albo [Trasy](#admin-trasy).

## Użytkownicy {#admin-uzytkownicy}

Konta, role i hasła. Konta czekające na rolę są na górze listy.

**Jak wejść:** menu, grupa „System”, „Użytkownicy”.

![Widok Użytkownicy: lista kont z rolą, znacznikiem Brak roli i przyciskiem Dodaj użytkownika, adresy zasłonięte](zrzuty/admin/uzytkownicy.png)

### Nadaj albo zmień rolę

1. W wierszu osoby otwórz listę ról i wybierz rolę.
2. Potwierdź w oknie: „Przypisz rolę” (nowe konto) albo „Zmień rolę”.
3. Pojawi się komunikat „Rola przypisana” albo „Rola zmieniona”.

### Dodaj użytkownika

1. Kliknij „DODAJ UŻYTKOWNIKA”.
2. W oknie „Nowy Użytkownik” wypełnij „Email”, „Imię i nazwisko”, „Hasło” (co najmniej 6 znaków) i „Rola”.
3. Kliknij „Dodaj”. Pojawi się komunikat „Użytkownik dodany”.

„Resetuj” ustawia nowe hasło osoby, a ikona kosza usuwa konto na stałe (po potwierdzeniu).

**Przejścia:** kierownika punktu i kierowcę przypisz potem w widoku [Lokalizacje](#admin-lokalizacje).

## Konfig. POS {#admin-konfiguracja_pos}

Pojemność punktu i stany optymalne, z których aplikacja liczy braki.

**Jak wejść:** menu, grupa „System”, „Konfig. POS”.

![Widok Konfig. POS: wybór punktu i zakładki Pojemność, Klasyki, Kategorie, Opt. klasyków i Opt. suche](zrzuty/admin/konfiguracja_pos.png)

### Zmień ustawienia punktu

1. Wybierz punkt z listy „Wybierz punkt POS”.
2. Otwórz zakładkę „Pojemność”, „Kategorie”, „Opt. klasyków” albo „Opt. suche”.
3. Wpisz liczbę i kliknij poza polem. Pojawi się komunikat „Zapisano pojemność” albo „Zapisano”.

W zakładce „Klasyki” wybierasz smaki, które należą do grup „Śmietanka”, „Czekolada” i „Truskawka” (wspólne dla wszystkich
punktów).

**Przejścia:** skutek zobaczysz w widoku [Stan POS](#admin-stan_pos).

## Archiwizacja

Działa tak samo w widokach [Zamówienia B2B](#admin-zamowienia_b2b), [Zamówienia POS](#admin-zamowienia_pos) i
[Trasy](#admin-trasy). Prezes archiwizuje punkty tras każdego kierowcy.

1. Kliknij trzy kropki przy rekordzie i wybierz „Archiwizuj”.
2. W oknie „Archiwizacja rekordu” wpisz „Powód archiwizacji” (co najmniej 3 znaki) i kliknij „Archiwizuj”. Pojawi się
   komunikat „Zarchiwizowano”.
3. Żeby cofnąć, przełącz filtr na „Archiwalne”, kliknij trzy kropki i wybierz „Przywróć”.

## Inne panele

Prezes może otworzyć panel każdej roli. Menu pokazuje tylko widoki panelu, w którym jesteś, więc do innego panelu
wchodzisz, dopisując jego końcówkę do adresu aplikacji. Warto zapisać te adresy w zakładkach przeglądarki.

| Panel | Końcówka adresu | Instrukcja |
|---|---|---|
| Produkcja | `/production` | [Produkcja](produkcja.md) |
| Magazyn | `/warehouse` | [Magazyn](magazyn.md) |
| Logistyka | `/logistics` | [Logistyka](logistyka.md), [Kierowca](kierowca.md) |
| Punkt sprzedaży | `/pos` | [Punkt sprzedaży](punkt-sprzedazy.md) |
| Klient B2B | `/b2b` | [Klient B2B](klient-b2b.md) |

Instrukcję innej roli pokazuje w aplikacji przełącznik „Pokaż instrukcję roli” na górze widoku „Instrukcja”. Po ponownym
otwarciu widoku wraca twoja instrukcja.

W panelu punktu i klienta hurtowego Prezes bez przypisanej lokalizacji może zobaczyć „Brak przypisanej lokalizacji” albo
„Brak przypisanej lokalizacji B2B”.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Nie udało się wczytać danych.” | Pulpit się nie wczytał | Odśwież stronę |
| „Błąd archiwizacji” | Archiwizacja się nie udała | Odśwież stronę i spróbuj jeszcze raz |
| „Przeterminowana inwentaryzacja” | Punkt nie robił inwentaryzacji ponad 24 godziny | Skontaktuj się z kierownikiem punktu |
| „Zablokowano usunięcie” | Smak ma historię | Ustaw status „Nieaktywny” |
| „Nie można usunąć lokalizacji” | Lokalizacja ma historię | Zostaw lokalizację |
| „Brak przypisanej lokalizacji” | Panel punktu jest otwarty bez przypisanego punktu | Wróć do panelu administratora |
| „Tryb offline — dane mogą być nieaktualne” | Brak internetu | Poczekaj na „Połączenie przywrócone” |

Na żywo nie odświeżają się „Dziennik”, „Korekty”, „Użytkownicy” i konfiguracja: tam zmiany innych osób zobaczysz po
odświeżeniu strony.
