# Administrator: instrukcja krok po kroku

> Szkic, stan na 2026-12-15 (z mapą z N14), przed testem właściciela.

[← Spis treści](README.md)

## Do czego służy ta rola

Administrator zarządza całą aplikacją: kontami i rolami, lokalizacjami, katalogiem smaków,
konfiguracją punktów, uprawnieniami do widoków oraz korektami stanów. Widzi też wszystko, co widzi
Prezes: zamówienia, trasy, mroźnię i stany punktów. Tylko administrator ma widok „Uprawnienia” i
zawsze widzi wszystkie widoki, niezależnie od ustawień uprawnień.

## Menu

Po zalogowaniu otwiera się „Pulpit” panelu administratora. Menu jest po lewej stronie (na tablecie
otwierasz je przyciskiem „Menu”). Przy pozycjach „Zamówienia B2B” i „Zamówienia POS” liczba pokazuje sprawy
w toku.

| Grupa | Widok | Do czego |
|---|---|---|
| Operacje | Pulpit | Sprawy do decyzji, etapy zamówień hurtowych, liczby dnia |
| Operacje | Zamówienia B2B | Zamówienia klientów hurtowych: podgląd, edycja ilości, anulowanie |
| Operacje | Zamówienia POS | Zapotrzebowania punktów (podgląd) |
| Operacje | Trasy | Rejestr dostaw wszystkich kierowców |
| Operacje | Mroźnia | Stan mroźni i dostępność smaków dla klientów hurtowych |
| Stany | Stan POS | Stan i inwentaryzacje wszystkich punktów |
| Stany | Stan globalny | Stan każdego smaku w każdej lokalizacji |
| Stany | Magazyn suchy | Produkty suche i braki w punktach |
| Katalog | Produkty | Słownik smaków |
| Katalog | Lokalizacje | Punkty, mroźnie, magazyny suche, auta; pinezka punktu na mapie |
| Katalog | Mapa punktów | Punkty sprzedaży i klientów hurtowych na jednej mapie |
| Katalog | Alokacje | Limity smaków dla klientów hurtowych |
| Kontrola | Dziennik | Wszystkie operacje magazynowe |
| Kontrola | Korekty | Ręczna korekta stanów mroźni |
| Kontrola | Bezpieczeństwo | Blokada partii |
| Kontrola | Porządkowanie | Stare, zawieszone rekordy do ukrycia |
| System | Użytkownicy | Konta i role |
| System | Konfig. POS | Pojemność i stany optymalne punktów |
| System | Uprawnienia | Kto widzi które widoki (tylko administrator) |

