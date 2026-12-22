# Instrukcja: Produkcja

Panel Produkcji służy osobie, która wytwarza lody. Rejestrujesz w nim każdą partię, która trafia do mroźni
centralnej, dodajesz nowe smaki do katalogu i przeglądasz stan mroźni oraz historię partii. Zarejestrowana
partia od razu staje się widoczna dla Magazynu, Logistyki, Administratora i klientów hurtowych.

Logowanie i zasady wspólne dla wszystkich ról są w [spisie treści](README.md).

## Menu

Po zalogowaniu otwiera się widok „Zasilenie”. Na komputerze menu jest stale po lewej stronie. Na tablecie i
telefonie otwierasz je przyciskiem „Menu” u góry ekranu.

| Grupa | Widok | Do czego |
|---|---|---|
| Produkcja | [Zasilenie](#produkcja-zasilenie) | Rejestracja partii i lista „Dziś Wyprodukowano” |
| Produkcja | [Mroźnia](#produkcja-mroznia) | Stan mroźni centralnej według smaku (tylko podgląd) |
| Katalog | [Smaki](#produkcja-smaki) | Dodanie nowego smaku |
| Historia | [Historia partii](#produkcja-historia) | Zarejestrowane partie z wybranych dni |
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

## Zasilenie {#produkcja-zasilenie}

Tu rejestrujesz nowe partie lodów i poprawiasz ilości partii z dzisiaj.

**Jak wejść:** widok otwiera się po zalogowaniu. Z innego widoku: menu, grupa „Produkcja”, „Zasilenie”.

![Widok Zasilenie: kafelki smaków z wyszukiwarką i kategoriami oraz lista Dziś Wyprodukowano](zrzuty/produkcja/zasilenie.png)

Widzisz kafelki smaków, wyszukiwarkę „Znajdź smak...”, przyciski kategorii i listę „Dziś Wyprodukowano”. Dopóki
nie wybierzesz smaku, panel obok kafelków pokazuje „Wybierz smak, aby zarejestrować partię.”

### Zarejestruj partię (główny przebieg)

Od tej partii zaczyna się droga lodów do punktów i klientów.

1. W polu „Znajdź smak...” wpisz część nazwy smaku albo kliknij kategorię.
2. Kliknij kafelek smaku. Otworzy się panel rejestracji z nazwą smaku i dzisiejszą datą (na telefonie wysuwa
   się od dołu ekranu).
3. W części „Typ partii” wybierz „PEŁNA” (pełne kuwety) albo „RESZTKA” (niepełna kuweta).
4. W części „Ilość kuwet” ustaw liczbę przyciskami minus i plus albo dodaj „+5” lub „+10”. Najmniejsza ilość
   to 1.
5. Dla partii „PEŁNA” waga netto liczy się sama. Dla partii „RESZTKA” wpisz wagę w polu „Waga netto łączna (g) *”.
6. Jeśli chcesz, dopisz uwagę w polu „Notatka (opcjonalnie)”.
7. Kliknij „Zapisz i zamknij”. Gdy rejestrujesz od razu kolejną partię, kliknij „Zapisz i dodaj kolejną”.
8. Pojawi się komunikat zaczynający się od „Zarejestrowano” z ilością, typem partii i smakiem, a partia
   pojawi się na liście „Dziś Wyprodukowano”.

Uwaga: po „Zapisz i dodaj kolejną” formularz się czyści, a typ partii przełącza się na drugi (z „PEŁNA” na
„RESZTKA” i odwrotnie). Sprawdź go przed kolejnym zapisem.

### Sprawdź partie z dzisiaj

Lista „Dziś Wyprodukowano” pokazuje partie zarejestrowane dzisiaj. Oznaczenia przy partii:

- „DOJRZEWANIE”: partia ma mniej niż 18 godzin. Można ją wydać, ale Magazyn, Logistyka i klient hurtowy zobaczą
  ostrzeżenie.
- „PEŁNA” albo „RESZTKA” (z wagą w gramach).
- „✓ MROŹNIA OK”: partia jest w mroźni.
- „⚠ BRAK W MROŹNI”: partia nie trafiła do mroźni. Zgłoś to administratorowi.

Pusta lista pokazuje: „Brak zarejestrowanych partii. Kliknij smak aby rozpocząć.”

### Popraw ilość dzisiejszej partii

1. Na liście „Dziś Wyprodukowano” kliknij ikonę ołówka obok ilości.
2. Wpisz poprawną liczbę.
3. Kliknij ikonę ptaszka albo naciśnij Enter (ikona krzyżyka albo Escape anuluje zmianę).
4. Pojawi się komunikat „Ilość zaktualizowana”.

**Przejścia:** partia zwiększa stan w widoku [Mroźnia](#produkcja-mroznia) i zostaje w widoku
[Historia partii](#produkcja-historia). Gdy na kafelkach brakuje smaku, dodaj go w widoku [Smaki](#produkcja-smaki).

## Mroźnia {#produkcja-mroznia}

Podgląd „Stan Mroźni Centralnej”: ile sztuk każdego smaku jest teraz w mroźni. Niczego tu nie zapisujesz.

**Jak wejść:** menu, grupa „Produkcja”, „Mroźnia”.

![Widok Mroźnia: tabela smaków z kolumnami Pełna, Resztka i Razem](zrzuty/produkcja/mroznia.png)

### Sprawdź stan smaku

1. W polu „Szukaj smaku...” wpisz nazwę albo zawęź tabelę listą „Kategoria”.
2. Odczytaj kolumny „Pełna” (pełne kuwety), „Resztka” (niepełne kuwety) i „Razem”.

**Przejścia:** gdy smaku jest mało, zarejestruj partię w widoku [Zasilenie](#produkcja-zasilenie). Skąd wziął się
stan, sprawdzisz w widoku [Historia partii](#produkcja-historia).

## Smaki {#produkcja-smaki}

Tu dodajesz nowy smak do katalogu. Nazwy i ceny istniejących smaków zmienia administrator.

**Jak wejść:** menu, grupa „Katalog”, „Smaki”.

![Widok Smaki: formularz Dodaj Nowy Smak z nazwą i kategorią](zrzuty/produkcja/smaki.png)

### Dodaj nowy smak

1. Wpisz nazwę w polu „Nazwa smaku *”.
2. Wybierz kategorię z listy „Kategoria *”. Kolor smaku ustawi się sam.
3. Kliknij „Dodaj Smak”.
4. Pojawi się komunikat „Dodano smak:” z nazwą smaku.

**Przejścia:** nowy smak od razu jest na kafelkach w widoku [Zasilenie](#produkcja-zasilenie).

## Historia partii {#produkcja-historia}

Widok „Historia Zasileń” pokazuje zarejestrowane partie, od najnowszych.

**Jak wejść:** menu, grupa „Historia”, „Historia partii”.

![Widok Historia partii: pola dat Od i Do oraz tabela zarejestrowanych partii](zrzuty/produkcja/historia.png)

### Znajdź partie z wybranych dni

1. W polach „Od:” i „Do:” wybierz pierwszy i ostatni dzień, np. 01.12.2026 i 17.12.2026.
2. Odczytaj tabelę: „Data”, „Smak”, „Typ”, „Ilość”, „Waga netto”, „Użytkownik”.

Przeglądarka ustawiona na język polski pokazuje daty w kolejności dzień, miesiąc, rok. Na zrzucie pola mają układ
przeglądarki angielskiej. Gdy w zakresie nic nie ma: „Brak operacji w wybranym zakresie”.

**Przejścia:** pomyłkę w partii z dzisiaj poprawisz w widoku [Zasilenie](#produkcja-zasilenie), na liście „Dziś
Wyprodukowano”. Obecny stan smaku jest w widoku [Mroźnia](#produkcja-mroznia).

## Zmiany na żywo

Nie musisz odświeżać strony. Po kilku sekundach widzisz:

- w widokach „Mroźnia” i „Historia partii”: wydania Magazynu, zwroty, straty, załadunki Logistyki i dostawy
  kierowców, które zmieniają stan mroźni;
- w widoku „Mroźnia”: także zamówienia hurtowe klientów, które rezerwują towar;
- na kafelkach w widoku „Zasilenie”: nowe smaki dodane przez inną osobę.

Twoja partia pojawia się na żywo u Magazynu (Stan magazynu), Logistyki (Stan mroźni), Administratora (Mroźnia,
Stan globalny, Pulpit) i w katalogu klienta hurtowego.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Podaj poprawną wagę netto (> 0)” | Dla partii „RESZTKA” waga jest pusta albo równa zero | Wpisz wagę w gramach |
| „Błąd podczas rejestracji partii” | Zapis się nie udał | Spróbuj jeszcze raz; gdy się powtarza, zgłoś administratorowi |
| „Ilość musi być większa od 0” | Przy poprawie ilości wpisano zero | Wpisz liczbę większą od zera |
| „Błąd podczas aktualizacji ilości” | Poprawka ilości się nie zapisała | Spróbuj jeszcze raz |
| „Podaj nazwę smaku” albo „Wybierz kategorię” | Formularz smaku jest niepełny | Uzupełnij pole |
| „Smak o tej nazwie już istnieje” | Taki smak jest w katalogu | Sprawdź nazwę na kafelkach w widoku „Zasilenie” |
| „Błąd dodawania smaku” | Zapis smaku się nie udał | Spróbuj jeszcze raz |
| „Nie znaleziono smaku” | Wyszukiwarka nic nie znalazła | Wpisz krótszy fragment nazwy albo wybierz „Wszystkie” |
