# ADR-028: Migracja N10 zgodna wstecz: limit alokacji i zestawienie najnowszych raportów suchych (N10)

Status: proponowana
Data: 2026-12-07

## Kontekst

- Specyfikacja N10 (rewizja `bbb71d6`), karty W-49–W-55, wymaganie testowe W-56; akceptacja
  właściciela 2026-12-07 (odpowiedzi 1–7, `docs/decyzje.md`): jedna nowa migracja dla B-114 i B-321
  (odp. 1); limit liczony w tygodniu od poniedziałku i miesiącu kalendarzowym Europe/Warsaw według
  chwili złożenia, bez anulowanych i odrzuconych, zarchiwizowane się liczą, katalog liczy tak samo
  (odp. 2); smak bez alokacji odrzucany (odp. 3); komunikat z karty W-50 (odp. 4); najnowszy raport
  punktu bez limitu wieku, kafelek liczy to samo (odp. 6). Założenia intake: zarząd bez limitu (Z7),
  edycja zamówienia przez administratora bez limitu (Z5), kilka alokacji tego samego smaku — każda
  musi być spełniona, katalog pokazuje najmniejszy pozostały limit (Z8, R10).
- Obszar **Migracje bazy produkcyjnej**: `tak`; **Auth i RLS**: `do ustalenia` (rozstrzyga ten ADR,
  pkt 4–6). Zasady: `AGENTS.md` („Migracje”), ADR-004, ADR-009, ADR-012, ADR-015, ADR-018, ADR-021,
  ADR-024, ADR-027. Ostatnia migracja: `20261206215626_n9_inwentaryzacja.sql`.
- Kod po N9: `public.submit_b2b_order(jsonb, text, date, uuid)` z
  `20261205122310_n2_dane_dla_kont_bez_roli.sql:91-202`: SECURITY DEFINER, `search_path = public`,
  kontrola roli (N2), idempotencja po `_client_request_id`, pętla smaków z `FOR UPDATE` na `flavors`,
  `OVERBOOK`, zapis zamówienia, pozycji i rezerwacji; alokacji nie czyta (B-114). Granty z N4
  (`20261205200013_n4_rpc_i_granty.sql:336,356`). `b2b_allocations` nie ma unikalności
  `(client_id, flavor_id)`; `period` to `weekly` albo `monthly` (ekran traktuje brak jak `weekly`).
- Seed: klient hurtowy z seeda ma alokacje Śmietanka 10/tydzień i Pistacja 4/miesiąc. Istniejące testy
  zamawiają przez funkcję tylko Śmietankę po 1 szt. (`rpc_b2b.sql`, `rls_logistyka_b2b.sql`), a test
  `OVERBOOK` zamawia 100 szt. i oczekuje `OVERBOOK`, nie błędu alokacji.
- Raporty suche: `dry_stock_reports` i `dry_stock_report_items` z SELECT dla `admin`, `ceo`,
  `logistics` i `pos_leader` (własny punkt); ekran admina bierze 50 ostatnich raportów wszystkich
  punktów (B-321), kafelek liczy całą historię. Projekt ma widoki `security_invoker`
  (`katalog.sql`: „każdy widok public ma security_invoker”).
- pgTAP: cały plik testu to jedna transakcja, `now()` jest stałe i nie da się go przestawić. Kryterium
  W-50/K10 („zamówione w tym miesiącu przed bieżącym tygodniem”) nie ma takiej chwili w dniach
  miesiąca, w których tydzień zaczął się w poprzednim miesiącu, więc test liczący od `now()` byłby
  niestabilny (uwaga z review intake).
- Wyjątek od Zasady M1: ADR-005 (zmiany tylko w plikach z „Zakresu autoryzacji” planu N10, zdjęcie
  oznaczeń tylko B-401, B-114, B-301, B-320, B-321, B-322, B-340).

## Decyzja

