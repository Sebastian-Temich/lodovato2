Przeprowadź kompleksowy test funkcjonalny całej aplikacji do zarządzania produkcją lodów, mroźnią centralną, zamówieniami B2B, POS, logistyką i magazynem suchym.

Twoim zadaniem nie jest budowa nowych funkcji, tylko przetestowanie istniejącego flow aplikacji end-to-end i przygotowanie raportu błędów.

Na końcu utwórz plik:

/docs/test/test_funkcjonalny.md

W tym pliku opisz dla kazdego scenariusza testowego oraz na samym koncu łącznie:

problemy,
nieprawidłowości,
niespójności,
błędy działania,
brakujące elementy w flow,
błędne statusy,
problemy z UX,
problemy z logiką systemową.

STRUKTURA PLIKU test_funkcjonalny.md

1. Summary

2. Critical Bugs

3. High Priority Bugs

4. Medium Bugs

5. Low Bugs

6. Missing Features

7. Logic Conflicts

8. UX Issues

9. Passed Scenarios


Przy logowaniu do ról skorzystaj z pliku /docs/test/test_users.md 

1. CEL TESTU

Zweryfikuj cały proces działania aplikacji w praktyce, z perspektywy wszystkich głównych ról:

ADMIN
PRODUCTION
POS_MANAGER
B2B_CLIENT
LOGISTICS

Przetestuj aplikację tak, jakby miała zostać wdrożona produkcyjnie.

Nie zakładaj, że flow jest poprawny.
Masz znaleźć miejsca, w których aplikacja:

nie działa,
działa niezgodnie z logiką biznesową,
ma niespójne dane,
ma błędne przejścia statusów,
nie zachowuje integralności stanów magazynowych,
jest nieintuicyjna dla użytkownika.

2. ZAŁOŻENIA BIZNESOWE, KTÓRE MUSZĄ BYĆ SPEŁNIONE

Podczas testu sprawdź zgodność aplikacji z poniższą logiką:

Mroźnia centralna
jest jedynym źródłem prawdy dla lodów,
przechowuje dwa typy stanów:
FULL
LEFTOVER
Produkcja
zasila mroźnię,
wpisuje:
smak
typ partii
ilość kuwet
wagę netto
może dodawać nowe smaki

B2B
widzi tylko produkty dostępne dla B2B,
widzi tylko FULL,
po złożeniu zamówienia:
system tworzy zamówienie,
status = SUBMITTED,
tworzy się rezerwacja,
Reserved_qty rośnie,
Available_qty maleje

Admin
nie musi akceptować zamówienia B2B,
może:
anulować zamówienie,
edytować zamówienie,
anulowanie zamówienia musi zwolnić rezerwację

POS
nie zamawia ręcznie smaków,
robi inwentaryzację,
widzi:
witrynę
szafę / mroźnię punktową, jeśli istnieje
system automatycznie liczy braki:
dla lodów po klasykach i kategoriach
dla suchych po stanach optymalnych

Logistyka
widzi:
zamówienia B2B do realizacji
zapotrzebowania POS
braki magazynu suchego
kompletuje:
B2B → tylko FULL
POS → FULL i LEFTOVER
ładuje towar na auto
realizuje dostawy
obsługuje zwroty i straty

Transport
auto jest lokalizacją magazynową
Ledger
każda operacja musi być zapisana
nie może być ujemnych stanów

3. ZAKRES TESTU

Przetestuj cały system end-to-end, obejmując poniższe scenariusze.

4. SCENARIUSZE TESTOWE

SCENARIUSZ 1 — Produkcja zasila mroźnię
Zaloguj się jako PRODUCTION
Dodaj nowe zasilenie:
istniejący smak
typ FULL
ilość
waga
Sprawdź czy:
stan mroźni wzrósł
wpis pojawił się w ledgerze

Powtórz dla:

LEFTOVER

Sprawdź:

czy FULL i LEFTOVER są rozdzielone
czy dane są zapisane poprawnie
czy nie można zapisać pustego formularza

SCENARIUSZ 2 — Produkcja dodaje nowy smak
Dodaj nowy smak
Sprawdź czy:
pojawia się w bazie produktów
można go użyć przy zasileniu
nie pojawia się automatycznie w B2B, jeśli admin go nie wystawi

