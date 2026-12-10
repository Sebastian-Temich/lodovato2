# Prezes: instrukcja krok po kroku

> Szkic, stan na 2026-12-10, przed testem właściciela.

[← Spis treści](README.md)

## Do czego służy ta rola

Prezes widzi całą firmę: stan mroźni, zamówienia hurtowe, zapotrzebowania punktów, trasy i stan
każdego punktu, a wszystkie liczby zmieniają się na żywo. Pracuje w panelu administratora, z tymi
samymi widokami co Administrator poza widokiem „Uprawnienia”. Może też wykonywać czynności administracyjne
(konta, korekty, archiwizacja tras). Może otworzyć panel każdej innej roli.

## Menu

Po zalogowaniu otwiera się „Pulpit”. Administrator może wyłączyć Prezesowi pojedyncze widoki; wtedy
znikają z menu, a kafle Pulpitu, które do nich prowadzą, są wyszarzone.

| Grupa | Widok | Co tu robisz |
|---|---|---|
| Operacje | Pulpit | Sprawdzasz sprawy do decyzji i liczby dnia |
| Operacje | Zamówienia B2B | Śledzisz zamówienia hurtowe, poprawiasz ilości, anulujesz |
| Operacje | Zamówienia POS | Śledzisz zapotrzebowania punktów |
| Operacje | Trasy | Przeglądasz rejestr dostaw, archiwizujesz trasy |
| Operacje | Mroźnia | Sprawdzasz stan mroźni i ustawiasz, co widzą klienci hurtowi |
| Stany | Stan POS | Sprawdzasz stan, inwentaryzacje i braki punktów |
| Stany | Stan globalny | Widzisz stan każdego smaku w każdej lokalizacji |
| Stany | Magazyn suchy | Sprawdzasz produkty suche i braki w punktach |
| Katalog | Produkty | Zarządzasz smakami |
| Katalog | Lokalizacje | Zarządzasz punktami, autami i kierownikami |
| Katalog | Alokacje | Ustawiasz limity klientów hurtowych |
| Kontrola | Dziennik | Przeglądasz wszystkie operacje |
| Kontrola | Korekty | Poprawiasz stan mroźni |
| Kontrola | Bezpieczeństwo | Blokujesz partie |
| Kontrola | Porządkowanie | Ukrywasz stare, zawieszone rekordy |
| System | Użytkownicy | Zakładasz konta i nadajesz role |
| System | Konfig. POS | Ustawiasz pojemność i stany optymalne punktów |

Szczegółowe kroki dla widoków „Produkty”, „Lokalizacje”, „Alokacje”, „Dziennik”, „Korekty”,
„Bezpieczeństwo”, „Porządkowanie”, „Użytkownicy”, „Konfig. POS”, „Magazyn suchy” i dla archiwizacji
są w instrukcji [Administrator](administrator.md): wyglądają u Prezesa tak samo.

## Pulpit

Najważniejszy ekran Prezesa.

- Nagłówek: data i liczba spraw, np. „2 sprawy wymagają decyzji” albo „brak spraw do decyzji”.
- „Wymaga uwagi”: zamówienia hurtowe czekające na akceptację, aktywne zamówienia punktów i alerty
  (np. zablokowana partia, załadunek świeżej partii). „Przejrzyj” otwiera sprawę.
- „Zamówienia B2B — etapy”: ile zamówień jest w etapie „Złożone”, „Przyjęte do realizacji”,
  „Spakowane”, „W dostawie”. Kliknięcie otwiera „Zamówienia B2B”.
- Kafle: „Mroźnia PEŁNE”, „Mroźnia RESZTKI”, „Całkowity Stan”, „Wartość Magazynu”, „B2B Złożone”,
  „B2B Przyjęte / W trasie”, „Alerty”, „POS Aktywne”, „Dostawy w trasie”, „Braki Suche”. „Szczegóły”
  otwiera właściwy widok.

Gdy Pulpit się nie wczyta: „Nie udało się wczytać danych.” Odśwież stronę.

## Śledź łańcuch dostaw na żywo (główny przebieg)

Prezes nie klika w łańcuchu, tylko patrzy. Otwórz potrzebne widoki (możesz w kilku kartach
przeglądarki) i nie odświeżaj ich: zmiany pojawią się same w ciągu kilku sekund.

1. Produkcja rejestruje partię: rośnie kafel „Mroźnia PEŁNE” na Pulpicie, liczba smaku w widoku
   „Mroźnia” i w kolumnie mroźni w widoku „Stan globalny”.
2. Klient hurtowy składa zamówienie: nowy wiersz z numerem zamówienia w widoku „Zamówienia B2B” i
   liczba w kaflu „B2B Złożone”.
3. Kierownik punktu zapisuje inwentaryzację z brakami: nowy wiersz punktu w widoku „Zamówienia POS”,
   a w widoku „Stan POS” punkt ma status „OK” i liczbę braków (np. „1 brak”, „2 braki”, „5 braków”).
4. Logistyka przyjmuje, pakuje, ładuje i przydziela trasę: zmieniają się etapy na Pulpicie i statusy
   w widoku „Zamówienia B2B”, a kafel „Mroźnia PEŁNE” maleje o wydany towar.
