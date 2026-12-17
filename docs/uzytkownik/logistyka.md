# Instrukcja: Logistyka

Panel Logistyki służy osobie, która prowadzi zamówienia od przyjęcia do wyjazdu auta. Przyjmujesz zamówienia
klientów hurtowych i zapotrzebowania punktów, pakujesz je, ładujesz na auto i przydzielasz kierowcy. Możesz też
sam dostarczyć towar swoim autem. Kierowcy używają tego samego panelu i mają osobną instrukcję:
[Kierowca](kierowca.md).

Logowanie i zasady wspólne dla wszystkich ról są w [spisie treści](README.md).

## Menu

Po zalogowaniu otwiera się widok „Pulpit”.

| Grupa | Widok | Do czego |
|---|---|---|
| Dzień | [Pulpit](#logistyka-pulpit) | Liczby dnia: zamówienia, dostawy, towar na aucie |
| Dzień | [Kompletacja](#logistyka-kompletacja) | Tablica zamówień: przyjęcie, pakowanie, załadunek, kierowca |
| Dzień | [Auto](#logistyka-auto) | Twoje auto: stan na pace i dostawy na dziś z mapą |
| Dzień | [Trasy](#logistyka-trasy) | Twoja trasa na dziś: punkty dostaw, mapa, zwroty z auta |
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

Tablica wszystkich zamówień do obsługi: klientów hurtowych i punktów sprzedaży.

**Jak wejść:** menu, grupa „Dzień”, „Kompletacja” albo kafelek „Zamówienia B2B” na Pulpicie.

![Widok Kompletacja: tablica z kolumnami Do przyjęcia, Do spakowania, Do załadunku i W trasie](zrzuty/logistyka/kompletacja.png)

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
5. Pojawi się komunikat „Towar załadowany na auto” i okno „Przypisz do kierowcy”.
6. Z listy „Wybierz kierowcę...” wybierz kierowcę i kliknij „Przypisz”. Jeśli wieziesz sam, kliknij „Sam
   dostarczę”.
7. Pojawi się komunikat „Trasa przypisana do kierowcy”. Kafelek przechodzi do kolumny „W trasie” z napisem
   „Kierowca:” i liczbą pozycji, a klient widzi czwarty etap.

Przycisk „Załaduj” w kolumnie „Do spakowania” ładuje towar od razu, bez etapu pakowania.

Ważne: nie zamykaj okna „Przypisz do kierowcy” bez wyboru. Zamówienie hurtowe jest już wtedy załadowane, a w
kolumnie „W trasie” nie ma przycisku, żeby przypisać kierowcę później. Gdy to się zdarzy, zgłoś to
administratorowi.

### Obsłuż zapotrzebowanie punktu (główny przebieg)

Zapotrzebowanie powstaje samo, gdy kierownik punktu zapisze inwentaryzację z brakami.

1. W kolumnie „Do przyjęcia” na kafelku punktu kliknij „Przyjmij zamówienie”.
2. W kolumnie „Do spakowania” kliknij „Skompletuj”. Otworzy się okno „Kompletacja:” z nazwą punktu.
3. W grupach „Klasyki” i „Kategorie” przyciskiem plus dodaj sztuki konkretnych smaków (przy smaku widać, ile
   jest dostępne w mroźni). Licznik „Postęp kompletacji” pokazuje, ile sztuk z braku już przydzielono.
4. Kliknij „Załaduj na pojazd”. Pojawi się komunikat „Towar skompletowany i załadowany”.
5. Otworzy się okno „Przypisz do kierowcy”. Wybierz kierowcę i kliknij „Przypisz” albo kliknij „Sam dostarczę”.
6. Kafelek przechodzi do kolumny „W trasie”.

Nie musisz pokryć całego braku. Produktów suchych nie kompletujesz tutaj: okno pokazuje tylko, ile ich brakuje.
Jeśli zamkniesz okno bez wyboru kierowcy, kafelek punktu zostaje w kolumnie „Do załadunku” z przyciskiem „Przypisz
kierowcę”, który otwiera to samo okno.

Kafelek znika z kolumny „W trasie”, gdy kierowca potwierdzi dostawę (także nieudaną).

### Zobacz odbiorcę na mapie

1. Na kafelku zamówienia kliknij „Pokaż na mapie”. Rozwinie się mapka z pinezką, adresem i przyciskiem „Nawiguj”.
2. Kliknij „Pokaż na mapie” jeszcze raz, żeby zwinąć mapkę.

Dla klienta hurtowego mapka pokazuje jego najwcześniej założoną lokalizację, tę samą, do której trafi punkt trasy.
Gdy odbiorca nie ma pinezki, przypisanie kierowcy i tak się udaje, a kierowca nawiguje po adresie.

**Przejścia:** po „Sam dostarczę” punkt jest w widokach [Auto](#logistyka-auto) i [Trasy](#logistyka-trasy). Ilość
towaru przed kompletacją sprawdzisz w widoku [Stan mroźni](#logistyka-mroznia).

## Auto {#logistyka-auto}

Twoje auto: co wieziesz i dokąd. Widać tu tylko punkty przypisane tobie, np. po „Sam dostarczę”. Tylko tu
zapiszesz dostawę częściową z wpisanymi ilościami albo nieudaną.

**Jak wejść:** menu, grupa „Dzień”, „Auto” albo kafelek „Dostawy dziś” lub „Na aucie” na Pulpicie.

![Widok Auto: tabela Stan na pace i karta Dostawy na dziś z mapą](zrzuty/logistyka/auto.png)

„Stan na pace” pokazuje produkty i ilości (pusta paka: „Puste auto”). „Dostawy na dziś” pokazuje mapę i listę
punktów z liczbą oczekujących (bez dostaw: „Brak dostaw”).

### Potwierdź dostawę w widoku Auto

1. Kliknij punkt na liście „Dostawy na dziś”.
2. Poproś odbiorcę o podpis w polu „Podpis Klienta” („Wyczyść” kasuje podpis).
3. Gdy oddajesz cały towar, kliknij „Dostarczono w całości”. Pojawi się komunikat „Dostawa potwierdzona”.

### Zapisz dostawę częściową

1. Kliknij punkt na liście „Dostawy na dziś”, potem „Częściowa dostawa”.
2. Przy każdym smaku wpisz dostarczoną ilość.
3. Kliknij „Potwierdź”. Pojawi się komunikat „Częściowa dostawa zapisana”.

### Zapisz nieudaną dostawę

1. Kliknij punkt na liście „Dostawy na dziś”, potem „Nie dostarczono”.
2. Otworzy się okno „Oznaczyć dostawę jako niedostarczoną?”. Kliknij „Nie dostarczono” (albo „Anuluj”).
3. Pojawi się komunikat „Dostawa odrzucona”. Towar zostaje na aucie.

„← Powrót” wraca do listy bez zapisu.

**Przejścia:** towar, który został na aucie, oddasz w widoku [Zwroty i puste](#logistyka-zwroty). Te same punkty z
większą mapą są w widoku [Trasy](#logistyka-trasy).

## Trasy {#logistyka-trasy}

Twoja trasa na dziś, gdy sam rozwozisz towar.

**Jak wejść:** menu, grupa „Dzień”, „Trasy”.

![Widok Trasy: lista Punkty Dostawy z przyciskami Rozpocznij i Nawiguj, obok mapa trasy dnia](zrzuty/logistyka/trasy.png)

Przełącznik na górze zmienia widok między „Trasa” (punkty i mapa) i „Zwroty” (oddanie towaru z auta). „Na pace”
pokazuje, ile sztuk wieziesz. Bez punktów na dziś: „Brak dostaw na dziś”.

### Dostarcz towar z trasy

1. Przy punkcie na liście „Punkty Dostawy” kliknij „Nawiguj”. Otworzy się Google Maps z trasą do punktu.
2. Na miejscu kliknij „ROZPOCZNIJ”.
3. Sprawdź „Towar do wydania” i poproś o podpis w polu „Podpis Odbiorcy”.
4. Kliknij „POTWIERDŹ DOSTAWĘ”. Pojawi się komunikat „Dostawa potwierdzona!”.

### Korzystaj z mapy trasy

1. Odszukaj na mapie pinezki z numerami 1, 2, 3… w kolejności listy. Obsłużone punkty są wyszarzone.
2. Kliknij pinezkę: zobaczysz nazwę, adres, towar, „Szczegóły” i „Nawiguj”.

Punktu bez pinezki nie ma na mapie. Pod mapą widać wtedy „Bez lokalizacji na mapie:” z liczbą punktów, a „Nawiguj”
prowadzi po adresie. Pinezki ustawia administrator: błędną zgłoś jemu.

**Przejścia:** dostawę częściową albo nieudaną zapisz w widoku [Auto](#logistyka-auto). Nowe punkty trafiają na
trasę z widoku [Kompletacja](#logistyka-kompletacja).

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
- potwierdzona dostawa kierowcy usuwa kafelek z kolumny „W trasie”;
- nowe partie z Produkcji i ruchy Magazynu zmieniają „Stan mroźni” i dostępne ilości w kompletacji;
- pinezka ustawiona albo przesunięta przez administratora zmienia mapy w widokach „Auto”, „Trasy” i „Kompletacja”.

Lista kierowców w oknie „Przypisz do kierowcy” nie odświeża się sama: nowego kierowcę zobaczysz po odświeżeniu
strony.

## Typowe błędy i komunikaty

| Komunikat | Co znaczy | Co zrobić |
|---|---|---|
| „Brak przypisanego pojazdu” | Nie masz auta w systemie, więc nie możesz ładować | Poproś administratora o przypisanie auta |
| „Brak wystarczającego stanu dla” (smak, ile brakuje) | W mroźni jest za mało pełnych kuwet tego smaku | Sprawdź „Stan mroźni” i uzgodnij z Produkcją |
| „Błąd przy akceptacji zamówienia” | Przyjęcie się nie udało | Spróbuj jeszcze raz |
| „Błąd przy aktualizacji statusu” | Oznaczenie spakowania się nie udało | Spróbuj jeszcze raz |
| „Błąd przy załadunku” | Załadunek się nie udał | Sprawdź stan mroźni i spróbuj jeszcze raz |
| „Błąd przy przypisywaniu trasy:” z opisem | Przypisanie kierowcy się nie udało | Spróbuj jeszcze raz albo wybierz innego kierowcę |
| „Brak dostępnych smaków w mroźni” | W grupie kompletacji nie ma towaru | Uzgodnij z Produkcją |
| „Nieprawidłowa ilość” albo „Podaj powód straty” | Formularz zwrotu lub straty jest niepełny | Popraw ilość albo dopisz powód |
| „Błąd przy potwierdzeniu” | Zapis dostawy w widoku „Auto” się nie udał | Spróbuj jeszcze raz |
| „Brak lokalizacji na mapie” | Punkt trasy nie ma pinezki | „Nawiguj” prowadzi po adresie; zgłoś punkt administratorowi |
| Brak przycisku „Pokaż na mapie” | Odbiorca zamówienia nie ma pinezki | Zgłoś odbiorcę administratorowi |
