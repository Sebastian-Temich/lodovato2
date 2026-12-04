# Wątki z rozmów z właścicielami (03.03.2026 i 20.04.2026)

Źródła: `zrodla/2026-03-03-rozmowa-wlasciciele-transkrypcja.md` (ok. 77 min) i
`zrodla/2026-04-20-rozmowa-wlasciciele-transkrypcja.md` (ok. 67 min). Transkrypcje są automatyczne
(serwisu transkrypcji), z wieloma błędami rozpoznawania mowy, a mówcy są zanonimizowani (Speaker 1/2/3) i ich
numeracja nie jest stała między rozmowami. W pierwszej rozmowie deweloperem jest głównie Speaker 1,
w drugiej Speaker 2; pozostali to właściciele. Przypisanie wypowiedzi do osoby jest więc przybliżone.
Znaczniki czasu podano jako mm:ss (powyżej godziny h:mm:ss). Statusy w kodzie oceniono według kart
`funkcje/F-NN.md`, raportu `raport.md` i wyrywkowo w `src/` oraz `supabase/migrations/` (stan `main`
z 2026-11-05). Niepewne odczytania oznaczono „(niepewne)”.

## 1. Podsumowanie rozmów

### Rozmowa 03.03.2026 (odkrywanie wymagań, prototyp)

Nagłówek transkrypcji podaje start 4.03.2026 22:44, nazwa pliku i tytuł mówią o 03.03 (prawdopodobnie
rozmowa wieczorem 03.03 albo zapis z opóźnieniem). Właściciele opisali obecny proces: punkty własne
wypełniają codziennie arkusz Google (utarg, gotówka, porcje, lody w witrynie), mroźnię centralną
spisuje się ręcznie i zgłasza na Slacku, nawet kilka razy dziennie w sezonie, a klienci zewnętrzni
zamawiają przez WhatsApp i Messengera. Skala: ok. 110 zamówień miesięcznie od ok. 25 klientów
zewnętrznych (każdy najwyżej raz dziennie), produkcja ok. 200 kuwet (ok. 1 t) dziennie na dwie zmiany,
miesięcznie rzędu 400–600 kuwet poza szczytem (liczby sezonowe niepewne), duzi klienci biorą do
6000 kuwet rocznie, mali ok. 200. Deweloper pokazał prototyp (Lovable + Supabase zamiast Airtable,
z myślą o skalowaniu do dziesiątek punktów). Cel systemu na ten sezon: centralna mroźnia z
przepływem produkcja → mroźnia → punkty własne i klienci B2B, aktualny stan bez ręcznego liczenia,
braki z punktów dla kierowcy, a później magazyn suchy, QR na etykietach i raporty.

### Rozmowa 20.04.2026 (przegląd aplikacji i poprawki)

Wspólne przeklikanie aplikacji na kontach testowych: admin, produkcja, B2B, POS, logistyka/kierowca,
magazyn. Część testów się nie udała (dojrzewanie blokowało lody, brak towaru do kompletacji, stare
„artefakty” testowe). Właściciele zgłosili poprawki: dodawanie smaku w produkcji jak u admina,
inwentaryzacja w trzech kolumnach (witryna góra, witryna dół, szafa) z wyborem smaku z listy, puste
kuwety, pojemność punktu, dojrzewanie jako ostrzeżenie zamiast blokady, połączenie ról kierowca i
logistyk, uśpienie roli magazyn, podgląd i korekty mroźni dla produkcji, stała kolejność klasyków i
ukrywanie zer w stanie globalnym. Ustalono cykl: deweloper wdraża, właściciele testują, kolejne
spotkanie. Skala podana przy okazji: 100–200 smaków w ciągu dnia pracy, pod koniec sezonu ok. 400.

## 2. Słownik pojęć z rozmów

- **Kuweta** – metalowy pojemnik na lody, standardowo 4 kg netto (pojemniki mają różną tarę, ważone
  przed napełnieniem). Zimą wyjeżdżają też kuwety 2 kg. Owinięta folią z etykietą: smak, waga, data
  produkcji.
- **Pełna kuweta / resztka (resztówka)** – pełna = standardowe 4 kg; resztka = to, co zostało w
  maszynie po ostatniej pełnej (np. 2–3,7 kg). Resztki trzymane osobno, nie dla B2B.
- **Mroźnia (centralna)** – główny magazyn mroźniczy przy produkcji; zasilana przez produkcję,
  wydaje do punktów własnych i klientów zewnętrznych.
- **Witryna** – lada sprzedażowa w punkcie (górny i dolny poziom); stan liczony w gramach (ważenie na
  koniec dnia). **Szafa (mroźnicza)** – zapas w punkcie, liczony w kuwetach; pojemność np. 32 lub 60.
- **Punkt własny (POS, lodziarnia)** – lodziarnia Lodowato z tabletem; także „samochodziki” (punkty
  mobilne z samą witryną, ok. 20 kuwet, bez szafy).
- **Punkt zewnętrzny / klient B2B** – zewnętrzny klient (lodziarnia, lokal), któremu firma dowozi
  lody; nie jest punktem Lodowato.
- **Dostępność / widoczność B2B** – część stanu mroźni pokazana klientom zewnętrznym; reszta jest
  zablokowana dla własnych punktów.
- **Alokacja** – limit smaku dla konkretnego klienta B2B.
- **Braki** – różnica między stanem optymalnym punktu a stanem z inwentaryzacji; podstawa
  zapotrzebowania dla kierowcy. Liczone po kategoriach smaków, nie po konkretnych smakach.
- **Kategorie / klasyki** – grupy smaków (np. klasyczne, solone, sorbety, batonikowe); klasyki
  (śmietanka, czekolada, truskawka) zawsze muszą być w punkcie.
