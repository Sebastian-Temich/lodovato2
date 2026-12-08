# ADR-030: Numer zamówienia B2B nadawany w bazie, z migracją zgodną wstecz w obie strony (N12)

Status: proponowana
Data: 2026-12-08

## Kontekst

- Specyfikacja N12 (rewizja `b102489`), karta `docs/00-intake/funkcje/W-61.md`; akceptacja właściciela
  2026-12-08 (`docs/decyzje.md`, odpowiedzi 1 i 2): numer `RRRRMMDD_nazwa`, data złożenia według
  Europe/Warsaw, nazwa punktu hurtowego klienta, a bez punktu nazwa konta, normalizacja do 30 znaków,
  końcówki `_2`, `_3`, numery wsteczne migracją, numer stały. Założenia karty Z7–Z9 (reguła zamiast
  dosłownego „kawiarnitychy”, notatka załadunku z numerem, numer u kierowcy tylko dla dostawy B2B).
- Obszar **Migracje bazy produkcyjnej**: `tak`. Zasady: `AGENTS.md` („Migracje”), ADR-004, ADR-023
  (numer partii nadawany w bazie, wzorzec), ADR-024, ADR-027, ADR-028. Ostatnia migracja:
  `20261207092219_n10_alokacje_i_braki_suche.sql`.
- Stan kodu: jedyny INSERT do `b2b_orders` w aplikacji to `public.submit_b2b_order` (ostatnia treść w
  migracji N10, SECURITY DEFINER, blokada doradcza na klienta, idempotencja po `_client_request_id`).
  Poza aplikacją zamówienia wstawiają wprost `supabase/seed.sql` i dziewięć plików pgTAP (`rls_*`,
  `n7_*`, `n10_limit_alokacji.sql`); te wstawienia nie podają numeru i muszą dalej przechodzić.
- `public.zaladuj_zamowienie_b2b` (N7) zapisuje notatkę ruchu `'Załadunek B2B #' ||
  left(_order_id::text, 8)`, a `src/hooks/useLogistics.ts:253` składa tę samą notatkę po stronie
  ekranu.
- Ekrany czytają zamówienia częściowo przez `select('*')` z jawnym mapowaniem pól na typ ekranu
  (`useAdminB2BOrders.ts:27`, mapowanie na `AdminB2BOrder`), a częściowo z jawną listą kolumn: lista
  klienta `useB2BOrders` (`useB2B.ts:216-219`, mapowanie na `B2BOrder` z `src/types/admin.ts:102`),
  kompletacja `useAcceptedOrders` (`useLogistics.ts:88-92`, mapowanie na `AcceptedOrder`), porządkowanie
  (`AdminCleanup.tsx:19`); trasa kierowcy przez `delivery_points` (`useDeliveries.ts`). Składanie
  zamówienia `useSubmitB2BOrder` zwraca z wyniku RPC tylko `id` (`useB2B.ts:369-370`).
- Stara baza w chmurze zostaje bez zmian, a Lovable może opublikować kod N12 przed migracją bazy:
  nowa aplikacja musi działać na bazie bez kolumny (karta, przypadek brzegowy i W-61/K12); stara
  aplikacja musi działać na nowym schemacie (expand).
- `supabase/tests/katalog.sql` pilnuje sum md5 definicji funkcji i triggerów; nowe i zmienione obiekty
  zmieniają tam wpisy.

## Decyzja

1. **Jedna nowa migracja** `supabase/migrations/<znacznik UTC>_n12_numer_zamowienia_b2b.sql` (znacznik z
   chwili utworzenia, późniejszy niż `20261207092219`). Istniejące migracje bez zmian. Kolejność w
   pliku: kolumna → funkcje pomocnicze → numery wsteczne → ograniczenia → triggery → nowe treści
   `submit_b2b_order` i `zaladuj_zamowienie_b2b`.
2. **Kolumna:** `alter table public.b2b_orders add column order_number text;` (nullable na czas
   wypełnienia), potem w tej samej migracji `set not null`, `constraint b2b_orders_order_number_key
   unique (order_number)` i `constraint b2b_orders_order_number_format check (order_number ~
   '^[0-9]{8}_[a-z0-9]{1,30}(_[0-9]+)?$')`. NOT NULL i UNIQUE w jednej migracji są dopuszczalne, bo
   kolumnę wypełnia baza (pkt 5), a stara aplikacja jej nie wysyła ani nie czyta.