Administrator może też otworzyć każdy inny panel (Produkcja, Magazyn, Logistyka, Punkt sprzedaży,
Klient B2B), wpisując jego adres albo używając zakładki w przeglądarce. Adresy są w
[spisie treści](README.md#prezes-i-administrator-w-innych-panelach).

## Archiwizacja (wspólne dla kilku widoków)

W widokach „Zamówienia B2B”, „Zamówienia POS”, „Trasy” i „Porządkowanie” przy rekordzie jest menu z
trzema kropkami. Filtr nad listą przełącza „Aktywne”, „Historia”, „Archiwalne” i „Wszystkie”.

1. Kliknij trzy kropki przy rekordzie i wybierz „Archiwizuj”.
2. W oknie „Archiwizacja rekordu” wpisz „Powód archiwizacji” (co najmniej 3 znaki).
3. Kliknij „Archiwizuj”. Pojawi się komunikat „Zarchiwizowano”. Rekord znika z listy aktywnych, ale
   zostaje w bazie.
4. Żeby przywrócić: przełącz filtr na „Archiwalne”, kliknij trzy kropki i wybierz „Przywróć”
   (komunikat „Przywrócono”).

Gdy się nie uda, widzisz „Błąd archiwizacji” albo „Błąd” z opisem.

## Pulpit

Nagłówek pokazuje datę i liczbę spraw do decyzji. Przyciski „Korekta” i „Dodaj smak” otwierają widoki
„Korekty” i „Produkty”.

- Karta „Wymaga uwagi”: sprawy (np. zamówienia hurtowe czekające na akceptację, aktywne zamówienia
  punktów) i alerty („Błąd”, „Ostrzeżenie”, „Informacja”). „Przejrzyj” otwiera sprawę, przycisk z
  ptaszkiem oznacza alert jako załatwiony („Alert usunięty”). Gdy nic nie czeka: „Wszystko zrobione.
  Nic nie czeka.”
- „Zamówienia B2B — etapy”: liczby zamówień w etapach „Złożone”, „Przyjęte do realizacji”,
  „Spakowane”, „W dostawie”.
- Kafle „Mroźnia PEŁNE”, „Mroźnia RESZTKI”, „Całkowity Stan”, „Wartość Magazynu”, „B2B Złożone”,
  „B2B Przyjęte / W trasie”, „Alerty”, „POS Aktywne”, „Dostawy w trasie”, „Braki Suche”. Kafel
  prowadzący do widoku wyłączonego w uprawnieniach jest wyszarzony.

## Zamówienia B2B

Tabela „Zamówienia B2B” z kolumnami „Numer”, „Klient”, „Data dostawy”, „Status”, „Pozycje”, „Akcje”.
Listę zawęzisz filtrem i listą „Wszystkie statusy”. Kliknięcie numeru rozwija pozycje i uwagi.
Przyjmowanie zamówień robi Logistyka.

### Zmień ilości w zamówieniu

Tylko zamówienie ze statusem „Złożone”.

1. Kliknij numer zamówienia.
2. Kliknij „Edytuj”. Otworzy się okno „Edycja zamówienia B2B”.
3. Zmień ilości.
4. Kliknij „Zapisz Zmiany”. Pojawi się komunikat „Zaktualizowano ilości w zamówieniu”.

Ilość musi być większa od zera, inaczej widzisz „Ilość musi być większa od zera.” i nic się nie
zapisuje.

### Anuluj zamówienie

Przycisk „Anuluj” jest przy zamówieniach złożonych, przyjętych i spakowanych. Działa od razu, bez
pytania: komunikat „Zaktualizowano” i status „Anulowane”.

## Zamówienia POS

Tabela „Zapotrzebowania POS” z kolumnami „POS”, „Data”, „Status”, „Pozycje”. Statusy: „Złożone”,
„Przyjęte”, „Gotowe”, „W dostawie”, „Dostarczone”, „Częściowe”, „Anulowane”. Widok służy do podglądu i
archiwizacji. Zapotrzebowanie punktu pojawia się tu na żywo po zapisaniu inwentaryzacji z brakami.

## Trasy

„Rejestr Dostaw” wszystkich kierowców: liczniki „Łącznie tras”, „Dostarczonych”, „Potwierdzonych”,
„Produktów” i zakładki „Wszystkie”, „POS”, „B2B”. Karta trasy pokazuje kierowcę, odbiorcę i stan
(„W drodze”, „Dost.”, „Potw.”). Administrator może archiwizować i przywracać punkty tras każdego
kierowcy.

## Mroźnia

„Mroźnia Centralna” pokazuje dla każdego smaku „PEŁNE”, „RESZTKI”, „B2B Widoczne”, „Rezerw.”,
„Dostępne” i przełącznik „B2B”.

### Ustaw, co widzi klient hurtowy

1. Przełącznikiem w kolumnie „B2B” włącz albo wyłącz smak dla klientów hurtowych.
2. W polu „B2B Widoczne” wpisz, ile sztuk mają widzieć klienci (najwyżej tyle, ile jest pełnych).
   Zmiana zapisuje się od razu.

## Stan POS

Lista punktów z kolumnami „Punkt”, „Ostatnia inwentaryzacja”, „Status”, „Zajętość”, „Puste kuwety”,
„Akcja”. Filtry: „Szukaj”, „Status” (OK, WARNING, ERROR) i „Inwentaryzacja” (np. „Dzisiaj”, „Starsze
niż 24h”). Przy punkcie widać liczbę braków, np. „1 brak”, „2 braki”, „5 braków”. „Szczegóły” otwiera
panel punktu: witrynę i szafę według smaku oraz braki. Komunikat „Przeterminowana inwentaryzacja”
znaczy, że punkt nie robił inwentaryzacji od ponad 24 godzin.

## Stan globalny

„Globalny Stan Magazynowy”: wiersze to smaki, kolumny to lokalizacje, a ostatnia kolumna i ostatni
wiersz to „SUMA”. Zero jest czerwone, mała liczba pomarańczowa. Stan punktu uwzględnia dostawy po
ostatniej inwentaryzacji. Widok tylko do odczytu.

## Magazyn suchy

Zakładka „Produkty”: lista produktów suchych z kolumną „Optymalna ilość” i przełącznikiem „Aktywny”.

### Dodaj produkt suchy

1. Kliknij „Dodaj”.
2. W oknie „Nowy produkt suchy” wpisz „Nazwa” i „Ilość optymalna”.
3. Kliknij „Zapisz”. Pojawi się komunikat „Dodano produkt”.

Zakładka „Braki” pokazuje braki produktów suchych w punktach („Brak braków”, gdy ich nie ma).

## Produkty

„Słownik Produktów”: tabela smaków z kolorem, nazwą, kategorią, ceną, wagą, statusem i dostępnością
dla klientów hurtowych. Kliknięcie znacznika „Aktywny” albo „Nieaktywny” zmienia status.

### Dodaj smak

1. Kliknij „DODAJ SMAK”.
2. W oknie „Nowy Smak” wpisz „Nazwa smaku” i wybierz „Kategoria”.
3. Uzupełnij „Cena (PLN)” i „Domyślna waga netto (kg)”, zaznacz „Dostępny dla klientów B2B” i
   „Opakowanie zwrotne”, jeśli trzeba.
4. Kliknij „DODAJ SMAK”. Pojawi się komunikat „Smak dodany!”.

### Zmień nazwę albo usuń smak

- „Edytuj nazwę” otwiera okno „Edycja Nazwy Produktu”: wpisz nazwę i kliknij „Zapisz”.
- „Usuń” pyta o potwierdzenie. Smaku z historią nie da się usunąć („Zablokowano usunięcie”): zmień
  jego status na „Nieaktywny”.

## Lokalizacje

Lista w sekcjach „Punkty Sprzedaży (POS)”, „Lokalizacje B2B”, „Mroźnie”, „Magazyny Suche”, „Pojazdy”.
Kolumna stanu punktu uwzględnia dostawy po ostatniej inwentaryzacji. Po rozwinięciu widać pracowników
(„Lider”, „Sprzedawca”) i przycisk „Szczegóły lokalizacji →”.

### Dodaj lokalizację

1. Kliknij „Dodaj”.
2. W oknie „Dodaj lokalizację” wpisz „Nazwa” i „Adres” i wybierz „Typ” („Mroźnia”, „Magazyn Suchy”,
   „Punkt Sprzedaży”, „Punkt B2B”, „Auto”).
3. Dla punktu B2B wybierz „Klient B2B”.
4. Dla punktu sprzedaży i punktu B2B pod adresem jest mapa: możesz od razu ustawić pinezkę (opis niżej,
   „Miejsce punktu na mapie”). Pinezka nie jest wymagana.
5. Kliknij „Dodaj”. Pojawi się komunikat „Dodano lokalizację”.

### Miejsce punktu na mapie

Pinezka mówi kierowcy, gdzie dokładnie jest punkt (np. wejście od podwórza). Z pinezki korzystają mapa
trasy, przycisk „Nawiguj” i widok „Mapa punktów”. Mapa jest tylko przy punktach sprzedaży i punktach B2B;
mroźnia, magazyn suchy i auta jej nie mają.

1. Kliknij ikonę ołówka przy punkcie (albo „Dodaj” przy nowym punkcie i wpisz „Adres”).
2. Pod adresem widzisz mapę Polski i napis „Nie wskazano miejsca na mapie…”. Przy edycji punktu z
   pinezką mapa od razu pokazuje zapisane miejsce.
3. Kliknij „Znajdź na mapie”. Przycisk na chwilę zmieni się w „Szukam…”, a mapa przybliży się do adresu i
   postawi pinezkę. Pod mapą zobaczysz „Miejsce wskazane. Możesz przeciągnąć pinezkę.”
4. Sprawdź, czy pinezka stoi przy wejściu. Jeśli nie, przeciągnij ją albo kliknij właściwe miejsce na
   mapie. Mapę przybliżasz przyciskami „+” i „−”.
5. Kliknij „Zapisz”. Pojawi się komunikat „Zapisano lokalizację” (przy nowym punkcie kliknij „Dodaj”:
   komunikat „Dodano lokalizację”).

- Adresu nie trzeba poprawiać: mapa nigdy go nie zmienia. W oknie edycji adres widać nad mapą („Adres:”).
- „Usuń pinezkę” czyści miejsce; po „Zapisz” punkt jest znowu bez pinezki, a nawigacja działa po adresie.
- Gdy wyszukiwanie nie znajdzie adresu albo nie działa, kliknij właściwe miejsce na mapie ręcznie.
- Pinezka zmieniona w trakcie dnia od razu działa na trasie kierowcy.

### Po wdrożeniu: uzupełnij pinezki istniejących punktów

Punkty założone przed N14 nie mają pinezek, a aplikacja nie ustawia ich sama. Otwórz „Mapa punktów”:
lista „Bez miejsca na mapie” pod mapą pokazuje, które punkty trzeba uzupełnić. Ustaw pinezkę każdego z
nich w „Lokalizacjach”, zaczynając od punktów, do których kierowcy jeżdżą najczęściej. Do tego czasu
nawigacja do tych punktów działa po adresie.

### Przypisz kierownika punktu albo kierowcę do auta

1. Kliknij ikonę ołówka przy lokalizacji.
2. W oknie „Edytuj lokalizację” (dla auta „Przypisz kierowcę do pojazdu”) wybierz osobę z listy.
   Lista zaczyna się od „— Brak —”, nie od obecnej osoby: wybierz osobę zawsze, także gdy się nie
   zmienia.
3. Kliknij „Zapisz”. Pojawi się komunikat „Zapisano lidera lokalizacji”.

Kierownik punktu musi mieć rolę „PUNKT SPRZEDAŻY”, a kierowca auto, inaczej nie wyda ani nie dostarczy
towaru.

### Usuń lokalizację

Ikona kosza, potem „Usuń” w oknie „Usunąć lokalizację?”. Lokalizacji z historią nie da się usunąć
(„Nie można usunąć lokalizacji”).

## Mapa punktów

Mapa wszystkich punktów sprzedaży i punktów klientów hurtowych, które mają pinezkę. Widzi ją administrator
i Prezes (Prezesowi można ją wyłączyć w „Uprawnieniach”). Na mapie niczego się nie zmienia: pinezkę
ustawiasz w „Lokalizacjach”.

1. W menu w grupie „Katalog” kliknij „Mapa punktów”.
2. Nad mapą wybierz „Wszystkie”, „POS” albo „B2B”. Mapa pokazuje tylko punkty wybranego rodzaju.
3. Pinezki różnią się kolorem i literą: „P” to punkt sprzedaży, „B” to klient B2B (legenda pod mapą).
4. Kliknij pinezkę: zobaczysz nazwę, adres i przycisk „Szczegóły”, który otwiera szczegóły lokalizacji.

Pod mapą „Bez miejsca na mapie:” z liczbą i listą nazw pokazuje punkty bez pinezki. Gdy żaden punkt nie
ma pinezki, zamiast mapy jest napis „Żaden punkt nie ma jeszcze miejsca na mapie. Wskaż je w edycji
lokalizacji.”

## Alokacje

„Pule Dostępności (Alokacje)”: limity smaków dla klientów hurtowych (kolumny „Klient”, „Smak”,
„Limit”, „Okres”).

### Dodaj limit dla klienta

1. Kliknij „Dodaj”.
2. W oknie „Dodaj alokację” wybierz „Klient B2B” i „Smak”, wpisz „Limit (kuwety)” i wybierz „Okres”
   („Tygodniowy” albo „Miesięczny”).
3. Kliknij „Dodaj alokację”. Pojawi się komunikat „Alokacja dodana”.

Edycja: okno „Edytuj alokację” i „Zapisz zmiany”. Kosz usuwa alokację od razu, bez pytania.

## Dziennik

„Dziennik operacji”: wszystkie ruchy magazynowe, bez możliwości edycji. Filtr „Typ operacji”
(„Produkcja”, „Transfer”, „Sprzedaż”, „Korekta”, „Strata”, „Zwrot”). Kolumny „Data”, „Użytkownik”,
„Operacja”, „Produkt”, „Partia”, „Ilość”, „Źródło”, „Cel”. Widok nie odświeża się na żywo.

## Korekty

„Korekty Mroźni Centralnej” mają zakładki „Szybka korekta”, „Inwentaryzacja” i „Historia”.

### Popraw stan jednego smaku

1. W zakładce „Szybka korekta” wybierz „Smak”.
2. Wybierz „Typ partii” („PEŁNE” albo „RESZTKI”) i „Tryb”: „SET (nowa wartość)” albo „DELTA ±”.
3. Wpisz liczbę i „Powód korekty” (pole obowiązkowe, co najmniej 3 znaki; powód trafia do dziennika).
4. Sprawdź „Podgląd zmiany” i kliknij „Zapisz korektę”.
5. W oknie „Potwierdź korektę” sprawdź linię, która zaczyna się od „Było” i pokazuje starą i nową
   wartość. Jeśli widzisz „Konflikt z rezerwacjami
   B2B”, zaznacz „Wymuś mimo konfliktu (powstanie alert ostrzegawczy)” tylko, gdy jesteś pewien.
6. Kliknij „Zatwierdź”. Pojawi się komunikat „Korekta zapisana”.

### Pełna inwentaryzacja mroźni

1. W zakładce „Inwentaryzacja” wpisz „Powód inwentaryzacji” (pole obowiązkowe).
2. W tabeli wpisz nowe wartości w kolumnach „Nowe PEŁNE” i „Nowe RESZTKI”.
3. Kliknij „Zatwierdź inwentaryzację”, sprawdź okno „Potwierdź inwentaryzację” i kliknij „Zatwierdź”.
4. Pojawi się komunikat „Inwentaryzacja zapisana”.

Zakładka „Historia” pokazuje wszystkie korekty z powodem.

## Bezpieczeństwo

### Zablokuj partię

1. Na liście „Aktywne partie” kliknij „Zablokuj” przy partii.
2. W oknie „Zablokuj partię” wpisz „Powód blokady *”.
3. Kliknij „Potwierdź blokadę”. Pojawi się komunikat „Partia zablokowana”, a na Pulpicie alert.

Lista „Zablokowane partie” ma przycisk „Odblokuj”, który działa od razu („Partia odblokowana”).

## Porządkowanie

„Porządkowanie danych” pokazuje podejrzane rekordy w zakładkach „B2B >14 dni”, „POS >14 dni” i
„Dostawy >7 dni”. Nic nie dzieje się samo.

1. Kliknij trzy kropki przy rekordzie i wybierz „Archiwizuj”.
2. W oknie „Ukryj artefakt testowy” popraw powód, jeśli trzeba.
3. Kliknij „Usuń artefakt”. Rekord jest ukryty, nie skasowany: przywrócisz go w filtrze
   „Archiwalne” na liście źródłowej.

Gdy nic nie ma: „Brak podejrzanych rekordów ✓”.

## Użytkownicy

„Lista Użytkowników” z kolumnami „Email”, „Imię”, „Rola”, „Akcje”. Konta czekające na rolę są na
górze ze znacznikiem „Brak roli”. Widok nie odświeża się na żywo: użyj przycisku odświeżania.

### Nadaj rolę nowemu kontu

1. W wierszu ze znacznikiem „Brak roli” otwórz listę „Przypisz rolę”.
2. Wybierz rolę. Zapisuje się od razu („Rola przypisana”).

### Dodaj użytkownika

1. Kliknij „DODAJ UŻYTKOWNIKA”.
2. W oknie „Nowy Użytkownik” wypełnij „Email”, „Imię i nazwisko”, „Hasło” i „Rola”.
3. Kliknij „Dodaj”. Pojawi się komunikat „Użytkownik dodany”.

W tym oknie nie ma roli „LOGISTYKA”: dodaj konto z inną rolą, a potem zmień ją w kolumnie „Rola”.

### Zmień hasło albo usuń konto

- „Resetuj” otwiera okno „Resetuj Hasło”: wpisz „Nowe hasło” (co najmniej 6 znaków) i kliknij
  „Zapisz”. Pojawi się „Hasło zmienione”. Nowe hasło przekaż osobie osobiście.
- Ikona kosza pyta „Czy na pewno chcesz usunąć użytkownika?”; „Usuń” usuwa konto na stałe. Nie usuniesz
  własnego konta ani ostatniego administratora.

## Konfig. POS

„Konfiguracja POS”: wybierz punkt z listy „Wybierz punkt POS”, potem zakładkę „Pojemność”, „Klasyki”,
„Kategorie”, „Opt. klasyków” albo „Opt. suche”.

### Ustaw pojemność punktu

1. Wybierz punkt z listy.
2. W zakładce „Pojemność” wpisz liczby w polach „Witryna (miejsca)” i „Szafa (miejsca)”.
3. Kliknij poza polem. Pojawi się komunikat „Zapisano pojemność”.

Przełączenie punktu albo wyjście z pola bez zmiany niczego nie zapisuje. W pozostałych zakładkach
ustawiasz klasyki (smaki zaliczane do grup „Śmietanka”, „Czekolada”, „Truskawka”) i stany optymalne;
zmiana zapisuje się po wyjściu z pola („Zapisano”). Ze stanów optymalnych aplikacja liczy braki przy
inwentaryzacji punktu.

## Uprawnienia

Widok „Kto widzi które widoki aplikacji. Nie zmienia dostępu do danych w bazie.” Tabela ma wiersz dla
każdego widoku i kolumnę dla każdej roli: „Prezes”, „Produkcja”, „Magazyn”, „Logistyka”, „Kierowca”,
„Punkt sprzedaży”, „Klient B2B”. Wyszarzone pole znaczy, że rola nie ma dostępu do danych tego
panelu.

### Zmień, kto widzi widok

1. Zaznacz albo odznacz pola w tabeli. Zmienione pola są obwiedzione, a pasek pokazuje „Niezapisane
   zmiany”.
2. Kliknij „Zapisz” (albo „Anuluj”, żeby cofnąć).
3. Jeśli rola nie będzie miała żadnego widoku, aplikacja zapyta, czy zapisać mimo to: „Zapisz” albo
   „Wróć”.
4. Pojawi się komunikat „Uprawnienia zapisane”.

Zmiana dotrze do innych osób w ciągu minuty albo po powrocie do karty przeglądarki. Sekcja „Historia
zmian” pokazuje, kto i kiedy włączył albo wyłączył widok.

## Udział w głównym przebiegu

Administrator nie wykonuje kroków łańcucha dostaw, ale przygotowuje go: zakłada konta i nadaje role,
przypisuje kierowników do punktów i kierowców do aut, ustawia pojemność i stany optymalne punktów oraz
limity klientów hurtowych. W trakcie dnia widzi łańcuch tak samo jak Prezes (opis w instrukcji
[Prezes](prezes.md)).

## Co widać na żywo z innych paneli

Na żywo odświeżają się widoki łańcucha: „Pulpit”, „Zamówienia B2B”, „Zamówienia POS”, „Trasy”,
„Mroźnia”, „Stan POS”, „Stan globalny”, „Lokalizacje”, „Mapa punktów”, „Alokacje”. Bez odświeżania na żywo są
„Uprawnienia”, „Dziennik”, „Korekty”, „Użytkownicy” i konfiguracja: tam zmiany innych osób zobaczysz
po odświeżeniu strony.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Błąd archiwizacji” | Archiwizacja się nie udała | Odśwież stronę i spróbuj jeszcze raz |
| „Ilość musi być większa od zera.” | W edycji zamówienia wpisano zero | Wpisz ilość albo anuluj zamówienie |
| „Konflikt z rezerwacjami B2B” | Korekta zejdzie poniżej zarezerwowanego towaru | Sprawdź zamówienia albo zaznacz „Wymuś” |
| „Powód wymagany” | Brak powodu inwentaryzacji | Wpisz co najmniej 3 znaki |
| „Zablokowano usunięcie” | Smak ma historię | Ustaw status „Nieaktywny” |
| „Nie można usunąć lokalizacji” | Lokalizacja ma historię | Zostaw lokalizację |
| „Użytkownik z tym adresem email już istnieje” | Konto już jest | Znajdź je na liście i zmień rolę |
| „Nie można usunąć ostatniego administratora” | Usuwasz ostatnie konto administratora | Najpierw nadaj tę rolę innej osobie |
| „Uprawnienia zmienił w międzyczasie inny administrator. Odśwież i wprowadź zmiany ponownie.” | Ktoś zapisał uprawnienia przed tobą | Odśwież stronę i powtórz zmiany |
| „Nie udało się zapisać uprawnień. Spróbuj ponownie.” | Zapis się nie udał | Spróbuj jeszcze raz |
| „Nie udało się wczytać danych.” | Pulpit się nie wczytał | Odśwież stronę |
| „Wpisz adres, żeby wyszukać miejsce.” | Kliknięto „Znajdź na mapie” przy pustym adresie | Wpisz adres albo kliknij na mapie |
| „Nie znaleziono adresu. Kliknij na mapie, żeby wskazać miejsce ręcznie.” | Wyszukiwarka map nie zna tego adresu | Przybliż mapę i kliknij miejsce punktu |
| „Wyszukiwanie adresu jest chwilowo niedostępne. Kliknij na mapie albo spróbuj za chwilę.” | Usługa wyszukiwania nie odpowiada | Kliknij na mapie albo spróbuj później; punkt zapiszesz też bez pinezki |
| „Nie udało się zapisać miejsca na mapie. Spróbuj ponownie.” | Pinezka się nie zapisała | Spróbuj jeszcze raz; jeśli powtarza się, zgłoś to |
| „Nie udało się wczytać punktów. Odśwież stronę.” | „Mapa punktów” się nie wczytała | Odśwież stronę |
| Szara mapa bez ulic | Podkład mapy się nie wczytał (brak internetu albo usługa map nie działa) | Pinezki i zapis działają dalej; odśwież później |