- **Dojrzewanie** – czas po produkcji, zanim lody nadają się do wydania (w prototypie 24 h; według
  właścicieli w praktyce ok. 6–10 h).
- **Zasilenie** – wpis produkcji o kuwetach włożonych do mroźni.
- **Magazyn suchy** – wafle, kubeczki, serwetki, chemia, długopisy itd.; braki zgłaszane przez punkt.
- **Na pace / auto** – towar na samochodzie kierowcy traktowany jak lokalizacja.
- **Logistyk / kierowca** – w praktyce ta sama osoba; kompletuje i rozwozi.
- **Pasteryzator** – partia ok. 30 kuwet jednego smaku (ogranicza dzielenie smaków).

## 3. Wątki

Legenda statusu: **zrobione** – jest w kodzie zgodnie z ustaleniem; **częściowo** – jest, ale
niepełne albo inaczej; **brak** – nie ma w kodzie; **sprzeczne z kodem** – kod robi coś przeciwnego.

### 3.1. Produkcja

**W-T01. Smak wpisywany „z ręki” przez produkcję.** Smaki rzemieślnicze powstają z tego, co zostało
(np. oreo z malinami); producent musi móc sam dodać nowy smak, bez receptury.
Źródło: 03.03 14:47–15:38. Zmiana: 20.04 potwierdzone, ale z poprawką (W-T02).
Status: **zrobione** (F-04) – panel produkcji ma zakładkę „Smaki” z szybkim dodaniem.

**W-T02. Dodawanie smaku w produkcji tak samo jak u admina.** Formularz produkcji nie ma ceny ani
domyślnej wagi 4 kg; ma zapisywać do tej samej bazy z tymi samymi polami.
Źródło: 20.04 05:08–06:25 (zapisane jako poprawka). Zmiana: nowe na 20.04.
Status: **brak** (F-04) – `AddFlavorForm` nadal zapisuje tylko nazwę, kategorię i kolor; karta F-04
wymienia ryzyko smaków z ceną zero.

**W-T03. Zasilenie: pełne kuwety i resztki z wagą.** Producent podaje liczbę pełnych kuwet (4 kg) i
osobno resztki z wagą w gramach, bo „30 kuwet” nie znaczy „120 kg”.
Źródło: 03.03 59:54–1:01:05; 20.04 02:01 (pokaz: trzy pełne i resztka 3700 g).
Status: **zrobione** (F-14) – typ partii PEŁNA/RESZTKA, waga netto dla resztki.

**W-T04. Resztki osobno i nie dla B2B.** Niepełne kuwety leżą w osobnym miejscu mroźni, obsługują
własne punkty i nie mogą trafić do oferty B2B.
Źródło: 03.03 1:02:31–1:03:50.
Status: **zrobione** (F-07, F-25) – dostępność B2B (`get_b2b_availability`) liczy tylko pełne kuwety.

**W-T05. Kuwety 2 kg zimą.** Poza sezonem wyjeżdżają kuwety 2 kg (świeżość), także do klientów
zewnętrznych; system nie może usztywnić się na 4 kg.
Źródło: 03.03 26:48–27:09, 1:01:17–1:01:46.
Status: **częściowo** (F-14) – pełna kuweta ma na sztywno 4 kg; 2 kg da się zapisać tylko jako
resztka, a resztki nie są dla B2B.

**W-T06. Dojrzewanie: ostrzeżenie zamiast blokady.** Prototyp ukrywał lody przez 24 h. Właściciele
chcą, żeby nowe lody od razu były widoczne wszędzie, z czerwonym oznaczeniem „świeża produkcja” i
świadomym potwierdzeniem przy wydaniu; w praktyce lody nadają się po ok. 6–10 h.
Źródło: 20.04 22:24–24:58, 58:47–1:00:51. Zmiana: nowe na 20.04 (wcześniej blokada 24 h).
Status: **zrobione** (F-12, F-15, F-16, F-25) – próg 18 h jako ostrzeżenie z możliwością kontynuacji
(`RIPENING_THRESHOLD_HOURS = 18`); próg 18 h jest wyższy niż 6–10 h z rozmowy (pytanie 3).

**W-T07. Numer partii zgodny z praktyką i sanepidem.** Dziś kuweta ma smak, wagę i datę produkcji,
która jest numerem serii; przydatność 3 miesiące od produkcji. Sanepid chce: data produkcji, data
przydatności, skład, numer partii. 20.04 deweloper zapytał, czy numer partii utożsamić z ich
oznaczeniem.
Źródło: 03.03 27:53–28:59; 20.04 41:42–42:17.
Status: **brak** (F-14) – numer `LOD-rok-losowe 4 cyfry`, bez daty przydatności; ryzyko kolizji.

**W-T08. Kody QR na etykietach i śledzenie kuwety.** QR ze składem, wartościami odżywczymi, nazwą,
wagą; problem utraty informacji po zdjęciu folii w witrynie; QR nie musi być publiczny.
Źródło: 03.03 16:29–17:02, 27:40–31:57; 20.04 35:12. Zmiana: obie rozmowy odkładają na kolejny etap.
Status: **brak** – brak kodu QR w `src/`; świadomie poza obecnym zakresem.

**W-T09. Receptury w systemie.** Na razie niepotrzebne, wystarczy smak.
Źródło: 03.03 14:21–15:43.
Status: **brak** – zgodnie z ustaleniem (poza zakresem).

**W-T10. Pole „opakowanie zwrotne” przy smaku.** Deweloper sam uznał je za mylące („ja bym to
usunął”); kuweta zawsze jest zwrotna.
Źródło: 03.03 21:30–22:43 (pokaz pola); 20.04 02:33–03:00.
Status: **sprzeczne z kodem** (F-04) – przełącznik „Opakowanie zwrotne” nadal jest w `AddFlavorModal`.

