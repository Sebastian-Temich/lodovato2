# Plan: lodovato, cykl N10 (interfejs panelu admina, magazynu i B2B)

Źródło: `docs/00-intake/specyfikacja.md` w rewizji `bbb71d6` (zaakceptowana 2026-12-07 z propozycjami
odpowiedzi 1–7, założenia 8–21 bez zmian, `docs/decyzje.md`) oraz karty
`docs/00-intake/funkcje/W-49.md`–`W-55.md`; W-56 bez karty (kryteria W-56/K1–K8 w specyfikacji).
Wymagania przywołujemy numerami `W-NN`, kryteria kart jako `W-NN/Kn`. Zadania rozpisuje etap
`06-zadania` (`docs/06-zadania/zadania.yaml`).

Poprzednie cykle: `docs/cykle/M1/04-plan/plan.md` (M1–M3, T1–T9) i plany N1–N9 w
`docs/cykle/M2-…`–`docs/cykle/M10-n9-inwentaryzacja-punktu/04-plan/plan.md` (M4–M12, T10–T21). Ten plan
opisuje tylko zmianę; architektura, środowiska, ADR-001–027 i „Stack (kontrakt)” obowiązują dalej. N10
to naprawa w trybie wyjątku od Zasady M1 (ADR-005): wyłącznie pliki z „Zakresu autoryzacji” niżej.

N10 naprawia siedem błędów z raportu M1. Pięć tylko na ekranie (B-401, B-301, B-320, B-322 i B-340 w
wariancie A tylko w karcie i teście), dwa z bazą: nowa treść `submit_b2b_order` z limitem alokacji
(B-114) i widok najnowszych raportów suchych z zapasem na ekranie dla starej bazy (B-321). Wszystko w
jednej migracji (odp. 1, ADR-028). Nowy ekran działa na starej i nowej bazie (macierz zgodności,
ADR-028 pkt 11). Scenariusze odbioru sprawdza CI (decyzja 2026-12-05); właściciel nic nie robi w chmurze
ani w Lovable.

## Architektura

Bez zmian architektury aplikacji: SPA React + Vite rozmawia z Supabase (Auth, Postgres z RLS, edge
functions). N10 dotyka czterech ścieżek: klient hurtowy składa zamówienie (katalog → koszyk →
`rpc/submit_b2b_order`), administrator w panelu (`/admin`: „Użytkownicy”, „Mroźnia”, „Mag. Suchy”,
pulpit, „B2B”), magazynier wydaje towar (`/warehouse` → „Wydanie Towaru” → `rpc/wydaj_z_mrozni`, N7, bez
zmian) i okno archiwizacji (tylko karta i test).

### Moduły i punkty wejścia

| Moduł / funkcja | Punkt wejścia (strona, trasa, komenda, endpoint) | Design (pliki) | Wymagania | Kamień |
|---|---|---|---|---|
| Wydanie towaru z ilością | `/warehouse` → zakładka „Wydanie Towaru” (`transfer`) → `src/components/warehouse/TransferForm.tsx` → `useTransferOut` → `rpc/wydaj_z_mrozni` (bez zmian) | brak designu: pole „Ilość (szt.)” w stylu formularza (`Input`, `Label`), pod partią, przed kierowcą (karta W-49, Z3; F-15 `docs/00-analiza/funkcje/F-15.md`) | W-49 | M13 |
| Limit alokacji w bazie | API `POST /rest/v1/rpc/submit_b2b_order` (ta sama sygnatura, nowa migracja `supabase/migrations/<znacznik>_n10_alokacje_i_braki_suche.sql`) i `private.sprawdz_limit_alokacji` (poza API) | nie dotyczy | W-50 | M13 |
| Katalog i koszyk klienta hurtowego | `/b2b` → katalog `ProductCatalog.tsx` (bez zmian) → `useB2BAllocations`; „Złóż zamówienie” → `useSubmitB2BOrder` → `parseB2BError` (`src/hooks/useB2B.ts`) | brak designu: istniejący toast „Błąd”, katalog bez zmian wyglądu (F-10, F-25) | W-50 | M13 |
| Powód odmowy przy kontach | `/admin` → „Użytkownicy” → `src/components/admin/UsersList.tsx` (`callAdminApi`) → edge function `admin-users` (bez zmian) | brak designu: istniejący toast „Błąd” (F-03) | W-51 | M13 |
| „Dostępne” w Mroźni | `/admin` → „Mroźnia” → `AdminFreezerPanel.tsx` (bez zmian) → `useAdminFreezerData` (`src/hooks/useAdminFreezer.ts`) | brak designu: kolumna bez zmian wyglądu (F-07) | W-52 | M13 |
| Braki magazynu suchego i kafelek | `/admin` → „Mag. Suchy” → „Braki” (`src/components/admin/AdminDryStorage.tsx`) i pulpit → kafelek „Braki Suche” (`KPICards.tsx` bez zmian, `useAdminKPIs` w `src/hooks/useAdmin.ts`) → `GET /rest/v1/braki_suche_najnowsze` (nowy widok) albo zapas na starej bazie | brak designu: tabela i kafelek bez zmian wyglądu (F-06, F-02) | W-53 | M13 |
| Lista po edycji zamówienia hurtowego | `/admin` → „B2B” → rozwinięte zamówienie → „Edytuj” → `src/components/admin/EditB2BOrderModal.tsx` → `useUpdateB2BOrderItems` (bez zmian) | brak designu: okno bez zmian wyglądu (F-09) | W-54 | M13 |
| Archiwizacja z za krótkim powodem (wariant A) | `/admin` → „Archiwizuj” → okno „Archiwizacja rekordu” (`ArchiveActionMenu.tsx`, bez zmian); karta `docs/00-analiza/funkcje/F-13.md` | brak designu: bez zmian ekranu (odp. 7) | W-55 | M13 |
| Testy N10 jako regresja | job `baza` (pgTAP `rpc_b2b.sql`, nowe `n10_limit_alokacji.sql`, `n10_braki_suche.sql`, `katalog.sql`), `test` (Vitest), `e2e` (F-03, F-06, F-07, F-09, F-10, F-13, F-15; chromium, webkit), `integracja`, `lint`, `typecheck`, `gitleaks` | nie dotyczy | W-56 | M13 |

