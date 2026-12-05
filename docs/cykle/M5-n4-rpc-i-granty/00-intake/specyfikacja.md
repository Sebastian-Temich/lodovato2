# Specyfikacja: N4 RPC SECURITY DEFINER i granty

Zlecenie: `docs/00-intake/zrodlo.md`. Zlecono (UTC): 2026-12-05T19:05Z.

## Cel i kontekst

Problem: funkcje bazy działające z uprawnieniami właściciela (SECURITY DEFINER) nie sprawdzają, kto
je woła, a każda z nich ma EXECUTE dla PUBLIC i `anon`. Załadunek z Mroźni na auto
(`safe_dispatch_move`) wywołuje osoba niezalogowana, konto bez roli i każda rola, a autor ruchu jest
brany z parametru (B-111, B-112, B-205). Sprawdzanie PIN-u pracownika punktu (`verify_employee_pin`)
wolno wywołać bez logowania (B-115, B-206), a do tego funkcja wywraca się dla każdego na `crypt`
(B-120, B-213). Braki punktu (`get_pos_live_shortages`) odczytuje osoba niezalogowana i konto bez roli
(B-116, B-207). Dostępność B2B (`get_b2b_availability`) ma EXECUTE dla `anon` (B-117), a funkcje ról
(`has_role`, `is_admin_or_ceo`) pozwalają anonimowo sprawdzić role dowolnego konta (B-118).

Stan obecny: `docs/cykle/M1/wydanie/techniczna/raport-testow-M1.md` (wiersze B-111, B-112, B-115,
B-116, B-117, B-118, B-120, B-205, B-206, B-207, B-213 i N4 w „Kolejności napraw”), karty
`docs/00-analiza/funkcje/F-16.md` (załadunek), `F-24.md` (PIN, ekran nieosiągalny), `F-22.md` i
`F-11.md` (braki), `F-25.md` (katalog B2B), `F-01.md` (konto bez roli), test `supabase/tests/katalog.sql`
(granty). Poprzednie cykle: `docs/cykle/M1/` (ADR-003), `docs/cykle/M2-n1-funkcje-bez-autoryzacji/`
(ADR-005), `docs/cykle/M3-n2-dane-dla-kont-bez-roli/` (ADR-007 `private.has_any_role()`, ADR-009),
`docs/cykle/M4-n3-polityki-zapisu/` (W-09–W-15, ADR-010–ADR-012: strażnicy N3 już bez EXECUTE dla
`anon`, `check_negative_stock` SECURITY DEFINER z ostrzeżeniem advisors przyjętym przez właściciela).

Kto woła te funkcje (z kodu `src/` i `supabase/functions/`):

| Funkcja | Ekran (trasa, role trasy) | Hook | Inne wywołania |
|---|---|---|---|
| `safe_dispatch_move` | „Logistyka” → „Zamówienia”, załadunek (`/logistics`: `logistics`, `driver`, `admin`, `ceo`) | `useDispatchToVehicle` | brak |
| `verify_employee_pin` | brak: `PinPadModal` i `SalesPanel` nieosiągalne (F-24) | `useVerifyPin` | brak |
| `get_pos_live_shortages` | panel punktu, licznik i „BRAKI” (`/pos`: `pos_leader`, `admin`, `ceo`); „Stan POS” (`/admin`: `admin`, `ceo`) | `useLatestShortages`, `useAdminPOSOverview` | brak |
| `get_b2b_availability` | „Katalog” B2B (`/b2b`: `b2b_client`, `admin`, `ceo`) | `useB2BAvailability` | fikstury e2e F-07, F-10 (`service_role`) |
| `has_role`, `is_admin_or_ceo`, `is_pos_leader_for_location`, `is_b2b_client_for_location` | pośrednio: polityki RLS i treść innych RPC | brak wywołań wprost | edge function `update-b2b-order` (`is_admin_or_ceo`, `service_role`) |

