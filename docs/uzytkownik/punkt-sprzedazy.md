# Punkt sprzedaży (kierownik punktu): instrukcja krok po kroku

> Szkic, stan na 2026-12-10, przed testem właściciela.

[← Spis treści](README.md)

## Do czego służy ta rola

Panel punktu sprzedaży służy kierownikowi lodziarni. Rano robisz inwentaryzację: aplikacja sama
wylicza braki i wysyła zapotrzebowanie do Logistyki. W ciągu dnia potwierdzasz odbiór dostaw od
kierowcy, sprawdzasz stan punktu i braki oraz raportujesz produkty suche. Pracujesz tylko w punkcie,
do którego przypisał cię administrator. Aplikacja nie wymaga kodu PIN.

Jeśli zamiast panelu widzisz „Brak przypisanej lokalizacji” i „Skontaktuj się z administratorem, aby
przypisać Ci punkt sprzedaży.”, administrator musi przypisać cię do punktu.

## Menu

Panel jest przystosowany do tabletu i telefonu. Na telefonie menu jest paskiem na dole ekranu, na
tablecie pionowym paskiem z boku. Na górze ekranu widzisz nazwę punktu i łączny stan w sztukach.

| Miejsce | Widok | Do czego |
|---|---|---|
| Pasek | Start | Zadania na dziś i podsumowanie kuwet |
| Pasek | Stan | Stan punktu: witryna i szafa według smaku |
| Pasek | Inwentaryzacja | Poranny spis stanu, z którego powstaje zapotrzebowanie |
| Pasek | Dostawy | Potwierdzenie odbioru dostaw |
| Więcej | Zgłoś brak | Lista braków z ostatniej inwentaryzacji |
| Więcej | Magazyn suchy | Raport produktów suchych |
| Więcej | Historia | Inwentaryzacje, zapotrzebowania i dostawy |

Ostatni przycisk paska, „Więcej”, otwiera pozostałe widoki i czerwony przycisk „Wyloguj”. Czerwona
liczba przy pozycji menu pokazuje, ile spraw czeka (np. 1 przy „Inwentaryzacji”, dopóki dziś jej nie
zrobisz).

## Start

Sekcja „Dziś do zrobienia” ma trzy zadania. Kliknięcie zadania otwiera właściwy widok.

- „Inwentaryzacja”: „Poranna — jeszcze nie zrobiona” albo „Zrobione o” z godziną.
- „Dostawy”: liczba „do potwierdzenia” albo „Wszystko przyjęte”.
- „Braki”: liczba smaków z niskim stanem (otwiera widok „Stan”).

Niżej, w sekcji „Stan punktu”, karta „Podsumowanie kuwet” pokazuje „Pełne kuwety”, „Resztki”, „Puste
kuwety”, „Łącznie z lodami” i „Zajętość” witryny i szafy. Ostrzeżenie „Przekroczono pojemność punktu”
znaczy, że w punkcie jest więcej towaru, niż mieści się w witrynie i szafie.

## Stan

Widok „Stan punktu” pokazuje stan od ostatniej inwentaryzacji, z dostawami po niej: „Witryna” w gramach,
„Szafa” w kuwetach i tabelę z kolumnami „Smak”, „Góra (g)”, „Dół (g)”, „Szafa (kuw)”. Gdy punkt nie
ma jeszcze inwentaryzacji: „Brak inwentaryzacji”. Tu niczego nie zapisujesz.

## Inwentaryzacja

### Zrób poranną inwentaryzację (główny przebieg)

Inwentaryzacja to początek drogi dostawy do twojego punktu: z braków powstaje zapotrzebowanie dla
Logistyki.

1. Otwórz widok „Inwentaryzacja”. Formularz ma wpisane smaki z ostatniej inwentaryzacji.
2. Jeśli brakuje smaku, kliknij „+ Dodaj smak” i wybierz go z listy.
3. Na kroku smaku (nad nazwą smaku widać, który to smak z ilu) wpisz:
   - „Witryna góra” i „Witryna dół” w gramach,
   - „Szafa (kuwety)”: liczbę kuwet ustaw przyciskami plus i minus.
4. Kliknij „Dalej”, żeby przejść do kolejnego smaku („Wstecz” wraca). Smak, którego nie ma w punkcie,
   usuniesz przyciskiem kosza przy nazwie.
5. Na ostatnim kroku „Podsumowanie”:
   - ustaw „Puste kuwety” (kuwety do zabrania przez Logistykę),
   - w części „Produkty suche” wpisz stan każdego produktu (obok widać „Optymalnie”),
   - sprawdź ramkę z brakami w grupach „Klasyki”, „Kategorie”, „Produkty suche”: przy każdej nazwie
     jest słowo „brak” z liczbą i stan (kuwety w szafie wobec stanu optymalnego).
