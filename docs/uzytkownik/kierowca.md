# Kierowca: instrukcja krok po kroku

> Szkic, stan na 2026-12-15 (z mapą z N14), przed testem właściciela.

[← Spis treści](README.md)

## Do czego służy ta rola

Kierowca rozwozi towar do punktów sprzedaży i klientów hurtowych. W aplikacji widzisz swoją trasę na
dziś, potwierdzasz dostawy z podpisem odbiorcy i zwracasz niesprzedany towar do mroźni. Używasz
panelu Logistyki, ale widzisz w nim tylko swoje auto i swoje punkty dostaw. Przyjmowanie, pakowanie i
ładowanie zamówień robi Logistyka.

## Menu

Po zalogowaniu otwiera się widok „Pulpit”. Menu jest takie samo jak u Logistyki:

| Grupa | Widok | Do czego służy kierowcy |
|---|---|---|
| Dzień | Pulpit | Twoje dostawy na dziś i liczba sztuk na aucie |
| Dzień | Kompletacja | Podgląd: twoje zamówienia hurtowe w kolumnie „W trasie” |
| Dzień | Auto | Stan na pace, dostawy z mapą, także częściowe i nieudane |
| Dzień | Trasy | Twoja trasa: punkty dostaw, mapa z numerami, „Nawiguj”, potwierdzenie dostawy, zwroty |
| Ruchy | Zwroty i puste | Zwrot towaru z auta do mroźni albo strata na aucie |
| Ruchy | Stan mroźni | Stan mroźni centralnej (tylko podgląd) |

Na telefonie wszystkie widoki są na pasku na dole ekranu.

## Pulpit

Kafelek „Dostawy dziś” pokazuje, ile punktów zostało do obsłużenia, a „Na aucie”, ile sztuk wieziesz.
Kliknięcie kafelka otwiera widok „Auto”.

## Kompletacja

Tu Logistyka obsługuje zamówienia. Ty widzisz najwyżej swoje zamówienia hurtowe w kolumnie „W trasie”,
bez przycisków. Niczego tu nie klikasz.

## Trasy

Na górze widać „Na pace” z liczbą sztuk i przełącznik „Trasa” i „Zwroty”. Lista „Punkty Dostawy”
pokazuje w nawiasie, ile punktów zostało. Obsłużone punkty są przekreślone z godziną „Dostarczono o”.
Gdy nie masz trasy: „Brak dostaw na dziś”.

### Mapa trasy i nawigacja

Mapa pokazuje wszystkie punkty dnia z numerami 1, 2, 3… w kolejności listy „Punkty Dostawy”. Na telefonie
mapa jest nad listą. Punkty już obsłużone są na mapie wyszarzone, ale zostają.

1. Kliknij pinezkę z numerem. Zobaczysz nazwę i adres punktu, „Do dostawy” albo „Dostarczone”, towar do
   wydania i przyciski „Szczegóły” (otwiera dostawę, tylko dla punktu do dostawy) oraz „Nawiguj”.
2. Kliknij „Nawiguj”. Na telefonie otworzy się aplikacja Google Maps z trasą do punktu, na komputerze
   strona Google Maps w nowej karcie.
3. Po dojechaniu wróć do aplikacji i potwierdź dostawę (opis niżej).

„Nawiguj” jest też przy każdym punkcie na liście „Punkty Dostawy”, więc możesz nawigować bez mapy.

- Pinezka stoi tam, gdzie administrator wskazał punkt, np. przy wejściu. „Nawiguj” prowadzi do tej pinezki.
- Punkt bez pinezki ma na liście napis „Brak lokalizacji na mapie” i nie ma go na mapie. „Nawiguj”
  prowadzi wtedy po adresie. Pod mapą widać, ilu punktów brakuje: „Bez lokalizacji na mapie: 2 punkty”.
- Gdy żaden punkt nie ma pinezki, zamiast mapy jest napis „Żaden punkt trasy nie ma lokalizacji na mapie.
  Nawigacja działa po adresie.”
- Gdy pinezka stoi w złym miejscu, powiedz o tym administratorowi: poprawioną pinezkę
  zobaczysz od razu, bez nowej trasy.
- Jeśli mapa jest szara bez ulic (słaby internet), pinezki, lista i „Nawiguj” działają dalej.

### Dostarcz towar i potwierdź dostawę (główny przebieg)

1. Na liście „Punkty Dostawy” przy punkcie kliknij „ROZPOCZNIJ” (albo „Szczegóły” na mapie).
2. Jeśli w dostawie jest świeża partia, pojawi się okno „Produkt w fazie dojrzewania” ze smakiem i
   liczbą godzin od produkcji. Kliknij „Potwierdzam — kontynuuj” (albo „Anuluj”, żeby wrócić do
   listy).
