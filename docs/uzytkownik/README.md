# Instrukcja użytkownika LODOWATO

Każda rola ma własną instrukcję: rozdział na każdy widok z menu, ze zrzutem ekranu, krokami i przejściami do
innych widoków. Tę samą treść pokazuje aplikacja w pozycji „Instrukcja” na końcu menu. Zrzuty powstały na danych
przykładowych (imiona i nazwy są testowe). Adresy e-mail i nazwa zalogowanego konta są zasłonięte.

## Spis treści

| Rola (tak pisze aplikacja w nagłówku) | Kto to jest | Instrukcja |
|---|---|---|
| ADMINISTRATOR | Zarządza kontami, katalogiem i ustawieniami, widzi wszystko (rolę może mieć kilka osób) | [Administrator](administrator.md) |
| PRODUKCJA | Wytwarza lody i rejestruje partie | [Produkcja](produkcja.md) |
| MAGAZYN | Pilnuje mroźni centralnej | [Magazyn](magazyn.md) |
| LOGISTYKA | Przyjmuje, pakuje i ładuje zamówienia na auto wybranego kierowcy | [Logistyka](logistyka.md) |
| KIEROWCA | Rozwozi towar; w panelu Logistyki ma te same uprawnienia co logistyk | [Kierowca](kierowca.md) |
| PUNKT SPRZEDAŻY | Kierownik lodziarni: inwentaryzacja i potwierdzanie dostaw | [Punkt sprzedaży](punkt-sprzedazy.md) |
| KLIENT B2B | Klient hurtowy: zamówienia i potwierdzanie dostaw | [Klient B2B](klient-b2b.md) |