**W-T11. Kategorie smaków definiowane przez właścicieli.** Kategorie trzeba uzgodnić albo dać pole do
samodzielnego definiowania (np. klasyczne, solone, sorbety).
Źródło: 20.04 04:59–05:07, 40:22–40:43.
Status: **brak** – lista kategorii jest stałą w kodzie (`src/constants/flavors.ts`, `FLAVOR_CATEGORIES`).

### 3.2. Mroźnia i magazyn

**W-T12. Bieżący stan mroźni z przepływów.** Zamiast ręcznego liczenia: produkcja wpisuje wejście,
wydania zdejmują ze stanu, a stan jest „potencjalny” (uwzględnia, co wzięli kierowcy).
Źródło: 03.03 06:17–08:23, 19:58.
Status: **zrobione** (F-07, F-14, F-15) – stany liczone z dziennika ruchów (`inventory_moves`).

**W-T13. Bez stanów ujemnych.** Minimum to zero.
Źródło: 03.03 45:10–45:16.
Status: **częściowo** – trigger `block_negative_stock` działa, ale raport wskazuje, że przy części
ról blokada nie działa (luka RLS, raport: ryzyka 🔴).

**W-T14. Pula widoczna dla B2B.** Z np. 11 kuwet admin pokazuje B2B tylko część (np. 7), resztę
zostawia dla własnych punktów. Ustawia wyłącznie admin, w tabeli mroźni.
Źródło: 03.03 32:02–38:32; 20.04 03:22–04:28.
Status: **zrobione** (F-07) – kolumna „B2B Widoczne” edytowalna; pula wspólna dla klientów,
rezerwacje ją zmniejszają (20.04 08:58).

**W-T15. Nowy smak / nowa widoczność od razu u B2B.** Na spotkaniu katalog B2B nie odświeżył się po
zmianie widoczności (zapisane: „odświeżanie nowego smaku”).
Źródło: 20.04 04:28–06:13.
Status: **częściowo** (F-25) – katalog subskrybuje zmiany na żywo; samego błędu z pokazu nie
potwierdzono (do testu w M1).

**W-T16. Ręczna korekta stanu mroźni.** Pomyłki przy zasileniu (5 zamiast 3) wychodzą po dwóch dniach;
korekta ma być dostępna także na koncie produkcji (i logistyki – niepewne).
Źródło: 20.04 46:27–47:51.
Status: **częściowo** (F-08, F-14) – pełne korekty ma tylko admin; produkcja poprawia jedynie ilość
dzisiejszych partii.

**W-T17. Podgląd mroźni dla produkcji i logistyki.** Obie role najbardziej potrzebują stanu mroźni.
Źródło: 20.04 45:26–45:53.
Status: **zrobione** (F-14 „Mroźnia”, F-16 „Mroźnia”).

**W-T18. Rola magazyn uśpiona.** Nie ma osoby magazyniera; produkcja wkłada do mroźni, logistyk
wydaje. Rolę zostawić „na przyszłość”, nikomu nie nadawać.
Źródło: 20.04 43:34–48:00, 1:01:32–1:02:07. Zmiana: 03.03 deweloper zakładał osobny magazyn.
Status: **zrobione** (F-03, F-15) – rola istnieje i nie musi być nadana; uwaga: wydanie towaru
(F-15) i zwroty do mroźni są tylko w panelu magazynu, więc „uśpienie” zabiera te ekrany (do decyzji).

**W-T19. Zwroty i straty z powodem.** Zwrot z punktu (zepsute lody), strata (np. wysypało się),
widoczne w dzienniku.
Źródło: 03.03 46:21–46:40; 20.04 35:15–35:38, 48:34–49:42 (test nieudany – brak towaru).
Status: **zrobione** (F-15, F-18, F-19) – nieprzetestowane na spotkaniu.

**W-T20. Blokada partii.** Wycofanie partii z obrotu; pytanie, co z towarem już w punkcie.
Źródło: 03.03 1:09:17–1:09:58; 20.04 55:55–56:22.
Status: **zrobione** (F-12) – blokuje mroźnię; towaru już wydanego nie cofa (zwrot ręczny).

**W-T21. Stan globalny: ukryć zera, klasyki zawsze na górze.** Przy setkach smaków wiersze z samymi
zerami mają znikać, a śmietanka, czekolada i truskawka mają być zawsze na miejscach 1–3 „we
wszystkich listach”.
Źródło: 20.04 54:04–55:12.
Status: **brak** (F-07) – `GlobalStateMatrix` filtruje tylko nieaktywne smaki; brak stałej kolejności
klasyków w listach.

**W-T22. Wybór punktów w widoku stanu.** Przy 25–40 punktach tabela będzie nieczytelna; trzeba
wybierać punkty do porównania.
Źródło: 03.03 1:05:22–1:05:41.
Status: **brak** (F-07) – macierz pokazuje wszystkie lokalizacje, bez filtra punktów.

**W-T23. Stan globalny w kuwetach, witryna w gramach.** Globalny stan ma być w sztukach kuwet; wpis
witryny w gramach przeliczany (np. 2700 g jako resztka, 4000 g jako pełna), a szczegół w kg dostępny
po wejściu w punkt.
Źródło: 03.03 1:06:14–1:08:58; 20.04 49:42–51:29.
Status: **częściowo** (F-20, F-11) – stan punktu pokazuje gramy witryny i kuwety szafy osobno, a
podsumowanie zajętości liczy kuwety; reguły przeliczania gramów na pełne/resztki nie znaleziono.