Frontend nie odczytuje bazy jako `anon` (ekrany logowania, aktywacji i oczekiwania na rolę nie
czytają tabel), a edge functions działają jako `service_role`, więc odebranie EXECUTE od PUBLIC i
`anon` nie dotyka żadnego ekranu, o ile `authenticated` i `service_role` zachowają je tam, gdzie są
używane.

Rezultat: żadna funkcja SECURITY DEFINER w `public` nie jest wykonywalna bez logowania. Trzy RPC
(`safe_dispatch_move`, `verify_employee_pin`, `get_pos_live_shortages`; W-16–W-18) sprawdzają w treści
`auth.uid()` i aktualną rolę (dla kierownika punktu: rola i przypisanie do punktu jednocześnie);
pusty `auth.uid()` daje odmowę także dla `service_role`, bo nic go tak nie woła. `get_b2b_availability`
(W-19) zmienia tylko granty: treść z N2 bez zmian, `authenticated` i `service_role` (fikstury e2e
F-07, F-10) zachowują EXECUTE i dzisiejszy wynik. Ruch z załadunku podpisuje wywołujący; sprawdzanie
PIN-u działa. Ekrany
wszystkich ról działają jak dziś, a testy, które w M1 dokumentowały te luki jako oczekiwane porażki,
są zwykłymi zielonymi testami regresji.

Ustalenia wejściowe (`docs/decyzje.md`): stara baza w chmurze bez zmian, repo publiczne, bez
publikacji w Lovable (2026-12-05); sprawdzenie ręczne dopiero po wszystkich naprawach (2026-12-05);
B-117 w N4 (akceptacja specyfikacji i planu N2); ostrzeżenie advisors dla `check_negative_stock`
przyjęte w N3 „bez odbierania grantów” (akceptacja planu N3; w N4 pytanie 5).

### Numeracja wymagań

Wymagania N4 zaczynają się od W-16. `W-15` jest zajęte przez wymaganie testowe N3 (bez karty, kryteria
`W-15/K1..K6` w zamkniętym zadaniu #43), więc kolejny wolny numer to W-16 (skill `sh-intake`, „Tryb
M”: numeracja dalej, bo kryteria `W-NN/Kn` w zamkniętych issue zostają).

## Ograniczenia (decyzje właściciela, obowiązujące)

- Produkcja zostaje na Lovable; agent nie edytuje ani nie publikuje w Lovable.
- Stara baza Supabase w chmurze bez zmian: migracja N4 działa tylko lokalnie i w CI, nie jest
  stosowana w chmurze. Jeśli Lovable po synchronizacji zaproponuje zastosowanie migracji, właściciel
  jej nie zatwierdza.
- ADR-005 (wyjątek od Zasady M1 w zakresie autoryzacji planu), ADR-007 (`private.has_any_role()`),
  ADR-009 i ADR-012 (jedna migracja zgodna wstecz, niestosowana w chmurze) obowiązują.
- Odbiór bez ręcznych scenariuszy: scenariusze odbioru N4 są weryfikowane w CI; właściciel sprawdzi
  aplikację ręcznie po wszystkich naprawach.
- Repo publiczne: w dokumentach i testach żadnych haseł, PIN-ów, e-maili kont testowych, sekretów ani
  danych osobowych (PIN testowy tylko z fikstury seeda).

## Użytkownicy

