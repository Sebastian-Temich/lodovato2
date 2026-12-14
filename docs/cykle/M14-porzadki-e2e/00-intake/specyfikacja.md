# Specyfikacja: N13 Porządki, zmiany na żywo i test całego łańcucha

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-09T11:25Z.

## Cel i kontekst

Problem: po N1–N12 aplikacja działa w każdym panelu osobno, ale:

1. Zmiana zapisana w jednym panelu nie pojawia się w innych otwartych panelach. Na żywo działa tylko
   status zamówienia u klienta hurtowego i stan punktów u administratora; listy dostaw odświeżają się
   co 30 s; mroźnia, kolejka Kompletacji, zapotrzebowania punktów i liczby prezesa wymagają
   przeładowania (analiza 2026-12-09, karta W-71, „Wejście”).
2. Backlog drobnych uwag ma 183 otwarte pozycje (`docs/backlog-drobne.md`). Triage 2026-12-09: 39
   nieaktualnych (zamyka orkiestrator na `main`), 12 błędów działania, 110 porządków technicznych, 14
   do decyzji właściciela albo nowych funkcji.
3. Nie ma testu, który przechodzi cały łańcuch biznesowy i trzyma kilka paneli otwartych naraz.

Stan obecny: karty analizy `docs/00-analiza/funkcje/F-01`–`F-26` i archiwa cykli
`docs/cykle/*/00-intake/` (ostatni: `docs/cykle/M13-n12-id-design-uprawnienia/`, W-61–W-70,
ADR-030–ADR-032).

Rezultat: zmiany między rolami widać w ciągu kilku sekund (W-71); naprawione błędy działania
(W-72–W-75) i dwie luki uprawnień (W-78); jeden test e2e przechodzi łańcuch od produkcji do analizy
stanów z siedmioma panelami otwartymi naraz (W-76); porządki techniczne (W-77). Błędy wykryte testem
łańcucha naprawiamy w N13 (W-76 R3).

### Numeracja

Wymagania od W-71 (N12 miało W-61–W-70). Kamienie od M18. Następny ADR: ADR-033. Ostatni PR/issue
przed N13: #139.

## Użytkownicy

| Grupa | Potrzeba | Uprawnienia |
|---|---|---|
| Produkcja | Rejestruje partie, widzi mroźnię na bieżąco | Bez zmian |
| Magazyn | Widzi stan mroźni na bieżąco, wydaje do punktów | Bez zmian; bez zmiany zamówień hurtowych (W-78) |
| Logistyka | Widzi nowe zamówienia i zapotrzebowania od razu, kompletuje, ładuje, przydziela trasy | Bez zmian |
| Kierowca | Widzi nowe punkty trasy od razu, potwierdza dostawy | Bez zmian |
| Kierownik punktu | Inwentaryzacja, odbiór dostaw, stan punktu na bieżąco | Tylko swój punkt i tylko z rolą kierownika (W-78) |
| Klient hurtowy | Zamawia, widzi etapy i dostawy na bieżąco | Bez zmian |
| Administrator, prezes | Pulpit, stany, zamówienia i trasy na bieżąco; archiwizacja tras | Archiwizacja tras wszystkich kierowców (W-73) |

## Zakres

W zakresie:

- Zmiany na żywo w widokach łańcucha (W-71).
- Błędy: kolumna „W trasie” (W-72), archiwizacja tras (W-73), pojemność punktu (W-74), drobne błędy
  ekranów B1–B12 (W-75).
- Luki uprawnień: kierownik punktu i magazyn (W-78).
- Test e2e całego łańcucha z panelami otwartymi naraz (W-76) i naprawa wykrytych błędów.
- Porządki techniczne (W-77).

Poza zakresem:

- Produkcja, publikacja w Lovable, zmiany w starej bazie w chmurze.
- Funkcje z prototypu v2 (lista w `docs/cykle/M13-n12-id-design-uprawnienia/wydanie/produktowa/N12.md`,
  „Funkcje prototypu v2 do backlogu”), rozszerzenia matrycy uprawnień, wyszukiwanie po numerze
  zamówienia, numery zamówień punktów.
- Pozycje backlogu do decyzji właściciela (14): konta z migracji ADR-004 i prawdziwe adresy w
  migracji przy przyszłej produkcji; kolumna „powód korekty” w Dzienniku; limit prób PIN-u; walidacja
  braków w bazie; produkty suche w kompletacji; inwentaryzacja punktu bez lodów; historia partii
  „dzień po dniu”; wygląd Auto, Tras i Zwrotów według v2; podniesienie wersji głównych eslint i
  recharts; wymagania dokumentacji wydania dla zleceń N; pozostałe pozycje macierzy uprawnień.
