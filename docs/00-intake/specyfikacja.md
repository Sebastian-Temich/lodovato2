# Specyfikacja: N12 Numer zamówienia B2B, design v2 i matryca uprawnień

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-08T20:48Z.

## Cel i kontekst

Problem: po lokalnym teście aplikacji po N1–N11 właściciel zlecił trzy zmiany:

1. Zamówienie hurtowe nie ma czytelnego numeru: ekrany pokazują różne kawałki identyfikatora
   technicznego (8 pierwszych albo 4 ostatnie znaki), więc klient, administrator i logistyka nie
   mówią o zamówieniu tym samym numerem. Właściciel proponuje `data_nazwaklienta`, np.
   `20261208_kawiarnitychy` (W-61).
2. Nowy wygląd widoków ról według projektu v2 (W-62–W-68). Projekt v2 powstał na bazie dzisiejszego
   repo (`docs/00-intake/zrodla/design-v2/github.md`, synchronizacja 2026-12-05): kolory i typografia
   są te same, zmienia się układ (boczne menu z grupami w panelach biurowych, układ dotykowy z dolnym
   paskiem dla Punktu sprzedaży i Klienta B2B) i pulpity. Część elementów prototypu to nowe funkcje.
3. Matryca uprawnień w panelu administratora: które role poniżej administratora widzą które widoki
   (W-69).

Stan obecny: karty funkcji analizy `docs/00-analiza/funkcje/F-01`–`F-26` i archiwa cykli
`docs/cykle/*/00-intake/` (ostatni: `docs/cykle/M12-n11-zaleznosci-i-lint/`, W-57–W-60, ADR-029).
Szczegóły pomiaru (pliki, linie) w kartach W-61 i W-69.

Ustalenia wejściowe (`docs/decyzje.md`): stara baza w chmurze bez zmian, repo publiczne, bez
publikacji w Lovable (2026-12-05); data lokalna `Europe/Warsaw` (N8, `src/lib/dataLokalna.ts`);
numer partii `RRRRMMDD-slug-NN` z blokadą doradczą (N7, wzorzec dla W-61); Playwright 1.61.1.

Rezultat: każde zamówienie hurtowe ma stały numer `RRRRMMDD_nazwa`, widoczny wszędzie tak samo
(W-61); panele ról mają wygląd i nawigację v2 bez zmiany funkcji i danych (W-62–W-68); administrator
ustala w matrycy, które role widzą które widoki, z historią zmian, a po wdrożeniu nic się nie zmienia,
dopóki tego nie zrobi (W-69); całość potwierdza CI (W-70).

### Numeracja wymagań

Wymagania N12 zaczynają się od W-61 (N11 miało W-57–W-60). Kamienie od M15. Następny ADR: ADR-030.
Ostatni PR/issue przed N12: #111.

### Przegląd designu v2

Materiał: `docs/00-intake/zrodla/design-v2/` (zip właściciela, 182 pliki; w repo 144: bez
`.thumbnail` i bez 37 plików deklaracji typów `components/**/*.d.ts`, bo eslint projektu lintuje
każdy `*.ts` w repo i trzy z nich podniosłyby liczbę błędów `lint:prog` ponad próg; opis propsów
zostaje w `*.prompt.md` i `*.jsx`; opis zawartości w `readme.md` i `ui_kits/craftos/README.md`). Propozycje v2 to pliki
`* v2.html` i `*V2.jsx`; pliki bez „V2” to odtworzenie dzisiejszej aplikacji (v1).

