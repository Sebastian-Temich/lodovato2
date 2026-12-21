-- Porządki bazy N13 (issue #150, T51; W-77 grupa 5).
--
--   - Polityki SELECT profiles: po scaleniu („Users can view own profile” i „Operational roles can view
--     profiles” w jedną politykę, bez zdublowanej „Admins can view all profiles”, którą pokrywa polityka
--     ALL „Admins can manage all profiles”) każda z 8 ról i konto bez roli widzi te same profile co
--     przed migracją: admin, ceo, warehouse, logistics i driver wszystkie, pozostali tylko własny.
--     Test przechodzi na bazie przed migracją i po niej (zachowanie bez zmian).
--   - Indeksy: delivery_items(delivery_point_id) i indeksy pod zapytania N10 (backlog, review PR #96):
--     dry_stock_reports(location_id, created_at), dry_stock_report_items(report_id),
--     b2b_orders(client_id, created_at), b2b_order_items(flavor_id).
--
-- Tożsamości (seed T2): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05,
-- driver …06, pos_leader …07, b2b_client …08, bez_roli …09. Wszystko wycofane.
begin;
select plan(11);

-- Widoczność profili dla tożsamości: 'wszystkie' (liczba widocznych = liczba wszystkich profili),
-- 'wlasny' (widoczny dokładnie jeden profil i jest to profil tożsamości) albo opis odchylenia.
create function pg_temp.widocznosc(_uid uuid) returns text language plpgsql as $$
declare
  _wszystkie int;
  _widoczne int;
  _wlasny boolean;
begin
  select count(*)::int into _wszystkie from public.profiles;
  perform set_config('request.jwt.claims', json_build_object('sub', _uid, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*)::int, coalesce(bool_or(user_id = _uid), false) into _widoczne, _wlasny from public.profiles;
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  if _widoczne = _wszystkie and _wlasny then
    return 'wszystkie';
  elsif _widoczne = 1 and _wlasny then
    return 'wlasny';
  end if;
  return format('widoczne %s z %s, wlasny %s', _widoczne, _wszystkie, _wlasny);
end
$$;

-- Fikstura: drugi profil spoza seeda, żeby „wszystkie” i „wlasny” różniły się na pewno.
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000001501', 'authenticated', 'authenticated',
        'n13-porzadki@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fikstura porządków"}', now(), now());

select is(
  (select array_agg(format('%s:%s', r.rola, pg_temp.widocznosc(r.uid)) order by r.nr)
   from (values
     (1, 'admin', 'a0000000-0000-4000-8000-000000000001'::uuid),
     (2, 'ceo', 'a0000000-0000-4000-8000-000000000002'::uuid),
     (3, 'production_manager', 'a0000000-0000-4000-8000-000000000003'::uuid),
     (4, 'warehouse', 'a0000000-0000-4000-8000-000000000004'::uuid),
     (5, 'logistics', 'a0000000-0000-4000-8000-000000000005'::uuid),
     (6, 'driver', 'a0000000-0000-4000-8000-000000000006'::uuid),
     (7, 'pos_leader', 'a0000000-0000-4000-8000-000000000007'::uuid),
     (8, 'b2b_client', 'a0000000-0000-4000-8000-000000000008'::uuid),
     (9, 'bez_roli', 'a0000000-0000-4000-8000-000000000009'::uuid)) r(nr, rola, uid)),
  array['admin:wszystkie', 'ceo:wszystkie', 'production_manager:wlasny', 'warehouse:wszystkie',
        'logistics:wszystkie', 'driver:wszystkie', 'pos_leader:wlasny', 'b2b_client:wlasny', 'bez_roli:wlasny'],
  'profiles SELECT: 8 ról i konto bez roli widzą te same profile co przed scaleniem polityk (W-77 grupa 5)'
);

select is(
  (select count(*)::int from pg_policies
   where schemaname = 'public' and tablename = 'profiles' and cmd = 'SELECT'),
  1,
  'profiles: jedna polityka SELECT (scalona), odczyt administratora z polityki ALL'
);

select is(
  (select array_agg(policyname::text || '|' || cmd order by policyname) from pg_policies
   where schemaname = 'public' and tablename = 'profiles'),
  array['Admins can manage all profiles|ALL',
        -- N18, ADR-043 pkt 2 (issue #260): polityka restrykcyjna na każdej tabeli public.
        'Blokada sesji (N18)|ALL',
        'Users can update own profile|UPDATE',
        'Users read own profile, operational roles read all (N13)|SELECT'],
  'profiles: polityki po porządkach N13 (bez zdublowanej „Admins can view all profiles”)'
);

-- Indeks o podanych kolumnach wiodących (kolejność ma znaczenie) na tabeli public.
create function pg_temp.ma_indeks(_tabela text, _kolumny text[]) returns boolean language sql stable as $$
  select exists (
    select 1 from pg_index i
    where i.indrelid = ('public.' || _tabela)::regclass
      and (select array_agg(a.attname::text order by k.n)
           from unnest(i.indkey::int2[]) with ordinality k(attnum, n)
           join pg_attribute a on a.attrelid = i.indrelid and a.attnum = k.attnum
           where k.n <= array_length(_kolumny, 1)) = _kolumny)
$$;

select ok(pg_temp.ma_indeks('delivery_items', array['delivery_point_id']),
  'indeks delivery_items(delivery_point_id) (klucz obcy, zapytania punktu trasy)');
select ok(pg_temp.ma_indeks('dry_stock_reports', array['location_id', 'created_at']),
  'indeks dry_stock_reports(location_id, created_at) (N10, najnowszy raport suchych punktu)');
select ok(pg_temp.ma_indeks('dry_stock_report_items', array['report_id']),
  'indeks dry_stock_report_items(report_id) (N10, pozycje raportu)');
select ok(pg_temp.ma_indeks('b2b_orders', array['client_id', 'created_at']),
  'indeks b2b_orders(client_id, created_at) (N10, limit alokacji klienta)');
select ok(pg_temp.ma_indeks('b2b_order_items', array['flavor_id']),
  'indeks b2b_order_items(flavor_id) (N10, pozycje smaku)');

-- Kontrola metody: ma_indeks rozróżnia kolejność i brak kolumny.
select ok(pg_temp.ma_indeks('inventory_moves', array['batch_id']),
  'kontrola: ma_indeks widzi istniejący indeks inventory_moves(batch_id)');
select ok(not pg_temp.ma_indeks('b2b_orders', array['created_at', 'client_id']),
  'kontrola: ma_indeks odrzuca odwrotną kolejność kolumn');
select ok(not pg_temp.ma_indeks('delivery_items', array['quantity']),
  'kontrola: ma_indeks odrzuca kolumnę bez indeksu');

select * from finish();
rollback;