**W-T24. Pulpit: wartość magazynu, alerty.** Całkowity stan, wartość w złotych według cen, alerty do
zamknięcia, przejścia do szczegółów.
Źródło: 03.03 21:03–21:24; 20.04 38:05–39:02.
Status: **zrobione** (F-02) – z drobnymi błędami liczników (karta F-02).

**W-T25. Alert zgłaszany przez produkcję, magazyn lub kierowcę.** Deweloper zapowiedział, że alert
(np. „coś się wysypało”) może wprowadzić każda z tych ról.
Źródło: 03.03 21:24–21:30.
Status: **brak** – alerty powstają automatycznie lub od admina (RLS `alerts`: INSERT tylko admin);
nie ma ekranu zgłoszenia alertu dla tych ról.

### 3.3. Logistyka i kierowcy

**W-T26. Jedna rola: logistyk = kierowca.** Kierowca i logistyk to ta sama osoba i ten sam widok;
rolę „kierowca” usunąć, każdy logistyk może mieć swój samochód.
Źródło: 20.04 08:17–08:40, 20:23–20:40, 28:11–28:28, 1:01:05–1:01:32 (zapisane do poprawy).
Status: **sprzeczne z kodem** (F-03, F-16) – rola `driver` nadal jest w typach i w formularzu
dodawania użytkownika; panel jest wspólny, ale ról jest dwie.

**W-T27. Kierowca sam bierze zamówienia z listy.** 03.03 deweloper zaproponował globalną listę, z
której kierowcy sami biorą zamówienia (np. trasa przez dwa punkty i klienta po drodze); właściciele
potwierdzili, że tak pracują. Jeden z właścicieli chciał też móc rozdzielać zamówienia między
pracowników.
Źródło: 03.03 1:11:53–1:13:08.
Status: **częściowo** (F-16) – logistyk kompletuje sam z kolejki, ale potem trasę „przypisuje do
kierowcy”; wymaga bycia liderem auta.

**W-T28. Auto jako lokalizacja („co na pace”).** Właściciele sami myśleli o aucie jako punkcie:
kierowca widzi, co mu zostało, i może to podrzucić do punktu z brakami.
Źródło: 03.03 50:40–51:39; 20.04 27:42–28:28, 34:11–34:33.
Status: **zrobione** (F-05, F-17, F-18).

**W-T29. Statusy zamówienia widoczne u klienta.** Złożone → przyjęte → spakowane → w dostawie →
dostarczone; klient nie musi pisać z pytaniem (właściciele: „to jest bomba”).
Źródło: 03.03 48:54–49:21; 20.04 30:31–31:45.
Status: **zrobione** (F-26) – także w POS (historia zapotrzebowań, F-20).

**W-T30. Potwierdzenie dostawy przez kierowcę (parafka, korekta ilości).**
Źródło: 03.03 49:21–50:38.
Status: **częściowo** (F-17, F-18) – podpis niewymagany; dostawa częściowa oznacza zamówienie jako
„Dostarczone”; dwie zakładki z różną logiką.

**W-T31. Dwuetapowe potwierdzenie: odbiorca potwierdza odbiór.** Deweloper pokazał, że po dostawie
odbiorca klika „potwierdź odbiór” i dopiero wtedy towar wchodzi na stan.
Źródło: 03.03 1:14:14–1:14:58.
Status: **sprzeczne z kodem** (F-23) – kierowca od razu oznacza dostawę jako odebraną; lista do
potwierdzenia jest zawsze pusta.

**W-T32. Mapa punktów i optymalizacja trasy.** Mapa z adresami punktów; optymalizacja trasy później.
Źródło: 03.03 51:15–51:39; 20.04 34:33–35:12 (na pokazie mapa „się krzaczyła”).
Status: **częściowo** (F-18) – mapa jest (darmowe geokodowanie z limitem), optymalizacji brak.

**W-T33. Zapotrzebowania w logistyce: data i „odrzuć”.** Każda inwentaryzacja tworzy zapotrzebowanie;
na liście były stare duplikaty. Potrzebna data i przycisk odrzucenia z widoku.
Źródło: 20.04 20:43–21:31.
Status: **częściowo** (F-16, F-21) – dzisiejsze nieprzyjęte zapotrzebowanie jest zastępowane nowym;
w kolejce logistyki brak daty zapotrzebowania POS (`delivery_date: null`) i brak „odrzuć”;
archiwizacja jest tylko u admina (F-11, F-13).

**W-T34. Puste kuwety do odbioru.** Punkt podaje liczbę czystych pustych kuwet; produkcji potrafi
zabraknąć pojemników.
Źródło: 03.03 27:12–27:40; 20.04 14:05–14:21, 25:38–27:21.
Status: **zrobione** (F-21 „Puste kuwety”, F-16 „Odbierz puste”, F-11).

**W-T35. Priorytet B2B nad własnymi punktami.** Najpierw realizuje się zamówienia klientów
zewnętrznych; do własnego punktu można dowieźć mniej niż zamówił (np. środa – 6 zamiast 20).
Źródło: 03.03 11:33–12:21.
Status: **częściowo** (F-16) – przy kompletacji zapotrzebowania punktu logistyk sam wybiera smaki i
ilości; brak reguły priorytetu w systemie (zgodne z praktyką ręczną).

### 3.4. Punkty sprzedaży (POS)

**W-T36. Inwentaryzacja w trzech kolumnach z wyborem smaku z listy.** Witryna górna (g), witryna
dolna (g), szafa (szt.); smak z rozwijanej listy, „dodaj, kolejny, zakończ”; każda wpisana pozycja
witryny liczy się jako kuweta.
Źródło: 20.04 10:22–14:05. Zmiana: 03.03 deweloper nie rozróżniał witryny i szafy; 20.04 ustalono
trzy kolumny jak w ich arkuszu.
Status: **zrobione** (F-21).