### Model danych

Bez zmian schematu tabel: bez nowych tabel, kolumn, indeksów, polityk i triggerów. Jedna nowa migracja
`supabase/migrations/<znacznik UTC>_n10_alokacje_i_braki_suche.sql` (ADR-028 pkt 1) z trzema obiektami:

- `create or replace public.submit_b2b_order(jsonb, text, date, uuid)`: ta sama sygnatura, wynik,
  SECURITY DEFINER i granty; `search_path = ''`, blokada `pg_advisory_xact_lock` na klienta, po
  dzisiejszych kontrolach (`OVERBOOK` bez zmian) wywołanie reguły limitu dla wołającego spoza zarządu
  (ADR-028 pkt 2);
- nowa `private.sprawdz_limit_alokacji(uuid, jsonb, timestamptz)`: reguła limitu z parametrem chwili
  (okresy Europe/Warsaw, bez `cancelled`/`rejected`, każda alokacja smaku, smak bez alokacji), kody
  `ALLOCATION_EXCEEDED:smak:okres:pozostało:w_koszyku` i `ALLOCATION_MISSING:smak`; bez EXECUTE dla
  PUBLIC, `anon`, `authenticated` (ADR-028 pkt 3–4);
- nowy widok `public.braki_suche_najnowsze` (`security_invoker`, `distinct on (location_id)` po
  `created_at desc, id desc`, tylko `shortage_qty > 0`, nazwy punktu i produktu, bez autora); SELECT
  tylko `authenticated` i `service_role` (ADR-028 pkt 5–6).

Zasada z M1 obowiązuje: migracje zgodne wstecz (expand/contract). N10 jest zgodna wstecz: stary ekran
woła tę samą sygnaturę (dostaje nowy błąd tylko przy przekroczeniu limitu i pokazuje ogólny komunikat),
a nowe obiekty tylko dodają. `src/integrations/supabase/types.ts`: tylko wpis widoku w `Views` (ADR-028
pkt 7). Cofnięcie: nowa migracja usuwająca widok i funkcję prywatną oraz przywracająca treść N2 (ADR-028
pkt 12). Seed bez zmian.

### Integracje

Bez zmian. Funkcje serwerowe (`supabase/functions/admin-users`, `update-b2b-order`) bez zmian; W-51
czyta tylko treść ich odpowiedzi.

### Bezpieczeństwo

- **Auth i RLS (ocena „do ustalenia” rozstrzygnięta w ADR-028):** `submit_b2b_order` zachowuje kontrolę
  roli N2, SECURITY DEFINER i granty N4; czyta alokacje i zamówienia tylko wołającego (`auth.uid()`).
  Funkcja prywatna niedostępna dla ról API. Widok `security_invoker` daje każdej roli dokładnie to, co
  RLS tabel raportów (`admin`, `ceo`, `logistics` — wszystko; `pos_leader` — własny punkt; inne — nic),
  `anon` bez SELECT (`42501`). Dowody: pgTAP `n10_braki_suche.sql` (role pozytywne i negatywne),
  `n10_limit_alokacji.sql`, `katalog.sql` (granty i md5), `rls_macierz.sql` bez zmian.
- **Utwardzenie:** `search_path = ''` i pełne nazwy w przepisanej funkcji DEFINER i nowej funkcji
  prywatnej (ADR-013, ADR-014, ADR-022, ADR-027).
- **Współbieżność (R6):** blokada doradcza na klienta w transakcji; pgTAP sprawdza jej obecność w
  definicji, wyścig dwóch transakcji ocenia review (pgTAP działa w jednej sesji, W-50/K9).
