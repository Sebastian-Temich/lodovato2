# Magazyn: instrukcja krok po kroku

> Szkic, stan na 2026-12-10, przed testem właściciela.

[← Spis treści](README.md)

## Do czego służy ta rola

Panel Magazynu służy osobie, która pilnuje mroźni centralnej. Widzisz w nim wszystkie partie w
mroźni w kolejności wydawania, wydajesz towar do punktów przez kierowcę, przyjmujesz zwroty i
zgłaszasz straty. Zamówieniami klientów hurtowych zajmuje się Logistyka: Magazyn je widzi, ale ich
nie zmienia.

## Menu

Po zalogowaniu otwiera się widok „Stan magazynu”. Menu ma dwie grupy:

| Grupa | Widok | Do czego |
|---|---|---|
| Mroźnia | Stan magazynu | Partie w mroźni według smaku, od najstarszej |
| Ruchy | Wydanie do POS | Wydanie towaru kierowcy dla punktu |
| Ruchy | Zwroty | Przyjęcie towaru z punktu albo z auta |
| Ruchy | Straty | Zgłoszenie utraty towaru |

Na szerokim ekranie menu jest stale po lewej stronie. Na tablecie i telefonie otwierasz je przyciskiem
„Menu” u góry ekranu.

## Stan magazynu

Widok „Stan wg smaku” pokazuje partie w mroźni pogrupowane według smaku, z łączną liczbą sztuk przy
każdym smaku. Na górze widać „szt. łącznie” i liczbę partii „zalegających”.

- Partie są w kolejności wydawania. Obramowana partia idzie pierwsza (najstarsza gotowa partia).
- „Dojrzewa”: partia ma mniej niż 18 godzin. Można ją wydać, ale z ostrzeżeniem.
- „Zalega”: partia leży w mroźni dłużej niż 14 dni. Wydaj ją jak najszybciej.

Smak znajdziesz w polu „Szukaj smaku...”. Gdy nic nie pasuje, widzisz: „Brak smaków pasujących do
wyszukiwania.” Gdy mroźnia jest pusta: „Magazyn jest pusty”.

## Wydanie do POS

Wydajesz towar z mroźni na auto kierowcy, dla wybranego punktu. Kierowca dostaje ten punkt na swojej
trasie na dziś. Formularz ma cztery kroki.

### Wydaj towar do punktu

1. W kroku „Wybierz Odbiorcę” otwórz listę „Wybierz odbiorcę...” i wybierz punkt.
2. W kroku „Wybierz Smak” kliknij kafelek smaku. Widać tylko smaki, które są w mroźni.
3. W kroku „Wybierz Partię” kliknij partię. Partia „REKOMENDOWANA” to najstarsza. Ilość ustawi się na
   cały stan partii.
4. Jeśli wydajesz mniej, zmień liczbę w polu „Ilość (szt.)”.
5. W kroku „Wybierz Kierowcę” wybierz kierowcę z listy „Wybierz kierowcę...”.
6. Sprawdź podsumowanie („Wydajesz”, „Kierowca”, „Do”) i kliknij „Wydaj Towar” (na przycisku jest
   liczba sztuk).
7. Jeśli partia ma mniej niż 18 godzin, pojawi się okno „Świeża produkcja”. Kliknij „Tak, wydaj mimo
   to” albo „Anuluj”.
8. Pojawi się komunikat „Towar wydany!” z ilością, kierowcą i punktem. Formularz się wyczyści.

Uwaga: partia „REKOMENDOWANA” to zawsze najstarsza partia, także gdy jeszcze dojrzewa. W „Stanie
magazynu” obramowana jest najstarsza partia gotowa. Przed wydaniem sprawdź oznaczenie partii
(„DOJRZEWANIE”, „ZALEGAJĄCE” albo „OK”).

## Zwroty

### Przyjmij zwrot do mroźni

1. Otwórz widok „Zwroty”. Zobaczysz formularz „Rejestracja Zwrotu do Mroźni Centralnej”.
2. W polu „Lokalizacja źródłowa” wybierz punkt albo auto, z którego wraca towar.
3. W polu „Partia do zwrotu” wybierz partię (przy partii jest smak, numer i ilość).
4. Wpisz ilość. Nie wpiszesz więcej, niż jest w wybranej lokalizacji.
5. Jeśli chcesz, opisz powód w polu „Powód zwrotu”.
6. Kliknij „Zarejestruj zwrot”.
7. Pojawi się komunikat „Zwrot zarejestrowany pomyślnie”.

Gdy w wybranej lokalizacji nie ma towaru, widzisz: „Brak towaru w wybranej lokalizacji”.

## Straty

### Zgłoś stratę

1. Otwórz widok „Straty”. Zobaczysz formularz „Zgłoś stratę towaru”.
2. W polu „Partia *” wybierz partię.
3. Wpisz ilość (najwyżej tyle, ile jest w partii).
4. Opisz przyczynę w polu „Powód straty *”.
5. Kliknij „Zgłoś stratę”. Przycisk działa dopiero, gdy wszystkie trzy pola są wypełnione.
6. Pojawi się komunikat „Strata zgłoszona” z liczbą sztuk.

## Udział w głównym przebiegu

W łańcuchu dostaw Magazyn obserwuje mroźnię: partia zarejestrowana przez Produkcję pojawia się w
„Stanie magazynu”, a po załadunku zamówień przez Logistykę stan smaku maleje. Wszystko bez
odświeżania strony.

## Co widać na żywo z innych paneli

Po kilku sekundach, bez odświeżania strony, widzisz w „Stanie magazynu” i w formularzach:

- nowe partie z Produkcji;
- załadunki i wydania Logistyki, dostawy kierowców i zwroty, które zmieniają stan mroźni.

Listy odbiorców, kierowców i lokalizacji w formularzach nie odświeżają się same. Gdy brakuje nowego
punktu albo kierowcy, odśwież stronę.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Uzupełnij wszystkie pola” | W wydaniu brakuje odbiorcy, smaku, partii albo kierowcy | Uzupełnij brakujący krok |
| „Podaj ilość od 1 do” (z liczbą) | Ilość jest większa niż stan partii albo równa zero | Popraw ilość |
| „Brak kierowców z przypisanymi ciężarówkami” | Żaden kierowca nie ma auta | Poproś administratora o przypisanie auta |
| „Brak towaru w magazynie” | W mroźni nie ma żadnego smaku | Poczekaj na partie z Produkcji |
| „Błąd podczas wydania towaru” | Wydanie się nie udało, np. ktoś w tym czasie wydał tę partię | Sprawdź stan partii i spróbuj jeszcze raz |
| „Błąd podczas rejestracji zwrotu” | Zwrot się nie zapisał | Spróbuj jeszcze raz |
| „Nie udało się zgłosić straty.” | Strata się nie zapisała | Spróbuj jeszcze raz |