**W-T37. Pojemność punktu i podsumowanie kuwet.** Przy zakładaniu punktu admin podaje pojemność
(np. witryna 20, szafa 30–32); punkt pokazuje „ile z ilu pełnych”.
Źródło: 03.03 1:07:56–1:08:18; 20.04 26:17–26:55.
Status: **zrobione** (F-06 „Pojemność”, F-20 „Podsumowanie kuwet”).

**W-T38. Łączna liczba kuwet w widoku braków / dla kierowcy.** Nad szczegółową rozpiską braków
podsumowanie, ile kuwet z lodami jest w punkcie; widzi to POS i kierowca.
Źródło: 20.04 17:19–18:06, 25:43–25:52.
Status: **częściowo** – podsumowanie kuwet jest na ekranie głównym POS i w kolejce logistyki
(`POSContainersSummary`), ale nie w widoku „BRAKI” (F-22).

**W-T39. Stany optymalne punktu i automatyczne braki.** Program ustawia, ile ma być (np. zawsze 4
śmietanki, 6 butelek napoju – niepewne), punkt wpisuje stan, kierowca dostaje listę braków.
Źródło: 03.03 05:36–06:17, 54:34–55:59; 20.04 39:34–40:22.
Status: **zrobione** (F-06, F-21, F-22).

**W-T40. Braki po kategoriach, nie po smakach.** Smaki rotują (Snickers → Kinder Bueno → Raffaello),
więc punkt potrzebuje „czegoś z kategorii”, a nie konkretnego smaku.
Źródło: 03.03 05:36–06:17, 12:24–14:04.
Status: **zrobione** (F-06 „Kategorie”, F-21).

**W-T41. Inwentaryzacja nie zaktualizowała stanu punktu na pokazie.** Zapotrzebowanie powstało, ale
„stan punktu” i braki nie pokazały wpisanych lodów.
Źródło: 20.04 14:54–17:19.
Status: **częściowo** (F-20, F-21) – w kodzie stan punktu bierze ostatnią inwentaryzację; błąd z
pokazu niepotwierdzony, do testu w M1.

**W-T42. Raport dzienny punktu.** Obecny arkusz: utarg, zamknięcie terminala, podatek, gotówka do
koszulki, sprzedane porcje (mała/średnia/duża), średnia wielkość porcji, kg sprzedane (start +
pobrane − koniec).
Źródło: 03.03 03:57–05:33.
Status: **brak** (F-24) – ekrany raportu dziennego i sprzedaży są w kodzie, ale niedostępne; utarg
nie jest rejestrowany; sprzedaż wynika tylko z różnic inwentaryzacji.

**W-T43. Magazyn suchy.** Wafle, kubeczki, serwetki, ścierki, chemia, długopisy; różne jednostki
(sztuki, kartony, objętość); różna oferta punktów (np. napoje tylko w niektórych); lista bazowa z
największego punktu, z możliwością dodawania pozycji; konfiguruje firma, jednorazowo.
Źródło: 03.03 54:34–57:43, 1:04:18–1:04:54; 20.04 39:02–41:31. Zmiana: 20.04 odłożone na koniec,
po brakach lodów.
Status: **częściowo** (F-06, F-22) – produkty suche i stany optymalne per punkt są; brak pola
jednostki (`dry_products` ma tylko nazwę i ilość optymalną); produkty liczone w dwóch miejscach.

**W-T44. Zamówienie w ciągu dnia (intraday).** W szczycie (niedziela) punkt powinien móc zamówić w
trakcie dnia, nie tylko wieczorem.
Źródło: 03.03 1:13:32–1:14:11.
Status: **częściowo** (F-21, F-24) – zapotrzebowanie powstaje z każdej inwentaryzacji, więc da się je
wysłać w dzień; ręczny formularz „Zamów lody” jest martwym kodem.

**W-T45. Logowanie w punkcie: konto osoby czy konto punktu.** Deweloper zbudował konta osobowe
przypisane do punktu (lider i sprzedawcy). Właściciele wahali się: najpierw „na razie login per POS”,
potem argument za loginami pracowniczymi, żeby w dzienniku było widać, kto robił inwentaryzację.
Źródło: 20.04 1:02:07–1:06:27. Zmiana: nierozstrzygnięte.
Status: **częściowo** (F-05, F-20) – panel punktu działa tylko dla lidera punktu (jedna osoba = jeden
punkt); sprzedawcy bez własnego logowania (PIN w martwym kodzie, F-24).

**W-T46. Lider punktu tylko informacyjnie.** Deweloper powiedział, że lider nie ma dodatkowych
uprawnień, to tylko informacja.
Źródło: 20.04 1:04:56–1:05:15.
Status: **sprzeczne z kodem** (F-05, F-20) – bycie liderem decyduje, który punkt widzi osoba; bez
lidera panel POS pokazuje „Brak przypisanej lokalizacji”.

**W-T47. Autoryzacja zgłoszeń PIN-em.** Wstępny PIN do raportowania (mock-up).
Źródło: 03.03 52:38–53:35.
Status: **brak** (F-24) – klawiatura PIN istnieje tylko w nieosiągalnym kodzie.

### 3.5. Klienci B2B

**W-T48. Widoczność per klient i alokacje.** Duzi klienci (np. 10 kuwet jednego smaku) i mali (1);
klient „napalony” na hit (Snickers) wykupiłby wszystko. Potrzebna możliwość pokazania innej ilości
konkretnemu klientowi. 20.04: limit alokacji „zawsze” (bezterminowo) albo cykliczny
(tydzień/miesiąc), ewentualnie stałe wysyłki bez zamówienia.
Źródło: 03.03 38:52–41:09, 1:09:58–1:11:28; 20.04 57:26–58:47.
Status: **częściowo** (F-10) – alokacje tygodniowe i miesięczne, bez „zawsze” i bez cyklicznych
wysyłek; limit pilnowany tylko na ekranie, nie w bazie.