SCENARIUSZ 3 — Admin ustawia dostępność B2B
Zaloguj się jako ADMIN
Otwórz widok mroźni
Ustaw dla wybranego smaku:
B2B_enabled = true
B2B_visible_qty
Sprawdź czy:
nie można ustawić B2B_visible_qty > Total_FULL
LEFTOVER nie może być wystawiony do B2B
Available wylicza się poprawnie

SCENARIUSZ 4 — Klient B2B składa zamówienie
Zaloguj się jako B2B_CLIENT
Otwórz ofertę
Dodaj zamówienie
Złóż zamówienie

Sprawdź czy:

powstaje status SUBMITTED
tworzy się rezerwacja
Reserved_qty rośnie
Available_qty maleje
klient widzi tylko FULL
klient nie widzi LEFTOVER

SCENARIUSZ 5 — Anulowanie zamówienia B2B przez admina
Zaloguj się jako ADMIN
Otwórz zamówienie B2B
Anuluj zamówienie

Sprawdź czy:

status zmienia się na CANCELLED
rezerwacja zostaje zwolniona
Reserved_qty maleje
Available_qty wraca
zamówienie nie trafia dalej do logistyki

SCENARIUSZ 6 — Edycja zamówienia B2B
Złóż nowe zamówienie B2B
Zaloguj się jako ADMIN
Edytuj ilości

Sprawdź czy:

rezerwacja przelicza się poprawnie
dostępność aktualizuje się poprawnie
nie można ustawić ilości ponad dostępną pulę

SCENARIUSZ 7 — Inwentaryzacja POS
Zaloguj się jako POS_MANAGER
Otwórz punkt
Sprawdź czy widać:
witrynę
szafę / mroźnię punktową, jeśli skonfigurowana
Wpisz stany faktyczne
Zapisz inwentaryzację

Sprawdź czy:

inwentaryzacja zapisuje się poprawnie
system generuje braki lodów
system generuje braki suchych
braki lodów liczone są po:
klasykach
kategoriach
POS nie wybiera ręcznie smaków do zamówienia

SCENARIUSZ 8 — Konfiguracja POS przez ADMIN
Zaloguj się jako ADMIN
Skonfiguruj punkt POS:
has_display_case
has_pos_freezer
stany optymalne klasyków
stany optymalne kategorii
stany optymalne suchych
Zaloguj się jako POS_MANAGER
Sprawdź czy konfiguracja działa poprawnie w widoku POS

SCENARIUSZ 9 — Logistyka widzi zadania
Zaloguj się jako LOGISTICS
Otwórz dashboard logistyki

Sprawdź czy widzi:

aktywne zamówienia B2B do realizacji
zapotrzebowania POS
braki magazynu suchego
stan auta
stan mroźni

SCENARIUSZ 10 — Kompletacja B2B
Otwórz zamówienie B2B w logistyce
Skompletuj zamówienie

Sprawdź czy:

logistyka może kompletować tylko FULL dla B2B
LEFTOVER nie da się wydać do B2B
status zmienia się poprawnie
ledger zapisuje operację

SCENARIUSZ 11 — Kompletacja POS
Otwórz zapotrzebowanie POS
Skompletuj zamówienie

Sprawdź czy:

POS może dostać FULL
POS może dostać LEFTOVER
status zmienia się poprawnie
ledger zapisuje operację

SCENARIUSZ 12 — Załadunek na auto
Załaduj zamówienie B2B lub POS na auto

Sprawdź czy:

FREEZER maleje
VEHICLE rośnie
operacja zapisuje się w ledgerze
nie można załadować więcej niż jest na stanie

SCENARIUSZ 13 — Dostawa
Zaloguj się jako LOGISTICS
Otwórz aktywną dostawę
Zrealizuj dostawę pełną

Sprawdź czy:

VEHICLE maleje
POS / B2B rośnie
status przechodzi na DELIVERED
ledger zapisuje dostawę

SCENARIUSZ 14 — Dostawa częściowa
Zrealizuj częściową dostawę

Sprawdź czy:

status = PARTIAL
dostarczona część schodzi z auta
niedostarczona część zostaje na aucie
dane nie są niespójne

SCENARIUSZ 15 — Zwrot
Zarejestruj zwrot

Sprawdź czy:

można zwrócić do:
FREEZER_FULL
FREEZER_LEFTOVER
DRY_WAREHOUSE
można oznaczyć WASTE
ledger zapisuje operację

SCENARIUSZ 16 — Integralność ledgeru

Sprawdź czy każda operacja jest zapisana:

produkcja
rezerwacja
anulowanie rezerwacji
dispatch
delivery
return
waste
adjustment

SCENARIUSZ 17 — Brak ujemnych stanów

Spróbuj doprowadzić do sytuacji skrajnych:

zamówić za dużo w B2B
załadować za dużo na auto
dostarczyć więcej niż jest na aucie
skompletować więcej niż jest w mroźni

Sprawdź czy system blokuje takie operacje.

SCENARIUSZ 18 — Test spójności ról
Sprawdź czy:

POS nie widzi danych B2B
B2B nie widzi mroźni
Produkcja nie widzi zarządzania B2B
Logistyka nie może zmieniać dostępności B2B
Admin widzi wszystko

SCENARIUSZ 19 — Test UX

Sprawdź czy widoki są sensowne dla ról:

POS: prosty, mobilny, nieprzeładowany
Logistyka: szybki, zadaniowy
Admin: tabelaryczny, analityczny
Produkcja: prosty formularz zasilenia
B2B: prosty katalog i statusy

Zgłoś wszelkie:

nieintuicyjne elementy
zbyt skomplikowane flow
brakujące informacje
zbędne pola

SCENARIUSZ 20 — Test końcowy end-to-end

Zasymuluj pełen dzień działania systemu:

Produkcja zasila mroźnię
Admin wystawia część FULL do B2B
B2B składa zamówienie
POS robi inwentaryzację
System generuje braki POS
Logistyka kompletuje B2B i POS
Logistyka ładuje auto
Kierowca realizuje dostawy
Powstaje częściowa dostawa lub zwrot
Zweryfikuj końcowe stany wszystkich lokalizacji

Sprawdź czy cały system pozostaje spójny.

5. WYMAGANY RAPORT KOŃCOWY

Po zakończeniu testów utwórz plik:

test_funkcjonalny.md

Plik ma zawierać następującą strukturę:

test_funkcjonalny.md — struktura
1. Podsumowanie testu
co zostało przetestowane
czy flow działa całościowo
ogólna ocena systemu
2. Wykryte błędy krytyczne
błędy blokujące działanie
błędy powodujące niespójność danych
błędy magazynowe
błędy statusów
3. Wykryte błędy średnie
problemy logiczne
niespójności UI
brakujące walidacje
4. Wykryte błędy niskiego priorytetu
drobne problemy UX
niedopasowania tekstów
nieczytelne elementy
5. Brakujące elementy
brakujące statusy
brakujące kroki
brakujące walidacje
brakujące widoki
6. Niespójności biznesowe
miejsca, gdzie aplikacja działa inaczej niż ustalony flow
7. Rekomendacje
co poprawić najpierw
co uprościć
co dopracować przed wdrożeniem
8. Lista scenariuszy, które przeszły poprawnie
wypisz testy zakończone sukcesem
6. FORMAT ODPOWIEDZI

Po testach:

utwórz plik test_funkcjonalny.md
podsumuj w krótkiej odpowiedzi:
czy test zakończył się sukcesem
ile problemów wykryto
które problemy są najpoważniejsze
7. WAŻNE ZASADY

Nie pomijaj testów tylko dlatego, że flow “wydaje się poprawny”.

Zakładaj, że aplikacja może mieć:

luki logiczne,
błędne przejścia statusów,
niespójności stanów,
problemy z rolami,
problemy z UX.

Twoim zadaniem jest znaleźć te problemy i opisać je rzetelnie.

Każdy błąd MUSI być zapisany w formacie:
    BUG_ID: [unikalny identyfikator]
    SEVERITY: [CRITICAL | HIGH | MEDIUM | LOW]
    MODULE: [PRODUCTION | ADMIN | B2B | POS | LOGISTICS | SYSTEM]

    DESCRIPTION:
    [opis problemu]

    EXPECTED:
    [co powinno się wydarzyć]

    ACTUAL:
    [co się faktycznie wydarzyło]

    STEPS TO REPRODUCE:
    1. ...
    2. ...
    3. ...

    IMPACT:
    [jaki jest wpływ na system / biznes]

SKALA BŁĘDÓW

    CRITICAL:

    blokuje działanie systemu

    powoduje niespójność stanów magazynowych

    powoduje utratę danych

    HIGH:

    ważna funkcja nie działa poprawnie

    błędna logika biznesowa

    MEDIUM:

    częściowo błędne działanie

    brak walidacji

    LOW:

    UX

    kosmetyka