5. Kierowca dostarcza, a punkt potwierdza odbiór: w widoku „Stan POS” rośnie zajętość punktu, w
   widoku „Stan globalny” rośnie kolumna punktu, a w widoku „Lokalizacje” stan punktu.
6. Na końcu „SUMA” w widoku „Stan globalny” i kafel „Całkowity Stan” na Pulpicie zgadzają się z
   ruchami dnia:
   wydania, załadunki i dostawy tylko przesuwają towar między lokalizacjami.

## Zamówienia B2B

Tabela z kolumnami „Numer”, „Klient”, „Data dostawy”, „Status”, „Pozycje”, „Akcje”, z filtrem
„Aktywne”, „Historia”, „Archiwalne”, „Wszystkie” i listą statusów. Zamówienie ze statusem „Złożone”
możesz poprawić przyciskiem „Edytuj” (okno „Edycja zamówienia B2B”, „Zapisz Zmiany”). „Anuluj” anuluje
zamówienie od razu, bez pytania. Kroki: instrukcja [Administrator](administrator.md#zamówienia-b2b).

## Zamówienia POS

„Zapotrzebowania POS”: punkt, data, status („Złożone”, „Przyjęte”, „Gotowe”, „W dostawie”,
„Dostarczone”, „Częściowe”, „Anulowane”) i pozycje. Tylko podgląd i archiwizacja.

## Trasy

„Rejestr Dostaw” wszystkich kierowców z zakładkami „Wszystkie”, „POS”, „B2B”. Prezes archiwizuje i
przywraca punkty tras każdego kierowcy (menu z trzema kropkami, „Archiwizuj”). Gdy się nie uda,
widzisz „Błąd archiwizacji”, a nie komunikat sukcesu.

## Mroźnia

„Mroźnia Centralna”: „PEŁNE”, „RESZTKI”, „B2B Widoczne”, „Rezerw.”, „Dostępne” i przełącznik „B2B”
dla każdego smaku. Przełącznik i pole „B2B Widoczne” ustalają, co widzą klienci hurtowi.

## Stan POS

Lista punktów z ostatnią inwentaryzacją, statusem, zajętością (np. stan na pojemność punktu) i pustymi
kuwetami. Filtry „Status” i „Inwentaryzacja” pomagają znaleźć punkty bez dzisiejszej inwentaryzacji.
„Szczegóły” pokazują witrynę, szafę i braki punktu.

## Stan globalny

„Globalny Stan Magazynowy”: smaki w wierszach, lokalizacje w kolumnach i „SUMA”. Stan punktu liczy
dostawy po ostatniej inwentaryzacji.

## Prezes w innych panelach

Menu pokazuje tylko widoki panelu, w którym jesteś. Do innych paneli wchodzisz przez adres strony
(lista w [spisie treści](README.md#prezes-i-administrator-w-innych-panelach)); warto zapisać je w
zakładkach przeglądarki. W każdym panelu Prezes ma te same widoki co jego rola:

| Panel | Widoki | Instrukcja |
|---|---|---|
| Produkcja | Zasilenie, Mroźnia, Smaki, Historia partii | [Produkcja](produkcja.md) |
| Magazyn | Stan magazynu, Wydanie do POS, Zwroty, Straty | [Magazyn](magazyn.md) |
| Logistyka | Pulpit, Kompletacja, Auto, Trasy, Zwroty i puste, Stan mroźni | [Logistyka](logistyka.md) |
| Punkt sprzedaży | Start, Stan, Inwentaryzacja, Dostawy, Zgłoś brak, Magazyn suchy, Historia | [Punkt sprzedaży](punkt-sprzedazy.md) |
| Klient B2B | Start, Katalog, Zamówienia, Dostawy | [Klient B2B](klient-b2b.md) |

W panelu punktu i klienta hurtowego Prezes bez przypisanej lokalizacji zobaczy najpewniej „Brak
przypisanej lokalizacji” albo „Brak przypisanej lokalizacji B2B”.

## Co widać na żywo z innych paneli

Na żywo odświeżają się: „Pulpit”, „Zamówienia B2B”, „Zamówienia POS”, „Trasy”, „Mroźnia”, „Stan POS”,
„Stan globalny”, „Lokalizacje” (tabela w punkcie wyżej). Bez odświeżania na żywo są „Dziennik”,
„Korekty”, „Użytkownicy” i konfiguracja: odśwież stronę, żeby zobaczyć zmiany innych osób.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Nie udało się wczytać danych.” | Pulpit się nie wczytał | Odśwież stronę |
| „Błąd archiwizacji” | Archiwizacja trasy albo zamówienia się nie udała | Odśwież stronę i spróbuj jeszcze raz |
| „Przeterminowana inwentaryzacja” | Punkt nie robił inwentaryzacji ponad 24 godziny | Skontaktuj się z kierownikiem punktu |
| „Brak przypisanej lokalizacji” | Otworzyłeś panel punktu bez przypisanego punktu | Wróć do panelu administratora |
| „Tryb offline — dane mogą być nieaktualne” | Brak internetu | Poczekaj na „Połączenie przywrócone” |
