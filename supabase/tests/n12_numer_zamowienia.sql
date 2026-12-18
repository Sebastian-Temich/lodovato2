-- Numer zamówienia B2B RRRRMMDD_nazwa (issue #115, T30, N12; ADR-030, karta W-61, scenariusze O-1, O-2).
--
-- Dane klientów, punktów i zamówień tylko w tej transakcji (bez danych z seeda), z jawnym created_at:
-- numer zależy od dnia złożenia w Europe/Warsaw, nie od stałego now() pgTAP. Wyjątek: asercje K6 na
-- zamówieniach z seeda (stan po `supabase db reset` od zera) i wynik submit_b2b_order (chwila now()).
-- Prefiks UUID 12a00000-…-0000000001NN (konta), …02NN (punkty i partia), …03NN (zamówienia).
--
-- Konta: 101 „Kawiarnia Tychy” (punkt b2b), 102 „Kawiarnia-Tychy!” (punkt b2b_virtual, ta sama nazwa po
-- normalizacji), 103 bez punktu (nazwa konta), 104 konto usuwane, 105 „Lody Nowy Jork” (strefa sesji).
-- Współbieżność (K3) i idempotencja przez API (K8): tests/integracja/numer-zamowienia-wspolbieznosc.test.ts.
begin;
select plan(46);

-- ---------------------------------------------------------------------------------------------
-- Fikstury.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', ('12a00000-0000-4000-8000-000000000' || v.n)::uuid, 'authenticated',
       'authenticated', 'n12-numer-' || v.n || '@example.test', '{"provider":"email","providers":["email"]}',
       json_build_object('name', v.nazwa)::jsonb, now(), now()
from (values ('101', 'Konto Kawiarni'), ('102', 'Konto Drugiej Kawiarni'), ('103', 'Hurtownia Żabka Łódź'),
             ('104', 'Klient Usuwany'), ('105', 'Konto Nowy Jork')) v(n, nazwa);
insert into public.user_roles (user_id, role)
select ('12a00000-0000-4000-8000-000000000' || n)::uuid, 'b2b_client'
from unnest(array['101', '102', '103', '104', '105']) n;

insert into public.pos_locations (id, name, address, type, leader_id) values
  ('12a00000-0000-4000-8000-000000000201', 'Kawiarnia Tychy', 'ul. Testowa 12, 00-001 Testowo', 'b2b', '12a00000-0000-4000-8000-000000000101'),
  ('12a00000-0000-4000-8000-000000000202', 'Kawiarnia-Tychy!', 'ul. Testowa 13, 00-001 Testowo', 'b2b_virtual', '12a00000-0000-4000-8000-000000000102'),
  ('12a00000-0000-4000-8000-000000000205', 'Lody Nowy Jork', 'ul. Testowa 15, 00-001 Testowo', 'b2b', '12a00000-0000-4000-8000-000000000105');

-- Stan mroźni na Śmietankę (submit_b2b_order i załadunek nie zależą od seeda).
update public.flavors set b2b_visible_qty = 1000 where slug = 'smietanka';
insert into public.production_batches (id, batch_number, flavor_id, quantity, production_date)
select '12a00000-0000-4000-8000-000000000210', 'N12-0210', f.id, 100, now() - interval '7 days'
from public.flavors f where f.slug = 'smietanka';
insert into public.inventory_moves (batch_id, to_location, quantity, type, batch_type, created_by)
values ('12a00000-0000-4000-8000-000000000210', '4e26573c-b007-4136-aea4-c2ba110dcda2', 100, 'production', 'full',
        'a0000000-0000-4000-8000-000000000003');

create function pg_temp.numer(_id text) returns text language sql as $$
  select o.order_number from public.b2b_orders o where o.id = ('12a00000-0000-4000-8000-000000000' || _id)::uuid
$$;

-- ---------------------------------------------------------------------------------------------
-- K5: normalizacja nazwy (R3).
-- ---------------------------------------------------------------------------------------------
select is(private.normalizuj_nazwe_zamowienia('Lodziarnia Żółć & Syn'), 'lodziarniazolcsyn',
  'W-61/K5: „Lodziarnia Żółć & Syn” → lodziarniazolcsyn');
select is(private.normalizuj_nazwe_zamowienia('   '), 'klient', 'W-61/K5: nazwa z samych spacji → klient');
select is(private.normalizuj_nazwe_zamowienia(repeat('Abcdefghij', 8)), repeat('abcdefghij', 3),
  'W-61/K5: nazwa 80 znaków → pierwsze 30 znaków po normalizacji');
select is(private.normalizuj_nazwe_zamowienia('ĄĆĘŁŃÓŚŹŻ ąćęłńóśźż'), 'acelnoszzacelnoszz',
  'W-61 R3: polskie litery wielkie i małe → łacińskie');
select is(private.normalizuj_nazwe_zamowienia(null), 'klient', 'W-61 R3: brak nazwy → klient');
select is(private.normalizuj_nazwe_zamowienia('#&* - !'), 'klient', 'W-61 R3: same znaki specjalne → klient');
select is(private.normalizuj_nazwe_zamowienia('Kawiarnia-Tychy!'), 'kawiarniatychy',
  'W-61 R3: myślnik i wykrzyknik usunięte');

-- ---------------------------------------------------------------------------------------------
-- K1, K2: pierwsze, drugie i trzecie zamówienie dnia (dzień polski 8 grudnia 2026).
-- ---------------------------------------------------------------------------------------------
insert into public.b2b_orders (id, client_id, status, notes, created_at, updated_at) values
  ('12a00000-0000-4000-8000-000000000301', '12a00000-0000-4000-8000-000000000101', 'accepted', 'N12 K1', '2026-12-08 10:00:00+01', '2026-12-08 10:00:00+01');
insert into public.b2b_orders (id, client_id, status, notes, created_at, updated_at) values
  ('12a00000-0000-4000-8000-000000000302', '12a00000-0000-4000-8000-000000000101', 'submitted', 'N12 K2', '2026-12-08 11:00:00+01', '2026-12-08 11:00:00+01');
insert into public.b2b_orders (id, client_id, status, notes, created_at, updated_at) values
  ('12a00000-0000-4000-8000-000000000303', '12a00000-0000-4000-8000-000000000101', 'submitted', 'N12 K2', '2026-12-08 12:00:00+01', '2026-12-08 12:00:00+01');

select is(pg_temp.numer('301'), '20261208_kawiarniatychy',
  'W-61/K1: punkt „Kawiarnia Tychy”, pierwsze zamówienie 8.12.2026 → 20261208_kawiarniatychy');
select is(pg_temp.numer('302'), '20261208_kawiarniatychy_2', 'W-61/K2: drugie zamówienie dnia → _2');
select is(pg_temp.numer('303'), '20261208_kawiarniatychy_3', 'W-61/K2: trzecie zamówienie dnia → _3');

-- ---------------------------------------------------------------------------------------------
-- K4: dzień według Europe/Warsaw, także w dniu zmiany czasu i niezależnie od strefy sesji.
-- ---------------------------------------------------------------------------------------------
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000304', '12a00000-0000-4000-8000-000000000101', 'N12 K4', '2026-12-08 23:30:00+00');
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000305', '12a00000-0000-4000-8000-000000000101', 'N12 zmiana czasu', '2026-03-28 22:59:00+00');
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000306', '12a00000-0000-4000-8000-000000000101', 'N12 zmiana czasu', '2026-03-28 23:30:00+00');

select is(pg_temp.numer('304'), '20261209_kawiarniatychy',
  'W-61/K4: 8.12 23:30 UTC (00:30 czasu polskiego 9.12) → 20261209');
select is(pg_temp.numer('305'), '20260328_kawiarniatychy',
  'W-61 przypadek brzegowy: 28.03 23:59 czasu polskiego (przed zmianą czasu) → 20260328');
select is(pg_temp.numer('306'), '20260329_kawiarniatychy',
  'W-61 przypadek brzegowy: 29.03 00:30 czasu polskiego (dzień zmiany czasu) → 20260329');

set local timezone to 'America/New_York';
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000307', '12a00000-0000-4000-8000-000000000101', 'N12 K4 NY', '2026-12-08 23:30:00+00');
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000308', '12a00000-0000-4000-8000-000000000105', 'N12 K4 NY', '2026-12-08 23:30:00+00');
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000309', '12a00000-0000-4000-8000-000000000105', 'N12 K4 NY', '2026-12-08 22:59:00+00');
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000310', '12a00000-0000-4000-8000-000000000105', 'N12 K1 NY', '2026-12-08 12:00:00+01');

select is(pg_temp.numer('307'), '20261209_kawiarniatychy_2',
  'W-61/K4 (strefa sesji America/New_York): 8.12 23:30 UTC → 20261209, kolejne zamówienie dnia _2');
select is(pg_temp.numer('308'), '20261209_lodynowyjork',
  'W-61/K4 (strefa sesji America/New_York): 8.12 23:30 UTC → 20261209');
select is(pg_temp.numer('309'), '20261208_lodynowyjork',
  'W-61/K4 (strefa sesji America/New_York): 8.12 23:59 czasu polskiego → 20261208');
select is(pg_temp.numer('310'), '20261208_lodynowyjork_2',
  'W-61/K1, K2 (strefa sesji America/New_York): 8.12 12:00 czasu polskiego → 20261208, drugie zamówienie dnia _2');
reset timezone;

-- ---------------------------------------------------------------------------------------------
-- R2, R4, R6: ta sama nazwa dwóch klientów, nazwa konta bez punktu, brak klienta, wartość z wywołania.
-- ---------------------------------------------------------------------------------------------
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000311', '12a00000-0000-4000-8000-000000000101', 'N12 R4', '2026-12-10 09:00:00+01');
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000312', '12a00000-0000-4000-8000-000000000102', 'N12 R4', '2026-12-10 10:00:00+01');
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000313', '12a00000-0000-4000-8000-000000000103', 'N12 R2', '2026-12-10 11:00:00+01');
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000314', null, 'N12 R6', '2026-12-10 12:00:00+01');
insert into public.b2b_orders (id, client_id, notes, created_at, order_number) values
  ('12a00000-0000-4000-8000-000000000315', '12a00000-0000-4000-8000-000000000101', 'N12 wartość z wywołania', '2026-12-11 09:00:00+01', '20991231_wybrany');
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000316', '12a00000-0000-4000-8000-000000000104', 'N12 konto usuwane', '2026-12-11 10:00:00+01');

select is(pg_temp.numer('312'), '20261210_kawiarniatychy_2',
  'W-61 R4: drugi klient o tej samej nazwie po normalizacji tego samego dnia → _2');
select is(pg_temp.numer('313'), '20261210_hurtowniazabkalodz',
  'W-61 R2: klient bez punktu hurtowego → nazwa konta');
select is(pg_temp.numer('314'), '20261210_klient', 'W-61 R6: zamówienie bez klienta → …_klient');
select is(pg_temp.numer('315'), '20261211_kawiarniatychy',
  'ADR-030 pkt 5: order_number podany w INSERT jest ignorowany (numer z triggera)');

delete from auth.users where id = '12a00000-0000-4000-8000-000000000104';
select is(
  (select format('%s|%s', coalesce(o.client_id::text, 'null'), o.order_number) from public.b2b_orders o
    where o.id = '12a00000-0000-4000-8000-000000000316'),
  'null|20261211_klientusuwany',
  'W-61 R5, R6: usunięcie konta klienta (client_id → null) nie zmienia numeru');

-- ---------------------------------------------------------------------------------------------
-- submit_b2b_order zwraca order_number (ADR-030 pkt 8); chwila now(), dzień polski z now().
-- ---------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"12a00000-0000-4000-8000-000000000101","role":"authenticated"}', true);
set local role authenticated;
select set_config('n12.wynik', public.submit_b2b_order(
  jsonb_build_array(jsonb_build_object('flavor_id', (select id from public.flavors where slug = 'smietanka'), 'quantity', 1)),
  'N12 RPC', null, '12a00000-0000-4000-8000-000000000399')::text, true);
