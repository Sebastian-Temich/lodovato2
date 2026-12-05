# Specyfikacja: N5 Logistyka a zamówienia B2B

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-05T20:44Z.

## Cel i kontekst

Problem: panel „Logistyka” ma prowadzić zamówienie hurtowe od złożenia do dostawy, ale baza nie daje
roli logistyki uprawnień, których ekran używa. Logistyk nie widzi zamówień hurtowych ani ich pozycji
(B-341, B-402), nie przyjmie ich, nie oznaczy jako spakowane, a po załadunku i dostawie stan zamówienia
po cichu się nie zmienia (B-402, B-406). „Przypisz do kierowcy” kończy się błędem, bo logistyk nie
zapisuje zlecenia przesunięcia ani punktu trasy (B-404). Alert o świadomym wydaniu towaru w fazie
dojrzewania ginie, bo alerty zapisuje tylko zarząd (B-403). Dziś całą obsługę zamówień hurtowych
musi robić Administrator albo Prezes.

W odróżnieniu od N2–N4 to zlecenie rozszerza uprawnienia roli logistyki. Zakres jest minimalny: tylko
to, co ekrany panelu „Logistyka” już robią, z warunkami według aktualnej roli (`has_role`, wzór N2–N4)
i bez zmiany aplikacji.