Dalej w tym pliku: [Logowanie](#logowanie), [Menu i nawigacja](#menu-i-nawigacja),
[Główny przebieg: od partii do punktu](#główny-przebieg-od-partii-do-punktu),
[Zmiany na żywo](#zmiany-na-żywo), [Co zrobić przy błędzie](#co-zrobić-przy-błędzie).

## Logowanie

1. Otwórz adres aplikacji w przeglądarce. Zobaczysz ekran „LODOWATO” z napisem „System operacyjny
   produkcji lodów”.
2. Wpisz swój adres w polu „Adres Email” i hasło w polu „Hasło” (ikona oka pokazuje hasło).
3. Kliknij „ZALOGUJ SIĘ”.
4. Aplikacja otworzy pierwszy widok twojej roli. W nagłówku widzisz „LODOWATO”, nazwę roli, swoje imię
   i przycisk „Wyloguj”.

Hasło dostajesz od administratora. Nie zapisuj go w widocznym miejscu i nie przekazuj innym.

### Nowe konto

1. Na ekranie logowania kliknij „Zarejestruj się”.
2. Wypełnij „Imię i Nazwisko”, „Adres Email”, „Hasło” i „Powtórz Hasło” (hasło co najmniej 6 znaków).
3. Kliknij „ZAREJESTRUJ SIĘ”, a potem potwierdź konto linkiem z wiadomości e-mail. Po kliknięciu linku
   zobaczysz „Twoje konto zostało aktywowane, możesz się zalogować.” i przycisk „PRZEJDŹ DO
   LOGOWANIA”.
4. Po pierwszym zalogowaniu zobaczysz „Oczekiwanie na nadanie roli”. Administrator musi nadać ci
   rolę. Kliknij „SPRAWDŹ STATUS”, żeby sprawdzić, czy rola już jest; aplikacja przeniesie cię wtedy do
   twojego panelu.

### Nie pamiętasz hasła

1. Na ekranie logowania kliknij „Zapomniałeś hasła?”.
2. Wpisz swój adres i kliknij „WYŚLIJ LINK”.
3. Zobaczysz „Link do resetowania hasła został wysłany na podany adres email.” Postępuj według
   wiadomości. Możesz też poprosić administratora o nowe hasło.

### Komunikaty przy logowaniu

| Komunikat | Co zrobić |
|---|---|
| „Nieprawidłowy email lub hasło” | Sprawdź adres i hasło (wielkie litery) |
| „Email nie został potwierdzony” | Kliknij link z wiadomości aktywacyjnej |
| „Nie udało się załadować profilu użytkownika” | Odśwież stronę i zaloguj się ponownie |
| „Wystąpił błąd podczas logowania” | Spróbuj za chwilę; gdy się powtarza, zgłoś administratorowi |
| „Brak dostępnych widoków. Skontaktuj się z administratorem.” | Twoja rola nie ma żadnego widoku; administrator musi go włączyć |

## Menu i nawigacja

Każda rola ma swój panel z menu. Są dwa rodzaje paneli:

- **Panele biurowe** (Administrator, Produkcja, Magazyn, Logistyka, Kierowca): na szerokim
  ekranie menu z grupami jest stale po lewej stronie, na mniejszym otwierasz je przyciskiem „Menu”. W
  Logistyce i u Kierowcy na telefonie zamiast przycisku jest pasek na dole ekranu: cztery pierwsze
  widoki i „Więcej” z pozostałymi.
- **Panele dotykowe** (Punkt sprzedaży, Klient B2B): na telefonie pasek na dole ekranu, na tablecie
  pionowy pasek z boku. W Punkcie sprzedaży cztery pierwsze pozycje są na pasku, a reszta pod
  przyciskiem „Więcej”. Klient B2B ma wszystkie sześć pozycji na pasku, bez „Więcej”.

Liczba przy pozycji menu pokazuje, ile spraw czeka w tym widoku.

### Instrukcja w aplikacji

1. Otwórz „Instrukcja” na końcu menu (na pasku telefonu w Logistyce, u Kierowcy i w Punkcie sprzedaży:
   „Więcej”, potem „Instrukcja”; Klient B2B ma „Instrukcję” na pasku).
2. W spisie rozdziałów kliknij nazwę widoku, żeby przejść do jego opisu.

Widzisz instrukcję swojej roli. Administrator ma nad nią przełącznik „Pokaż instrukcję roli”, który
pokazuje instrukcję każdej innej roli. „Instrukcja” jest zawsze dostępna, niezależnie od uprawnień.

Każdy widok ma własny adres. Możesz go zapisać w zakładkach przeglądarki, a przyciski „Wstecz” i
„Dalej” przeglądarki przełączają widoki. Administrator decyduje w widoku „Uprawnienia”, które widoki widzi
każda rola; wyłączony widok znika z menu.

### Administrator w innych panelach

Menu pokazuje tylko widoki panelu, w którym jesteś. Administrator może wejść do panelu innej
roli, dopisując do adresu aplikacji końcówkę panelu:

| Panel | Końcówka adresu |
|---|---|
| Administrator | /admin |
| Produkcja | /production |
| Magazyn | /warehouse |
| Logistyka i Kierowca | /logistics |
| Punkt sprzedaży | /pos |
| Klient B2B | /b2b |

## Główny przebieg: od partii do punktu

Tak towar przechodzi przez aplikację. Każdy krok opisuje instrukcja roli w części oznaczonej jako główny przebieg.

1. **Produkcja** rejestruje partię lodów w „Zasileniu” („Zapisz i zamknij”). Partia trafia do mroźni.
2. **Klient B2B** zamawia w „Katalogu” smaki z datą dostawy („ZŁÓŻ ZAMÓWIENIE”).
3. **Punkt sprzedaży** robi poranną inwentaryzację („Zapisz inwentaryzację”). Z braków powstaje
   zapotrzebowanie dla Logistyki.
4. **Logistyka** (albo **Kierowca**) w „Kompletacji” przyjmuje oba zamówienia („Przyjmij zamówienie”) i
   pakuje je („Spakowane”, „Skompletuj”). Zamówienie hurtowe ładuje na auto w oknie „Załaduj na auto” z
   wyborem kierowcy („Załaduj”), a zapotrzebowanie punktu „Załaduj na pojazd” i „Przypisz”.
5. **Kierowca** w „Trasach” dojeżdża do kolejnych punktów („Nawiguj”, „ROZPOCZNIJ”) i wydaje towar. Nie
   potwierdza dostawy.
6. **Punkt sprzedaży** i **Klient B2B** potwierdzają dostawę w „Dostawach”, w sekcji „W drodze”
   („Potwierdzam dostawę”, potem „Tak, potwierdzam”). Dopiero wtedy towar trafia na ich stan.
7. **Magazyn** widzi spadek stanu mroźni, a **Administrator** widzi wszystkie zmiany w liczbach: Pulpit,
   Mroźnia, Stan globalny, Stan POS.

## Zmiany na żywo

Gdy ktoś zapisze zmianę w jednym panelu, inne otwarte panele pokazują ją zwykle po kilku sekundach,
bez przeładowania strony i bez klikania.

| Kto coś robi | Gdzie widać to od razu |
|---|---|
| Produkcja rejestruje partię | Magazyn (Stan magazynu), Logistyka (Stan mroźni), Administrator (Mroźnia, Stan globalny, Pulpit), katalog klienta hurtowego |
| Klient hurtowy składa zamówienie | Logistyka (Kompletacja), Administrator (Zamówienia B2B, Pulpit), dostępność w katalogu |
| Kierownik punktu zapisuje inwentaryzację z brakiem | Logistyka (Kompletacja), Administrator (Zamówienia POS, Stan POS) |
| Logistyka albo kierowca przyjmuje, pakuje i ładuje zamówienie na auto | Klient hurtowy (etapy zamówienia), punkt i klient hurtowy (Dostawy, sekcja „W drodze”), Kierowca (punkty trasy), Kompletacja (kolumna „W trasie”), Magazyn (stan mroźni) |
| Punkt albo klient potwierdza dostawę | Stan punktu, Kompletacja (kafelek przechodzi z „W trasie” do „Dostarczone”), Trasy (punkt obsłużony), Stan POS i liczby Administratora |

Dobrze wiedzieć:

- Aplikacja nie pokazuje przy tym komunikatów ani nie wydaje dźwięków: zmieniają się tylko listy i
  liczby.
- Wpisywane dane nie znikają przy odświeżeniu: koszyk klienta, inwentaryzacja punktu i edycja
  zamówienia zostają takie, jak je wpisano.
- Gdy połączenie na żywo się zerwie, panel sam odświeża dane co 30 sekund, a po powrocie połączenia od
  razu.
- Na żywo nie odświeżają się: Uprawnienia, Dziennik, Korekty, Użytkownicy, konfiguracja punktów i
  listy wyboru w formularzach (np. kierowcy, odbiorcy). Tam zmiany innych osób widać po odświeżeniu
  strony.

## Co zrobić przy błędzie

1. **Przeczytaj komunikat.** Pojawia się na krótko na ekranie albo pod polem. Każda instrukcja roli ma tabelę
   typowych błędów i komunikatów z wyjaśnieniem.
2. **Sprawdź internet.** Pomarańczowy pasek „Tryb offline — dane mogą być nieaktualne” znaczy, że
   urządzenie straciło połączenie. Poczekaj na zielony pasek „Połączenie przywrócone” i dopiero wtedy
   zapisuj.
3. **Spróbuj jeszcze raz.** Wiele błędów (np. „Błąd przy zapisie” albo komunikaty zaczynające się od „Błąd podczas”) mija po ponownym
   kliknięciu.
4. **Odśwież stronę** (klawisz F5 albo przeciągnięcie ekranu w dół na telefonie), gdy ekran jest pusty,
   dane wyglądają na stare albo widzisz „Nie udało się wczytać danych.”.
5. **Zgłoś problem administratorowi**, gdy błąd się powtarza. Napisz: twoja rola, nazwa widoku, co
   kliknięto, treść komunikatu i godzina. Nie wysyłaj hasła.

Inne ekrany, które możesz zobaczyć:

| Ekran | Co znaczy | Co zrobić |
|---|---|---|
| „Oczekiwanie na nadanie roli” | Konto nie ma jeszcze roli | Poczekaj na administratora, potem „SPRAWDŹ STATUS” |
| „Brak dostępnych widoków. Skontaktuj się z administratorem.” | Rola nie ma żadnego włączonego widoku | Zgłoś administratorowi; po zmianie ekran sam przeniesie cię do panelu |
| „Brak przypisanej lokalizacji” | Kierownik punktu nie ma przypisanego punktu | Zgłoś administratorowi |
| „404” i „Oops! Page not found” | Zły adres strony | Kliknij „Return to Home” |