select set_config('n12.wynik2', public.submit_b2b_order(
  jsonb_build_array(jsonb_build_object('flavor_id', (select id from public.flavors where slug = 'smietanka'), 'quantity', 1)),
  'N12 RPC', null, '12a00000-0000-4000-8000-000000000399')::text, true);
reset role;

select is(
  current_setting('n12.wynik')::jsonb ->> 'order_number',
  (select o.order_number from public.b2b_orders o where o.id = (current_setting('n12.wynik')::jsonb ->> 'order_id')::uuid),
  'ADR-030 pkt 8: submit_b2b_order zwraca order_number zapisanego zamówienia'
);
select ok(
  current_setting('n12.wynik')::jsonb ->> 'order_number'
    ~ ('^' || to_char((now() at time zone 'Europe/Warsaw')::date, 'YYYYMMDD') || '_kawiarniatychy(_[0-9]+)?$'),
  'W-61/K1: numer z RPC to dzień polski złożenia i nazwa punktu klienta'
);
select is(
  array[current_setting('n12.wynik2')::jsonb ->> 'order_id', current_setting('n12.wynik2')::jsonb ->> 'order_number',
        current_setting('n12.wynik2')::jsonb ->> 'idempotent'],
  array[current_setting('n12.wynik')::jsonb ->> 'order_id', current_setting('n12.wynik')::jsonb ->> 'order_number', 'true'],
  'W-61/K8: ponowienie z tym samym _client_request_id → to samo zamówienie, ten sam order_number, idempotent: true'
);