| Rola | Ekran v2 | Dzisiejszy ekran | Wymaganie | Co v2 obejmuje | Nowe funkcje w prototypie (pytanie 3: backlog) |
|---|---|---|---|---|---|
| Administrator, Prezes | `Admin v2.html`, `AdminV2.jsx` | `src/pages/AdminDashboard.tsx` (17 zakładek) | W-63 | Boczne menu w 5 grupach, nowy Pulpit („Wymaga uwagi”, etapy B2B, mroźnia, sieć punktów); pozostałe 16 zakładek „treść bez zmian” | „Przegląd firmy” Prezesa: wartość magazynu, sprzedaż tygodnia, wykres produkcji, najlepsze smaki |
| Magazyn | `Magazyn v2.html`, `WarehouseV2.jsx` | `src/pages/WarehouseDashboard.tsx` (4 zakładki) | W-64 | Boczne menu, stan według smaku (od najstarszej partii), formularze ruchów | Pulpit z zadaniami, wydanie z zapotrzebowań z podpowiedzią partii, przyjmowanie zwrotów z oceną, historia strat, dziennik ruchów |
| Logistyka, Kierowca | `Logistyka v2.html`, `LogisticsV2.jsx` | `src/pages/LogisticsDashboard.tsx` (6 zakładek, obie role) | W-65 | Boczne menu, kompletacja w kolumnach etapów, auto, oś czasu trasy, zwroty | Dostępność mroźni „pełne partie minus rezerwacje” |
| Produkcja | `Produkcja v2.html`, `ProductionV2.jsx` | `src/pages/ProductionDashboard.tsx` (4 zakładki) | W-66 | Boczne menu, kafelki smaków z wyszukiwarką, panel rejestracji partii obok listy, historia dzień po dniu | Pasek „Do produkcji”, bilans mroźni względem zamówień |
| Punkt sprzedaży | `Mobile v2.html`, `POSV2.jsx` | `src/pages/POSDashboard.tsx` (kafelki) | W-67 | Dolny pasek i pasek boczny na tablecie, Start z zadaniami dnia, inwentaryzacja smak po smaku, PIN od dołu | brak istotnych |
| Klient B2B | `Mobile v2.html`, `B2BV2.jsx` | `src/pages/B2BDashboard.tsx` (4 zakładki) | W-68 | Dolny pasek, katalog z dostępnością, koszyk z dniem dostawy, lista zamówień z etapami | „Zamów ponownie” |
| Wspólne | `ShellV2.jsx`, `MobileShell.jsx`, `tokens/`, `fonts/`, `components/` | `src/components/DashboardLayout.tsx`, `src/index.css`, `tailwind.config.ts`, `src/components/ui/*` | W-62 | Boczne menu, układ dotykowy, czcionka Inter z aplikacji, kolory stanów jako tokeny | — |

Czego v2 nie obejmuje: logowania, rejestracji, resetu hasła, oczekiwania na akceptację, aktywacji i
strony błędu (zostają, W-62 Z5); osobnego panelu Kierowcy (kierowca używa panelu Logistyki, W-65 Z1;
dzisiejszy `DriverDashboard.tsx` nie jest podpięty); 16 zakładek administratora poza Pulpitem (tylko
nowe menu i nagłówek); ekranu matrycy uprawnień (W-69 Z9); widoku telefonu dla paneli biurowych
(W-62 Z3); raportu dziennego i sprzedaży z PIN-em w Punkcie (W-67 Z3); Pulpitu i Dostaw klienta B2B
(W-68 Z2). Dane przykładowe prototypu (nazwy, adresy, numery partii `P-1205-01`, identyfikatory
`A3F1`) to ilustracja, nie wymaganie.

## Ograniczenia (decyzje właściciela, obowiązujące)

- Produkcja zostaje w Lovable; agent nie edytuje ani nie publikuje w Lovable.
- Stara baza Supabase w chmurze bez zmian i bez zmiany haseł; migracje N12 tylko lokalnie i w CI.
- ADR-005: zmiany tylko w plikach z „Zakresu autoryzacji” planu N12.
- Odbiór bez ręcznych scenariuszy: weryfikuje CI; właściciel testuje ręcznie lokalnie.
- Review robi Claude (`konfiguracja.md`, `review`).
- Repo publiczne: w dokumentach i testach żadnych haseł, PIN-ów, e-maili kont, sekretów ani danych
  osobowych z seeda.

## Użytkownicy

| Grupa | Potrzeba | Dostęp po zmianie |
|---|---|---|
| Administrator | Jeden numer zamówienia; czytelne menu; decyzja, kto widzi które widoki | Wszystkie widoki zawsze; jedyny edytuje matrycę (W-69) |
| Prezes | Ten sam numer; czytelny pulpit | Dziś jak administrator; po N12 widoki według matrycy (domyślnie wszystkie) |
| Klient B2B | Numer zamówienia do rozmowy z firmą; wygodne zamawianie z telefonu | Panel B2B według matrycy (domyślnie jak dziś) |
| Logistyka, Kierowca | Numer zamówienia przy kompletacji i przy dostawie do klienta hurtowego (dostawy do punktów bez numeru); kompletacja w kolumnach | Panel Logistyki według matrycy; kierowca może mieć mniej zakładek niż logistyk |
| Produkcja, Magazyn | Szybsza nawigacja | Swoje panele według matrycy (domyślnie jak dziś) |
| Punkt sprzedaży | Praca palcem na telefonie i tablecie | Panel Punktu według matrycy (domyślnie jak dziś) |
| Wykonawcy (agenci) | Jedno źródło listy widoków (menu, trasy, matryca) | Rejestr widoków w kodzie (W-69) |