| Grupa | Potrzeba | Dostęp do funkcji po zmianie |
|---|---|---|
| Administrator, Prezes | Pełne zarządzanie, wejście do wszystkich paneli | Załadunek, PIN i braki dowolnego punktu, dostępność B2B: jak dziś |
| Logistyka, kierowca | Kompletacja i załadunek w panelu „Logistyka” | Załadunek z Mroźni jak dziś (pytanie 1); braki punktów i PIN: nie (żaden ich ekran) |
| Kierownik punktu | Braki swojego punktu, przyszły panel sprzedaży z PIN-em | Braki i PIN tylko swojego punktu, z aktualną rolą (pytania 2 i 4); załadunek: nie |
| Klient hurtowy | Katalog z dostępnością | Dostępność B2B jak dziś; pozostałe funkcje: nie |
| Produkcja, magazyn | Panele produkcji i magazynu | Bez dostępu do załadunku, PIN-u i braków (żaden ich ekran); dostępność B2B jak dziś (konto z rolą, N2); pozostałe ekrany jak dziś |
| Konto bez roli | Ekran oczekiwania na rolę | Załadunek, PIN, braki: odmowa; dostępność B2B: pusta lista jak po N2 |
| Osoba niezalogowana | Ekran logowania | Żadnej funkcji SECURITY DEFINER (brak EXECUTE) |

## Zakres

W zakresie:

- załadunek z Mroźni (`safe_dispatch_move`): kontrola zalogowania i aktualnej roli, autor ruchu =
  wywołujący (W-16, B-111, B-112, B-205);
- sprawdzanie PIN-u (`verify_employee_pin`): kontrola kierownika punktu z aktualną rolą i zarządu,
  działająca funkcja `crypt` z pustym albo jawnym `search_path` (W-17, B-115, B-206, B-120, B-213);
- braki punktu (`get_pos_live_shortages`): kierownik punktu z aktualną rolą i zarząd (W-18, B-116,
  B-207);
- dostępność B2B (`get_b2b_availability`): tylko granty, bez EXECUTE dla PUBLIC i `anon`; treść z N2
  bez zmian, bez kontroli `auth.uid()`, `authenticated` i `service_role` zachowują EXECUTE (W-19, B-117);
- wszystkie funkcje SECURITY DEFINER w `public` bez EXECUTE dla PUBLIC i `anon`, w tym funkcje ról z
  polityk (B-118) i funkcje triggerów; `authenticated` i `service_role` zachowują EXECUTE tam, gdzie
  są używane (W-20, pytanie 5);
- jedna nowa migracja zgodna wstecz (istniejące pliki migracji bez zmian, sygnatury funkcji bez zmian),
  przepisanie testów z tymi B-NNN z oczekiwanej porażki na zwykłe testy, nowe asercje ról i aktualnej
  roli (W-21);
- „Było → ma być” w kartach stanu obecnego F-11, F-16, F-22, F-24, F-25.

Poza zakresem:

- limit prób PIN-u i wejście do panelu sprzedaży z PIN-em (F-24; pytanie 3);
- warunek aktualnej roli w istniejących funkcjach i politykach, które sprawdzają tylko przypisanie do
  punktu (`submit_pos_inventory*`, polityki `point_employees`, `delivery_points`; osobne zlecenie albo
  macierz uprawnień);
- ograniczenie typów ruchów i lokalizacji w `safe_dispatch_move` (W-16 Z2) i transakcja całego
  załadunku (N7);
- zawężenie dostępności B2B do klientów hurtowych i zarządu (W-19); limit alokacji B-114 (N10);
- zmiana domyślnych uprawnień dla przyszłych funkcji (`alter default privileges`; W-20 Z3);
- stosowanie migracji w starej bazie w chmurze i publikacja w Lovable (ograniczenia wyżej);
- zmiany ekranów i frontendu (wywołania RPC zostają z tymi samymi parametrami).

## Wymagania

### W-16: Załadunek z Mroźni tylko dla ról z panelu Logistyka, z prawdziwym autorem (musi)

Jako właściciel chcę, żeby załadunek towaru z Mroźni na auto wykonywały tylko role z panelu
„Logistyka”, a ruch podpisywał ten, kto go wykonał, aby nikt z zewnątrz ani spoza logistyki nie
przesuwał towaru i nie podszywał się pod innych.

- Given osoba niezalogowana, konto bez roli albo kierownik punktu, when wywołuje załadunek, then
  odmowa i brak ruchu (B-111, B-205).