1. **Jedna nowa migracja** `supabase/migrations/<znacznik UTC>_n10_alokacje_i_braki_suche.sql` ze
   znacznikiem z chwili utworzenia (`date -u +%Y%m%d%H%M%S`, późniejszym niż `20261206215626`).
   Zawiera dokładnie trzy obiekty: nową treść `public.submit_b2b_order` (pkt 2), nową funkcję
   `private.sprawdz_limit_alokacji` (pkt 3) i nowy widok `public.braki_suche_najnowsze` (pkt 5), z
   grantami z pkt 4 i 6. Bez nowych tabel, kolumn, indeksów, polityk i triggerów; seed bez zmian.
2. **`submit_b2b_order`: `create or replace` z tą samą sygnaturą** (`_items jsonb, _notes text default
   null, _delivery_date date default null, _client_request_id uuid default null`), typem wyniku
   `jsonb`, językiem `plpgsql` i SECURITY DEFINER; `create or replace` zachowuje właściciela i granty N4
   (bez `grant`/`revoke` dla tej funkcji). `types.ts` dla funkcji bez zmian. Zmiany względem treści N2:
   - **`search_path = ''`** i pełne nazwy (`public.b2b_orders`, `public.flavors`,
     `public.freezer_summary`, `public.has_role`, `public.is_admin_or_ceo`, …), jak ADR-013, ADR-014,
     ADR-022, ADR-027;
   - **blokada (W-50/K9, R6): `pg_advisory_xact_lock(hashtextextended('submit_b2b_order:' ||
     _user_id::text, 0))`** zaraz po kontroli `EMPTY_CART`, przed sprawdzeniem idempotencji, dla każdego
     wołającego. Wybór zamiast `FOR UPDATE` na `b2b_allocations`: blokada jednego klucza na klienta
     obejmuje też smak bez alokacji (R4) i klienta z kilkoma alokacjami (R10), nie zależy od liczby
     wierszy, jest brana raz przed blokadami `flavors` (stała kolejność, bez zakleszczeń z dzisiejszym
     `FOR UPDATE` na smakach) i szereguje tylko zamówienia tego samego klienta. Zwalnia się z końcem
     transakcji. Drugie równoległe zamówienie klienta czeka, a jego kolejne zapytania (READ COMMITTED,
     nowa migawka na instrukcję) widzą zatwierdzone pierwsze; ponowione żądanie z tym samym
     `_client_request_id` po odczekaniu dostaje `idempotent: true`;
   - **kolejność kontroli bez zmian dla dzisiejszych błędów:** rola, pusty koszyk, idempotencja, potem
     pętla smaków (`NOT_FOUND`, `INACTIVE`, `NOT_B2B`, `OVERBOOK`) jak dziś, a **po pętli, przed
     zapisem**, wywołanie `private.sprawdz_limit_alokacji(_user_id, _items, now())`, gdy wołający nie
     jest zarządem (`public.is_admin_or_ceo(_user_id)` fałszywe; Z7). Dzięki temu zamówienie 100 szt.
     dalej daje `OVERBOOK` (istniejący test), a zamówienie konta zarządu nie sprawdza alokacji;
   - zapis zamówienia, pozycji, rezerwacji i wynik bez zmian.