3. **Normalizacja nazwy** `private.normalizuj_nazwe_zamowienia(_nazwa text) returns text`, `immutable`,
   `search_path = ''`: najpierw `translate` polskich liter wielkich i małych na łacińskie (`ĄĆĘŁŃÓŚŹŻ`
   i `ąćęłńóśźż` → `acelnoszz`; bez rozszerzenia `unaccent` i bez zależności od `lower()` dla znaków
   spoza ASCII w kolacji bazy), potem `lower`, `regexp_replace(…, '[^a-z0-9]', '', 'g')`, `left(…, 30)`;
   wynik pusty albo `null` → `klient` (R3). Inne znaki diakrytyczne usuwa filtr `[^a-z0-9]`.
4. **Nazwa klienta** `private.nazwa_klienta_zamowienia(_client_id uuid) returns text`, `stable`,
   SECURITY INVOKER (wołana tylko z triggera i migracji), `search_path = ''`: nazwa punktu
   `public.pos_locations` z `type in ('b2b', 'b2b_virtual')` i `leader_id = _client_id`; przy kilku
   punktach ten o najstarszym `created_at` (remis: mniejsze `id`); bez punktu `public.profiles.name`;
   `_client_id` `null` albo brak profilu → `null` (normalizacja da `klient`, R6).
5. **Nadawanie numeru w bazie triggerem `BEFORE INSERT`** `private.nadaj_numer_zamowienia_b2b()` na
   `public.b2b_orders` (`for each row`), jak numer partii w ADR-023. Trigger uruchamia INSERT w
   `submit_b2b_order`, więc numer powstaje w tej samej transakcji co zamówienie (zamówienie bez numeru
   nie istnieje); obejmuje też seed i fikstury pgTAP, które wstawiają zamówienia wprost.
   - chwila = `coalesce(new.created_at, now())`; dzień = `(chwila at time zone 'Europe/Warsaw')::date`
     (R1, N8; test K4 podaje `created_at` wprost, więc nie zależy od stałego `now()` pgTAP);
   - baza numeru = `to_char(dzień, 'YYYYMMDD') || '_' || normalizuj(nazwa_klienta(new.client_id))`;
   - `pg_advisory_xact_lock(hashtextextended('b2b_order_number:' || baza, 0))` szereguje równoległe
     zamówienia z tą samą bazą (także dwóch klientów o tej samej nazwie, R4; K3);
   - następny numer: `baza`, gdy nie ma wiersza z `order_number = baza`, inaczej `baza || '_' ||
     (max końcówki + 1)` liczone po `order_number ~ ('^' || baza || '(_[0-9]+)?$')` (nazwa po
     normalizacji nie ma podkreślnika, więc końcówka jest jednoznaczna; brak końcówki liczy się jako 1);
   - trigger zawsze nadpisuje `new.order_number` (wartość z wywołania jest ignorowana), więc klient API
     nie wybierze numeru sam;
   - funkcja triggera SECURITY DEFINER (musi czytać `pos_locations`, `profiles` i numery innych
     klientów niezależnie od RLS wołającego), właściciel `postgres`, `search_path = ''`, `revoke all …
     from public, anon, authenticated`.
6. **Numer stały:** trigger `BEFORE UPDATE OF order_number` `private.chron_numer_zamowienia_b2b()`:
   `new.order_number is distinct from old.order_number` → `raise exception 'ORDER_NUMBER_IMMUTABLE'`
   (dla każdej roli, także `service_role`; R5, K7). Zmiana nazwy punktu, daty dostawy, pozycji
   (`zamien_pozycje_zamowienia_b2b`), statusu i archiwizacja nie dotykają kolumny.
7. **Numery wsteczne (R6, K6):** w migracji, przed triggerami z pkt 5–6, jedno `update` z CTE: baza
   numeru jak w pkt 5 z `created_at` każdego zamówienia i nazwą klienta w chwili migracji, potem
   `row_number() over (partition by baza order by created_at, id)`; pierwszy wiersz dostaje `baza`,
   kolejne `baza_2`, `baza_3`. Obejmuje zamówienia zarchiwizowane i z `client_id is null`. Potem
   ograniczenia z pkt 2.