- Given logistyka wywołuje załadunek z autorem innego konta, when ruch powstaje, then autorem jest
  logistyka (B-112).
- Given logistyka, kierowca, Administrator albo Prezes, when ładują towar w panelu, then działa jak
  dziś.

### W-17: Sprawdzanie PIN-u działa i jest dostępne tylko kierownikowi punktu i zarządowi (musi)

Jako właściciel chcę, żeby sprawdzanie PIN-u pracownika działało i było dostępne tylko kierownikowi
tego punktu i zarządowi, aby PIN-ów nie dało się zgadywać z zewnątrz, a panel sprzedaży mógł później
z niego korzystać.

- Given osoba niezalogowana albo konto bez roli, when sprawdza PIN, then odmowa albo brak danych
  pracownika (B-115, B-206).
- Given kierownik punktu z aktualną rolą, when podaje poprawny PIN pracownika swojego punktu, then
  dostaje pracownika; when błędny, then brak wyniku (B-120, B-213).

### W-18: Braki punktu tylko dla kierownika punktu i zarządu (musi)

Jako właściciel chcę, żeby braki punktu widział tylko kierownik tego punktu i zarząd, aby dane
punktów nie były dostępne z zewnątrz.

- Given osoba niezalogowana albo konto bez roli, when odczytuje braki punktu, then odmowa bez danych
  (B-116, B-207).
- Given kierownik punktu z aktualną rolą, Administrator albo Prezes, when otwierają „BRAKI” albo
  „Stan POS”, then działa jak dziś.

### W-19: Dostępność B2B tylko po zalogowaniu (musi)

Jako właściciel chcę, żeby dostępność towaru dla klientów hurtowych nie była dostępna bez logowania,
aby stany magazynu nie wyciekały na zewnątrz.

- Given osoba niezalogowana, when wywołuje dostępność B2B, then odmowa (B-117).
- Given klient hurtowy, Administrator albo Prezes, when otwiera katalog, then dostępność jak dziś;
  Given konto bez roli, then pusta lista jak po N2.

### W-20: Funkcje bazy z uprawnieniami właściciela niedostępne bez logowania (musi)

Jako właściciel chcę, żeby żadna funkcja bazy działająca z uprawnieniami właściciela nie była
dostępna bez logowania, aby nikt z zewnątrz nie sprawdzał ról kont ani nie wywoływał operacji
magazynowych.

- Given osoba niezalogowana, when wywołuje funkcję sprawdzania roli albo dowolną inną funkcję
  SECURITY DEFINER z `public`, then odmowa (B-118).
- Given zalogowany z dowolną rolą, when korzysta z aplikacji, then ekrany, zasady dostępu do tabel i
  funkcje triggerów działają jak dziś.

### W-21: Testy N4 jako zwykłe testy regresji (musi) (bez karty: wymaganie testowe, kryteria tutaj)

Jako właściciel chcę, żeby testy luk N4 były zwykłymi zielonymi testami, aby powrót luki czerwienił
CI, a regresja ról była widoczna.

- W-21/K1: Given `supabase/tests/`, when szukamy `todo` z B-111, B-112, B-115, B-116, B-117, B-118,
  B-120, then nie ma żadnego, a asercje z tymi numerami istnieją jako zwykłe testy i są zielone w
  jobie `baza`; asercje B-116 dla konta bez roli są zaostrzone do samej odmowy (bez wariantu „pusty
  wynik”, W-18/K1).
- W-21/K2: Given `tests/integracja/anon.test.ts`, when zmiana jest gotowa, then testy B-205, B-206,
  B-207, B-213 są zwykłymi `test` (bez `test.fails`), z tymi samymi oczekiwaniami (401, `42501`,
  pracownik z seeda) i są zielone w jobie `integracja`.
