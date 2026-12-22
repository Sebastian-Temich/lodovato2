# Instrukcja: Magazyn

Panel Magazynu służy osobie, która pilnuje mroźni centralnej. Widzisz w nim wszystkie partie w mroźni w
kolejności wydawania, wydajesz towar do punktów przez kierowcę, przyjmujesz zwroty i zgłaszasz straty.
Zamówieniami klientów hurtowych zajmuje się Logistyka.

Logowanie i zasady wspólne dla wszystkich ról są w [spisie treści](README.md).

## Menu

Po zalogowaniu otwiera się widok „Stan magazynu”. Na komputerze menu jest stale po lewej stronie. Na tablecie i
telefonie otwierasz je przyciskiem „Menu” u góry ekranu.

| Grupa | Widok | Do czego |
|---|---|---|
| Mroźnia | [Stan magazynu](#magazyn-stan) | Partie w mroźni według smaku, od najstarszej |
| Ruchy | [Wydanie do POS](#magazyn-wydanie) | Wydanie towaru kierowcy dla punktu |
| Ruchy | [Zwroty](#magazyn-zwroty) | Przyjęcie towaru z punktu albo z auta |
| Ruchy | [Straty](#magazyn-straty) | Zgłoszenie utraty towaru |
| Pomoc | Instrukcja | Ta instrukcja |

## Hasło i pierwsze logowanie {#haslo}

Konto i hasło tymczasowe dostajesz od administratora. Własne hasło ustawiasz przy pierwszym logowaniu.

### Ustaw własne hasło

1. Na ekranie logowania wpisz swój adres i hasło tymczasowe. Kliknij „ZALOGUJ SIĘ”.
2. Na ekranie „Ustaw własne hasło” wpisz „Nowe hasło” i jeszcze raz to samo w polu „Powtórz nowe hasło”.
3. Kliknij „Ustaw hasło”. Pojawi się komunikat „Hasło ustawione” i otworzy się twój panel.

![Ekran Ustaw własne hasło, pola Nowe hasło i Powtórz nowe hasło, przycisk Ustaw hasło](zrzuty/konto/ustaw_haslo.png)

Hasło ma co najmniej 8 znaków, w tym literę i cyfrę, i musi być inne niż tymczasowe. Dopóki go nie ustawisz, nie
otworzysz żadnego widoku.

### Zmień hasło

1. Kliknij „Zmień hasło” w nagłówku, obok „Wyloguj” (na telefonie sama ikona kłódki).
2. Wpisz „Obecne hasło”, „Nowe hasło” i „Powtórz nowe hasło”.
3. Kliknij „Zmień hasło” pod polami. Pojawi się komunikat „Hasło zmienione”.

![Okno Zmień hasło, pola Obecne hasło, Nowe hasło i Powtórz nowe hasło](zrzuty/konto/zmien_haslo.png)

Na tym urządzeniu pracujesz dalej. Na innych urządzeniach zaloguj się nowym hasłem.

### Gdy nie pamiętasz hasła

Poproś administratora o nowe hasło tymczasowe i ustaw własne jak przy pierwszym logowaniu. „Zapomniałeś hasła?” na
ekranie logowania mówi to samo: aplikacja nie wysyła wiadomości e-mail. Komunikaty o haśle wyjaśnia
[spis treści](README.md).

## Stan magazynu {#magazyn-stan}

Widok „Stan wg smaku” pokazuje partie w mroźni pogrupowane według smaku. Niczego tu nie zapisujesz.

**Jak wejść:** widok otwiera się po zalogowaniu. Z innego widoku: menu, grupa „Mroźnia”, „Stan magazynu”.

![Widok Stan magazynu: partie pogrupowane według smaku, pierwsza do wydania w ramce, oznaczenia Zalega i Dojrzewa](zrzuty/magazyn/stan.png)

Na górze widać „szt. łącznie” i liczbę partii „zalegających”, a przy każdym smaku łączną liczbę sztuk.

### Sprawdź, którą partię wydać

1. W polu „Szukaj smaku...” wpisz nazwę smaku.
2. Znajdź partię w ramce: to najstarsza gotowa partia, idzie pierwsza.
3. Sprawdź oznaczenia pozostałych partii.

Oznaczenia partii:

- „Dojrzewa”: partia ma mniej niż 18 godzin. Można ją wydać, ale z ostrzeżeniem.
- „Zalega”: partia leży w mroźni dłużej niż 14 dni. Wydaj ją jak najszybciej.

Gdy nic nie pasuje: „Brak smaków pasujących do wyszukiwania.” Gdy mroźnia jest pusta: „Magazyn jest pusty”.

**Przejścia:** wybraną partię wydasz w widoku [Wydanie do POS](#magazyn-wydanie). Towar, który wrócił, przyjmiesz
w widoku [Zwroty](#magazyn-zwroty), a uszkodzony zgłosisz w widoku [Straty](#magazyn-straty).

## Wydanie do POS {#magazyn-wydanie}

Wydajesz towar z mroźni na auto kierowcy, dla wybranego punktu. Kierowca dostaje ten punkt na swojej trasie na
dziś.

**Jak wejść:** menu, grupa „Ruchy”, „Wydanie do POS”.

![Widok Wydanie do POS: ponumerowane kroki wyboru odbiorcy, smaku i partii](zrzuty/magazyn/wydanie.png)

Formularz ma cztery kroki. Kolejny krok jest wyszarzony, dopóki nie wypełnisz poprzedniego.

### Wydaj towar do punktu

1. W kroku „Wybierz Odbiorcę” otwórz listę „Wybierz odbiorcę...” i wybierz punkt.
2. W kroku „Wybierz Smak” kliknij kafelek smaku. Widać tylko smaki, które są w mroźni.
3. W kroku „Wybierz Partię” kliknij partię. Partia „REKOMENDOWANA” to najstarsza. Ilość ustawi się na cały
   stan partii.
4. Jeśli wydajesz mniej, zmień liczbę w polu „Ilość (szt.)”.
5. W kroku „Wybierz Kierowcę” wybierz kierowcę z listy „Wybierz kierowcę...”.
6. Sprawdź podsumowanie („Wydajesz”, „Kierowca”, „Do”) i kliknij „Wydaj Towar” (na przycisku jest liczba sztuk).
7. Jeśli partia ma mniej niż 18 godzin, pojawi się okno „Świeża produkcja”. Kliknij „Tak, wydaj mimo to” albo
   „Anuluj”.
8. Pojawi się komunikat „Towar wydany!” z ilością, kierowcą i punktem. Formularz się wyczyści.

Uwaga: „REKOMENDOWANA” to zawsze najstarsza partia, także gdy jeszcze dojrzewa, a w widoku „Stan magazynu” w ramce
jest najstarsza partia gotowa. Przed wydaniem sprawdź oznaczenie partii: „DOJRZEWANIE”, „ZALEGAJĄCE” albo „OK”.

**Przejścia:** po wydaniu stan partii maleje w widoku [Stan magazynu](#magazyn-stan). Gdy kierowca odda towar,
przyjmij go w widoku [Zwroty](#magazyn-zwroty).

## Zwroty {#magazyn-zwroty}

Tu przyjmujesz do mroźni towar, który wraca z punktu albo z auta.

**Jak wejść:** menu, grupa „Ruchy”, „Zwroty”.

![Widok Zwroty: formularz Rejestracja Zwrotu do Mroźni Centralnej z listą wyboru punktu albo auta](zrzuty/magazyn/zwroty.png)

### Przyjmij zwrot do mroźni

1. W polu „Lokalizacja źródłowa” wybierz punkt albo auto, z którego wraca towar.
2. W polu „Partia do zwrotu” wybierz partię (przy partii jest smak, numer i ilość).
3. Wpisz ilość. Nie wpiszesz więcej, niż jest w wybranej lokalizacji.
4. Jeśli chcesz, opisz powód w polu „Powód zwrotu”.
5. Kliknij „Zarejestruj zwrot”.
6. Pojawi się komunikat „Zwrot zarejestrowany pomyślnie”.

Gdy w wybranej lokalizacji nie ma towaru: „Brak towaru w wybranej lokalizacji”.

**Przejścia:** przyjęty towar jest w widoku [Stan magazynu](#magazyn-stan). Jeśli nie nadaje się do sprzedaży,
zgłoś go potem w widoku [Straty](#magazyn-straty).

## Straty {#magazyn-straty}

Tu zgłaszasz towar, który został zniszczony albo zginął. Strata od razu zmniejsza stan mroźni.

**Jak wejść:** menu, grupa „Ruchy”, „Straty”.

![Widok Straty: formularz Zgłoś stratę towaru z polami Partia, Ilość i Powód straty](zrzuty/magazyn/straty.png)

### Zgłoś stratę

1. W polu „Partia *” wybierz partię.
2. Wpisz ilość (najwyżej tyle, ile jest w partii).
3. Opisz przyczynę w polu „Powód straty *”.
4. Kliknij „Zgłoś stratę”. Przycisk działa dopiero, gdy wszystkie trzy pola są wypełnione.
5. Pojawi się komunikat „Strata zgłoszona” z liczbą sztuk.

Straty nie cofniesz sam: gdy się pomylisz, poproś administratora o korektę stanu.

**Przejścia:** sprawdź nowy stan partii w widoku [Stan magazynu](#magazyn-stan).

## Zmiany na żywo

Po kilku sekundach, bez odświeżania strony, w widoku „Stan magazynu” i w formularzach widzisz:

- nowe partie z Produkcji;
- załadunki i wydania Logistyki, dostawy kierowców i zwroty, które zmieniają stan mroźni.

Listy odbiorców, kierowców i lokalizacji w formularzach nie odświeżają się same. Gdy brakuje nowego punktu albo
kierowcy, odśwież stronę.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Podaj ilość od 1 do” (z liczbą) | Ilość jest większa niż stan partii albo równa zero | Popraw ilość |
| „Brak kierowców z przypisanymi ciężarówkami” | Żaden kierowca nie ma auta | Poproś administratora o przypisanie auta |
| „Brak towaru w magazynie” | W mroźni nie ma żadnego smaku | Poczekaj na partie z Produkcji |
| „Błąd podczas wydania towaru” | Wydanie się nie udało, np. ktoś w tym czasie wydał tę partię | Sprawdź stan partii i spróbuj jeszcze raz |
| „Błąd podczas rejestracji zwrotu” | Zwrot się nie zapisał | Spróbuj jeszcze raz |
| „Nie udało się zgłosić straty.” | Strata się nie zapisała | Spróbuj jeszcze raz |
