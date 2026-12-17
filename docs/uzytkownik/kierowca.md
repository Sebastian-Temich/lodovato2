# Instrukcja: Kierowca

Kierowca rozwozi towar do punktów sprzedaży i klientów hurtowych. W aplikacji widzisz swoją trasę na dziś,
potwierdzasz dostawy z podpisem odbiorcy i zwracasz niesprzedany towar do mroźni. Używasz panelu Logistyki, ale
widzisz w nim tylko swoje auto i swoje punkty dostaw. Zamówienia przyjmuje, pakuje i ładuje Logistyka.

Zrzuty pokazują telefon. Logowanie i zasady wspólne dla wszystkich ról są w [spisie treści](README.md).

## Menu na telefonie

Po zalogowaniu otwiera się widok „Pulpit”. Na dole ekranu jest pasek z pięcioma pozycjami: „Pulpit”, „Kompletacja”,
„Auto”, „Trasy” i „Więcej”.

| Gdzie | Widok | Do czego |
|---|---|---|
| Pasek | [Pulpit](#logistyka-pulpit) | Ile dostaw zostało i ile sztuk wieziesz |
| Pasek | [Kompletacja](#logistyka-kompletacja) | Podgląd twoich zamówień hurtowych w drodze |
| Pasek | [Auto](#logistyka-auto) | Stan na pace, dostawy częściowe i nieudane |
| Pasek | [Trasy](#logistyka-trasy) | Punkty dostaw, mapa, „Nawiguj”, potwierdzenie dostawy, zwroty |
| Więcej | [Zwroty i puste](#logistyka-zwroty) | Zwrot towaru z auta albo strata na aucie |
| Więcej | [Stan mroźni](#logistyka-mroznia) | Stan mroźni centralnej (tylko podgląd) |
| Więcej | Instrukcja | Ta instrukcja |

### Otwórz widok spoza paska

1. Dotknij „Więcej” na końcu paska. Od dołu ekranu wysunie się lista.
2. Wybierz „Zwroty i puste”, „Stan mroźni” albo „Instrukcja”. Lista zamknie się sama.

Na tablecie zamiast paska jest przycisk „Menu” u góry ekranu, a na komputerze menu po lewej stronie.

## Pulpit {#logistyka-pulpit}

Szybki podgląd dnia: ile punktów zostało i ile towaru wieziesz.

**Jak wejść:** widok otwiera się po zalogowaniu. Z innego widoku: „Pulpit” na pasku.

![Pulpit kierowcy na telefonie: kafelki Zamówienia B2B, Dostawy dziś, Na aucie i Alerty, na dole pasek z pozycją Więcej](zrzuty/logistyka/pulpit-telefon.png)

### Sprawdź swój dzień

1. Odczytaj kafelek „Dostawy dziś”: to punkty, które zostały do obsłużenia.
2. Odczytaj kafelek „Na aucie”: to liczba sztuk, które wieziesz.
3. Dotknij jednego z tych kafelków, żeby otworzyć widok „Auto”.

Kafelki „Zamówienia B2B” i „Alerty” otwierają widok „Kompletacja”. „Alerty” na razie zawsze pokazują 0.

**Przejścia:** z kafelków do widoku [Auto](#logistyka-auto). Jazdę zaczynasz w widoku [Trasy](#logistyka-trasy) na
pasku.

## Kompletacja {#logistyka-kompletacja}

Tu Logistyka obsługuje zamówienia. Ty widzisz najwyżej swoje zamówienia hurtowe w kolumnie „W trasie”, bez
przycisków. Niczego tu nie klikasz.

**Jak wejść:** „Kompletacja” na pasku.

![Kompletacja na telefonie kierowcy: kolumny zamówień jedna pod drugą, bez przycisków](zrzuty/logistyka/kompletacja-telefon.png)

### Sprawdź zamówienia, które wieziesz

1. Przewiń ekran do kolumny „W trasie” (na telefonie kolumny są jedna pod drugą).
2. Odczytaj numer zamówienia, klienta i liczbę pozycji.

Pusta kolumna pokazuje „Brak zamówień”. Zapotrzebowań punktów tu nie widzisz: są na twojej trasie.

**Przejścia:** dostawę obsługujesz w widoku [Trasy](#logistyka-trasy), a nie tutaj.

## Auto {#logistyka-auto}

Co wieziesz i dokąd. Tylko tu zapiszesz dostawę jako częściową (z wpisanymi ilościami) albo nieudaną. W widoku „Trasy”
każda potwierdzona dostawa jest zapisana jako dostarczona, także z mniejszą ilością.

**Jak wejść:** „Auto” na pasku albo kafelek „Dostawy dziś” lub „Na aucie” na Pulpicie.

![Widok Auto na telefonie: tabela Stan na pace i mapa dwóch dostaw na dziś](zrzuty/logistyka/auto-telefon.png)

„Stan na pace” pokazuje produkty i ilości na twoim aucie („Puste auto”, gdy nic nie wieziesz). „Dostawy na dziś” to
te same punkty co w widoku „Trasy”, z tą samą mapą.

### Zapisz dostawę częściową

1. Na liście „Dostawy na dziś” dotknij punktu.
2. Jeśli możesz, zbierz podpis w polu „Podpis Klienta”.
3. Dotknij „Częściowa dostawa” i przy każdym smaku wpisz dostarczoną ilość.
4. Dotknij „Potwierdź”. Pojawi się komunikat „Częściowa dostawa zapisana”.

### Zapisz nieudaną dostawę

1. Na liście „Dostawy na dziś” dotknij punktu, potem „Nie dostarczono”.
2. Otworzy się okno „Oznaczyć dostawę jako niedostarczoną?”. Dotknij „Nie dostarczono” (albo „Anuluj”).
3. Pojawi się komunikat „Dostawa odrzucona”. Towar zostaje na aucie.

Całą dostawę też możesz tu potwierdzić przyciskiem „Dostarczono w całości”. „← Powrót” wraca do listy bez zapisu.

**Przejścia:** towar, który został na aucie, oddasz w widoku [Zwroty i puste](#logistyka-zwroty). Zwykłą dostawę
najwygodniej potwierdzić w widoku [Trasy](#logistyka-trasy).

## Trasy {#logistyka-trasy}

Najważniejszy widok kierowcy: punkty dostaw na dziś, mapa, nawigacja i potwierdzanie dostaw.

**Jak wejść:** „Trasy” na pasku.

![Widok Trasy na telefonie: przełącznik Trasa i Zwroty, mapa trasy nad listą, Na pace](zrzuty/logistyka/trasy-telefon.png)

Na górze jest przełącznik „Trasa” i „Zwroty”. Na telefonie mapa jest nad listą „Punkty Dostawy”, która pokazuje w
nawiasie, ile punktów zostało. Obsłużone punkty są przekreślone z godziną „Dostarczono o”. Gdy nie masz trasy:
„Brak dostaw na dziś”.

### Dojedź do punktu

1. Na liście „Punkty Dostawy” przy punkcie dotknij „Nawiguj”. Otworzy się aplikacja Google Maps z trasą.
2. Po dojechaniu wróć do aplikacji LODOWATO i potwierdź dostawę.

Możesz też zacząć od mapy: pinezki mają numery 1, 2, 3… w kolejności listy, a obsłużone są wyszarzone.

1. Dotknij pinezki. Zobaczysz nazwę i adres punktu, „Do dostawy” albo „Dostarczone” i towar do wydania.
2. Dotknij „Nawiguj” (trasa do punktu) albo „Szczegóły” (otwiera dostawę).

Punkt bez pinezki ma na liście napis „Brak lokalizacji na mapie”, a „Nawiguj” prowadzi wtedy po adresie. Gdy pinezka
stoi w złym miejscu, powiedz o tym administratorowi: poprawioną zobaczysz od razu. Jeśli mapa jest szara bez ulic
(słaby internet), lista i „Nawiguj” działają dalej.

### Dostarcz towar i potwierdź dostawę (główny przebieg)

1. Na liście „Punkty Dostawy” przy punkcie dotknij „ROZPOCZNIJ” (albo „Szczegóły” na mapie).
2. Jeśli w dostawie jest świeża partia, pojawi się okno „Produkt w fazie dojrzewania”. Dotknij „Potwierdzam —
   kontynuuj” (albo „Anuluj”, żeby wrócić do listy).
3. Zobaczysz nazwę i adres odbiorcy oraz „Towar do wydania” z liczbą sztuk. Sprawdź, czy wydajesz całość.
4. Poproś odbiorcę o podpis w polu „Podpis Odbiorcy” („Wyczyść” kasuje podpis).
5. Dotknij „POTWIERDŹ DOSTAWĘ”.
6. Pojawi się komunikat „Dostawa potwierdzona!” i wrócisz do listy. Liczba pozostałych punktów maleje.

Po potwierdzeniu punkt albo klient hurtowy widzi dostawę u siebie i potwierdza jej odbiór.

Gdy wydajesz mniej, niż jest na liście, wybierz właściwy widok:

- Widok „Auto”, przycisk „Częściowa dostawa”: punkt jest zapisany jako dostarczony częściowo, z ilościami, które
  wpiszesz. Tak zapisuj dostawę, w której czegoś brakuje.
- Widok „Trasy”, przycisk minus przy pozycji: zapisuje się mniejsza ilość, ale punkt jest oznaczony jako dostarczony,
  a nie częściowo.

W obu przypadkach niewydany towar zostaje na aucie.

### Zwróć towar z auta do mroźni

1. Dotknij przełącznika „Zwroty” na górze widoku.
2. W części „Wybierz partię do zwrotu” dotknij partii.
3. Ustaw „Ilość do zwrotu” przyciskami minus i plus.
4. Jeśli chcesz, wpisz „Powód zwrotu (opcjonalnie)”.
5. Dotknij „Zarejestruj zwrot”. Pojawi się komunikat „Zwrot zarejestrowany”.

Gdy na aucie nic nie ma: „Brak towaru na aucie do zwrotu”.

**Przejścia:** dostawę częściową albo nieudaną zapisz w widoku [Auto](#logistyka-auto). Stratę towaru na aucie zgłoś w widoku
[Zwroty i puste](#logistyka-zwroty).

## Zwroty i puste {#logistyka-zwroty}

Drugie miejsce na zwroty, a jedyne na zgłoszenie straty towaru na aucie.

**Jak wejść:** „Więcej” na pasku, potem „Zwroty i puste”.

![Widok Zwroty i puste na telefonie: karta partii, która jest na aucie](zrzuty/logistyka/zwroty-telefon.png)

### Oddaj towar albo zgłoś stratę

1. Dotknij karty partii.
2. Z listy wybierz „Zwrot do mroźni” albo „Strata”.
3. Wpisz ilość, a przy stracie powód w polu „Powód straty (wymagany)”.
4. Dotknij „Zapisz zwrot” albo „Zapisz stratę”. Pojawi się komunikat „Zwrot zapisany” albo „Strata zapisana”.

Gdy na aucie nic nie ma: „Brak towaru na aucie”. Puste kuwety zabierasz z punktu bez zapisywania w aplikacji.

**Przejścia:** po zapisie maleje „Stan na pace” w widoku [Auto](#logistyka-auto).

## Stan mroźni {#logistyka-mroznia}

Podgląd mroźni centralnej według smaku. Niczego tu nie zmieniasz.

**Jak wejść:** „Więcej” na pasku, potem „Stan mroźni”.

![Widok Stan mroźni na telefonie: tabela smaków z kolumnami Pełna, Resztka i Razem](zrzuty/logistyka/mroznia-telefon.png)

### Sprawdź stan smaku

1. W polu „Szukaj smaku...” wpisz nazwę.
2. Odczytaj kolumny „Pełna”, „Resztka” i „Razem”.

**Przejścia:** zwrócony towar (widok [Zwroty i puste](#logistyka-zwroty)) zwiększa ten stan.

## Zmiany na żywo

Gdy Logistyka przypisze ci zamówienie, nowy punkt pojawia się na liście „Punkty Dostawy” po kilku sekundach, bez
odświeżania strony. Tak samo rośnie „Na pace” po załadunku, a pinezka ustawiona albo przesunięta przez
administratora zmienia się na mapie.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Brak dostaw na dziś” | Nie masz dziś trasy | Zapytaj Logistykę |
| „Błąd” przy potwierdzeniu | Zapis dostawy się nie udał, np. brak zasięgu | Spróbuj jeszcze raz, gdy wróci internet |
| „Tryb offline — dane mogą być nieaktualne” | Telefon stracił internet | Poczekaj na „Połączenie przywrócone” i dopiero potwierdzaj |
| „Błąd przy potwierdzeniu” | Zapis dostawy w widoku „Auto” się nie udał | Spróbuj jeszcze raz |
| „Brak lokalizacji na mapie” | Punkt nie ma pinezki | Użyj „Nawiguj” (poprowadzi po adresie) i zgłoś punkt administratorowi |
| „Żaden punkt trasy nie ma lokalizacji na mapie. Nawigacja działa po adresie.” | Żaden punkt dnia nie ma pinezki | Nawiguj z listy „Punkty Dostawy” |
| „Nieprawidłowa ilość” albo „Podaj powód straty” | Formularz zwrotu lub straty jest niepełny | Popraw ilość albo dopisz powód |