- W-21/K3: Given `katalog.sql`, when zmiana jest gotowa, then test „EXECUTE dla PUBLIC” i „EXECUTE dla
  anon” oczekuje braku funkcji SECURITY DEFINER z `public` (opis bez „luki B-111, B-115..B-118”), a
  sumy md5 i listy obiektów spoza N4 mają tę samą wartość co na `origin/main` (wzorzec N2, N3:
  osobne sumy tylko dla obiektów zmienionych w N4).
- W-21/K4: Given `rls_macierz.sql`, when zmiana jest gotowa, then komórki 9 tożsamości zalogowanych są
  takie jak przed zmianą, a `anon` ma „nie” wszędzie.
- W-21/K5: Given oznaczenia innych błędów (np. B-114 `todo`, B-502 `test.fail()` w e2e F-23), when
  zmiana jest gotowa, then zostają bez zmian względem `origin/main`.
- W-21/K6: Given pełny przebieg CI na PR, when joby `lint`, `typecheck`, `test`, `baza`, `integracja`,
  `e2e` (chromium, webkit), `gitleaks` się kończą, then wszystkie są zielone, a `db advisors` nie ma
  nowych ostrzeżeń względem ostatniego przebiegu na `main` (ostrzeżenia o funkcjach SECURITY DEFINER
  wykonywalnych przez `anon` znikają).
- W-21/K7: Given karty stanu obecnego F-11, F-16, F-22, F-24, F-25, when zmiana jest gotowa, then mają
  wypełnione „Było → ma być” z kryteriami W-16–W-20.

## Karty funkcji

| Wymaganie | Karta | Rodzaj (pelna, skrocona) | Ekrany z designu |
|---|---|---|---|
| W-16 | `funkcje/W-16.md` | pelna (uprawnienia, autor ruchu) | brak designu; „Logistyka” → „Zamówienia” bez zmian (F-16) |
| W-17 | `funkcje/W-17.md` | pelna (uprawnienia, PIN i imię pracownika) | brak designu; panel PIN nieosiągalny (F-24) |
| W-18 | `funkcje/W-18.md` | pelna (uprawnienia, dane punktu) | brak designu; „BRAKI” i „Stan POS” bez zmian (F-22, F-11) |
| W-19 | `funkcje/W-19.md` | skrocona (tylko granty) | brak designu; katalog B2B bez zmian (F-25) |
| W-20 | `funkcje/W-20.md` | skrocona (reguła bazy bez ekranu) | nie dotyczy: brak ekranu |
| W-21 | bez karty | nie dotyczy | nie dotyczy |

## Lista startowa

`docs/00-intake/lista-startowa.md`: brak nowych rzeczy zewnętrznych (wszystkie pozycje „nie dotyczy”).

## Typ projektu

Przejęta aplikacja webowa (SPA z Lovable, backend Supabase); zmiana tylko w migracji SQL, testach i
kartach stanu obecnego.

| Konsekwencja | Ustalenie |
|---|---|
| Narzędzia testowe | pgTAP (`supabase/tests/`, job `baza`: migracje na czystej bazie, `db lint`, `db advisors`); Vitest integracyjny (`tests/integracja/anon.test.ts`, job `integracja`: REST bez nagłówka i z kluczem `anon`); regresja e2e wszystkich paneli (Playwright, job `e2e`, chromium i webkit) |
| Dodatkowe punkty DoD | Brak `todo`/`test.fails` z numerami N4; `katalog.sql` bez funkcji SECURITY DEFINER wykonywalnych przez PUBLIC i `anon`, z sumami „reszty” jak na `main`; macierz ról bez zmian dla zalogowanych; nowa migracja bez zmiany istniejących plików i sygnatur |
| Ograniczenia runnera | Lokalnie `shctl db test` (pgTAP) poza sandboxem; integracja i e2e tylko w CI |
| Kroki ręczne właściciela | Checkpoint specyfikacji i planu, odbiór w CI; żadnych działań w chmurze ani Lovable |

## Stack