- **Dane osobowe:** bez nowych; widok bez `created_by`. Repo publiczne: w testach i dokumentach bez
  haseł, PIN-ów, adresów e-mail kont testowych i danych osobowych (identyfikatory kont z seeda tylko jako
  UUID, jak w istniejących testach).
- **Sekrety:** bez zmian; w CI tylko klucze lokalnego Supabase.

### Środowiska i droga na produkcję

Bez zmian względem cyklu M1 (ADR-002): LOCAL i CI na lokalnym Supabase, brak PREVIEW i STAGING, PROD to
Lovable + stara baza Supabase Cloud bez dostępu agentów. Migracja N10 tylko lokalnie i w CI, nigdy w
chmurze, bez zmiany haseł. Zmiany `src/` trafią do Lovable przez synchronizację; publikacja tylko
decyzją właściciela, a po niej W-49, W-51–W-55 działają na starej bazie (W-53 przez zapas na ekranie),
limit alokacji tylko w katalogu do zmiany bazy (ADR-028 pkt 11).

### Decyzje

ADR poprzednich cykli obowiązują ([ADR-001](adr/ADR-001-menedzer-pakietow.md)–[ADR-027](adr/ADR-027-migracja-n9-inwentaryzacja-zgodna-wstecz.md));
N10 korzysta z wyjątku od Zasady M1 z [ADR-005](adr/ADR-005-naprawy-n1-i-testy-uprawnien-uslugi-kont.md),
grantów i wzorca funkcji z [ADR-013](adr/ADR-013-granty-funkcji-security-definer-n4.md) i
[ADR-014](adr/ADR-014-kontrola-wywolujacego-w-rpc-n4.md), funkcji bazy N7 z
[ADR-022](adr/ADR-022-operacje-wieloetapowe-w-funkcjach-bazy-n7.md), zapisu zapasowego z
[ADR-024](adr/ADR-024-migracje-i-zapis-zapasowy-n7-zgodne-wstecz.md) i reguły dnia polskiego z
[ADR-023](adr/ADR-023-numer-partii-nadawany-w-bazie-n7.md) i
[ADR-025](adr/ADR-025-data-lokalna-europe-warsaw-na-ekranie-n8.md) (wszystkie bez zmian). Nowy:

- [ADR-028](adr/ADR-028-migracja-n10-limit-alokacji-i-braki-suche.md): jedna migracja z nową treścią
  `submit_b2b_order` (ta sama sygnatura, `search_path = ''`, `pg_advisory_xact_lock` na klienta,
  kontrola limitu po `OVERBOOK`, zarząd bez limitu), funkcją prywatną reguły limitu z parametrem chwili
  (okresy Europe/Warsaw, kody `ALLOCATION_EXCEEDED`/`ALLOCATION_MISSING`), widokiem
  `braki_suche_najnowsze` (`security_invoker`, granty bez `anon`), zapasem na ekranie dla starej bazy
  (`PGRST205`/`42P01`, zapytanie na punkt), stałą datą testu `2025-03-13 12:00+01` dla W-50/K10 i granic
  okresów, wpisami `katalog.sql`, macierzą zgodności i cofnięciem.

Dodatkowe ADR nie są potrzebne: W-49, W-51, W-52, W-54 to zmiany jednego pliku ekranu w istniejących
wzorcach (karty: „ADR nie dotyczy”), W-55 w wariancie A nie zmienia kodu.

## Kamienie milowe

Numeracja kamieni jest wspólna dla projektu: N9 to M12, więc N10 to kamień M13. Szkielet istnieje z
cyklu M1 (`T1`), więc nie ma kamienia szkieletu. Jeden kamień wystarcza: każde zadanie jest pionowym
przekrojem swojej ścieżki (baza, ekran, testy, karta), a podział na dwa kamienie wydłużyłby odbiór bez
zysku (wszystkie zadania są małe i trafiają do jednego odbioru właściciela).

| Nr | Kamień milowy | Rezultat | Wymagania | Warunek startu |
|---|---|---|---|---|
| M13 | Interfejs panelu admina, magazynu i B2B | Migracja N10 (ADR-028); baza odrzuca zamówienie ponad limit i smak bez alokacji, katalog liczy limit tą samą regułą; pole ilości w „Wydaniu Towaru”; powody odmowy w „Użytkownikach”; „Dostępne” w „Mroźni” jak w katalogu; braki suche i kafelek z najnowszego raportu punktu (zapas na starej bazie); lista po edycji zamówienia odświeżona; karta F-13 w wariancie A; osiem oznaczeń oczekiwanej porażki zdjętych (`grep` W-56/K2 pusty); karty F-02, F-03, F-06, F-07, F-09, F-10, F-13, F-15, F-25 z „Było → ma być”; dokumentacja wydania N10 z macierzą zgodności; CI zielone | W-49, W-50, W-51, W-52, W-53, W-54, W-55, W-56 | Plan zaakceptowany przez właściciela |