## Zakres

W zakresie:

- numer zamówienia B2B: kolumna, nadawanie w bazie, numery wsteczne, wyświetlanie wszędzie, gdzie
  dziś jest skrót identyfikatora (W-61);
- fundament v2: czcionka lokalna, tokeny kolorów stanów, boczne menu i układ dotykowy, rejestr widoków
  (W-62);
- panele Administratora i Prezesa, Magazynu, Logistyki i Kierowcy, Produkcji, Punktu sprzedaży i
  Klienta B2B w wersji v2, bez nowych funkcji (W-63–W-68, przy odpowiedzi „tak” na pytanie 3);
- matryca uprawnień do widoków z historią zmian, egzekwowana w menu i trasach aplikacji (W-69);
- testy i regresja (W-70).

Poza zakresem:

- nowe funkcje z prototypu v2 (tabela „Przegląd designu v2”, ostatnia kolumna): propozycja osobnego
  zlecenia, lista do backlogu;
- uprawnienia do akcji (odczyt i zapis), uprawnienia dla osób, rozszerzanie dostępu ról na panele
  spoza ich danych, zmiany RLS danych według matrycy (W-69);
- wyszukiwanie po numerze zamówienia, numery zamówień POS (W-61);
- nowy logotyp, tryb ciemny, ekrany bez v2;
- zmiany w starej bazie w chmurze, publikacja w Lovable.

## Wymagania

### W-61: Czytelny numer zamówienia B2B (musi)

Jako administrator, logistyk i klient hurtowy chcę, żeby każde zamówienie hurtowe miało ten sam
czytelny numer z datą i nazwą klienta, aby rozmawiać o zamówieniu bez pomyłek.

- Given klient z punktem „Kawiarnia Tychy”, when składa pierwsze zamówienie 8 grudnia 2026 czasu
  polskiego, then numer `20261208_kawiarniatychy` (W-61/K1).
- Given drugie zamówienie tego dnia, when złożone, then `20261208_kawiarniatychy_2` (W-61/K2).
- Given zamówienia sprzed N12, when migracja, then każde ma unikalny numer według dnia złożenia
  (W-61/K6).
- Given zamówienie, when ekrany klienta, administratora i logistyki, then wszędzie pełny numer, nigdzie
  skrót identyfikatora (W-61/K9).
- Given trasa z dostawą do klienta hurtowego i do punktu sprzedaży, when kierowca otwiera szczegóły
  dostawy, then dostawa hurtowa pokazuje numer swojego zamówienia, a dostawa do punktu nie pokazuje
  numeru (W-61/K11).

### W-62: Fundament designu v2 (musi)

Jako użytkownik każdej roli chcę spójnego wyglądu i nawigacji z projektu v2, aby szybciej trafiać do
potrzebnego widoku na komputerze, tablecie i telefonie.

- Given build, when aplikacja się ładuje, then czcionka Inter z plików aplikacji, bez Google Fonts
  (W-62/K1).
- Given panel biurowy na 1280 px i 390 px, when otwarty, then boczne menu albo przycisk „Menu”
  (W-62/K3).

### W-63: Panel Administratora i Prezesa v2 (musi)

Jako administrator chcę menu w grupach i pulpit „Wymaga uwagi”, aby od razu widzieć sprawy do
decyzji.

- Given 2 zamówienia B2B złożone i 1 alert, when Pulpit, then lista „Wymaga uwagi” z przejściem do
  zakładki (W-63/K2).

### W-64: Panel Magazynu v2 (powinno)

Jako magazynier chcę stanu według smaku i menu z ruchami, aby wydawać od najstarszej partii.

- Given partie dwóch smaków, when Stan magazynu, then grupy według smaku od najstarszej gotowej
  (W-64/K2).

