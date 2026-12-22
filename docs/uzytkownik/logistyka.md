# Instrukcja: Logistyka

Panel Logistyki służy osobie, która prowadzi zamówienia od przyjęcia do wyjazdu auta. Przyjmujesz zamówienia
klientów hurtowych i zapotrzebowania punktów, pakujesz je i ładujesz na auto wybranego kierowcy. Możesz też
sam dostarczyć towar swoim autem. Dostawę potwierdza zawsze odbiorca (klient hurtowy albo kierownik punktu) w
swoim widoku „Dostawy”, nie logistyk ani kierowca. Kierowcy używają tego samego panelu z tymi samymi
uprawnieniami i mają osobną instrukcję: [Kierowca](kierowca.md).

Logowanie i zasady wspólne dla wszystkich ról są w [spisie treści](README.md).

## Menu

Po zalogowaniu otwiera się widok „Pulpit”.

| Grupa | Widok | Do czego |
|---|---|---|
| Dzień | [Pulpit](#logistyka-pulpit) | Liczby dnia: zamówienia, dostawy, towar na aucie |
| Dzień | [Kompletacja](#logistyka-kompletacja) | Tablica zamówień: przyjęcie, pakowanie, załadunek z kierowcą, dostarczone |
| Dzień | [Auto](#logistyka-auto) | Twoje auto: stan na pace i dostawy na dziś z mapą |
| Dzień | [Trasy](#logistyka-trasy) | Trasy wszystkich kierowców na dziś z filtrem „Kierowca”, mapa, zwroty z auta |
| Ruchy | [Zwroty i puste](#logistyka-zwroty) | Zwrot towaru z auta do mroźni albo strata na aucie |
| Ruchy | [Stan mroźni](#logistyka-mroznia) | Stan mroźni centralnej (tylko podgląd) |
| Pomoc | Instrukcja | Ta instrukcja |

Wygląd menu zależy od ekranu:

- Komputer: menu jest stale po lewej stronie.
- Tablet: menu otwierasz przyciskiem „Menu” u góry ekranu.
- Telefon: na dole ekranu jest pasek z pięcioma pozycjami: „Pulpit”, „Kompletacja”, „Auto”, „Trasy” i „Więcej”.

### Otwórz widok, którego nie ma na pasku telefonu

1. Dotknij „Więcej” na końcu paska. Od dołu ekranu wysunie się lista.
2. Wybierz „Zwroty i puste”, „Stan mroźni” albo „Instrukcja”. Lista zamknie się sama.

Pozycja „Więcej” jest wyróżniona, gdy jesteś w jednym z tych trzech widoków. Liczba przy pozycji „Kompletacja”
pokazuje, ile zamówień czeka na obsługę.

![Panel Logistyki na telefonie: dolny pasek z pozycjami Pulpit, Kompletacja, Auto, Trasy i Więcej](zrzuty/logistyka/pulpit-telefon.png)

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

## Pulpit {#logistyka-pulpit}

Cztery liczby na początek dnia. Każdy kafelek prowadzi do widoku.

**Jak wejść:** widok otwiera się po zalogowaniu. Z innego widoku: menu, grupa „Dzień”, „Pulpit”.

![Widok Pulpit: kafelki Zamówienia B2B, Dostawy dziś, Na aucie i Alerty](zrzuty/logistyka/pulpit.png)

### Sprawdź, od czego zacząć

1. Odczytaj kafelek „Zamówienia B2B”: to zamówienia hurtowe w toku. Kliknięcie otwiera widok „Kompletacja”.
2. Odczytaj kafelek „Dostawy dziś”: to twoje dzisiejsze punkty, jeszcze nieobsłużone. Kliknięcie otwiera widok
   „Auto”.
3. Odczytaj kafelek „Na aucie”: to liczba sztuk na twoim aucie. Kliknięcie otwiera widok „Auto”.

Kafelek „Alerty” na razie zawsze pokazuje 0 i też otwiera widok „Kompletacja”.

**Przejścia:** z kafelków do widoków [Kompletacja](#logistyka-kompletacja) i [Auto](#logistyka-auto).

## Kompletacja {#logistyka-kompletacja}

Tablica wszystkich zamówień do obsługi: klientów hurtowych i punktów sprzedaży. Ma pięć kolumn: „Do przyjęcia”,
„Do spakowania”, „Do załadunku”, „W trasie” i „Dostarczone”. Kolumny są zawsze w jednym rzędzie, w tej
kolejności od lewej, a tablica zajmuje całą szerokość okna obok menu.

- Szeroki ekran (od ok. 1720 px szerokości okna): widać wszystkie pięć kolumn, rozciągniętych na całą szerokość.
- Laptop i węższe okno: każda kolumna ma co najmniej 280 px, więc ostatnie kolumny są po prawej, poza ekranem.
  Na krawędzi widać początek następnej kolumny.
- Telefon: kolumna zajmuje prawie cały ekran, a przesunięcie palcem w bok przeskakuje do następnej.

**Jak wejść:** menu, grupa „Dzień”, „Kompletacja” albo kafelek „Zamówienia B2B” na Pulpicie.

![Widok Kompletacja na laptopie: tablica z kolumnami Do przyjęcia, Do spakowania i Do załadunku, a z prawej początek kolumny W trasie](zrzuty/logistyka/kompletacja.png)

### Przewiń tablicę w bok

1. Przewiń tablicę w prawo: kółkiem myszy z klawiszem Shift, gestem w bok na gładziku albo paskiem przewijania
   pod tablicą. Nagłówek strony i menu zostają na miejscu.
2. Z klawiatury: przejdź klawiszem Tab na tablicę (pojawi się wokół niej obramowanie) i naciskaj strzałkę w prawo
   albo w lewo.
3. Na telefonie przesuń palcem w bok: tablica zatrzymuje się na początku każdej kolumny.

Kafelek z oznaczeniem „B2B” to zamówienie klienta hurtowego (numer zamówienia i data dostawy), a „POS” to
zapotrzebowanie punktu (braki, np. „brak 2 szt.”). Po kliknięciu przycisku kafelek przechodzi do kolejnej kolumny.
Pusta kolumna pokazuje „Brak zamówień”.

- „DOJRZEWA”: w zamówieniu jest smak z partią młodszą niż 18 godzin.
- „Odbierz puste:” z liczbą: punkt zgłosił puste kuwety do zabrania.
- „Pokaż na mapie”: rozwija mapkę odbiorcy (tylko gdy ma pinezkę na mapie).

### Obsłuż zamówienie klienta hurtowego (główny przebieg)

1. W kolumnie „Do przyjęcia” kliknij „Przyjmij zamówienie”. Pojawi się komunikat „Zamówienie przyjęte do
   realizacji”. Klient widzi drugi etap zamówienia.
2. Spakuj towar i w kolumnie „Do spakowania” kliknij „Spakowane”. Pojawi się komunikat „Zamówienie oznaczone jako
   spakowane”. Klient widzi trzeci etap.
3. W kolumnie „Do załadunku” kliknij „Załaduj na auto”.
4. Jeśli w zamówieniu jest świeża partia, pojawi się okno „Towar w fazie dojrzewania”. Kliknij „Załaduj mimo to”
   albo „Anuluj”.
5. Otworzy się okno „Załaduj na auto” z klientem, numerem zamówienia i pozycjami.
6. Z listy „Kierowca” wybierz kierowcę z autem. Jeśli wieziesz sam, wybierz siebie (lista pokazuje każdą osobę
   z autem w systemie).
7. Kliknij „Załaduj”. Pojawi się komunikat „Towar załadowany na auto kierowcy”. Towar z mroźni trafia od razu na
   auto wybranego kierowcy, a przystanek na jego trasę.
8. Kafelek przechodzi do kolumny „W trasie” z napisem „Kierowca:” i liczbą pozycji, a klient widzi czwarty etap
   i dostawę w sekcji „W drodze” swojego widoku „Dostawy”.

Przycisk „Załaduj” w kolumnie „Do spakowania” ładuje towar od razu, bez etapu pakowania, przez to samo okno.

![Okno Załaduj na auto: klient, numer zamówienia, pozycje, lista Kierowca i przyciski Anuluj i Załaduj](zrzuty/logistyka/kompletacja_zaladuj.png)

Bez wybranego kierowcy przycisk „Załaduj” niczego nie zapisuje, a pod listą pojawia się „Wybierz kierowcę.”.
„Anuluj” zamyka okno bez zapisu: zamówienie zostaje w swojej kolumnie i możesz wrócić do niego później. Jeśli
zapis się nie uda, w oknie zostaje komunikat „Nie udało się załadować:” z powodem, a towar zostaje w mroźni.

### Obsłuż zapotrzebowanie punktu (główny przebieg)

Zapotrzebowanie powstaje samo, gdy kierownik punktu zapisze inwentaryzację z brakami.

1. W kolumnie „Do przyjęcia” na kafelku punktu kliknij „Przyjmij zamówienie”.
2. W kolumnie „Do spakowania” kliknij „Skompletuj”. Otworzy się okno „Kompletacja:” z nazwą punktu.
3. W grupach „Klasyki” i „Kategorie” przyciskiem plus dodaj sztuki konkretnych smaków (przy smaku widać, ile
   jest dostępne w mroźni). Licznik „Postęp kompletacji” pokazuje, ile sztuk z braku już przydzielono.
4. Kliknij „Załaduj na pojazd”. Pojawi się komunikat „Towar skompletowany i załadowany”.
5. Otworzy się okno „Przypisz do kierowcy”. Wybierz kierowcę i kliknij „Przypisz” albo kliknij „Sam dostarczę”.
6. Pojawi się komunikat „Trasa przypisana do kierowcy”. Kafelek przechodzi do kolumny „W trasie”, a punkt widzi
   dostawę w sekcji „W drodze” swojego widoku „Dostawy”.

Nie musisz pokryć całego braku. Produktów suchych nie kompletujesz tutaj: okno pokazuje tylko, ile ich brakuje,
z nazwą produktu (przy usuniętym produkcie: „Produkt usunięty”). Jeśli zamkniesz okno bez wyboru kierowcy, kafelek
punktu zostaje w kolumnie „Do załadunku” z przyciskiem „Przypisz kierowcę”, który otwiera to samo okno.

### Sprawdź, co czeka na potwierdzenie odbiorcy

Kafelek zostaje w kolumnie „W trasie”, dopóki odbiorca nie potwierdzi dostawy w swoim widoku „Dostawy”. Ani ty,
ani kierowca nie potwierdzacie dostawy za odbiorcę.

1. Przejrzyj kolumnę „W trasie”. Kafelek z napisem „Czeka na potwierdzenie odbiorcy od” z liczbą dni czeka co
   najmniej dwie pełne doby od załadunku.
2. Zadzwoń do odbiorcy i poproś, żeby potwierdził dostawę, jeśli towar do niego dotarł.
3. Gdy odbiorca potwierdzi dostawę, kafelek przechodzi do kolumny „Dostarczone”.

Jeśli towar nie dotarł albo odbiorca potwierdził dostawę przez pomyłkę, zgłoś to administratorowi: stany poprawia
on korektą.

### Przejrzyj dostarczone zamówienia

Kolumna „Dostarczone” pokazuje zamówienia hurtowe i zapotrzebowania punktów potwierdzone przez odbiorcę w ciągu
ostatnich 7 dni, najnowsze na górze. Kafelek ma odbiorcę, oznaczenie „B2B” albo „POS”, numer zamówienia, napis
„Potwierdzono” z dniem i godziną oraz pozycje. Nie ma na nim przycisków. Bez potwierdzeń z ostatnich 7 dni kolumna
pokazuje „Brak dostarczonych z ostatnich 7 dni”.

![Tablica Kompletacja na szerokim ekranie: pięć kolumn w jednym rzędzie na całą szerokość okna, w kolumnie W trasie kafelek z napisem Czeka na potwierdzenie odbiorcy od 3 dni, w kolumnie Dostarczone kafelki z napisem Potwierdzono](zrzuty/logistyka/kompletacja_kolumny.png)

### Zobacz odbiorcę na mapie

1. Na kafelku zamówienia kliknij „Pokaż na mapie”. Rozwinie się mapka z pinezką, adresem i przyciskiem „Nawiguj”.
2. Kliknij „Pokaż na mapie” jeszcze raz, żeby zwinąć mapkę.

Dla klienta hurtowego mapka pokazuje jego najwcześniej założoną lokalizację, tę samą, do której trafi punkt trasy.
Gdy odbiorca nie ma pinezki, załadunek i przypisanie kierowcy i tak się udają, a kierowca nawiguje po adresie.

**Przejścia:** po załadunku przystanek jest w widoku [Trasy](#logistyka-trasy), a gdy wybrałeś siebie, także w
widoku [Auto](#logistyka-auto). Ilość towaru przed kompletacją sprawdzisz w widoku [Stan mroźni](#logistyka-mroznia).

## Auto {#logistyka-auto}

Twoje auto: co wieziesz i dokąd. Widać tu tylko punkty przypisane tobie, np. gdy w oknie „Załaduj na auto”
wybrałeś siebie albo kliknąłeś „Sam dostarczę”.

**Jak wejść:** menu, grupa „Dzień”, „Auto” albo kafelek „Dostawy dziś” lub „Na aucie” na Pulpicie.

![Widok Auto: tabela Stan na pace i karta Dostawy na dziś z mapą](zrzuty/logistyka/auto.png)

„Stan na pace” pokazuje produkty i ilości (pusta paka: „Puste auto”). „Dostawy na dziś” pokazuje mapę i listę
punktów z liczbą oczekujących (bez dostaw: „Brak dostaw”).

### Dowieź towar do punktu z listy

1. Kliknij punkt na liście „Dostawy na dziś”. Zobaczysz nazwę i adres odbiorcy oraz pozycje do wydania.
2. Kliknij „Nawiguj”, żeby otworzyć trasę w Google Maps.
3. Na miejscu wydaj towar i poproś odbiorcę, żeby potwierdził dostawę w swoim widoku „Dostawy”.
4. Kliknij „← Powrót”, żeby wrócić do listy.

W tym widoku nie ma przycisku potwierdzenia ani pola podpisu. Punkt zmienia się na obsłużony dopiero po
potwierdzeniu przez odbiorcę. Napisy „Dostarczono częściowo” i „Nie dostarczono” zobaczysz tylko przy starych
dostawach, zapisanych przed tą zmianą.

**Przejścia:** towar, który został na aucie, oddasz w widoku [Zwroty i puste](#logistyka-zwroty). Te same punkty z
większą mapą są w widoku [Trasy](#logistyka-trasy).

## Trasy {#logistyka-trasy}

Trasy wszystkich kierowców na dziś, z mapą. Domyślnie widzisz przystanki wszystkich kierowców, a filtr „Kierowca”
zawęża listę i mapę do jednej osoby.

**Jak wejść:** menu, grupa „Dzień”, „Trasy”.

![Widok Trasy: filtr Kierowca, lista Punkty Dostawy z przyciskami Rozpocznij i Nawiguj, obok mapa tras dnia](zrzuty/logistyka/trasy.png)

Przełącznik na górze zmienia widok między „Trasa” (punkty i mapa) i „Zwroty” (oddanie towaru z auta). „Na pace”
pokazuje, ile sztuk wieziesz na swoim aucie. Bez punktów na dziś: „Brak dostaw na dziś”.

### Sprawdź trasę jednego kierowcy

1. Rozwiń listę „Kierowca”. Domyślnie jest wybrane „Wszyscy kierowcy”.
2. Wybierz kierowcę (lista jest alfabetyczna). Lista „Punkty Dostawy” i mapa pokażą tylko jego przystanki.
3. Odczytaj w nagłówku „Punkty Dostawy”, ile punktów zostało do obsłużenia.
4. Wybierz „Wszyscy kierowcy”, żeby wrócić do wszystkich tras.

### Otwórz przystanek z trasy

1. Przy punkcie na liście „Punkty Dostawy” kliknij „Nawiguj”. Otworzy się Google Maps z trasą do punktu.
2. Kliknij „ROZPOCZNIJ”. Zobaczysz odbiorcę, numer zamówienia, adres i „Towar do wydania” z partiami. Jeśli w
   dostawie jest świeża partia, najpierw pojawi się okno „Produkt w fazie dojrzewania”: kliknij „Potwierdzam —
   kontynuuj” albo „Anuluj”.
3. Wydaj towar i poproś odbiorcę, żeby potwierdził dostawę w swoim widoku „Dostawy”.
4. Strzałką w lewym górnym rogu wróć do listy.

Przystanek nie ma przycisku potwierdzenia ani pola podpisu. Po potwierdzeniu przez odbiorcę punkt na liście
jest przekreślony, z napisem „Dostarczono o” i godziną.

### Korzystaj z mapy trasy

1. Odszukaj na mapie pinezki z numerami 1, 2, 3… w kolejności listy. Obsłużone punkty są wyszarzone.
2. Kliknij pinezkę: zobaczysz nazwę, adres, towar, „Szczegóły” i „Nawiguj”.

Punktu bez pinezki nie ma na mapie. Pod mapą widać wtedy „Bez lokalizacji na mapie:” z liczbą punktów, a „Nawiguj”
prowadzi po adresie. Pinezki ustawia administrator: błędną zgłoś jemu.

**Przejścia:** swoje przystanki z towarem na pace masz też w widoku [Auto](#logistyka-auto). Nowe punkty trafiają
na trasy z widoku [Kompletacja](#logistyka-kompletacja).

## Zwroty i puste {#logistyka-zwroty}

Tu oddajesz towar z auta do mroźni albo zgłaszasz stratę na aucie. Nagłówek widoku to „Zwroty / Straty”.

**Jak wejść:** menu, grupa „Ruchy”, „Zwroty i puste”. Na telefonie: „Więcej”, potem „Zwroty i puste”.

![Widok Zwroty i puste: karta partii, która jest na aucie](zrzuty/logistyka/zwroty.png)

### Zwróć towar z auta albo zgłoś stratę

1. Kliknij kartę partii, która jest na aucie.
2. Z listy wybierz „Zwrot do mroźni” albo „Strata”.
3. Wpisz ilość. Przy stracie opisz powód w polu „Powód straty (wymagany)”.
4. Kliknij „Zapisz zwrot” albo „Zapisz stratę”.
5. Pojawi się komunikat „Zwrot zapisany” albo „Strata zapisana”.

Gdy na aucie nic nie ma: „Brak towaru na aucie”. Odbiór pustych kuwet nie ma tu osobnego formularza: ile ich
zabrać, widzisz na kafelku punktu w widoku „Kompletacja”.

**Przejścia:** po zwrocie rośnie stan w widoku [Stan mroźni](#logistyka-mroznia), a maleje „Stan na pace” w widoku
[Auto](#logistyka-auto).

## Stan mroźni {#logistyka-mroznia}

Podgląd mroźni centralnej według smaku. Niczego tu nie zapisujesz.

**Jak wejść:** menu, grupa „Ruchy”, „Stan mroźni”. Na telefonie: „Więcej”, potem „Stan mroźni”.

![Widok Stan mroźni: tabela smaków z kolumnami Pełna, Resztka i Razem oraz oznaczeniem Dojrzewa](zrzuty/logistyka/mroznia.png)

### Sprawdź, czy wystarczy towaru

1. W polu „Szukaj smaku...” wpisz nazwę smaku.
2. Odczytaj kolumnę „Pełna”: zamówienia hurtowe ładujesz tylko z pełnych kuwet.
3. Sprawdź oznaczenie „DOJRZEWA”: smak ma partię młodszą niż 18 godzin.

**Przejścia:** gdy towaru wystarczy, wróć do widoku [Kompletacja](#logistyka-kompletacja) i załaduj zamówienie.

## Zmiany na żywo

Bez odświeżania strony, po kilku sekundach:

- nowe zamówienie klienta hurtowego pojawia się w kolumnie „Do przyjęcia”;
- zapisana inwentaryzacja punktu z brakami pojawia się jako kafelek „POS” w kolumnie „Do przyjęcia”;
- załadunek innej osoby przenosi kafelek do kolumny „W trasie” i dodaje przystanek w widoku „Trasy”;
- dostawa potwierdzona przez odbiorcę przenosi kafelek z kolumny „W trasie” do kolumny „Dostarczone”;
- nowe partie z Produkcji i ruchy Magazynu zmieniają „Stan mroźni” i dostępne ilości w kompletacji;
- pinezka ustawiona albo przesunięta przez administratora zmienia mapy w widokach „Auto”, „Trasy” i „Kompletacja”.

Lista kierowców w oknach „Załaduj na auto” i „Przypisz do kierowcy” oraz w filtrze „Kierowca” nie odświeża się
sama: nowego kierowcę zobaczysz po odświeżeniu strony.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Brak przypisanego pojazdu” | Nie masz auta w systemie, więc nie przypiszesz trasy zapotrzebowania punktu | Poproś administratora o przypisanie auta |
| „Brak wystarczającego stanu dla” (smak, ile brakuje) | W mroźni jest za mało pełnych kuwet tego smaku | Sprawdź „Stan mroźni” i uzgodnij z Produkcją |
| „Błąd przy akceptacji zamówienia” | Przyjęcie się nie udało | Spróbuj jeszcze raz |
| „Błąd przy aktualizacji statusu” | Oznaczenie spakowania się nie udało | Spróbuj jeszcze raz |
| „Wybierz kierowcę.” | W oknie „Załaduj na auto” nie wybrano kierowcy | Wybierz kierowcę z listy „Kierowca” |
| „Nie udało się załadować:” z powodem | Załadunek się nie udał, towar został w mroźni | Przeczytaj powód, np. „Kierowca nie ma przypisanego auta.” albo „Klient nie ma lokalizacji dostawy.”, i zgłoś go administratorowi; w innym razie spróbuj jeszcze raz |
| „Błąd przy przypisywaniu trasy:” z opisem | Przypisanie kierowcy się nie udało | Spróbuj jeszcze raz albo wybierz innego kierowcę |
| „Brak dostępnych smaków w mroźni” | W grupie kompletacji nie ma towaru | Uzgodnij z Produkcją |
| „Nieprawidłowa ilość” albo „Podaj powód straty” | Formularz zwrotu lub straty jest niepełny | Popraw ilość albo dopisz powód |
| „Czeka na potwierdzenie odbiorcy od” z liczbą dni | Odbiorca od co najmniej dwóch dób nie potwierdził dostawy | Zadzwoń do odbiorcy; gdy towar nie dotarł, zgłoś to administratorowi |
| „Brak lokalizacji na mapie” | Punkt trasy nie ma pinezki | „Nawiguj” prowadzi po adresie; zgłoś punkt administratorowi |
| Brak przycisku „Pokaż na mapie” | Odbiorca zamówienia nie ma pinezki | Zgłoś odbiorcę administratorowi |