8. **`submit_b2b_order`: `create or replace` z tą samą sygnaturą, typem wyniku, językiem i SECURITY
   DEFINER** (granty zostają). Jedyna zmiana treści względem N10: wynik ma dodatkowe pole
   `order_number` (przy nowym zamówieniu z `insert … returning`, przy odpowiedzi idempotentnej odczytane
   z istniejącego zamówienia; K8). Kolejność kontroli, blokady, limit alokacji i komunikaty bez zmian.
9. **`zaladuj_zamowienie_b2b`: `create or replace` z tą samą sygnaturą** i grantami; jedyna zmiana:
   notatka `'Załadunek B2B ' || order_number` (odczyt numeru zamówienia z `_order_id`; K10). Stare
   wpisy ruchów bez zmian (Z8). Ekran (`useLogistics.ts:253`) składa notatkę tak samo, z numerem, a gdy
   numeru nie ma (stara baza) dzisiejszą postacią.
10. **Granty i RLS:** bez nowych polityk. Kolumna wchodzi do dotychczasowego SELECT `b2b_orders` (te same
    osoby co dziś widzą zamówienie); zapis kolumny blokują triggery z pkt 5–6, bez zmiany grantów
    tabeli. Kierowca czyta numer przez zagnieżdżenie `transfer_orders` → `b2b_orders` w granicy
    istniejącej polityki N5 (`private.zamowienia_kierowcy()`); gdy RLS nie wyda zamówienia, ekran nie
    pokazuje numeru (nigdy błędu).
11. **Typy:** `src/integrations/supabase/types.ts` dostaje `order_number: string` w `Row` i opcjonalne
    w `Insert`/`Update` `b2b_orders` (format `supabase gen types`), bez innych zmian w tym zadaniu.
12. **Zgodność wstecz w obie strony (macierz):**

    | Ekran \ Baza | Stara baza (chmura, bez N12) | Nowa baza (lokalna/CI, z N12) |
    |---|---|---|
    | Stary ekran (Lovable przed publikacją) | Jak dziś | Jak dziś: kolumnę ignoruje, dodatkowe pole wyniku RPC ignoruje; zamówienia dostają numer w bazie; notatka załadunku z RPC z numerem |
    | Nowy ekran (N12) | Dzisiejszy skrót UUID (8 pierwszych albo 4 ostatnie znaki, jak dany ekran dziś), bez błędu i bez pustego ekranu (K12) | Pełny numer wszędzie (K9, K11) |

    Mechanizm po stronie ekranu: jedna funkcja `numerZamowienia(zamowienie, wariant)` w
    `src/lib/numerZamowienia.ts` (`order_number`, a gdy go brak, skrót UUID w wariancie `poczatek8` albo
    `koniec4`). Zapytania z `select('*')` dostają kolumnę same (mapowanie na typ ekranu przenosi
    `order_number`, a gdy go nie ma — `undefined`). `useSubmitB2BOrder` przekazuje `order_number` z
    wyniku RPC (na starej bazie pole nie istnieje, więc potwierdzenie pokazuje skrót). Zapytanie z
    jawną listą kolumn albo
    zagnieżdżeniem, które dodaje `order_number`, przy błędzie „kolumna nie istnieje” (`42703` albo
    `PGRST204`) ponawia się raz bez tej kolumny (wzorzec zapasu N10, ADR-028 pkt 7); inny błąd —
    dzisiejszy stan błędu.