| | Wybór | Uzasadnienie |
|---|---|---|
| Rekomendacja | Bez zmian: kontrakt z `AGENTS.md`; jedna nowa migracja SQL: `create or replace` trzech RPC z W-16–W-18 z tymi samymi sygnaturami (kontrola `auth.uid()`, także pustego dla `service_role`, i aktualnej roli przez `has_role`/`is_admin_or_ceo`/`is_pos_leader_for_location`, `search_path` pusty albo jawny, `extensions.crypt`); `get_b2b_availability` (W-19) bez zmiany treści, tylko granty; `revoke execute … from public, anon` dla funkcji SECURITY DEFINER w `public` i jawne `grant execute … to authenticated, service_role` tam, gdzie są używane (`get_b2b_availability`: oba) | Zgodne z raportem M1 („revoke execute … from public, anon; auth.uid() i rola w treści; set search_path = ''”) i z wzorcem N2/N3 (ADR-007, ADR-009, ADR-012); frontend bez zmian, bo sygnatury i parametry zostają |
| Alternatywa | Przeniesienie funkcji do schematu `private` z cienkimi wrapperami w `public` albo przepisanie ekranów na edge functions z `service_role` | Zmienia sygnatury i typy `src/integrations/supabase/types.ts` albo hooki frontendu, co przy zakazie zmian w Lovable i braku zmian ekranów jest większym ryzykiem regresji; sensowne przy nowej bazie produkcyjnej |

## Hosting

Bez zmian, według `docs/konfiguracja.md` (`hosting`, `zaakceptowany: false`): aplikacja w Lovable,
stara baza Supabase Cloud (UE) bez zmian; rozwój i testy na lokalnym Supabase (ADR-002). Migracja nie
jest stosowana w chmurze w tym zleceniu.

## Design

Nie dotyczy: zmiana nie zmienia ekranów. Panele logistyki, punktu, zarządu i klienta hurtowego
działają jak w F-11, F-16, F-22, F-25; właściciel nic nie dostarcza do `docs/00-intake/zrodla/`.

## Kroki ręczne właściciela

- Checkpoint specyfikacji (paczka pytań i lista „Do potwierdzenia” niżej) i planu; odbiór na
  podstawie CI.
- Nic w panelu Supabase ani w Lovable. Jeżeli Lovable po synchronizacji zaproponuje zastosowanie
  nowej migracji w bazie, nie zatwierdzać.

## Ryzyka

| Obszar | Ocena (tak, nie, do ustalenia) | Skutek |
|---|---|---|
| Auth i RLS, role użytkowników | tak | Minimum M. ADR w 04-plan: granty i kontrola ról funkcji SECURITY DEFINER N4. Wiadomo: 19 funkcji SECURITY DEFINER w `public`, każda z EXECUTE dla PUBLIC i `anon` (`katalog.sql`); `revoke … from public` odbiera też `authenticated`, jeśli nie ma jawnego grantu, a funkcje ról są wołane z wyrażeń polityk w imieniu zalogowanego; 29 polityk jest `to public`; `is_pos_leader_for_location` sprawdza tylko przypisanie, więc nowe warunki kierownika punktu łączą je z `has_role(…,'pos_leader')`; `get_pos_live_shortages` i `get_b2b_availability` są `language sql`; `pgcrypto` jest w `extensions`; edge function `update-b2b-order` woła `is_admin_or_ceo` jako `service_role`; N3 nadał strażnikom EXECUTE dla `authenticated`. Plan rozstrzyga: role i kolejność warunków w każdej z trzech RPC W-16–W-18 (odpowiedzi 1, 2, 4; `get_b2b_availability` tylko granty), mechanizm dla polityk `to public` (`to authenticated` albo sam revoke), EXECUTE funkcji triggerów (pytanie 5), `search_path` i schemat `crypt`, sposób odmowy w funkcjach `language sql`, nowe sumy `katalog.sql` i dowód „bez regresji” (macierz ról, e2e wszystkich paneli, advisors) |
| Płatności | nie | — |
| Dane osobowe | tak | Minimum M. ADR w 04-plan: ten sam ADR N4. Wiadomo: `verify_employee_pin` zwraca imię pracownika i porównuje skrót PIN-u; po naprawie B-120 funkcja zacznie działać, więc bez kontroli dostępu umożliwiłaby zgadywanie czterocyfrowych PIN-ów. Plan rozstrzyga: kontrolę przed odczytem `point_employees`, brak PIN-u w komunikatach i logach, limit prób według odpowiedzi 3 |
| AI przetwarzające dane użytkowników | nie | — |
| Migracje bazy produkcyjnej | do ustalenia | Minimum M. ADR w 04-plan: nowa migracja N4 zgodna wstecz, niestosowana w chmurze (jak ADR-009, ADR-012). Wiadomo: migracje z repo trafiają do Lovable przez synchronizację GitHuba; frontend się nie zmienia, więc obecna wersja aplikacji musi działać na nowym schemacie dla wszystkich ról; sygnatury RPC bez zmian (typy `src/integrations/supabase/types.ts`). Plan rozstrzyga: kolejność po migracji N3, sposób cofnięcia (migracja przywracająca granty i treści), zapis ryzyka synchronizacji |
| Upload plików, integracje zewnętrzne | nie | — |
| Płatne usługi, sekrety, nowe konta | nie | Brak nowych kont i kluczy; klucze lokalne z `supabase status` w CI |

