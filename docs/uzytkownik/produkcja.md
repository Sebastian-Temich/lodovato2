# Produkcja: instrukcja krok po kroku

> Szkic, stan na 2026-12-10, przed testem właściciela.

[← Spis treści](README.md)

## Do czego służy ta rola

Panel Produkcji służy osobie, która wytwarza lody. Rejestrujesz w nim każdą partię, która trafia do
mroźni centralnej, dodajesz nowe smaki do katalogu i przeglądasz stan mroźni oraz historię partii.
Zarejestrowana partia od razu staje się widoczna dla Magazynu, Logistyki, Prezesa i klientów
hurtowych.

## Menu

Po zalogowaniu otwiera się widok „Zasilenie”. Menu ma trzy grupy:

| Grupa | Widok | Do czego |
|---|---|---|
| Produkcja | Zasilenie | Rejestracja nowych partii i lista „Dziś Wyprodukowano” |
| Produkcja | Mroźnia | Stan mroźni centralnej według smaku (tylko podgląd) |
| Katalog | Smaki | Dodanie nowego smaku |
| Historia | Historia partii | Wszystkie zarejestrowane partie z filtrem dat |

Na szerokim ekranie menu jest stale po lewej stronie. Na tablecie i telefonie otwierasz je przyciskiem
„Menu” u góry ekranu.

## Zasilenie

Na ekranie widzisz kafelki smaków, wyszukiwarkę „Znajdź smak...”, przyciski kategorii („Wszystkie” i
kategorie smaków) oraz listę „Dziś Wyprodukowano”. Dopóki nie wybierzesz smaku, panel obok kafelków
pokazuje: „Wybierz smak, aby zarejestrować partię.”

### Zarejestruj partię (główny przebieg)

To pierwszy krok całego łańcucha dostaw: od tej partii zaczyna się droga lodów do punktów i klientów.

1. W polu „Znajdź smak...” wpisz część nazwy smaku albo kliknij kategorię.
2. Kliknij kafelek smaku. Otworzy się panel rejestracji z nazwą smaku i dzisiejszą datą (na telefonie
   wysuwa się od dołu ekranu).
3. W części „Typ partii” wybierz „PEŁNA” (pełne kuwety) albo „RESZTKA” (niepełna kuweta).
4. W części „Ilość kuwet” ustaw liczbę przyciskami minus i plus albo szybko dodaj „+5” lub „+10”.
   Najmniejsza ilość to 1.
5. Dla partii „PEŁNA” waga netto liczy się sama. Dla partii „RESZTKA” wpisz wagę w polu „Waga netto
   łączna (g) *”.
6. Jeśli chcesz, dopisz uwagę w polu „Notatka (opcjonalnie)”.
7. Kliknij „Zapisz i zamknij”. Jeśli rejestrujesz od razu kolejną partię, kliknij „Zapisz i dodaj
   kolejną”: formularz się wyczyści, a typ partii przełączy się na drugi (z „PEŁNA” na „RESZTKA” i
   odwrotnie), więc sprawdź go przed kolejnym zapisem.
8. Pojawi się komunikat zaczynający się od „Zarejestrowano” z ilością, typem partii i smakiem, a
   partia pojawi się na liście „Dziś Wyprodukowano”.

### Lista „Dziś Wyprodukowano”

Lista pokazuje partie zarejestrowane dzisiaj. Przy każdej partii są oznaczenia:

- „DOJRZEWANIE”: partia ma mniej niż 18 godzin. Można ją wydać, ale Magazyn, Logistyka i klient
  hurtowy zobaczą ostrzeżenie.
- „PEŁNA” albo „RESZTKA” (z wagą w gramach).
- „✓ MROŹNIA OK”: partia jest w mroźni. „⚠ BRAK W MROŹNI”: partia nie trafiła do mroźni; zgłoś to
  administratorowi.

Gdy lista jest pusta, widzisz: „Brak zarejestrowanych partii. Kliknij smak aby rozpocząć.”

### Popraw ilość dzisiejszej partii

1. Na liście „Dziś Wyprodukowano” kliknij ikonę ołówka obok ilości.
2. Wpisz poprawną liczbę.
3. Kliknij ikonę ptaszka albo naciśnij Enter (ikona krzyżyka albo Escape anuluje zmianę).
4. Pojawi się komunikat „Ilość zaktualizowana”.

## Mroźnia

Widok „Stan Mroźni Centralnej” pokazuje, ile sztuk każdego smaku jest w mroźni: kolumny „Smak”,
„Pełna”, „Resztka” i „Razem”. Smak znajdziesz w polu „Szukaj smaku...”, a listę zawęzisz listą
„Kategoria”. Tutaj niczego nie zapisujesz.

## Smaki

### Dodaj nowy smak

1. Otwórz widok „Smaki”. Zobaczysz formularz „Dodaj Nowy Smak”.
2. Wpisz nazwę w polu „Nazwa smaku *”.
3. Wybierz kategorię z listy „Kategoria *”. Kolor smaku ustawi się sam.
4. Kliknij „Dodaj Smak”.
5. Pojawi się komunikat „Dodano smak:” z nazwą smaku. Nowy smak od razu jest na kafelkach w widoku
   „Zasilenie”.

## Historia partii

Widok „Historia Zasileń” pokazuje zarejestrowane partie, od najnowszych. Zakres dat ustawisz w polach
„Od:” i „Do:”. Kolumny: „Data”, „Smak”, „Typ”, „Ilość”, „Waga netto”, „Użytkownik”. Gdy w zakresie
nic nie ma: „Brak operacji w wybranym zakresie”.

## Co widać na żywo z innych paneli

Nie musisz odświeżać strony. Po kilku sekundach widzisz:

- w widokach „Mroźnia” i „Historia partii”: wydania Magazynu, zwroty, straty, załadunki Logistyki i dostawy
  kierowców, które zmieniają stan mroźni;
- w „Mroźni”: także zamówienia hurtowe klientów, które rezerwują towar;
- na kafelkach „Zasilenia”: nowe smaki dodane przez inną osobę.

Twoja partia pojawia się na żywo u Magazynu (Stan magazynu), Logistyki (Stan mroźni), Prezesa
(Mroźnia, Stan globalny, Pulpit) i w katalogu klienta hurtowego.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Podaj poprawną wagę netto (> 0)” | Dla partii „RESZTKA” waga jest pusta albo równa zero | Wpisz wagę w gramach |
| „Błąd podczas rejestracji partii” | Zapis się nie udał | Spróbuj jeszcze raz; gdy się powtarza, zgłoś administratorowi |
| „Ilość musi być większa od 0” | Przy poprawie ilości wpisano zero | Wpisz liczbę większą od zera |
| „Błąd podczas aktualizacji ilości” | Poprawka ilości się nie zapisała | Spróbuj jeszcze raz |
| „Podaj nazwę smaku” albo „Wybierz kategorię” | Formularz smaku jest niepełny | Uzupełnij pole |
| „Smak o tej nazwie już istnieje” | Taki smak jest w katalogu | Sprawdź nazwę na kafelkach w „Zasileniu” |
| „Błąd dodawania smaku” | Zapis smaku się nie udał | Spróbuj jeszcze raz |
| „Nie znaleziono smaku” | Wyszukiwarka nic nie znalazła | Wpisz krótszy fragment nazwy albo wybierz „Wszystkie” |