Poza zakresem kamienia: limit alokacji przy edycji zamówienia przez administratora i zmiany zakładki
„Alokacje” (W-50 R8); wydanie kilku partii jednym zapisem, zwroty i straty; zmiany funkcji serwerowych
`admin-users` i `update-b2b-order`, komunikaty błędów w innych oknach; data raportu suchego, filtr wieku,
błąd kafelka pulpitu (F-02 „Znane problemy”); dodawanie i usuwanie pozycji w edycji zamówienia;
dostępność całego panelu (backlog T-12); wariant B W-55; zmiany w starej bazie, publikacja w Lovable.

### Zarys zadań dla etapu `06-zadania`

Cztery grube zadania (ID dalej od `T21`). Pliki zadań są rozłączne poza `e2e/fikstury/dane-admin.ts`
(dopisanie pomocników tylko w razie potrzeby przez T22 i T23, rozwiązane zależnością T23 → T22). T22 i
T24 mogą iść równolegle; T23 czeka na migrację z T22 (widok W-53 w e2e); T25 jest ostatnie i zamyka
W-56 (pusty `grep`, dokumentacja wydania).

| ID | Tytuł | Wymagania i kryteria | Pliki (własne) | Zależności | Kategoria |
|---|---|---|---|---|---|
| T22 | Migracja N10 i limit alokacji klienta hurtowego (baza, katalog, komunikaty) | W-50/K1–K10; W-53/K3 i część bazy W-53/K5; W-56/K5, K8 | migracja N10; `supabase/tests/rpc_b2b.sql`, `n10_limit_alokacji.sql`, `n10_braki_suche.sql`, `katalog.sql`; `src/hooks/useB2B.ts`; `src/integrations/supabase/types.ts`; `tests/jednostkowe/alokacje-b2b.test.ts`; `e2e/admin/F-10-alokacje.spec.ts`; karty F-10, F-25 | T1 | baza |
| T23 | Panel admina: powody odmowy, „Dostępne” w Mroźni, braki suche i kafelek, lista po edycji zamówienia | W-51/K1–K4, W-52/K1–K3, W-53/K1, K2, K4, K5 (ekran), W-54/K1–K4 | `UsersList.tsx`, `useAdminFreezer.ts`, `AdminDryStorage.tsx`, `useAdmin.ts`, `EditB2BOrderModal.tsx`; cztery nowe testy jednostkowe; e2e F-03, F-06, F-07, F-09; karty F-02, F-03, F-06, F-07, F-09 | T22 | frontend |
| T24 | Wydanie towaru z mroźni z wybraną ilością | W-49/K1–K5 | `TransferForm.tsx`; `tests/jednostkowe/wydanie-ilosc.test.tsx`; e2e F-15; karta F-15 | T1 | frontend |
| T25 | Karta F-13 (B-340, wariant A) i dokumentacja wydania N10 | W-55/K1, K2, K4; W-56/K1–K4, K6, K7 (całość po T22–T24) | karta F-13; e2e F-13; `docs/wydanie/techniczna/wydanie-N10.md`, `docs/wydanie/produktowa/N10.md` | T22, T23, T24 | testy |

Ustalenia dla zadań (wiążące w `06-zadania`):

- `milestone: M13 Interfejs panelu admina, magazynu i B2B`; `typ: bug` (T22–T24), `typ: docs` (T25);
  `stack: [react, supabase]`; `db_migracja: true` tylko T22 (kryterium `supabase db reset` od zera,
  zgodność wstecz, komentarz cofnięcia).
- Każde zadanie: raport `docs/07-realizacja/T-NR.md` z numerami przebiegów CI i listą zdjętych
  oznaczeń; T22 dodatkowo obie wartości md5 `submit_b2b_order` (przed: `895da2e9b5844ebe81a2cc244355fa06`,
  po) i porównanie `db advisors` z ostatnim przebiegiem `baza` na `main` (bez nowych wpisów).
- Zdjęcie oznaczeń: T22 — `todo('B-114')` (`rpc_b2b.sql`); T23 — B-301 (dwa), B-320, B-321, B-322;
  T24 — B-401; T25 — B-340 (test przepisany na nowe kryterium F-13 z numerem B-340 w nazwie, bez
  `test.fail`). Numery błędów zostają w nazwach testów.
- Rozstrzygnięcia „według planu” z kart: W-49/K3 test jednostkowy z Testing Library
  (`wydanie-ilosc.test.tsx`), W-49/K4 nowy przypadek w e2e F-15; W-50/K7 nowy test e2e w F-10
  (zamówienie anulowane przez istniejący `wstawZamowienieKlienta` ze stanem `cancelled`), W-50/K10 część
  katalogu w teście jednostkowym; W-52/K3 test jednostkowy czystej funkcji wyliczenia
  (eksport z `useAdminFreezer.ts`); W-53/K2 w e2e F-06 (po zakładce „Braki (N)” pulpit i kafelek „Braki
  Suche”, plik F-02 bez zmian); W-54/K2 test jednostkowy z Testing Library; W-55 wariant A: test
  B-340 przepisany (nie usunięty), sprawdza nieaktywny przycisk dla „ab” i „  ab  ” i brak archiwizacji.