3. **`private.sprawdz_limit_alokacji(_client_id uuid, _items jsonb, _chwila timestamptz) returns
   void`** — cała reguła limitu z parametrem czasu (bez zmiany sygnatury `submit_b2b_order`), SECURITY
   INVOKER (wołana z funkcji DEFINER działa jako jej właściciel), `search_path = ''`, `volatile`.
   Reguły:
   - pozycje grupowane po `flavor_id` (suma `quantity`, pozycje z sumą ≤ 0 pomijane, jak dziś);
   - klient bez żadnego wiersza `b2b_allocations` → bez sprawdzania (R5);
   - klient z alokacjami, smak bez alokacji → `raise exception 'ALLOCATION_MISSING:%', nazwa_smaku`
     (P0001; R4, odp. 3);
   - okres alokacji (`coalesce(period, 'weekly')`): `_lok := _chwila at time zone 'Europe/Warsaw'`;
     tydzień `[date_trunc('week', _lok), + 1 week)`, miesiąc `[date_trunc('month', _lok), + 1 month)`,
     granice zamieniane z powrotem na `timestamptz` przez `at time zone 'Europe/Warsaw'` (północ lokalna;
     tydzień ze zmianą czasu ma 167 albo 169 godzin); warunek zakresowy `created_at >= początek and
     created_at < koniec` (R2, odp. 2; reguła dnia jak ADR-023, ADR-025, ADR-027);
   - wykorzystanie: suma `b2b_order_items.quantity` smaku w zamówieniach klienta z okresu ze
     `status not in ('cancelled', 'rejected')`, bez filtra archiwizacji (R3);
   - każda alokacja smaku musi się zmieścić (R10): dla każdej `pozostało = max_quantity −
     wykorzystanie`; alokacje sprawdzane od najmniejszego `pozostało` (remis: `weekly` przed
     `monthly`), pierwsza niespełniona → `raise exception 'ALLOCATION_EXCEEDED:%:%:%:%', nazwa_smaku,
     period, greatest(pozostało, 0), ilość_w_koszyku` (P0001);
   - **kody i treść błędu:** prefiksy `ALLOCATION_MISSING` i `ALLOCATION_EXCEEDED` (test B-114 oczekuje
     `^blad:P0001:.*(alloc|alokac)` bez rozróżniania wielkości liter), pola rozdzielone `:`, liczby na
     końcu (ekran czyta pola od końca, więc dwukropek w nazwie smaku nie psuje odczytu).
4. **Granty funkcji `private.sprawdz_limit_alokacji`:** `revoke all on function … from public, anon,
   authenticated`; bez grantu dla `service_role`. Woła ją wyłącznie `submit_b2b_order` (DEFINER,
   właściciel `postgres`) i właściciel testu pgTAP. Nie jest w API (schemat `private` poza
   PostgREST), więc `types.ts` jej nie zna.
5. **Zestawienie W-53: widok `public.braki_suche_najnowsze` z `with (security_invoker = true)`**:
   ```sql
   with najnowsze as (
     select distinct on (r.location_id) r.id, r.location_id, r.created_at
     from public.dry_stock_reports r
     order by r.location_id, r.created_at desc, r.id desc
   )
   select n.location_id, l.name as location_name, n.id as report_id, n.created_at as report_created_at,
          i.product_id, p.name as product_name, i.current_qty, i.optimal_qty, i.shortage_qty
   from najnowsze n
   join public.dry_stock_report_items i on i.report_id = n.id and i.shortage_qty > 0
   left join public.pos_locations l on l.id = n.location_id
   left join public.dry_products p on p.id = i.product_id;
   ```
   Wybór widoku zamiast funkcji: `security_invoker` stosuje RLS tabel raportów, punktów i produktów
   wołającego, więc zestawienie z definicji nie daje więcej niż tabele (wymóg specyfikacji); funkcja
   SECURITY DEFINER wymagałaby własnej kontroli ról, a INVOKER nie daje przewagi nad widokiem. Remis
   `created_at` rozstrzyga większe `id` (deterministycznie). Bez kolumny autora (`created_by`; dane
   osobowe: brak). Kierownik punktu przez RLS widzi tylko raporty swojego punktu, więc dostaje
   najnowszy raport własnego punktu (tyle co z tabel). `left join` na nazwach: punkt albo produkt
   niewidoczny lub usunięty daje `null`, a ekran pokazuje „?” jak dziś (Z4: każdy punkt z raportem,
   bez filtra `type = 'pos'`).
6. **Granty widoku:** `revoke all on public.braki_suche_najnowsze from public, anon, authenticated;
   grant select on public.braki_suche_najnowsze to authenticated, service_role;`. `anon` dostaje
   `42501`, rola bez SELECT na tabelach raportów (`b2b_client`, `driver`, konto bez roli) — pusty wynik
   (RLS tabel); zapis do widoku niedozwolony (tylko SELECT). `rls_macierz.sql` bez zmian (macierz
   tabel); uprawnienia widoku sprawdza nowy plik pgTAP (pkt 9).