**W-T49. Przełącznik „pozwalamy zamawiać”.** Po słonecznym weekendzie 25 klientów naraz kliknie
zamówienia; firma chce otwierać możliwość zamawiania (dla wszystkich albo dla wybranych).
Źródło: 03.03 40:15–41:09.
Status: **brak** – nie ma flagi otwarcia zamawiania; obejście: „B2B widoczne” = 0 albo alokacje.

**W-T50. Rezerwacja w chwili złożenia zamówienia.** Właściciele: kuwety mają być zablokowane dla
klienta od razu po złożeniu (tak działają dziś); obawa przed „cwaniakami”, którzy blokują towar na
zapas na późniejszy dzień.
Źródło: 03.03 41:09–41:34, 47:03–48:37.
Status: **częściowo** (F-25, F-09) – rezerwacja przy złożeniu jest; brak ograniczenia rezerwacji na
odległą datę i brak wygasania; edycja ilości przez admina nie sprawdza dostępności.

**W-T51. Data dostawy.** Produkcja nie jest elastyczna (kolejność smaków od jasnych do ciemnych, mycie
maszyny), więc nie da się produkować „pod zamówienie na tydzień”. Właściciele zasugerowali, że datę
dostawy może ustalać firma po przyjęciu zamówienia, a klient ją widzi; uwagi typu „dostawa do 12”.
Źródło: 03.03 42:05–43:20.
Status: **częściowo** (F-25, F-09) – klient musi wybrać datę; firma nie ustala ani nie zmienia daty
przy przyjęciu.

**W-T52. Zamówienie B2B na ten sam dzień.** Prototyp blokował dzisiejszą datę; często zamawia się
na ten sam dzień.
Źródło: 03.03 1:14:11–1:15:17.
Status: **zrobione** – kalendarz w `CartDrawer` blokuje tylko daty przeszłe.

**W-T53. Cena widoczna dla B2B.** Cena smaku (za kuwetę) jest widoczna dla klienta B2B.
Źródło: 20.04 01:28–01:45.
Status: **zrobione** (F-25) – katalog pokazuje cenę „/ kuweta”; ryzyko: klient może zapisać pozycję z
własną ceną (raport, RLS `b2b_order_items` 🔴).

**W-T54. Konto klienta B2B zakłada admin.** Admin tworzy klientowi login i rolę „klient”; klient widzi
tylko swój panel B2B.
Źródło: 20.04 56:47–57:13.
Status: **częściowo** (F-03, F-01) – admin może założyć konto, ale samodzielna rejestracja jest
otwarta i daje dostęp do części danych (raport 🔴).

**W-T55. Świeże lody a klient B2B (niepewne).** W wątku o dojrzewaniu pada, że klient B2B „tego nie
widzi” – możliwe, że chodzi o to, by klient nie widział znacznika świeżości.
Źródło: 20.04 59:21–59:43 (niepewne).
Status: **sprzeczne z kodem (niepewne)** (F-25) – katalog B2B pokazuje klientowi oznaczenie
dojrzewania i okno ostrzeżenia w koszyku.

### 3.6. Administracja, użytkownicy, role

**W-T56. Osobne konta adminów i zarządzanie rolami.** Każdy właściciel ma własne konto z rolą admina;
admin nadaje i zmienia role, resetuje hasło, usuwa konta; kierowca zatrudniany dostaje własne konto,
by było wiadomo, kto dowiózł.
Źródło: 03.03 1:09:58–1:10:44; 20.04 28:35–29:56, 56:26–56:41.
Status: **zrobione** (F-03) – z krytycznymi lukami w funkcjach serwerowych kont (raport E-001).

**W-T57. Usuwanie i wyłączanie smaku, sortowanie po dostępności.** Admin może usunąć smak albo
czasowo wyłączyć; prośba o sortowanie listy po dostępności.
Źródło: 03.03 22:43–23:21.
Status: **częściowo** (F-04) – usuwanie (z blokadą przy historii) i wyłączanie są; sortowania po
dostępności w tabeli produktów nie znaleziono.

**W-T58. Typy lokalizacji.** Punkt sprzedaży, B2B, mroźnia/magazyn, produkcja, auto; dodawanie i
usuwanie lokalizacji przez admina.
Źródło: 03.03 23:29–24:31; 20.04 27:39–28:11.
Status: **zrobione** (F-05) – bez osobnego typu „produkcja” (produkcja zapisuje do mroźni).

**W-T59. Dziennik zdarzeń.** Kto, co, ile, skąd, dokąd (np. transfer z mroźni na auto); filtr mroźni.
Źródło: 20.04 41:42–43:11, 46:13–46:27, 49:10.
Status: **zrobione** (F-08) – do 200 ostatnich wpisów.

**W-T60. Szczegóły punktu dla admina i logistyka.** Z poziomu admina i logistyka widok stanu punktu:
witryna vs szafa, najlepiej przycisk przejścia do ostatniej inwentaryzacji.
Źródło: 20.04 51:39–53:46.
Status: **częściowo** (F-11) – admin ma „Stan POS” ze szczegółami witryny i szafy; logistyk widzi tylko
podsumowanie kuwet przy zapotrzebowaniu.

**W-T61. Korekty „do użytkownika / punktu”.** Deweloper dodał korekty jako dodatek niepołączony z
magazynem i zapowiedział uproszczenie: korekty bezpośrednio w magazynie.
Źródło: 20.04 55:28–55:55.
Status: **zrobione** (F-08) – korekty działają na stan mroźni (SET/DELTA, powód, ochrona rezerwacji).