- Testy jednostkowe mają własne atrapy (`vi.mock`); `tests/jednostkowe/pomocnicze/atrapa-supabase.ts`
  bez zmian.
- Szacunek: 1–2 dni z review i CI.

Wszystkie kryteria są sprawdzalne testem, komendą w CI albo review diffu („Kryteria do potwierdzenia”
w `06-zadania`: brak; W-50/K9 — wyścig dwóch transakcji — review treści funkcji, jak w karcie).

## Zadania właściciela

N10 nie potrzebuje nowych kont, dostępów ani płatnych usług (`docs/00-intake/lista-startowa.md`:
wszystkie pozycje „nie dotyczy”).

| Zadanie | Przed | Uwagi |
|---|---|---|
| Akceptacja planu (ADR-028, cztery zadania T22–T25 w M13) | `06-zadania` | Wiadomość do orkiestratora |
| Nie publikować w Lovable bez osobnej decyzji; przy decyzji uwzględnić macierz zgodności (po publikacji pięć napraw ekranu i braki suche działają na starej bazie, limit alokacji tylko w katalogu do zmiany bazy) | po odbiorze N10 | Dokumentacja wydania N10 opisuje skutki publikacji |
| Nie zatwierdzać w Lovable propozycji zastosowania migracji N10 do starej bazy | cały czas | ADR-028 pkt 13 |
| Odbiór N10 na wynikach CI, raportach zadań i dokumentacji wydania; ręczne sprawdzenie po wszystkich naprawach (decyzja 2026-12-05) | zamknięciem zlecenia | Scenariusze O-1–O-8 |
| Konta prod na kontach klienta (nowy Supabase Cloud UE, później Vercel), projekt staging i `STAGING_DB_URL`, domena i DNS, zmienne prod w Vercel | zleceniem produkcyjnym | Poza N10 (ADR-002); N10 nie ma stagingu ani wdrożenia |

## Ryzyka