### W-65: Panel Logistyki i Kierowcy v2 (powinno)

Jako logistyk chcę kompletacji w kolumnach etapów, aby widzieć, co przyjąć, spakować i załadować.

- Given zamówienia w czterech statusach, when Kompletacja, then każde w kolumnie swojego statusu z
  numerem W-61 (W-65/K2).

### W-66: Panel Produkcji v2 (powinno)

Jako kierownik produkcji chcę rejestrować partię w panelu obok listy smaków, aby nie zasłaniać listy
oknem.

- Given wybrany smak, when rejestracja w panelu, then partia jak przed N12 na liście dzisiejszych
  (W-66/K2).

### W-67: Punkt sprzedaży v2 (powinno)

Jako pracownik punktu chcę dolnego paska i zadań dnia na starcie, aby obsłużyć punkt jedną ręką na
telefonie.

- Given nierobiona inwentaryzacja i 1 dostawa w drodze, when Start, then dwa zadania z właściwym
  stanem (W-67/K2).

### W-68: Panel Klienta B2B v2 (powinno)

Jako klient hurtowy chcę katalogu z dostępnością i koszyka na telefonie, aby zamawiać szybciej.

- Given 3 kuwety w koszyku, when katalog, then pasek „Przejdź do koszyka” z liczbą i sumą (W-68/K2).

### W-69: Matryca uprawnień do widoków (musi)

Jako administrator chcę ustalać, które role poniżej administratora widzą które widoki, z historią
zmian, aby każdy pracownik widział tylko to, czego potrzebuje.

- Given matryca domyślna, when każda rola się loguje, then widzi to samo co przed N12 (W-69/K2).
- Given Magazyn bez zakładki Straty, when Magazyn otwiera panel albo link do Strat, then zakładki nie
  ma, a link prowadzi do pierwszego dostępnego widoku (W-69/K3).
- Given rola inna niż administrator, when próbuje zmienić matrycę albo historię przez API, then
  odmowa (W-69/K5, W-69/K6).

### W-70: Testy i regresja N12 (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby po N12 całe CI było zielone, a zmiany wyglądu nie zmieniły danych i zasad,
aby odebrać zlecenie bez ręcznych scenariuszy.

- W-70/K1: Given pełny przebieg CI na PR każdego zadania N12, when joby `lint`, `typecheck`, `test`,
  `build`, `baza`, `integracja`, `e2e` (chromium, webkit), `gitleaks` i `audit` się kończą, then
  wymagane są zielone; oczekiwania istniejących testów co do danych (stany, ilości, statusy, zapisy,
  komunikaty) bez zmian poza formatem numeru zamówienia (W-61: cztery spec e2e wymienione w karcie i
  F-18 według W-61/K11). Selektory, pomocniki nawigacji (`e2e/admin/nawigacja.ts`,
  `e2e/pos-b2b/nawigacja.ts`) i kroki interakcji w e2e mogą się zmieniać tam, gdzie zmienia się układ
  ekranu (np. kafelki kompletacji W-65/K3, panel rejestracji partii W-66/K2, inwentaryzacja smak po
  smaku W-67/K4).
- W-70/K2: Given migracje N12, when job `baza` na czystej bazie, then migracje, pgTAP W-61 i W-69,
  `db lint` i `db advisors` bez nowych ostrzeżeń bezpieczeństwa.
- W-70/K3: Given `grep -rnE '^[[:space:]]*(test\.fails?\(|select todo\()' e2e tests supabase/tests src`,
  when zmiana jest gotowa, then wynik pusty, jak po N11.
- W-70/K4: Given `pnpm lint:prog`, when zmiana jest gotowa, then liczba błędów nie przekracza progu z
  N11 (nowy kod bez nowych błędów).
- W-70/K5: Given `git diff origin/main`, when zmiana jest gotowa, then zmieniają się tylko pliki z
  zakresu autoryzacji planu N12; istniejące pliki migracji bez zmian.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-61 | `funkcje/W-61.md` | pelna (model danych, migracja, wiele ekranów) | `B2BV2.jsx` `Orders`, `LogisticsV2.jsx` `OrderTile`, `AdminV2.jsx` `Pipeline`; szczegół dostawy kierowcy brak w designie |
