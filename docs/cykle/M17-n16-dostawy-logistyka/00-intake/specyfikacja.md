# Specyfikacja: N16 Dostawy i wspólny panel logistyki

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-17T23:09Z.

## Cel i kontekst

Właściciel przetestował aplikację lokalnie po N15 (stan obecny: specyfikacje i karty w
`docs/cykle/*/00-intake/`, przepływ dostaw z N6 i N7, design v2 i matryca widoków z N12, ostatni cykl
`docs/cykle/M16-n15-dokumentacja/`). Wynik testu:

1. przyciski ucinają tekst i źle się skalują, a karta punktu na tablicy pokazuje identyfikator zamiast
   nazwy;
2. kierowca ma widzieć i robić to samo co logistyk, a tablica potrzebuje kolumny „Dostarczone”;
3. dostawa do klienta B2B nie działa: potwierdzenie u logistyka daje błąd, klient nie może potwierdzić
   dostawy i nie widzi zamówienia w „Dostawach”.

Przyczyny punktu 3 w kodzie (przegląd 2026-12-18): „Załaduj” ustawia zamówienie „W trasie” bez punktu
dostawy, gdy okno wyboru kierowcy zostanie zamknięte; karta „W trasie” nie ma akcji; potwierdzenie u
logistyka działa tylko dla przypisanej osoby, jej auta i dzisiejszej daty, a błąd jest ukrywany;
„Dostawy” klienta pokazują tylko dostawy już potwierdzone przez dostarczającego.

Rezultat: dostawę kończy jednym przyciskiem odbiorca (decyzja właściciela), kierowca obsługuje
zamówienia jak logistyk, tablica pokazuje dostarczone z ostatniego tygodnia, a przyciski są czytelne na
każdym ekranie. To ostatnie poprawki przed produkcją robioną razem z właścicielem.

## Użytkownicy

| Grupa | Potrzeba | Uprawnienia |
|---|---|---|
| Klient B2B | Widzieć zamówienie w drodze i potwierdzić dostawę | Potwierdza dostawy swoich zamówień (każde konto klienta) |
| Punkt sprzedaży (kierownik i konta przypisane do punktu) | Jak klient B2B, dla dostaw do punktu | Potwierdza dostawy do swojego punktu |
| Logistyk | Tablica z dostarczonymi, załadunek z kierowcą, sygnał braku potwierdzenia | Wszystkie widoki i czynności logistyki, bez potwierdzania dostaw |
| Kierowca | To samo co logistyk | Jak logistyk (W-86) |
| Administrator, prezes | Jak dziś; matryca widoków dalej działa | Bez potwierdzania dostaw za odbiorcę |
| Wszystkie role | Czytelne przyciski | Bez zmian |

## Zakres

W zakresie:

- W-85: potwierdzenie dostawy wyłącznie przez odbiorcę, „Załaduj” zawsze z kierowcą, „Dostawy”
  odbiorcy z zamówieniami w drodze i historią, bez podpisu, naprawa utkniętych zamówień;
- W-86: kierowca z pełnym panelem i czynnościami logistyka;
- W-87: kolumna „Dostarczone” (7 dni) i oznaczenie braku potwierdzenia od 2 dni;
- W-88: przyciski bez uciętego tekstu w całej aplikacji, nazwa produktu zamiast identyfikatora;
- aktualizacja instrukcji ról i zrzutów (`docs/uzytkownik/`, workflow zrzutów z N15) oraz dokumentacji
  technicznej o zmienione przepływy;
