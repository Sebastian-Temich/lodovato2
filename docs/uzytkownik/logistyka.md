# Logistyka: instrukcja krok po kroku

> Szkic, stan na 2026-12-15 (z mapą z N14), przed testem właściciela.

[← Spis treści](README.md)

## Do czego służy ta rola

Panel Logistyki służy osobie, która prowadzi zamówienia od przyjęcia do wyjazdu auta. Przyjmujesz
zamówienia klientów hurtowych i zapotrzebowania punktów, pakujesz je, ładujesz na auto i przydzielasz
kierowcy. Możesz też sam dostarczyć towar swoim autem. Kierowcy używają tego samego panelu (osobna
instrukcja: [Kierowca](kierowca.md)).

## Menu

Po zalogowaniu otwiera się widok „Pulpit”. Menu ma dwie grupy:

| Grupa | Widok | Do czego |
|---|---|---|
| Dzień | Pulpit | Liczby dnia: zamówienia, dostawy, towar na aucie |
| Dzień | Kompletacja | Tablica zamówień: przyjęcie, pakowanie, załadunek, trasa; mapka odbiorcy |
| Dzień | Auto | Twoje auto: stan na pace i dostawy na dziś z mapą |
| Dzień | Trasy | Twoja trasa na dziś: punkty dostaw, mapa, zwroty z auta |
| Ruchy | Zwroty i puste | Zwrot towaru z auta do mroźni albo strata na aucie |
| Ruchy | Stan mroźni | Stan mroźni centralnej (tylko podgląd) |

Na szerokim ekranie menu jest stale po lewej stronie. Na tablecie otwierasz je przyciskiem „Menu”, a
na telefonie wszystkie widoki są na pasku na dole ekranu. Przy pozycji „Kompletacja” liczba pokazuje,
ile zamówień czeka na obsługę.

## Pulpit

Cztery kafelki, każdy prowadzi do widoku:

- „Zamówienia B2B”: zamówienia hurtowe w toku (przejście do „Kompletacji”);
- „Dostawy dziś”: twoje dzisiejsze punkty dostaw, jeszcze nie obsłużone (przejście do widoku „Auto”);
- „Na aucie”: liczba sztuk na twoim aucie (przejście do widoku „Auto”);
- „Alerty”: na razie zawsze 0.

## Kompletacja

Tablica ma cztery kolumny: „Do przyjęcia”, „Do spakowania”, „Do załadunku” i „W trasie”. Każde
zamówienie to kafelek z oznaczeniem „B2B” (klient hurtowy) albo „POS” (zapotrzebowanie punktu). Kafelek
przechodzi do kolejnej kolumny po kliknięciu przycisku. Pusta kolumna pokazuje „Brak zamówień”.

Gdy odbiorca zamówienia ma pinezkę, na kafelku jest przycisk „Pokaż na mapie” (opis niżej, „Mapy w
logistyce”).

Na kafelku zamówienia hurtowego jest numer zamówienia i data dostawy. Na kafelku punktu są braki: przy smaku albo
kategorii słowo „brak” z liczbą sztuk, a gdy punkt zgłosił puste kuwety: „Odbierz puste:” z liczbą.
Oznaczenie „DOJRZEWA” mówi, że w zamówieniu jest partia młodsza niż 18 godzin.

### Obsłuż zamówienie klienta hurtowego (główny przebieg)

1. W kolumnie „Do przyjęcia” na kafelku klienta kliknij „Przyjmij zamówienie”. Pojawi się komunikat
   „Zamówienie przyjęte do realizacji”. Klient widzi drugi etap zamówienia.
2. Spakuj towar. W kolumnie „Do spakowania” kliknij „Spakowane”. Pojawi się komunikat „Zamówienie
   oznaczone jako spakowane”. Klient widzi trzeci etap. (Przycisk „Załaduj” w tej kolumnie ładuje od
   razu, bez etapu pakowania.)
3. W kolumnie „Do załadunku” kliknij „Załaduj na auto”.
4. Jeśli w zamówieniu jest świeża partia, pojawi się okno „Towar w fazie dojrzewania”. Kliknij
   „Załaduj mimo to” (albo „Anuluj”, jeśli chcesz poczekać).
5. Pojawi się komunikat „Towar załadowany na auto” i okno „Przypisz do kierowcy”.
6. Z listy „Wybierz kierowcę...” wybierz kierowcę i kliknij „Przypisz”. Jeśli wieziesz sam, kliknij
   „Sam dostarczę”.
7. Pojawi się komunikat „Trasa przypisana do kierowcy”. Kafelek przechodzi do kolumny „W trasie” z
   napisem „Kierowca:” i liczbą pozycji, a klient widzi czwarty etap. Kierowca od razu widzi nowy punkt
   na swojej trasie.

