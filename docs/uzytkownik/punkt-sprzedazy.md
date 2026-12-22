# Instrukcja: Punkt sprzedaży

Panel punktu sprzedaży służy kierownikowi lodziarni. Rano robisz inwentaryzację: aplikacja sama wylicza braki i
wysyła zapotrzebowanie do Logistyki. W ciągu dnia potwierdzasz dostawy, które przywiózł kierowca, sprawdzasz stan
punktu i raportujesz produkty suche. Dostawę do punktu potwierdzasz tylko ty: kierowca ani logistyk nie zrobią tego
za ciebie. Pracujesz tylko w punkcie, do którego przypisał cię administrator.

Logowanie i zasady wspólne dla wszystkich ról są w [spisie treści](README.md).

## Menu

Panel jest przygotowany na telefon i tablet. Na telefonie menu jest paskiem na dole ekranu, na tablecie i komputerze
paskiem z boku. Na pasku są od razu wszystkie widoki, w tej kolejności, i każdy otwierasz jednym dotknięciem. Na
górze widzisz nazwę punktu, „Stan:” w sztukach i liczbę smaków z niskim stanem.

| Widok | Do czego |
|---|---|
| [Start](#pos-start) | Zadania na dziś i podsumowanie kuwet |
| [Stan](#pos-stan) | Stan punktu: witryna i szafa według smaku |
| [Inwentaryzacja](#pos-inwentaryzacja) | Poranny spis stanu, z którego powstaje zapotrzebowanie |
| [Dostawy](#pos-dostawy) | Dostawy w drodze z potwierdzeniem i historia potwierdzonych |
| [Zgłoś brak](#pos-braki) | Lista braków z ostatniej inwentaryzacji |
| [Magazyn suchy](#pos-magazyn_suchy) | Raport produktów suchych |
| [Historia](#pos-historia) | Inwentaryzacje, zapotrzebowania i dostawy |
| Instrukcja | Ta instrukcja |

Na wąskim pasku telefonu dłuższe nazwy zajmują dwie linie, np. „Magazyn” i „suchy”, a „Inwentaryzacja” dzieli się
na „Inwenta-” i „ryzacja”. „Zmień hasło” (na telefonie ikona kłódki) i „Wyloguj” są w nagłówku, w prawym górnym rogu.
Liczba przy pozycji menu pokazuje, ile spraw czeka, np. 1 przy pozycji „Inwentaryzacja”, dopóki dziś jej nie zrobisz.
Strzałka w lewo przy nagłówku widoku wraca do widoku „Start”.

## Hasło i pierwsze logowanie {#haslo}

Konto i hasło tymczasowe dostajesz od administratora. Własne hasło ustawiasz przy pierwszym logowaniu.

### Ustaw własne hasło

1. Na ekranie logowania wpisz swój adres i hasło tymczasowe. Dotknij „ZALOGUJ SIĘ”.
2. Na ekranie „Ustaw własne hasło” wpisz „Nowe hasło” i jeszcze raz to samo w polu „Powtórz nowe hasło”.
3. Dotknij „Ustaw hasło”. Pojawi się komunikat „Hasło ustawione” i otworzy się twój panel.

![Ekran Ustaw własne hasło na telefonie: pola Nowe hasło i Powtórz nowe hasło, przycisk Ustaw hasło](zrzuty/konto/ustaw_haslo-telefon.png)

Hasło ma co najmniej 8 znaków, w tym literę i cyfrę, i musi być inne niż tymczasowe. Dopóki go nie ustawisz, nie
otworzysz żadnego widoku.

### Zmień hasło

1. Dotknij ikony kłódki w nagłówku, obok „Wyloguj”. Na tablecie i komputerze to przycisk „Zmień hasło”.
2. Wpisz „Obecne hasło”, „Nowe hasło” i „Powtórz nowe hasło”.
3. Dotknij „Zmień hasło” pod polami. Pojawi się komunikat „Hasło zmienione”.

![Okno Zmień hasło na telefonie: pola Obecne hasło, Nowe hasło i Powtórz nowe hasło](zrzuty/konto/zmien_haslo-telefon.png)

Na tym urządzeniu pracujesz dalej. Na innych urządzeniach zaloguj się nowym hasłem.

### Gdy nie pamiętasz hasła

Poproś administratora o nowe hasło tymczasowe i ustaw własne jak przy pierwszym logowaniu. „Zapomniałeś hasła?” na
ekranie logowania mówi to samo: aplikacja nie wysyła wiadomości e-mail. Komunikaty o haśle wyjaśnia
[spis treści](README.md).

## Start {#pos-start}

Trzy zadania na dziś i podsumowanie kuwet w punkcie.

**Jak wejść:** widok otwiera się po zalogowaniu. Z innego widoku: „Start” na pasku albo strzałka w lewo.

![Widok Start na telefonie: zadania Dziś do zrobienia, na dole pasek z ośmioma pozycjami menu](zrzuty/pos/start-telefon.png)

![Widok Start na tablecie: pasek menu z boku, zadania dnia i Podsumowanie kuwet](zrzuty/pos/start-tablet.png)

### Zrób zadania dnia

1. Sprawdź zadanie „Inwentaryzacja”: „Poranna — jeszcze nie zrobiona” albo „Zrobione o” z godziną.
2. Sprawdź zadanie „Dostawy”: liczba dostaw w drodze „do potwierdzenia” albo „Wszystko przyjęte”.
3. Sprawdź zadanie „Braki”: liczba smaków z niskim stanem.
4. Dotknij zadania, żeby otworzyć jego widok.

Niżej karta „Podsumowanie kuwet” pokazuje „Pełne kuwety”, „Resztki”, „Puste kuwety”, „Łącznie z lodami” i „Zajętość”.
Ostrzeżenie „Przekroczono pojemność punktu” znaczy, że w punkcie jest więcej towaru, niż mieści się w witrynie i
szafie.

**Przejścia:** zadania otwierają widoki [Inwentaryzacja](#pos-inwentaryzacja), [Dostawy](#pos-dostawy) i
[Zgłoś brak](#pos-braki).

## Stan {#pos-stan}

Stan punktu od ostatniej inwentaryzacji, z dostawami po niej. Niczego tu nie zapisujesz.

**Jak wejść:** „Stan” na pasku.

![Widok Stan na telefonie: podsumowanie kuwet w punkcie](zrzuty/pos/stan-telefon.png)

![Widok Stan na tablecie: podsumowanie kuwet, witryna, szafa i tabela smaków](zrzuty/pos/stan-tablet.png)

### Sprawdź ilość smaku

1. Odczytaj sumy: „Witryna” w gramach i „Szafa” w kuwetach.
2. Przewiń do tabeli i znajdź smak: kolumny „Góra (g)”, „Dół (g)” i „Szafa (kuw)”.

Gdy punkt nie ma jeszcze inwentaryzacji: „Brak inwentaryzacji”.

**Przejścia:** gdy stan się nie zgadza, zrób nową [inwentaryzację](#pos-inwentaryzacja). Czego brakuje do stanu
optymalnego, pokazuje widok [Zgłoś brak](#pos-braki).

## Inwentaryzacja {#pos-inwentaryzacja}

Poranny spis stanu. Z braków powstaje zapotrzebowanie dla Logistyki.

**Jak wejść:** „Inwentaryzacja” na pasku albo zadanie „Inwentaryzacja” w widoku „Start”.

![Inwentaryzacja na telefonie: krok jednego smaku z polami witryny i licznikiem kuwet w szafie](zrzuty/pos/inwentaryzacja-telefon.png)

![Inwentaryzacja na tablecie: lista kroków ze smakami i Podsumowaniem obok formularza](zrzuty/pos/inwentaryzacja-tablet.png)

Formularz prowadzi przez smaki po kolei, a na końcu jest „Podsumowanie”. Na tablecie lista kroków jest obok i możesz
przejść od razu do wybranego smaku.

### Zrób poranną inwentaryzację (główny przebieg)

1. Sprawdź smaki: formularz ma wpisane smaki z ostatniej inwentaryzacji. Gdy któregoś brakuje, wybierz go z
   listy „+ Dodaj smak”.
2. Na kroku smaku wpisz gramy w polach „Witryna góra” i „Witryna dół”.
3. W części „Szafa (kuwety)” ustaw liczbę kuwet przyciskami plus i minus.
4. Dotknij „Dalej”, żeby przejść do kolejnego smaku („Wstecz” wraca). Smak, którego nie ma w punkcie, usuniesz
   krzyżykiem przy nazwie.
5. Na kroku „Podsumowanie” ustaw „Puste kuwety” (do zabrania przez Logistykę).
6. W części „Produkty suche” wpisz stan każdego produktu (pod polem widać „Optymalnie”).
7. Sprawdź ramkę z brakami: przy nazwie jest słowo „brak” z liczbą oraz stan wobec stanu optymalnego.
8. Dotknij „Zapisz inwentaryzację”.
9. Pojawi się komunikat „Inwentaryzacja zapisana!” i wrócisz do widoku „Start”, a zadanie pokaże godzinę zapisu.

Opis w komunikacie mówi, co dalej:

- „Wykryto” z liczbą braków i „zapotrzebowanie wysłane do logistyki.”: Logistyka widzi twoje braki po kilku
  sekundach.
- „Brak braków — zapotrzebowanie nie zostało wygenerowane.”: nic nie trzeba dowozić.

Braki lodów liczone są z kuwet w szafie, a nie z gramów w witrynie.

### Zrób drugą inwentaryzację tego samego dnia

Zrób ją tak samo jak pierwszą. Jeśli dzisiejsze zapotrzebowanie nie zostało jeszcze spakowane, komunikat powie, co się z
nim stało:

- „Poprzednie dzisiejsze zapotrzebowanie zastąpione nowym i wysłane do logistyki.”: są braki.
- „Brak braków. Poprzednie dzisiejsze zapotrzebowanie anulowane.”: braków już nie ma.
- „Ta inwentaryzacja była już zapisana. Dzisiejsze zapotrzebowanie bez zmian.”: ten sam formularz został wysłany dwa
  razy.

**Przejścia:** zapisane braki zobaczysz w widoku [Zgłoś brak](#pos-braki), a status zapotrzebowania w widoku
[Historia](#pos-historia). Towar odbierzesz w widoku [Dostawy](#pos-dostawy).

## Dostawy {#pos-dostawy}

Tu widzisz dostawy w drodze do punktu i potwierdzasz, że towar dotarł. Dostawa pojawia się w sekcji „W drodze”
od chwili, gdy Logistyka załaduje zapotrzebowanie punktu na auto i przypisze kierowcę.

**Jak wejść:** „Dostawy” na pasku albo zadanie „Dostawy” w widoku „Start”.

![Widok Dostawy na telefonie: sekcja W drodze z kartą dostawy i przyciskiem Potwierdzam dostawę, pod nią Historia](zrzuty/pos/dostawy-telefon.png)

![Widok Dostawy na tablecie: sekcje W drodze i Historia, pasek menu z boku](zrzuty/pos/dostawy-tablet.png)

Widok ma dwie sekcje:

- „W drodze”: dostawy załadowane na auto, jeszcze niepotwierdzone. Liczba przy nagłówku i przy pozycji „Dostawy” w
  menu mówi, ile ich jest. Karta pokazuje „Dostawa od:” z nazwą auta i pozycje. Bez dostaw: „Brak dostaw w drodze.”.
- „Historia”: dostawy potwierdzone w ostatnich 30 dniach, z napisem „Potwierdzona” oraz dniem i godziną. Bez
  takich dostaw: „Brak potwierdzonych dostaw z ostatnich 30 dni.”.

### Potwierdź dostawę (główny przebieg)

1. Gdy kierowca wyda towar w punkcie, znajdź kartę dostawy w sekcji „W drodze”.
2. Sprawdź, czy towar zgadza się z pozycjami na karcie.
3. Dotknij „Potwierdzam dostawę”.
4. Otworzy się okno „Potwierdzenie dostawy” z pytaniem „Potwierdzić dostawę zamówienia” i informacją „Tej operacji
   nie można cofnąć.”.
5. Dotknij „Tak, potwierdzam”. Na przycisku pojawi się „Potwierdzam…”.
6. Pojawi się komunikat „Dostawa potwierdzona.”. Karta przechodzi do sekcji „Historia”, a towar trafia na stan
   punktu.

„Anuluj” zamyka okno bez zapisu. Gdy ilości się nie zgadzają, nie potwierdzaj: najpierw wyjaśnij to z kierowcą albo
z Logistyką. Potwierdzenia nie cofniesz sam: pomyłkę zgłoś administratorowi, który poprawi stany korektą.

**Przejścia:** dostarczony towar jest w widoku [Stan](#pos-stan), a potwierdzona dostawa także w widoku
[Historia](#pos-historia).

## Zgłoś brak {#pos-braki}

Lista braków według ostatniej inwentaryzacji. Nagłówek widoku to „Braki”. To nie jest formularz: brak zgłaszasz,
robiąc inwentaryzację.

**Jak wejść:** „Zgłoś brak” na pasku albo zadanie „Braki” w widoku „Start”.

![Widok Zgłoś brak na telefonie: braki w grupach Klasyki, Kategorie i Produkty suche](zrzuty/pos/braki-telefon.png)

![Widok Zgłoś brak na tablecie: braki ze stanem wobec stanu optymalnego](zrzuty/pos/braki-tablet.png)

### Sprawdź, czego brakuje

1. Znajdź pozycję w grupie „Klasyki”, „Kategorie” albo „Produkty suche”.
2. Odczytaj stan i stan optymalny, np. „2/4”, oraz czerwoną liczbę brakujących sztuk, np. „-2”.

Braki znikają same po dostawie albo korekcie. Gdy braków nie ma: „Brak braków!”. Gdy nie było jeszcze inwentaryzacji:
„Brak danych”.

**Przejścia:** żeby wysłać zapotrzebowanie, zrób [inwentaryzację](#pos-inwentaryzacja). Same produkty suche zgłosisz w
widoku [Magazyn suchy](#pos-magazyn_suchy).

## Magazyn suchy {#pos-magazyn_suchy}

Raport produktów suchych (np. wafle, kubki, serwetki), gdy nie robisz całej inwentaryzacji.

**Jak wejść:** „Magazyn suchy” na pasku.

![Magazyn suchy na telefonie: pola ilości produktów i przycisk Zapisz i wyślij raport](zrzuty/pos/magazyn_suchy-telefon.png)

![Magazyn suchy na tablecie: produkty suche, ramka z brakami i przycisk zapisu](zrzuty/pos/magazyn_suchy-tablet.png)

### Wyślij raport produktów suchych

1. Przy każdym produkcie wpisz ilość (obok widać „Optymalnie”).
2. Sprawdź ramkę z brakami do zgłoszenia.
3. Dotknij „Zapisz i wyślij raport”.
4. Pojawi się komunikat „Raport zapisany” z liczbą zgłoszonych braków.

**Przejścia:** braki produktów suchych są też w widoku [Zgłoś brak](#pos-braki).

## Historia {#pos-historia}

Wcześniejsze inwentaryzacje, zapotrzebowania i dostawy twojego punktu.

**Jak wejść:** „Historia” na pasku.

![Widok Historia na telefonie: zakładki Inwentaryzacje, Zapotrzebowania i Dostawy](zrzuty/pos/historia-telefon.png)

![Widok Historia na tablecie: trzy zakładki z liczbą wpisów i lista kart](zrzuty/pos/historia-tablet.png)

### Sprawdź, co się dzieje z zapotrzebowaniem

1. Otwórz zakładkę „Zapotrzebowania” (w nawiasie jest liczba wpisów).
2. Znajdź dzisiejszą kartę i odczytaj status, np. „Złożone”, „Przyjęte”, „W trasie”, „Dostarczone”.
3. Dotknij karty, żeby zobaczyć szczegóły.

W zakładce „Dostawy” status „Oczekuje” znaczy, że dostawa czeka na twoje potwierdzenie, a „Potwierdzona”, że już ją
potwierdzono. Status „Zaplanowana” ma dostawa w drodze, a „Dostarczona” dostawa potwierdzona.

**Przejścia:** dostawę ze statusem „Oczekuje” potwierdzisz w widoku [Dostawy](#pos-dostawy). Nowy spis zrobisz w widoku
[Inwentaryzacja](#pos-inwentaryzacja).

## Zmiany na żywo

Bez odświeżania strony, po kilku sekundach:

- dostawa załadowana na auto pojawia się w sekcji „W drodze” widoku „Dostawy” i w zadaniu „Dostawy” widoku „Start”;
- po potwierdzeniu dostawy stan punktu rośnie o dostarczony towar;
- zmiany statusu zapotrzebowania (przyjęcie i załadunek przez Logistykę) widać w widoku „Historia”;
- zmiana pojemności punktu przez administratora zmienia „Zajętość”.

Wpisane dane inwentaryzacji nie znikają przy odświeżeniu na żywo.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Pusta inwentaryzacja” | Nie dodano żadnego smaku | Dodaj smak z listy „+ Dodaj smak” |
| „Pozycja pusta” | Smak ma same zera | Uzupełnij wartość albo usuń smak krzyżykiem |
| „Nie udało się potwierdzić dostawy. Spróbuj ponownie.” | Potwierdzenie się nie zapisało, np. brak zasięgu | Spróbuj jeszcze raz; dostawa zostaje w sekcji „W drodze” |
| „Ta dostawa jest już potwierdzona.” | Ktoś inny z punktu potwierdził ją wcześniej | Nic: dostawa jest w sekcji „Historia” |
| „Nie masz dostępu do tej dostawy.” | Dostawa nie jest do twojego punktu | Zgłoś to administratorowi |
| „Pojemność nieustawiona — skontaktuj się z administratorem (menu „Konfig. POS”).” | Punkt nie ma ustawionej pojemności | Poproś administratora o ustawienie pojemności |
| „Brak przypisanej lokalizacji” | Konto nie jest przypisane do punktu | Poproś administratora o przypisanie |
| „Błąd” z opisem | Inny błąd zapisu | Spróbuj jeszcze raz; gdy się powtarza, zgłoś administratorowi |