6. Kliknij „Zapisz inwentaryzację”.
7. Pojawi się komunikat „Inwentaryzacja zapisana!” z opisem: „Wykryto” z liczbą braków i „—
   zapotrzebowanie wysłane do logistyki.” albo „Brak braków — zapotrzebowanie nie zostało
   wygenerowane.” Wracasz na
   „Start”, a zadanie pokazuje godzinę zapisu.

Braki liczone są z liczby kuwet w szafie. Twoje zapotrzebowanie po kilku sekundach widzi Logistyka (w
„Kompletacji”) i Prezes.

### Druga inwentaryzacja tego samego dnia

Możesz zrobić inwentaryzację jeszcze raz. Jeśli dzisiejsze zapotrzebowanie nie zostało jeszcze
spakowane, komunikat powie, co się z nim stało:

- „Poprzednie dzisiejsze zapotrzebowanie zastąpione nowym i wysłane do logistyki.” (gdy są braki),
- „Brak braków. Poprzednie dzisiejsze zapotrzebowanie anulowane.” (gdy braków już nie ma).

Gdy ta sama inwentaryzacja zostanie wysłana dwa razy: „Ta inwentaryzacja była już zapisana. Dzisiejsze
zapotrzebowanie bez zmian.”

## Dostawy

### Potwierdź odbiór dostawy (główny przebieg)

1. Gdy kierowca potwierdzi dostawę, na „Starcie” w zadaniu „Dostawy” pojawi się „1 do potwierdzenia”.
2. Otwórz „Dostawy”. Sekcja „Dostawy do potwierdzenia” pokazuje kartę dostawy z listą smaków i ilości.
3. Sprawdź, czy towar się zgadza.
4. Kliknij „Potwierdź odbiór”.
5. Pojawi się komunikat „Odbiór potwierdzony!”. Karta znika, a stan punktu i liczby Prezesa
   uwzględniają dostawę.

Gdy nic nie czeka: „Brak dostaw do potwierdzenia” i „Wszystkie dostawy zostały potwierdzone”.

## Zgłoś brak

Ten widok (nagłówek „Braki”) nie jest formularzem. Pokazuje braki z ostatniej inwentaryzacji w grupach
„Klasyki”, „Kategorie” i „Produkty suche”. Braki znikają same po dostawie albo korekcie. Gdy braków nie
ma: „Brak braków!”. Gdy nie było jeszcze inwentaryzacji: „Brak danych” i „Wykonaj pierwszą
inwentaryzację, aby zobaczyć braki.” Żeby zgłosić brak, zrób inwentaryzację.

## Magazyn suchy

### Wyślij raport produktów suchych

1. Otwórz „Więcej”, potem „Magazyn suchy”.
2. Przy każdym produkcie wpisz ilość (obok widać „Optymalnie”).
3. Sprawdź ramkę z brakami do zgłoszenia.
4. Kliknij „Zapisz i wyślij raport”.
5. Pojawi się komunikat „Raport zapisany” z liczbą zgłoszonych braków.

## Historia

Widok ma trzy zakładki: „Inwentaryzacje”, „Zapotrzebowania” i „Dostawy” (w nawiasie liczba wpisów).
Kliknij kartę, żeby zobaczyć szczegóły. Zapotrzebowanie ma status, np. „Złożone”, „Przyjęte”, „W
trasie”, „Dostarczone”. Dostawa ma status „Potwierdzona” albo „Oczekuje”.

## Co widać na żywo z innych paneli

Bez odświeżania strony, po kilku sekundach:

- dostawa potwierdzona przez kierowcę pojawia się w „Dostawach” i na „Starcie”;
- stan punktu rośnie o dostarczony towar;
- zmiany statusu zapotrzebowania (przyjęcie i załadunek przez Logistykę) widać w „Historii”;
- zmiana pojemności punktu przez administratora zmienia „Zajętość”.

Wpisane dane inwentaryzacji nie znikają przy odświeżeniu na żywo.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Pusta inwentaryzacja” | Nie dodano żadnego smaku | Dodaj smak przyciskiem „+ Dodaj smak” |
| „Pozycja pusta” | Smak ma same zera | Uzupełnij wartość albo usuń smak |
| „Liczba pustych kuwet nie może być ujemna.” | Ujemna liczba pustych kuwet | Popraw liczbę |
| „dodany dwa razy — usuń duplikat.” | Ten sam smak jest dwa razy | Usuń jedną pozycję |
| „Błąd potwierdzania” | Odbiór dostawy się nie zapisał | Spróbuj jeszcze raz |
| „Capacity nieustawione — skontaktuj się z administratorem” | Punkt nie ma ustawionej pojemności | Poproś administratora o ustawienie pojemności |
| „Brak przypisanej lokalizacji” | Konto nie jest przypisane do punktu | Poproś administratora o przypisanie |
| „Błąd” z opisem | Inny błąd zapisu | Spróbuj jeszcze raz; gdy się powtarza, zgłoś administratorowi |