- Powiadomienia wyskakujące i dźwięki przy zmianach (W-71 Z1).

## Wymagania

### W-71: Zmiany na żywo między rolami (musi)

Jako pracownik dowolnej roli łańcucha chcę widzieć zmiany innych osób bez przeładowania strony, aby
pracować na aktualnym stanie.

- Given dwa panele otwarte jednocześnie, when w jednym powstaje partia, zamówienie, zapotrzebowanie,
  zmiana etapu, trasa albo dostawa, then drugi panel pokazuje ją w ciągu kilku sekund (karta W-71,
  K1–K5).

### W-72: Kolumna „W trasie” w Kompletacji (musi)

Jako logistyk chcę widzieć w Kompletacji zamówienia w drodze, aby wiedzieć, co jeszcze nie dotarło.

- Given zamówienie załadowane albo zapotrzebowanie na trasie, when Kompletacja, then kafelek jest w
  „W trasie” do potwierdzenia dostawy (karta W-72).

### W-73: Archiwizacja tras przez administratora i prezesa (musi)

Jako administrator albo prezes chcę archiwizować i przywracać punkty tras każdego kierowcy, aby
porządkować widoki, a przy nieudanym zapisie dostać błąd.

- Given punkt trasy innego kierowcy, when administrator archiwizuje, then zapis przechodzi; given
  zapis bez zmiany, then komunikat błędu (karta W-73).

### W-74: Pojemność punktu w konfiguracji punktów (musi)

Jako administrator chcę, żeby pole pojemności pokazywało i zapisywało wartość wybranego punktu, aby
nie nadpisać innego punktu.

- Given punkty A i B, when przełączam A na B, then pole pokazuje pojemność B i nic się nie zapisuje
  (karta W-74).

### W-75: Drobne błędy ekranów (powinno)

Jako użytkownik chcę, żeby ekrany pokazywały poprawne teksty, liczby i stany, aby im ufać.

- Given każda pozycja B1–B12 z karty, when ekran, then zachowanie „Po zmianie” (karta W-75).

### W-76: Test całego łańcucha z panelami otwartymi naraz (musi) (bez karty: wymaganie testowe)

Jako właściciel chcę jednego testu, który przechodzi cały łańcuch od produkcji do analizy stanów
i sprawdza aktualizację na żywo, aby wiedzieć, że całość działa razem.

Reguły:

- R1: Jeden plik spec (`e2e/lancuch/`), tryb szeregowy, tylko chromium (decyzja właściciela w
  briefie); pozostałe e2e bez zmian w chromium i webkit.
- R2: Siedem kontekstów przeglądarki otwartych przez cały test, każdy zalogowany raz na własne konto
  z fikstury: produkcja, magazyn, logistyka, kierowca, kierownik punktu, klient hurtowy, prezes. Po
  zalogowaniu i otwarciu widoku bez `reload()` i bez ponownej nawigacji do sprawdzenia zmian.
- R3: Błąd wykryty testem naprawiamy w N13, jeśli mieści się w istniejącej funkcji; nowa funkcja
  trafia do backlogu jako decyzja właściciela (założenie Z1 specyfikacji).
- R4: Dane syntetyczne z fikstur (unikalne smaki, punkt, klient), sprzątanie po teście; bez danych z
  seeda kont produkcyjnych, haseł ani e-maili w kodzie testu poza fiksturą kont.
- R5: Czas: partia „dojrzała” wstawiona z datą produkcji sprzed ponad 18 h; świeża partia z ekranu
  produkcji przechodzi ścieżkę z dialogiem „mimo to”; test pomija okno ±15 min wokół północy czasu
  polskiego.

Kryteria:

- W-76/K1: Given siedem paneli otwartych, when produkcja rejestruje partię, then „Stan magazynu”,
  „Stan mroźni” logistyki i „Mroźnia” oraz „Stan globalny” prezesa pokazują nową ilość bez
  przeładowania (do 15 s).
- W-76/K2: Given katalog klienta hurtowego, when klient składa zamówienie z datą dostawy na dziś,
  then Kompletacja logistyki i „Zamówienia B2B” prezesa pokazują zamówienie z numerem
  `RRRRMMDD_nazwa` bez przeładowania, a dostępność w katalogu spada o zarezerwowaną ilość.
- W-76/K3: Given inwentaryzacja punktu z brakiem, when kierownik wysyła, then Kompletacja i
  „Zamówienia POS” oraz „Stan POS” prezesa pokazują zapotrzebowanie i stan bez przeładowania.