| Ryzyko | Skutek | Działanie (ADR, spike, dowody) | Właściciel |
|---|---|---|---|
| Produkcja w Lovable ze starymi ekranami do publikacji, stara baza bez limitu | Siedem błędów na produkcji do publikacji; B-114 do zmiany bazy | Przyjęte przez właściciela (specyfikacja); macierz w dokumentacji wydania (ADR-028 pkt 11) | właściciel |
| Zmiana zachowania klienta hurtowego (odmowa ponad limit i smaku bez alokacji) | Klient, który obchodził limit, dostaje odmowę | Zamierzone (odp. 2–4); komunikat z liczbami (W-50/K6) | właściciel |
| Istniejące testy zamawiające przez klienta z seeda wpadną w limit (alokacje seeda: Śmietanka 10/tydz., Pistacja 4/mies.) | Czerwone F-25, `rpc_b2b.sql`, `rls_logistyka_b2b.sql`, integracja | Kontrola limitu po `OVERBOOK` (test 100 szt. bez zmian); istniejące testy zamawiają Śmietankę po 1 szt.; W-50/K8 i W-56/K2 wymagają zieleni bez zmian oczekiwań — przy czerwieni z powodu limitu worker eskaluje zamiast zmieniać oczekiwania | worker T22, reviewer |
| Test pgTAP zależny od dnia uruchomienia (W-50/K10 „przed bieżącym tygodniem”) | Niestabilny wynik w pierwszych dniach miesiąca | Reguła w funkcji prywatnej z parametrem chwili, stała data `2025-03-13 12:00+01`, powtórka w strefie `America/New_York` (ADR-028 pkt 3, 9) | worker T22 |
| Wyścig dwóch zamówień tego samego klienta | Suma ponad limit | `pg_advisory_xact_lock` na klienta przed idempotencją i odczytem (ADR-028 pkt 2); pgTAP W-50/K9 + review | worker T22, reviewer |
| Pominięta kwalifikacja nazwy po `search_path = ''` | Błąd funkcji w czasie wykonania | `db lint`, pgTAP przez wszystkie gałęzie (`OVERBOOK`, limit, brak alokacji, idempotencja, zarząd, role) | worker T22, reviewer |
| Widok szerszy niż tabele raportów | Wyciek raportów innej roli | `security_invoker`, granty bez `anon`, pgTAP ról pozytywnych i negatywnych (ADR-028 pkt 5–6, 9) | worker T22, reviewer |
| Stary PostgREST w chmurze zwraca inny kod niż `PGRST205` | Braki suche puste na starej bazie | Zapas także na `42P01`; test jednostkowy obu kodów (W-53/K4) | worker T23 |
| Katalog i baza liczą okres inaczej (strefa przeglądarki) | Katalog pozwala na zamówienie, które baza odrzuci | Ta sama reguła Europe/Warsaw w obu miejscach; testy jednostkowe granic okresu (ADR-028 pkt 8) | worker T22 |
| Zdjęcie oznaczeń innych błędów albo zmiana pliku spoza zakresu | Utrata dowodów, naruszenie ADR-005 | W-56/K2 (`grep` pusty po T25, osiem linii przed), W-56/K4 (diff `src/`), review | workerzy, reviewer |
| Niestabilne e2e F-09/K3 (backlog N6 #62) | Ponowny przebieg CI | Znika z naprawą B-322 (W-54/K1); ponowny przebieg opisany w raporcie | worker T23 |

### Przewidywane ostrzeżenia advisors po zmianie

Widok z `security_invoker` nie daje `security_definer_view`; funkcje z ustawionym `search_path` nie dają
`function_search_path_mutable`; bez nowych tabel i polityk. Lista `detail` joba `baza` ma być
identyczna jak na `main` (porównanie w raporcie T22, metoda T-37, T-43); każdy nowy wpis to błąd
zadania.

## Scenariusze odbioru

Brak stagingu i sprawdzenia ręcznego w odbiorze: scenariusze sprawdza CI na PR zadań T22–T25 (joby
`lint`, `typecheck`, `test`, `baza`, `integracja`, `e2e`, `gitleaks`); właściciel odbiera na wynikach CI,
raportach zadań i dokumentacji wydania.

| Nr | Scenariusz | Kroki | Oczekiwany wynik | Wymagania | Kamień |
|---|---|---|---|---|---|
| O-1 | Limit alokacji w bazie | Job `baza`: `rpc_b2b.sql` (11 przy alokacji 10/tydz.) i `n10_limit_alokacji.sql` (4 zamówione + 6 / + 7; anulowane 8 + 10; Pistacja bez alokacji; klient bez alokacji; zarząd; blokada w definicji) | 11 odrzucone `P0001` z „ALLOCATION”, bez nowych wierszy; 6 zapis, 7 odmowa z „6”; 10 zapis; Pistacja `ALLOCATION_MISSING`; bez alokacji i zarząd zapis; `pg_advisory_xact_lock` w definicji; `todo('B-114')` zdjęte | W-50/K1–K5, K9 | M13 |
| O-2 | Okresy i kilka alokacji ze stałą datą | Job `baza`: `private.sprawdz_limit_alokacji` z chwilą `2025-03-13 12:00+01`: 10/tydz. i 15/mies., zamówienie 8 z 2025-03-05, koszyk 8 i 7; zamówienia wokół północy 2025-03-09/10 i 2025-02-28/03-01; powtórka w strefie `America/New_York` | `ALLOCATION_EXCEEDED:Śmietanka:monthly:7:8`, 7 bez błędu; poprzedni tydzień i miesiąc się nie liczą, bieżący się liczy; wynik niezależny od strefy sesji | W-50/K3, K10 | M13 |
| O-3 | Komunikaty i katalog klienta hurtowego | Job `test`: `alokacje-b2b.test.ts` (`parseB2BError`, okresy Europe/Warsaw, jedna pozycja na smak); job `e2e`: F-10 W-50/K7 (anulowane 4, alokacja 10) i F-10/K1–K3 | Teksty karty W-50 z nazwą i liczbami („na ten tydzień”/„na ten miesiąc”), inne błędy bez zmian; katalog 10 przy anulowanym 4; najmniejszy pozostały limit (7 przy K10); F-10/K1–K3, F-25 zielone bez zmian oczekiwań | W-50/K6–K8, K10 | M13 |
| O-4 | Wydanie części partii | Job `e2e`: F-15/K1 (4 z 10), F-15/K1 (stan obecny), nowy przypadek świeżej partii z ilością 3; job `test`: `wydanie-ilosc.test.tsx` (0, 11, puste, 4,5) | Mroźnia 6, auto 4, punkt trasy z dniem polskim; „Wydaj Towar (10 szt.)” bez zmian; wydane 3 po „Tak, wydaj mimo to”; „Podaj ilość od 1 do 10 szt.”, przycisk nieaktywny, bez zlecenia; F-15/K2–K4, W-37, W-43 zielone; `test.fail` B-401 zdjęte | W-49/K1–K5 | M13 |
| O-5 | Panel admina: odmowa, Mroźnia, edycja zamówienia | Job `e2e`: F-03/K3, K4 (B-301), F-07/K1 (B-320 i stan obecny), F-09/K3 (B-322); job `test`: testy `callAdminApi`, wyliczenia „Dostępne”, okna edycji | „Nie możesz usunąć swojego konta”, „Nie można usunąć ostatniego administratora”, dane bez zmian; „Dostępne” 1 i 4, nigdy ujemne; „3 szt × 40.00 PLN” bez przeładowania, porzucone zmiany nie zostają, cache bez mutacji; „Błąd serwera” bez treści; `test.fail` zdjęte | W-51/K1–K4, W-52/K1–K3, W-54/K1–K4 | M13 |
| O-6 | Braki suche z najnowszego raportu | Job `baza`: `n10_braki_suche.sql`; job `e2e`: F-06/K3 (B-321) z kafelkiem na pulpicie; job `test`: zapas na `PGRST205`/`42P01` | Tylko najnowszy raport każdego punktu, remis po `id`; role zarządu widzą, `b2b_client`/`driver`/bez roli 0 wierszy, `anon` `42501`; punkt bez braku znika, kafelek = „Braki (N)”; zapas daje ten sam wynik | W-53/K1–K5 | M13 |
| O-7 | Migracja zgodna wstecz i katalog bazy | Job `baza` (`supabase db reset` od zera, pgTAP, `db lint`, `db advisors`); `git diff origin/main -- supabase/ src/integrations/`; `katalog.sql` | Jeden nowy plik migracji z komentarzem cofnięcia; istniejące migracje, `functions/`, seed bez zmian; `types.ts` tylko wpis widoku; w `katalog.sql` zmienione tylko md5 i `search_path` `submit_b2b_order` oraz wpisy nowych obiektów; advisors jak na `main` | W-56/K4, K5, K8 | M13 |
| O-8 | Regresja, karta F-13 i granice N10 | Job `e2e`: F-13/K2 i test B-340 (wariant A); `grep -rnE '^[[:space:]]*(test\.fails?\(|select todo\()' e2e tests supabase/tests src`; pełny przebieg CI na PR T25; `git diff origin/main -- src/`; karty F-02, F-03, F-06, F-07, F-09, F-10, F-13, F-15, F-25; dokumentacja wydania N10 | Przycisk nieaktywny dla „ab” i „  ab  ”, „abc” archiwizuje; karta F-13 K2 o nieaktywnym przycisku; `grep` pusty; testy N7 (W-41), N8 (W-45), N9 (W-48) zielone, joby zielone, `lint:prog` w progu; diff `src/` tylko w plikach z zakresu; karty z „Było → ma być”; macierz zgodności opisana | W-55/K1, K2, K4, W-56/K1–K4, K6, K7 | M13 |

## Zakres autoryzacji

Po akceptacji orkiestrator zapisuje go w `decyzje.md` przez `shctl decision add --rola wlasciciel`.

- Na co: kamień M13 cyklu N10 (zadania T22–T25 i ewentualne QA kamienia).
- Zakres: W-49–W-56 w granicy ADR-005 i ADR-028. Zmiany wyłącznie w:
  - nowej migracji `supabase/migrations/<znacznik UTC>_n10_alokacje_i_braki_suche.sql` (tylko trzy
    obiekty z ADR-028 pkt 1–6 i komentarz cofnięcia) — T22;
  - `supabase/tests/rpc_b2b.sql` (zdjęcie `todo('B-114')`, sprawdzenie braku nowych wierszy; istniejące
    asercje bez zmiany oczekiwań), nowych `supabase/tests/n10_limit_alokacji.sql` i
    `supabase/tests/n10_braki_suche.sql`, `supabase/tests/katalog.sql` (tylko wpisy z ADR-028 pkt 10) —
    T22;
  - `src/hooks/useB2B.ts` (`parseB2BError`, `useB2BAllocations` i ich czyste funkcje pomocnicze) i
    `src/integrations/supabase/types.ts` (tylko wpis widoku `braki_suche_najnowsze` w `Views`) — T22;
  - `src/components/admin/UsersList.tsx` (`callAdminApi`), `src/hooks/useAdminFreezer.ts`
    (`availableQty`), `src/components/admin/AdminDryStorage.tsx` i `src/hooks/useAdmin.ts`
    (`useAdminKPIs` i wspólne pobieranie braków z zapasem), `src/components/admin/EditB2BOrderModal.tsx`
    (kopia pozycji, stan przy otwarciu) — T23;
  - `src/components/warehouse/TransferForm.tsx` (pole ilości i walidacja) — T24;
  - testach jednostkowych (nowe pliki): `tests/jednostkowe/alokacje-b2b.test.ts` (T22),
    `uzytkownicy-blad-serwera.test.ts`, `mroznia-dostepne.test.ts`, `braki-suche-zapas.test.ts`,
    `edycja-zamowienia-b2b.test.tsx` (T23), `wydanie-ilosc.test.tsx` (T24);
  - e2e: `e2e/admin/F-10-alokacje.spec.ts` (nowy test W-50/K7; T22); `e2e/admin/F-03-uzytkownicy.spec.ts`,
    `F-06-konfiguracja-pos.spec.ts`, `F-07-mroznia-stan.spec.ts`, `F-09-zamowienia-b2b.spec.ts` (zdjęcie
    `test.fail`, nowe przypadki z kart; T23); `e2e/operacje/F-15-magazyn.spec.ts` (T24);
    `e2e/admin/F-13-trasy-porzadkowanie.spec.ts` (test B-340 na nowe kryterium; T25);
    `e2e/fikstury/dane-admin.ts` (T22, T23) i `e2e/fikstury/dane-operacje.ts` (T24) — tylko dopisanie
    pomocników, bez zmiany istniejących; istniejące testy bez zmiany oczekiwań;
  - kartach stanu obecnego (sekcje kryteriów i „Było → ma być”): `docs/00-analiza/funkcje/F-10.md`,
    `F-25.md` (T22), `F-02.md`, `F-03.md`, `F-06.md`, `F-07.md`, `F-09.md` (T23), `F-15.md` (T24),
    `F-13.md` (kryterium K2 na „przycisk nieaktywny, dopóki powód po `trim` ma mniej niż 3 znaki”; T25);
  - dokumentacji wydania N10 (`docs/wydanie/techniczna/wydanie-N10.md`,
    `docs/wydanie/produktowa/N10.md`; T25) i raportach zadań `docs/07-realizacja/T-NR.md`.
  Zdejmowane oznaczenia: tylko B-114, B-301 (dwa), B-320, B-321, B-322, B-340, B-401 (osiem linii
  `grep` W-56/K2); numery zostają w nazwach testów. Bez zmian: istniejące migracje,
  `supabase/functions/`, `supabase/seed.sql`, `supabase/config.toml`, `supabase/tests/rls_macierz.sql` i
  pozostałe pliki pgTAP, `tests/integracja/`, `tests/jednostkowe/pomocnicze/`, `src/hooks/useInventory.ts`,
  `src/hooks/useAdminB2BOrders.ts`, `src/lib/dataLokalna.ts`, `src/components/b2b/ProductCatalog.tsx`,
  `src/components/common/ArchiveActionMenu.tsx`, `src/hooks/useArchive.ts`, `src/components/admin/KPICards.tsx`,
  `AdminFreezerPanel.tsx`, `e2e/admin/F-02-pulpit.spec.ts`, `e2e/fikstury/konta.ts`,
  `e2e/fikstury/dane-pos-b2b.ts`, `playwright.config.ts`, `package.json` i lockfile. Dostępy: lokalny
  Supabase (`shctl db`) i runnery GitHuba (CI z lokalnym Supabase w Dockerze). Płatne usługi: tylko
  minuty GitHub Actions z limitu konta.
- Inne pliki `src/`, inne testy, polityki, funkcje bazy i zależności: zmiana nie jest potrzebna i nie
  jest objęta zakresem. Gdyby czerwony test pokazał, że naprawa wymaga zmiany innego pliku (także zmiany
  oczekiwań istniejącego testu przez limit alokacji), worker eskaluje zamiast poszerzać zakres.
- Do kiedy: do odbioru zlecenia N10 przez właściciela.
- Wymaga nowej decyzji właściciela: jakikolwiek dostęp do bazy w chmurze i zmiana jej haseł;
  zastosowanie migracji poza lokalną bazą i CI; limit przy edycji zamówienia przez administratora;
  zmiany zakładki „Alokacje”; wariant B W-55; zmiany funkcji serwerowych, seeda, zależności; publikacja
  albo zmiany w Lovable; naprawy innych `B-NNN` i dostępność panelu (T-12).

## Gotowość środowiska

`shctl doctor --json` o 2026-12-07T08:40Z (UTC): wynik `ok`, 0 błędów. Docker działa, gh, git, claude i
codex zalogowane, wolne 47 GB, `porty.md` jest, kopie Obsidian czyste. Uwaga bez wpływu na plan: repo
`sh-test-adopt` do usunięcia (orkiestrator). Testy integracyjne i e2e działają tylko w CI (jak w N1–N9);
zmiana `supabase/`, `src/` i `e2e/` uruchamia joby `baza`, `integracja` i `e2e`.

## Pytania do właściciela

Brak: decyzje planu wynikają z odpowiedzi 1–7 i założeń 8–21 specyfikacji. Decyzje techniczne do
wglądu przy akceptacji (ADR-028): blokada `pg_advisory_xact_lock` na klienta; limit sprawdzany po
kontroli dostępności (przy braku towaru klient dalej widzi komunikat o braku ilości); reguła limitu w
funkcji prywatnej z parametrem chwili, żeby test ze stałą datą był stabilny (drugi nowy obiekt bazy obok
widoku); widok `security_invoker` zamiast funkcji; `search_path = ''` w przepisanej funkcji (jak N4,
N7, N9).

## Następny krok

Właściciel akceptuje plan (ADR-028: jedna migracja zgodna wstecz z limitem alokacji w bazie i widokiem
najnowszych raportów suchych, zapas na ekranie dla starej bazy, macierz zgodności; cztery zadania
T22–T25 w kamieniu M13) wiadomością do orkiestratora „akceptuję plan N10”.