-- ---------------------------------------------------------------------------------------------
-- K10: załadunek zapisuje notatkę ruchu z numerem zamówienia (logistyka).
-- N16, ADR-039 pkt 2 (issue #220): „Załaduj” tylko z kierowcą przez zaladuj_z_kierowca (kierowca …06,
-- Auto Testowe 1), pozycje z zamówienia, partie z mroźni od najstarszej; stare zaladuj_zamowienie_b2b
-- odmawia. Do N16: zaladuj_zamowienie_b2b na auto logistyka b0…06 i ruch partii 210.
-- ---------------------------------------------------------------------------------------------
insert into public.b2b_order_items (order_id, flavor_id, quantity, price)
select '12a00000-0000-4000-8000-000000000301', f.id, 2, 0 from public.flavors f where f.slug = 'smietanka';
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$select public.zaladuj_z_kierowca('b2b', '12a00000-0000-4000-8000-000000000301'::uuid,
      'a0000000-0000-4000-8000-000000000006'::uuid)$$,
  'W-61/K10: logistyka ładuje zamówienie 20261208_kawiarniatychy (N16: z kierowcą)'
);
reset role;
select is(
  (select format('%s|%s|%s', m.type, sum(m.quantity), m.notes)
     from public.inventory_moves m where m.notes like 'Załadunek B2B 20261208_kawiarniatychy%'
     group by m.type, m.notes),
  'dispatch|2|Załadunek B2B 20261208_kawiarniatychy',
  'W-61/K10: ruch dispatch 2 szt. z notatką „Załadunek B2B 20261208_kawiarniatychy”'
);
select is(pg_temp.numer('301'), '20261208_kawiarniatychy', 'W-61/K7: zmiana statusu przy załadunku nie zmienia numeru');