3. Zobaczysz nazwę i adres odbiorcy oraz „Towar do wydania” z liczbą sztuk. Jeśli wydajesz mniej,
   zmniejsz ilość przyciskiem minus przy pozycji.
4. Poproś odbiorcę o podpis w polu „Podpis Odbiorcy” („Dotknij, aby podpisać”; „Wyczyść” kasuje
   podpis).
5. Kliknij „POTWIERDŹ DOSTAWĘ”.
6. Pojawi się komunikat „Dostawa potwierdzona!” i wrócisz do listy. Liczba pozostałych punktów maleje.

Po potwierdzeniu punkt albo klient hurtowy widzi dostawę u siebie w „Dostawach” i potwierdza jej
odbiór. Logistyka widzi, że kafelek znika z kolumny „W trasie”.

### Gdy dostawa jest częściowa albo się nie udała

W widoku „Trasy” nie ma takich przycisków. Użyj widoku „Auto”:

1. Otwórz „Auto” i kliknij punkt na liście „Dostawy na dziś”.
2. Jeśli możesz, zbierz podpis w polu „Podpis Klienta”.
3. Kliknij „Częściowa dostawa”, wpisz dostarczone ilości i kliknij „Potwierdź”. Albo kliknij „Nie
   dostarczono”: zapis jest natychmiastowy, bez pytania, a towar zostaje na aucie.
4. Pojawi się komunikat „Częściowa dostawa zapisana” albo „Dostawa odrzucona”.

### Zwróć towar z auta do mroźni

1. W widoku „Trasy” kliknij przełącznik „Zwroty”.
2. W części „Wybierz partię do zwrotu” kliknij partię.
3. Ustaw „Ilość do zwrotu” przyciskami minus i plus.
4. Jeśli chcesz, wpisz „Powód zwrotu (opcjonalnie)”.
5. Kliknij „Zarejestruj zwrot”. Pojawi się komunikat „Zwrot zarejestrowany”.

Gdy na aucie nic nie ma: „Brak towaru na aucie do zwrotu”.

## Auto

„Stan na pace” pokazuje produkty i ilości na twoim aucie („Puste auto”, gdy nic nie wieziesz).
„Dostawy na dziś” to te same punkty co w „Trasach”, z tą samą mapą z numerami i „Nawiguj”; tu zapiszesz
też dostawę częściową albo nieudaną (opis wyżej).

## Zwroty i puste

Drugie miejsce na zwroty, a także na zgłoszenie straty towaru na aucie:

1. Kliknij kartę partii.
2. Wybierz „Zwrot do mroźni” albo „Strata”.
3. Wpisz ilość, a przy stracie powód w polu „Powód straty (wymagany)”.
4. Kliknij „Zapisz zwrot” albo „Zapisz stratę”.

## Stan mroźni

Podgląd stanu mroźni centralnej według smaku. Niczego tu nie zmieniasz.

## Co widać na żywo z innych paneli

Gdy Logistyka przypisze ci zamówienie, nowy punkt pojawia się na liście „Punkty Dostawy” po kilku
sekundach, bez odświeżania strony. Tak samo rośnie „Na pace” po załadunku, a pinezka ustawiona albo
przesunięta przez administratora zmienia się na mapie.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Brak dostaw na dziś” | Nie masz dziś trasy | Zapytaj Logistykę |
| „Błąd” przy potwierdzeniu | Zapis dostawy się nie udał, np. brak zasięgu | Spróbuj jeszcze raz, gdy wróci internet |
| „Tryb offline — dane mogą być nieaktualne” | Telefon stracił internet | Poczekaj na „Połączenie przywrócone” i dopiero potwierdzaj |
| „Błąd przy potwierdzeniu” | Zapis dostawy w widoku „Auto” się nie udał | Spróbuj jeszcze raz |
| „Brak towaru na aucie do zwrotu” | Na aucie nic nie ma | Nic nie rób |
| „Brak lokalizacji na mapie” | Punkt nie ma pinezki | Użyj „Nawiguj” (poprowadzi po adresie) i zgłoś punkt administratorowi |
| „Żaden punkt trasy nie ma lokalizacji na mapie. Nawigacja działa po adresie.” | Żaden punkt dnia nie ma pinezki | Nawiguj z listy „Punkty Dostawy” |
| „Nieprawidłowa ilość” albo „Podaj powód straty” | Formularz zwrotu lub straty jest niepełny | Popraw ilość albo dopisz powód |