| W-62 | `funkcje/W-62.md` | skrocona (wygląd, bez danych) | `ShellV2.jsx`, `MobileShell.jsx`, `tokens/`, `fonts/` |
| W-63 | `funkcje/W-63.md` | skrocona | `Admin v2.html`, `AdminV2.jsx` |
| W-64 | `funkcje/W-64.md` | skrocona | `Magazyn v2.html`, `WarehouseV2.jsx` |
| W-65 | `funkcje/W-65.md` | skrocona | `Logistyka v2.html`, `LogisticsV2.jsx` |
| W-66 | `funkcje/W-66.md` | skrocona | `Produkcja v2.html`, `ProductionV2.jsx` |
| W-67 | `funkcje/W-67.md` | skrocona | `Mobile v2.html`, `POSV2.jsx`, `MobileShell.jsx` |
| W-68 | `funkcje/W-68.md` | skrocona | `Mobile v2.html`, `B2BV2.jsx`, `MobileShell.jsx` |
| W-69 | `funkcje/W-69.md` | pelna (uprawnienia, migracja, historia) | brak ekranu; komponenty `Table`, `Switch`, `AlertDialog`, menu `AdminV2.jsx` |
| W-70 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: design v2 dostarczony (zaznaczony); pozostałe pozycje „nie
dotyczy”.

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana w migracjach, `src/` i testach.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | Vitest i Testing Library (komponenty menu, pulpitów, matrycy); pgTAP (job `baza`: numer, normalizacja, backfill, RLS matrycy i historii, testy negatywne ról); integracja (job `integracja`: RPC zamówienia i współbieżność numeru, zapis matrycy z konfliktem); e2e Playwright 1.61.1 (job `e2e`, chromium i webkit, rozmiary 390, 1024 i 1280 px) |
| Dodatkowe punkty DoD | Matryca domyślna = dzisiejsze uprawnienia (e2e ról bez zmian oczekiwań); brak skrótu identyfikatora zamówienia B2B w `src/`; czcionka bez Google Fonts |
| Ograniczenia runnera | E2E i integracja tylko w CI; lokalna baza przez `shctl db`; wygląd sprawdza właściciel lokalnie (`pnpm dev`) |
| Kroki ręczne właściciela | Odpowiedź na paczkę pytań, checkpoint specyfikacji i planu, ręczny test lokalny po kamieniach; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Kontrakt z `AGENTS.md` bez zmian: React 18, Vite 5, Tailwind, shadcn/ui, lucide-react, Supabase; design v2 jako tokeny i komponenty na shadcn, czcionka Inter z plików w repo; numer i matryca w Postgres (migracje, RPC SECURITY DEFINER, RLS) | Prototyp v2 odtwarza dzisiejszy stack (shadcn + Tailwind, te same tokeny), więc wystarczą nowe komponenty układu; bez nowych zależności i bez zmiany wersji (ADR-029 bez zmian) |
| Alternatywa | Przeniesienie komponentów prototypu (`components/*.jsx`, `_ds_bundle.js`, klasy `.ldw-*`) do aplikacji jako osobnej biblioteki | Szybsze odwzorowanie wyglądu, ale styl inline i klasy spoza Tailwind, drugi system komponentów obok shadcn i kod prototypu na Babel w przeglądarce; gorsze dla utrzymania i Lovable |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002).

## Design

Źródło: projekt v2 od właściciela w `docs/00-intake/zrodla/design-v2/` (przegląd wyżej). Ustalone:
kolory, typografia, promienie, cienie i ruch z `tokens/` i `readme.md` (zgodne z dzisiejszą
aplikacją), układy z `ShellV2.jsx` i `MobileShell.jsx`, ekrany ról z plików `*V2.jsx`. Właściciel nie
musi niczego dostarczać do `docs/00-intake/zrodla/`; brakujące ekrany (matryca, telefon w panelach
biurowych, Start i Dostawy klienta B2B) powstają z komponentów designu jako założenia w kartach.

Dane przykładowe w prototypie: jeden adres e-mail na domenie firmy w ekranie oczekiwania (v1,
`ui_kits/craftos/Pending.jsx` i `_ds_bundle.js`) zastąpiony przy rozpakowaniu neutralnym
`uzytkownik@example.com`; pozostałe imiona, nazwy lokali i adresy to wymyślone dane ilustracyjne
(najczęstsze polskie nazwiska, nazwy jak „Lodziarnia Molo”), bez związku z kontami w seedzie.
Skan `gitleaks dir`: brak wycieków.