Ważne: nie zamykaj okna „Przypisz do kierowcy” bez wyboru. Zamówienie hurtowe jest już wtedy
załadowane i w kolumnie „W trasie” nie ma przycisku, żeby przypisać kierowcę później. Gdy to się
zdarzy, zgłoś to administratorowi.

### Obsłuż zapotrzebowanie punktu (główny przebieg)

Zapotrzebowanie powstaje samo, gdy kierownik punktu zapisze inwentaryzację z brakami.

1. W kolumnie „Do przyjęcia” na kafelku punktu kliknij „Przyjmij zamówienie”.
2. W kolumnie „Do spakowania” kliknij „Skompletuj”. Otworzy się okno „Kompletacja:” z nazwą punktu.
3. W grupach „Klasyki” i „Kategorie” przyciskiem plus dodaj sztuki konkretnych smaków (przy smaku
   widać, ile jest dostępne w mroźni). Licznik „Postęp kompletacji” pokazuje, ile sztuk z braku już
   przydzielono. Nie musisz pokryć całego braku.
4. Produktów suchych nie kompletujesz tutaj: okno pokazuje tylko informację, ile ich brakuje.
5. Kliknij „Załaduj na pojazd”. Pojawi się komunikat „Towar skompletowany i załadowany”.
6. Otworzy się okno „Przypisz do kierowcy”. Wybierz kierowcę i kliknij „Przypisz” albo kliknij „Sam
   dostarczę”.
7. Kafelek przechodzi do kolumny „W trasie”. Jeśli zamkniesz okno bez wyboru, kafelek zostaje w
   kolumnie „Do załadunku” z przyciskiem „Przypisz kierowcę”, który otwiera to samo okno.

Kafelek znika z kolumny „W trasie”, gdy kierowca potwierdzi dostawę (także nieudaną).

## Auto

Widok „Auto” pokazuje twoje auto: „Stan na pace” (produkty i ilości, pusta paka: „Puste auto”) oraz
„Dostawy na dziś” z liczbą oczekujących i mapą tych dostaw (opis niżej, „Mapy w logistyce”). Widać tu
tylko punkty przypisane tobie (np. po „Sam dostarczę”).

### Potwierdź dostawę w widoku Auto

1. Kliknij punkt na liście „Dostawy na dziś”.
2. Jeśli odbiorca jest na miejscu, poproś o podpis w polu „Podpis Klienta” („Wyczyść” kasuje podpis).
3. Wybierz jeden przycisk:
   - „Dostarczono w całości”: komunikat „Dostawa potwierdzona”;
   - „Częściowa dostawa”: wpisz dostarczone ilości i kliknij „Potwierdź” (komunikat „Częściowa
     dostawa zapisana”);
   - „Nie dostarczono”: zapisuje się od razu, bez pytania, a towar zostaje na aucie (komunikat
     „Dostawa odrzucona”).
4. „← Powrót” wraca do listy.

To jedyne miejsce, w którym zapiszesz dostawę częściową albo nieudaną.

## Trasy

Widok pokazuje twoją trasę na dziś: „Punkty Dostawy” z liczbą pozostałych, mapę i liczbę sztuk na
pace. Przełącznik „Trasa” i „Zwroty” zmienia zawartość. Jeśli nie masz dziś punktów, widzisz „Brak
dostaw na dziś”. Obsługa dostawy w tym widoku wygląda tak samo jak u kierowcy: opis w instrukcji
[Kierowca](kierowca.md).

## Mapy w logistyce

Mapy pokazują miejsca wskazane przez administratora pinezką punktu (w „Lokalizacjach”). Logistyka pinezek
nie zmienia: błędną pinezkę zgłoś administratorowi.

### Mapa dostaw w „Auto” i „Trasy”

1. Otwórz „Auto” (mapa w karcie „Dostawy na dziś”) albo „Trasy” (mapa obok listy, na telefonie nad
   nią). Punkty dnia mają numery 1, 2, 3… w kolejności dostaw. Obsłużone punkty są wyszarzone.
2. Kliknij pinezkę: zobaczysz nazwę, adres, towar i „Nawiguj”.
3. „Nawiguj” otwiera Google Maps z trasą do punktu (na telefonie aplikację, na komputerze nową kartę).

Punktu bez pinezki nie ma na mapie, a pod mapą widać „Bez lokalizacji na mapie:” z liczbą punktów.
„Nawiguj” prowadzi wtedy po adresie. Gdy żaden punkt nie ma pinezki, zamiast mapy jest napis „Żaden punkt
trasy nie ma lokalizacji na mapie. Nawigacja działa po adresie.”