7. **Ekran — zapas na starej bazie (W-53/K4):** wspólna funkcja pobierania braków w
   `src/hooks/useAdmin.ts` (używana przez „Mag. Suchy” → „Braki” i kafelek „Braki Suche”; R4) czyta
   widok; przy błędzie `PGRST205` albo `42P01` (brak relacji w starej bazie albo starym PostgREST)
   liczy to samo na ekranie: lista `pos_locations` (`id, name`), dla każdego punktu jeden najnowszy
   raport (`order=created_at.desc,id.desc&limit=1`), pozycje tych raportów z `shortage_qty > 0` i
   nazwy produktów. Zapytanie na punkt zamiast historii z limitem, bo wynik nie zależy od liczby
   raportów (limit PostgREST 1000 wierszy). Inny błąd — stan błędu jak dziś. Typ wiersza widoku w
   `src/integrations/supabase/types.ts` (sekcja `Views`, wpis w formacie generowanym przez
   `supabase gen types`, jedyna zmiana pliku).
8. **Ekran — limit alokacji (W-50/K6, K7, K10):** w `src/hooks/useB2B.ts`:
   - `parseB2BError` (eksportowana do testu) rozpoznaje `ALLOCATION_EXCEEDED:` i `ALLOCATION_MISSING:`
     w dowolnym miejscu komunikatu (niezależnie od dzisiejszego zdejmowania prefiksu) i zwraca teksty
     karty W-50: „Przekroczony limit smaku „NAZWA” na ten tydzień: możesz zamówić jeszcze N, w koszyku
     M. Zmniejsz ilość w koszyku.” (`monthly`: „na ten miesiąc”) oraz „Smak „NAZWA” nie jest objęty
     Twoimi limitami. Usuń go z koszyka.”; pozostałe gałęzie bez zmian;
   - `useB2BAllocations`: okres liczony w Europe/Warsaw tą samą regułą co pkt 3 (czyste funkcje
     eksportowane do testu, np. `okresAlokacji(period, teraz)` i `policzLimity(alokacje, pozycje,
     teraz)`; bez zmian `src/lib/dataLokalna.ts`, można z niego czytać `STREFA_POLSKA`), zamówienia bez
     `cancelled` i `rejected`, zakres `[początek, koniec)`, jedna pozycja na smak z najmniejszym
     `remaining` (R10), więc `ProductCatalog.tsx` bez zmian.
9. **Testy pgTAP:**
   - `supabase/tests/rpc_b2b.sql`: `select todo('B-114', 1)` usunięte, asercja B-114 bez zmian
     (W-50/K1), plus sprawdzenie braku nowych wierszy zamówienia;
   - nowy `supabase/tests/n10_limit_alokacji.sql`: przez `submit_b2b_order` (chwila = `now()`, dane
     zawsze w bieżącym tygodniu i miesiącu, więc stabilne o każdej porze) W-50/K2 (4 zamówione: 6 przechodzi,
     7 odmowa z pozostałą 6), K3 (anulowane 8: 10 przechodzi), K4 (klient z alokacją tylko na
     Śmietankę zamawia Pistację: `ALLOCATION_MISSING`), K5 (klient bez alokacji i konto zarządu: zapis), K9
     (`pg_get_functiondef('public.submit_b2b_order(jsonb, text, date, uuid)'::regprocedure) ~
     'pg_advisory_xact_lock'`); dane alokacji i zamówień przygotowane w transakcji testu dla klienta
     testowego (wiersze seeda nie wpływają na wynik);
   - **stała data testu (uwaga z review intake):** przypadki zależne od kalendarza (W-50/K10 i granice
     okresów W-50/K3) wołają `private.sprawdz_limit_alokacji` jako właściciel testu ze stałą chwilą
     **`'2025-03-13 12:00:00+01'`** (czwartek; tydzień od poniedziałku 2025-03-10 00:00, miesiąc od
     2025-03-01 00:00 czasu polskiego) i zamówieniami z jawnym `created_at` w marcu 2025: K10 — alokacje
     Śmietanki 10/tydzień i 15/miesiąc, zamówienie 8 z `'2025-03-05 12:00:00+01'` (w miesiącu, przed
     tygodniem), koszyk 8 → `ALLOCATION_EXCEEDED:Śmietanka:monthly:7:8`, koszyk 7 → bez błędu; granica
     tygodnia — zamówienia z `'2025-03-09 23:30:00+01'` (poprzedni tydzień, nie liczy się do tygodnia) i
     `'2025-03-10 00:30:00+01'` (bieżący tydzień, liczy się); granica miesiąca — zamówienie z
     `'2025-02-28 23:30:00+01'` nie liczy się do miesiąca. Te same asercje powtórzone po `set local
     timezone to 'America/New_York'` (wynik niezależny od strefy sesji). Daty z 2025 nigdy nie trafiają
     do bieżącego okresu przebiegu CI, więc nie zakłócają przypadków liczonych od `now()`;
   - nowy `supabase/tests/n10_braki_suche.sql`: W-53/K3 (punkt A z najnowszym raportem z dwoma brakami,
     punkt B ze starszym raportem z brakiem i nowszym bez → dwa wiersze, oba punktu A; remis
     `created_at` → większe `id`), uprawnienia: `admin`, `ceo` — wiersze; `b2b_client`, `driver`, konto
     bez roli — 0 wierszy; `anon` — `42501`; `pos_leader` — tylko własny punkt; `authenticated` bez
     INSERT/UPDATE/DELETE na widoku.