- W-76/K4: Given oba zamówienia w Kompletacji, when logistyk przyjmuje, kompletuje, ładuje i
  przydziela trasę kierowcy, then klient widzi kolejne etapy, kierowca widzi oba punkty na trasie, a
  kafelki są w kolumnie „W trasie” (W-72) bez przeładowania.
- W-76/K5: Given trasa kierowcy, when kierowca potwierdza obie dostawy z podpisem, then „Dostawy”
  punktu i klienta pokazują dostawę do odbioru, a po odbiorze stan punktu rośnie o dostarczoną
  ilość bez przeładowania.
- W-76/K6: Given koniec łańcucha, when prezes patrzy na Pulpit, „Stan globalny” i „Mroźnię”, then
  liczby zgadzają się z sumą ruchów testu (mroźnia: +partia −wydania; punkt: +dostawa) bez
  przeładowania.
- W-76/K7: Given job CI `e2e`, when test łańcucha, then przechodzi bez `test.fail()`, `test.fixme` i
  `test.skip` poza oknem północy (R5), w limicie 10 min.

### W-77: Porządki techniczne (powinno) (bez karty: zmiany bez skutku dla użytkownika)

Jako właściciel chcę uporządkować zaległości techniczne z backlogu, aby kolejne zlecenia były tańsze i
bezpieczniejsze.

Zakres (grupy z triage backlogu 2026-12-09; numery wierszy `backlog-drobne.md` w nawiasach):

1. Sprawdzanie typów testów: osobny `tsconfig` dla `tests/` i `e2e/` w `pnpm typecheck` i poprawka
   błędu w `e2e/fikstury/dane-operacje.ts:604` (13, 23, 31, 40, 42, 52, 53, 126, 159, 174, 181).
2. Próg `lint:prog` na wartość bieżącą (147 albo niższą po zmianach N13) (51, 78, 113, 128, 163,
   169, 192, 196).
3. Dostępność: etykiety przycisków kosza i list wyboru w panelu administratora, `htmlFor` w
   formularzach, „Więcej” z `aria-haspopup`/`aria-expanded`, polskie „Zamknij” w `sheet.tsx`, opis
   dialogu edycji zamówienia, kolejność nagłówków (35, 123, 148, 151, 157, 179, 194).
4. Martwy kod: `src/pages/DriverDashboard.tsx` bez trasy, `PinPadModal`, `DailyReportForm`,
   `SalesPanel`, `ReportShortageForm`, `OrderHistory.tsx`, `ROLE_ROUTES`, nieużywane zapytania i
   gałęzie, nieaktualne komentarze i mapy w e2e (86, 137, 166, 167, 168, 173, 182, 187, 190, 191).
5. Baza: usunięcie starych `submit_pos_inventory` i `submit_pos_inventory_v2` z 5 argumentami (krok
   contract, osobna migracja), zdublowane polityki `profiles`, brakujące indeksy (`delivery_items
   (delivery_point_id)` i z N10), komunikat bazy w odpowiedzi 500 `update-b2b-order` (29, 30, 92, 94,
   95, 119).
6. Repo i konfiguracja: `supabase/.temp/` w `.gitignore` i poza repo, `[inbucket]` → zgodnie z CLI,
   `.env.example` z komentarzem zmiennych testów (`SUPABASE_ANON_KEY`, `BASE_URL`) bez wartości (11,
   12, 18, 19, 22).
7. E2E: niestabilne lokatory F-15/K3 i nieaktualne komentarze (56, 111, 112, 115, 127, 133, 134, 136,
   180).

Reszta grup C z triage (np. chunk Vite, tokeny kolorów, teksty w komponentach, advisors, job `baza`
na `main`, dokumentacja ADR) zostaje w backlogu.

Kryteria:

- W-77/K1: Given `pnpm typecheck`, when CI, then sprawdza `src/`, `tests/` i `e2e/` i przechodzi.
- W-77/K2: Given `pnpm lint:prog`, when CI, then próg równa się liczbie błędów po N13 i nie rośnie.
- W-77/K3: Given ekrany z punktu 3, when testy komponentów `getByRole`/`getByLabelText`, then każdy
  przycisk i pole ma nazwę dostępną.
- W-77/K4: Given martwe pliki z punktu 4, when `grep` w `src/`, then brak plików i importów; build i
  testy zielone.
- W-77/K5: Given migracja contract, when job `baza`, then istnieje tylko `submit_pos_inventory_v2`
  z 6 argumentami, pgTAP sprawdza brak pozostałych (celowa zmiana oczekiwań `katalog.sql`, dziś linie
  478–479, i testów `rpc_pos_inventory.sql` starych wersji), a stara aplikacja (ekran woła tylko
  6-argumentową) działa.