- odnośniki wiersza N15 w `docs/techniczna/README.md` po przeniesieniu do archiwum cyklu (zrobione w PR specyfikacji #217, bez zadania w planie).

Poza zakresem:

- potwierdzanie części dostawy, podpis, zdjęcie i kod odbioru, powiadomienia e-mail i SMS;
- łączenie ról kierowcy i logistyka w jedną rolę, łączenie widoków „Auto” i „Trasy”;
- trwałe usuwanie danych po tygodniu;
- zmiana designu przycisków (kolory, kształty);
- odłożone do akceptacji klienta (decyzja właściciela 2026-12-14): kilku pracowników punktu poza
  liderem, dodawanie widoków do ról;
- produkcja, staging, publikacja w Lovable.

## Wymagania

### W-85: Potwierdzenie dostawy przez odbiorcę (musi)

Jako klient B2B albo punkt sprzedaży chcę w zamówieniu w drodze kliknąć „Potwierdzam dostawę”, aby
zakończyć dostawę bez czynności kierowcy i logistyka.

- Given zamówienie B2B „W trasie”, when klient B2B otwiera „Dostawy”, then widzi je jako „W drodze” z
  przyciskiem „Potwierdzam dostawę”.
- Given zamówienie w drodze, when odbiorca potwierdza dostawę, then zamówienie jest dostarczone, a towar
  przechodzi w systemie z auta do odbiorcy.
- Given dostawa w trasie, when kierowca, logistyk albo konto innego odbiorcy próbuje ją potwierdzić,
  then system odmawia.
- Given zamówienie do załadunku, when logistyk klika „Załaduj” bez wyboru kierowcy, then nie może
  zatwierdzić.

### W-86: Kierowca z pełnym panelem logistyki (musi)

Jako kierowca chcę widzieć i robić w panelu to samo co logistyk, łącznie z tablicą zamówień, aby
obsłużyć zamówienie od przyjęcia do wyjazdu.

- Given domyślna matryca widoków, when kierowca i logistyk otwierają menu, then mają te same pozycje.
- Given kierowca na tablicy, when przyjmuje, pakuje i ładuje zamówienie, then zamówienie przechodzi do
  „W trasie” tak samo jak u logistyka.
- Given administrator wyłącza kierowcy widok w „Uprawnieniach”, when kierowca otwiera menu, then
  pozycji nie ma.
- Given trasy dwóch kierowców, zwrot i towar w mroźni, when kierowca odczytuje cudzą trasę, przyjmuje
  zwrot i wydaje towar z mroźni, then wszystko udaje się jak logistykowi, a innym rolom bez uprawnień
  logistyki system odmawia.

### W-87: Kolumna „Dostarczone” (musi)

Jako logistyk albo kierowca chcę widzieć na tablicy dostawy potwierdzone w ostatnim tygodniu i te, które
długo czekają na potwierdzenie, aby wiedzieć, co dojechało i do kogo zadzwonić.

- Given dostawa potwierdzona wczoraj, when logistyk otwiera tablicę, then karta jest w „Dostarczone”.
- Given dostawa potwierdzona 8 dni temu, when logistyk otwiera tablicę, then karty nie ma, a dane są w
  bazie.
- Given karta „W trasie” bez potwierdzenia od 3 dni, when logistyk otwiera tablicę, then karta ma
  oznaczenie „Czeka na potwierdzenie odbiorcy od 3 dni”.

### W-88: Czytelne przyciski i nazwy na kartach (musi)

Jako użytkownik dowolnej roli chcę widzieć cały napis każdego przycisku i nazwy zamiast identyfikatorów,
aby wiedzieć, co kliknę.

- Given dowolny widok dowolnej roli, when otwarty na 390, 900 i 1280 px, then żaden przycisk nie ucina
  tekstu.
- Given zapotrzebowanie punktu z brakiem produktu suchego, when logistyk otwiera tablicę, then widzi
  nazwę produktu, a nie identyfikator.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-85 | `funkcje/W-85.md` | pelna (uprawnienia, ruch towaru, kilka kroków) | „Dostawy” B2B i punktu, kanban logistyki (design v2, N12); okno potwierdzenia i sekcja „Historia”: brak w designie, Z1 |
| W-86 | `funkcje/W-86.md` | pelna (uprawnienia) | Panel logistyki designu v2 bez nowych ekranów |
| W-87 | `funkcje/W-87.md` | skrocona | Kanban logistyki designu v2; kolor kolumny: brak w designie, Z7 |
| W-88 | `funkcje/W-88.md` | skrocona | Przyciski designu v2; zrzuty właściciela w `zrodlo.md` |

## Lista startowa

Rzeczy zewnętrzne od właściciela: `docs/00-intake/lista-startowa.md`. N16 nie potrzebuje nowych kont,
kluczy ani materiałów (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Web (przejęta SPA z Lovable, backend Supabase), bez zmian.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | Vitest (komponenty dostaw, kanbanu, przycisków), pgTAP (potwierdzenie przez odbiorcę, uprawnienia kierowcy, testy negatywne ról), Playwright 1.61.1 chromium + webkit (przepływ B2B i POS, przyciski na trzech szerokościach), test łańcucha `lancuch` do aktualizacji o nowy przepływ |
| Dodatkowe punkty DoD | Testy uprawnień pozytywne i negatywne dla każdej roli; migracje zgodne wstecz; zrzuty instrukcji odświeżone w CI |
| Ograniczenia runnera | Przeglądarki nie startują w sandboxie: E2E i zrzuty tylko w CI |
| Kroki ręczne właściciela | Brak; odbiór kamieni i test lokalny |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Kontrakt bez zmian: nowa operacja w bazie (RPC z kontrolą wywołującego) i migracje SQL, zmiany w istniejących komponentach React, bez nowych zależności | Ten sam wzór co N4, N6, N7 i N13; przepływ dostaw już jest w bazie |
| Alternatywa | Potwierdzenie przez edge function | Dodatkowa warstwa i wdrożenie funkcji bez korzyści; ruch towaru i tak w jednej transakcji w bazie |

## Hosting

Bez zmian (`docs/konfiguracja.md`, pole `hosting`).

## Design

Wszystkie ekrany są w designie v2 (N12, `docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/`).
Brak w designie: okno potwierdzenia dostawy i sekcja „Historia” w „Dostawach” (Z1), kolor kolumny
„Dostarczone” (Z7). Właściciel niczego nie dostarcza do `docs/00-intake/zrodla/`; jego zrzuty z testu są
opisane w `zrodlo.md`.

## Kroki ręczne właściciela

- Akceptacja specyfikacji i planu, odbiór kamieni M25 i M26 (decyzja briefu: osobny odbiór po każdym).
- Brak kont, kluczy, publikacji.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak | ADR w 04-plan: potwierdzenie dostawy przez odbiorcę i kierowca z uprawnieniami logistyka. Wiadomo: potwierdza tylko konto odbiorcy (klient B2B, konta punktu), nikt za niego; kierowca dostaje widoki i czynności logistyka, matryca dalej działa. Plan rozstrzyga: nowe RPC z kontrolą wywołującego, zmiany straży statusów `private.straz_zamowien_b2b` i polityk dla roli `driver`, testy pozytywne i negatywne każdej roli |
| Płatności | nie | — |
| Dane osobowe | nie | Zapis konta potwierdzającego jak dziś; podpisy sprzed N16 zostają w bazie bez nowych odczytów |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | tak | ADR w 04-plan: migracje N16 zgodne wstecz. Wiadomo: nowe RPC, zmiana straży statusów, pary matrycy kierowcy, jednorazowa naprawa zamówień utkniętych „W trasie” (Z2), bez usuwania danych. Stare `potwierdz_dostawe` i `potwierdz_odbior` zostają do kolejnego wydania (expand/contract), ale od N16 pierwsza odmawia każdemu, a druga przyjmuje tylko odbiorcę (W-85/K5). Plan rozstrzyga: kształt nowej operacji i migracji, test `supabase db reset` od zera |
| Upload plików, integracje zewnętrzne | nie | Mapy bez zmian (atrapa OSM w testach) |
| Płatne usługi, sekrety, nowe konta | nie | — |

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | ok. 6: migracja dostaw (RPC odbiorcy, straż, naprawa), ekrany potwierdzenia i „Załaduj” (W-85), przyciski i nazwy (W-88), uprawnienia kierowcy (W-86), kolumna „Dostarczone” (W-87), dokumentacja wydania z instrukcjami i zrzutami |
| Czas kalendarzowy | 2–3 dni |
| Czas właściciela | ok. 1,5 h (akceptacje, dwa odbiory, test lokalny) |

## Tryb procesu

Tryb M: zmiana uprawnień do danych dostaw (RLS, nowe RPC) i migracje bazy, więcej niż 3 zadania.
Zlecono 2026-12-17T23:09Z (UTC).

## Do potwierdzenia

Odpowiedzi właściciela na brief i pytania 1–6 (2026-12-18, `docs/decyzje.md`) są w kartach jako
ustalenia. Założenia bez pytania:

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| Z1 | W-85 | Tekst okna potwierdzenia | „Potwierdzić dostawę zamówienia NUMER? Tej operacji nie można cofnąć.”, przyciski „Tak, potwierdzam” i „Anuluj” | luka bez pytania |
| Z2 | W-85 | Zamówienia, które utknęły „W trasie” bez kierowcy | Wracają do „Do załadunku”, logistyk wybiera kierowcę jeszcze raz; towar w aucie nie jest przenoszony drugi raz | luka bez pytania |
| Z3 | W-85 | Cofnięcie pomyłkowego potwierdzenia | Bez cofania w aplikacji; korekta stanów przez administratora jak dziś | luka bez pytania |
| Z4 | W-86 | „Widzi wszystko co logistyk” obejmuje czynności | Tak: te same czynności co logistyk (przyjmij, spakowane, załaduj, zwroty, mroźnia) | luka bez pytania (wynika z odpowiedzi 4) |
| Z5 | W-86 | Wcześniej wyłączone widoki kierowcy | Migracja włącza kierowcy wszystkie widoki logistyki raz; potem administrator zmienia jak dziś | luka bez pytania |
| Z6 | W-87 | Liczenie 7 i 2 dni | Pełne doby od potwierdzenia (7) i od załadunku (2) | luka bez pytania |
| Z7 | W-87 | Kolumny na telefonie i kolor „Dostarczone” | Jak dziś, kolumny jedna pod drugą, „Dostarczone” na końcu; zielony token sukcesu | luka bez pytania |
| Z8 | W-88 | Zawijanie czy skracanie | Domyślnie zawijanie do drugiej linii; skrócona etykieta tylko tam, gdzie dwie linie psują układ | luka bez pytania |
| Z9 | W-88 | Wielkie litery na przyciskach | Zostają (design v2); gdy nie mieszczą się w dwóch liniach, krótsza etykieta | luka bez pytania |