## Kroki ręczne właściciela

- Odpowiedź na paczkę 7 pytań (niżej), checkpoint specyfikacji i planu.
- Ręczny test lokalny wyglądu po kamieniach (odbiór formalny na podstawie CI).
- Nic w panelu Supabase ani w Lovable; publikacja w Lovable tylko decyzją właściciela.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak (W-69) | Minimum M. ADR w 04-plan: ADR-031 „Matryca uprawnień do widoków”. Wiadomo: role z `app_role`, jedna rola na użytkownika, dostęp do tras w `App.tsx`/`ProtectedRoute.tsx`, RLS danych przez `is_admin_or_ceo`/`has_role`; brak tabeli ustawień i dziennika zmian. Ustalone wejściowo (pytania 5–7): widok tak albo nie, wszystkie role poza admin (Prezes edytowalny), tylko zawężanie względem dostępu do danych, egzekwowanie w menu i trasach, RLS danych bez zmian, edycja tylko admin, historia zmian. Plan rozstrzyga: tabela i klucze widoków, RPC zapisu z optymistyczną blokadą, RLS tylko admin (ceo bez zapisu), historia tylko INSERT, rejestr widoków w kodzie, zachowanie aplikacji na starej bazie bez tabeli (Lovable), testy pozytywne i negatywne dla każdej roli. Ryzyko przyjęte do potwierdzenia (pytanie 6): ukrycie widoku nie odbiera dostępu do danych przez API |
| Płatności | nie | — |
| Dane osobowe | nie (bez nowych) | Numer zawiera nazwę punktu albo konta klienta, którą logistyka i kierowca widzą już dziś; historia matrycy zapisuje identyfikator administratora (widoczny tylko administratorowi) |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | tak (W-61, W-69) | Minimum M. ADR w 04-plan: ADR-030 „Numer zamówienia B2B” (kolumna, nadawanie w `submit_b2b_order` pod blokadą na dzień i nazwę, normalizacja, numery wsteczne, unikalność, GRANT bez zapisu z klienta, zgodność wstecz: stara aplikacja działa na nowym schemacie) i ADR-031 (tabele matrycy i historii). Wiadomo: jedyny INSERT do `b2b_orders` w `submit_b2b_order`; wzorzec `nastepny_numer_partii` (N7); 4 spec e2e zależne od dzisiejszego formatu. Migracje tylko lokalnie i w CI; stara baza bez zmian |
| Upload plików, integracje zewnętrzne | nie | Czcionka z repo zamiast Google Fonts zmniejsza zależność zewnętrzną |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy |
| Zmiana wyglądu wszystkich paneli (regresja przepływów) | do ustalenia | Minimum M. ADR w 04-plan: ADR-032 „Design v2: fundament i układy” (czcionka lokalna, tokeny, komponenty układu na shadcn, rejestr widoków wspólny z W-69, telefon w panelach biurowych, zgodność z Lovable). Wiadomo: tokeny bez zmian, zmienia się nawigacja we wszystkich 30 spec e2e przez pomocniki; łagodzi: pełne e2e na chromium i webkit w trzech rozmiarach, oczekiwania danych bez zmian (W-70/K1) |

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | ok. 10–12 (propozycja dla planu: numer B2B: migracja i RPC, wyświetlanie; fundament v2; rejestr widoków i matryca: baza, ekran; Admin v2; Magazyn v2; Logistyka v2; Produkcja v2; POS v2; B2B v2) |
| Kamienie (propozycja dla planu) | M15 „Dane i fundament”: W-61 (numer B2B) i W-62 (czcionka, tokeny, układy, rejestr widoków). M16 „Administrator i uprawnienia”: W-63 (panel Admina v2) i W-69 (matryca z historią). M17 „Panele ról”: W-64–W-68 (Magazyn, Logistyka i Kierowca, Produkcja, Punkt, Klient B2B). W-70 w każdym kamieniu. Plan rozstrzyga podział i kolejność |
| Czas kalendarzowy | 3–4 dni robocze z review i CI |
| Czas właściciela | ok. 1,5 h (paczka 7 pytań, checkpoint specyfikacji i planu, ręczny test lokalny po każdym z 3 kamieni) |