- W-77/K6: Given `git ls-files supabase/.temp`, when po zmianie, then pusto.

### W-78: Domknięcie dwóch luk uprawnień (musi)

Jako właściciel chcę, żeby kierownik punktu działał tylko w swoim punkcie z aktualną rolą, a magazyn
nie zmieniał zamówień hurtowych, aby uprawnienia odpowiadały pracy ról.

- Given kierownik punktu A, when zapis dla punktu B, then odmowa; given magazyn, when zmiana
  zamówienia hurtowego, then odmowa (karta W-78).

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-71 | `funkcje/W-71.md` | pelna | Bez zmian wyglądu (design v2 z N12) |
| W-72 | `funkcje/W-72.md` | skrocona | `Logistyka v2.html`, `LogisticsV2.jsx` (kolumny Kompletacji) |
| W-73 | `funkcje/W-73.md` | pelna | Bez zmian wyglądu |
| W-74 | `funkcje/W-74.md` | skrocona | Bez zmian wyglądu |
| W-75 | `funkcje/W-75.md` | skrocona | Bez zmian wyglądu |
| W-76 | bez karty: wymaganie testowe | — | — |
| W-77 | bez karty: zmiany bez skutku dla użytkownika | — | — |
| W-78 | `funkcje/W-78.md` | pelna | Bez zmian wyglądu |

## Lista startowa

Rzeczy zewnętrzne od właściciela: `docs/00-intake/lista-startowa.md`. N13 nie potrzebuje nowych kont,
kluczy ani materiałów (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiany w migracjach, `src/` i testach.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | Vitest i Testing Library (hooki odświeżania, W-74, W-75, dostępność); pgTAP (job `baza`: publikacja realtime, polityki W-73 i W-78 z testami negatywnymi, contract funkcji inwentaryzacji); integracja (job `integracja`: archiwizacja przez prezesa); e2e Playwright 1.61.1 (job `e2e`: test łańcucha w chromium, pozostałe w chromium i webkit) |
| Dodatkowe punkty DoD | Test łańcucha bez oznaczeń oczekiwanej porażki. Dotychczasowe e2e i pgTAP bez zmiany oczekiwań poza celowymi zmianami: `rls_macierz.sql` (`admin`/`ceo` × `delivery_points` UPDATE archiwum, W-73/K6; `warehouse` × `b2b_orders` UPDATE i nowe przypadki `pos_leader`, W-78/K4), `katalog.sql` (polityki i funkcje zmienione w W-73, W-78 i usunięte `submit_pos_inventory*`, W-77/K5), `rls_logistyka_b2b.sql` (strażnik bez `warehouse`, W-78/K4), fikstura `e2e/fikstury/dane-admin.ts:906` (W-73/K6). Każda zmiana oczekiwania opisana w raporcie zadania |
| Ograniczenia runnera | E2E, integracja i realtime tylko w CI (lokalny Supabase w runnerze); siedem kontekstów chromium w jednym jobie zwiększa czas `e2e` |
| Kroki ręczne właściciela | Checkpoint specyfikacji i planu, odbiór; opcjonalnie lokalny podgląd dwóch paneli obok siebie |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Kontrakt z `AGENTS.md` bez zmian: Supabase Realtime (Postgres Changes) z `@supabase/supabase-js` już w projekcie, invalidacja kluczy TanStack Query, polling 30 s jako zapas; migracje SQL dla publikacji i polityk; Playwright z wieloma kontekstami | Wszystko jest już w zależnościach; realtime działa dziś dla B2B i punktów, więc rozszerzamy istniejący wzorzec |
| Alternatywa | Sam polling (`refetchInterval`) na każdym widoku łańcucha | Prostsze i bez publikacji w bazie, ale zmiana widoczna dopiero po 15–30 s i stałe obciążenie bazy zapytaniami; właściciel wybrał realtime w briefie |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002). Uwaga na
przyszłą produkcję: realtime wymaga dopisania tabel do publikacji także w bazie docelowej (migracja
N13), co zapisuje plan wdrożenia.

## Design

N13 nie zmienia wyglądu: ekrany według designu v2 z N12
(`docs/cykle/M13-n12-id-design-uprawnienia/00-intake/zrodla/design-v2/`). Kolumna „W trasie” ma już
układ z `Logistyka v2.html`. Właściciel nie dostarcza materiałów.

## Kroki ręczne właściciela