### 3.7. Raporty i inne

**W-T62. Zestawienia zbiorcze i eksport.** Pytanie o generowanie zestawień; deweloper obiecał CSV/Excel
albo eksport do Airtable lub Google Sheets przez API.
Źródło: 03.03 58:28–59:29.
Status: **brak** – w `src/` nie ma eksportu CSV/Excel ani integracji z arkuszami.

**W-T63. Obsługa z telefonu.** Wszystko ma być wygodne na telefonie; w prototypie przyciski wychodziły
poza ramki.
Źródło: 03.03 51:40–52:38.
Status: **częściowo** (F-03, F-16) – widoki mają wersje mobilne (dolny pasek, karty); niesprawdzone w
przeglądarce.

**W-T64. Rozwój na przyszłość.** Prognozy sezonowe, silnik CRM, produkt dla innych lodziarni
(konkurencja dla [inna aplikacja]), AI do tras.
Źródło: 03.03 15:46–16:29, 57:47–58:09, 1:16:18; 20.04 34:57.
Status: **brak** – świadomie odłożone.

## 4. Rozbieżności i ryzyka

1. **Potwierdzenie odbioru (W-T31).** 03.03 deweloper pokazał dwuetapowe potwierdzenie (kierowca, potem
   odbiorca, dopiero wtedy stan), a 20.04 statusy u klienta były „hitem”. W kodzie kierowca od razu
   oznacza dostawę jako odebraną (F-23), dostawa częściowa wygląda jak pełna (F-17). Raport ma to w
   „Czego brakuje”. Ryzyko: rozjazd stanów punktów i brak reklamacji.
2. **Role (W-T26, W-T18, W-T45, W-T46).** Ustalono jedną rolę logistyka (bez kierowcy) i uśpiony
   magazyn; kod ma osobną rolę `driver`, a raport i F-01/F-03 opisują sześć paneli z osobnym
   kierowcą. Uśpienie magazynu zabiera jedyny ekran wydania towaru i zwrotu do mroźni (F-15), co
   nie padło na spotkaniu. Raport dodatkowo wskazuje brak wartości `logistics` w migracjach.
   Lider punktu miał być „tylko informacyjny”, a w kodzie wyznacza dostęp do panelu POS.
3. **Rejestracja i konta B2B (W-T54).** Właściciele zakładają, że konta klientom tworzy admin. Kod ma
   otwartą rejestrację z automatycznym potwierdzeniem e-maila, a raport opisuje, że nowa osoba bez
   roli widzi część danych i może składać zamówienia. Wyłączenie rejestracji (pytanie 4 raportu)
   jest zgodne z tym, co mówili właściciele.
4. **Ceny widoczne dla B2B (W-T53).** Cena dla klienta jest zamierzona, ale klient może zapisać
   pozycję zamówienia z własną ceną i dowolnym statusem (raport, RLS 🔴). Ustalenie z rozmowy nie
   obejmuje cen indywidualnych – w kodzie jest jedna cena smaku dla wszystkich.
5. **Alokacje (W-T48).** Rozmowa: limit per klient „zawsze” lub cykliczny i realnie nieprzekraczalny.
   Kod: tylko tydzień/miesiąc, pilnowane na ekranie, `submit_b2b_order` ignoruje alokacje.
6. **Dojrzewanie (W-T06, W-T55).** Kierunek zgodny (ostrzeżenie), ale próg 18 h vs „6–10 h” z
   rozmowy; ostrzeżenie widzi też klient B2B, choć z rozmowy wynika raczej, że klient nie powinien
   (niepewne).
7. **Numer partii i wymogi sanepidu (W-T07).** Losowy numer bez daty przydatności nie spełnia tego,
   czego oczekuje sanepid, i może się powtarzać.
8. **Kuwety 2 kg (W-T05).** System zakłada pełną = 4 kg; zimowe 2 kg trafiają do resztek, które są
   wyłączone z B2B, choć właściciele wożą 2 kg także do klientów zewnętrznych.
9. **Korekty (W-T16).** Właściciele chcą korekt na koncie produkcji; kod daje je tylko adminowi.
10. **Raport dzienny i sprzedaż (W-T42).** Arkusz dzienny (utarg, gotówka, porcje) był punktem wyjścia
    03.03, a w kodzie jest martwy (F-24). Raport nazywa to brakiem, ale nie wskazuje, że to jedna z
    głównych potrzeb z pierwszej rozmowy.
11. **Kolejność i czytelność list (W-T21, W-T22, W-T11).** Przy ok. 400 smakach i 25–40 punktach
    widoki bez ukrywania zer, stałej kolejności klasyków i filtra punktów będą nieużywalne; kategorie
    są zaszyte w kodzie.
12. **Ustalenia z 20.04 niewdrożone mimo kolejnych commitów (do listopada).** W-T02, W-T10, W-T21,
    W-T26, W-T33 zostały zapisane na spotkaniu jako poprawki, a w kodzie z 2026-11-05 ich nie ma.
    Możliwe, że właściciele uważają je za zrobione.

## 5. Otwarte pytania do właścicieli

1. **Rola kierowcy.** Czy usuwamy rolę „kierowca” i zostaje tylko „logistyk” z własnym autem?
   Propozycja: tak; istniejące konta kierowców przepinamy na logistyka.
2. **Rola magazyn i ekran wydania.** Kto ma wydawać towar do punktów i przyjmować zwroty do mroźni,
   skoro magazyn ma być uśpiony? Propozycja: wydanie i zwroty przenosimy do logistyki, korekty i
   podgląd mroźni do produkcji; rola magazyn zostaje nieprzydzielona.