Ryzyko przyjęte przez właściciela (ograniczenia wyżej): stara baza w chmurze zachowuje luki N4 (w tym
anonimowe wywołanie załadunku) do czasu nowej bazy produkcyjnej.

Ryzyko regresji: odebranie EXECUTE od PUBLIC bez jawnego grantu dla `authenticated` zepsułoby polityki
RLS i ekrany wszystkich ról; dowód: macierz ról (`rls_macierz.sql`), testy RPC i triggerów oraz job
`e2e` wszystkich paneli. Kierowca ładuje dziś towar w panelu „Logistyka”; odpowiedź inna niż w
pytaniu 1 wymaga decyzji, czy kierowca traci ten ekran.

Ryzyko przyszłych zmian z Lovable: funkcje dodane później przez Lovable dostaną domyślne EXECUTE dla
PUBLIC; test `katalog.sql` (W-21/K3) czerwieni CI przy takiej zmianie.

## Szacunek poglądowy

| Miara | Wartość |
|---|---|
| Zadania | 1 (jedna migracja i te same pliki testów pgTAP; podział dałby konflikty w `katalog.sql` i w grantach) |
| Czas kalendarzowy | 1–2 dni robocze z review i CI |
| Czas właściciela | ok. 30 min (odpowiedź na paczkę pytań, checkpoint specyfikacji i planu, odbiór na podstawie CI) |

## Tryb procesu

Tryb M (zlecono 2026-12-05T19:05Z): uprawnienia funkcji bazy, dane osobowe pracowników i migracja to
obszary ryzyka, a proces wymaga dla nich trybu M bez podziału na S.

## Do potwierdzenia