10. **`supabase/tests/katalog.sql` (W-56/K8):** zmieniają się wyłącznie:
    - wartość md5 `submit_b2b_order` w asercji „definicje submit_b2b_order i get_b2b_availability po
      N2” (stara `895da2e9b5844ebe81a2cc244355fa06`, nowa w raporcie zadania; `get_b2b_availability` bez
      zmian) z komentarzem „N10, ADR-028”;
    - wiersz `submit_b2b_order` na liście SECURITY DEFINER i `search_path`: `{"search_path=\"\""}` z
      komentarzem „N10, ADR-028 pkt 2”;
    - nowe wpisy nowych obiektów: wiersz `sprawdz_limit_alokacji` na liście funkcji `private`
      (`false`, `{"search_path=\"\""}`), md5 jej definicji i asercja grantów (brak EXECUTE dla PUBLIC,
      `anon`, `authenticated`); lista widoków `public` (dotychczasowe plus `braki_suche_najnowsze`),
      md5 `pg_get_viewdef` nowego widoku i asercja grantów (SELECT tylko `authenticated` i
      `service_role`, bez `anon`; bez INSERT/UPDATE/DELETE);
    - `plan(N)` według liczby asercji.
    Suma „reszty” funkcji public, listy polityk, liczba tabel, liczba funkcji SECURITY DEFINER w public
    (21) i pozostałe asercje bez zmian. `rls_macierz.sql` bez zmian.
11. **Macierz zgodności** (opisuje ją dokumentacja wydania N10, W-56/K7):

    | Ekran \ Baza | Stara baza (chmura, bez N2–N10) | Nowa baza (lokalna/CI, z N10) |
    |---|---|---|
    | Stary ekran (Lovable przed publikacją) | Jak dziś: siedem błędów otwartych do publikacji | Limit alokacji i smak bez alokacji pilnowane w bazie; stary ekran pokazuje ogólny „Nie udało się złożyć zamówienia. Spróbuj ponownie.”; braki suche jak dziś (stary ekran nie czyta widoku); reszta jak dziś |
    | Nowy ekran (N10) | W-49, W-51, W-52, W-54, W-55 naprawione; braki suche z zapasu na ekranie (dowód: test jednostkowy W-53/K4); katalog liczy limit bez anulowanych w czasie polskim, ale baza limitu nie pilnuje (B-114 otwarte do nowej bazy); komunikat alokacji nigdy się nie pojawia (dowód: test jednostkowy W-50/K6 — inne błędy bez zmian) | Wszystko naprawione (dowody: pgTAP W-50/K1–K5, K9, K10, W-53/K3; e2e W-49–W-55) |