To zlecenie jest na granicy trybu L (przebudowa wyglądu całej aplikacji). Proponujemy M z
ograniczonym zakresem: tylko wygląd i układ istniejących funkcji, nowe funkcje z prototypu poza N12
(pytanie 3); przy odpowiedzi „nowe funkcje też w N12” zakres przekracza M i trzeba je wydzielić do
osobnego zlecenia albo czekać na tryb L (etap B).

## Tryb procesu

Tryb M (zlecono 2026-12-08T20:48Z): zlecenie zmienia model danych i RLS (numer zamówienia, matryca
uprawnień) i ma obszary ryzyka na „tak”, więc wymaga trybu M z ADR, jak N1–N11; zakres designu
ograniczony do wyglądu istniejących funkcji, żeby nie przejść w tryb L.

## Pytania do właściciela (paczka 1)

| Nr | Karta | Pytanie | Proponowana odpowiedź | Skutek wyboru |
|---|---|---|---|---|
| 1 | W-61 | Jak ma wyglądać numer zamówienia hurtowego | Osobny czytelny numer obok identyfikatora technicznego; data złożenia według czasu polskiego (nie data dostawy); nazwa punktu hurtowego klienta, a bez punktu nazwa konta; małe litery, bez polskich znaków, spacji i znaków specjalnych, najwyżej 30 znaków, np. 20261208_kawiarniatychy | Data dostawy zamiast złożenia: numer zależałby od pola, które klient może zostawić puste |
| 2 | W-61 | Kilka zamówień jednego dnia, stare zamówienia i zmiany | Kolejne zamówienia tego dnia z końcówką _2, _3; stare zamówienia dostają numery wstecznie; numer nigdy się nie zmienia (ani po zmianie nazwy klienta, ani daty) | „Bez numerów wstecz”: stare zamówienia zostają ze skrótem, dwa formaty na ekranach |
| 3 | W-62–W-68 | Czy nowe funkcje z prototypu v2 wchodzą w N12 (Przegląd firmy Prezesa, „Do produkcji”, pulpit i dziennik magazynu, przyjmowanie zwrotów z oceną, bilans mroźni z rezerwacjami, „Zamów ponownie”) | Nie: N12 zmienia wygląd i układ istniejących funkcji; nowe funkcje jako lista do backlogu i osobne zlecenie | „Tak”: kilka nowych wyliczeń i zapisów, nowe migracje i RLS, zakres trybu L |
| 4 | W-62, W-63, W-65 | Nawigacja i kolejność wdrożenia | Boczne menu w panelach biurowych (domyślny wariant prototypu); kierowca używa panelu Logistyki v2; wdrożenie w 3 kamieniach: dane i fundament, Administrator z matrycą, panele ról | Wariant „grupy u góry”: inne testy nawigacji, ta sama praca |
| 5 | W-69 | Co ustawia matryca i dla kogo | Dostęp do widoku albo zakładki (tak lub nie), bez rozróżnienia odczytu i zapisu; wszystkie role poza Administratorem, Prezes też; na start tylko w panelach, do których danych rola ma dostęp dziś | Rozróżnienie odczyt i zapis albo nadawanie ról w obcych panelach: zmiany zabezpieczeń bazy, kilka razy większy zakres |
| 6 | W-69 | Czy matryca ma też blokować dane w bazie | Nie w N12: ukrywa widok w menu i blokuje wejście do niego w aplikacji; zabezpieczenia danych w bazie bez zmian. Ryzyko: ktoś z wiedzą techniczną może nadal odczytać dane wyłączonego widoku, które jego rola widzi dziś | „Tak”: każda zakładka musi mieć własne zasady w bazie, przebudowa ok. 110 zasad i osobny kamień |
| 7 | W-69 | Kto zmienia matrycę i czy zapisywać historię | Tylko Administrator; każda zmiana w historii (kto, kiedy, widok, rola, włączono albo wyłączono), widocznej pod matrycą; wartości początkowe jak dziś | Bez historii: brak śladu, kto ograniczył dostęp |

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (pytanie, zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-61 (Z1–Z3) | Postać numeru, data, nazwa | Osobny numer, data złożenia czasu polskiego, nazwa punktu albo konta, normalizacja do 30 znaków | pytanie 1 |
| 2 | W-61 (Z4–Z6) | Końcówki, numery wsteczne, stałość | _2, _3; wstecznie; numer stały | pytanie 2 |
| 3 | W-61 (Z7) | Przykład „kawiarnitychy” | Reguła daje „kawiarniatychy” dla „Kawiarnia Tychy” | luka bez pytania |
| 4 | W-61 (Z8, Z9) | Notatka ruchu przy załadunku; numer u kierowcy | Nowe wpisy z numerem, stare bez zmian; numer w szczegółach dostawy do klienta hurtowego (jedna dostawa = jedno zlecenie = najwyżej jeden numer), dostawa do punktu bez numeru | luka bez pytania |
| 5 | W-62 (Z1), W-63 (Z1), W-64 (Z1), W-65 (Z2), W-66 (Z1), W-67 (Z1), W-68 (Z1) | Nowe funkcje z prototypu | Do backlogu; N12 tylko wygląd i układ | pytanie 3 |
| 6 | W-62 (Z2), W-63 (Z2), W-65 (Z1) | Wariant nawigacji, kierowca, kamienie | Boczne menu; kierowca w panelu Logistyki; 3 kamienie | pytanie 4 |
| 7 | W-62 (Z3), W-65 (Z3) | Telefon w panelach biurowych | Przycisk „Menu” z listą od dołu; logistyka i kierowca: dolny pasek | luka bez pytania |
| 8 | W-62 (Z4) | Czcionka | Inter z plików w aplikacji | luka bez pytania |
| 9 | W-62 (Z5) | Ekrany bez v2 | Bez zmian | luka bez pytania |
| 10 | W-63 (Z3, Z4) | Źródło „Wymaga uwagi” i kart pulpitu | Dzisiejsze alerty i liczniki; tylko wartości, które aplikacja liczy dziś | luka bez pytania |
| 11 | W-64 (Z2, Z3) | Pierwszy widok Magazynu, grupa Historia | Stan magazynu; bez grupy Historia w N12 | luka bez pytania |
| 12 | W-65 (Z4) | Zamówienia POS w kompletacji | Jak dziś | luka bez pytania |
| 13 | W-66 (Z2, Z3) | Panel rejestracji na telefonie, numer partii | Od dołu; numer partii bez zmian | luka bez pytania |
| 14 | W-67 (Z2, Z3) | Szeroki ekran Punktu, raport dzienny i PIN | Układ tabletu; raport i sprzedaż w „Więcej” | luka bez pytania |
| 15 | W-68 (Z2, Z3) | Start i Dostawy klienta, dzień dostawy | Zostają w pasku; dni jak dziś | luka bez pytania |
| 16 | W-69 (Z1–Z3) | Granularność, role, rozszerzanie | Widok tak albo nie; wszystkie role poza admin; tylko zawężanie | pytanie 5 |
| 17 | W-69 (Z4) | Egzekwowanie | Menu i trasy; RLS danych bez zmian; ryzyko przyjęte | pytanie 6 |
| 18 | W-69 (Z5, Z6) | Edycja, historia, wartości początkowe | Tylko admin; historia; jak dziś | pytanie 7 |
| 19 | W-69 (Z7, Z8, Z10) | Kiedy działa zmiana, rola bez widoków, długość historii | Po odświeżeniu albo do minuty; dozwolone z ostrzeżeniem; 50 ostatnich na ekranie | luka bez pytania |
| 20 | W-69 (Z9) | Wygląd matrycy (brak w designie) | Grupa „System”, tabela z przełącznikami z komponentów v2 | luka bez pytania |
| 21 | specyfikacja | Tryb M zamiast L | M z ograniczonym zakresem (pytanie 3) | luka bez pytania |
| 22 | specyfikacja | Adres e-mail w danych przykładowych designu | Zastąpiony neutralnym przy rozpakowaniu | luka bez pytania |
| 23 | specyfikacja | Pliki deklaracji typów z designu (`*.d.ts`) | Poza repo, bo eslint projektu lintuje każdy `*.ts`; opis propsów w `*.prompt.md` | luka bez pytania |
| 24 | specyfikacja | Priorytety | W-61, W-62, W-63, W-69, W-70 „musi”; W-64–W-68 „powinno” | luka bez pytania |