3. **Próg dojrzewania.** Ile godzin ma trwać ostrzeżenie „świeża produkcja” (dziś 18 h) i czy klient
   B2B ma je widzieć? Propozycja: 10 h, ustawiane przez admina; klient B2B nie widzi znacznika.
4. **Potwierdzenie odbioru.** Czy punkt i klient B2B mają potwierdzać odbiór (stan przechodzi dopiero
   po potwierdzeniu), czy wystarczy podpis u kierowcy? Propozycja: podpis u kierowcy wymagany, a
   odbiorca może w ciągu 24 h zgłosić rozbieżność; dostawa częściowa jako osobny status.
5. **Loginy w punktach.** Konto na osobę czy na punkt? Propozycja: konto na osobę (dziennik pokazuje,
   kto robił inwentaryzację), wiele osób na punkt, możliwość obsługi kilku punktów.
6. **Alokacje B2B.** Czy limit ma być bezterminowy, tygodniowy czy miesięczny i czy ma twardo
   blokować zamówienie? Propozycja: trzy okresy (bez terminu, tydzień, miesiąc), blokada w bazie.
7. **Otwieranie zamawiania B2B.** Czy potrzebny jest przełącznik „zamawianie otwarte” (globalnie lub
   per klient)? Propozycja: globalny przełącznik admina z komunikatem dla klientów.
8. **Data dostawy B2B.** Kto ustala datę – klient czy firma przy przyjęciu? Propozycja: klient podaje
   preferowaną datę (dziś lub później, najwyżej np. 3 dni naprzód), logistyk może ją zmienić przy
   przyjęciu, a klient widzi zmianę.
9. **Numer partii i kuwety 2 kg.** Czy numer partii ma być datą produkcji (plus smak i kolejny numer)
   z datą przydatności +3 miesiące, i czy 2 kg to pełnoprawny rozmiar dla B2B? Propozycja: numer
   „RRRRMMDD-smak-nr”, przydatność liczona automatycznie, rozmiar kuwety 4 kg albo 2 kg do wyboru
   przy zasileniu.
10. **Raport dzienny punktu.** Czy przenosimy arkusz dzienny (utarg, gotówka, terminal, porcje) do
    aplikacji w tym sezonie? Propozycja: tak, jako kolejny kamień po bezpieczeństwie, w formie
    kafelka „RAPORT DNIA” w POS.

## 6. Dane osobowe w transkrypcjach (zanonimizowane 2026-12-04)

Wartości celowo pominięto. Tabela pokazuje, gdzie dane osobowe były przed anonimizacją
(znaczniki z oryginalnych transkrypcji).

| Typ danych | Gdzie (przybliżone znaczniki) |
|---|---|
| Imiona osób (właściciele, pośrednik, pracownicy, użytkownicy testowi) | 03.03: 15:46, 16:08, 16:29, 1:09:58 (imię pośrednika), 1:07:17, 1:09:45 (imię właściciela); 20.04: 00:25, 29:13–29:29, 42:17–43:18, 1:03:24–1:04:11, 1:06:07 (imiona właścicieli, pracowniczek i konta testowego) |
| Imię i nazwisko konkretnej osoby (kierowca) | 03.03: 1:12:38 |
| Loginy w formie adresów e-mail w domenie firmy (podyktowane słownie) | 20.04: 00:25–00:35, 07:08, 29:29, 36:50–37:02, 56:50, 1:03:24, 1:04:11 |
| Adresy i lokalizacje punktów (ulice, nazwy punktów, miejscowości, okolice jeziora) | 03.03: 23:38, 32:02, 1:05:52, 1:12:38, 57:08; 20.04: 10:16, 15:42, 32:52–33:40, 51:39, 1:04:35; tytuł pliku (miasto) |
| Nazwy firm trzecich (konkurencyjna aplikacja dla lodziarni, możliwa nazwa klienta) | 03.03: 15:46–16:08; 48:24 (możliwa nazwa dużego klienta, niepewne) |
| Dane finansowe i biznesowe (liczba zamówień, wolumeny produkcji, roczne zakupy klientów, wartość testowego zamówienia, procedury sanepidu) | 03.03: 00:00–00:52, 08:55–09:12, 34:29, 38:52; 20.04: 37:23 |
| Informacje z życia prywatnego (rodzina, wypadki samochodowe, dziecko, sport) | 03.03: 35:18, 58:28; 20.04: 00:04–00:15, 33:20–33:54 |
| Ocena pracowników punktów (uwagi o pracowniczkach, CV) | 20.04: 19:45–20:07, 1:06:19 |
| Linki do oryginalnych nagrań/transkrypcji w serwisie serwisu transkrypcji i godziny spotkań | nagłówki obu plików (linia „View original transcript”, „Meeting started”) |
| Numery telefonów, hasła | nie znaleziono |

Obie transkrypcje zanonimizowano w tym PR: imiona i nazwiska zastąpiono rolami ([właściciel A],
[pośrednik], [kierowca 1], [pracownica punktu 1] itd.), loginy i podyktowane adresy e-mail opisem
roli ([login: produkcja]), ulice, nazwy punktów i miejscowości oznaczeniami [punkt 1…5] i
[miejscowość], nazwy klientów i konkurencyjnej aplikacji – [klient B2B 1/2] i [inna aplikacja],
a wątki prywatne i uwagi o pracownikach – wpisem „[pominięto: …]” przy zachowanym znaczniku czasu
i mówcy. Usunięto linki do oryginałów w serwisie nagrań. Liczby biznesowe (wolumeny, liczby
zamówień, ceny) zostały bez zmian. Oryginalne transkrypcje są tylko u właściciela, poza repo.