-- ---------------------------------------------------------------------------------------------
-- K7: numer stały (R5).
-- ---------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
select lives_ok(
  $$update public.b2b_orders set delivery_date = date '2026-12-20' where id = '12a00000-0000-4000-8000-000000000303'$$,
  'W-61/K7: administrator zmienia datę dostawy');
select lives_ok(
  $$update public.b2b_orders set status = 'accepted' where id = '12a00000-0000-4000-8000-000000000303'$$,
  'W-61/K7: administrator zmienia status');
select lives_ok(
  format($$select public.zamien_pozycje_zamowienia_b2b('12a00000-0000-4000-8000-000000000303'::uuid,
      jsonb_build_array(jsonb_build_object('flavorId', %L, 'quantity', 2, 'price', 10)))$$,
    (select id from public.flavors where slug = 'smietanka')),
  'W-61/K7: administrator zamienia pozycje przez zamien_pozycje_zamowienia_b2b');
select lives_ok(
  $$update public.b2b_orders set archived_at = now(), archived_by = 'a0000000-0000-4000-8000-000000000001',
      archive_reason = 'N12 K7' where id = '12a00000-0000-4000-8000-000000000302'$$,
  'W-61/K7: administrator archiwizuje zamówienie');
select throws_ok(
  $$update public.b2b_orders set order_number = '20261208_innynumer' where id = '12a00000-0000-4000-8000-000000000303'$$,
  'P0001', 'ORDER_NUMBER_IMMUTABLE',
  'W-61/K7: update order_number jako authenticated (administrator) → ORDER_NUMBER_IMMUTABLE');
reset role;

