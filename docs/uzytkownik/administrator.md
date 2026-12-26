# Instrukcja: Administrator

Administrator zarządza całą aplikacją: kontami i rolami, lokalizacjami, katalogiem smaków, konfiguracją punktów,
uprawnieniami do widoków oraz korektami stanów. Widzi też całą firmę: stan mroźni, zamówienia hurtowe, zapotrzebowania
punktów, trasy i stan każdego punktu, a liczby zmieniają się na żywo. Rolę Administrator może mieć kilka osób. Każda
ma widok „Uprawnienia” i zawsze widzi wszystkie widoki, niezależnie od ustawień.

Logowanie i zasady wspólne dla wszystkich ról są w [spisie treści](README.md).

## Menu

Po zalogowaniu otwiera się „Pulpit”. Na komputerze menu jest stale po lewej stronie, na mniejszym ekranie otwierasz
je przyciskiem „Menu”. Przy pozycjach „Zamówienia B2B” i „Zamówienia POS” liczba pokazuje sprawy w toku.

| Grupa | Widok | Do czego |
|---|---|---|
| Operacje | [Pulpit](#admin-pulpit) | Sprawy do decyzji, etapy zamówień hurtowych, liczby dnia |
| Operacje | [Zamówienia B2B](#admin-zamowienia_b2b) | Zamówienia hurtowe: podgląd, edycja ilości, anulowanie |
| Operacje | [Zamówienia POS](#admin-zamowienia_pos) | Zapotrzebowania punktów (podgląd) |
| Operacje | [Trasy](#admin-trasy) | Rejestr dostaw wszystkich kierowców |
| Operacje | [Mroźnia](#admin-mroznia) | Stan mroźni i dostępność smaków dla klientów hurtowych |
| Stany | [Stan POS](#admin-stan_pos) | Stan i inwentaryzacje wszystkich punktów |
| Stany | [Stan globalny](#admin-stan_globalny) | Stan każdego smaku w każdej lokalizacji |
| Stany | [Magazyn suchy](#admin-magazyn_suchy) | Produkty suche i braki w punktach |
| Katalog | [Produkty](#admin-produkty) | Słownik smaków |
| Katalog | [Lokalizacje](#admin-lokalizacje) | Punkty, mroźnie, magazyny suche, auta; pinezka punktu |
| Katalog | [Mapa punktów](#admin-mapa_punktow) | Punkty sprzedaży i klientów hurtowych na jednej mapie |
| Katalog | [Alokacje](#admin-alokacje) | Limity smaków dla klientów hurtowych |
| Kontrola | [Dziennik](#admin-dziennik) | Wszystkie operacje magazynowe |
| Kontrola | [Korekty](#admin-korekty) | Ręczna korekta stanów mroźni |
| Kontrola | [Bezpieczeństwo](#admin-bezpieczenstwo) | Blokada partii |
| Kontrola | [Porządkowanie](#admin-porzadkowanie) | Stare, zawieszone rekordy do ukrycia |
| System | [Użytkownicy](#admin-uzytkownicy) | Konta i role |
| System | [Konfig. POS](#admin-konfiguracja_pos) | Pojemność i stany optymalne punktów |
| System | [Uprawnienia](#admin-uprawnienia) | Kto widzi które widoki (tylko administrator) |
| Pomoc | Instrukcja | Ta instrukcja i instrukcje innych ról |

## Hasło i pierwsze logowanie {#haslo}

Konto i hasło tymczasowe dostajesz od innego administratora. Własne hasło ustawiasz przy pierwszym logowaniu. Kontami i
hasłami innych osób zajmujesz się w widoku [Użytkownicy](#admin-uzytkownicy).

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

Poproś innego administratora o nowe hasło tymczasowe i ustaw własne jak przy pierwszym logowaniu. „Zapomniałeś hasła?”
na ekranie logowania nie wysyła wiadomości e-mail, tylko odsyła do administratora. Dlatego warto mieć co najmniej dwa
konta administratora. Komunikaty o haśle wyjaśnia [spis treści](README.md).

## Śledź łańcuch dostaw na żywo

Tu nie klikasz, tylko patrzysz. Otwórz potrzebne widoki (możesz w kilku kartach przeglądarki) i nie odświeżaj ich:
zmiany pojawią się same w ciągu kilku sekund.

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

Pierwszy ekran dnia: co czeka na decyzję i najważniejsze liczby.

**Jak wejść:** widok otwiera się po zalogowaniu. Z innego widoku: menu, grupa „Operacje”, „Pulpit”.

![Pulpit administratora: liczba spraw do decyzji, karta Wymaga uwagi i etapy zamówień B2B](zrzuty/admin/pulpit.png)

Nagłówek pokazuje datę i liczbę spraw do decyzji.

- „Wymaga uwagi”: sprawy (np. zamówienia hurtowe czekające na akceptację, aktywne zamówienia punktów) i alerty
  („Błąd”, „Ostrzeżenie”, „Informacja”). Gdy nic nie czeka: „Wszystko zrobione. Nic nie czeka.”
- „Zamówienia B2B — etapy”: liczby zamówień w etapach „Złożone”, „Przyjęte do realizacji”, „Spakowane”, „W
  dostawie”.
- Kafle: „Mroźnia PEŁNE”, „Mroźnia RESZTKI”, „Całkowity Stan”, „Wartość Magazynu”, „B2B Złożone”, „B2B Przyjęte / W
  trasie”, „Alerty”, „POS Aktywne”, „Dostawy w trasie”, „Braki Suche”.

### Załatw sprawy dnia

1. W karcie „Wymaga uwagi” kliknij „Przejrzyj” przy sprawie. Otworzy się właściwy widok.
2. Alert, który jest już załatwiony, zamknij przyciskiem z ptaszkiem. Pojawi się komunikat „Alert usunięty”.
3. Sprawdź kafle i kliknij „Szczegóły” tam, gdzie liczba cię zaskakuje.

**Przejścia:** przycisk „Korekta” otwiera widok [Korekty](#admin-korekty), „Dodaj smak” widok
[Produkty](#admin-produkty), a etapy i kafle między innymi widoki [Zamówienia B2B](#admin-zamowienia_b2b) i
[Mroźnia](#admin-mroznia).

## Zamówienia B2B {#admin-zamowienia_b2b}

Wszystkie zamówienia klientów hurtowych. Przyjmowaniem i pakowaniem zajmuje się Logistyka; tu poprawiasz ilości,
anulujesz i archiwizujesz.

**Jak wejść:** menu, grupa „Operacje”, „Zamówienia B2B” albo etap zamówień na Pulpicie.

![Widok Zamówienia B2B: filtry i tabela z numerem, klientem, datą dostawy, statusem i akcjami](zrzuty/admin/zamowienia_b2b.png)

Listę zawęzisz filtrem „Aktywne”, „Historia”, „Archiwalne”, „Wszystkie” i listą „Wszystkie statusy”.

### Zmień ilości w zamówieniu

Zmienisz tylko zamówienie ze statusem „Złożone”.

1. Kliknij numer zamówienia. Rozwiną się pozycje i uwagi.
2. Kliknij „Edytuj”. Otworzy się okno „Edycja zamówienia B2B”.
3. Zmień ilości (muszą być większe od zera).
4. Kliknij „Zapisz Zmiany”. Pojawi się komunikat „Zaktualizowano ilości w zamówieniu”.

### Anuluj zamówienie

Przycisk „Anuluj” jest przy zamówieniach złożonych, przyjętych i spakowanych.

1. Kliknij „Anuluj” w wierszu zamówienia.
2. W oknie „Anulować zamówienie?” kliknij „Anuluj zamówienie”. Zarezerwowany towar wróci do puli.
3. Pojawi się komunikat „Zaktualizowano” z nowym statusem.

**Przejścia:** dostępność smaków dla klientów ustawiasz w widoku [Mroźnia](#admin-mroznia), limity w widoku
[Alokacje](#admin-alokacje). Zamówienie w drodze zobaczysz w widoku [Trasy](#admin-trasy).

## Zamówienia POS {#admin-zamowienia_pos}

Zapotrzebowania punktów sprzedaży. Powstają same, gdy kierownik punktu zapisze inwentaryzację z brakami.

**Jak wejść:** menu, grupa „Operacje”, „Zamówienia POS”.

![Widok Zamówienia POS: tabela Zapotrzebowania POS z punktem, datą, statusem i pozycjami](zrzuty/admin/zamowienia_pos.png)

### Sprawdź zapotrzebowanie punktu

1. Znajdź punkt w kolumnie „POS” i dzień w kolumnie „Data”.
2. Odczytaj „Status”: „Złożone”, „Przyjęte”, „Gotowe”, „W dostawie”, „Dostarczone”, „Częściowe” albo „Anulowane”.
3. W kolumnie „Pozycje” sprawdź, czego punkt potrzebuje.

Widok służy do podglądu i archiwizacji.

**Przejścia:** stan i braki punktu są w widoku [Stan POS](#admin-stan_pos), a dostawa w widoku
[Trasy](#admin-trasy).

## Trasy {#admin-trasy}

„Rejestr Dostaw”: punkty tras wszystkich kierowców.

**Jak wejść:** menu, grupa „Operacje”, „Trasy”.

![Widok Trasy: Rejestr Dostaw z licznikami, zakładkami Wszystkie, POS i B2B oraz kartami w drodze](zrzuty/admin/trasy.png)

Na górze są liczniki „Łącznie tras”, „Dostarczonych”, „Potwierdzonych” i „Produktów”.

### Sprawdź, gdzie jest dostawa

1. Wybierz zakładkę „Wszystkie”, „POS” albo „B2B”.
2. Na karcie odczytaj kierowcę i odbiorcę.
3. Odczytaj stan: „W drodze” (towar na aucie, czeka na potwierdzenie odbiorcy) albo „Potw.” (odbiorca potwierdził
   dostawę).

Dostawę potwierdza wyłącznie odbiorca: klient hurtowy albo kierownik punktu w swoim widoku „Dostawy”. Administrator,
logistyk ani kierowca nie potwierdzą jej za niego. Stan „Dost.” (dostarczona, niepotwierdzona) mają tylko stare
dostawy, zapisane przed tą zmianą. Pomyłkowego potwierdzenia nie da się cofnąć w aplikacji: popraw stany w widoku
[Korekty](#admin-korekty).

Możesz archiwizować i przywracać punkty tras każdego kierowcy.

**Przejścia:** po dostawie stan punktu rośnie w widoku [Stan POS](#admin-stan_pos). Zamówienie hurtowe znajdziesz w
widoku [Zamówienia B2B](#admin-zamowienia_b2b).

## Mroźnia {#admin-mroznia}

„Mroźnia Centralna”: stan każdego smaku i to, co z niego widzą klienci hurtowi.

**Jak wejść:** menu, grupa „Operacje”, „Mroźnia”.

![Widok Mroźnia: smaki z kolumnami PEŁNE, RESZTKI, B2B Widoczne, Rezerw. i Dostępne oraz przełącznikiem B2B](zrzuty/admin/mroznia.png)

### Ustaw, co widzi klient hurtowy

1. Przełącznikiem w kolumnie „B2B” włącz albo wyłącz smak dla klientów hurtowych.
2. W polu „B2B Widoczne” wpisz, ile sztuk mają widzieć klienci (najwyżej tyle, ile jest pełnych). Zmiana zapisuje
   się od razu.

„Rezerw.” to towar w zamówieniach, a „Dostępne” to ilość, którą można jeszcze zamówić.

**Przejścia:** błędny stan poprawisz w widoku [Korekty](#admin-korekty). Limit dla jednego klienta ustawisz w widoku
[Alokacje](#admin-alokacje).

## Stan POS {#admin-stan_pos}

Stan, inwentaryzacje i braki wszystkich punktów sprzedaży.

**Jak wejść:** menu, grupa „Stany”, „Stan POS”.

![Widok Stan POS: filtry, liczniki statusów i lista punktów z zajętością i przyciskiem Szczegóły](zrzuty/admin/stan_pos.png)

Kolumny: „Punkt”, „Ostatnia inwentaryzacja”, „Status”, „Zajętość”, „Puste kuwety”, „Akcja”. Przy punkcie widać liczbę
braków, np. „2 braki”.

### Znajdź punkt, który wymaga uwagi

1. W filtrze „Inwentaryzacja” wybierz np. „Starsze niż 24h” albo w filtrze „Status” wybierz „WARNING” lub „ERROR”.
2. Kliknij „Szczegóły” przy punkcie. Zobaczysz witrynę i szafę według smaku oraz braki.

Filtr „Starsze niż 24h” pomija punkty, które nie mają żadnej inwentaryzacji: w kolumnie „Ostatnia inwentaryzacja” mają
„Brak”. Pomija też punkty, które robiły ją wczoraj, ale mniej niż 24 godziny temu: punkt bez dzisiejszej inwentaryzacji
znajdziesz w kolumnie „Ostatnia inwentaryzacja” (data wcześniejsza niż dzisiejsza albo „Brak”) i skontaktujesz się z
jego kierownikiem. „Przeterminowana inwentaryzacja” znaczy, że punkt nie robił inwentaryzacji od ponad 24 godzin.

**Przejścia:** pojemność i stany optymalne ustawisz w widoku [Konfig. POS](#admin-konfiguracja_pos). Zapotrzebowanie
punktu jest w widoku [Zamówienia POS](#admin-zamowienia_pos).

## Stan globalny {#admin-stan_globalny}

„Globalny Stan Magazynowy”: każdy smak w każdej lokalizacji. Widok tylko do odczytu.

**Jak wejść:** menu, grupa „Stany”, „Stan globalny”.

![Widok Stan globalny: tabela ze smakami w wierszach, lokalizacjami w kolumnach i sumami](zrzuty/admin/stan_globalny.png)

### Sprawdź, gdzie jest smak

1. Znajdź smak w wierszu i lokalizację w kolumnie.
2. Odczytaj liczbę. Zero jest czerwone, mała liczba pomarańczowa.
3. Łączną ilość odczytaj w kolumnie „SUMA”, a stan całej lokalizacji w ostatnim wierszu.

Stan punktu uwzględnia dostawy po ostatniej inwentaryzacji.

**Przejścia:** skąd wziął się stan, sprawdzisz w widoku [Dziennik](#admin-dziennik). Szczegóły punktu są w widoku
[Stan POS](#admin-stan_pos).

## Magazyn suchy {#admin-magazyn_suchy}

Produkty suche (np. wafle, kubki) i ich braki w punktach.

**Jak wejść:** menu, grupa „Stany”, „Magazyn suchy”.

![Widok Magazyn suchy: zakładki Produkty i Braki, lista produktów i przycisk Dodaj](zrzuty/admin/magazyn_suchy.png)

Zakładka „Produkty” ma kolumnę „Optymalna ilość” i przełącznik „Aktywny”. Zakładka „Braki” pokazuje braki w punktach
(„Brak braków”, gdy ich nie ma).

### Dodaj produkt suchy

1. W zakładce „Produkty” kliknij „Dodaj”.
2. W oknie „Nowy produkt suchy” wpisz „Nazwa” i „Ilość optymalna”.
3. Kliknij „Zapisz”. Pojawi się komunikat „Dodano produkt”.

**Przejścia:** stan optymalny dla jednego punktu ustawisz w widoku [Konfig. POS](#admin-konfiguracja_pos), w zakładce
„Opt. suche”.

## Produkty {#admin-produkty}

„Słownik Produktów”: wszystkie smaki z kolorem, kategorią, ceną, wagą, statusem i dostępnością dla klientów
hurtowych.

**Jak wejść:** menu, grupa „Katalog”, „Produkty” albo „Dodaj smak” na Pulpicie.

![Widok Produkty: Słownik Produktów z tabelą smaków i przyciskiem Dodaj smak](zrzuty/admin/produkty.png)

Kliknięcie znacznika „Aktywny” albo „Nieaktywny” zmienia status smaku.

### Dodaj smak

1. Kliknij „DODAJ SMAK”.
2. W oknie „Nowy Smak” wpisz „Nazwa smaku” i wybierz „Kategoria”.
3. Uzupełnij „Cena (PLN)” i „Domyślna waga netto (kg)”.
4. Jeśli trzeba, zaznacz „Dostępny dla klientów B2B” i „Opakowanie zwrotne”.
5. Kliknij „DODAJ SMAK”. Pojawi się komunikat „Smak dodany!”.

### Zmień nazwę smaku

1. Na komputerze kliknij trzy kropki przy smaku i wybierz „Edytuj nazwę”. Na mniejszym ekranie kliknij „Edytuj”.
2. W oknie „Edycja Nazwy Produktu” wpisz nazwę i kliknij „Zapisz”.

### Usuń smak

1. Na komputerze kliknij trzy kropki przy smaku i wybierz „Usuń”. Na mniejszym ekranie kliknij „Usuń”.
2. Potwierdź pytanie przeglądarki. Pojawi się komunikat „Usunięto”.

Smaku z historią nie da się usunąć („Zablokowano usunięcie”): zmień jego status na „Nieaktywny”.

**Przejścia:** ile sztuk smaku widzą klienci hurtowi, ustawisz w widoku [Mroźnia](#admin-mroznia), a limity w widoku
[Alokacje](#admin-alokacje).

## Lokalizacje {#admin-lokalizacje}

Wszystkie miejsca w firmie: punkty sprzedaży, punkty klientów hurtowych, mroźnie, magazyny suche i auta. Tu też
przypisujesz kierownika do punktu, kierowcę do auta i ustawiasz pinezkę na mapie.

**Jak wejść:** menu, grupa „Katalog”, „Lokalizacje”.

![Widok Lokalizacje: sekcje punktów, mroźni i pojazdów z ikonami ołówka i kosza](zrzuty/admin/lokalizacje.png)

Sekcje: „Punkty Sprzedaży (POS)”, „Lokalizacje B2B”, „Mroźnie”, „Magazyny Suche”, „Pojazdy”. Po rozwinięciu widać
pracowników („Lider”, „Sprzedawca”) i przycisk „Szczegóły lokalizacji →”.

### Dodaj lokalizację

1. Kliknij „Dodaj”.
2. W oknie „Dodaj lokalizację” wpisz „Nazwa” i „Adres” i wybierz „Typ” („Mroźnia”, „Magazyn Suchy”, „Punkt
   Sprzedaży”, „Punkt B2B”, „Auto”).
3. Dla punktu B2B wybierz „Klient B2B”.
4. Dla punktu sprzedaży i punktu B2B możesz od razu ustawić pinezkę na mapie pod adresem. Nie jest wymagana.
5. Kliknij „Dodaj”. Pojawi się komunikat „Dodano lokalizację”.

### Przypisz kierownika do punktu albo kierowcę do auta

1. Kliknij ikonę ołówka przy lokalizacji.
2. W oknie „Edytuj lokalizację” (dla auta „Przypisz kierowcę do pojazdu”) wybierz osobę z listy. Pole pokazuje
   obecną osobę, a „— Brak —” usuwa przypisanie.
3. Kliknij „Zapisz”. Pojawi się komunikat „Zapisano lidera lokalizacji”.

Kierownik punktu musi mieć rolę „PUNKT SPRZEDAŻY”. Kierowca bez auta nie dostanie towaru.

### Ustaw miejsce punktu na mapie

Pinezka mówi kierowcy, gdzie dokładnie jest punkt (np. wejście od podwórza). Mapa jest tylko przy punktach sprzedaży i
punktach B2B.

1. Kliknij ikonę ołówka przy punkcie. Punkt bez pinezki ma mapę Polski i napis zaczynający się od „Nie wskazano miejsca
   na mapie”.
2. Kliknij „Znajdź na mapie”. Mapa przybliży się do adresu i postawi pinezkę.
3. Sprawdź, czy pinezka stoi przy wejściu. Jeśli nie, przeciągnij ją albo kliknij właściwe miejsce na mapie.
4. Kliknij „Zapisz”. Pojawi się komunikat „Zapisano lokalizację”.

Dobrze wiedzieć:

- Mapa nigdy nie zmienia adresu.
- „Usuń pinezkę” czyści miejsce; po „Zapisz” nawigacja działa po adresie.
- Gdy wyszukiwanie nie znajdzie adresu, kliknij właściwe miejsce na mapie ręcznie.
- Pinezka zmieniona w trakcie dnia od razu działa na trasie kierowcy.

### Usuń lokalizację

1. Kliknij ikonę kosza przy lokalizacji.
2. W oknie „Usunąć lokalizację?” kliknij „Usuń”.

Lokalizacji z historią nie da się usunąć („Nie można usunąć lokalizacji”).

**Przejścia:** punkty bez pinezki znajdziesz w widoku [Mapa punktów](#admin-mapa_punktow). Pojemność nowego punktu
ustawisz w widoku [Konfig. POS](#admin-konfiguracja_pos), a konto kierownika założysz w widoku
[Użytkownicy](#admin-uzytkownicy).

## Mapa punktów {#admin-mapa_punktow}

Punkty sprzedaży i punkty klientów hurtowych, które mają pinezkę. Na mapie niczego się nie zmienia.

**Jak wejść:** menu, grupa „Katalog”, „Mapa punktów”.

![Widok Mapa punktów: filtry rodzaju i pinezki P oraz B na mapie](zrzuty/admin/mapa_punktow.png)

### Znajdź punkt na mapie

1. Nad mapą wybierz „Wszystkie”, „POS” albo „B2B”.
2. Odszukaj pinezkę: „P” to punkt sprzedaży, „B” to klient B2B (legenda jest pod mapą).
3. Kliknij pinezkę. Zobaczysz nazwę, adres i przycisk „Szczegóły”.

### Uzupełnij brakujące pinezki

1. Pod mapą odczytaj listę „Bez miejsca na mapie:”.
2. Ustaw pinezkę każdego z tych punktów w widoku „Lokalizacje”, zaczynając od najczęściej odwiedzanych.

Do tego czasu nawigacja do tych punktów działa po adresie. Gdy żaden punkt nie ma pinezki, zamiast mapy jest napis
„Żaden punkt nie ma jeszcze miejsca na mapie. Wskaż je w edycji lokalizacji.”

**Przejścia:** pinezkę ustawiasz w widoku [Lokalizacje](#admin-lokalizacje).

## Alokacje {#admin-alokacje}

„Pule Dostępności (Alokacje)”: ile kuwet smaku może zamówić klient hurtowy w tygodniu albo miesiącu. Klient z limitami
widzi w katalogu tylko smaki z limitem.

**Jak wejść:** menu, grupa „Katalog”, „Alokacje”.

![Widok Alokacje: tabela limitów z kolumnami Klient, Smak, Limit i Okres](zrzuty/admin/alokacje.png)

### Dodaj limit dla klienta

1. Kliknij „Dodaj”.
2. W oknie „Dodaj alokację” wybierz „Klient B2B” i „Smak”.
3. Wpisz „Limit (kuwety)” i wybierz „Okres” („Tygodniowy” albo „Miesięczny”).
4. Kliknij „Dodaj alokację”. Pojawi się komunikat „Alokacja dodana”.

### Zmień albo usuń limit

1. Żeby zmienić limit, kliknij ikonę ołówka, popraw wartości w oknie „Edytuj alokację” i kliknij „Zapisz zmiany”.
   Pojawi się komunikat „Alokacja zaktualizowana”.
2. Żeby usunąć limit, kliknij ikonę kosza, a w oknie „Usunąć alokację?” kliknij „Usuń”. Pojawi się komunikat
   „Alokacja usunięta”.

**Przejścia:** zamówienia klienta są w widoku [Zamówienia B2B](#admin-zamowienia_b2b), a ogólna dostępność smaku w widoku
[Mroźnia](#admin-mroznia).

## Dziennik {#admin-dziennik}

„Dziennik operacji”: wszystkie ruchy magazynowe, bez możliwości edycji.

**Jak wejść:** menu, grupa „Kontrola”, „Dziennik”.

![Widok Dziennik: lista operacji magazynowych z filtrem typu operacji](zrzuty/admin/dziennik.png)

### Znajdź operację

1. W filtrze „Typ operacji” wybierz „Produkcja”, „Transfer”, „Sprzedaż”, „Korekta”, „Strata” albo „Zwrot”.
2. Odczytaj kolumny „Data”, „Użytkownik”, „Operacja”, „Produkt”, „Partia”, „Ilość”, „Źródło” i „Cel”.

Dziennik nie odświeża się na żywo: odśwież stronę, żeby zobaczyć najnowsze operacje.

**Przejścia:** błędny stan poprawisz w widoku [Korekty](#admin-korekty).

## Korekty {#admin-korekty}

„Korekty Mroźni Centralnej”: ręczna zmiana stanu, gdy liczby w aplikacji nie zgadzają się z mroźnią.

**Jak wejść:** menu, grupa „Kontrola”, „Korekty” albo „Korekta” na Pulpicie.

![Widok Korekty: zakładki Szybka korekta, Inwentaryzacja i Historia oraz Podgląd zmiany](zrzuty/admin/korekty.png)

### Popraw stan jednego smaku

1. W zakładce „Szybka korekta” wybierz „Smak”.
2. Wybierz „Typ partii” („PEŁNE” albo „RESZTKI”) i „Tryb”: „SET (nowa wartość)” albo „DELTA ±”.
3. Wpisz liczbę i „Powód korekty” (co najmniej 3 znaki; trafia do dziennika).
4. Sprawdź „Podgląd zmiany” i kliknij „Zapisz korektę”.
5. W oknie „Potwierdź korektę” porównaj starą i nową wartość i kliknij „Zatwierdź”.
6. Pojawi się komunikat „Korekta zapisana”.

Gdy okno pokazuje „Konflikt z rezerwacjami B2B”, nowy stan jest niższy niż towar w zamówieniach. Zaznacz „Wymuś mimo
konfliktu (powstanie alert ostrzegawczy)” tylko wtedy, gdy jesteś pewien.

### Zrób pełną inwentaryzację mroźni

1. W zakładce „Inwentaryzacja” wpisz „Powód inwentaryzacji”.
2. W tabeli wpisz wartości w kolumnach „Nowe PEŁNE” i „Nowe RESZTKI”.
3. Kliknij „Zatwierdź inwentaryzację”.
4. Sprawdź okno „Potwierdź inwentaryzację” i kliknij „Zatwierdź”. Pojawi się komunikat „Inwentaryzacja zapisana”.

Zakładka „Historia” pokazuje wszystkie korekty z powodem.

**Przejścia:** nowy stan zobaczysz w widoku [Mroźnia](#admin-mroznia), a operację w widoku
[Dziennik](#admin-dziennik).

## Bezpieczeństwo {#admin-bezpieczenstwo}

Tu blokujesz partię, której nie wolno wydać, np. z podejrzeniem wady.

**Jak wejść:** menu, grupa „Kontrola”, „Bezpieczeństwo”.

![Widok Bezpieczeństwo: lista Aktywne partie z przyciskami Zablokuj](zrzuty/admin/bezpieczenstwo.png)

### Zablokuj partię

1. Na liście „Aktywne partie” kliknij „Zablokuj” przy partii.
2. W oknie „Zablokuj partię” wpisz „Powód blokady *”.
3. Kliknij „Potwierdź blokadę”. Pojawi się komunikat „Partia zablokowana”, a na Pulpicie alert.

### Odblokuj partię

1. Na liście „Zablokowane partie” kliknij „Odblokuj”.
2. W oknie „Odblokować partię?” kliknij „Odblokuj”. Pojawi się komunikat „Partia odblokowana”.

**Przejścia:** alert o blokadzie jest w widoku [Pulpit](#admin-pulpit). Drogę partii sprawdzisz w widoku
[Dziennik](#admin-dziennik).

## Porządkowanie {#admin-porzadkowanie}

„Porządkowanie danych”: stare rekordy, które zawisły w toku. Nic nie dzieje się tu samo.

**Jak wejść:** menu, grupa „Kontrola”, „Porządkowanie”.

![Widok Porządkowanie: liczniki i zakładki starych zamówień B2B, POS i dostaw](zrzuty/admin/porzadkowanie.png)

### Ukryj stary rekord

1. Wybierz zakładkę „B2B >14 dni”, „POS >14 dni” albo „Dostawy >7 dni”.
2. Kliknij trzy kropki przy rekordzie i wybierz „Archiwizuj”.
3. W oknie „Ukryj artefakt testowy” popraw powód, jeśli trzeba.
4. Kliknij „Usuń artefakt”. Rekord jest ukryty, nie skasowany.

Gdy nic nie ma: „Brak podejrzanych rekordów ✓”.

**Przejścia:** ukryty rekord przywrócisz filtrem „Archiwalne” w widokach [Zamówienia B2B](#admin-zamowienia_b2b),
[Zamówienia POS](#admin-zamowienia_pos) albo [Trasy](#admin-trasy).

## Użytkownicy {#admin-uzytkownicy}

„Lista Użytkowników”: konta, role i hasła tymczasowe. Konta zakładasz tylko ty i inni administratorzy: nikt nie
zarejestruje się sam. Konta bez roli są na górze.

**Jak wejść:** menu, grupa „System”, „Użytkownicy”.

![Widok Użytkownicy: lista kont z rolą, znacznikiem Brak roli i przyciskiem Dodaj użytkownika, adresy zasłonięte](zrzuty/admin/uzytkownicy.png)

Lista nie odświeża się na żywo: użyj przycisku odświeżania.

### Dodaj użytkownika

1. Kliknij „DODAJ UŻYTKOWNIKA”.
2. W oknie „Nowy Użytkownik” wypełnij „Email” oraz „Imię i nazwisko”.
3. Przy polu „Hasło tymczasowe” kliknij „Wygeneruj” albo wpisz własne: co najmniej 8 znaków, w tym litera i cyfra.
4. Zapisz hasło, żeby je przekazać. Po dodaniu konta okno się zamknie i hasła już nie zobaczysz.
5. Wybierz „Rola” i kliknij „Dodaj”. Pojawi się komunikat „Użytkownik dodany”.
6. Przekaż osobie adres i hasło tymczasowe, najlepiej osobiście. Przy pierwszym logowaniu ustawi własne hasło.

![Okno Nowy Użytkownik: pola Email, Imię i nazwisko, Hasło tymczasowe z przyciskiem Wygeneruj i Rola](zrzuty/admin/uzytkownicy_dodaj.png)

Gdy coś się nie uda, okno zostaje otwarte z wpisanymi danymi, a konto nie powstaje.

### Zresetuj hasło

Użyj tego, gdy ktoś zapomni hasła albo zgubi telefon.

1. Kliknij „Resetuj” w wierszu osoby.
2. W oknie „Resetuj Hasło” kliknij „Wygeneruj” albo wpisz „Hasło tymczasowe”.
3. Kliknij „Zapisz”. Pojawi się tekst „Hasło tymczasowe nadane. Przekaż je pracownikowi: przy logowaniu ustawi własne.”
4. Zapisz hasło, żeby je przekazać, i dopiero wtedy kliknij „Zamknij”. Potem już go nie zobaczysz.

![Okno Resetuj Hasło, zasłonięty adres osoby, pole Hasło tymczasowe z przyciskiem Wygeneruj](zrzuty/admin/uzytkownicy_resetuj.png)

Od tej chwili osoba nie widzi danych na żadnym urządzeniu, dopóki nie zaloguje się hasłem tymczasowym i nie ustawi
własnego. Własnego hasła pracownika nie zobaczysz. Swoje zmieniasz przyciskiem „Zmień hasło” w nagłówku.

### Nadaj rolę kontu bez roli

1. W wierszu ze znacznikiem „Brak roli” otwórz listę „Przypisz rolę” i wybierz rolę.
2. W oknie „Przypisać rolę użytkownikowi?” kliknij „Przypisz rolę”. Pojawi się komunikat „Rola przypisana”.

### Zmień rolę

1. W kolumnie „Rola” wybierz nową rolę z listy.
2. W oknie „Zmienić rolę użytkownika?” kliknij „Zmień rolę”. Pojawi się komunikat „Rola zmieniona”.

### Usuń konto

1. Kliknij ikonę kosza w wierszu osoby.
2. W oknie „Czy na pewno chcesz usunąć użytkownika?” kliknij „Usuń”. Konto znika na stałe.

Rolę „ADMINISTRATOR” możesz nadać kilku osobom. Nie usuniesz własnego konta, a ostatniemu administratorowi nie
zmienisz roli na inną.

**Przejścia:** kierownika punktu i kierowcę przypisz potem w widoku [Lokalizacje](#admin-lokalizacje). Widoki roli
ustawisz w widoku [Uprawnienia](#admin-uprawnienia).

## Konfig. POS {#admin-konfiguracja_pos}

„Konfiguracja POS”: pojemność punktu i stany optymalne, z których aplikacja liczy braki przy inwentaryzacji.

**Jak wejść:** menu, grupa „System”, „Konfig. POS”.

![Widok Konfig. POS: wybór punktu i zakładki Pojemność, Klasyki, Kategorie, Opt. klasyków i Opt. suche](zrzuty/admin/konfiguracja_pos.png)

### Do czego służą klasyki

„Śmietanka”, „Czekolada” i „Truskawka” to trzy grupy smaków, czyli klasyki. Punkt rozlicza je zbiorczo: liczy się
suma kuwet całej grupy w szafie, a nie to, który to dokładnie smak.

Przykład: smaki „Czekolada belgijska” i „Czekolada gorzka” są w grupie „Czekolada”, a stan optymalny tej grupy to 4.
W szafie są 2 kuwety belgijskiej i 1 gorzkiej, razem 3, więc punktowi brakuje 1 kuwety z grupy „Czekolada”.
Logistyka może dowieźć jeden albo drugi smak.

Które smaki należą do grupy, ustawiasz w zakładce „Klasyki”. Grupy działają w trzech miejscach:

- Stany optymalne: w zakładce „Opt. klasyków” wpisujesz, ile kuwet całej grupy ma mieć punkt, osobno dla każdego
  punktu.
- Inwentaryzacja punktu: aplikacja sumuje kuwety smaków z grupy, porównuje je ze stanem optymalnym i pokazuje braki
  pod nagłówkiem „Klasyki”. Opis: rozdział [Inwentaryzacja](punkt-sprzedazy.md#pos-inwentaryzacja) w instrukcji
  punktu sprzedaży.
- Kompletacja w Logistyce: brak grupy można uzupełnić tylko smakami, które są do niej przypisane i są w mroźni.
  Opis: rozdział [Kompletacja](logistyka.md#logistyka-kompletacja) w instrukcji Logistyki.

Gdy grupa nie ma żadnego smaku, a ma stan optymalny większy od zera, każda inwentaryzacja pokaże brak całej grupy.
Logistyka nie ma czym go uzupełnić: przy kompletacji zobaczy „Brak dostępnych smaków w mroźni”.

### Ustaw pojemność punktu

1. Wybierz punkt z listy „Wybierz punkt POS”.
2. W zakładce „Pojemność” wpisz liczby w polach „Witryna (miejsca)” i „Szafa (miejsca)”.
3. Kliknij poza polem. Pojawi się komunikat „Zapisano pojemność”.

Przełączenie punktu albo wyjście z pola pojemności bez zmiany niczego nie zapisuje.

### Ustaw stany optymalne

1. Wybierz punkt z listy „Wybierz punkt POS”.
2. Otwórz zakładkę „Opt. klasyków”, „Kategorie” albo „Opt. suche”.
3. Wpisz liczbę i kliknij poza polem. Pojawi się komunikat „Zapisano”.

### Przypisz smaki do klasyków

Przypisanie jest wspólne dla wszystkich punktów, więc lista punktów u góry ekranu nie ma tu znaczenia.

1. Otwórz zakładkę „Klasyki”.
2. W grupie „Śmietanka”, „Czekolada” albo „Truskawka” wybierz smak z listy „Dodaj smak...”. Lista pokazuje tylko
   aktywne smaki z katalogu (widok [Produkty](#admin-produkty)), które nie są jeszcze w żadnej grupie.
3. Żeby usunąć smak z grupy, kliknij ikonę kosza przy jego nazwie.

**Przejścia:** zajętość i braki punktu zobaczysz w widoku [Stan POS](#admin-stan_pos). Produkty suche dodajesz w widoku
[Magazyn suchy](#admin-magazyn_suchy).

## Uprawnienia {#admin-uprawnienia}

Kto widzi które widoki aplikacji. Ten widok ma tylko administrator. Nie zmienia on dostępu do danych w bazie.

**Jak wejść:** menu, grupa „System”, „Uprawnienia”.

![Widok Uprawnienia: tabela widoków i ról z przełącznikami](zrzuty/admin/uprawnienia.png)

Tabela ma wiersz dla każdego widoku i kolumnę dla każdej roli. Wyszarzone pole znaczy, że rola nie ma dostępu do danych
tego panelu. „Instrukcji” nie ma w tabeli: widzi ją zawsze każda rola.

### Zmień, kto widzi widok

1. Zaznacz albo odznacz pola w tabeli. Zmienione pola są obwiedzione, a pasek pokazuje „Niezapisane zmiany”.
2. Kliknij „Zapisz” (albo „Anuluj”, żeby cofnąć).
3. Jeśli rola nie będzie miała żadnego widoku, aplikacja zapyta, czy zapisać mimo to: „Zapisz” albo „Wróć”.
4. Pojawi się komunikat „Uprawnienia zapisane”.

Zmiana dotrze do innych osób w ciągu minuty albo po powrocie do karty przeglądarki. „Historia zmian” pokazuje, kto i
kiedy włączył albo wyłączył widok.

Kierowca ma te same uprawnienia do danych co logistyk. Przy wdrożeniu tej zmiany system jednorazowo włączył
kierowcy wszystkie widoki panelu Logistyki i zapisał to w „Historii zmian” jako zmianę systemu, bez osoby. Część
widoków możesz kierowcy potem wyłączyć, ale to zmienia tylko menu, nie dostęp do danych.

**Przejścia:** rolę konkretnej osoby zmienisz w widoku [Użytkownicy](#admin-uzytkownicy).

## Archiwizacja

Działa tak samo w widokach [Zamówienia B2B](#admin-zamowienia_b2b), [Zamówienia POS](#admin-zamowienia_pos) i
[Trasy](#admin-trasy). Zarchiwizowany rekord znika z listy aktywnych, ale zostaje w bazie.

### Zarchiwizuj rekord

1. Kliknij trzy kropki przy rekordzie i wybierz „Archiwizuj”.
2. W oknie „Archiwizacja rekordu” wpisz „Powód archiwizacji” (co najmniej 3 znaki).
3. Kliknij „Archiwizuj”. Pojawi się komunikat „Zarchiwizowano”.

### Przywróć rekord

1. Przełącz filtr nad listą na „Archiwalne”.
2. Kliknij trzy kropki przy rekordzie i wybierz „Przywróć”. Pojawi się komunikat „Przywrócono”.

## Inne panele

Administrator może otworzyć panel każdej roli. Menu pokazuje tylko widoki panelu, w którym jesteś, więc do innego
panelu wchodzisz, dopisując jego końcówkę do adresu aplikacji.

| Panel | Końcówka adresu | Instrukcja |
|---|---|---|
| Produkcja | `/production` | [Produkcja](produkcja.md) |
| Magazyn | `/warehouse` | [Magazyn](magazyn.md) |
| Logistyka | `/logistics` | [Logistyka](logistyka.md), [Kierowca](kierowca.md) |
| Punkt sprzedaży | `/pos` | [Punkt sprzedaży](punkt-sprzedazy.md) |
| Klient B2B | `/b2b` | [Klient B2B](klient-b2b.md) |

Instrukcję innej roli pokazuje w aplikacji przełącznik „Pokaż instrukcję roli” na górze widoku „Instrukcja”. Po ponownym
otwarciu widoku wraca twoja instrukcja.

W panelu punktu i klienta hurtowego administrator bez przypisanej lokalizacji może zobaczyć „Brak przypisanej
lokalizacji” albo „Brak przypisanej lokalizacji B2B”.

## Przygotowanie do pracy i zmiany na żywo

Administrator nie wykonuje kroków łańcucha dostaw, ale go przygotowuje:

- zakłada konta i nadaje role;
- przypisuje kierowników do punktów i kierowców do aut (kierowca bez auta nie dostanie towaru w oknie „Załaduj na
  auto”);
- ustawia pojemność i stany optymalne punktów oraz limity klientów hurtowych.

Na żywo odświeżają się „Pulpit”, „Zamówienia B2B”, „Zamówienia POS”, „Trasy”, „Mroźnia”, „Stan POS”, „Stan globalny”,
„Lokalizacje”, „Mapa punktów” i „Alokacje”. W widokach „Uprawnienia”, „Dziennik”, „Korekty”, „Użytkownicy” i w
konfiguracji zmiany innych osób zobaczysz po odświeżeniu strony.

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
| „Hasło musi mieć co najmniej 8 znaków, literę i cyfrę” | Hasło tymczasowe nie spełnia zasady | Kliknij „Wygeneruj” albo wpisz inne |
| „Nie udało się zresetować hasła. Spróbuj ponownie.” | Reset się nie dokończył; osoba może już nie widzieć danych | Kliknij „Zapisz” jeszcze raz, aż zobaczysz „Hasło tymczasowe nadane” |
| „Hasło tymczasowe nadane, ale nie udało się wylogować pracownika na jego urządzeniach. Do czasu zmiany hasła i tak nie zobaczy danych.” | Hasło działa, a dane są zablokowane | Przekaż hasło jak zwykle |
| „Nie można usunąć ostatniego administratora” | Zmieniasz rolę ostatniego konta administratora | Najpierw nadaj tę rolę innej osobie |
| „Przeterminowana inwentaryzacja” | Punkt nie robił inwentaryzacji ponad 24 godziny | Skontaktuj się z kierownikiem punktu |
| „Brak przypisanej lokalizacji” | Panel punktu jest otwarty bez przypisanego punktu | Wróć do panelu administratora |
| „Tryb offline — dane mogą być nieaktualne” | Brak internetu | Poczekaj na „Połączenie przywrócone” |
| „Uprawnienia zmienił w międzyczasie inny administrator. Odśwież i wprowadź zmiany ponownie.” | Ktoś zapisał uprawnienia przed tobą | Odśwież stronę i powtórz zmiany |
| „Nie udało się zapisać uprawnień. Spróbuj ponownie.” | Zapis się nie udał | Spróbuj jeszcze raz |
| „Nie udało się wczytać danych.” | Pulpit się nie wczytał | Odśwież stronę |
| „Wpisz adres, żeby wyszukać miejsce.” | Kliknięto „Znajdź na mapie” przy pustym adresie | Wpisz adres albo kliknij na mapie |
| „Nie znaleziono adresu. Kliknij na mapie, żeby wskazać miejsce ręcznie.” | Wyszukiwarka map nie zna tego adresu | Przybliż mapę i kliknij miejsce punktu |
| „Wyszukiwanie adresu jest chwilowo niedostępne. Kliknij na mapie albo spróbuj za chwilę.” | Usługa wyszukiwania nie odpowiada | Kliknij na mapie; punkt zapiszesz też bez pinezki |
| „Nie udało się zapisać miejsca na mapie. Spróbuj ponownie.” | Pinezka się nie zapisała | Spróbuj jeszcze raz |
| „Nie udało się wczytać punktów. Odśwież stronę.” | „Mapa punktów” się nie wczytała | Odśwież stronę |
| Szara mapa bez ulic | Podkład mapy się nie wczytał | Pinezki i zapis działają dalej; odśwież stronę później |