Stan obecny: `docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (wiersze B-341, B-402, B-403,
B-404, B-406, B-613 i N5 w „Kolejności napraw”), karty `docs/00-analiza/funkcje/F-16.md` (kolejka,
załadunek, przypisanie), `F-17.md` (auto i dostawa logistyka), `F-18.md` (trasa kierowcy), `F-12.md`
(blokada partii), `F-26.md` (anulowanie przez klienta), `F-02.md` (alerty zarządu). Poprzednie cykle:
`docs/cykle/M3-n2-dane-dla-kont-bez-roli/` (ADR-007: alerty tylko zarząd, `private.has_any_role()`),
`docs/cykle/M4-n3-polityki-zapisu/` (ADR-010: strażnicy kolumn dla `current_user = authenticated`),
`docs/cykle/M5-n4-rpc-i-granty/` (W-16–W-21, ADR-013–ADR-015: polityki `to authenticated`, granty bez
`anon`, załadunek `safe_dispatch_move` dla `logistics`, `driver`, `admin`, `ceo`).

Kto i skąd zapisuje te dane (z kodu `src/` i `supabase/functions/`):

| Dane | Ekran (trasa, role trasy) | Hook | Operacja | Dziś dla `logistics` |
|---|---|---|---|---|
| Zamówienia hurtowe i pozycje | „Logistyka” → „Zamówienia”, „Panel” (`/logistics`: `logistics`, `driver`, `admin`, `ceo`) | `useAcceptedOrders` | SELECT `b2b_orders`, `b2b_order_items` | brak (B-341, B-402) |
| Stan zamówienia | „Zamówienia”: „Przyjmij zamówienie”, „Spakowane”, „Załaduj” | `useUpdateOrderStatus`, `useDispatchToVehicle` | UPDATE `b2b_orders` `status` (`accepted`, `ready_for_dispatch`, `in_route`) | brak (B-402) |
| Przypisanie trasy | „Zamówienia” → „Przypisz do kierowcy” | `useAssignToDriver` | INSERT `transfer_orders`, `transfer_order_items`, `delivery_points`, `delivery_items`; UPDATE `b2b_orders` `in_route` | brak (B-404) |
| Dostawa logistyka | „Auto” | `useConfirmLogisticsDelivery` | UPDATE `b2b_orders` `delivered` | brak, 0 wierszy (B-406) |
| Dostawa kierowcy | „Moja Trasa” (`/logistics`) | `useConfirmDelivery` | UPDATE `b2b_orders` `delivered` | kierowca: brak, 0 wierszy (bez numeru B-NNN) |
| Alert dojrzewania | „Zamówienia” → „Załaduj mimo to” | `LogisticsPickingQueue` | INSERT `alerts` `warning` | brak (B-403) |
| Anulowanie przez klienta | „Moje zamówienia” (`/b2b`) | `useCancelB2BOrder` | UPDATE `b2b_orders` `cancelled` | nie dotyczy; klient zmienia dziś dowolne pola (backlog) |

Edge function `update-b2b-order` (edycja zamówień przez zarząd) działa jako `service_role`,
`submit_b2b_order` i trigger zwalniania rezerwacji jako właściciel funkcji: nowe ograniczenia ich nie
dotyczą.

Rezultat: logistyk z aktualną rolą obsługuje w panelu zamówienia hurtowe tak, jak ekran przewiduje:
widzi je (W-22), przesuwa stan tylko do przodu (W-23), przypisuje kierowcy (W-24) i zapisuje alert o
wydaniu w fazie dojrzewania (W-25); kierowca po dostawie oznacza jako dostarczone zamówienie ze swojej
trasy (W-23). Klient hurtowy w złożonym zamówieniu może tylko je anulować (W-26). Pozostałe role i
procesy działają jak dziś, a testy, które w M1 dokumentowały te luki jako oczekiwane porażki, są
zwykłymi zielonymi testami (W-27).

Ustalenia wejściowe (`docs/decyzje.md`): stara baza w chmurze bez zmian, repo publiczne, bez
publikacji w Lovable (2026-12-05); sprawdzenie ręczne dopiero po wszystkich naprawach (2026-12-05);
zapis alertów logistyki w N5 (intake N2, PR #34); załadunek dla `logistics`, `driver`, `admin`,
`ceo` (akceptacja N4, PR #46); odbiorca zmienia tylko potwierdzenie odbioru (akceptacja N3, PR #40).

### Numeracja wymagań

Wymagania N5 zaczynają się od W-22: W-21 to wymaganie testowe N4 (bez karty, kryteria `W-21/K1..K7` w
zamkniętym zadaniu #49), a numeracja idzie dalej, bo kryteria `W-NN/Kn` w zamkniętych issue zostają.

## Ograniczenia (decyzje właściciela, obowiązujące)

- Produkcja zostaje na Lovable; agent nie edytuje ani nie publikuje w Lovable.
- Stara baza Supabase w chmurze bez zmian: migracja N5 działa tylko lokalnie i w CI, nie jest
  stosowana w chmurze. Jeśli Lovable po synchronizacji zaproponuje zastosowanie migracji, właściciel
  jej nie zatwierdza.
- ADR-005 (wyjątek od Zasady M1 w zakresie autoryzacji planu), ADR-007, ADR-009, ADR-012 i ADR-015
  (jedna migracja zgodna wstecz, niestosowana w chmurze) obowiązują.
- Frontend bez zmian: aplikacja w Lovable działa na starej bazie, więc ekran wołający nową funkcję
  bazy przestałby działać po publikacji. Dlatego N5 to zasady dostępu w bazie, a nie nowe RPC.
- Odbiór bez ręcznych scenariuszy: scenariusze odbioru N5 są weryfikowane w CI.
- Repo publiczne: w dokumentach i testach żadnych haseł, PIN-ów, e-maili kont testowych, sekretów ani
  danych osobowych.

## Użytkownicy

| Grupa | Potrzeba | Dostęp po zmianie |
|---|---|---|
| Logistyka | Kolejka zamówień hurtowych, przyjęcie, spakowanie, załadunek, przypisanie kierowcy, dostawa z auta, alert o dojrzewaniu | Odczyt wszystkich zamówień hurtowych i pozycji; zmiana tylko stanu do przodu; zapis zleceń, punktów tras i pozycji dla przypisania; odczyt wszystkich punktów tras; zapis alertu ostrzegawczego (W-22–W-25) |
| Kierowca | „Moja Trasa”, dostawa | Zamówienie hurtowe z własnego punktu trasy: odczyt i „w drodze” → „dostarczone” (pytanie 3); kolejka zamówień hurtowych bez zmian (pytanie 1) |
| Administrator, Prezes | Pełne zarządzanie | Jak dziś |
| Magazyn | Plan zapotrzebowania, wydania | Jak dziś (także dzisiejszy zapis zamówień, poza N5) |
| Klient hurtowy | Zamówienia, anulowanie | Złożone zamówienie: tylko anulowanie (pytanie 6); odczyt jak dziś |
| Produkcja, kierownik punktu | Swoje panele | Jak dziś: bez dostępu do zamówień hurtowych, przypisań i alertów |
| Konto bez roli | Ekran oczekiwania na rolę | Jak dziś: odmowa albo pusty wynik |
| Osoba niezalogowana | Ekran logowania | Jak po N4: brak dostępu |

## Zakres

W zakresie:

- odczyt zamówień hurtowych i ich pozycji przez logistykę (W-22, B-341, B-402);
- zmiana stanu zamówienia hurtowego przez logistykę (do przodu, tylko stan) i przez kierowcę po
  dostawie własnego punktu (W-23, B-402, B-406);
- zapis zlecenia przesunięcia, jego pozycji, punktu trasy i pozycji dostawy przez logistykę oraz
  odczyt punktów tras (W-24, B-404);
- zapis alertu ostrzegawczego przez logistykę (W-25, B-403);
- zawężenie zmian klienta w złożonym zamówieniu do anulowania (W-26, backlog z intake N3);
- jedna nowa migracja zgodna wstecz (istniejące pliki migracji i sygnatury funkcji bez zmian),
  przepisanie testów z tymi B-NNN z oczekiwanej porażki na zwykłe testy, nowe asercje pozytywne i
  negatywne ról (W-27);
- „Było → ma być” w kartach stanu obecnego F-02, F-12, F-16, F-17, F-18, F-26.

Poza zakresem:

- wspólna transakcja przypisania trasy i załadunku (B-613, B-611 i reszta N7): wymaga funkcji bazy i
  zmiany ekranu (pytanie 4);
- potwierdzanie odbioru dostaw, dwuetapowe potwierdzenie (W-T31), stany punktu „częściowa” i „nie
  dostarczono” (N6: B-405, B-502–B-505, B-614);
- obsługa kolejki zamówień hurtowych przez kierowcę (pytanie 1);
- odczyt alertów przez logistykę i zapis alertów przez inne role (W-25);
- zawężenie dzisiejszego zapisu zamówień hurtowych przez magazyn (dowolne pola dowolnego zamówienia;
  ekran magazynu ich nie zmienia): kandydat do macierzy uprawnień, propozycja wpisu do backlogu;
- sprawdzanie na ekranie liczby zmienionych wierszy (raport B-406: wymaga zmiany aplikacji);
- data „dziś” w czasie polskim (B-602), anulowanie i odrzucanie zamówień przez logistykę;
- stosowanie migracji w starej bazie w chmurze, publikacja w Lovable i zmiany frontendu.

## Wymagania

### W-22: Zamówienia hurtowe w kolejce panelu Logistyka (musi)

Jako logistyk chcę widzieć zamówienia hurtowe z pozycjami w zakładce „Zamówienia”, aby je
kompletować i wysyłać bez udziału zarządu.

- Given zamówienie hurtowe złożone, when logistyk z aktualną rolą otwiera „Zamówienia”, then widzi je
  z klientem i pozycjami (B-341, B-402).
- Given konto bez roli logistyki (poza zarządem, magazynem i klientem-właścicielem), when czyta
  zamówienia, then pusty wynik jak dziś.

### W-23: Logistyka prowadzi zamówienie hurtowe do dostawy (musi)

Jako logistyk chcę przyjmować, oznaczać jako spakowane, wysyłać i oznaczać jako dostarczone zamówienia
hurtowe, a jako kierowca oznaczać jako dostarczone zamówienie z mojej trasy, aby stan zamówienia
odpowiadał rzeczywistości.

- Given zamówienie złożone, when logistyk klika „Przyjmij zamówienie”, then stan „przyjęte” (B-402).
- Given zamówienie „w drodze” z punktu trasy logistyka albo kierowcy, when potwierdza dostawę, then
  stan „dostarczone” (B-406).
- Given logistyk albo kierowca, when próbuje cofnąć stan, anulować albo zmienić inne pola, then
  odmowa i zamówienie bez zmian.

### W-24: Logistyk przypisuje załadowane zamówienie kierowcy (musi)

Jako logistyk chcę przypisać załadowane zamówienie kierowcy, aby punkt dostawy pojawił się na jego
trasie.

- Given załadowane zapotrzebowanie albo zamówienie, when logistyk wybiera kierowcę i klika
  „Przypisz”, then powstaje punkt trasy kierowcy na dziś z pozycjami, a zamówienie ma stan „w drodze”
  (B-404).
- Given konto bez roli logistyki, magazynu ani zarządu, when zapisuje zlecenie albo punkt trasy, then
  odmowa.

### W-25: Alert o wydaniu towaru w fazie dojrzewania zapisuje logistyka (musi)

Jako właściciel chcę, żeby świadome wydanie towaru w fazie dojrzewania przez logistyka trafiało do
alertów zarządu, aby wiedzieć o takich wydaniach.

- Given smak w fazie dojrzewania, when logistyk klika „Załaduj mimo to”, then powstaje alert
  ostrzegawczy widoczny dla zarządu (B-403).
- Given logistyk, when zapisuje alert innego rodzaju albo czyta, zmienia lub usuwa alerty, then
  odmowa.

### W-26: Klient hurtowy w złożonym zamówieniu może tylko je anulować (powinno)

Jako właściciel chcę, żeby klient hurtowy w złożonym zamówieniu mógł tylko je anulować, aby nie
zmieniał z pominięciem aplikacji uwag, terminu ani stanu zamówienia.

- Given złożone zamówienie klienta, when anuluje je z ekranu, then działa jak dziś.
- Given złożone zamówienie klienta, when zmienia uwagi, termin albo stan na inny niż anulowane, then
  odmowa i zamówienie bez zmian.

### W-27: Testy N5 jako zwykłe testy regresji (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby testy luk N5 były zwykłymi zielonymi testami, a nowe uprawnienia logistyki
miały testy pozytywne i negatywne, aby powrót luki albo zbyt szerokie uprawnienia czerwieniły CI.

- W-27/K1: Given `e2e/`, when zmiana jest gotowa, then F-12/K2, F-16/K1, F-16/K2, F-16/K3, F-16/K4 i
  „F-17/K1 (zamówienie B2B)” są zwykłymi testami bez `test.fail()` z B-341, B-402, B-403, B-404,
  B-406, z tymi samymi oczekiwaniami, i są zielone w jobie `e2e` (chromium i webkit).
- W-27/K2: Given `supabase/tests/`, when zmiana jest gotowa, then asercje kryteriów W-22–W-26 (z
  numerem B-NNN albo W-NN w nazwie) istnieją jako zwykłe testy i są zielone w jobie `baza`: każda
  nowa reguła ma test pozytywny i co najmniej jeden negatywny, w tym konto bez aktualnej roli; każdy
  przypadek opisany w kartach jako odmowa sprawdza błąd (`42501` albo naruszenie polityki), a nie
  tylko brak zmiany.
- W-27/K3: Given `rls_macierz.sql`, when zmiana jest gotowa, then zmieniają się tylko komórki z kart:
  SELECT `b2b_orders` i `b2b_order_items`, UPDATE `b2b_orders`, INSERT `transfer_orders`,
  `transfer_order_items`, `delivery_points`, `delivery_items` i `alerts` dla `logistics` oraz SELECT
  i UPDATE `b2b_orders` dla `driver` tylko wtedy, gdy fikstura łączy zamówienie z jego punktem trasy
  (W-23 R4, R6) (sondy plan
  może dostosować do warunków R2–R4 W-24 i typu `warning` W-25, z opisem w raporcie); komórki
  pozostałych tożsamości zalogowanych są takie jak na `origin/main`, a `anon` ma „nie” wszędzie.
- W-27/K4: Given `katalog.sql`, when zmiana jest gotowa, then sumy md5 i listy obiektów spoza N5 mają tę
  samą wartość co na `origin/main` (wzorzec N2–N4: osobne sumy tylko dla polityk, funkcji i
  triggerów zmienionych albo dodanych w N5), a nowe funkcje SECURITY DEFINER, jeśli plan je doda, nie
  mają EXECUTE dla PUBLIC i `anon`.
- W-27/K5: Given oznaczenia innych błędów (np. B-405 w F-17/K2 i K3, B-502 i B-505 w F-23, B-114,
  B-401), when zmiana jest gotowa, then zostają bez zmian względem `origin/main`.
- W-27/K6: Given pełny przebieg CI na PR, when joby `lint`, `typecheck`, `test`, `baza`, `integracja`,
  `e2e` (chromium, webkit), `gitleaks` się kończą, then wszystkie są zielone, a `db advisors` nie ma
  nowych ostrzeżeń względem ostatniego przebiegu na `main`.
- W-27/K7: Given karty stanu obecnego F-02, F-12, F-16, F-17, F-18, F-26, when zmiana jest gotowa,
  then mają wypełnione „Było → ma być” z kryteriami W-22–W-26.
- W-27/K8: Given `git diff origin/main`, when zmiana jest gotowa, then `src/` i
  `src/integrations/supabase/types.ts` są bez zmian, a istniejące pliki migracji nietknięte.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-22 | `funkcje/W-22.md` | pelna (uprawnienia, dane klientów) | brak designu; „Logistyka” → „Zamówienia” i „Panel” bez zmian (F-16) |
| W-23 | `funkcje/W-23.md` | pelna (uprawnienia, wieloetapowy przebieg stanów) | brak designu; „Zamówienia”, „Auto”, „Moja Trasa” bez zmian (F-16, F-17, F-18) |
| W-24 | `funkcje/W-24.md` | pelna (uprawnienia, kilka zapisów, adresy) | brak designu; okno „Przypisz do kierowcy” bez zmian (F-16) |
| W-25 | `funkcje/W-25.md` | skrocona (jedna zasada zapisu) | brak designu; okno „Towar w fazie dojrzewania” bez zmian (F-16), pulpit zarządu (F-02) |
| W-26 | `funkcje/W-26.md` | skrocona (zawężenie bez zmiany ekranu) | brak designu; lista zamówień klienta bez zmian (F-26) |
| W-27 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana tylko w migracji SQL, testach i
kartach stanu obecnego.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | pgTAP (`supabase/tests/`, job `baza`: migracje na czystej bazie, `db lint`, `db advisors`); Vitest integracyjny (job `integracja`, regresja `anon`); e2e Playwright (job `e2e`, chromium i webkit): F-12, F-16, F-17, F-18, F-26 i regresja wszystkich paneli |
| Dodatkowe punkty DoD | Brak `test.fail()` z B-341, B-402, B-403, B-404, B-406; macierz ról zmieniona tylko w komórkach z kart; testy negatywne każdej nowej reguły; `src/` bez zmian; nowa migracja bez zmiany istniejących plików |
| Ograniczenia runnera | Lokalnie `shctl db test` (pgTAP) poza sandboxem; integracja i e2e tylko w CI |
| Kroki ręczne właściciela | Odpowiedź na paczkę pytań, checkpoint specyfikacji i planu, odbiór w CI; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Bez zmian: kontrakt z `AGENTS.md`; jedna nowa migracja SQL: nowe polityki `to authenticated` dla `logistics` (SELECT `b2b_orders`, `b2b_order_items`, `delivery_points`; UPDATE `b2b_orders`; INSERT `transfer_orders`, `transfer_order_items`, `delivery_points`, `delivery_items`, `alerts`) i dla `driver` (SELECT i UPDATE zamówienia z własnego punktu trasy), warunki według aktualnej roli (`has_role`, `(select …)`), strażnik kolumn i przejść stanu `b2b_orders` BEFORE UPDATE wzorem N3 (tylko `current_user = authenticated`, bez zarządu), zawężenie polityki klienta | Frontend już wykonuje dokładnie te zapisy wprost; polityki i strażnik działają na obecnej wersji aplikacji, zgodne z ADR-007, ADR-010, ADR-013 |
| Alternatywa | Funkcje bazy SECURITY DEFINER (przyjęcie, przypisanie w transakcji, zapis alertu) i zmiana hooków `useLogistics.ts`, `LogisticsPickingQueue.tsx` | Daje transakcję (B-613) i sprawdzanie wyniku, ale zmienia frontend; po publikacji w Lovable aplikacja wołałaby funkcje, których nie ma w starej bazie, więc wymaga nowej bazy produkcyjnej; sensowne w N7 albo przy migracji produkcji |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002). Migracja nie
jest stosowana w chmurze w tym zleceniu.

## Design

Nie dotyczy: zmiana nie zmienia ekranów. Panele logistyki, kierowcy, zarządu i klienta hurtowego
działają jak w F-02, F-16, F-17, F-18, F-26; właściciel nic nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Odpowiedź na paczkę 6 pytań (lista „Do potwierdzenia” niżej), checkpoint specyfikacji i planu;
  odbiór na podstawie CI.
- Nic w panelu Supabase ani w Lovable. Jeżeli Lovable po synchronizacji zaproponuje zastosowanie
  nowej migracji w bazie, nie zatwierdzać.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak | Minimum M. ADR w 04-plan: uprawnienia logistyki do zamówień hurtowych i tras N5. Wiadomo: zlecenie rozszerza uprawnienia `logistics` (9 nowych operacji w 7 tabelach) i `driver` (1 zamówienie z własnego punktu); polityki UPDATE są permisywne i sumują się (klient, magazyn, zarząd), więc ograniczenie kolumn i przejść wymaga strażnika BEFORE UPDATE, który nie może zawęzić magazynu, zarządu, `service_role` ani funkcji SECURITY DEFINER; trigger `update_b2b_orders_updated_at` zmienia `updated_at`; `.insert().select()` wymaga SELECT nowego punktu trasy; UPDATE z WHERE wymaga widoczności wiersza w SELECT; wszystkie polityki są `to authenticated` (N4). Plan rozstrzyga: polityki i ich warunki (aktualna rola, `created_by`, `driver_id`, typ odbiorcy i alertu), strażnik (przejścia stanu, kolumny, wyjątki ról), dostęp kierowcy przez zlecenie i punkt trasy, zmiany sond `rls_macierz.sql`, nowe sumy `katalog.sql`, dowód „bez regresji” (macierz, e2e wszystkich paneli, advisors) |
| Płatności | nie | — |
| Dane osobowe | tak | Minimum M. ADR w 04-plan: ten sam ADR N5. Wiadomo: logistyka zacznie widzieć wszystkie punkty tras z adresami, imionami odbiorców i podpisami (jak magazyn dziś) oraz zamówienia hurtowe z uwagami; imiona klientów widzi już dziś. Plan rozstrzyga: czy podgląd punktów tras zawęzić (np. bez cudzych podpisów) bez zmiany ekranu, logi bez danych osobowych |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | do ustalenia | Minimum M. ADR w 04-plan: nowa migracja N5 zgodna wstecz, niestosowana w chmurze (jak ADR-009, ADR-012, ADR-015). Wiadomo: migracje z repo trafiają do Lovable przez synchronizację GitHuba; frontend się nie zmienia, więc obecna wersja aplikacji musi działać na nowym schemacie dla wszystkich ról. Plan rozstrzyga: kolejność po migracji N4, sposób cofnięcia (migracja usuwająca polityki i strażnika i przywracająca politykę klienta), zapis ryzyka synchronizacji |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy; klucze lokalne z `supabase status` w CI |

Ryzyko przyjęte przez właściciela (ograniczenia wyżej): w starej bazie w chmurze logistyka nadal nie
obsługuje zamówień hurtowych do czasu nowej bazy produkcyjnej.

Ryzyko regresji: strażnik `b2b_orders` zbyt szeroki zablokowałby zarząd, magazyn, edycję zamówień
przez narzędzie zarządu albo złożenie zamówienia; dowód: testy pgTAP dla każdej roli i wywołań
systemowych, e2e F-07, F-10, F-25, F-26 i panelu admina.

Ryzyko częściowych zapisów: przypisanie zapisuje kilka rekordów po kolei (B-613); po N5 częściej
dochodzi do końca, ale błąd w środku nadal zostawia część rekordów. Zostaje w N7.

Ryzyko decyzji N6: jeśli W-T31 przeniesie „dostarczone” na potwierdzenie odbiorcy, N6 zawęzi zasady
logistyki i kierowcy z W-23 (R5).

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 1 (jedna migracja, te same pliki testów pgTAP i `rls_macierz.sql`; podział dałby konflikty w macierzy i `katalog.sql`) |
| Czas kalendarzowy | 1–2 dni robocze z review i CI |
| Czas właściciela | ok. 30 min (paczka 6 pytań, checkpoint specyfikacji i planu, odbiór na podstawie CI) |

## Tryb procesu

Tryb M (zlecono 2026-12-05T20:44Z): uprawnienia ról, dane osobowe w punktach tras i migracja to
obszary ryzyka, a proces wymaga dla nich trybu M bez podziału na S.

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (pytanie, zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-22 (Z1), W-24 | Kto obsługuje zamówienia hurtowe w kolejce „Zamówienia” (podgląd, przyjęcie, spakowanie, załadunek, przypisanie) | Tylko logistyka, zarząd jak dziś; kierowca, choć ma tę zakładkę, widzi dalej tylko zapotrzebowania punktów | pytanie 1 |
| 2 | W-23 (Z1) | Które zmiany zamówienia hurtowego wolno logistyce | Tylko stan, tylko do przodu: złożone → przyjęte → spakowane → w drodze → dostarczone (przyjęte może od razu „w drodze”); bez anulowania, odrzucenia, cofania i zmian uwag, terminu, klienta | pytanie 2 |
| 3 | W-23 (Z2) | Czy kierowca po dostawie oznacza swoje zamówienie hurtowe jako dostarczone | Tak, tylko zamówienie z własnego punktu trasy i tylko „w drodze” → „dostarczone”; N6 (W-T31) może przenieść ten moment na potwierdzenie odbiorcy | pytanie 3 |
| 4 | W-24 (Z1) | Jak naprawić „Przypisz”: zasady dostępu czy funkcja bazy w transakcji (B-613) | Zasady dostępu bez zmiany ekranu; B-613 zostaje w N7, bo funkcja wymaga zmiany ekranu, który po publikacji w Lovable nie zadziała na starej bazie | pytanie 4 |
| 5 | W-25 (Z1) | Kto zapisuje alerty poza zarządem | Logistyka, wprost w bazie, tylko nowe nierozwiązane ostrzeżenie; bez odczytu, zmiany i usuwania; bez funkcji bazy (ekran zapisuje wprost) | pytanie 5 |
| 6 | W-26 (Z1) | Czy zawężenie zmian klienta w złożonym zamówieniu (backlog) wchodzi do N5 | Tak: klient tylko anuluje; ekran i tak nic więcej nie zmienia | pytanie 6 |
| 7 | W-22 (Z2) | Czy logistyka widzi wszystkie zamówienia hurtowe | Tak, jak magazyn; ekran sam filtruje kolejkę, a dostawa zmienia zamówienia „w drodze” | zdecyduj sam |
| 8 | W-23 (Z3), W-26 | Kogo dotyczą nowe ograniczenia zmian zamówień | Tylko zapisu wprost z aplikacji przez logistykę, kierowcę i klienta; zarząd, magazyn, narzędzie zarządu (`service_role`), złożenie zamówienia i trigger rezerwacji jak dziś | zdecyduj sam (wymóg review N4: jednoznacznie dla wywołań systemowych) |
| 9 | W-23 (Z4) | Komunikat odmowy | Ogólna odmowa z bazy; ekran pokazuje istniejący komunikat błędu, bez nowego tekstu | zdecyduj sam |
| 10 | W-23 (Z5) | Zapis stanu zamówienia niewidocznego dla roli | Jak dziś: 0 wierszy bez błędu; sprawdzanie liczby wierszy wymaga zmiany ekranu (poza N5) | zdecyduj sam |
| 11 | W-23 (R2) | Ponowny zapis tego samego stanu (przypisanie, podwójne kliknięcie) | Przechodzi bez zmiany i bez błędu | zdecyduj sam |
| 12 | W-24 (Z2) | Pozycje zlecenia i pozycje dostawy (raport wymienia tylko zlecenie i punkt trasy) | Wchodzą do N5: bez nich punkt trasy byłby pusty, a błąd niewidoczny | luka bez pytania |
| 13 | W-24 (Z3) | Dla kogo logistyk tworzy punkt trasy | Dla konta z aktualną rolą kierowcy albo logistyki | zdecyduj sam |
| 14 | W-24 (Z4) | Czy logistyk widzi wszystkie punkty tras | Tak, jak magazyn (aplikacja odczytuje punkt zaraz po zapisie); zmienia tylko swoje | zdecyduj sam |
| 15 | W-25 (Z2) | Czy kierowca zapisuje alert o dojrzewaniu | Nie (według odpowiedzi 1 nie ładuje zamówień hurtowych) | zdecyduj sam |
| 16 | W-26 (Z2) | Zamówienia w dawnym stanie „oczekujące” | Klient może je anulować jak złożone | zdecyduj sam |
| 17 | specyfikacja | Zapis zamówień hurtowych przez magazyn (dowolne pola, ekran ich nie zmienia) | Poza N5, bez zmian; propozycja wpisu do backlogu (macierz uprawnień) | luka bez pytania |
| 18 | specyfikacja | Numer pierwszej karty N5 | W-22, bo W-21 jest wymaganiem testowym N4 z kryteriami w zamkniętym zadaniu #49 | luka bez pytania |
