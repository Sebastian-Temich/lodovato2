# Klient B2B (klient hurtowy): instrukcja krok po kroku

> Szkic, stan na 2026-12-10, przed testem właściciela.

[← Spis treści](README.md)

## Do czego służy ta rola

Panel klienta hurtowego służy firmie, która kupuje lody w kuwetach. Przeglądasz katalog dostępnych
smaków, składasz zamówienie z datą dostawy, śledzisz jego etapy i potwierdzasz odbiór dostawy.

## Menu

Panel jest przystosowany do telefonu i tabletu. Na telefonie menu jest paskiem na dole ekranu, na
tablecie pionowym paskiem z boku.

| Widok | Do czego |
|---|---|
| Start | Skróty i ostatnie zamówienia |
| Katalog | Smaki do zamówienia |
| Koszyk | Wybrane smaki, data dostawy i złożenie zamówienia (część Katalogu) |
| Zamówienia | Twoje zamówienia i ich etapy |
| Dostawy | Potwierdzenie odbioru dostaw |

Liczba przy „Koszyku” pokazuje, ile kuwet jest w koszyku.

## Start

Dwa kafelki: „Złóż zamówienie” (otwiera Katalog) i „Historia zamówień” (otwiera Zamówienia). Niżej
liczba aktywnych zamówień i lista „Ostatnie zamówienia” (do 5). Gdy nie masz zamówień: „Brak
zamówień”.

## Katalog i Koszyk

Na karcie smaku widzisz nazwę, kategorię, cenę za kuwetę, dostępność („Brak” albo liczba sztuk) i
limit, jeśli go masz („Limit:” z liczbą kuwet na tydzień albo miesiąc). Oznaczenie „DOJRZEWA” znaczy,
że część partii jest świeża (młodsza niż 18 godzin): możesz ją zamówić. Smak znajdziesz w polu
„Szukaj smaku...” albo przyciskami kategorii.

### Złóż zamówienie (główny przebieg)

1. Otwórz „Katalog”.
2. Na karcie smaku kliknij „DODAJ DO ZAMÓWIENIA” (na telefonie „DODAJ”).
3. W okienku „Wybierz ilość” ustaw liczbę kuwet przyciskami plus i minus (widać „Dostępne” i „Suma”).
   Kliknij „POTWIERDŹ”.
4. Powtórz dla innych smaków.
5. Otwórz koszyk: „Koszyk” w menu albo na telefonie pasek „Przejdź do koszyka”.
6. W części „Data dostawy” kliknij „Wybierz datę” i wybierz dzień w kalendarzu (dni minione są
   nieaktywne).
7. Jeśli chcesz, wpisz uwagi w polu „Uwagi do zamówienia”.
8. Sprawdź kwotę w wierszu „Suma” i kliknij „ZŁÓŻ ZAMÓWIENIE”.
9. Jeśli w koszyku są świeże partie, pojawi się okno „Świeże partie w zamówieniu”. Kliknij „Złóż
   zamówienie mimo to” (albo „Anuluj”).
10. Pojawi się okno „Zamówienie złożone!” z numerem zamówienia, listą pozycji i datą dostawy. Kliknij
    „Moje zamówienia”, żeby przejść do listy, albo „Zamknij”.

Dostępność w katalogu od razu zmniejsza się o zamówioną ilość. Logistyka widzi twoje zamówienie po
kilku sekundach.

Usunięcie smaku z koszyka: kliknij ikonę kosza przy pozycji. „Wyczyść koszyk” usuwa wszystko.

## Zamówienia

Lista ma filtry „Aktywne” (domyślnie), „Historia” i „Wszystkie”. Na karcie zamówienia jest numer,
data, status, „Dostawa:” z datą, liczba kuwet i kwota. Kliknięcie karty pokazuje „Pozycje” i uwagi.

Pasek z pięcioma kropkami pokazuje etap zamówienia:

1. Złożone (czeka na Logistykę),
2. Przyjęte do realizacji,
3. Spakowane,
4. W dostawie (towar jest na aucie kierowcy),
5. Dostarczone (także „Dostarczone częściowo”).

Etap zmienia się sam, gdy Logistyka i kierowca wykonują kolejne kroki. Zamówienie dostarczone przechodzi
z filtra „Aktywne” do filtra „Historia”.

### Anuluj zamówienie

Anulować możesz tylko zamówienie ze statusem „Złożone” (zanim Logistyka je przyjmie). Zmienić
zamówienia nie możesz: gdy chcesz inne ilości, anuluj i złóż nowe.

1. Kliknij kartę zamówienia.
2. Kliknij „Anuluj zamówienie”.
3. W oknie „Anulować zamówienie?” kliknij „Tak, anuluj” (albo „Nie”).
4. Pojawi się komunikat „Zamówienie anulowane”. Zamówienie przechodzi do „Historii”, a towar wraca do
   puli.

## Dostawy

### Potwierdź odbiór dostawy (główny przebieg)

1. Gdy kierowca potwierdzi dostawę, w widoku „Dostawy” pojawi się karta „Dostawa od:” z nazwą twojej
   lokalizacji, datą i listą smaków.
2. Sprawdź, czy towar się zgadza.
3. Kliknij „Potwierdź odbiór”.
4. Pojawi się komunikat „Odbiór potwierdzony!”. Zamówienie ma piąty etap i jest w „Historii”.

Gdy nic nie czeka: „Brak dostaw do potwierdzenia”.

## Co widać na żywo z innych paneli

Bez odświeżania strony, po kilku sekundach:

- nowa partia z Produkcji zwiększa dostępność w katalogu;
- przyjęcie, spakowanie i załadunek przez Logistykę zmieniają etap zamówienia;
- dostawa potwierdzona przez kierowcę pojawia się w „Dostawach”.

Koszyk nie znika przy odświeżeniu na żywo.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Wybierz datę dostawy” | W koszyku brakuje daty | Kliknij „Wybierz datę” |
| „Przekroczony limit smaku” | Zamawiasz więcej, niż pozwala limit | Zmniejsz ilość w koszyku |
| „nie jest objęty Twoimi limitami. Usuń go z koszyka.” | Nie masz limitu na ten smak | Usuń smak z koszyka |
| „Brak wystarczającej ilości” | Ktoś w tym czasie zamówił ten smak | Zmniejsz ilość w koszyku |
| „nie jest już dostępny w B2B.” albo „został wyłączony.” | Smak wycofano ze sprzedaży hurtowej | Usuń smak z koszyka |
| „Nie udało się złożyć zamówienia. Spróbuj ponownie” | Inny błąd | Spróbuj jeszcze raz za chwilę |
| „Nie udało się anulować zamówienia.” | Anulowanie się nie udało, np. Logistyka już przyjęła zamówienie | Odśwież stronę i sprawdź status |
| „Nie udało się wczytać danych.” | Katalog się nie wczytał | Odśwież stronę |
| „Nie udało się wczytać danych klienta. Odśwież stronę.” | Dostawy się nie wczytały | Odśwież stronę |
| „Brak przypisanej lokalizacji B2B” | Konto nie ma lokalizacji | Poproś administratora o przypisanie |
| „Błąd potwierdzania” | Odbiór dostawy się nie zapisał | Spróbuj jeszcze raz |
