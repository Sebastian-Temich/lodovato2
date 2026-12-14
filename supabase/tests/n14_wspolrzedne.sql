-- Współrzędne lokalizacji N14 (issue #190, T53; W-79/K6, ADR-035 pkt 1).
--
--   - Kolumny pos_locations.lat i lng: double precision, NULL dopuszczalne, bez wartości domyślnej.
--   - CHECK zakresu (lat od -90 do 90, lng od -180 do 180) i pary ((lat IS NULL) = (lng IS NULL)):
--     zapis poza zakresem albo tylko jednej współrzędnej kończy się błędem 23514.
--   - Istniejące lokalizacje (seed) mają lat i lng NULL i dalej działają (odczyt, UPDATE innych pól).
--   - Uprawnienia bez nowych polityk: UPDATE lat/lng przechodzi dla admin i ceo (is_admin_or_ceo), a dla
--     ról bez UPDATE pos_locations zmienia 0 wierszy; odczyt współrzędnych dla zalogowanych ról.
--
-- Tożsamości (seed T2): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05,
-- driver …06, pos_leader …07, b2b_client …08. Lokalizacje seeda: b0…01 (dry_storage), b0…02 i b0…03
-- (pos). Wszystko wycofane.
begin;
select plan(26);

-- Kolumny.
select has_column('public', 'pos_locations', 'lat', 'pos_locations ma kolumnę lat');
select has_column('public', 'pos_locations', 'lng', 'pos_locations ma kolumnę lng');
select col_type_is('public', 'pos_locations', 'lat', 'double precision', 'lat: double precision');
select col_type_is('public', 'pos_locations', 'lng', 'double precision', 'lng: double precision');
select col_is_null('public', 'pos_locations', 'lat', 'lat dopuszcza NULL (opcjonalna)');
select col_is_null('public', 'pos_locations', 'lng', 'lng dopuszcza NULL (opcjonalna)');
select col_hasnt_default('public', 'pos_locations', 'lat', 'lat bez wartości domyślnej');
select col_hasnt_default('public', 'pos_locations', 'lng', 'lng bez wartości domyślnej');

-- Istniejące lokalizacje: bez współrzędnych po migracji.
select is(
  (select count(*)::int from public.pos_locations where lat is not null or lng is not null),
  0,
  'W-79/K6: istniejące lokalizacje mają lat i lng NULL'
);

-- Ograniczenia (jako właściciel tabeli, bez RLS): zakres i para.
select throws_ok(
  $$update public.pos_locations set lat = 90.000001, lng = 21 where id = 'b0000000-0000-4000-8000-000000000002'$$,
  '23514', null, 'W-79/K6: lat powyżej 90 odrzucona (23514)');
select throws_ok(
  $$update public.pos_locations set lat = -90.5, lng = 21 where id = 'b0000000-0000-4000-8000-000000000002'$$,
  '23514', null, 'W-79/K6: lat poniżej -90 odrzucona (23514)');
select throws_ok(
  $$update public.pos_locations set lat = 52, lng = 180.000001 where id = 'b0000000-0000-4000-8000-000000000002'$$,
  '23514', null, 'W-79/K6: lng powyżej 180 odrzucona (23514)');
select throws_ok(
  $$update public.pos_locations set lat = 52, lng = -181 where id = 'b0000000-0000-4000-8000-000000000002'$$,
  '23514', null, 'W-79/K6: lng poniżej -180 odrzucona (23514)');
select throws_ok(
  $$update public.pos_locations set lat = 52.2297 where id = 'b0000000-0000-4000-8000-000000000002'$$,
  '23514', null, 'W-79/K6: sama lat bez lng odrzucona (23514)');
select throws_ok(
  $$update public.pos_locations set lng = 21.0122 where id = 'b0000000-0000-4000-8000-000000000002'$$,
  '23514', null, 'W-79/K6: sama lng bez lat odrzucona (23514)');
select throws_ok(
  $$insert into public.pos_locations (name, address, type, lat) values ('N14 bez pary', 'ul. Testowa 9', 'pos', 50)$$,
  '23514', null, 'W-79/K6: INSERT z samą lat odrzucony (23514)');
select lives_ok(
  $$update public.pos_locations set lat = -90, lng = 180 where id = 'b0000000-0000-4000-8000-000000000003'$$,
  'W-79/K6: wartości graniczne (-90, 180) przyjęte');
select lives_ok(
  $$update public.pos_locations set lat = null, lng = null where id = 'b0000000-0000-4000-8000-000000000003'$$,
  'W-79/K6: obie współrzędne NULL przyjęte (usunięcie pinezki)');
select lives_ok(
  $$update public.pos_locations set name = 'Punkt Testowy Rynek (N14)' where id = 'b0000000-0000-4000-8000-000000000002'$$,
  'W-79/K6: lokalizacja bez współrzędnych działa (UPDATE innego pola)');

-- Zapis lat/lng w sesji roli: liczba zmienionych wierszy (0 przy braku UPDATE w RLS) albo kod błędu.
create function pg_temp.zapis_wspolrzednych(_uid uuid, _lat double precision, _lng double precision)
returns text language plpgsql as $$
declare
  _n int;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', _uid, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin
    update public.pos_locations set lat = _lat, lng = _lng
    where id = 'b0000000-0000-4000-8000-000000000002';
    get diagnostics _n = row_count;
  exception when others then
    perform set_config('role', 'none', true);
    perform set_config('request.jwt.claims', '', true);
    return 'blad ' || sqlstate;
  end;
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  return _n::text;
end
$$;

-- Odczyt współrzędnych lokalizacji b0…02 w sesji roli.
create function pg_temp.odczyt_wspolrzednych(_uid uuid) returns text language plpgsql as $$
declare
  _wynik text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', _uid, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  select coalesce(format('%s,%s', lat, lng), 'brak wiersza') into _wynik
  from public.pos_locations where id = 'b0000000-0000-4000-8000-000000000002';
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  return coalesce(_wynik, 'brak wiersza');
end
$$;

-- Administrator i Prezes: zapis przechodzi (1 wiersz), wartość zapisana.
select is(pg_temp.zapis_wspolrzednych('a0000000-0000-4000-8000-000000000001', 52.2297, 21.0122), '1',
  'ADR-035: administrator zapisuje lat/lng lokalizacji (1 wiersz)');
select is(pg_temp.zapis_wspolrzednych('a0000000-0000-4000-8000-000000000002', 50.0614, 19.9366), '1',
  'ADR-035: Prezes zapisuje lat/lng lokalizacji (1 wiersz)');
select is(
  (select format('%s,%s', lat, lng) from public.pos_locations where id = 'b0000000-0000-4000-8000-000000000002'),
  '50.0614,19.9366',
  'ADR-035: zapisane współrzędne Prezesa są w lokalizacji');

-- Administrator: zapis poza zakresem przez API też odrzucony (23514).
select is(pg_temp.zapis_wspolrzednych('a0000000-0000-4000-8000-000000000001', 91, 21), 'blad 23514',
  'W-79/K6: zapis administratora z lat poza zakresem odrzucony (23514)');

-- Role bez UPDATE pos_locations: 0 wierszy, współrzędne bez zmian.
select is(
  (select array_agg(format('%s:%s', r.rola, pg_temp.zapis_wspolrzednych(r.uid, 54.352, 18.6466)) order by r.nr)
   from (values
     (1, 'warehouse', 'a0000000-0000-4000-8000-000000000004'::uuid),
     (2, 'logistics', 'a0000000-0000-4000-8000-000000000005'::uuid),
     (3, 'driver', 'a0000000-0000-4000-8000-000000000006'::uuid),
     (4, 'pos_leader', 'a0000000-0000-4000-8000-000000000007'::uuid),
     (5, 'b2b_client', 'a0000000-0000-4000-8000-000000000008'::uuid),
     (6, 'production_manager', 'a0000000-0000-4000-8000-000000000003'::uuid)) r(nr, rola, uid)),
  array['warehouse:0', 'logistics:0', 'driver:0', 'pos_leader:0', 'b2b_client:0', 'production_manager:0'],
  'ADR-035: role bez UPDATE pos_locations zmieniają 0 wierszy lat/lng (warehouse, logistics, driver, pos_leader, b2b_client, production_manager)'
);
select is(
  (select format('%s,%s', lat, lng) from public.pos_locations where id = 'b0000000-0000-4000-8000-000000000002'),
  '50.0614,19.9366',
  'ADR-035: po próbach ról bez UPDATE współrzędne bez zmian');

-- Odczyt współrzędnych dla zalogowanych ról (polityka SELECT bez zmian).
select is(
  (select array_agg(format('%s:%s', r.rola, pg_temp.odczyt_wspolrzednych(r.uid)) order by r.nr)
   from (values
     (1, 'admin', 'a0000000-0000-4000-8000-000000000001'::uuid),
     (2, 'ceo', 'a0000000-0000-4000-8000-000000000002'::uuid),
     (3, 'production_manager', 'a0000000-0000-4000-8000-000000000003'::uuid),
     (4, 'warehouse', 'a0000000-0000-4000-8000-000000000004'::uuid),
     (5, 'logistics', 'a0000000-0000-4000-8000-000000000005'::uuid),
     (6, 'driver', 'a0000000-0000-4000-8000-000000000006'::uuid),
     (7, 'pos_leader', 'a0000000-0000-4000-8000-000000000007'::uuid),
     (8, 'b2b_client', 'a0000000-0000-4000-8000-000000000008'::uuid)) r(nr, rola, uid)),
  array['admin:50.0614,19.9366', 'ceo:50.0614,19.9366', 'production_manager:50.0614,19.9366',
        'warehouse:50.0614,19.9366', 'logistics:50.0614,19.9366', 'driver:50.0614,19.9366',
        'pos_leader:50.0614,19.9366', 'b2b_client:50.0614,19.9366'],
  'ADR-035: zalogowane role czytają lat/lng lokalizacji (przypadek na rolę)'
);

select * from finish();
rollback;
