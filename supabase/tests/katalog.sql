-- Stan katalogu bazy (issue #10, T3; ADR-003 pkt 2): polityki RLS, funkcje SECURITY DEFINER z
-- search_path i granty EXECUTE dla PUBLIC i anon w schemacie public.
--
-- Test utrwala stan po migracjach z repo. Każda zmiana polityki (nazwa, operacja, role, treść
-- USING/WITH CHECK), funkcji (definicja, SECURITY DEFINER, proconfig) albo grantów czerwieni go:
-- zmiana musi przyjść razem z aktualizacją tego pliku i testów macierzy (rls_*.sql, rpc_*.sql).
-- Sumy md5 liczone z pg_policies i pg_get_functiondef po `shctl db reset` (2026-12-04).
--
-- N2 (issue #37, ADR-007): listy polityk, funkcji public i grantów bez zmian; sumy md5 rozdzielone na
-- obiekty spoza N2 (wartość jak przed migracją) i 13 polityk oraz 2 funkcje zmienione w N2.
--
-- N3 (issue #43, ADR-012 pkt 3): lista polityk traci dokładnie „Clients create order items” i
-- „Clients create reservations”; lista funkcji public i granty bez zmian poza SECURITY DEFINER i
-- search_path check_negative_stock; sumy „reszty” liczone bez obiektów N2 i N3 mają tę samą wartość
-- przed migracją N3 i po niej; obiekty N3 (3 polityki, check_negative_stock, 2 funkcje private i 2
-- triggery) mają osobne sumy z komentarzem „N3, ADR-010/ADR-011”.
--
-- N4 (issue #49, ADR-015 pkt 3): 29 polityk zmienia rolę z {public} na {authenticated} (nazwy,
-- operacje, wyrażenia i liczba polityk bez zmian); trzy RPC (safe_dispatch_move, verify_employee_pin,
-- get_pos_live_shortages) mają pusty search_path; 19 funkcji SECURITY DEFINER w public nie ma EXECUTE
-- dla PUBLIC ani anon, a ma dla authenticated i service_role. Sumy „reszty” liczone bez obiektów N2, N3
-- i N4 mają tę samą wartość na origin/main i po migracji N4; obiekty N4 mają osobne sumy z komentarzem
-- „N4, ADR-013/ADR-014”. Trzy polityki wspólne z N2/N3 („Clients create orders”, „POS leader manages
-- own reports”, „POS leader manages shortage reports”) są liczone w asercji N4.
--
-- N5 (issue #55, ADR-018 pkt 3): lista polityk dostaje 11 nowych wierszy „(N5)” z rolą {authenticated}
-- (wiersze istniejących bez zmian); suma „reszty” polityk liczona bez N2–N5 ma tę samą wartość na
-- origin/main i po migracji N5; 11 polityk N5 ma osobną sumę md5. Schemat private dostaje
-- zamowienia_kierowcy (SECURITY DEFINER) i straz_zamowien_b2b (SECURITY INVOKER), obie z pustym
-- search_path; asercje wzorca straz_% mają wiersz straz_zamowien_b2b z komentarzem „N5”, wartości
-- wierszy N3 bez zmian. Nowe asercje: funkcje SECURITY DEFINER w private bez EXECUTE dla PUBLIC i anon,
-- obie funkcje N5 z EXECUTE dla authenticated. Funkcje i granty public bez zmian.
--
-- N6 (issue #61, ADR-021 pkt 4): lista polityk dostaje 2 nowe wiersze „(N6)” (UPDATE pos_requests i
-- b2b_orders, rola {authenticated}); suma „reszty” polityk liczona bez N2–N6 ma tę samą wartość na
-- origin/main i po migracji N6 (b78c8ae2b186f6f1f3b2c37dcf9abff8); 2 polityki N6 mają osobną sumę md5.
-- Schemat private dostaje zamowienia_odbiorcy(text) (SECURITY DEFINER), straz_potwierdzenia_odbioru() i
-- straz_zapotrzebowan_punktu() (SECURITY INVOKER), wszystkie z pustym search_path; dwa nowe triggery
-- straz_% (delivery_points, pos_requests). Wiersz funkcji straz_zamowien_b2b przechodzi do sum N6
-- (create or replace w N6 z jednym przejściem klienta; trigger N5 bez zmian). CHECK stanów punktu trasy
-- sprawdza rls_dostawy_odbior.sql. Funkcje i granty public bez zmian.
--
-- N7 T16 (issue #67, ADR-023, ADR-024 pkt 8): lista polityk bez zmian. Lista funkcji public dostaje
-- zarejestruj_partie i zmien_ilosc_partii (SECURITY INVOKER, pusty search_path, EXECUTE tylko dla
-- authenticated); schemat private dostaje nastepny_numer_partii (SECURITY DEFINER) i nadaj_numer_partii
-- (SECURITY INVOKER), oba z pustym search_path; trigger nadaj_numer_partii na production_batches. Wiersze
-- adjust_freezer_stock i adjust_freezer_inventory_bulk przechodzą do sum N7 (z trzech obiektów
-- wcześniejszych cykli zmienianych w N7 T16 zmienia te dwa; safe_dispatch_move zmienia T17). Suma
-- „reszty” funkcji public liczona bez N2–N7 ma tę samą wartość na origin/main i po migracji N7
-- (bcba4e685b500a1e2aba4f3a0a3cb4fa). Nowe asercje N7: sumy md5 czterech funkcji public, dwóch funkcji
-- private i triggera, granty nowych funkcji.
--
-- N7 T17 (issue #68, ADR-022): lista polityk bez zmian. Lista funkcji public dostaje wydaj_z_mrozni,
-- zaladuj_zamowienie_b2b, skompletuj_zapotrzebowanie i przypisz_trase (SECURITY INVOKER) oraz
-- lista_kierowcow (SECURITY DEFINER, 20. funkcja DEFINER w public), wszystkie z pustym search_path i
-- EXECUTE tylko dla authenticated. safe_dispatch_move (create or replace z kontrolą _type) przechodzi z
-- sumy N4 do sumy N7 T17 (wartość przed N7: b7507d60cf1b01a6e3d3b30b1a267945). Suma „reszty” bez N2–N7
-- bez zmian (bcba4e685b500a1e2aba4f3a0a3cb4fa).
--
-- N7 T18 (issue #69, ADR-022): lista polityk bez zmian. Lista funkcji public dostaje potwierdz_dostawe i
-- potwierdz_odbior (SECURITY INVOKER, pusty search_path, EXECUTE tylko dla authenticated); obie mają
-- osobną sumę md5 i asercję grantów. Funkcje wcześniejszych cykli bez zmian; suma „reszty” bez N2–N7
-- bez zmian (bcba4e685b500a1e2aba4f3a0a3cb4fa), liczba funkcji SECURITY DEFINER bez zmian (20).
--
-- N7 T19 (issue #70, ADR-022 pkt 3–4): lista polityk bez zmian. Lista funkcji public dostaje
-- zamien_pozycje_zamowienia_b2b (SECURITY DEFINER, 21. funkcja DEFINER w public, pusty search_path,
-- EXECUTE tylko dla authenticated, bez service_role); osobna suma md5 i asercja grantów. Funkcje
-- wcześniejszych cykli bez zmian; suma „reszty” bez N2–N7 bez zmian (bcba4e685b500a1e2aba4f3a0a3cb4fa).
--
-- N10 (issue #91, ADR-028 pkt 10, W-56/K8, O-7): nowa suma md5 submit_b2b_order i jej pusty search_path
-- (świadome odstępstwo od literalnego „tylko md5” W-56/K8, dopuszczone przez ADR-028 pkt 10); nowe wpisy
-- private.sprawdz_limit_alokacji (lista funkcji private, md5, granty) i widoku braki_suche_najnowsze
-- (lista widoków public, md5 pg_get_viewdef, granty). Suma „reszty”, polityki, liczba tabel i 21 funkcji
-- SECURITY DEFINER w public bez zmian.
--
-- N12 (issue #115, ADR-030 pkt 11, 13): nowe sumy md5 submit_b2b_order i zaladuj_zamowienie_b2b
-- (komentarz „N12, ADR-030”; sygnatury, SECURITY DEFINER/INVOKER, search_path i granty bez zmian);
-- schemat private dostaje normalizuj_nazwe_zamowienia, nazwa_klienta_zamowienia (SECURITY INVOKER),
-- nadaj_numer_zamowienia_b2b (SECURITY DEFINER) i chron_numer_zamowienia_b2b (SECURITY INVOKER), wszystkie
-- z pustym search_path, bez EXECUTE dla PUBLIC, anon i authenticated; dwa triggery b2b_orders (md5
-- pg_get_triggerdef). Polityki, liczba tabel, funkcje public i suma „reszty” bez zmian.
--
-- N12, ADR-031 (issue #118, T34; ADR-031 pkt 9): dwie nowe tabele uprawnienia_widokow i
-- uprawnienia_widokow_historia (35 tabel z RLS) z dwiema politykami SELECT „(N12)” (lista polityk, osobna
-- suma md5, wyłączone z sumy „reszty”); dwie nowe funkcje public zapisz_uprawnienia_widokow i
-- wersja_uprawnien_widokow (SECURITY DEFINER, pusty search_path, EXECUTE dla authenticated i service_role,
-- bez PUBLIC i anon): lista funkcji public, md5, granty, wyłączenie z sumy „reszty” funkcji i liczba
-- funkcji DEFINER (23, z tego 22 z authenticated i service_role). Pozostałe asercje bez zmian.
--
-- N13 (issue #143, T42; ADR-034 pkt 1, 3–5): lista polityk traci „Warehouse can update order status”
-- (suma „reszty” polityk ma nową wartość z komentarzem); nowa treść „Operational roles can insert moves”
-- (asercja N3); lista funkcji public dostaje archiwizuj_rekord (SECURITY DEFINER, pusty search_path,
-- EXECUTE tylko authenticated), a is_pos_leader_for_location ma pusty search_path; obie poza sumą
-- „reszty” funkcji, z osobną asercją md5 i grantów; nowa suma straz_zamowien_b2b (bez warehouse); 24
-- funkcje DEFINER, 22 z authenticated i service_role.
--
-- N13 publikacja (issue #148, T47; ADR-033 pkt 1): nowa asercja składu publikacji supabase_realtime
-- (14 tabel public: 5 sprzed N13 i 9 dopisanych w N13). Polityki, funkcje, granty i liczba tabel bez
-- zmian; szczegóły (tabela po tabeli, idempotencja, polityki SELECT) w n13_realtime.sql.
--
-- N13 porządki (issue #150, T51; W-77/K5, grupa 5): lista funkcji public traci submit_pos_inventory i
-- pięcioargumentowe submit_pos_inventory_v2 (krok contract), więc suma „reszty” funkcji ma nową wartość z
-- komentarzem, a funkcji SECURITY DEFINER jest 22 (20 z authenticated i service_role). Polityki SELECT
-- profiles: lista traci „Admins can view all profiles”, „Users can view own profile” i „Operational roles
-- can view profiles”, dostaje „Users read own profile, operational roles read all (N13)” (osobna suma md5,
-- poza sumą „reszty”); asercja N4 liczy 27 polityk (bez dwóch usuniętych). Zachowanie odczytu każdej roli
-- sprawdza n13_porzadki.sql, indeksy też tam.
--
-- N14 (issue #190, T53; ADR-035 pkt 1): pos_locations dostaje kolumny lat i lng (double precision NULL,
-- bez wartości domyślnej) i trzy ograniczenia CHECK (zakres lat, zakres lng, para; obok istniejącego
-- pos_locations_capacity_nonneg). Dwie nowe asercje:
-- kolumny lat/lng i CHECK pos_locations. Polityki, funkcje, granty, liczba tabel i publikacja bez zmian;
-- zachowanie (zakres, para, uprawnienia ról) sprawdza n14_wspolrzedne.sql.
--
-- N16 (issue #220, T63; ADR-039): lista funkcji public dostaje zaladuj_z_kierowca i
-- potwierdz_dostawe_odbiorcy (SECURITY DEFINER, poza sumą „reszty”), potwierdz_odbior przechodzi na
-- SECURITY DEFINER; nowe sumy md5 zaladuj_zamowienie_b2b, przypisz_trase, potwierdz_dostawe,
-- potwierdz_odbior, straz_zamowien_b2b i straz_zapotrzebowan_punktu (wartości sprzed N16 w komentarzach);
-- schemat private dostaje straz_statusu_przystanku i napraw_zaladunki_bez_kierowcy, delivery_points
-- trigger straz_n16_statusu_przystanku; 25 funkcji DEFINER, 20 z authenticated i service_role. Polityki,
-- suma „reszty” funkcji i liczba tabel public bez zmian; zachowanie sprawdza n16_dostawa_odbiorcy.sql.
--
-- N16 (issue #223, T66; ADR-040 pkt 1–5): 12 polityk z warunkiem roli logistics i nowa polityka SELECT
-- delivery_items w tabeli polityki_n16 (poza sumą „reszty”, osobna asercja md5; lista polityk dostaje
-- „Logistics view all delivery items (N16)”); nowa suma 9 polityk N5; nowe sumy skompletuj_zapotrzebowanie,
-- przypisz_trase, lista_kierowcow i trzech straży (wartości sprzed #223 w komentarzach); schemat private
-- dostaje ma_uprawnienia_logistyki (DEFINER) i n16_wlacz_widoki_kierowcy (INVOKER). Funkcje public (lista,
-- SECURITY DEFINER, granty) i suma „reszty” funkcji bez zmian; zachowanie: n16_kierowca_logistyka.sql.
--
-- N17 (issue #242, T69; ADR-041 pkt 1–2): schemat private dostaje n17_zamien_prezesa_na_administratora i
-- straz_roli_bez_prezesa (INVOKER, pusty search_path), user_roles trigger straz_roli_bez_prezesa (BEFORE INSERT OR UPDATE OF role); nowe wiersze
-- w listach funkcji private, sum straży i triggerów straży. Typ app_role, is_admin_or_ceo, polityki,
-- funkcje public i tabele bez zmian (ADR-041 pkt 3); zachowanie sprawdza n17_jedna_rola.sql.
--
-- N18 (issue #260, T75; ADR-043 pkt 1–3): polityka restrykcyjna „Blokada sesji (N18)” na każdej tabeli public
-- z RLS (osobna asercja; lista i suma „reszty” polityk liczone bez tej nazwy, wartości bez zmian); has_role i
-- is_admin_or_ceo (create or replace) poza sumą „reszty” funkcji, z osobną asercją md5; siedem nowych RPC
-- (sześć DEFINER, czy_sesja_zablokowana INVOKER) i dziesięć funkcji private; 31 funkcji DEFINER w public, 20 z
-- authenticated i service_role. Granty, wyzwalacze auth.users i zachowanie sprawdza n18_hasla.sql.
begin;
select plan(60);

-- N18, ADR-043 pkt 2: każda tabela public z RLS ma tę samą politykę restrykcyjną (nowa tabela bez niej
-- czerwieni test).
select set_eq(
  $$select tablename::text from pg_policies
    where schemaname = 'public' and policyname = 'Blokada sesji (N18)' and permissive = 'RESTRICTIVE' and cmd = 'ALL'
      and roles = '{authenticated}'
      and qual = '(NOT ( SELECT private.sesja_zablokowana() AS sesja_zablokowana))' and with_check = qual$$,
  $$select relname::text from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and relrowsecurity$$,
  'N18, ADR-043 pkt 2: polityka restrykcyjna „Blokada sesji (N18)” na każdej tabeli public z RLS (ALL, authenticated)'
);
-- N18, ADR-043 pkt 1–3: treść pomocników z blokadą i nowych funkcji (md5 pg_get_functiondef). Straż
-- straz_zakladania_kont jest w sumach straży niżej.
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid)) from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('has_role', 'is_admin_or_ceo', 'stan_mojego_hasla', 'czy_sesja_zablokowana',
                        'haslo_oznacz_tymczasowe', 'haslo_zakoncz_zmiane', 'konto_usun_sesje',
                        'konto_zgoda_zalozenia', 'konto_cofnij_zgode')$$,
  $$values
    ('has_role', '00e4ce2c1fc8804bea38609e43471111'),
    ('is_admin_or_ceo', '470cde1247ec520dd6316ea1643fd8b0'),
    ('stan_mojego_hasla', '66b5011397ca1b1440954bcfb6b4846b'),
    ('czy_sesja_zablokowana', '1349292295266581c8d44472f9e53829'),
    ('haslo_oznacz_tymczasowe', '000bed5791c4b38305c41434b111c3d4'),
    ('haslo_zakoncz_zmiane', 'f8862ac15950e23e813c9e142acbfe04'),
    ('konto_usun_sesje', '8cf35712937710aa6d822a4b68f6e05d'),
    ('konto_zgoda_zalozenia', '09b8de7a2bf76f88f552d74fdfe9f872'),
    ('konto_cofnij_zgode', 'f575fc35494a71e7a8ee606a96e2ea4e')$$,
  'N18, ADR-043: definicje has_role, is_admin_or_ceo i siedmiu RPC N18 (md5)'
);
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid)) from pg_proc p
    where p.pronamespace = 'private'::regnamespace
      and p.proname in ('has_any_role', 'sesja_zablokowana', 'iat_aktualny', 'zaloz_stan_hasla',
                        'haslo_oznacz_tymczasowe', 'haslo_zakoncz_zmiane', 'konto_usun_sesje',
                        'konto_zgoda_zalozenia', 'konto_cofnij_zgode', 'oznacz_istniejace_konta')$$,
  $$values
    ('has_any_role', '1c397e297c24e949339e2eee1f262214'),
    ('sesja_zablokowana', 'f1bc9caab8d8f444a5563cef2bda8e03'),
    ('iat_aktualny', 'bcf095e8d2f55d03a0bdbe089749e6cd'),
    ('zaloz_stan_hasla', '067707364caa1135e8ab39abc7352a4a'),
    ('haslo_oznacz_tymczasowe', '7e4bc476989bc935a25dae9869972e2c'),
    ('haslo_zakoncz_zmiane', '087a2d568330fd93405f6c965e6bda85'),
    ('konto_usun_sesje', '3f6d8452de4785242797c1f587a4c360'),
    ('konto_zgoda_zalozenia', '5111bfb5d7ec8b49b64c9fd6e3962a95'),
    ('konto_cofnij_zgode', '27d77eebb6e5654964a977af9b286edb'),
    ('oznacz_istniejace_konta', '2a73e1b89960222c97891081e3329b52')$$,
  'N18, ADR-043: definicje has_any_role i dziewięciu funkcji private N18 (md5)'
);

-- N14, ADR-035 pkt 1: kolumny współrzędnych pos_locations (nazwa, typ, NULL, wartość domyślna).
select is(
  (select array_agg(format('%s|%s|%s|%s', a.attname, format_type(a.atttypid, a.atttypmod), not a.attnotnull,
            a.atthasdef) order by a.attname)
   from pg_attribute a
   where a.attrelid = 'public.pos_locations'::regclass and a.attname in ('lat', 'lng') and not a.attisdropped),
  array['lat|double precision|t|f', 'lng|double precision|t|f'],
  'N14, ADR-035: pos_locations.lat i lng (double precision, NULL, bez wartości domyślnej)'
);
-- N14, ADR-035 pkt 1: ograniczenia CHECK pos_locations (do N14 tylko pos_locations_capacity_nonneg).
select is(
  (select array_agg(c.conname::text || '|' || pg_get_constraintdef(c.oid) order by c.conname)
   from pg_constraint c where c.conrelid = 'public.pos_locations'::regclass and c.contype = 'c'),
  array['pos_locations_capacity_nonneg|CHECK (((display_capacity >= 0) AND (freezer_capacity >= 0)))',
        'pos_locations_lat_zakres|CHECK (((lat >= (''-90''::integer)::double precision) AND (lat <= (90)::double precision)))',
        'pos_locations_lng_zakres|CHECK (((lng >= (''-180''::integer)::double precision) AND (lng <= (180)::double precision)))',
        'pos_locations_wspolrzedne_para|CHECK (((lat IS NULL) = (lng IS NULL)))'],
  'N14, ADR-035: CHECK pos_locations (zakres lat, zakres lng, para współrzędnych)'
);

-- Publikacja supabase_realtime (N13, ADR-033 pkt 1; do N13: b2b_orders, b2b_reservations, flavors,
-- pos_inventories, pos_inventory_items).
select is(
  (select array_agg(schemaname::text || '.' || tablename::text order by schemaname, tablename)
   from pg_catalog.pg_publication_tables where pubname = 'supabase_realtime'),
  array['public.b2b_order_items', 'public.b2b_orders', 'public.b2b_reservations', 'public.delivery_items',
        'public.delivery_points', 'public.flavors', 'public.inventory_moves', 'public.pos_inventories',
        'public.pos_inventory_items', 'public.pos_locations', 'public.pos_request_items', 'public.pos_requests',
        'public.production_batches', 'public.transfer_orders'],
  'publikacja supabase_realtime: 14 tabel public (N13, ADR-033 pkt 1)'
);

-- RLS włączone na wszystkich 35 tabelach public (N12, ADR-031: uprawnienia_widokow i
-- uprawnienia_widokow_historia; do N12: 33).
select is(
  (select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'),
  35,
  'schemat public ma 35 tabel (N12, ADR-031: dwie tabele matrycy uprawnień)'
);
select is(
  (select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity),
  0,
  'każda tabela public ma włączone RLS'
);
select set_eq(
  $$select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'v'
      and not coalesce(c.reloptions::text[] && '{security_invoker=true,security_invoker=on}'::text[], false)$$,
  array[]::text[],
  'każdy widok public ma security_invoker'
);

-- Lista polityk (tabela, nazwa, operacja, role).
select set_eq(
  $$select tablename::text, policyname::text, cmd::text, roles::text from pg_policies where schemaname = 'public'
      and policyname <> 'Blokada sesji (N18)'$$, -- N18: osobna asercja wyżej
  $$values
    ('alerts', 'Admins can delete alerts', 'DELETE', '{authenticated}'),
    ('alerts', 'Admins can manage alerts', 'INSERT', '{authenticated}'),
    ('alerts', 'Admins can update alerts', 'UPDATE', '{authenticated}'),
    -- N5, ADR-016/ADR-017: 11 nowych polityk (tu i niżej z dopiskiem „(N5)” w nazwie).
    ('alerts', 'Logistics create warning alerts (N5)', 'INSERT', '{authenticated}'),
    ('alerts', 'Staff can read alerts', 'SELECT', '{authenticated}'),
    ('b2b_allocations', 'Admins delete allocations', 'DELETE', '{authenticated}'),
    ('b2b_allocations', 'Admins manage allocations', 'INSERT', '{authenticated}'),
    ('b2b_allocations', 'Admins update allocations', 'UPDATE', '{authenticated}'),
    ('b2b_allocations', 'Clients read own allocations', 'SELECT', '{authenticated}'),
    ('b2b_order_items', 'Admins manage order items', 'ALL', '{authenticated}'),
    ('b2b_order_items', 'Clients view own order items', 'SELECT', '{authenticated}'),
    ('b2b_order_items', 'Logistics view order items (N5)', 'SELECT', '{authenticated}'),
    ('b2b_order_items', 'Warehouse can view order items', 'SELECT', '{authenticated}'),
    ('b2b_orders', 'Admins delete orders', 'DELETE', '{authenticated}'),
    ('b2b_orders', 'Admins manage all orders', 'UPDATE', '{authenticated}'),
    ('b2b_orders', 'Admins view all orders', 'SELECT', '{authenticated}'),
    -- N6, ADR-020 pkt 2: klient domyka zamówienie powiązane z dostawą.
    ('b2b_orders', 'B2B clients close delivered orders (N6)', 'UPDATE', '{authenticated}'),
    ('b2b_orders', 'Clients create orders', 'INSERT', '{authenticated}'),
    ('b2b_orders', 'Clients update submitted orders', 'UPDATE', '{authenticated}'),
    ('b2b_orders', 'Clients view own orders', 'SELECT', '{authenticated}'),
    ('b2b_orders', 'Drivers update route orders (N5)', 'UPDATE', '{authenticated}'),
    ('b2b_orders', 'Drivers view route orders (N5)', 'SELECT', '{authenticated}'),
    ('b2b_orders', 'Logistics update order status (N5)', 'UPDATE', '{authenticated}'),
    ('b2b_orders', 'Logistics view orders (N5)', 'SELECT', '{authenticated}'),
    -- N13, ADR-034 pkt 5: „Warehouse can update order status” (UPDATE) usunięta; SELECT magazynu zostaje.
    ('b2b_orders', 'Warehouse can view orders', 'SELECT', '{authenticated}'),
    ('b2b_reservations', 'Admins manage reservations', 'ALL', '{authenticated}'),
    ('b2b_reservations', 'Clients update own reservations', 'UPDATE', '{authenticated}'),
    ('b2b_reservations', 'Clients view own reservations', 'SELECT', '{authenticated}'),
    ('delivery_items', 'Admin/Warehouse can manage delivery items', 'INSERT', '{authenticated}'),
    ('delivery_items', 'Admins can delete delivery items', 'DELETE', '{authenticated}'),
    ('delivery_items', 'Logistics create delivery items (N5)', 'INSERT', '{authenticated}'),
    -- N16, ADR-040 pkt 3 (issue #223): pozycje wszystkich tras dla logistyka i kierowcy.
    ('delivery_items', 'Logistics view all delivery items (N16)', 'SELECT', '{authenticated}'),
    ('delivery_items', 'POS/B2B can read delivery items', 'SELECT', '{authenticated}'),
    ('delivery_items', 'Read delivery items', 'SELECT', '{authenticated}'),
    ('delivery_points', 'Admins can delete deliveries', 'DELETE', '{authenticated}'),
    ('delivery_points', 'Admins can view all deliveries', 'SELECT', '{authenticated}'),
    ('delivery_points', 'Admins/Warehouse can manage deliveries', 'INSERT', '{authenticated}'),
    ('delivery_points', 'B2B client can confirm delivery receipt', 'UPDATE', '{authenticated}'),
    ('delivery_points', 'B2B client can view location deliveries', 'SELECT', '{authenticated}'),
    ('delivery_points', 'Drivers can update own deliveries', 'UPDATE', '{authenticated}'),
    ('delivery_points', 'Drivers can view own deliveries', 'SELECT', '{authenticated}'),
    ('delivery_points', 'Logistics create deliveries (N5)', 'INSERT', '{authenticated}'),
    ('delivery_points', 'Logistics view deliveries (N5)', 'SELECT', '{authenticated}'),
    ('delivery_points', 'POS leader can confirm delivery receipt', 'UPDATE', '{authenticated}'),
    ('delivery_points', 'POS leader can view location deliveries', 'SELECT', '{authenticated}'),
    ('dry_products', 'Admin can manage dry products', 'ALL', '{authenticated}'),
    ('dry_products', 'Authenticated can read dry products', 'SELECT', '{authenticated}'),
    ('dry_stock_report_items', 'Admin/CEO/Logistics can view all dry report items', 'SELECT', '{authenticated}'),
    ('dry_stock_report_items', 'POS leader can create dry report items', 'INSERT', '{authenticated}'),
    ('dry_stock_report_items', 'POS leader can view own dry report items', 'SELECT', '{authenticated}'),
    ('dry_stock_reports', 'Admin/CEO/Logistics can view all dry reports', 'SELECT', '{authenticated}'),
    ('dry_stock_reports', 'POS leader can create dry reports', 'INSERT', '{authenticated}'),
    ('dry_stock_reports', 'POS leader can view own dry reports', 'SELECT', '{authenticated}'),
    ('flavors', 'Admins can delete flavors', 'DELETE', '{authenticated}'),
    ('flavors', 'Admins can manage flavors', 'INSERT', '{authenticated}'),
    ('flavors', 'Admins can update flavors', 'UPDATE', '{authenticated}'),
    ('flavors', 'Authenticated can read flavors', 'SELECT', '{authenticated}'),
    ('flavors', 'Production can add flavors', 'INSERT', '{authenticated}'),
    ('ice_classics', 'Admin can manage ice_classics', 'ALL', '{authenticated}'),
    ('ice_classics', 'Authenticated can read ice_classics', 'SELECT', '{authenticated}'),
    ('inventory_moves', 'Only admins can delete moves', 'DELETE', '{authenticated}'),
    ('inventory_moves', 'Operational roles can insert moves', 'INSERT', '{authenticated}'),
    ('inventory_moves', 'Operational roles can read moves', 'SELECT', '{authenticated}'),
    ('inventory_moves', 'Production can update own production moves', 'UPDATE', '{authenticated}'),
    ('location_stocks', 'Admins can delete stocks', 'DELETE', '{authenticated}'),
    ('location_stocks', 'Authenticated can read stocks', 'SELECT', '{authenticated}'),
    ('location_stocks', 'Warehouse/Admin can manage stocks', 'INSERT', '{authenticated}'),
    ('location_stocks', 'Warehouse/Admin can update stocks', 'UPDATE', '{authenticated}'),
    ('point_employees', 'Admins and POS leaders can read point employees', 'SELECT', '{authenticated}'),
    ('point_employees', 'Admins delete point employees', 'DELETE', '{authenticated}'),
    ('point_employees', 'Admins manage point employees', 'INSERT', '{authenticated}'),
    ('point_employees', 'Admins update point employees', 'UPDATE', '{authenticated}'),
    ('pos_classic_optimal_levels', 'Admin can manage pos_classic_optimal_levels', 'ALL', '{authenticated}'),
    ('pos_classic_optimal_levels', 'Authenticated can read pos_classic_optimal_levels', 'SELECT', '{authenticated}'),
    ('pos_daily_reports', 'Admins view all reports', 'SELECT', '{authenticated}'),
    ('pos_daily_reports', 'POS leader manages own reports', 'ALL', '{authenticated}'),
    ('pos_dry_optimal_levels', 'Admin can manage pos_dry_optimal_levels', 'ALL', '{authenticated}'),
    ('pos_dry_optimal_levels', 'Authenticated can read pos_dry_optimal_levels', 'SELECT', '{authenticated}'),
    ('pos_ice_optimal_levels', 'Admin can manage pos_ice_optimal_levels', 'ALL', '{authenticated}'),
    ('pos_ice_optimal_levels', 'Authenticated can read pos_ice_optimal_levels', 'SELECT', '{authenticated}'),
    ('pos_inventories', 'Admin/Logistics can view all inventories', 'SELECT', '{authenticated}'),
    ('pos_inventories', 'POS leader can create inventories', 'INSERT', '{authenticated}'),
    ('pos_inventories', 'POS leader can view own inventories', 'SELECT', '{authenticated}'),
    ('pos_inventory_dry_items', 'Admin/Logistics can view all dry inventory items', 'SELECT', '{authenticated}'),
    ('pos_inventory_dry_items', 'POS leader can create dry inventory items', 'INSERT', '{authenticated}'),
    ('pos_inventory_dry_items', 'POS leader can view own dry inventory items', 'SELECT', '{authenticated}'),
    ('pos_inventory_items', 'Admin/Logistics can view all inventory items', 'SELECT', '{authenticated}'),
    ('pos_inventory_items', 'POS leader can create inventory items', 'INSERT', '{authenticated}'),
    ('pos_inventory_items', 'POS leader can view own inventory items', 'SELECT', '{authenticated}'),
    ('pos_locations', 'Admins can delete locations', 'DELETE', '{authenticated}'),
    ('pos_locations', 'Admins can manage locations', 'INSERT', '{authenticated}'),
    ('pos_locations', 'Admins can update locations', 'UPDATE', '{authenticated}'),
    ('pos_locations', 'Authenticated can read locations', 'SELECT', '{authenticated}'),
    ('pos_request_items', 'Admin/CEO/Logistics can view all request items', 'SELECT', '{authenticated}'),
    ('pos_request_items', 'Logistics can create request items', 'INSERT', '{authenticated}'),
    ('pos_request_items', 'POS leader can create request items', 'INSERT', '{authenticated}'),
    ('pos_request_items', 'POS leader can view own request items', 'SELECT', '{authenticated}'),
    ('pos_request_shortage_items', 'Admin/Logistics can view all request shortage items', 'SELECT', '{authenticated}'),
    ('pos_request_shortage_items', 'POS leader can create request shortage items', 'INSERT', '{authenticated}'),
    ('pos_request_shortage_items', 'POS leader can view own request shortage items', 'SELECT', '{authenticated}'),
    ('pos_requests', 'Admin/CEO/Logistics can update requests', 'UPDATE', '{authenticated}'),
    ('pos_requests', 'Admin/CEO/Logistics can view all requests', 'SELECT', '{authenticated}'),
    ('pos_requests', 'POS leader can create own requests', 'INSERT', '{authenticated}'),
    ('pos_requests', 'POS leader can view own location requests', 'SELECT', '{authenticated}'),
    -- N6, ADR-020 pkt 2: lider punktu domyka zapotrzebowanie powiązane z dostawą.
    ('pos_requests', 'POS leaders close delivered requests (N6)', 'UPDATE', '{authenticated}'),
    ('pos_shortage_reports', 'Admins view all shortage reports', 'SELECT', '{authenticated}'),
    ('pos_shortage_reports', 'POS leader manages shortage reports', 'ALL', '{authenticated}'),
    ('pos_shortage_results', 'Admin/Logistics can view all shortage results', 'SELECT', '{authenticated}'),
    ('pos_shortage_results', 'POS leader can create shortage results', 'INSERT', '{authenticated}'),
    ('pos_shortage_results', 'POS leader can view own shortage results', 'SELECT', '{authenticated}'),
    ('production_batches', 'Admins can delete batches', 'DELETE', '{authenticated}'),
    ('production_batches', 'Authenticated can read batches', 'SELECT', '{authenticated}'),
    ('production_batches', 'Production/Admin can create batches', 'INSERT', '{authenticated}'),
    ('production_batches', 'Production/Warehouse/Admin can update batches', 'UPDATE', '{authenticated}'),
    ('profiles', 'Admins can manage all profiles', 'ALL', '{authenticated}'),
    ('profiles', 'Users can update own profile', 'UPDATE', '{authenticated}'),
    -- N13 (issue #150, W-77 grupa 5): jedna polityka SELECT zamiast „Users can view own profile”,
    -- „Operational roles can view profiles” i zdublowanej „Admins can view all profiles” (odczyt
    -- administratora z polityki ALL).
    ('profiles', 'Users read own profile, operational roles read all (N13)', 'SELECT', '{authenticated}'),
    ('transfer_order_items', 'Admins can delete transfer items', 'DELETE', '{authenticated}'),
    ('transfer_order_items', 'Authenticated can read transfer items', 'SELECT', '{authenticated}'),
    ('transfer_order_items', 'Logistics create transfer items (N5)', 'INSERT', '{authenticated}'),
    ('transfer_order_items', 'Warehouse/Admin can create transfer items', 'INSERT', '{authenticated}'),
    ('transfer_orders', 'Admins can delete transfers', 'DELETE', '{authenticated}'),
    ('transfer_orders', 'Authenticated can read transfers', 'SELECT', '{authenticated}'),
    ('transfer_orders', 'Logistics create transfers (N5)', 'INSERT', '{authenticated}'),
    ('transfer_orders', 'Warehouse/Admin can create transfers', 'INSERT', '{authenticated}'),
    ('transfer_orders', 'Warehouse/Admin can update transfers', 'UPDATE', '{authenticated}'),
    -- N12, ADR-031 pkt 2: odczyt matrycy (admin i własna rola) i historii (admin).
    ('uprawnienia_widokow', 'Admins and own role read view permissions (N12)', 'SELECT', '{authenticated}'),
    ('uprawnienia_widokow_historia', 'Admins read view permission history (N12)', 'SELECT', '{authenticated}'),
    ('user_roles', 'Admins can manage all roles', 'ALL', '{authenticated}'),
    ('user_roles', 'Users can view own role', 'SELECT', '{authenticated}')$$,
  'pg_policies: lista polityk public (tabela, nazwa, operacja, role); N3 usuwa tylko „Clients create order items” i „Clients create reservations”; N4: role {authenticated} zamiast {public}; N5: 11 nowych polityk; N6: 2 nowe polityki; N12: 2 polityki SELECT matrycy uprawnień; N13: bez „Warehouse can update order status”, jedna polityka SELECT profiles'
);

-- Polityki zmienione w N2 (issue #37, ADR-007 pkt 2–4): `alter policy` z tą samą nazwą i rolą.
create temp table polityki_n2 (tablename text, policyname text);
insert into polityki_n2 values
  ('alerts', 'Staff can read alerts'),
  ('b2b_orders', 'Clients create orders'),
  ('dry_products', 'Authenticated can read dry products'),
  ('flavors', 'Authenticated can read flavors'),
  ('ice_classics', 'Authenticated can read ice_classics'),
  ('location_stocks', 'Authenticated can read stocks'),
  ('pos_classic_optimal_levels', 'Authenticated can read pos_classic_optimal_levels'),
  ('pos_dry_optimal_levels', 'Authenticated can read pos_dry_optimal_levels'),
  ('pos_ice_optimal_levels', 'Authenticated can read pos_ice_optimal_levels'),
  ('pos_locations', 'Authenticated can read locations'),
  ('production_batches', 'Authenticated can read batches'),
  ('transfer_order_items', 'Authenticated can read transfer items'),
  ('transfer_orders', 'Authenticated can read transfers');

-- Polityki N3 (issue #43, ADR-010): trzy zmienione `alter policy` (ta sama nazwa i rola) i dwie
-- usunięte (`drop policy`; ich brak sprawdza lista polityk wyżej).
create temp table polityki_n3 (tablename text, policyname text, usunieta boolean);
insert into polityki_n3 values
  ('inventory_moves', 'Operational roles can insert moves', false),
  ('pos_daily_reports', 'POS leader manages own reports', false),
  ('pos_shortage_reports', 'POS leader manages shortage reports', false),
  ('b2b_order_items', 'Clients create order items', true),
  ('b2b_reservations', 'Clients create reservations', true);

-- N4, ADR-013/ADR-014 (ADR-013 pkt 3): 29 polityk, które do N4 miały rolę {public}; `alter policy … to
-- authenticated` bez USING i WITH CHECK.
create temp table polityki_n4 (tablename text, policyname text);
insert into polityki_n4 values
  ('b2b_allocations', 'Admins delete allocations'),
  ('b2b_allocations', 'Admins manage allocations'),
  ('b2b_allocations', 'Admins update allocations'),
  ('b2b_allocations', 'Clients read own allocations'),
  ('b2b_order_items', 'Admins manage order items'),
  ('b2b_order_items', 'Warehouse can view order items'),
  ('b2b_orders', 'Admins delete orders'),
  ('b2b_orders', 'Admins manage all orders'),
  ('b2b_orders', 'Admins view all orders'),
  ('b2b_orders', 'Clients create orders'),
  ('b2b_orders', 'Clients view own orders'),
  ('b2b_orders', 'Warehouse can view orders'),
  ('delivery_points', 'Admins can view all deliveries'),
  ('delivery_points', 'Drivers can update own deliveries'),
  ('delivery_points', 'Drivers can view own deliveries'),
  ('inventory_moves', 'Only admins can delete moves'),
  ('point_employees', 'Admins delete point employees'),
  ('point_employees', 'Admins manage point employees'),
  ('point_employees', 'Admins update point employees'),
  ('pos_daily_reports', 'Admins view all reports'),
  ('pos_daily_reports', 'POS leader manages own reports'),
  ('pos_shortage_reports', 'Admins view all shortage reports'),
  ('pos_shortage_reports', 'POS leader manages shortage reports'),
  ('profiles', 'Admins can manage all profiles'),
  -- N13 (issue #150): „Admins can view all profiles” i „Users can view own profile” usunięte.
  ('profiles', 'Users can update own profile'),
  ('user_roles', 'Admins can manage all roles'),
  ('user_roles', 'Users can view own role');

-- N5, ADR-016/ADR-017 (ADR-018 pkt 3): 11 nowych polityk; żadna nie jest wspólna z N2–N4.
create temp table polityki_n5 (tablename text, policyname text);
insert into polityki_n5 values
  ('alerts', 'Logistics create warning alerts (N5)'),
  ('b2b_order_items', 'Logistics view order items (N5)'),
  ('b2b_orders', 'Drivers update route orders (N5)'),
  ('b2b_orders', 'Drivers view route orders (N5)'),
  ('b2b_orders', 'Logistics update order status (N5)'),
  ('b2b_orders', 'Logistics view orders (N5)'),
  ('delivery_items', 'Logistics create delivery items (N5)'),
  ('delivery_points', 'Logistics create deliveries (N5)'),
  ('delivery_points', 'Logistics view deliveries (N5)'),
  ('transfer_order_items', 'Logistics create transfer items (N5)'),
  ('transfer_orders', 'Logistics create transfers (N5)');

-- N6, ADR-020 pkt 2 (ADR-021 pkt 4): 2 nowe polityki; żadna nie jest wspólna z N2–N5.
create temp table polityki_n6 (tablename text, policyname text);
insert into polityki_n6 values
  ('b2b_orders', 'B2B clients close delivered orders (N6)'),
  ('pos_requests', 'POS leaders close delivered requests (N6)');

-- N12, ADR-031 pkt 2: 2 nowe polityki SELECT na nowych tabelach; żadna nie jest wspólna z N2–N6.
create temp table polityki_n12 (tablename text, policyname text);
insert into polityki_n12 values
  ('uprawnienia_widokow', 'Admins and own role read view permissions (N12)'),
  ('uprawnienia_widokow_historia', 'Admins read view permission history (N12)');

-- N13 (issue #150, W-77 grupa 5): scalona polityka SELECT profiles; nowa nazwa, poza sumą „reszty”.
create temp table polityki_n13 (tablename text, policyname text);
insert into polityki_n13 values
  ('profiles', 'Users read own profile, operational roles read all (N13)');

-- N16, ADR-040 pkt 2–3 (issue #223, T66): 12 polityk sprzed N5 z warunkiem roli logistics zmienionych
-- `alter policy` (nazwa, operacja i rola bez zmian) i nowa polityka SELECT pozycji dostaw. Żadna nie jest
-- wspólna z N2–N4, N6, N12 i N13; 9 polityk N5 zmienionych w N16 liczy asercja N5 (nowa suma).
create temp table polityki_n16 (tablename text, policyname text);
insert into polityki_n16 values
  ('b2b_reservations', 'Admins manage reservations'),
  ('delivery_items', 'Logistics view all delivery items (N16)'),
  ('dry_stock_report_items', 'Admin/CEO/Logistics can view all dry report items'),
  ('dry_stock_reports', 'Admin/CEO/Logistics can view all dry reports'),
  ('pos_inventories', 'Admin/Logistics can view all inventories'),
  ('pos_inventory_dry_items', 'Admin/Logistics can view all dry inventory items'),
  ('pos_inventory_items', 'Admin/Logistics can view all inventory items'),
  ('pos_request_items', 'Admin/CEO/Logistics can view all request items'),
  ('pos_request_items', 'Logistics can create request items'),
  ('pos_request_shortage_items', 'Admin/Logistics can view all request shortage items'),
  ('pos_requests', 'Admin/CEO/Logistics can update requests'),
  ('pos_requests', 'Admin/CEO/Logistics can view all requests'),
  ('pos_shortage_results', 'Admin/Logistics can view all shortage results');

-- Treść polityk: suma md5 z USING i WITH CHECK polityk w kolejności (tabela, nazwa), bez polityk N2–N6.
-- Wartość taka sama na origin/main (przed migracją N6) i po niej: pozostałe polityki bez zmian.
-- (Do N2 suma bez polityk N2: 5dc5b8fe1e3b08844426953e74fc5e99; do N3 suma bez N2 i N3:
-- d89f76d49fcfa3cbb9b0faf739242c7e; N4 wyłącza też swoje 29 nazw; N5 i N6 dodają tylko nowe nazwy, więc
-- wartość bez N2–N6 jest równa wartości bez N2–N4 sprzed N5. Po N6 suma bez N2–N5, czyli z politykami
-- N6, to 6dcbbd80d21c375a8790056800ed9d12.)
-- N13 (issue #143, ADR-034 pkt 5): zbiór traci politykę „Warehouse can update order status” (drop policy;
-- pozostałe polityki bez zmian). Wartość przed N13: b78c8ae2b186f6f1f3b2c37dcf9abff8.
-- N13 porządki (issue #150, W-77 grupa 5): zbiór traci „Operational roles can view profiles” (scalona do
-- polityki N13, liczonej osobno niżej). Wartość po #143, przed #150: 23ad3b3ad27046e80a1a59a5df6c4ef3.
select is(
  (select md5(string_agg(format('%s|%s|%s|%s|%s|%s', tablename, policyname, cmd, roles::text,
            coalesce(qual, '-'), coalesce(with_check, '-')), E'\n' order by tablename, policyname))
   from pg_policies p where schemaname = 'public'
     and not exists (select 1 from polityki_n2 n where n.tablename = p.tablename and n.policyname = p.policyname)
     and not exists (select 1 from polityki_n3 n where n.tablename = p.tablename and n.policyname = p.policyname)
     and not exists (select 1 from polityki_n4 n where n.tablename = p.tablename and n.policyname = p.policyname)
     and not exists (select 1 from polityki_n5 n where n.tablename = p.tablename and n.policyname = p.policyname)
     and not exists (select 1 from polityki_n6 n where n.tablename = p.tablename and n.policyname = p.policyname)
     -- N12, ADR-031: nowe polityki poza sumą (wartość bez zmian względem stanu sprzed N12).
     and not exists (select 1 from polityki_n12 n where n.tablename = p.tablename and n.policyname = p.policyname)
     and not exists (select 1 from polityki_n13 n where n.tablename = p.tablename and n.policyname = p.policyname)
     and p.policyname <> 'Blokada sesji (N18)' -- N18: osobna asercja (wartość bez zmian)
     -- N16, ADR-040 (issue #223): polityki zmienione i nowa poza sumą (wartość bez zmian względem stanu sprzed N16).
     and not exists (select 1 from polityki_n16 n where n.tablename = p.tablename and n.policyname = p.policyname)),
  -- N16 (issue #223): zbiór traci 12 polityk zmienionych w N16 (liczone osobno wyżej); ta sama wartość
  -- na bazie bez migracji #223 (sprawdzone lokalnie). Wartość przed #223: 7fcff42e910e1bca9794ba159d8fbb89.
  'bcc7edfd19334b73de17a35975b6ee5e',
  'pg_policies: treść USING i WITH CHECK polityk public spoza N2–N6, N12 i N13 bez zmian (md5; N13 bez polityki UPDATE magazynu i bez „Operational roles can view profiles”)'
);

-- N16, ADR-040 pkt 2–3 (issue #223): 13 polityk z rolą {authenticated} (12 zmienionych i nowa SELECT
-- delivery_items), warunek przez private.ma_uprawnienia_logistyki; osobna suma md5 z tabeli, nazwy,
-- operacji, ról, USING i WITH CHECK. Zachowanie ról: n16_kierowca_logistyka.sql i rls_macierz.sql.
select is(
  (select array[count(*)::text,
     count(*) filter (where p.roles = '{authenticated}')::text,
     count(*) filter (where coalesce(p.qual, '') || coalesce(p.with_check, '') like '%ma_uprawnienia_logistyki%')::text,
     md5(string_agg(format('%s|%s|%s|%s|%s|%s', p.tablename, p.policyname, p.cmd, p.roles::text,
       coalesce(p.qual, '-'), coalesce(p.with_check, '-')), E'\n' order by p.tablename, p.policyname))]
   from pg_policies p join polityki_n16 n on n.tablename = p.tablename and n.policyname = p.policyname
   where p.schemaname = 'public'),
  array['13', '13', '13', '9d716ef6d4273176424a5fc5a2d257d1'],
  'N16, ADR-040: 13 polityk panelu logistyki z ma_uprawnienia_logistyki (md5 operacji, ról, USING i WITH CHECK)'
);

-- N13 porządki (issue #150, W-77 grupa 5): scalona polityka SELECT profiles z rolą {authenticated} (md5
-- tabeli, nazwy, operacji, ról, USING i WITH CHECK). Zachowanie odczytu ról: n13_porzadki.sql.
select is(
  (select array[count(*)::text,
     md5(string_agg(format('%s|%s|%s|%s|%s|%s', p.tablename, p.policyname, p.cmd, p.roles::text,
       coalesce(p.qual, '-'), coalesce(p.with_check, '-')), E'\n' order by p.tablename, p.policyname))]
   from pg_policies p join polityki_n13 n on n.tablename = p.tablename and n.policyname = p.policyname
   where p.schemaname = 'public'),
  array['1', 'c68df83875bd0bd58e33aff1ce5aa058'],
  'N13 porządki: scalona polityka SELECT profiles (md5 operacji, ról, USING i WITH CHECK)'
);

-- N12, ADR-031 pkt 2: 2 polityki SELECT z rolą {authenticated} i osobna suma md5 z tabeli, nazwy,
-- operacji, ról, USING i WITH CHECK (kolejność: tabela, nazwa).
select is(
  (select array[count(*)::text,
     count(*) filter (where p.roles = '{authenticated}' and p.cmd = 'SELECT')::text,
     md5(string_agg(format('%s|%s|%s|%s|%s|%s', p.tablename, p.policyname, p.cmd, p.roles::text,
       coalesce(p.qual, '-'), coalesce(p.with_check, '-')), E'\n' order by p.tablename, p.policyname))]
   from pg_policies p join polityki_n12 n on n.tablename = p.tablename and n.policyname = p.policyname
   where p.schemaname = 'public'),
  array['2', '2', '8223c3971a5392b063e64bdd3ac969db'],
  'N12, ADR-031: 2 polityki SELECT matrycy uprawnień z rolą {authenticated} (md5 operacji, ról, USING i WITH CHECK)'
);

-- N6, ADR-020 pkt 2: 2 polityki z rolą {authenticated} i osobna suma md5 z tabeli, nazwy, operacji, ról,
-- USING i WITH CHECK (kolejność: tabela, nazwa).
select is(
  (select array[count(*)::text,
     count(*) filter (where p.roles = '{authenticated}')::text,
     md5(string_agg(format('%s|%s|%s|%s|%s|%s', p.tablename, p.policyname, p.cmd, p.roles::text,
       coalesce(p.qual, '-'), coalesce(p.with_check, '-')), E'\n' order by p.tablename, p.policyname))]
   from pg_policies p join polityki_n6 n on n.tablename = p.tablename and n.policyname = p.policyname
   where p.schemaname = 'public'),
  array['2', '2', '745adfc3bad53911451b3a1ee02995db'],
  'N6, ADR-020: 2 polityki N6 z rolą {authenticated} (md5 operacji, ról, USING i WITH CHECK)'
);

-- N5, ADR-016/ADR-017: 11 polityk z rolą {authenticated} i osobna suma md5 z tabeli, nazwy, operacji,
-- ról, USING i WITH CHECK (kolejność: tabela, nazwa).
select is(
  (select array[count(*)::text,
     count(*) filter (where p.roles = '{authenticated}')::text,
     md5(string_agg(format('%s|%s|%s|%s|%s|%s', p.tablename, p.policyname, p.cmd, p.roles::text,
       coalesce(p.qual, '-'), coalesce(p.with_check, '-')), E'\n' order by p.tablename, p.policyname))]
   from pg_policies p join polityki_n5 n on n.tablename = p.tablename and n.policyname = p.policyname
   where p.schemaname = 'public'),
  -- N16, ADR-040 pkt 2 (issue #223): 9 polityk „Logistics … (N5)” z warunkiem
  -- private.ma_uprawnienia_logistyki zamiast has_role(…, 'logistics'). Wartość przed N16:
  -- 5c9fe8611046ef5f70a28084b76bc3a5.
  array['11', '11', 'c098972d2f2cf916060db57be14c1a9b'],
  'N5, ADR-016/ADR-017: 11 polityk N5 z rolą {authenticated} (md5 operacji, ról, USING i WITH CHECK)'
);

-- N4, ADR-013/ADR-014: 29 polityk ma rolę {authenticated}, a suma md5 z tabeli, nazwy, operacji, USING
-- i WITH CHECK (bez ról) jest równa sumie policzonej na origin/main przed migracją N4 (wyrażenia bez
-- zmian bit w bit).
select is(
  (select array[count(*)::text,
     count(*) filter (where p.roles = '{authenticated}')::text,
     md5(string_agg(format('%s|%s|%s|%s|%s', p.tablename, p.policyname, p.cmd,
       coalesce(p.qual, '-'), coalesce(p.with_check, '-')), E'\n' order by p.tablename, p.policyname))]
   from pg_policies p join polityki_n4 n on n.tablename = p.tablename and n.policyname = p.policyname
   where p.schemaname = 'public'),
  -- N13 porządki (issue #150): 27 polityk (bez „Admins can view all profiles” i „Users can view own
  -- profile”). Wartość do #150: array['29', '29', 'c16b5a264f736e79d823aa21f79cd61a']; suma 27 polityk
  -- policzona tą asercją na bazie przed migracją #150 jest taka sama (wyrażenia bez zmian).
  array['27', '27', '865bdeab67e0d3188019877862fecc57'],
  'N4, ADR-013/ADR-014: 27 polityk z rolą {authenticated} i wyrażeniami bez zmian (N13: bez dwóch usuniętych polityk SELECT profiles)'
);

-- N3, ADR-010/ADR-011: nowa treść polityk zmienionych w N3 (md5 z operacji, ról, USING i WITH CHECK).
-- Dwie polityki raportów punktu są też w N4 (rola), więc liczy je asercja N4.
select set_eq(
  $$select p.tablename::text, p.policyname::text, md5(format('%s|%s|%s|%s', cmd, roles::text,
        coalesce(qual, '-'), coalesce(with_check, '-')))
    from pg_policies p join polityki_n3 n on n.tablename = p.tablename and n.policyname = p.policyname
    where p.schemaname = 'public'
      and not exists (select 1 from polityki_n4 n4 where n4.tablename = p.tablename and n4.policyname = p.policyname)$$,
  $$values
    -- N3, ADR-010/ADR-011 pkt 1: INSERT ruchów bez b2b_client.
    -- N13, ADR-034 pkt 4 (issue #143): gałąź pos_leader tylko z udziałem punktu kierownika (from_location
    -- albo to_location). Wartość po N3: 1f8c6415b08076ec12aa2043642b6bf6.
    ('inventory_moves', 'Operational roles can insert moves', '0c21b2ef9259234314e715d1577dafd6')$$,
  'pg_policies: treść polityki zmienionej w N3 spoza N4 (ADR-010/ADR-011, N13 ADR-034 pkt 4, md5)'
);

-- N2, ADR-007: nowa treść polityk N2 (md5 z operacji, ról, USING i WITH CHECK każdej polityki).
-- „Clients create orders” jest też w N4 (rola), więc liczy ją asercja N4.
select set_eq(
  $$select p.tablename::text, p.policyname::text, md5(format('%s|%s|%s|%s', cmd, roles::text,
        coalesce(qual, '-'), coalesce(with_check, '-')))
    from pg_policies p join polityki_n2 n on n.tablename = p.tablename and n.policyname = p.policyname
    where p.schemaname = 'public'
      and not exists (select 1 from polityki_n4 n4 where n4.tablename = p.tablename and n4.policyname = p.policyname)$$,
  $$values
    -- N2, ADR-007 pkt 3: odczyt alertów tylko admin i ceo.
    ('alerts', 'Staff can read alerts', '4c99f70bd3ce889056beaba557542e6d'),
    -- N2, ADR-007 pkt 2: odczyt 11 tabel z W-04 tylko konto z rolą ((select private.has_any_role())).
    ('dry_products', 'Authenticated can read dry products', '9b6ccd9698389090314fdfeef1e00161'),
    ('flavors', 'Authenticated can read flavors', '9b6ccd9698389090314fdfeef1e00161'),
    ('ice_classics', 'Authenticated can read ice_classics', '9b6ccd9698389090314fdfeef1e00161'),
    ('location_stocks', 'Authenticated can read stocks', '9b6ccd9698389090314fdfeef1e00161'),
    ('pos_classic_optimal_levels', 'Authenticated can read pos_classic_optimal_levels', '9b6ccd9698389090314fdfeef1e00161'),
    ('pos_dry_optimal_levels', 'Authenticated can read pos_dry_optimal_levels', '9b6ccd9698389090314fdfeef1e00161'),
    ('pos_ice_optimal_levels', 'Authenticated can read pos_ice_optimal_levels', '9b6ccd9698389090314fdfeef1e00161'),
    ('pos_locations', 'Authenticated can read locations', '9b6ccd9698389090314fdfeef1e00161'),
    ('production_batches', 'Authenticated can read batches', '9b6ccd9698389090314fdfeef1e00161'),
    ('transfer_order_items', 'Authenticated can read transfer items', '9b6ccd9698389090314fdfeef1e00161'),
    ('transfer_orders', 'Authenticated can read transfers', '9b6ccd9698389090314fdfeef1e00161')$$,
  'pg_policies: treść 12 polityk zmienionych w N2 spoza N4 (ADR-007, md5)'
);

-- Funkcje public: SECURITY DEFINER (prosecdef) i proconfig (search_path).
select set_eq(
  $$select p.proname::text, pg_get_function_identity_arguments(p.oid), p.prosecdef, coalesce(p.proconfig::text, '-')
    from pg_proc p where p.pronamespace = 'public'::regnamespace$$,
  $$values
    ('adjust_freezer_inventory_bulk', '_items jsonb, _reason text, _force boolean', true, '{search_path=public}'),
    ('adjust_freezer_stock', '_flavor_id uuid, _batch_type text, _mode text, _value integer, _reason text, _force boolean', true, '{search_path=public}'),
    -- N3, ADR-011 pkt 1: SECURITY DEFINER z pustym search_path (B-119).
    ('check_negative_stock', '', true, '{"search_path=\"\""}'),
    ('deactivate_reservations_on_order_status', '', true, '{search_path=public}'),
    ('get_b2b_availability', '', true, '{search_path=public}'),
    -- N4, ADR-014 pkt 1: trzy RPC z pustym search_path.
    ('get_pos_live_shortages', '_location_id uuid', true, '{"search_path=\"\""}'),
    ('guard_archive_columns', '', true, '{search_path=public}'),
    ('handle_new_user', '', true, '{search_path=public}'),
    ('has_role', '_user_id uuid, _role app_role', true, '{search_path=public}'),
    ('is_admin_or_ceo', '_user_id uuid', true, '{search_path=public}'),
    ('is_b2b_client_for_location', '_user_id uuid, _location_id uuid', true, '{search_path=public}'),
    -- N13, ADR-034 pkt 3: pusty search_path (do N13: {search_path=public}).
    ('is_pos_leader_for_location', '_user_id uuid, _location_id uuid', true, '{"search_path=\"\""}'),
    -- N13, ADR-034 pkt 1: archiwizacja przez funkcję bazy (DEFINER, pusty search_path).
    ('archiwizuj_rekord', 'p_tabela text, p_id uuid, p_archiwizuj boolean, p_powod text', true, '{"search_path=\"\""}'),
    ('safe_dispatch_move', '_batch_id uuid, _from_location uuid, _to_location uuid, _quantity integer, _type text, _batch_type text, _notes text, _created_by uuid', true, '{"search_path=\"\""}'),
    -- N10, ADR-028 pkt 2: pusty search_path (do N10: {search_path=public}).
    ('submit_b2b_order', '_items jsonb, _notes text, _delivery_date date, _client_request_id uuid', true, '{"search_path=\"\""}'),
    -- N13 (issue #150, W-77/K5): submit_pos_inventory i pięcioargumentowe submit_pos_inventory_v2 usunięte
    -- (krok contract); zostaje wersja 6-argumentowa.
    -- N9, ADR-027 pkt 2: sześcioargumentowe przeciążenie z pustym search_path.
    ('submit_pos_inventory_v2', '_location_id uuid, _items jsonb, _dry_items jsonb, _shortages jsonb, _client_request_id uuid, _empty_containers integer', true, '{"search_path=\"\""}'),
    ('to_date_immutable', 'ts timestamp with time zone', false, '{search_path=public}'),
    ('update_updated_at_column', '', false, '{search_path=public}'),
    ('validate_production_move_to_warehouse', '', true, '{search_path=public}'),
    ('verify_employee_pin', '_location_id uuid, _pin text', true, '{"search_path=\"\""}'),
    -- N12, ADR-031 pkt 3: zapis i wersja matrycy uprawnień (DEFINER, pusty search_path).
    ('wersja_uprawnien_widokow', '', true, '{"search_path=\"\""}'),
    ('zapisz_uprawnienia_widokow', '_zmiany jsonb, _wersja bigint', true, '{"search_path=\"\""}'),
    -- N7, ADR-022 pkt 1–2 (T16): operacje partii, SECURITY INVOKER z pustym search_path.
    ('zarejestruj_partie', '_flavor_id uuid, _quantity integer, _batch_type text, _weight_net_total numeric, _notes text', false, '{"search_path=\"\""}'),
    ('zmien_ilosc_partii', '_batch_id uuid, _new_quantity integer', false, '{"search_path=\"\""}'),
    -- N7, ADR-022 (T17): wydanie, załadunek, kompletacja i przypisanie trasy (INVOKER), lista kierowców (DEFINER).
    ('wydaj_z_mrozni', '_batch_id uuid, _quantity integer, _recipient_id uuid, _recipient_name text, _recipient_type text, _recipient_address text, _driver_id uuid, _truck_id uuid, _delivery_date date', false, '{"search_path=\"\""}'),
    ('zaladuj_zamowienie_b2b', '_order_id uuid, _truck_id uuid, _items jsonb', false, '{"search_path=\"\""}'),
    ('skompletuj_zapotrzebowanie', '_request_id uuid, _truck_id uuid, _items jsonb, _moves jsonb', false, '{"search_path=\"\""}'),
    ('przypisz_trase', '_source text, _order_id uuid, _driver_id uuid, _truck_id uuid, _items jsonb, _recipient_name text, _lat double precision, _lng double precision, _delivery_date date', false, '{"search_path=\"\""}'),
    ('lista_kierowcow', '', true, '{"search_path=\"\""}'),
    -- N7, ADR-022 (T18): potwierdzenie dostawy i odbioru (INVOKER).
    -- N16, ADR-039 pkt 5 (issue #220): potwierdz_odbior SECURITY DEFINER (do N16: false), bo straż
    -- przystanku odrzuca zapis potwierdzenia z API.
    ('potwierdz_dostawe', '_point_id uuid, _status text, _truck_id uuid, _items jsonb, _signature_data text', false, '{"search_path=\"\""}'),
    ('potwierdz_odbior', '_point_id uuid', true, '{"search_path=\"\""}'),
    -- N16, ADR-039 pkt 2–3 (issue #220): „Załaduj” z kierowcą i potwierdzenie odbiorcy (DEFINER).
    ('zaladuj_z_kierowca', '_typ text, _id uuid, _driver_id uuid', true, '{"search_path=\"\""}'),
    ('potwierdz_dostawe_odbiorcy', '_point_id uuid', true, '{"search_path=\"\""}'),
    -- N7, ADR-022 pkt 3 (T19): zamiana pozycji zamówienia hurtowego (DEFINER).
    ('zamien_pozycje_zamowienia_b2b', '_order_id uuid, _items jsonb', true, '{"search_path=\"\""}'),
    -- N18, ADR-043 pkt 1–3 (issue #260): odczyt stanu wołającego i pięć RPC tylko dla service_role.
    ('stan_mojego_hasla', '', true, '{"search_path=\"\""}'),
    ('czy_sesja_zablokowana', '', false, '{"search_path=\"\""}'),
    ('haslo_oznacz_tymczasowe', '_user_id uuid', true, '{"search_path=\"\""}'),
    ('haslo_zakoncz_zmiane', '_user_id uuid', true, '{"search_path=\"\""}'),
    ('konto_usun_sesje', '_user_id uuid', true, '{"search_path=\"\""}'),
    ('konto_zgoda_zalozenia', '_email text', true, '{"search_path=\"\""}'),
    ('konto_cofnij_zgode', '_email text', true, '{"search_path=\"\""}')$$,
  'pg_proc: funkcje public, SECURITY DEFINER i search_path (N3: check_negative_stock; N4: trzy RPC; N7: osiem funkcji INVOKER, lista_kierowcow i zamien_pozycje_zamowienia_b2b; N12: dwie funkcje matrycy uprawnień; N13: archiwizuj_rekord i is_pos_leader_for_location)'
);

-- N13, ADR-034 pkt 1 i 3 (issue #143): treść archiwizuj_rekord i is_pos_leader_for_location (md5
-- pg_get_functiondef) oraz granty archiwizuj_rekord: EXECUTE tylko dla authenticated (bez PUBLIC, anon i
-- service_role). Granty is_pos_leader_for_location z N4 bez zmian (asercje N4 niżej).
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('archiwizuj_rekord', 'is_pos_leader_for_location')$$,
  $$values
    ('archiwizuj_rekord', '3e7692ede5a86ca180c04a268665945c'),
    ('is_pos_leader_for_location', 'ba458ff90f78cb4b5381a6bdd97f84ad')$$,
  'N13, ADR-034: definicje archiwizuj_rekord i is_pos_leader_for_location (md5)'
);
select is(
  (select format('%s|%s|%s|%s', exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                                         where a.grantee = 0 and a.privilege_type = 'EXECUTE'),
            has_function_privilege('anon', p.oid, 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE'),
            has_function_privilege('service_role', p.oid, 'EXECUTE'))
   from pg_proc p where p.oid = 'public.archiwizuj_rekord(text, uuid, boolean, text)'::regprocedure),
  'f|f|t|f',
  'N13, ADR-034 pkt 1: archiwizuj_rekord bez EXECUTE dla PUBLIC, anon i service_role, z EXECUTE dla authenticated'
);

-- N12, ADR-031 pkt 3: treść funkcji zapisu i wersji matrycy (md5 pg_get_functiondef) i granty: bez EXECUTE
-- dla PUBLIC i anon, z EXECUTE dla authenticated i service_role.
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('zapisz_uprawnienia_widokow', 'wersja_uprawnien_widokow')$$,
  $$values
    ('wersja_uprawnien_widokow', '14ce8f57ba54432d1e1ad8f6f3f757b4'),
    ('zapisz_uprawnienia_widokow', '400bb1d5df5e26cc5cab6b9f45a11d23')$$,
  'N12, ADR-031: definicje zapisz_uprawnienia_widokow i wersja_uprawnien_widokow (md5)'
);
select is(
  (select array_agg(format('%s|%s|%s|%s|%s', p.proname,
            exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                    where a.grantee = 0 and a.privilege_type = 'EXECUTE'),
            has_function_privilege('anon', p.oid, 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE'),
            has_function_privilege('service_role', p.oid, 'EXECUTE')) order by p.proname)
   from pg_proc p where p.pronamespace = 'public'::regnamespace
     and p.proname in ('zapisz_uprawnienia_widokow', 'wersja_uprawnien_widokow')),
  array['wersja_uprawnien_widokow|f|f|t|t', 'zapisz_uprawnienia_widokow|f|f|t|t'],
  'N12, ADR-031 pkt 3: funkcje matrycy uprawnień bez EXECUTE dla PUBLIC i anon, z EXECUTE dla authenticated i service_role'
);

-- Treść funkcji: suma md5 z pg_get_functiondef w kolejności (nazwa, argumenty), bez dwóch funkcji
-- zmienionych w N2, check_negative_stock (N3), trzech RPC N4 i czterech funkcji N7 T16. Wartość taka
-- sama na origin/main (przed migracją N7) i po niej (granty nie wchodzą do pg_get_functiondef). (Do N2
-- suma bez funkcji N2: 9b4d51d8e2f9931d2a161994b74b0618; do N3 suma bez N2 i N3:
-- ac73f772b7267ebfd5f77cccf5de1309; do N7 suma bez N2–N4: 865ef2b3faa5b344d8c9176d28db04cf.)
select is(
  (select md5(string_agg(pg_get_functiondef(p.oid), E'\n' order by p.proname, pg_get_function_identity_arguments(p.oid)))
   from pg_proc p where p.pronamespace = 'public'::regnamespace
     and p.proname not in ('submit_b2b_order', 'get_b2b_availability', 'check_negative_stock',
                           'safe_dispatch_move', 'verify_employee_pin', 'get_pos_live_shortages',
                           -- N7, ADR-023 (T16)
                           'adjust_freezer_stock', 'adjust_freezer_inventory_bulk',
                           'zarejestruj_partie', 'zmien_ilosc_partii',
                           -- N7, ADR-022 (T17)
                           'wydaj_z_mrozni', 'zaladuj_zamowienie_b2b', 'skompletuj_zapotrzebowanie',
                           'przypisz_trase', 'lista_kierowcow',
                           -- N7, ADR-022 (T18)
                           'potwierdz_dostawe', 'potwierdz_odbior',
                           -- N7, ADR-022 (T19)
                           'zamien_pozycje_zamowienia_b2b',
                           -- N12, ADR-031 (T34): nowe funkcje poza sumą (wartość bez zmian)
                           'zapisz_uprawnienia_widokow', 'wersja_uprawnien_widokow',
                           -- N13, ADR-034 (issue #143): nowa funkcja i is_pos_leader_for_location
                           -- (create or replace) poza sumą; ich treść sprawdza asercja N13 wyżej.
                           'archiwizuj_rekord', 'is_pos_leader_for_location',
                           -- N16, ADR-039 (issue #220): nowe funkcje poza sumą (wartość bez zmian);
                           -- ich treść i granty sprawdza n16_dostawa_odbiorcy.sql.
                           'zaladuj_z_kierowca', 'potwierdz_dostawe_odbiorcy',
                           -- N18, ADR-043 (issue #260): pomocniki z blokadą i nowe RPC poza sumą; ich
                           -- treść sprawdza asercja N18 wyżej.
                           'has_role', 'is_admin_or_ceo', 'stan_mojego_hasla', 'czy_sesja_zablokowana',
                           'haslo_oznacz_tymczasowe', 'haslo_zakoncz_zmiane', 'konto_usun_sesje',
                           'konto_zgoda_zalozenia', 'konto_cofnij_zgode')
     -- N9, ADR-027: sześcioargumentowe submit_pos_inventory_v2 poza sumą (nowa treść w N9). Wartość
     -- taka sama na origin/main z tym wyłączeniem i po migracji N9; poprzednia wartość (bez wyłączenia,
     -- do N9): bcba4e685b500a1e2aba4f3a0a3cb4fa.
     and not (p.proname = 'submit_pos_inventory_v2'
              and pg_get_function_identity_arguments(p.oid) = '_location_id uuid, _items jsonb, _dry_items jsonb, _shortages jsonb, _client_request_id uuid, _empty_containers integer')),
  -- N13: suma bez is_pos_leader_for_location (wyłączona wyżej); pozostałe funkcje bez zmian. Wartość
  -- przed N13 (z is_pos_leader_for_location w sumie): 615699cd8ecad8b0c48bf8052f4e44d5.
  -- N13 porządki (issue #150, W-77/K5): suma bez usuniętych submit_pos_inventory i pięcioargumentowej
  -- submit_pos_inventory_v2. Wartość po #143, przed #150: 424ddd6b7ef37c97a8cb4889e36dcde1.
  -- N18 (issue #260): suma bez has_role i is_admin_or_ceo (wyłączone wyżej); pozostałe funkcje bez zmian
  -- (suma z ich treścią sprzed N18, policzona lokalnie po migracji N18, daje wartość sprzed N18:
  -- 4a7083ec8c5edb9555bdcadcb9710ad7).
  '768c6b9afe509870eb08839a503df2e0',
  'pg_proc: definicje funkcji public spoza N2, N3, N4 i N7 bez zmian (md5)'
);

-- N7, ADR-023 (T16): treść funkcji korekt i dwóch funkcji operacji partii (md5 pg_get_functiondef).
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('adjust_freezer_stock', 'adjust_freezer_inventory_bulk', 'zarejestruj_partie', 'zmien_ilosc_partii')$$,
  $$values
    -- N7, ADR-023 pkt 3: numer partii technicznej z licznika z przedrostkiem ADJ- (B-604); wartość
    -- przed N7: 01f562187eb20324c3d18a488fe5f682.
    ('adjust_freezer_stock', '749c18d197f0f90435d94116bf9b0de9'),
    -- N7, ADR-023 pkt 3: create or replace z tą samą definicją (suma jak przed N7).
    ('adjust_freezer_inventory_bulk', '2a77eb56af89382a7c8df3ab17223527'),
    -- N7, ADR-022 pkt 1: partia i ruch production w jednej transakcji (W-34).
    ('zarejestruj_partie', '54f730774f9b9b95baf72a5f0c7c8841'),
    -- N7, ADR-022 pkt 1: ilość partii i korekta z wagą proporcjonalną w jednej transakcji (W-35).
    ('zmien_ilosc_partii', '259522d130230c1ebc0311f94a89516e')$$,
  'N7, ADR-022/ADR-023: definicje adjust_freezer_stock, adjust_freezer_inventory_bulk, zarejestruj_partie i zmien_ilosc_partii (md5)'
);

-- N7, ADR-022 (T17): treść czterech operacji, listy kierowców i safe_dispatch_move (md5 pg_get_functiondef).
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('wydaj_z_mrozni', 'zaladuj_zamowienie_b2b', 'skompletuj_zapotrzebowanie', 'przypisz_trase',
                        'lista_kierowcow', 'safe_dispatch_move')$$,
  $$values
    -- N7, ADR-022 pkt 1: wydanie z mroźni w jednej transakcji (W-37).
    ('wydaj_z_mrozni', '0ec97942a034f92661eba9a4d0835d24'),
    -- N7, ADR-022 pkt 1: załadunek, kompletacja i przypisanie trasy w jednej transakcji (W-38).
    -- N12, ADR-030 pkt 9: notatka załadunku z numerem zamówienia (W-61/K10). Wartość przed N12 (N7):
    -- e44a7ffc9ac693d784538ac7ea37d868.
    -- N16, ADR-039 pkt 2 (issue #220): odmowa „Wybierz kierowcę przy załadunku.” po kontroli wołającego.
    -- Wartość przed N16 (N12): d14a326982d7be3184c60abfa1e8c7a7.
    ('zaladuj_zamowienie_b2b', 'd5ae4567cd8ceb9211cc6de0c3b232f4'),
    -- N16, ADR-040 pkt 4 (issue #223): kontrola roli przez private.ma_uprawnienia_logistyki (kierowca jak
    -- logistyk). Wartość przed #223 (N7): 4be133c35946b91b896fa8ab8e1fd228.
    ('skompletuj_zapotrzebowanie', 'a9fbbe73b07bc8b9a1c804a725171868'),
    -- N16, ADR-039 pkt 1 (issue #220): zapis truck_id w przystanku. Wartość przed N16 (N7):
    -- fa5973ddb5aac6e749b7d8fae5c4d2d1.
    -- N16, ADR-040 pkt 4 (issue #223): kontrola roli przez private.ma_uprawnienia_logistyki. Wartość po
    -- #220, przed #223: a349375d0f32d81f46a9d05ae7a40f7c.
    ('przypisz_trase', 'ff07284e81ae0fff940ffaced6634812'),
    -- N7, ADR-022 pkt 3: lista kierowców z aktualną rolą (W-38/K5).
    -- N16, ADR-040 pkt 4 (issue #223): kontrola roli przez private.ma_uprawnienia_logistyki (kierowca może
    -- przypisać trasę). Wartość przed #223 (N7): 049e39d5f3459a418c88292c7c4a7f3d.
    ('lista_kierowcow', '34fdf2ffdb568572fa53cbdf41f7e2aa'),
    -- N7, ADR-022 (T17): kontrola _type → 22023 (W-38/K7); wartość przed N7 (N4, ADR-014 pkt 2):
    -- b7507d60cf1b01a6e3d3b30b1a267945.
    ('safe_dispatch_move', '53f957e0799d7bb47d95adb506b0428c')$$,
  'N7, ADR-022: definicje wydaj_z_mrozni, zaladuj_zamowienie_b2b, skompletuj_zapotrzebowanie, przypisz_trase, lista_kierowcow i safe_dispatch_move (md5)'
);

-- N7, ADR-022 (T18): treść potwierdzenia dostawy i odbioru (md5 pg_get_functiondef).
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('potwierdz_dostawe', 'potwierdz_odbior')$$,
  $$values
    -- N7, ADR-022 pkt 1: punkt trasy, ruchy i stan zamówienia w jednej transakcji (W-39 R1).
    -- N16, ADR-039 pkt 5 (issue #220): odmowa każdej roli. Wartość przed N16: e543bedd2d481185c6659deb528136e2.
    ('potwierdz_dostawe', 'e7fae4f871599668fe07850905fd5f3b'),
    -- N7, ADR-022 pkt 1: potwierdzenie odbioru i domknięcie w jednej transakcji (W-39 R2).
    -- N16, ADR-039 pkt 5 (issue #220): tylko odbiorca, pending przez potwierdz_dostawe_odbiorcy,
    -- SECURITY DEFINER. Wartość przed N16: ad81bc0942d11532f3b5b1ebeab55305.
    ('potwierdz_odbior', '3fcd54e7f958749deb073eae56981e16')$$,
  'N7, ADR-022: definicje potwierdz_dostawe i potwierdz_odbior (md5)'
);
select is(
  (select array_agg(format('%s|%s|%s|%s', p.proname, has_function_privilege('anon', p.oid, 'EXECUTE'),
            exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                    where a.grantee = 0 and a.privilege_type = 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE')) order by p.proname)
   from pg_proc p where p.pronamespace = 'public'::regnamespace
     and p.proname in ('potwierdz_dostawe', 'potwierdz_odbior')),
  array['potwierdz_dostawe|f|f|t', 'potwierdz_odbior|f|f|t'],
  'N7, ADR-022: funkcje N7 T18 bez EXECUTE dla PUBLIC i anon, z EXECUTE dla authenticated'
);

-- N7, ADR-022 pkt 3 (T19): treść zamiany pozycji zamówienia hurtowego (md5 pg_get_functiondef) i granty:
-- bez EXECUTE dla PUBLIC, anon i service_role, z EXECUTE dla authenticated (ADR-022 pkt 4).
select is(
  md5(pg_get_functiondef('public.zamien_pozycje_zamowienia_b2b(uuid, jsonb)'::regprocedure)),
  '4c26491499ff16e13e44601982e4803c',
  'N7, ADR-022: definicja zamien_pozycje_zamowienia_b2b (md5)'
);
select is(
  (select format('%s|%s|%s|%s', has_function_privilege('anon', p.oid, 'EXECUTE'),
            exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                    where a.grantee = 0 and a.privilege_type = 'EXECUTE'),
            has_function_privilege('service_role', p.oid, 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE'))
   from pg_proc p where p.oid = 'public.zamien_pozycje_zamowienia_b2b(uuid, jsonb)'::regprocedure),
  'f|f|f|t',
  'N7, ADR-022: zamien_pozycje_zamowienia_b2b bez EXECUTE dla PUBLIC, anon i service_role, z EXECUTE dla authenticated'
);

-- N4, ADR-013/ADR-014: nowa treść dwóch RPC (md5 pg_get_functiondef); safe_dispatch_move w sumie N7 T17.
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('verify_employee_pin', 'get_pos_live_shortages')$$,
  $$values
    -- N4, ADR-014 pkt 4: kontrola wywołującego, plpgsql z return query.
    ('get_pos_live_shortages', '0ec68c1530fba8b190d361dd9af1ef20'),
    -- N4, ADR-014 pkt 3: kontrola wywołującego, extensions.crypt.
    ('verify_employee_pin', '4c47f3ded172bd49abf8a85bdfe1a348')$$,
  'N4, ADR-013/ADR-014: definicje verify_employee_pin i get_pos_live_shortages (md5)'
);

-- N3, ADR-011: nowa treść check_negative_stock (md5 pg_get_functiondef).
select is(
  (select md5(pg_get_functiondef('public.check_negative_stock()'::regprocedure))),
  '947905d2af0e29000da471ba4390b386',
  'pg_proc: definicja check_negative_stock po N3 (ADR-011, md5)'
);

-- N2, ADR-007 pkt 5 i 6: nowa treść submit_b2b_order i get_b2b_availability (md5 pg_get_functiondef).
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('submit_b2b_order', 'get_b2b_availability')$$,
  $$values
    -- N10, ADR-028: blokada klienta, limit alokacji i pusty search_path (B-114). Wartość po N2 (ADR-007
    -- pkt 5, kontrola roli zaraz po „Not authenticated”): 895da2e9b5844ebe81a2cc244355fa06.
    -- N12, ADR-030 pkt 8: order_number w wyniku (także idempotentnym, W-61/K8). Wartość przed N12
    -- (N10): 5fcc9d6c3c0d7c8dd899a8c8adcce07b.
    ('submit_b2b_order', '554f9811a59ab72c4336b295fcf1fa26'),
    -- N2, ADR-007 pkt 6: pusty wynik dla zalogowanego bez roli.
    ('get_b2b_availability', 'bc5502a91bbd6be76abe30e094249955')$$,
  'pg_proc: definicje submit_b2b_order i get_b2b_availability po N2 (ADR-007, md5)'
);

-- N2, ADR-007 pkt 1: private.has_any_role() poza API, SECURITY DEFINER z pustym search_path,
-- wykonywalna tylko przez authenticated (bez PUBLIC i anon).
-- N3, ADR-010 pkt 3–4: dwie funkcje strażników (SECURITY INVOKER, search_path pusty).
-- N5, ADR-016/ADR-017: zamowienia_kierowcy (SECURITY DEFINER) i strażnik zamówień B2B (SECURITY INVOKER).
select set_eq(
  $$select p.proname::text, pg_get_function_identity_arguments(p.oid), p.prosecdef, coalesce(p.proconfig::text, '-')
    from pg_proc p where p.pronamespace = 'private'::regnamespace$$,
  $$values ('has_any_role', '', true, '{"search_path=\"\""}'),
           ('straz_odbiorcy_dostawy', '', false, '{"search_path=\"\""}'),
           ('straz_rezerwacji_klienta', '', false, '{"search_path=\"\""}'),
           -- N5, ADR-016 pkt 2 i ADR-017 pkt 1.
           ('straz_zamowien_b2b', '', false, '{"search_path=\"\""}'),
           ('zamowienia_kierowcy', '', true, '{"search_path=\"\""}'),
           -- N6, ADR-019 pkt 2 i ADR-020 pkt 1, 3.
           ('straz_potwierdzenia_odbioru', '', false, '{"search_path=\"\""}'),
           ('straz_zapotrzebowan_punktu', '', false, '{"search_path=\"\""}'),
           ('zamowienia_odbiorcy', '_rodzaj text', true, '{"search_path=\"\""}'),
           -- N7, ADR-023 pkt 1–2 (T16): licznik numeru partii i funkcja triggera numeru.
           ('nastepny_numer_partii', '_flavor_id uuid, _prefiks text', true, '{"search_path=\"\""}'),
           ('nadaj_numer_partii', '', false, '{"search_path=\"\""}'),
           -- N10, ADR-028 pkt 3: reguła limitu alokacji (SECURITY INVOKER).
           ('sprawdz_limit_alokacji', '_client_id uuid, _items jsonb, _chwila timestamp with time zone', false, '{"search_path=\"\""}'),
           -- N12, ADR-030 pkt 3–6: normalizacja, nazwa klienta, nadanie numeru (DEFINER) i ochrona numeru.
           ('normalizuj_nazwe_zamowienia', '_nazwa text', false, '{"search_path=\"\""}'),
           ('nazwa_klienta_zamowienia', '_client_id uuid', false, '{"search_path=\"\""}'),
           ('nadaj_numer_zamowienia_b2b', '', true, '{"search_path=\"\""}'),
           ('chron_numer_zamowienia_b2b', '', false, '{"search_path=\"\""}'),
           -- N16, ADR-039 pkt 4 i 6 (issue #220): straż statusu przystanku i naprawa zamówień (INVOKER).
           ('straz_statusu_przystanku', '', false, '{"search_path=\"\""}'),
           ('napraw_zaladunki_bez_kierowcy', '', false, '{"search_path=\"\""}'),
           -- N16, ADR-040 pkt 1 i 5 (issue #223): uprawnienia logistyki (DEFINER, EXECUTE tylko authenticated)
           -- i jednorazowe włączenie par widoków kierowcy (INVOKER, bez EXECUTE dla ról API).
           ('ma_uprawnienia_logistyki', '_uid uuid', true, '{"search_path=\"\""}'),
           ('n16_wlacz_widoki_kierowcy', '', false, '{"search_path=\"\""}'),
           -- N17, ADR-041 pkt 1–2 (issue #242): jednorazowa zamiana kont ceo → admin (INVOKER, bez EXECUTE
           -- dla ról API) i straż roli bez prezesa (INVOKER).
           ('n17_zamien_prezesa_na_administratora', '', false, '{"search_path=\"\""}'),
           ('straz_roli_bez_prezesa', '', false, '{"search_path=\"\""}'),
           -- N18, ADR-043 pkt 1–3, 7 (issue #260): stan hasła, blokada sesji i zgody na założenie konta.
           ('zaloz_stan_hasla', '', true, '{"search_path=\"\""}'),
           ('iat_aktualny', '_sesje_wazne_od timestamp with time zone', false, '{"search_path=\"\""}'),
           ('sesja_zablokowana', '', true, '{"search_path=\"\""}'),
           ('straz_zakladania_kont', '', true, '{"search_path=\"\""}'),
           ('haslo_oznacz_tymczasowe', '_user_id uuid', true, '{"search_path=\"\""}'),
           ('haslo_zakoncz_zmiane', '_user_id uuid', true, '{"search_path=\"\""}'),
           ('konto_usun_sesje', '_user_id uuid', true, '{"search_path=\"\""}'),
           ('konto_zgoda_zalozenia', '_email text', true, '{"search_path=\"\""}'),
           ('konto_cofnij_zgode', '_email text', true, '{"search_path=\"\""}'),
           ('oznacz_istniejace_konta', '', false, '{"search_path=\"\""}')$$,
  'pg_proc: schemat private ma has_any_role() (N2), dwie funkcje strażników N3, dwie funkcje N5, trzy funkcje N6, dwie funkcje N7, jedną N10, cztery N12, cztery N16 i dwie N17 (search_path pusty)'
);

-- N12, ADR-030 pkt 3–6: treść czterech funkcji private (md5 pg_get_functiondef), granty (bez EXECUTE dla
-- PUBLIC, anon i authenticated) i definicje dwóch triggerów b2b_orders (md5 pg_get_triggerdef).
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'private'::regnamespace
      and p.proname in ('normalizuj_nazwe_zamowienia', 'nazwa_klienta_zamowienia', 'nadaj_numer_zamowienia_b2b',
                        'chron_numer_zamowienia_b2b')$$,
  $$values
    ('normalizuj_nazwe_zamowienia', '55fbb048288713f1d9188f08fe8ba896'),
    ('nazwa_klienta_zamowienia', '83523f3a2eedbaf4b36edca295132359'),
    ('nadaj_numer_zamowienia_b2b', 'f9b7007ae1331345d03ed61d8a03e09d'),
    ('chron_numer_zamowienia_b2b', '822c06106530ccaa49b8248f56fbb62a')$$,
  'N12, ADR-030: definicje czterech funkcji private numeru zamówienia (md5)'
);
select is(
  (select array_agg(format('%s|%s|%s|%s', p.proname,
            exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                    where a.grantee = 0 and a.privilege_type = 'EXECUTE'),
            has_function_privilege('anon', p.oid, 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE')) order by p.proname)
   from pg_proc p where p.pronamespace = 'private'::regnamespace
     and p.proname in ('normalizuj_nazwe_zamowienia', 'nazwa_klienta_zamowienia', 'nadaj_numer_zamowienia_b2b',
                       'chron_numer_zamowienia_b2b')),
  array['chron_numer_zamowienia_b2b|f|f|f', 'nadaj_numer_zamowienia_b2b|f|f|f',
        'nazwa_klienta_zamowienia|f|f|f', 'normalizuj_nazwe_zamowienia|f|f|f'],
  'N12, ADR-030 pkt 3–5: funkcje private numeru zamówienia bez EXECUTE dla PUBLIC, anon i authenticated'
);
select set_eq(
  $$select t.tgname::text, md5(pg_get_triggerdef(t.oid))
    from pg_trigger t where t.tgrelid = 'public.b2b_orders'::regclass and not t.tgisinternal
      and t.tgname in ('nadaj_numer_zamowienia_b2b', 'chron_numer_zamowienia_b2b')$$,
  $$values ('nadaj_numer_zamowienia_b2b', '7d79a631437e506ccf812534481b7011'),
           ('chron_numer_zamowienia_b2b', '205f267e82edf6ca64d27a45cc5eaaf2')$$,
  'N12, ADR-030 pkt 5–6: triggery b2b_orders BEFORE INSERT nadaj_numer_zamowienia_b2b i BEFORE UPDATE OF order_number chron_numer_zamowienia_b2b (md5)'
);

-- N10, ADR-028 pkt 3–4: treść private.sprawdz_limit_alokacji (md5 pg_get_functiondef) i granty: bez
-- EXECUTE dla PUBLIC, anon i authenticated (woła ją tylko submit_b2b_order jako właściciel).
select is(
  md5(pg_get_functiondef('private.sprawdz_limit_alokacji(uuid, jsonb, timestamptz)'::regprocedure)),
  'fe510991540d5643e9f773607e9b79d4',
  'N10, ADR-028: definicja private.sprawdz_limit_alokacji (md5)'
);
select is(
  (select format('%s|%s|%s', exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                                      where a.grantee = 0 and a.privilege_type = 'EXECUTE'),
            has_function_privilege('anon', p.oid, 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE'))
   from pg_proc p where p.oid = 'private.sprawdz_limit_alokacji(uuid, jsonb, timestamptz)'::regprocedure),
  'f|f|f',
  'N10, ADR-028 pkt 4: private.sprawdz_limit_alokacji bez EXECUTE dla PUBLIC, anon i authenticated'
);

-- N10, ADR-028 pkt 5–6: widoki public (dotychczasowe i braki_suche_najnowsze), treść nowego widoku (md5
-- pg_get_viewdef) i granty: SELECT tylko authenticated i service_role, bez anon i PUBLIC, bez zapisu.
select set_eq(
  $$select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'v'$$,
  $$values ('current_stock'), ('freezer_summary'), ('location_effective_stock'), ('pos_location_summary'),
           -- N10, ADR-028 pkt 5.
           ('braki_suche_najnowsze')$$,
  'N10, ADR-028: widoki public (dotychczasowe i braki_suche_najnowsze)'
);
select is(
  md5(pg_get_viewdef('public.braki_suche_najnowsze'::regclass)),
  '8c8f49e309996b0c2bf83bd4b9f0de97',
  'N10, ADR-028 pkt 5: definicja widoku braki_suche_najnowsze (md5)'
);
select is(
  array[exists (select 1 from pg_class c, aclexplode(c.relacl) a
                where c.oid = 'public.braki_suche_najnowsze'::regclass and a.grantee = 0),
        has_table_privilege('anon', 'public.braki_suche_najnowsze', 'SELECT'),
        has_table_privilege('authenticated', 'public.braki_suche_najnowsze', 'SELECT'),
        has_table_privilege('service_role', 'public.braki_suche_najnowsze', 'SELECT'),
        has_table_privilege('anon', 'public.braki_suche_najnowsze', 'INSERT,UPDATE,DELETE'),
        has_table_privilege('authenticated', 'public.braki_suche_najnowsze', 'INSERT,UPDATE,DELETE'),
        has_table_privilege('service_role', 'public.braki_suche_najnowsze', 'INSERT,UPDATE,DELETE')],
  array[false, false, true, true, false, false, false],
  'N10, ADR-028 pkt 6: braki_suche_najnowsze z SELECT tylko dla authenticated i service_role, bez anon i PUBLIC, bez INSERT, UPDATE i DELETE'
);

-- N7, ADR-023 pkt 1–2 (T16): treść licznika i funkcji triggera (md5 pg_get_functiondef) i definicja
-- triggera BEFORE INSERT na production_batches (md5 pg_get_triggerdef).
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'private'::regnamespace
      and p.proname in ('nastepny_numer_partii', 'nadaj_numer_partii')$$,
  $$values
    ('nastepny_numer_partii', '63b542f04b2de61c5ac10fccec5d5ccf'),
    ('nadaj_numer_partii', 'e3c32cf749fb43f7993deb00b431408b')$$,
  'N7, ADR-023: definicje private.nastepny_numer_partii i private.nadaj_numer_partii (md5)'
);
select set_eq(
  $$select t.tgname::text, md5(pg_get_triggerdef(t.oid))
    from pg_trigger t where t.tgrelid = 'public.production_batches'::regclass and not t.tgisinternal$$,
  $$values ('nadaj_numer_partii', 'b04e3a5e16948ca403529fa3b38ceaf1')$$,
  'N7, ADR-023 pkt 2: jedyny trigger production_batches to nadaj_numer_partii (BEFORE INSERT, md5)'
);

-- N7, ADR-022 pkt 4 i ADR-023 pkt 1 (T16): nowe funkcje bez EXECUTE dla PUBLIC i anon, z EXECUTE dla
-- authenticated.
select is(
  (select array[
     has_function_privilege('anon', 'public.zarejestruj_partie(uuid, integer, text, numeric, text)', 'EXECUTE'),
     has_function_privilege('anon', 'public.zmien_ilosc_partii(uuid, integer)', 'EXECUTE'),
     has_function_privilege('anon', 'private.nastepny_numer_partii(uuid, text)', 'EXECUTE'),
     has_function_privilege('anon', 'private.nadaj_numer_partii()', 'EXECUTE'),
     exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
             where p.proname in ('zarejestruj_partie', 'zmien_ilosc_partii', 'nastepny_numer_partii', 'nadaj_numer_partii')
               and p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
               and a.grantee = 0 and a.privilege_type = 'EXECUTE'),
     has_function_privilege('authenticated', 'public.zarejestruj_partie(uuid, integer, text, numeric, text)', 'EXECUTE'),
     has_function_privilege('authenticated', 'public.zmien_ilosc_partii(uuid, integer)', 'EXECUTE'),
     has_function_privilege('authenticated', 'private.nastepny_numer_partii(uuid, text)', 'EXECUTE'),
     has_function_privilege('authenticated', 'private.nadaj_numer_partii()', 'EXECUTE')]),
  array[false, false, false, false, false, true, true, true, true],
  'N7, ADR-022/ADR-023: funkcje N7 T16 bez EXECUTE dla PUBLIC i anon, z EXECUTE dla authenticated'
);

-- N7, ADR-022 pkt 4 (T17): nowe funkcje bez EXECUTE dla PUBLIC i anon, z EXECUTE dla authenticated.
select is(
  (select array_agg(format('%s|%s|%s|%s', p.proname, has_function_privilege('anon', p.oid, 'EXECUTE'),
            exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                    where a.grantee = 0 and a.privilege_type = 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE')) order by p.proname)
   from pg_proc p where p.pronamespace = 'public'::regnamespace
     and p.proname in ('wydaj_z_mrozni', 'zaladuj_zamowienie_b2b', 'skompletuj_zapotrzebowanie', 'przypisz_trase', 'lista_kierowcow')),
  array['lista_kierowcow|f|f|t', 'przypisz_trase|f|f|t', 'skompletuj_zapotrzebowanie|f|f|t',
        'wydaj_z_mrozni|f|f|t', 'zaladuj_zamowienie_b2b|f|f|t'],
  'N7, ADR-022: funkcje N7 T17 bez EXECUTE dla PUBLIC i anon, z EXECUTE dla authenticated'
);
select is(
  (select array[
     has_function_privilege('anon', 'private.straz_rezerwacji_klienta()', 'EXECUTE'),
     has_function_privilege('anon', 'private.straz_odbiorcy_dostawy()', 'EXECUTE'),
     exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
             where p.pronamespace = 'private'::regnamespace and p.proname like 'straz_%'
               and a.grantee = 0 and a.privilege_type = 'EXECUTE'),
     has_function_privilege('authenticated', 'private.straz_rezerwacji_klienta()', 'EXECUTE'),
     has_function_privilege('authenticated', 'private.straz_odbiorcy_dostawy()', 'EXECUTE'),
     -- N5, ADR-017 pkt 1: strażnik zamówień B2B.
     has_function_privilege('anon', 'private.straz_zamowien_b2b()', 'EXECUTE'),
     has_function_privilege('authenticated', 'private.straz_zamowien_b2b()', 'EXECUTE')]),
  array[false, false, false, true, true, false, true],
  'N3, ADR-010 (i N5, ADR-017): funkcje strażników wykonywalne tylko przez authenticated (bez PUBLIC i anon)'
);

-- N3, ADR-010/ADR-011: treść funkcji strażników (md5 pg_get_functiondef) i definicje nowych triggerów
-- BEFORE UPDATE (md5 pg_get_triggerdef).
select set_eq(
  $$select p.proname::text, md5(pg_get_functiondef(p.oid))
    from pg_proc p where p.pronamespace = 'private'::regnamespace and p.proname like 'straz_%'$$,
  $$values
    ('straz_odbiorcy_dostawy', '89e3b4a700b0b7ac31ff7b17acb8cfc6'),
    -- N16, ADR-040 pkt 3 (issue #223): kierowca omija straż jak logistyk (ma_uprawnienia_logistyki).
    -- Wartość przed #223: 027a74be83e6e3c97d912db7afbe97ec.
    ('straz_rezerwacji_klienta', '093d2d887974586bd43c11767b3d52ae'),
    -- N5, ADR-017, zmieniony w N6 (ADR-020 pkt 4): przejście klienta in_route → delivered powiązanego
    -- zamówienia. Wartość po N5 (migracja 20261205232732): 493d7407dd6784dae62d766bec88b276.
    -- N13, ADR-034 pkt 5 (issue #143): bez wyjątku dla warehouse. Wartość po N6:
    -- e310f1c74efdf3d2bb26e95e2abc485b.
    -- N16, ADR-039 pkt 4 (issue #220): bez in_route → delivered dla logistyki i bez gałęzi kierowcy.
    -- Wartość po N13: ecf606ed4ea0e21193490935782d47ed.
    -- N16, ADR-040 pkt 3 (issue #223): gałąź logistyki przez ma_uprawnienia_logistyki (kierowca jak
    -- logistyk, przejścia bez zmian). Wartość po #220: 35d0218c0d930f158b9902c75d7ae5cb.
    ('straz_zamowien_b2b', '96574d59d652fb25843dea3d1e92f6cb'),
    -- N6, ADR-019 pkt 2: potwierdzenie odbioru (kierowca pomijany, bez cofania).
    ('straz_potwierdzenia_odbioru', '6f0bbd20efcb3395743b0d9a8043e567'),
    -- N6, ADR-020 pkt 3: zapotrzebowania punktu (tylko stan, in_route → delivered powiązanego).
    -- N16, ADR-039 pkt 4 (issue #220): logistyka i kierowca bez delivered. Wartość po N6:
    -- dbd1d0ae85e9fe58fb6ac157050876b9.
    -- N16, ADR-040 pkt 3 (issue #223): jeden warunek ma_uprawnienia_logistyki zamiast ról logistics i
    -- driver; kierowca jak logistyk pomija dalsze kontrole po odmowie delivered (do #223 tylko logistyk).
    -- Wartość po #220: b77ef3a17e1cea82088c96456d10e327.
    ('straz_zapotrzebowan_punktu', '6e8dec8abfc327296d1046fd6fbb25d3'),
    -- N16, ADR-039 pkt 4 (issue #220): straż statusu przystanku.
    ('straz_statusu_przystanku', '3511c143872c811c9d9fa647436c5198'),
    -- N17, ADR-041 pkt 2 (issue #242): straż roli bez prezesa.
    ('straz_roli_bez_prezesa', '1dac94132a706962023965b178d71e77'),
    -- N18, ADR-043 pkt 3 (issue #260): straż zakładania kont (wyzwalacz na auth.users).
    ('straz_zakladania_kont', '1b9a041be8d825628ba9f3d841483359')$$,
  'pg_proc: definicje funkcji strażników N3, N5, N6, N16 i N17 (ADR-010, ADR-017, ADR-019, ADR-020, ADR-039, ADR-041, md5)'
);
select set_eq(
  $$select c.relname::text, t.tgname::text, md5(pg_get_triggerdef(t.oid))
    from pg_trigger t join pg_class c on c.oid = t.tgrelid
    where c.relnamespace = 'public'::regnamespace and not t.tgisinternal and t.tgname like 'straz_%'$$,
  $$values
    ('b2b_reservations', 'straz_rezerwacji_klienta', '47dc73352853f2513d8ac9e4d4475033'),
    ('delivery_points', 'straz_odbiorcy_dostawy', '44f58c85b7f4f748323f7c92a2303265'),
    -- N5, ADR-017: BEFORE UPDATE na b2b_orders.
    ('b2b_orders', 'straz_zamowien_b2b', '1df062a771427c7bf716a334e1ed0c28'),
    -- N6, ADR-019 pkt 2: BEFORE UPDATE na delivery_points (obok strażnika N3).
    ('delivery_points', 'straz_potwierdzenia_odbioru', '292022af550fbcadb7a9932df40b4153'),
    -- N6, ADR-020 pkt 3: BEFORE UPDATE na pos_requests.
    ('pos_requests', 'straz_zapotrzebowan_punktu', '86d9eb078dde7050d4b78123128994b4'),
    -- N16, ADR-039 pkt 4 (issue #220): BEFORE UPDATE na delivery_points, przed strażami N3 i N6.
    ('delivery_points', 'straz_n16_statusu_przystanku', '08a68772074ee9b102fcf9df726236c0'),
    -- N17, ADR-041 pkt 2 (issue #242): BEFORE INSERT OR UPDATE OF role na user_roles.
    ('user_roles', 'straz_roli_bez_prezesa', '902a28516ba5157073a199c91220bcb0')$$,
  'pg_trigger: triggery strażników N3, N5, N6, N16 i N17 na tabelach public (ADR-010, ADR-017, ADR-019, ADR-020, ADR-039, ADR-041, md5)'
);

-- N6, ADR-020 pkt 1: treść private.zamowienia_odbiorcy(text) (md5 pg_get_functiondef).
select is(
  md5(pg_get_functiondef('private.zamowienia_odbiorcy(text)'::regprocedure)),
  '59ce63e0744b4aee8f3717f2b39db196',
  'N6, ADR-020: definicja private.zamowienia_odbiorcy(text) (md5)'
);

-- N6, ADR-019/ADR-020: trzy funkcje N6 wykonywalne tylko przez authenticated (bez PUBLIC i anon).
select is(
  (select array[
     has_function_privilege('anon', 'private.zamowienia_odbiorcy(text)', 'EXECUTE'),
     has_function_privilege('anon', 'private.straz_potwierdzenia_odbioru()', 'EXECUTE'),
     has_function_privilege('anon', 'private.straz_zapotrzebowan_punktu()', 'EXECUTE'),
     exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
             where p.pronamespace = 'private'::regnamespace
               and p.proname in ('zamowienia_odbiorcy', 'straz_potwierdzenia_odbioru', 'straz_zapotrzebowan_punktu')
               and a.grantee = 0 and a.privilege_type = 'EXECUTE'),
     has_function_privilege('authenticated', 'private.zamowienia_odbiorcy(text)', 'EXECUTE'),
     has_function_privilege('authenticated', 'private.straz_potwierdzenia_odbioru()', 'EXECUTE'),
     has_function_privilege('authenticated', 'private.straz_zapotrzebowan_punktu()', 'EXECUTE')]),
  array[false, false, false, false, true, true, true],
  'N6, ADR-019/ADR-020: funkcje N6 z EXECUTE tylko dla authenticated (bez PUBLIC i anon)'
);

-- N5, ADR-016 pkt 2: treść private.zamowienia_kierowcy() (md5 pg_get_functiondef).
select is(
  md5(pg_get_functiondef('private.zamowienia_kierowcy()'::regprocedure)),
  'cea406ce560214f77da2aeac70815d85',
  'N5, ADR-016/ADR-017: definicja private.zamowienia_kierowcy() (md5)'
);

-- N5, ADR-018 pkt 3 (W-27/K4): żadna funkcja SECURITY DEFINER w private nie ma EXECUTE dla PUBLIC ani anon.
select set_eq(
  $$select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
    from pg_proc p where p.pronamespace = 'private'::regnamespace and p.prosecdef
      and (has_function_privilege('anon', p.oid, 'EXECUTE')
           or exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                      where a.grantee = 0 and a.privilege_type = 'EXECUTE'))$$,
  array[]::text[],
  'N5, ADR-016/ADR-017: funkcje SECURITY DEFINER w private bez EXECUTE dla PUBLIC i anon (W-27/K4)'
);
-- N5, ADR-016/ADR-017: obie funkcje N5 wykonywalne przez authenticated (polityki i strażnik działają
-- w sesji authenticated).
select is(
  array[has_function_privilege('authenticated', 'private.zamowienia_kierowcy()', 'EXECUTE'),
        has_function_privilege('authenticated', 'private.straz_zamowien_b2b()', 'EXECUTE')],
  array[true, true],
  'N5, ADR-016/ADR-017: zamowienia_kierowcy() i straz_zamowien_b2b() z EXECUTE dla authenticated'
);
select is(
  (select array[
     has_function_privilege('anon', 'private.has_any_role()', 'EXECUTE'),
     exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
             where p.oid = 'private.has_any_role()'::regprocedure and a.grantee = 0 and a.privilege_type = 'EXECUTE'),
     has_function_privilege('authenticated', 'private.has_any_role()', 'EXECUTE'),
     has_schema_privilege('anon', 'private', 'USAGE'),
     has_schema_privilege('authenticated', 'private', 'USAGE')]),
  array[false, false, true, false, true],
  'private.has_any_role(): EXECUTE i USAGE schematu tylko authenticated (bez PUBLIC i anon)'
);

-- Granty EXECUTE (N4, ADR-013 pkt 1, W-20/K2): jedynymi funkcjami public z EXECUTE dla PUBLIC i anon są
-- dwie funkcje SECURITY INVOKER (poza zakresem N4).
select set_eq(
  $$select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
    from pg_proc p where p.pronamespace = 'public'::regnamespace
      and exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                  where a.grantee = 0 and a.privilege_type = 'EXECUTE')$$,
  $$values
    ('to_date_immutable(ts timestamp with time zone)'),
    ('update_updated_at_column()')$$,
  'EXECUTE dla PUBLIC: tylko dwie funkcje SECURITY INVOKER (N4)'
);
select set_eq(
  $$select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
    from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'EXECUTE')$$,
  $$values
    ('to_date_immutable(ts timestamp with time zone)'),
    ('update_updated_at_column()')$$,
  'EXECUTE dla anon: tylko dwie funkcje SECURITY INVOKER (N4)'
);
-- N4, ADR-013/ADR-014: żadna funkcja SECURITY DEFINER w public nie ma EXECUTE dla PUBLIC ani anon.
select set_eq(
  $$select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef
      and (has_function_privilege('anon', p.oid, 'EXECUTE')
           or exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                      where a.grantee = 0 and a.privilege_type = 'EXECUTE'))$$,
  array[]::text[],
  'N4, ADR-013/ADR-014: funkcje SECURITY DEFINER w public bez EXECUTE dla PUBLIC i anon (W-20/K2)'
);
-- N4, ADR-013/ADR-014: wszystkie funkcje SECURITY DEFINER w public mają EXECUTE dla authenticated i
-- service_role (19 do N7 T16; N7, ADR-022: 20 z lista_kierowcow). N7 T19, ADR-022 pkt 4: 21. funkcja
-- DEFINER zamien_pozycje_zamowienia_b2b ma EXECUTE tylko dla authenticated (bez service_role).
-- N12, ADR-031 pkt 3: 22. i 23. funkcja DEFINER (zapisz_uprawnienia_widokow, wersja_uprawnien_widokow)
-- z EXECUTE dla authenticated i service_role (do N12: [21, 20]).
-- N13, ADR-034 pkt 1: 24. funkcja DEFINER archiwizuj_rekord ma EXECUTE tylko dla authenticated (bez
-- service_role), więc druga liczba bez zmian (do N13: [23, 22]).
-- N13 porządki (issue #150, W-77/K5): bez submit_pos_inventory i pięcioargumentowej
-- submit_pos_inventory_v2 (obie DEFINER z EXECUTE dla authenticated i service_role); do #150: [24, 22].
-- N16, ADR-039 (issue #220): 23.–25. funkcja DEFINER (zaladuj_z_kierowca, potwierdz_dostawe_odbiorcy i
-- potwierdz_odbior) z EXECUTE tylko dla authenticated (bez service_role); do N16: [22, 20].
select is(
  (select array[count(*)::int,
     count(*) filter (where has_function_privilege('authenticated', p.oid, 'EXECUTE')
                        and has_function_privilege('service_role', p.oid, 'EXECUTE'))::int]
   from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef),
  -- N18, ADR-043 (issue #260): 26.–31. funkcja DEFINER: stan_mojego_hasla (tylko authenticated) i pięć RPC
  -- tylko dla service_role; do N18: [25, 20].
  array[31, 20],
  'N4, ADR-013/ADR-014, N7 ADR-022, N12 ADR-031, N13 ADR-034, W-77/K5, N16 ADR-039 i N18 ADR-043: 31 funkcji SECURITY DEFINER, 20 z EXECUTE dla authenticated i service_role (bez zamien_pozycje_zamowienia_b2b, archiwizuj_rekord, trzech funkcji N16 i sześciu N18)'
);

select * from finish();
rollback;
