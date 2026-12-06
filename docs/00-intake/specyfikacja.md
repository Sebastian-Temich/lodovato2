# Specyfikacja: N6 Dostawy i potwierdzanie odbioru

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-06T00:40Z.

## Cel i kontekst

Problem: dostawa kończy się dziś w połowie. Częściowa dostawa i „Nie dostarczono” w zakładce „Auto”
dają „Błąd przy potwierdzeniu”, bo baza zna dla punktu trasy tylko stany „oczekuje” i „dostarczone”
(B-405). Kierowca, potwierdzając dostawę, od razu potwierdza też odbiór za odbiorcę, więc lista
„Dostawy do potwierdzenia” w punkcie i u klienta hurtowego jest zawsze pusta (B-502), choć właściciele
widzieli na pokazie 03.03 przebieg dwuetapowy (W-T31). Gdy odbiorca jednak potwierdza odbiór,
zapotrzebowanie punktu albo zamówienie hurtowe po cichu zostaje „w drodze” (B-503, B-505), a klient
hurtowy w ogóle nie widzi swoich dostaw, bo ekran szuka punktu starego rodzaju (B-504). Do tego
błędy zapisu stanu przy dostawie giną, a ekran pokazuje sukces (B-614).

Stan obecny: `docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (wiersze B-405, B-502–B-505,
B-614 i N6 w „Kolejności napraw”), `docs/00-analiza/watki-z-rozmow.md` (W-T30, W-T31, „Otwarte
pytania” pkt 4), karty `docs/00-analiza/funkcje/F-17.md` („Auto”), `F-18.md` („Moja Trasa”),
`F-23.md` (potwierdzanie odbioru). Poprzednie cykle: `docs/cykle/M4-n3-polityki-zapisu/` (W-13,
ADR-010: strażnik odbiorcy dostawy, odbiorca zmienia tylko potwierdzenie odbioru),
`docs/cykle/M5-n4-rpc-i-granty/` (ADR-013–ADR-015: polityki `to authenticated`, granty bez `anon`),
`docs/cykle/M6-n5-logistyka-b2b/` (W-22–W-27, ADR-016–ADR-018: logistyka i kierowca ustawiają
zamówieniu „dostarczone”, strażnik `b2b_orders`, klient tylko anuluje złożone zamówienie).

Kto i skąd zapisuje te dane (z kodu `src/`):

| Dane | Ekran (trasa) | Hook | Operacja | Dziś |
|---|---|---|---|---|
| Dostawa z auta logistyka | „Auto” (`/logistics`) | `useConfirmLogisticsDelivery` | UPDATE `delivery_points` (`status` `delivered`/`partial`/`failed`, `recipient_confirmed`), INSERT `inventory_moves`, UPDATE `b2b_orders`/`pos_requests` `delivered` | `partial`, `failed`: CHECK odrzuca (B-405); potwierdza odbiór za odbiorcę (B-502); błędy stanu ignorowane (B-614) |
| Dostawa kierowcy | „Moja Trasa” (`/logistics`), `/driver` | `useConfirmDelivery` | UPDATE `delivery_points` (`delivered`, `recipient_confirmed=true`), INSERT `inventory_moves`, UPDATE `b2b_orders`/`pos_requests` | potwierdza odbiór za odbiorcę (B-502); zapotrzebowanie punktu: 0 wierszy; błędy ignorowane (B-614) |
| Lista do potwierdzenia | `/pos` „DOSTAWY”, `/b2b` „Dostawy” | `useIncomingDeliveries`, `useB2BLocation` | SELECT `delivery_points` `delivered` i niepotwierdzone; `pos_locations` `type='b2b'` | zawsze pusta (B-502); klient: „Brak przypisanej lokalizacji B2B” (B-504) |
| Potwierdzenie odbioru | j.w. | `useConfirmReceipt` | UPDATE `delivery_points` (`recipient_confirmed`), UPDATE `pos_requests`/`b2b_orders` `delivered` | stan: 0 wierszy bez błędu (B-503, B-505) |

Rezultat: logistyk zapisuje częściową dostawę i „Nie dostarczono” (W-28); dostawa czeka na
potwierdzenie odbiorcy (W-29); potwierdzenie odbioru domyka zapotrzebowanie i zamówienie (W-30);
klient hurtowy widzi swoje dostawy (W-31); błąd zapisu przy dostawie i odbiorze nie ginie (W-32).
Testy, które w M1 dokumentowały te luki jako oczekiwane porażki, są zwykłymi zielonymi testami (W-33).

Ustalenia wejściowe (`docs/decyzje.md`): stara baza w chmurze bez zmian, repo publiczne, bez
publikacji w Lovable (2026-12-05); sprawdzenie ręczne dopiero po wszystkich naprawach (2026-12-05);
odbiorca zmienia tylko potwierdzenie odbioru, reguły wartości dostaw rozstrzyga N6 po W-T31
(akceptacja i intake N3, PR #40); kierowca oznacza „dostarczone” zamówienie ze swojego punktu trasy
bez przesądzania W-T31 (akceptacja N5, PR #52). W-T31 nie jest rozstrzygnięty w `decyzje.md`:
pytanie 1.

### Numeracja wymagań

Wymagania N6 zaczynają się od W-28: W-27 to wymaganie testowe N5 (bez karty, kryteria `W-27/K1..K8`
w zamkniętym zadaniu #55), a kryteria `W-NN/Kn` w zamkniętych issue zostają.

## Ograniczenia (decyzje właściciela, obowiązujące)

- Produkcja zostaje w Lovable; agent nie edytuje ani nie publikuje w Lovable.
- Stara baza Supabase w chmurze bez zmian: migracja N6 działa tylko lokalnie i w CI. Jeśli Lovable po
  synchronizacji zaproponuje zastosowanie migracji, właściciel jej nie zatwierdza.
- ADR-005 (wyjątek od Zasady M1 dla zakresu autoryzacji planu), ADR-010, ADR-016, ADR-017 i ADR-018
  (jedna migracja zgodna wstecz, niestosowana w chmurze) obowiązują.
- Zmiany ekranów tylko zgodne ze starą bazą (pytanie 2): ekran nie woła nowych funkcji ani tabel, bo
  po publikacji w Lovable działałby na starej bazie. B-504 nie ma naprawy w bazie, a B-502 i B-614
  wymagają zmiany zapisu w ekranie. W N1–N5 frontend się nie zmieniał; N6 to pierwsza zmiana `src/`.
- Odbiór bez ręcznych scenariuszy: scenariusze odbioru N6 są weryfikowane w CI.
- Repo publiczne: w dokumentach i testach żadnych haseł, PIN-ów, e-maili kont testowych, sekretów ani
  danych osobowych.

## Użytkownicy

| Grupa | Potrzeba | Dostęp po zmianie |
|---|---|---|
| Logistyka | Dostawa z auta: pełna, częściowa, nieudana | Zapis stanów „częściowa” i „nie dostarczono” (W-28); bez potwierdzania odbioru za odbiorcę (W-29); zamówienia jak po N5 |
| Kierowca | Dostawa w „Moja Trasa” | Bez potwierdzania odbioru za odbiorcę (W-29); zamówienia jak po N5 |
| Kierownik punktu | Lista „Dostawy do potwierdzenia”, potwierdzenie odbioru | Potwierdza tylko z „nie” na „tak” (W-29); domyka powiązane zapotrzebowanie „w drodze” (W-30) |
| Klient hurtowy | Zakładka „Dostawy”, potwierdzenie odbioru | Widzi dostawy do swojego punktu (W-31); domyka powiązane zamówienie „w drodze” (W-30); anulowanie jak po N5 |
| Administrator, Prezes | Pełne zarządzanie | Jak dziś |
| Magazyn, produkcja | Swoje panele | Jak dziś |
| Konto bez roli, osoba niezalogowana | Ekran oczekiwania, logowanie | Jak po N4: brak dostępu |

## Zakres

W zakresie:

- stany punktu trasy „częściowa” i „nie dostarczono” (W-28, B-405);
- dwuetapowe potwierdzenie: kierowca i logistyk nie potwierdzają odbioru za odbiorcę, lista
  „Dostawy do potwierdzenia” obejmuje dostawy pełne i częściowe, odbiorca tylko potwierdza (W-29,
  B-502, W-T31);
- domknięcie zapotrzebowania i zamówienia „w drodze” przez odbiorcę przy potwierdzeniu (W-30, B-503,
  B-505);
- zapytanie o punkt klienta hurtowego obu rodzajów (W-31, B-504);
- sprawdzanie błędu każdego zapisu przy dostawie i odbiorze (W-32, B-614 częściowo);
- jedna nowa migracja zgodna wstecz (istniejące pliki migracji i sygnatury funkcji bez zmian),
  zmiany hooków `useDeliveries.ts`, `useLogistics.ts`, `useIncomingDeliveries.ts` i
  `B2BDashboard.tsx` zgodne ze starą bazą, przepisanie testów z tymi B-NNN z oczekiwanej porażki na
  zwykłe testy, nowe asercje pozytywne i negatywne (W-33);
- „Było → ma być” w kartach stanu obecnego F-17, F-18, F-23.

Poza zakresem:

- przeniesienie towaru na stan odbiorcy dopiero po jego potwierdzeniu (wariant B pytania 1);
- zgłaszanie rozbieżności i reklamacje, termin na potwierdzenie, przypomnienia, automatyczne
  potwierdzenie (pytanie 7);
- stan „dostarczone częściowo” zamówienia i zapotrzebowania, dalsza obsługa niewydanego towaru
  (pytanie 5);
- wspólny zapis dostawy w jednej transakcji (funkcja bazy) i wykrywanie zapisów bez zmienionego wiersza
  (B-614 reszta, B-611–B-613: N7 albo nowa baza produkcyjna; pytanie 4);
- wymaganie podpisu przy dostawie (W-T30), częściowa dostawa w „Moja Trasa”;
- data „dziś” w czasie polskim (B-602, N8);
- stosowanie migracji w starej bazie w chmurze, publikacja w Lovable.

## Wymagania

### W-28: Częściowa dostawa i „Nie dostarczono” zapisują się (musi)

Jako logistyk chcę zapisać częściową dostawę i „Nie dostarczono”, aby stan auta i odbiorcy odpowiadał
temu, co faktycznie wydałem.

- Given dostawa 4 szt., when „Częściowa dostawa” 2 z 4, then punkt „częściowa”, 2 szt. u odbiorcy, 2
  szt. na aucie (B-405).
- Given dostawa, when „Nie dostarczono”, then punkt „nie dostarczono”, towar na aucie (B-405).

### W-29: Dostawa czeka na potwierdzenie odbiorcy (musi)

Jako odbiorca (kierownik punktu, klient hurtowy) chcę potwierdzić odbiór dostawy, którą kierowca
oznaczył jako dostarczoną, aby było wiadomo, że towar do mnie dotarł.

- Given kierowca potwierdził dostawę do punktu, when kierownik otwiera „DOSTAWY”, then widzi „1 do
  potwierdzenia” i dostawę na liście (B-502).
- Given odbiorca potwierdził odbiór, when próbuje go cofnąć z pominięciem aplikacji, then odmowa.

### W-30: Potwierdzenie odbioru domyka zapotrzebowanie punktu i zamówienie hurtowe (musi)

Jako odbiorca chcę, żeby potwierdzenie odbioru oznaczało moje zapotrzebowanie albo zamówienie jako
dostarczone, aby stan w aplikacji był zgodny z rzeczywistością.

- Given zapotrzebowanie „w drodze” z dostarczoną dostawą, when kierownik potwierdza odbiór, then
  „dostarczone” (B-503).
- Given zamówienie hurtowe „w drodze” z dostarczoną dostawą, when klient potwierdza odbiór, then
  „dostarczone” (B-505).
- Given zamówienie albo zapotrzebowanie niepowiązane z dostawą odbiorcy, when odbiorca zmienia stan,
  then odmowa albo brak zmiany.

### W-31: Klient hurtowy widzi swoje dostawy w zakładce „Dostawy” (musi)

Jako klient hurtowy chcę widzieć dostawy do mojego punktu, aby potwierdzić ich odbiór.

- Given klient z punktem hurtowym i dostawą do potwierdzenia, when otwiera „Dostawy”, then widzi ją i
  potwierdza odbiór (B-504).

### W-32: Błąd zapisu przy dostawie i potwierdzeniu odbioru nie ginie (powinno)

Jako logistyk, kierowca albo odbiorca chcę zobaczyć komunikat błędu, gdy część zapisu się nie uda,
aby nie uważać niepełnej dostawy za zakończoną.

- Given zapis stanu zamówienia zwraca błąd, when potwierdzam dostawę albo odbiór, then widzę
  komunikat błędu ekranu zamiast sukcesu (B-614 częściowo).

### W-33: Testy N6 jako zwykłe testy regresji (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby testy luk N6 były zwykłymi zielonymi testami, a nowe reguły miały testy
pozytywne i negatywne, aby powrót luki albo zbyt szerokie uprawnienia czerwieniły CI.

- W-33/K1: Given `e2e/`, when zmiana jest gotowa, then F-17/K2, F-17/K3 (B-405) oraz „F-23/K1 B-502”,
  „F-23/K2 B-503”, „F-23/K2 B-504”, „F-23/K2 B-505” są zwykłymi testami bez `test.fail()`, a test
  „F-23/K1” stanu faktycznego jest usunięty albo zastąpiony (W-29/K2); B-505 sprawdza status przez
  ekran (uwaga z backlogu, review PR #25); wszystkie zielone w jobie `e2e` (chromium i webkit).
- W-33/K2: Given `supabase/tests/`, when zmiana jest gotowa, then asercje kryteriów W-28–W-30 (z B-NNN
  albo W-NN w nazwie) istnieją jako zwykłe testy i są zielone w jobie `baza`: każda nowa reguła ma test
  pozytywny i co najmniej jeden negatywny, w tym konto bez aktualnej roli. Negatywne asercje według
  mechanizmu: wiersz niewidoczny dla zapisu przez RLS (cudze dane, wiersz niepowiązany, konto bez
  aktualnej roli) sprawdza 0 zmienionych wierszy i niezmienione dane; odrzucenie przez strażnika
  (trigger), WITH CHECK albo CHECK sprawdza błąd (`42501`, naruszenie polityki albo `23514`) i
  niezmienione dane, a nie tylko brak zmiany; pominięcie potwierdzenia od kierowcy (W-29/K5) sprawdza
  brak błędu i niezmienione potwierdzenie.
- W-33/K3: Given `rls_macierz.sql`, when zmiana jest gotowa, then zmieniają się tylko komórki z kart:
  UPDATE `pos_requests` dla `pos_leader` i UPDATE `b2b_orders` dla `b2b_client` (sondy plan dostosowuje
  do warunków W-30, z opisem w raporcie); komórki pozostałych tożsamości są takie jak na
  `origin/main`, a `anon` ma „nie” wszędzie.
- W-33/K4: Given `katalog.sql`, when zmiana jest gotowa, then sumy md5 i listy obiektów spoza N6 mają
  tę samą wartość co na `origin/main` (wzorzec N2–N5), a nowe funkcje SECURITY DEFINER, jeśli plan je
  doda, nie mają EXECUTE dla PUBLIC i `anon`.
- W-33/K5: Given oznaczenia innych błędów (np. B-114, B-401, B-501, B-602), when zmiana jest gotowa,
  then zostają bez zmian względem `origin/main`.
- W-33/K6: Given pełny przebieg CI na PR, when joby `lint`, `typecheck`, `test`, `baza`, `integracja`,
  `e2e` (chromium, webkit), `gitleaks` się kończą, then wszystkie są zielone, `lint:prog` nie
  przekracza progu, a `db advisors` nie ma nowych ostrzeżeń względem ostatniego przebiegu na `main`.
- W-33/K7: Given karty stanu obecnego F-17, F-18, F-23, when zmiana jest gotowa, then mają wypełnione
  „Było → ma być” z kryteriami W-28–W-32.
- W-33/K8: Given `git diff origin/main`, when zmiana jest gotowa, then w `src/` zmieniają się tylko
  `src/hooks/useDeliveries.ts`, `src/hooks/useLogistics.ts`, `src/hooks/useIncomingDeliveries.ts` i
  `src/pages/B2BDashboard.tsx`, bez wywołań nowych obiektów bazy; `src/integrations/supabase/types.ts`
  i istniejące pliki migracji bez zmian.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-28 | `funkcje/W-28.md` | pelna (stan magazynu, kilka zapisów) | brak designu; „Auto” bez zmian (F-17) |
| W-29 | `funkcje/W-29.md` | pelna (uprawnienia, dwuetapowy przebieg, decyzja W-T31) | brak designu; „Auto”, „Moja Trasa”, „DOSTAWY”, „Dostawy” bez zmian (F-17, F-18, F-23) |
| W-30 | `funkcje/W-30.md` | pelna (uprawnienia dwóch ról) | brak designu; „DOSTAWY”, „Dostawy” bez zmian (F-23) |
| W-31 | `funkcje/W-31.md` | skrocona (jedno zapytanie ekranu) | brak designu; „Dostawy” klienta bez zmian (F-23) |
| W-32 | `funkcje/W-32.md` | skrocona (obsługa błędów, istniejące komunikaty) | brak designu; komunikaty F-17, F-18, F-23 |
| W-33 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana w migracji SQL, czterech plikach
ekranu, testach i kartach stanu obecnego.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | pgTAP (`supabase/tests/`, job `baza`: migracje na czystej bazie, `db lint`, `db advisors`); Vitest jednostkowy (job `test`, hooki W-32); Vitest integracyjny (job `integracja`, regresja `anon`); e2e Playwright (job `e2e`, chromium i webkit): F-17, F-18, F-23 i regresja wszystkich paneli |
| Dodatkowe punkty DoD | Brak `test.fail()` z B-405, B-502–B-505; macierz ról zmieniona tylko w komórkach z kart; testy negatywne każdej nowej reguły; `src/` tylko w czterech plikach, bez nowych obiektów bazy; nowa migracja bez zmiany istniejących plików |
| Ograniczenia runnera | Lokalnie lint, typy, testy jednostkowe, build i `shctl db test` (pgTAP) poza sandboxem; integracja i e2e tylko w CI |
| Kroki ręczne właściciela | Odpowiedź na paczkę pytań, checkpoint specyfikacji i planu, odbiór w CI; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Bez zmian: kontrakt z `AGENTS.md`. Jedna nowa migracja SQL: CHECK `delivery_points.status` z `partial` i `failed`; reguły potwierdzenia odbioru (odbiorca tylko `false → true`, potwierdzenie wysłane przez kierowcę punktu pomijane bez błędu) w strażniku N3 albo nowym; polityki UPDATE `pos_requests` dla `pos_leader` i `b2b_orders` dla `b2b_client` (`in_route → delivered` dla zamówień powiązanych z dostarczoną dostawą) z warunkami według aktualnej roli i uzupełnienie strażnika `straz_zamowien_b2b`. Zmiany hooków bez nowych obiektów bazy: bez `recipient_confirmed` przy dostawie, lista z `partial`, punkt klienta `b2b`/`b2b_virtual`, sprawdzanie `error` | Hooki już wykonują te zapisy wprost; baza dostaje brakujące uprawnienia i stany; zmiana ekranu działa na starej i nowej bazie, więc publikacja w Lovable niczego nie psuje; zgodne z ADR-010, ADR-016, ADR-017 |
| Alternatywa | Jedna funkcja bazy potwierdzenia dostawy i jedna potwierdzenia odbioru (SECURITY DEFINER, transakcja, B-614 w całości) wołane z ekranów | Daje transakcję i sprawdzanie wyniku, ale ekran wołający funkcję, której nie ma w starej bazie, przestałby działać po publikacji w Lovable; sensowne przy nowej bazie produkcyjnej albo w N7 |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002). Migracja nie
jest stosowana w chmurze w tym zleceniu.

## Design

Nie dotyczy: zmiana nie zmienia wyglądu ani tekstów ekranów. Ekrany F-17, F-18, F-23 działają z
istniejącymi tekstami; właściciel nic nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Odpowiedź na paczkę 7 pytań (niżej), checkpoint specyfikacji i planu; odbiór na podstawie CI.
- Nic w panelu Supabase ani w Lovable. Jeżeli Lovable po synchronizacji zaproponuje zastosowanie
  nowej migracji w bazie, nie zatwierdzać. Zmiany ekranu N6 trafią do edytora Lovable przez
  synchronizację; publikacja tylko decyzją właściciela.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak | Minimum M. ADR w 04-plan: dostawy i potwierdzanie odbioru N6. Wiadomo: zlecenie rozszerza uprawnienia `pos_leader` (UPDATE `pos_requests`) i `b2b_client` (UPDATE `b2b_orders` poza anulowaniem) i zawęża odbiorcę (bez cofania potwierdzenia); polityki UPDATE są permisywne i sumują się, a strażnik `straz_zamowien_b2b` (ADR-017) dziś dopuszcza klientowi tylko anulowanie; strażnik `straz_odbiorcy_dostawy` (ADR-010) przepuszcza kierowcę punktu bez ograniczeń; `useConfirmReceipt` zapisuje najpierw potwierdzenie, potem stan. Plan rozstrzyga: warunek powiązania dostawy z zamówieniem i zapotrzebowaniem (`transfer_orders.order_id`, `delivery_points.location_id`, `pos_locations.leader_id`, typy `b2b`/`b2b_virtual`), miejsce pominięcia potwierdzenia ustawianego przez kierowcę (strażnik N3 albo nowy; wynik ustala W-29 Z5), zmiany sond `rls_macierz.sql`, nowe sumy `katalog.sql`, dowód „bez regresji” (macierz, e2e wszystkich paneli, advisors) |
| Płatności | nie | — |
| Dane osobowe | nie | Bez nowego dostępu do danych osobowych: podpis i adres punktu jak dziś; odbiorca widzi tylko swoje dostawy |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | do ustalenia | Minimum M. ADR w 04-plan: migracja N6 zgodna wstecz, niestosowana w chmurze (jak ADR-009, ADR-012, ADR-015, ADR-018), oraz zmiany ekranu zgodne ze starą bazą. Wiadomo: migracje i kod z repo trafiają do Lovable przez synchronizację GitHuba; stara wersja ekranu musi działać na nowym schemacie (kierowca dalej wysyła potwierdzenie odbioru), a nowa wersja ekranu na starej bazie (brak nowych obiektów; 0 wierszy nie jest błędem). Plan rozstrzyga: kolejność po migracji N5, sposób cofnięcia (migracja przywracająca CHECK, polityki i strażników), macierz zgodności „stary/nowy ekran × stara/nowa baza” |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy; klucze lokalne z `supabase status` w CI |

Ryzyko przyjęte przez właściciela (ograniczenia wyżej): w starej bazie w chmurze częściowa dostawa,
dwuetapowe potwierdzenie i domykanie zamówień przez odbiorcę nie działają do czasu nowej bazy
produkcyjnej. Po publikacji nowej wersji ekranu na starej bazie: klient hurtowy zobaczy swoje dostawy
(W-31), kierowca przestanie potwierdzać odbiór za odbiorcę (W-29, lista zacznie się zapełniać), a
częściowa dostawa nadal da błąd (W-28, stara baza).

Ryzyko regresji: zbyt szerokie warunki pozwoliłyby odbiorcy zmieniać cudze zamówienia albo inne
przejścia; zbyt wąskie zablokowałyby dostawę kierowcy albo anulowanie klienta. Dowód: pgTAP dla
każdej roli, e2e F-16, F-17, F-18, F-23, F-26 i panelu admina.

Ryzyko częściowych zapisów: B-614 zostaje częściowo otwarty (W-32: błąd widoczny, bez transakcji).

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 1–2 (migracja z testami pgTAP i zmiany ekranu z testami e2e; plan może połączyć, bo e2e B-502–B-505 zależą od obu) |
| Czas kalendarzowy | 2 dni robocze z review i CI |
| Czas właściciela | ok. 30 min (paczka 7 pytań, checkpoint specyfikacji i planu, odbiór na podstawie CI) |

## Tryb procesu

Tryb M (zlecono 2026-12-06T00:40Z): uprawnienia ról, migracja i zmiana zachowania przepływu dostaw to
obszary ryzyka, a proces wymaga dla nich trybu M bez podziału na S.

## Pytania do właściciela (paczka 1)

| Nr | Karta | Pytanie | Proponowana odpowiedź | Skutek wyboru |
|---|---|---|---|---|
| 1 | W-29, W-30 | W-T31 (B-502): czy odbiór ma być dwuetapowy i co dzieje się przy potwierdzeniu odbiorcy | Wariant A: tak. Kierowca albo logistyk zapisuje dostawę (towar od razu przechodzi z auta na stan odbiorcy, zamówienie „dostarczone” jak po N5), ale nie potwierdza odbioru za odbiorcę; dostawa czeka na liście odbiorcy, a jego „Potwierdź odbiór” zapisuje potwierdzenie i domyka sprawy jeszcze „w drodze”. Gdy starsza wersja ekranu kierowcy albo logistyka nadal wyśle „odbiór potwierdzony”, baza pomija to potwierdzenie bez błędu, a dostawa zostaje na liście odbiorcy. Wariant B (towar na stan dopiero po potwierdzeniu odbiorcy) i wariant C (bez dwuetapowości, podpis u kierowcy wystarcza) odrzucamy | A: bez zmiany stanów magazynu i bez nowej funkcji bazy, zgodne ze starą bazą; B wymaga funkcji bazy w transakcji i nowej bazy produkcyjnej; C zamyka B-502 bez naprawy, a ekrany potwierdzania zostają martwe |
| 2 | W-29, W-31, W-32 | Czy N6 może zmienić ekrany (pierwszy raz od M1), jeśli zmiana działa na starej i nowej bazie | Tak, tylko cztery pliki (dostawa kierowcy i logistyka, lista odbioru, punkt klienta), bez wołania nowych funkcji bazy | Bez tego B-504 nie ma naprawy, a B-502 i B-614 tylko obejściem w bazie; zmiany trafią do Lovable przez synchronizację, ale nie zmienią produkcji bez publikacji |
| 3 | W-30 | Czy odbiorca, potwierdzając odbiór, domyka swoje zapotrzebowanie albo zamówienie | Tak: kierownik punktu i klient hurtowy zmieniają tylko „w drodze” na „dostarczone” i tylko dla zapotrzebowania lub zamówienia powiązanego z dostawą do swojego punktu, oznaczoną przez kierowcę jako dostarczona albo częściowa | Naprawia B-503 i B-505; zapotrzebowanie z dostawy kierowcy w „Moja Trasa” wreszcie się domyka; odbiorca nie dostaje innych zmian |
| 4 | W-32 | B-614: jak daleko naprawiamy brak transakcji przy dostawie | W N6 ekran sprawdza błąd każdego zapisu i pokazuje istniejący komunikat; wspólny zapis „wszystko albo nic” odkładamy do N7 albo nowej bazy produkcyjnej | Bez nowej funkcji bazy; błędy przestają ginąć, ale zapis po błędzie może zostać częściowy (B-614 częściowo otwarty) |
| 5 | W-28, W-29 | Częściowa dostawa: jaki stan dostaje zamówienie i czy odbiorca ją potwierdza | Zamówienie albo zapotrzebowanie „dostarczone” jak dziś; dostawa częściowa trafia na listę „Dostawy do potwierdzenia” tak jak pełna; stan „dostarczone częściowo” poza N6 | Testy F-17/K2 bez zmian oczekiwań; odbiorca widzi też częściowe dostawy; osobny stan częściowy to przyszłe zlecenie |
| 6 | W-29 | Czy odbiorca może cofnąć potwierdzenie odbioru | Nie: odbiorca tylko potwierdza; cofnięcie zostaje dla zarządu jak dziś | Zamyka zasadę z intake N3 („cofnięcie jak dziś do N6”); ekran i tak nie ma cofania |
| 7 | W-29 | Co z dostawą, której odbiorca nie potwierdza | Zostaje na liście bez terminu; zgłaszanie rozbieżności, przypomnienia i automatyczne potwierdzenie (propozycja z analizy: 24 h na zgłoszenie) poza N6 | Brak nowych funkcji i powiadomień; licznik na kafelku pokazuje zaległe dostawy |

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (pytanie, zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-29 (Z1), W-30 | W-T31: dwuetapowe potwierdzenie | Wariant A (pytanie 1) | pytanie 1 |
| 2 | W-31 (Z1), W-29, W-32 | Zmiany ekranów zgodne ze starą bazą | Tak, cztery pliki, bez nowych obiektów bazy | pytanie 2 |
| 3 | W-30 (Z1) | Odbiorca domyka zapotrzebowanie i zamówienie | Tylko „w drodze” → „dostarczone”, tylko powiązane z jego dostarczoną dostawą | pytanie 3 |
| 4 | W-32 (Z1) | Zakres B-614 | Sprawdzanie błędów na ekranie; transakcja w N7 albo przy nowej bazie | pytanie 4 |
| 5 | W-28 (Z1, Z3) | Częściowa dostawa | Zamówienie „dostarczone”; dostawa częściowa na liście do potwierdzenia | pytanie 5 |
| 6 | W-29 (Z2) | Cofnięcie potwierdzenia przez odbiorcę | Nie; zarząd jak dziś | pytanie 6 |
| 7 | W-29 (Z3) | Dostawa niepotwierdzona | Zostaje na liście bez terminu; bez przypomnień | pytanie 7 |
| 8 | W-28 (Z2) | Zamówienie po „Nie dostarczono” | Zostaje „w drodze”, towar na aucie; dalej zarząd jak dziś | zdecyduj sam |
| 9 | W-29 (Z4) | Dostawy już potwierdzone przez kierowcę przed zmianą | Zostają potwierdzone, bez poprawiania danych | zdecyduj sam |
| 10 | W-30 (Z2) | Stare dostawy bez powiązania z zamówieniem (dopasowanie zgadywane na ekranie) | Odbiorca zmienia tylko zamówienie powiązane wprost; zgadywanie bez skutku jak dziś | zdecyduj sam |
| 11 | W-30 (Z3) | Komunikat odmowy | Ogólna odmowa z bazy; ekran pokazuje „Błąd potwierdzania” | zdecyduj sam |
| 12 | W-31 (Z2) | Klient z kilkoma punktami hurtowymi | Jeden punkt na klienta; przy kilku najstarszy; wspólna lista poza N6 | zdecyduj sam |
| 13 | W-32 (Z2) | Status B-614 po N6 | Częściowo naprawiony; reszta do N7 albo nowej bazy produkcyjnej | zdecyduj sam |
| 14 | specyfikacja | Numer pierwszej karty N6 | W-28, bo W-27 jest wymaganiem testowym N5 z kryteriami w zamkniętym zadaniu #55 | luka bez pytania |
| 15 | W-29 (Z5) | Potwierdzenie odbioru wysłane przez starszą wersję ekranu kierowcy albo logistyka na nowej bazie | Baza pomija je bez błędu (potwierdzenie bez zmian), dostawa zostaje na liście odbiorcy | pytanie 1 |