- Checkpoint specyfikacji (ta specyfikacja i karty) i planu.
- Odbiór na podstawie CI; podgląd lokalny opcjonalny.
- Nic w panelu Supabase ani w Lovable; publikacja w Lovable tylko decyzją właściciela.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak (W-73, W-78, W-71) | Minimum M. ADR w 04-plan: ADR-034 „Uprawnienia N13”. Wiadomo: `delivery_points` bez polityki UPDATE dla `admin`/`ceo`; `is_pos_leader_for_location` sprawdza tylko przypisanie; strażnik `b2b_orders` przepuszcza `warehouse`. Plan rozstrzyga: polityka czy RPC archiwizacji, ograniczenie kolumn, warunek roli w funkcji pomocniczej i RPC SECURITY DEFINER, testy pozytywne i negatywne każdej roli. Realtime respektuje RLS SELECT: zdarzenia dostaje tylko rola, która widzi wiersz (W-71/K3) |
| Płatności | nie | — |
| Dane osobowe | nie (bez nowych) | Zdarzenia realtime niosą wiersze, które rola już widzi; `REPLICA IDENTITY FULL` tylko tam, gdzie konieczne |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | tak (W-71, W-73, W-77, W-78) | Minimum M. ADR w 04-plan: ADR-033 „Odświeżanie na żywo” (tabele w publikacji, `REPLICA IDENTITY`, wspólny mechanizm subskrypcji, zapas pollingu, zgodność ze starą aplikacją) i ADR-034 (polityki). Contract funkcji `submit_pos_inventory*` (W-77) zgodny wstecz: ekran woła tylko wersję 6-argumentową. Migracje tylko lokalnie i w CI |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy |
| Obciążenie i stabilność (wiele subskrypcji, długi test e2e) | do ustalenia | ADR-033: jeden kanał na panel z filtrami, łączenie invalidacji w krótkim oknie; test łańcucha tylko chromium, `retries` jak w CI, limit 10 min |

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 9–11 (kamienie: M18 błędy i uprawnienia, M19 zmiany na żywo, M20 test łańcucha i porządki) |
| Czas kalendarzowy | 1–2 dni pracy agentów |
| Czas właściciela | około 30 min (dwa checkpointy i odbiór) |

## Tryb procesu

Tryb M: zlecenie zmienia polityki RLS i publikację bazy (obszary ryzyka) i ma więcej niż 3 zadania.
Zlecono 2026-12-09T11:25Z (UTC).

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| S-Z1 | W-76 | Co z błędem wykrytym testem łańcucha, który wymaga nowej funkcji? | Naprawa w N13, gdy mieści się w istniejącej funkcji; nowa funkcja do backlogu jako decyzja właściciela | luka bez pytania |
| W-71 Z1 | W-71 | Powiadomienie wyskakujące przy nowej rzeczy? | Nie: tylko zmiana list i liczb | pytanie 1, potwierdzone przez właściciela 2026-12-09 |
| W-71 Z2 | W-71 | Zachowanie przy zerwanym połączeniu na żywo | Odświeżanie co 30 s i od razu po powrocie połączenia, bez komunikatu | pytanie 2, potwierdzone przez właściciela 2026-12-09 |
| W-71 Z3 | W-71 | Co znaczy „na bieżąco” | Do 5 s; test z zapasem do 15 s | pytanie 3, potwierdzone przez właściciela 2026-12-09 |
| W-72 Z1 | W-72 | Jak długo kafelek jest w „W trasie” | Od załadunku albo przydziału trasy do potwierdzenia dostawy, bez względu na dzień | luka bez pytania |
| W-73 Z1 | W-73 | Prezes archiwizuje trasy jak administrator | Tak, trasy wszystkich kierowców | pytanie 4, potwierdzone przez właściciela 2026-12-09 |
| W-73 Z2 | W-73 | Brak zmiany przy archiwizacji we wspólnym menu | Zawsze komunikat błędu, także dla innych rekordów | luka bez pytania |
| W-74 Z1 | W-74 | Zapis przy wyjściu z pola bez zmiany | Nie zapisuje | luka bez pytania |
| W-75 Z1 | W-75 | Wyłączony kafel pulpitu | Wyszarzony | luka bez pytania |
| W-75 Z2 | W-75 | Która liczba złożonych zamówień | Hurtowe „złożone”, bez anulowanych | pytanie 5, potwierdzone przez właściciela 2026-12-09 |
| W-78 Z1 | W-78 | Magazyn a zmiana zamówień hurtowych | Bez żadnej zmiany | pytanie 6, potwierdzone przez właściciela 2026-12-09 |
| W-78 Z2 | W-78 | Kierownik punktu a ruchy z innym punktem | Tylko ruchy z udziałem jego punktu | luka bez pytania |