13. **Testy (minimalne dowody migracji):**
    - `supabase db reset` od zera z seedem (job `baza`) i nowy plik pgTAP
      `supabase/tests/n12_numer_zamowienia.sql`: K1 (punkt „Kawiarnia Tychy”, `created_at` 2026-12-08
      w dzień polski → `20261208_kawiarniatychy`), K2 (`_2`, `_3`), K4 (`created_at` `2026-12-08
      23:30:00+00` → `20261209_…`; te same asercje po `set local timezone to 'America/New_York'`), K5
      (normalizacja: `Lodziarnia Żółć & Syn` → `lodziarniazolcsyn`, `'   '` → `klient`, nazwa 80 znaków →
      30), K6 (po migracji brak `null`, unikalność, format; zamówienie z `client_id null` → `…_klient`),
      K7 (zmiana nazwy punktu, daty, pozycji przez `zamien_pozycje_zamowienia_b2b`, statusu i archiwizacja
      nie zmieniają numeru; `update … set order_number` jako `authenticated` → odmowa), K10 (notatka
      `zaladuj_zamowienie_b2b`), wynik `submit_b2b_order` z `order_number`;
    - nowy test integracyjny `tests/integracja/numer-zamowienia-wspolbieznosc.test.ts`: K1 i K8 przez
      RPC (idempotencja: ten sam numer, `idempotent: true`), K3 (dwa równoległe zamówienia klienta:
      numery `baza` i `baza_2`, bez błędu unikalności);
    - `supabase/tests/katalog.sql`: tylko nowe sumy md5 `submit_b2b_order` i `zaladuj_zamowienie_b2b`
      (komentarz „N12, ADR-030”), wpisy nowych funkcji `private` (lista, md5, granty) i dwóch triggerów
      `b2b_orders` (md5 `pg_get_triggerdef`), `plan(N)`; pozostałe asercje bez zmian;
    - testy pgTAP i integracyjne, które wstawiają zamówienia wprost, przechodzą bez zmian (numer z
      triggera).
14. **Cofnięcie** (komentarz w nagłówku migracji): nowa migracja z `drop trigger` obu triggerów, `drop
    function` trzech funkcji `private`, treściami `submit_b2b_order` i `zaladuj_zamowienie_b2b`
    skopiowanymi z N10 i N7 oraz `alter table … drop constraint` dwóch ograniczeń; kolumna zostaje
    (contract dopiero w kolejnym wydaniu, gdy żaden ekran jej nie czyta). Nowy ekran po cofnięciu bazy
    działa (kolumna dalej jest; bez niej — skrót UUID). Rewert ekranu: rewert PR.
15. **Chmura i Lovable:** jak ADR-028 pkt 13: migracja tylko lokalnie i w CI, bez publikacji i edycji w
    Lovable, bez zmian starej bazy.

## Rozważane opcje

- **Nadawanie wyłącznie w treści `submit_b2b_order`:** odrzucone — `seed.sql` i dziewięć plików pgTAP
  wstawia zamówienia wprost; po `NOT NULL` przestałyby przechodzić (zmiana wielu istniejących testów i
  seeda poza zakresem). Trigger daje to samo dla aplikacji (INSERT w RPC) i zostawia testy bez zmian.
- **Numer jako klucz zamówienia zamiast UUID:** odrzucone odpowiedzią 1 (R7).
- **Data dostawy w numerze:** odrzucone odpowiedzią 1 (pole bywa puste).
- **Licznik w osobnej tabeli `(dzień, nazwa) → n`:** odrzucone — dodatkowa tabela z RLS i grantami;
  odczyt `max` pod blokadą doradczą wystarcza przy liczbie zamówień dziennie (wzorzec ADR-023).
- **Odebranie kolumny z grantu UPDATE (granty kolumnowe):** odrzucone — wymaga przepisania grantów
  całej tabeli `b2b_orders` (ryzyko dla N3–N7); trigger z pkt 6 daje to samo dla wszystkich ról.
- **`unaccent`:** odrzucone — nowe rozszerzenie w bazie i zależność od słownika; `translate` dla
  liter polskich jest jawny i testowalny.
- **Dwie migracje (kolumna i backfill osobno):** odrzucone — jedna transakcja migracji wystarcza przy
  tej liczbie wierszy, a stara aplikacja nie zależy od kolejności kroków.

## Konsekwencje

- Każde zamówienie hurtowe na nowej bazie ma stały, unikalny numer, także zamówienia sprzed N12 i z
  seeda; numer zna klient, administrator, Prezes, logistyka i kierowca (dostawa B2B).
- Zamówienia z tą samą bazą numeru są szeregowane blokadą doradczą (krótka sekcja w transakcji).
- Stara aplikacja działa na nowym schemacie; nowa aplikacja działa na starej bazie ze skrótem UUID.
- `katalog.sql` pilnuje nowych definicji (md5).
- Dowody: `supabase db reset` od zera, job `baza` (pgTAP, `db lint`, `db advisors` bez nowych
  ostrzeżeń), test integracyjny współbieżności i idempotencji, test jednostkowy `numerZamowienia` z
  brakującym polem, e2e F-09, F-13, F-16, F-18, F-25.