select set_config('request.jwt.claims', '{"sub":"12a00000-0000-4000-8000-000000000101","role":"authenticated"}', true);
set local role authenticated;
select throws_ok(
  $$update public.b2b_orders set order_number = '20261211_innynumer' where id = '12a00000-0000-4000-8000-000000000315'$$,
  'P0001', 'ORDER_NUMBER_IMMUTABLE',
  'W-61/K7: update order_number jako authenticated (klient, własne zamówienie submitted) → ORDER_NUMBER_IMMUTABLE');
reset role;

set local role service_role;
select throws_ok(
  $$update public.b2b_orders set order_number = '20261208_innynumer' where id = '12a00000-0000-4000-8000-000000000303'$$,
  'P0001', 'ORDER_NUMBER_IMMUTABLE',
  'W-61/K7: update order_number jako service_role → ORDER_NUMBER_IMMUTABLE');
reset role;
select throws_ok(
  $$update public.b2b_orders set order_number = null where id = '12a00000-0000-4000-8000-000000000303'$$,
  'P0001', 'ORDER_NUMBER_IMMUTABLE',
  'W-61/K7: update order_number jako właściciel tabeli → ORDER_NUMBER_IMMUTABLE');

update public.pos_locations set name = 'Kawiarnia Tychy Nowa Nazwa' where id = '12a00000-0000-4000-8000-000000000201';

select is(
  array[pg_temp.numer('301'), pg_temp.numer('302'), pg_temp.numer('303'), pg_temp.numer('311')],
  array['20261208_kawiarniatychy', '20261208_kawiarniatychy_2', '20261208_kawiarniatychy_3', '20261210_kawiarniatychy'],
  'W-61/K7: zmiana nazwy punktu, daty dostawy, pozycji, statusu i archiwizacja nie zmieniają numerów'
);
select is(
  (select format('%s|%s|%s', o.status, o.delivery_date, o.archived_at is not null)
     from public.b2b_orders o where o.id = '12a00000-0000-4000-8000-000000000303'),
  'accepted|2026-12-20|f',
  'W-61/K7: zmiany zamówienia _3 zapisane (status, data dostawy)'
);
select is(
  (select count(*)::int from public.b2b_order_items i where i.order_id = '12a00000-0000-4000-8000-000000000303' and i.quantity = 2),
  1,
  'W-61/K7: pozycje zamówienia _3 zamienione'
);
insert into public.b2b_orders (id, client_id, notes, created_at) values
  ('12a00000-0000-4000-8000-000000000317', '12a00000-0000-4000-8000-000000000101', 'N12 po zmianie nazwy', '2026-12-12 09:00:00+01');
select is(pg_temp.numer('317'), '20261212_kawiarniatychynowanazwa',
  'W-61 R2: nowe zamówienie po zmianie nazwy punktu dostaje nową nazwę');

-- ---------------------------------------------------------------------------------------------
-- K6: stan po `supabase db reset` od zera z seedem (i z fiksturami tej transakcji).
-- ---------------------------------------------------------------------------------------------
select is((select count(*)::int from public.b2b_orders where order_number is null), 0,
  'W-61/K6: żadne zamówienie bez numeru');
select is((select count(*)::int - count(distinct order_number)::int from public.b2b_orders), 0,
  'W-61/K6: numery unikalne');
select is((select count(*)::int from public.b2b_orders where order_number !~ '^[0-9]{8}_[a-z0-9]{1,30}(_[0-9]+)?$'), 0,
  'W-61/K6: każdy numer w formacie z CHECK b2b_orders_order_number_format');
select is(
  (select count(*)::int from public.b2b_orders o
    where o.id::text like 'e0000000-%'
      and o.order_number ~ ('^' || to_char((o.created_at at time zone 'Europe/Warsaw')::date, 'YYYYMMDD') || '_kawiarniatestowa(_[0-9]+)?$')),
  8,
  'W-61/K6: 8 zamówień seeda ma numer z dnia złożenia i nazwy punktu „Kawiarnia Testowa”'
);
select is(
  (select count(*)::int from public.b2b_orders o where o.archived_at is not null and o.order_number is not null
      and o.id = '12a00000-0000-4000-8000-000000000302'),
  1,
  'W-61/K6: zamówienie zarchiwizowane ma numer'
);
select is(
  (select format('%s|%s', is_nullable, data_type) from information_schema.columns
    where table_schema = 'public' and table_name = 'b2b_orders' and column_name = 'order_number'),
  'NO|text',
  'W-61/K6: kolumna order_number text NOT NULL'
);

select * from finish();
rollback;