12. **Cofnięcie** (komentarz w nagłówku migracji N10): nowa migracja (bez edycji scalonej) z
    `drop view if exists public.braki_suche_najnowsze;`, `drop function if exists
    private.sprawdz_limit_alokacji(uuid, jsonb, timestamptz);` i treścią `submit_b2b_order` skopiowaną
    z `20261205122310_n2_dane_dla_kont_bez_roli.sql:91-202` (`search_path = public`, bez limitu) oraz
    przywrócenie wpisów `katalog.sql`. Ekran po cofnięciu bazy działa (zapas W-53 na `PGRST205`,
    katalog liczy limit sam). Rewert ekranu: rewert PR; dane się nie zmieniają.
13. **Chmura i Lovable:** jak ADR-024 pkt 9 i ADR-027 pkt 10: migracja tylko lokalnie i w CI, bez
    publikacji i edycji w Lovable, bez zmiany haseł; propozycji zastosowania migracji w Lovable
    właściciel nie zatwierdza.

## Rozważane opcje

- **`FOR UPDATE` na wierszach `b2b_allocations` klienta i smaku:** odrzucone — przy smaku bez alokacji
  nie ma czego blokować, przy kilku smakach blokady przeplatają się z `FOR UPDATE` na `flavors` w
  kolejności pętli (ryzyko zakleszczenia), a K9 i tak wymaga dowodu z treści funkcji.
- **Test K10 liczony od `now()` z datą „przed bieżącym tygodniem”:** odrzucone — w części dni miesiąca
  takiej daty nie ma (niestabilny test). **Dobór danych w bieżącym tygodniu z innymi limitami:**
  odrzucone — zmienia liczby kryterium K10. **Zmienna sesji z „teraz” czytana przez funkcję:**
  odrzucone — wejście sterujące regułą w kodzie produkcyjnym. Wybrany parametr `_chwila` w funkcji
  prywatnej daje deterministyczny test bez zmiany sygnatury publicznej.
- **Cała reguła limitu w treści `submit_b2b_order`:** odrzucone — nie dałoby się jej sprawdzić ze
  stałą datą (pgTAP ma stałe `now()`).
- **Zestawienie jako funkcja (RPC) zamiast widoku:** odrzucone — DEFINER wymaga własnej kontroli ról i
  ryzykuje szerszy dostęp niż tabele; INVOKER nie daje przewagi, a wykrywanie starej bazy różni się
  tylko kodem (`PGRST202` zamiast `PGRST205`).
- **B-321 tylko na ekranie (historia w przeglądarce):** odrzucone w specyfikacji (rośnie z każdym
  dniem); zostaje tylko jako zapas na starej bazie, zapytaniem na punkt.
- **`search_path = public` bez zmian:** odrzucone — jak ADR-027 (każda przepisywana funkcja DEFINER
  dostaje pusty `search_path`); brak kwalifikacji nazwy wychodzi w `db lint` i pgTAP.
- **Dwie migracje (osobno B-114 i B-321):** odrzucone odpowiedzią 1 („jedna nowa migracja”).

## Konsekwencje

- Na nowej bazie klient hurtowy z alokacjami nie złoży zamówienia ponad limit ani smaku bez alokacji;
  anulowane i odrzucone zamówienia zwalniają limit w bazie i w katalogu. Na starej bazie do zmiany bazy
  limit pilnuje tylko katalog (ryzyko przyjęte w specyfikacji).
- Zamówienia tego samego klienta są szeregowane (blokada na klienta); zamówienia różnych klientów jak
  dziś (blokady smaków).
- `katalog.sql` pilnuje treści trzech obiektów N10 sumami md5 i grantami.
- Administrator widzi braki z najnowszego raportu każdego punktu; ekran na nowej bazie nie pobiera
  historii raportów.
- Dowody: `supabase db reset` od zera i job `baza` (pgTAP, `db lint`, `db advisors` bez nowych
  ostrzeżeń), testy jednostkowe zapasu W-53/K4 i komunikatu W-50/K6, e2e F-06, F-10.