| Nr | Karta | Pytanie albo założenie | Proponowana odpowiedź | Źródło (pytanie, zdecyduj sam, luka bez pytania) |
|---|---|---|---|---|
| 1 | W-16 (Z1) | Kto może ładować towar z Mroźni na auto przez funkcję bazy | Logistyka, kierowca, Administrator i Prezes (role z wejściem do panelu „Logistyka”); magazyn nie, bo żaden jego ekran z tej funkcji nie korzysta | pytanie 1 |
| 2 | W-17 (Z1) | Kto może sprawdzać PIN pracownika punktu | Kierownik tego punktu z aktualną rolą oraz Administrator i Prezes | pytanie 2 |
| 3 | W-17 (Z2) | Czy limit prób PIN-u wchodzi do N4 | Nie: panel PIN jest nieosiągalny, po N4 próbować mogą tylko kierownik tego punktu i zarząd; limit (zapis prób, blokada, odblokowanie) razem ze zleceniem udostępniającym panel sprzedaży F-24 | pytanie 3 |
| 4 | W-18 (Z1) | Kto widzi braki punktu | Kierownik tego punktu z aktualną rolą oraz Administrator i Prezes; logistyka nie (żaden jej ekran) | pytanie 4 |
| 5 | W-20 (Z1) | Czy odbieramy EXECUTE od PUBLIC i `anon` wszystkim 19 funkcjom SECURITY DEFINER, także `check_negative_stock` (w N3 „bez odbierania grantów”) | Tak, wszystkim; zalogowani i `service_role` zachowują dostęp tam, gdzie są używane; ostrzeżenie advisors przyjęte w N3 znika | pytanie 5 |
| 6 | W-16 (Z2) | Ograniczenie typu ruchu i lokalizacji w załadunku | Nie w N4: uprawnione role i tak zapisują ruchy wprost (polityka N3) | zdecyduj sam |
| 7 | W-16 (Z3) | Autor ruchu podany przez aplikację | Pomijany; `created_by` = wywołujący; parametr zostaje w sygnaturze (zgodność wstecz frontendu) | zdecyduj sam |
| 8 | W-16 (Z4), W-17 (Z3), W-18 (Z2) | Odpowiedź dla osoby bez uprawnień | Niezalogowana: brak EXECUTE (REST 401); zalogowana bez prawa: ogólna odmowa z bazy (NOT_AUTHORIZED) bez nowego tekstu na ekranie; braki: odmowa, nie pusta lista, także dla konta bez roli (asercje B-116 zaostrzone, W-18/K1) | zdecyduj sam |
| 9 | W-16–W-18 | Rola sprawdzana w chwili wywołania | Aktualna rola z `user_roles` (`has_role`); kierownik punktu: rola `pos_leader` i przypisanie do punktu jednocześnie; zarząd: `is_admin_or_ceo` | zdecyduj sam (wymóg review N3) |
| 10 | W-19 (Z1) | Kto widzi dostępność B2B | Jak po N2: konto z rolą widzi, bez roli pusta lista, niezalogowany odmowa; zawężenie do klienta i zarządu poza N4 | zdecyduj sam |
| 11 | W-20 (Z2) | Polityki `to public` przy odebraniu funkcji ról od `anon` | Plan wybiera `to authenticated` (wyrażenia bez zmian) albo sam revoke; kryterium: macierz zalogowanych bez zmian, `anon` bez danych | zdecyduj sam |
| 12 | W-20 (Z3) | Domyślne uprawnienia przyszłych funkcji | Poza N4; nową funkcję z EXECUTE dla `anon` wykryje `katalog.sql` | zdecyduj sam |
| 13 | W-17 | Co z panelem PIN po naprawie | Nadal bez wejścia; naprawa przywraca działanie funkcji, nie ekranu (raport M1 „B-120 naprawia PIN (F-24)” dotyczy funkcji) | luka bez pytania |
| 14 | W-21 | Karty stanu obecnego nie opisują tych luk | Zadanie dopisuje „Było → ma być” w F-11, F-16, F-22, F-24, F-25 | luka bez pytania |
| 15 | specyfikacja | Numer pierwszej karty N4 | W-16, bo W-15 jest wymaganiem testowym N3 z kryteriami w zamkniętym zadaniu #43 | luka bez pytania |
| 16 | W-16 (Z5), W-17, W-18 | Wywołanie z pustym `auth.uid()` jako `service_role` | Odmowa (NOT_AUTHENTICATED) w trzech RPC W-16–W-18: nic w `src/`, `supabase/functions/`, `e2e/` ani `tests/` nie woła ich jako `service_role`, a ruch musi mieć autora (W-16/K8); `get_b2b_availability` dla `service_role` jak dziś (fikstury e2e) | zdecyduj sam (review PR #46) |