### Mapka odbiorcy w „Kompletacji”

1. Na kafelku zamówienia kliknij „Pokaż na mapie”. Rozwinie się mapka z pinezką odbiorcy, jego adresem i
   „Nawiguj”.
2. Kliknij „Pokaż na mapie” jeszcze raz, żeby zwinąć mapkę.

Przycisk jest tylko przy zamówieniach, których odbiorca ma pinezkę. Dla klienta hurtowego mapka pokazuje
jego najwcześniej założoną lokalizację B2B, tę samą, do której trafi punkt trasy po przypisaniu kierowcy.

### Przypisanie kierowcy a pinezka

Przy „Przypisz” albo „Sam dostarczę” punkt trasy bierze miejsce z pinezki odbiorcy, bez szukania adresu.
Gdy odbiorca nie ma pinezki, aplikacja szuka adresu jak dotąd; jeśli go nie znajdzie, przypisanie i tak
się udaje, a kierowca nawiguje po adresie. Pinezka dodana po przypisaniu działa od razu na trasie.

## Zwroty i puste

### Zwróć towar z auta albo zgłoś stratę

1. Otwórz widok „Zwroty i puste” (nagłówek „Zwroty / Straty”).
2. Kliknij kartę partii, która jest na aucie.
3. Z listy wybierz „Zwrot do mroźni” albo „Strata”.
4. Wpisz ilość. Przy stracie opisz powód w polu „Powód straty (wymagany)”.
5. Kliknij „Zapisz zwrot” albo „Zapisz stratę”.
6. Pojawi się komunikat „Zwrot zapisany” albo „Strata zapisana”.

Gdy na aucie nic nie ma, widzisz „Brak towaru na aucie”. Odbiór pustych kuwet nie ma tu osobnej
funkcji: informację o pustych kuwetach widzisz na kafelku punktu w „Kompletacji”.

## Stan mroźni

Widok „Mroźnia” pokazuje stan mroźni centralnej według smaku: kolumny „Smak”, „Pełna”, „Resztka”,
„Razem”, z oznaczeniem „DOJRZEWA” przy świeżych partiach. Smak znajdziesz w polu „Szukaj smaku...”.

## Co widać na żywo z innych paneli

Bez odświeżania strony, po kilku sekundach:

- nowe zamówienie klienta hurtowego pojawia się w „Do przyjęcia”;
- zapisana inwentaryzacja punktu z brakami pojawia się jako kafelek „POS” w „Do przyjęcia”;
- potwierdzona dostawa kierowcy usuwa kafelek z „W trasie”;
- nowe partie z Produkcji i ruchy Magazynu zmieniają „Stan mroźni” i dostępne ilości w kompletacji;
- pinezka ustawiona albo przesunięta przez administratora zmienia mapy w „Auto”, „Trasy” i „Kompletacji”.

Lista kierowców w oknie „Przypisz do kierowcy” nie odświeża się sama: nowego kierowcę zobaczysz po
odświeżeniu strony.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Brak przypisanego pojazdu” | Nie masz auta w systemie, więc nie możesz ładować | Poproś administratora o przypisanie auta |
| „Brak wystarczającego stanu dla” (smak, ile brakuje, ile dostępne) | W mroźni jest za mało pełnych kuwet tego smaku | Sprawdź „Stan mroźni”, uzgodnij z Produkcją albo zmniejsz ilość w kompletacji |
| „Błąd przy akceptacji zamówienia” | Przyjęcie się nie udało | Spróbuj jeszcze raz |
| „Błąd przy aktualizacji statusu” | Oznaczenie spakowania się nie udało | Spróbuj jeszcze raz |
| „Błąd przy załadunku” | Załadunek się nie udał | Sprawdź stan mroźni i spróbuj jeszcze raz |
| „Błąd przy przypisywaniu trasy:” z opisem | Przypisanie kierowcy się nie udało | Spróbuj jeszcze raz albo wybierz innego kierowcę |
| „Brak dostępnych smaków w mroźni” | W grupie kompletacji nie ma towaru | Uzgodnij z Produkcją |
| „Nieprawidłowa ilość” albo „Podaj powód straty” | Formularz zwrotu lub straty jest niepełny | Popraw ilość albo dopisz powód |
| „Błąd przy potwierdzeniu” | Zapis dostawy w widoku „Auto” się nie udał | Spróbuj jeszcze raz |
| „Brak lokalizacji na mapie” | Punkt trasy nie ma pinezki | „Nawiguj” prowadzi po adresie; zgłoś punkt administratorowi |
| Brak przycisku „Pokaż na mapie” | Odbiorca zamówienia nie ma pinezki | Zgłoś odbiorcę administratorowi |
