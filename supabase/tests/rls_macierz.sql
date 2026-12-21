-- Macierz RLS (issue #10, T3; Z-05, scenariusz O-4, ADR-003 pkt 2).
--
-- Dla każdej z 35 tabel public i każdej z 10 tożsamości (8 ról app_role z seeda T2, zalogowany bez
-- roli, anon) cztery operacje: SELECT, INSERT, UPDATE i DELETE. Wynik „tak” znaczy, że operacja
-- objęła co najmniej jeden wiersz (SELECT widzi wiersze, INSERT wstawił, UPDATE i DELETE zmieniły
-- wiersz), „nie” znaczy brak wierszy albo odmowę RLS (42501). Każda próba działa w podtransakcji
-- i jest wycofywana, więc próby są od siebie niezależne.
--
-- Kolumna `dostep` to stan obecny polityk. Komórki z luką z analizy (raport.md, „Lovable i
-- Supabase”) mają w tabeli `luki` zachowanie oczekiwane i są w bloku todo z numerem B-1NN
-- (ADR-003 pkt 1): oczekiwana porażka nie czerwieni CI, a naprawa daje „unexpected TODO pass”.
-- Opisy B-1NN: docs/07-realizacja/T-10.md.
--
-- N2 (issue #37, ADR-007, ADR-009): `dostep` opisuje stan po migracji
-- *_n2_dane_dla_kont_bez_roli.sql: SELECT 11 tabel z W-04 bez `bez_roli` (komórki 8 ról bez
-- zmian), SELECT alerts tylko {admin,ceo}, INSERT b2b_orders tylko {admin,ceo,b2b_client}; wpisy
-- B-101, B-108, B-110 i B-113 zniknęły z tabeli `luki` (zwykłe asercje regresji, W-08).
--
-- N3 (issue #43, ADR-010): `dostep` opisuje stan po migracji *_n3_polityki_zapisu.sql: INSERT
-- inventory_moves bez b2b_client, INSERT b2b_order_items {admin,ceo}, INSERT b2b_reservations
-- {admin,ceo,logistics}, INSERT pos_daily_reports i pos_shortage_reports {admin,ceo,pos_leader} (dla
-- punktu kierownika z testu); wpisy B-102 i B-109 zniknęły z tabeli `luki`. UPDATE bez zmiany
-- wartości (`set name = name`) strażnicy przepuszczają, więc komórki UPDATE odbiorców i klienta
-- zostają „tak” (ograniczenia kolumn: B-105 i B-106 w rls_luki.sql).
--
-- N4 (issue #49, ADR-013 pkt 3, W-20/K3, W-21/K4): 29 polityk `to public` ma rolę `authenticated`, a
-- funkcje ról nie mają EXECUTE dla anon. Komórki 9 tożsamości zalogowanych bez zmian; anon „nie” we
-- wszystkich komórkach i żadna próba anon nie kończy się błędem „permission denied for function”
-- (anon nie ma polityk tych tabel, więc funkcje ról nie są wołane).
--
-- N5 (issue #55, ADR-016 pkt 6, W-27/K3): `dostep` dochodzi tylko w komórkach z kart W-22..W-25:
-- logistics SELECT b2b_orders i b2b_order_items, UPDATE b2b_orders, INSERT transfer_orders,
-- transfer_order_items, delivery_points, delivery_items i alerts; driver SELECT i UPDATE b2b_orders
-- (seed: zamówienie e…04 w zleceniu 91…01 z punktem 92…01 kierowcy …06). Sondy INSERT dostosowane do
-- warunków polityk N5: transfer_orders z created_by = auth.uid(), delivery_points w zleceniu 91…01
-- (założonym przez logistyka …05) dla kierowcy …06, alerts z typem warning (zamiast info). Na bazie bez
-- migracji N5 nowe sondy dają te same komórki co stare (raport T-55), więc komórki pozostałych
-- tożsamości są takie jak na origin/main; anon „nie” wszędzie.
--
-- N6 (issue #61, ADR-020 pkt 2 i 7, W-30, W-33/K3): sondy UPDATE pos_requests i b2b_orders zapisują ten
-- sam stan (`set status = status`) wiersza z fikstury N6 powiązanego z dostawą delivered do lokalizacji
-- tożsamości (zapotrzebowanie …37 Rynku, zamówienie …38 klienta …08 w trasie; kierowca punktów …06).
-- `dostep` dochodzi w komórce UPDATE pos_requests × pos_leader (polityka „POS leaders close delivered
-- requests (N6)”); UPDATE b2b_orders × b2b_client zostaje „tak” (polityka „B2B clients close delivered
-- orders (N6)”; przed N6 „tak” dawały złożone zamówienia, z nową sondą na bazie bez N6 jest „nie”). Na
-- bazie bez migracji N6 nowe sondy dają pozostałym tożsamościom te same komórki co stare (raport T-61);
-- anon „nie” wszędzie.
--
-- N12, ADR-031 (issue #118, T34): dwie nowe tabele uprawnienia_widokow i uprawnienia_widokow_historia
-- (35 tabel). SELECT matrycy: admin i 7 ról (wiersze własnej roli); SELECT historii tylko admin (wpis z
-- fikstury); INSERT, UPDATE i DELETE obu tabel „nie” dla każdej tożsamości (brak grantów, 42501).
-- Komórki pozostałych tabel bez zmian.
--
-- N13, ADR-034 pkt 4–6 (issue #143, T42; W-78/K4): dwie komórki zmienione celowo. UPDATE b2b_orders ×
-- warehouse z „tak” na „nie” (polityka „Warehouse can update order status” usunięta, W-78 R3). INSERT
-- inventory_moves × pos_leader z „tak” na „nie”: sonda zapisuje ruch do Mroźni, a kierownik zapisuje tylko
-- ruchy z udziałem swojego punktu (W-78 R1). Nowe przypadki pos_leader pod macierzą: ruch do swojego
-- punktu (tak), między dwoma cudzymi punktami (nie) i do swojego punktu bez roli pos_leader (nie, W-78
-- R2). Komórki admin i ceo × delivery_points UPDATE bez zmian (archiwizacja przez RPC, ADR-034 pkt 1;
-- testy w n13_uprawnienia.sql).
--
-- N16, ADR-040 pkt 2 (issue #223, T66; W-86/K5): kierowca ma uprawnienia logistyka. 18 komórek driver z
-- „nie” na „tak”: INSERT alerts; SELECT b2b_order_items; SELECT, INSERT, UPDATE i DELETE b2b_reservations;
-- SELECT dry_stock_reports, dry_stock_report_items, pos_inventories, pos_inventory_items,
-- pos_inventory_dry_items, pos_shortage_results, pos_request_shortage_items; SELECT i INSERT
-- pos_request_items; SELECT i UPDATE pos_requests; INSERT transfer_orders. INSERT delivery_points,
-- delivery_items i transfer_order_items zostają „nie”: sondy piszą do zlecenia 91…01 logistyka …05, a
-- polityki N5 wymagają zlecenia wołającego. Komórki innych tożsamości bez zmian.
--
-- Tożsamości (seed T2): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05
-- (lider „Auto Testowe 2”, kierowca DP3), driver …06 (lider „Auto Testowe 1”), pos_leader …07
-- (lider „Punkt Testowy Rynek”), b2b_client …08 (lider „Kawiarnia Testowa”), bez_roli …09.
begin;
-- N17 (issue #242, ADR-041 pkt 2, 5): seed daje kontu …02 rolę admin; test sprawdza zachowanie bazy dla
-- wartości ceo (zostaje do kontrakcji), więc w tej transakcji konto …02 ma ceo (zapis jako postgres).
update public.user_roles set role = 'ceo' where user_id = 'a0000000-0000-4000-8000-000000000002';

-- ---------------------------------------------------------------------------------------------
-- Fikstury testu (tylko w tej transakcji): wiersze do usunięcia bez zależności oraz wiersze w
-- tabelach pustych w seedzie. Prefiks UUID 7e570000-….
-- ---------------------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000000030', 'authenticated', 'authenticated',
   'rls-fiksura-a@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fiksura A"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000000031', 'authenticated', 'authenticated',
   'rls-fiksura-b@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fiksura B"}', now(), now());
-- Konto B bez profilu: cel próby INSERT do profiles.
delete from public.profiles where user_id = '7e570000-0000-4000-8000-000000000031';

insert into public.flavors (id, slug, name) values
  ('7e570000-0000-4000-8000-000000000035', 'rls-smak', 'Smak testu RLS'),
  ('7e570000-0000-4000-8000-000000000011', 'rls-smak-usun', 'Smak testu RLS do usunięcia');
insert into public.production_batches (id, batch_number, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-000000000036', 'LOD-RLS-0002', '7e570000-0000-4000-8000-000000000035', 10),
  ('7e570000-0000-4000-8000-000000000029', 'LOD-RLS-0001', '7e570000-0000-4000-8000-000000000035', 1);

insert into public.alerts (type, message, location) values ('info', 'rls-fiksura', 'Test');
insert into public.b2b_allocations (id, client_id, flavor_id, max_quantity) values
  ('7e570000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000008', '7e570000-0000-4000-8000-000000000035', 1);
insert into public.b2b_order_items (id, order_id, flavor_id, quantity, price) values
  ('7e570000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000035', 1, 0);
insert into public.b2b_orders (id, client_id, status) values
  ('7e570000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000008', 'submitted');
insert into public.b2b_reservations (id, order_id, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000035', 1);
insert into public.delivery_items (id, delivery_point_id, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-000000000006', '92000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000035', 1);
insert into public.delivery_points (id, driver_id, location_id, name, address) values
  ('7e570000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'Fiksura RLS', 'ul. Testowa 2, 00-001 Testowo');
insert into public.dry_products (id, name) values ('7e570000-0000-4000-8000-000000000008', 'Fiksura RLS');
insert into public.dry_stock_report_items (id, report_id, product_id, current_qty, optimal_qty) values
  ('7e570000-0000-4000-8000-000000000009', 'c1000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 1, 1);
insert into public.dry_stock_reports (id, location_id, created_by) values
  ('7e570000-0000-4000-8000-000000000010', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007');
insert into public.ice_classics (id, flavor_id, classic_type) values
  ('7e570000-0000-4000-8000-000000000012', '7e570000-0000-4000-8000-000000000035', 'cream');
insert into public.inventory_moves (id, batch_id, to_location, quantity, type, created_by) values
  ('7e570000-0000-4000-8000-000000000013', '7e570000-0000-4000-8000-000000000036', '4e26573c-b007-4136-aea4-c2ba110dcda2', 10, 'production', 'a0000000-0000-4000-8000-000000000003');
insert into public.location_stocks (id, location_id, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-000000000014', '4e26573c-b007-4136-aea4-c2ba110dcda2', '7e570000-0000-4000-8000-000000000035', 5);
insert into public.point_employees (id, location_id, name, pin_hash) values
  ('7e570000-0000-4000-8000-000000000015', 'b0000000-0000-4000-8000-000000000002', 'Fiksura RLS', 'x');
insert into public.pos_classic_optimal_levels (id, pos_id, classic_type, optimal_qty) values
  ('7e570000-0000-4000-8000-000000000016', 'b0000000-0000-4000-8000-000000000003', 'cream', 1);
insert into public.pos_daily_reports (id, location_id, reported_by, report_date) values
  ('7e570000-0000-4000-8000-000000000017', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', current_date - 1);
insert into public.pos_dry_optimal_levels (id, pos_id, dry_product_id, optimal_qty) values
  ('7e570000-0000-4000-8000-000000000018', 'b0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001', 1);
insert into public.pos_ice_optimal_levels (id, pos_id, category, optimal_qty) values
  ('7e570000-0000-4000-8000-000000000019', 'b0000000-0000-4000-8000-000000000003', 'Klasyczne', 1);
insert into public.pos_inventories (id, location_id, created_by) values
  ('7e570000-0000-4000-8000-000000000020', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007');
insert into public.pos_inventory_dry_items (id, inventory_id, dry_product_id, quantity) values
  ('7e570000-0000-4000-8000-000000000021', 'f1000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 1);
insert into public.pos_inventory_items (id, inventory_id, flavor_id) values
  ('7e570000-0000-4000-8000-000000000022', 'f1000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000035');
insert into public.pos_locations (id, name, address, type) values
  ('7e570000-0000-4000-8000-000000000023', 'Fiksura RLS', 'ul. Testowa 9, 00-001 Testowo', 'pos');
insert into public.pos_request_items (id, request_id, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-000000000024', 'f0000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000035', 1);
insert into public.pos_request_shortage_items (id, request_id, shortage_type, reference_key, quantity) values
  ('7e570000-0000-4000-8000-000000000025', 'f0000000-0000-4000-8000-000000000001', 'dry', 'rls', 1);
insert into public.pos_requests (id, location_id, created_by, status) values
  ('7e570000-0000-4000-8000-000000000026', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'submitted');
insert into public.pos_shortage_reports (id, location_id, flavor_id, system_quantity, actual_quantity, reported_by) values
  ('7e570000-0000-4000-8000-000000000027', 'b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000035', 1, 1, 'a0000000-0000-4000-8000-000000000007');
insert into public.pos_shortage_results (id, inventory_id, shortage_type, reference_key) values
  ('7e570000-0000-4000-8000-000000000028', 'f1000000-0000-4000-8000-000000000001', 'dry', 'rls');
insert into public.transfer_order_items (id, transfer_order_id, batch_id, flavor_name, quantity) values
  ('7e570000-0000-4000-8000-000000000032', '91000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000036', 'Fiksura RLS', 1);
insert into public.transfer_orders (id, recipient_type, recipient_name, created_by) values
  ('7e570000-0000-4000-8000-000000000033', 'pos', 'Fiksura RLS', 'a0000000-0000-4000-8000-000000000004');
insert into public.user_roles (id, user_id, role) values
  ('7e570000-0000-4000-8000-000000000034', '7e570000-0000-4000-8000-000000000030', 'driver');

-- N6 (ADR-020 pkt 7): wiersze powiązane z dostawą do sond UPDATE pos_requests i b2b_orders.
-- Zapotrzebowanie Rynku (kierownik …07) i zamówienie klienta …08 w trasie, każde w zleceniu z order_id i
-- z punktem trasy delivered kierowcy …06 do lokalizacji odbiorcy (Rynek, Kawiarnia).
insert into public.pos_requests (id, location_id, created_by, status) values
  ('7e570000-0000-4000-8000-000000000037', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route');
insert into public.b2b_orders (id, client_id, status) values
  ('7e570000-0000-4000-8000-000000000038', 'a0000000-0000-4000-8000-000000000008', 'in_route');
insert into public.transfer_orders (id, recipient_type, recipient_id, recipient_name, created_by, order_id) values
  ('7e570000-0000-4000-8000-000000000039', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Fiksura RLS', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000037'),
  ('7e570000-0000-4000-8000-000000000040', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Fiksura RLS', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000038');
insert into public.delivery_points (id, driver_id, location_id, transfer_order_id, name, address, status, delivered_at) values
  ('7e570000-0000-4000-8000-000000000041', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000039', 'Fiksura RLS', 'ul. Testowa 2, 00-001 Testowo', 'delivered', now()),
  ('7e570000-0000-4000-8000-000000000042', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000040', 'Fiksura RLS', 'ul. Testowa 4, 00-001 Testowo', 'delivered', now());

-- N12, ADR-031: wpis historii uprawnień do sondy SELECT (historia po migracji jest pusta).
insert into public.uprawnienia_widokow_historia (kto, widok, rola, stara, nowa) values
  ('a0000000-0000-4000-8000-000000000001', 'magazyn.straty', 'warehouse', true, false);

-- ---------------------------------------------------------------------------------------------
-- Pomocnicze: próba operacji jako tożsamość (rola Postgres + request.jwt.claims, jak PostgREST).
-- ---------------------------------------------------------------------------------------------
create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'admin' then 'a0000000-0000-4000-8000-000000000001'
    when 'ceo' then 'a0000000-0000-4000-8000-000000000002'
    when 'production_manager' then 'a0000000-0000-4000-8000-000000000003'
    when 'warehouse' then 'a0000000-0000-4000-8000-000000000004'
    when 'logistics' then 'a0000000-0000-4000-8000-000000000005'
    when 'driver' then 'a0000000-0000-4000-8000-000000000006'
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
    when 'b2b_client' then 'a0000000-0000-4000-8000-000000000008'
    when 'bez_roli' then 'a0000000-0000-4000-8000-000000000009'
  end)::uuid
$$;

-- Wynik: 'ok:N' (N wierszy) albo 'blad:SQLSTATE:komunikat'. Zmiany są zawsze wycofane.
create function pg_temp.proba(_kto text, _sql text, _select boolean default false) returns text
language plpgsql as $$
declare
  _n bigint;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    if _kto = 'anon' then
      perform set_config('request.jwt.claims', '{"role":"anon"}', true);
      perform set_config('role', 'anon', true);
    else
      perform set_config('request.jwt.claims',
        json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
      perform set_config('role', 'authenticated', true);
    end if;
    if _select then
      execute format('select count(*) from (%s) q', _sql) into _n;
    else
      execute _sql;
      get diagnostics _n = row_count;
    end if;
    raise exception using errcode = 'PT001', message = 'proba-koniec', detail = _n::text;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return 'ok:' || _szczegoly;
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- 'tak' (operacja objęła wiersz), 'nie' (0 wierszy albo odmowa RLS 42501), inaczej surowy błąd.
create function pg_temp.dostep(_kto text, _sql text, _select boolean default false) returns text
language sql as $$
  select case
    when w like 'ok:%' then case when split_part(w, ':', 2)::bigint > 0 then 'tak' else 'nie' end
    when w like 'blad:42501:%' then 'nie'
    else w
  end
  from (select pg_temp.proba(_kto, _sql, _select) as w) x
$$;

create temp table role_testowe (lp int, rola text);
insert into role_testowe values
  (1, 'admin'), (2, 'ceo'), (3, 'production_manager'), (4, 'warehouse'), (5, 'logistics'),
  (6, 'driver'), (7, 'pos_leader'), (8, 'b2b_client'), (9, 'bez_roli'), (10, 'anon');

-- ---------------------------------------------------------------------------------------------
-- Macierz: tabela, operacja, zapytanie, role z dostępem w stanie obecnym.
-- ---------------------------------------------------------------------------------------------
create temp table macierz (lp serial, tabela text, operacja text, zapytanie text, dostep text[]);
insert into macierz (tabela, operacja, zapytanie, dostep) values
  -- alerts
  ('alerts', 'SELECT', $q$select 1 from public.alerts$q$, '{admin,ceo}'),
  -- N5 (W-25): sonda z typem warning (alert dojrzewania logistyki).
  ('alerts', 'INSERT', $q$insert into public.alerts (type, message, location) values ('warning', 'rls-proba', 'Test')$q$, '{admin,ceo,logistics,driver}'),
  ('alerts', 'UPDATE', $q$update public.alerts set is_resolved = is_resolved$q$, '{admin,ceo}'),
  ('alerts', 'DELETE', $q$delete from public.alerts where message = 'rls-fiksura'$q$, '{admin,ceo}'),
  -- b2b_allocations
  ('b2b_allocations', 'SELECT', $q$select 1 from public.b2b_allocations$q$, '{admin,ceo,b2b_client}'),
  ('b2b_allocations', 'INSERT', $q$insert into public.b2b_allocations (client_id, flavor_id, max_quantity) values ('a0000000-0000-4000-8000-000000000008', '7e570000-0000-4000-8000-000000000035', 2)$q$, '{admin,ceo}'),
  ('b2b_allocations', 'UPDATE', $q$update public.b2b_allocations set max_quantity = max_quantity$q$, '{admin,ceo}'),
  ('b2b_allocations', 'DELETE', $q$delete from public.b2b_allocations where id = '7e570000-0000-4000-8000-000000000002'$q$, '{admin,ceo}'),
  -- b2b_order_items
  ('b2b_order_items', 'SELECT', $q$select 1 from public.b2b_order_items$q$, '{admin,ceo,warehouse,logistics,driver,b2b_client}'),
  ('b2b_order_items', 'INSERT', $q$insert into public.b2b_order_items (order_id, flavor_id, quantity, price) values ('e0000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000035', 1, 0)$q$, '{admin,ceo}'),
  ('b2b_order_items', 'UPDATE', $q$update public.b2b_order_items set quantity = quantity$q$, '{admin,ceo}'),
  ('b2b_order_items', 'DELETE', $q$delete from public.b2b_order_items where id = '7e570000-0000-4000-8000-000000000003'$q$, '{admin,ceo}'),
  -- b2b_orders
  ('b2b_orders', 'SELECT', $q$select 1 from public.b2b_orders$q$, '{admin,ceo,warehouse,logistics,driver,b2b_client}'),
  ('b2b_orders', 'INSERT', $q$insert into public.b2b_orders (client_id, status) values (auth.uid(), 'submitted')$q$,
    '{admin,ceo,b2b_client}'),
  -- N13, ADR-034 pkt 5 (W-78/K3): bez warehouse (do N13: {admin,ceo,warehouse,logistics,driver,b2b_client}).
  ('b2b_orders', 'UPDATE', $q$update public.b2b_orders set status = status where id = '7e570000-0000-4000-8000-000000000038'$q$, '{admin,ceo,logistics,driver,b2b_client}'),
  ('b2b_orders', 'DELETE', $q$delete from public.b2b_orders where id = '7e570000-0000-4000-8000-000000000004'$q$, '{admin,ceo}'),
  -- b2b_reservations
  ('b2b_reservations', 'SELECT', $q$select 1 from public.b2b_reservations$q$, '{admin,ceo,logistics,driver,b2b_client}'),
  ('b2b_reservations', 'INSERT', $q$insert into public.b2b_reservations (order_id, flavor_id, quantity) values ('e0000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000035', 1)$q$, '{admin,ceo,logistics,driver}'),
  ('b2b_reservations', 'UPDATE', $q$update public.b2b_reservations set quantity = quantity$q$, '{admin,ceo,logistics,driver,b2b_client}'),
  ('b2b_reservations', 'DELETE', $q$delete from public.b2b_reservations where id = '7e570000-0000-4000-8000-000000000005'$q$, '{admin,ceo,logistics,driver}'),
  -- delivery_items
  ('delivery_items', 'SELECT', $q$select 1 from public.delivery_items$q$, '{admin,ceo,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('delivery_items', 'INSERT', $q$insert into public.delivery_items (delivery_point_id, flavor_id, quantity) values ('92000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000035', 1)$q$, '{admin,ceo,warehouse,logistics}'),
  ('delivery_items', 'UPDATE', $q$update public.delivery_items set quantity = quantity$q$, '{}'),
  ('delivery_items', 'DELETE', $q$delete from public.delivery_items where id = '7e570000-0000-4000-8000-000000000006'$q$, '{admin,ceo}'),
  -- delivery_points
  ('delivery_points', 'SELECT', $q$select 1 from public.delivery_points$q$, '{admin,ceo,warehouse,logistics,driver,pos_leader,b2b_client}'),
  -- N5 (W-24): sonda w zleceniu 91…01 (założonym przez logistyka …05) dla kierowcy …06.
  ('delivery_points', 'INSERT', $q$insert into public.delivery_points (driver_id, location_id, transfer_order_id, name, address) values ('a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000001', 'Próba RLS', 'ul. Testowa 2, 00-001 Testowo')$q$, '{admin,ceo,warehouse,logistics}'),
  ('delivery_points', 'UPDATE', $q$update public.delivery_points set name = name$q$, '{logistics,driver,pos_leader,b2b_client}'),
  ('delivery_points', 'DELETE', $q$delete from public.delivery_points where id = '7e570000-0000-4000-8000-000000000007'$q$, '{admin,ceo}'),
  -- dry_products
  ('dry_products', 'SELECT', $q$select 1 from public.dry_products$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('dry_products', 'INSERT', $q$insert into public.dry_products (name) values ('Próba RLS')$q$, '{admin,ceo}'),
  ('dry_products', 'UPDATE', $q$update public.dry_products set name = name$q$, '{admin,ceo}'),
  ('dry_products', 'DELETE', $q$delete from public.dry_products where id = '7e570000-0000-4000-8000-000000000008'$q$, '{admin,ceo}'),
  -- dry_stock_report_items
  ('dry_stock_report_items', 'SELECT', $q$select 1 from public.dry_stock_report_items$q$, '{admin,ceo,logistics,driver,pos_leader}'),
  ('dry_stock_report_items', 'INSERT', $q$insert into public.dry_stock_report_items (report_id, product_id, current_qty, optimal_qty) values ('c1000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 1, 1)$q$, '{pos_leader}'),
  ('dry_stock_report_items', 'UPDATE', $q$update public.dry_stock_report_items set current_qty = current_qty$q$, '{}'),
  ('dry_stock_report_items', 'DELETE', $q$delete from public.dry_stock_report_items where id = '7e570000-0000-4000-8000-000000000009'$q$, '{}'),
  -- dry_stock_reports
  ('dry_stock_reports', 'SELECT', $q$select 1 from public.dry_stock_reports$q$, '{admin,ceo,logistics,driver,pos_leader}'),
  ('dry_stock_reports', 'INSERT', $q$insert into public.dry_stock_reports (location_id, created_by) values ('b0000000-0000-4000-8000-000000000002', auth.uid())$q$, '{pos_leader}'),
  ('dry_stock_reports', 'UPDATE', $q$update public.dry_stock_reports set created_at = created_at$q$, '{}'),
  ('dry_stock_reports', 'DELETE', $q$delete from public.dry_stock_reports where id = '7e570000-0000-4000-8000-000000000010'$q$, '{}'),
  -- flavors
  ('flavors', 'SELECT', $q$select 1 from public.flavors$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('flavors', 'INSERT', $q$insert into public.flavors (slug, name) values ('rls-proba', 'Próba RLS')$q$, '{admin,ceo,production_manager}'),
  ('flavors', 'UPDATE', $q$update public.flavors set name = name$q$, '{admin,ceo}'),
  ('flavors', 'DELETE', $q$delete from public.flavors where id = '7e570000-0000-4000-8000-000000000011'$q$, '{admin,ceo}'),
  -- ice_classics
  ('ice_classics', 'SELECT', $q$select 1 from public.ice_classics$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('ice_classics', 'INSERT', $q$insert into public.ice_classics (flavor_id, classic_type) values ('7e570000-0000-4000-8000-000000000011', 'chocolate')$q$, '{admin,ceo}'),
  ('ice_classics', 'UPDATE', $q$update public.ice_classics set classic_type = classic_type$q$, '{admin,ceo}'),
  ('ice_classics', 'DELETE', $q$delete from public.ice_classics where id = '7e570000-0000-4000-8000-000000000012'$q$, '{admin,ceo}'),
  -- inventory_moves
  ('inventory_moves', 'SELECT', $q$select 1 from public.inventory_moves$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader}'),
  -- N13, ADR-034 pkt 4 (W-78/K1): sonda do Mroźni, więc bez pos_leader (do N13: z pos_leader); ruch do
  -- punktu kierownika sprawdzają przypadki pod macierzą.
  ('inventory_moves', 'INSERT', $q$insert into public.inventory_moves (batch_id, to_location, quantity, type, created_by) values ('7e570000-0000-4000-8000-000000000036', '4e26573c-b007-4136-aea4-c2ba110dcda2', 1, 'production', auth.uid())$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver}'),
  ('inventory_moves', 'UPDATE', $q$update public.inventory_moves set notes = notes$q$, '{production_manager}'),
  ('inventory_moves', 'DELETE', $q$delete from public.inventory_moves where id = '7e570000-0000-4000-8000-000000000013'$q$, '{admin,ceo}'),
  -- location_stocks
  ('location_stocks', 'SELECT', $q$select 1 from public.location_stocks$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('location_stocks', 'INSERT', $q$insert into public.location_stocks (location_id, flavor_id, quantity) values ('b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000035', 1)$q$, '{admin,ceo,warehouse}'),
  ('location_stocks', 'UPDATE', $q$update public.location_stocks set quantity = quantity$q$, '{admin,ceo,warehouse}'),
  ('location_stocks', 'DELETE', $q$delete from public.location_stocks where id = '7e570000-0000-4000-8000-000000000014'$q$, '{admin,ceo}'),
  -- point_employees
  ('point_employees', 'SELECT', $q$select 1 from public.point_employees$q$, '{admin,ceo,pos_leader}'),
  ('point_employees', 'INSERT', $q$insert into public.point_employees (location_id, name, pin_hash) values ('b0000000-0000-4000-8000-000000000002', 'Próba RLS', 'x')$q$, '{admin,ceo}'),
  ('point_employees', 'UPDATE', $q$update public.point_employees set name = name$q$, '{admin,ceo}'),
  ('point_employees', 'DELETE', $q$delete from public.point_employees where id = '7e570000-0000-4000-8000-000000000015'$q$, '{admin,ceo}'),
  -- pos_classic_optimal_levels
  ('pos_classic_optimal_levels', 'SELECT', $q$select 1 from public.pos_classic_optimal_levels$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('pos_classic_optimal_levels', 'INSERT', $q$insert into public.pos_classic_optimal_levels (pos_id, classic_type, optimal_qty) values ('b0000000-0000-4000-8000-000000000007', 'cream', 1)$q$, '{admin,ceo}'),
  ('pos_classic_optimal_levels', 'UPDATE', $q$update public.pos_classic_optimal_levels set optimal_qty = optimal_qty$q$, '{admin,ceo}'),
  ('pos_classic_optimal_levels', 'DELETE', $q$delete from public.pos_classic_optimal_levels where id = '7e570000-0000-4000-8000-000000000016'$q$, '{admin,ceo}'),
  -- pos_daily_reports
  ('pos_daily_reports', 'SELECT', $q$select 1 from public.pos_daily_reports$q$, '{admin,ceo,pos_leader}'),
  ('pos_daily_reports', 'INSERT', $q$insert into public.pos_daily_reports (location_id, reported_by) values ('b0000000-0000-4000-8000-000000000002', auth.uid())$q$,
    '{admin,ceo,pos_leader}'),
  ('pos_daily_reports', 'UPDATE', $q$update public.pos_daily_reports set notes = notes$q$, '{pos_leader}'),
  ('pos_daily_reports', 'DELETE', $q$delete from public.pos_daily_reports where id = '7e570000-0000-4000-8000-000000000017'$q$, '{pos_leader}'),
  -- pos_dry_optimal_levels
  ('pos_dry_optimal_levels', 'SELECT', $q$select 1 from public.pos_dry_optimal_levels$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('pos_dry_optimal_levels', 'INSERT', $q$insert into public.pos_dry_optimal_levels (pos_id, dry_product_id, optimal_qty) values ('b0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000001', 1)$q$, '{admin,ceo}'),
  ('pos_dry_optimal_levels', 'UPDATE', $q$update public.pos_dry_optimal_levels set optimal_qty = optimal_qty$q$, '{admin,ceo}'),
  ('pos_dry_optimal_levels', 'DELETE', $q$delete from public.pos_dry_optimal_levels where id = '7e570000-0000-4000-8000-000000000018'$q$, '{admin,ceo}'),
  -- pos_ice_optimal_levels
  ('pos_ice_optimal_levels', 'SELECT', $q$select 1 from public.pos_ice_optimal_levels$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('pos_ice_optimal_levels', 'INSERT', $q$insert into public.pos_ice_optimal_levels (pos_id, category, optimal_qty) values ('b0000000-0000-4000-8000-000000000007', 'Klasyczne', 1)$q$, '{admin,ceo}'),
  ('pos_ice_optimal_levels', 'UPDATE', $q$update public.pos_ice_optimal_levels set optimal_qty = optimal_qty$q$, '{admin,ceo}'),
  ('pos_ice_optimal_levels', 'DELETE', $q$delete from public.pos_ice_optimal_levels where id = '7e570000-0000-4000-8000-000000000019'$q$, '{admin,ceo}'),
  -- pos_inventories
  ('pos_inventories', 'SELECT', $q$select 1 from public.pos_inventories$q$, '{admin,ceo,logistics,driver,pos_leader}'),
  ('pos_inventories', 'INSERT', $q$insert into public.pos_inventories (location_id, created_by) values ('b0000000-0000-4000-8000-000000000002', auth.uid())$q$, '{pos_leader}'),
  ('pos_inventories', 'UPDATE', $q$update public.pos_inventories set empty_containers_qty = empty_containers_qty$q$, '{}'),
  ('pos_inventories', 'DELETE', $q$delete from public.pos_inventories where id = '7e570000-0000-4000-8000-000000000020'$q$, '{}'),
  -- pos_inventory_dry_items
  ('pos_inventory_dry_items', 'SELECT', $q$select 1 from public.pos_inventory_dry_items$q$, '{admin,ceo,logistics,driver,pos_leader}'),
  ('pos_inventory_dry_items', 'INSERT', $q$insert into public.pos_inventory_dry_items (inventory_id, dry_product_id, quantity) values ('f1000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 1)$q$, '{pos_leader}'),
  ('pos_inventory_dry_items', 'UPDATE', $q$update public.pos_inventory_dry_items set quantity = quantity$q$, '{}'),
  ('pos_inventory_dry_items', 'DELETE', $q$delete from public.pos_inventory_dry_items where id = '7e570000-0000-4000-8000-000000000021'$q$, '{}'),
  -- pos_inventory_items
  ('pos_inventory_items', 'SELECT', $q$select 1 from public.pos_inventory_items$q$, '{admin,ceo,logistics,driver,pos_leader}'),
  ('pos_inventory_items', 'INSERT', $q$insert into public.pos_inventory_items (inventory_id, flavor_id) values ('f1000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000011')$q$, '{pos_leader}'),
  ('pos_inventory_items', 'UPDATE', $q$update public.pos_inventory_items set quantity = quantity$q$, '{}'),
  ('pos_inventory_items', 'DELETE', $q$delete from public.pos_inventory_items where id = '7e570000-0000-4000-8000-000000000022'$q$, '{}'),
  -- pos_locations
  ('pos_locations', 'SELECT', $q$select 1 from public.pos_locations$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('pos_locations', 'INSERT', $q$insert into public.pos_locations (name, address) values ('Próba RLS', 'ul. Testowa 8, 00-001 Testowo')$q$, '{admin,ceo}'),
  ('pos_locations', 'UPDATE', $q$update public.pos_locations set name = name$q$, '{admin,ceo}'),
  ('pos_locations', 'DELETE', $q$delete from public.pos_locations where id = '7e570000-0000-4000-8000-000000000023'$q$, '{admin,ceo}'),
  -- pos_request_items
  ('pos_request_items', 'SELECT', $q$select 1 from public.pos_request_items$q$, '{admin,ceo,logistics,driver,pos_leader}'),
  ('pos_request_items', 'INSERT', $q$insert into public.pos_request_items (request_id, flavor_id, quantity) values ('f0000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000035', 1)$q$, '{logistics,driver,pos_leader}'),
  ('pos_request_items', 'UPDATE', $q$update public.pos_request_items set quantity = quantity$q$, '{}'),
  ('pos_request_items', 'DELETE', $q$delete from public.pos_request_items where id = '7e570000-0000-4000-8000-000000000024'$q$, '{}'),
  -- pos_request_shortage_items
  ('pos_request_shortage_items', 'SELECT', $q$select 1 from public.pos_request_shortage_items$q$, '{admin,ceo,logistics,driver,pos_leader}'),
  ('pos_request_shortage_items', 'INSERT', $q$insert into public.pos_request_shortage_items (request_id, shortage_type, reference_key, quantity) values ('f0000000-0000-4000-8000-000000000001', 'dry', 'rls-proba', 1)$q$, '{pos_leader}'),
  ('pos_request_shortage_items', 'UPDATE', $q$update public.pos_request_shortage_items set quantity = quantity$q$, '{}'),
  ('pos_request_shortage_items', 'DELETE', $q$delete from public.pos_request_shortage_items where id = '7e570000-0000-4000-8000-000000000025'$q$, '{}'),
  -- pos_requests
  ('pos_requests', 'SELECT', $q$select 1 from public.pos_requests$q$, '{admin,ceo,logistics,driver,pos_leader}'),
  ('pos_requests', 'INSERT', $q$insert into public.pos_requests (location_id, created_by) values ('b0000000-0000-4000-8000-000000000002', auth.uid())$q$, '{pos_leader}'),
  ('pos_requests', 'UPDATE', $q$update public.pos_requests set status = status where id = '7e570000-0000-4000-8000-000000000037'$q$, '{admin,ceo,logistics,driver,pos_leader}'),
  ('pos_requests', 'DELETE', $q$delete from public.pos_requests where id = '7e570000-0000-4000-8000-000000000026'$q$, '{}'),
  -- pos_shortage_reports
  ('pos_shortage_reports', 'SELECT', $q$select 1 from public.pos_shortage_reports$q$, '{admin,ceo,pos_leader}'),
  ('pos_shortage_reports', 'INSERT', $q$insert into public.pos_shortage_reports (location_id, flavor_id, system_quantity, actual_quantity, reported_by) values ('b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000035', 1, 1, auth.uid())$q$,
    '{admin,ceo,pos_leader}'),
  ('pos_shortage_reports', 'UPDATE', $q$update public.pos_shortage_reports set actual_quantity = actual_quantity$q$, '{pos_leader}'),
  ('pos_shortage_reports', 'DELETE', $q$delete from public.pos_shortage_reports where id = '7e570000-0000-4000-8000-000000000027'$q$, '{pos_leader}'),
  -- pos_shortage_results
  ('pos_shortage_results', 'SELECT', $q$select 1 from public.pos_shortage_results$q$, '{admin,ceo,logistics,driver,pos_leader}'),
  ('pos_shortage_results', 'INSERT', $q$insert into public.pos_shortage_results (inventory_id, shortage_type, reference_key) values ('f1000000-0000-4000-8000-000000000001', 'dry', 'rls-proba')$q$, '{pos_leader}'),
  ('pos_shortage_results', 'UPDATE', $q$update public.pos_shortage_results set shortage_qty = shortage_qty$q$, '{}'),
  ('pos_shortage_results', 'DELETE', $q$delete from public.pos_shortage_results where id = '7e570000-0000-4000-8000-000000000028'$q$, '{}'),
  -- production_batches
  ('production_batches', 'SELECT', $q$select 1 from public.production_batches$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('production_batches', 'INSERT', $q$insert into public.production_batches (batch_number, flavor_id, quantity) values ('LOD-RLS-PROBA', '7e570000-0000-4000-8000-000000000035', 1)$q$, '{admin,ceo,production_manager}'),
  ('production_batches', 'UPDATE', $q$update public.production_batches set quantity = quantity$q$, '{admin,ceo,production_manager,warehouse}'),
  ('production_batches', 'DELETE', $q$delete from public.production_batches where id = '7e570000-0000-4000-8000-000000000029'$q$, '{admin,ceo}'),
  -- profiles (każdy zalogowany widzi i zmienia co najmniej własny profil)
  ('profiles', 'SELECT', $q$select 1 from public.profiles$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client,bez_roli}'),
  ('profiles', 'INSERT', $q$insert into public.profiles (user_id, name, email) values ('7e570000-0000-4000-8000-000000000031', 'Próba RLS', 'rls-fiksura-b@example.test')$q$, '{admin,ceo}'),
  ('profiles', 'UPDATE', $q$update public.profiles set name = name$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client,bez_roli}'),
  ('profiles', 'DELETE', $q$delete from public.profiles where user_id = '7e570000-0000-4000-8000-000000000030'$q$, '{admin,ceo}'),
  -- transfer_order_items
  ('transfer_order_items', 'SELECT', $q$select 1 from public.transfer_order_items$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('transfer_order_items', 'INSERT', $q$insert into public.transfer_order_items (transfer_order_id, batch_id, flavor_name, quantity) values ('91000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000036', 'Próba RLS', 1)$q$, '{admin,ceo,warehouse,logistics}'),
  ('transfer_order_items', 'UPDATE', $q$update public.transfer_order_items set quantity = quantity$q$, '{}'),
  ('transfer_order_items', 'DELETE', $q$delete from public.transfer_order_items where id = '7e570000-0000-4000-8000-000000000032'$q$, '{admin,ceo}'),
  -- transfer_orders
  ('transfer_orders', 'SELECT', $q$select 1 from public.transfer_orders$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  -- N5 (W-24): sonda z created_by = auth.uid().
  ('transfer_orders', 'INSERT', $q$insert into public.transfer_orders (recipient_type, recipient_name, created_by) values ('pos', 'Próba RLS', auth.uid())$q$, '{admin,ceo,warehouse,logistics,driver}'),
  ('transfer_orders', 'UPDATE', $q$update public.transfer_orders set recipient_name = recipient_name$q$, '{admin,ceo,warehouse}'),
  ('transfer_orders', 'DELETE', $q$delete from public.transfer_orders where id = '7e570000-0000-4000-8000-000000000033'$q$, '{admin,ceo}'),
  -- user_roles (każda rola widzi własną; konto bez roli nie ma wiersza)
  ('user_roles', 'SELECT', $q$select 1 from public.user_roles$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('user_roles', 'INSERT', $q$insert into public.user_roles (user_id, role) values ('7e570000-0000-4000-8000-000000000031', 'driver')$q$, '{admin,ceo}'),
  ('user_roles', 'UPDATE', $q$update public.user_roles set role = role$q$, '{admin,ceo}'),
  ('user_roles', 'DELETE', $q$delete from public.user_roles where id = '7e570000-0000-4000-8000-000000000034'$q$, '{admin,ceo}'),
  -- N12, ADR-031 pkt 2, 4: matryca uprawnień do widoków (odczyt własnej roli, zapis tylko funkcją).
  ('uprawnienia_widokow', 'SELECT', $q$select 1 from public.uprawnienia_widokow$q$,
    '{admin,ceo,production_manager,warehouse,logistics,driver,pos_leader,b2b_client}'),
  ('uprawnienia_widokow', 'INSERT', $q$insert into public.uprawnienia_widokow (widok, rola) values ('magazyn.stan', 'production_manager')$q$, '{}'),
  ('uprawnienia_widokow', 'UPDATE', $q$update public.uprawnienia_widokow set dozwolony = dozwolony$q$, '{}'),
  ('uprawnienia_widokow', 'DELETE', $q$delete from public.uprawnienia_widokow where widok = 'magazyn.straty'$q$, '{}'),
  ('uprawnienia_widokow_historia', 'SELECT', $q$select 1 from public.uprawnienia_widokow_historia$q$, '{admin}'),
  ('uprawnienia_widokow_historia', 'INSERT', $q$insert into public.uprawnienia_widokow_historia (widok, rola, stara, nowa) values ('magazyn.stan', 'warehouse', true, false)$q$, '{}'),
  ('uprawnienia_widokow_historia', 'UPDATE', $q$update public.uprawnienia_widokow_historia set nowa = nowa$q$, '{}'),
  ('uprawnienia_widokow_historia', 'DELETE', $q$delete from public.uprawnienia_widokow_historia$q$, '{}');

-- ---------------------------------------------------------------------------------------------
-- Luki z analizy: komórki, w których stan obecny różni się od zachowania oczekiwanego.
-- ---------------------------------------------------------------------------------------------
create temp table luki (tabela text, operacja text, rola text, oczekiwane text, blad text);
-- B-101, B-108, B-110 i B-113 naprawione w N2 (issue #37): ich komórki są w kolumnie `dostep`.
-- B-102 i B-109 naprawione w N3 (issue #43, ADR-010): INSERT inventory_moves bez b2b_client, INSERT
-- raportów punktu tylko {admin,ceo,pos_leader}; tabela `luki` jest pusta.

create function pg_temp.sprawdz_macierz() returns setof text language plpgsql as $$
declare
  m record;
  r record;
  l record;
  oczekiwane text;
  opis text;
begin
  for m in select * from macierz order by lp loop
    for r in select * from role_testowe order by lp loop
      oczekiwane := case when r.rola = any (m.dostep) then 'tak' else 'nie' end;
      select * into l from luki where luki.tabela = m.tabela and luki.operacja = m.operacja and luki.rola = r.rola;
      if found then
        opis := format('%s %s jako %s: oczekiwane %s (stan obecny %s)', m.tabela, m.operacja, r.rola, l.oczekiwane, oczekiwane);
        perform todo_start(l.blad);
        return next is(pg_temp.dostep(r.rola, m.zapytanie, m.operacja = 'SELECT'), l.oczekiwane, opis);
        perform todo_end();
      else
        opis := format('%s %s jako %s: %s', m.tabela, m.operacja, r.rola,
          case oczekiwane when 'tak' then 'ma dostęp' else 'nie ma dostępu' end);
        return next is(pg_temp.dostep(r.rola, m.zapytanie, m.operacja = 'SELECT'), oczekiwane, opis);
      end if;
    end loop;
  end loop;
end
$$;

select plan(10 + (select count(*)::int from macierz) * (select count(*)::int from role_testowe));

select set_eq(
  $$select distinct tabela from macierz$$,
  $$select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'$$,
  'macierz obejmuje dokładnie wszystkie tabele public (35, N12: uprawnienia_widokow i uprawnienia_widokow_historia)'
);
select is(
  (select count(*)::int from (select tabela from macierz group by tabela having count(distinct operacja) = 4) t),
  35,
  'każda z 35 tabel ma w macierzy SELECT, INSERT, UPDATE i DELETE'
);
select is(
  (select count(*)::int from luki l where not exists (
     select 1 from macierz m where m.tabela = l.tabela and m.operacja = l.operacja)),
  0,
  'każda luka wskazuje komórkę macierzy'
);

select is(
  (select count(*)::int from luki),
  0,
  'N3 (W-15): tabela luk pusta, wszystkie komórki macierzy to stan oczekiwany'
);

select * from pg_temp.sprawdz_macierz();

-- N4 (W-20/K3, W-21/K4): odmowa anon pochodzi z braku polityki, nie z błędu funkcji roli w polityce.
select set_eq(
  $$select m.tabela || ' ' || m.operacja || ': ' || pg_temp.proba('anon', m.zapytanie, m.operacja = 'SELECT')
    from macierz m
    where pg_temp.proba('anon', m.zapytanie, m.operacja = 'SELECT') like 'blad:42501:permission denied for function%'$$,
  array[]::text[],
  'N4: anon w żadnej komórce macierzy nie dostaje błędu „permission denied for function” (W-21/K4)'
);

-- N3 (ADR-010 pkt 5, W-14): zarząd zapisuje raporty punktu dla dowolnego punktu.
select is(
  pg_temp.dostep('admin', $q$insert into public.pos_daily_reports (location_id, reported_by) values ('b0000000-0000-4000-8000-000000000003', auth.uid())$q$),
  'tak',
  'pos_daily_reports INSERT jako admin dla punktu bez kierownika: ma dostęp (W-14)'
);
select is(
  pg_temp.dostep('ceo', $q$insert into public.pos_shortage_reports (location_id, flavor_id, system_quantity, actual_quantity, reported_by) values ('b0000000-0000-4000-8000-000000000003', '7e570000-0000-4000-8000-000000000035', 1, 1, auth.uid())$q$),
  'tak',
  'pos_shortage_reports INSERT jako ceo dla punktu bez kierownika: ma dostęp (W-14)'
);

-- N13, ADR-034 pkt 3–4 (W-78/K1, K2): INSERT inventory_moves kierownika punktu Rynek (b…02). Korekta
-- przychodu (bez from_location), więc wynik rozstrzyga polityka, nie kontrola stanu.
select is(
  pg_temp.dostep('pos_leader', $q$insert into public.inventory_moves (batch_id, to_location, quantity, type, created_by) values ('7e570000-0000-4000-8000-000000000036', 'b0000000-0000-4000-8000-000000000002', 1, 'correction', auth.uid())$q$),
  'tak',
  'N13: inventory_moves INSERT jako pos_leader do swojego punktu: ma dostęp (W-78/K1)'
);
select is(
  pg_temp.dostep('pos_leader', $q$insert into public.inventory_moves (batch_id, to_location, quantity, type, created_by) values ('7e570000-0000-4000-8000-000000000036', 'b0000000-0000-4000-8000-000000000003', 1, 'correction', auth.uid())$q$),
  'nie',
  'N13: inventory_moves INSERT jako pos_leader do cudzego punktu (Park): nie ma dostępu (W-78/K1)'
);
create function pg_temp.ruch_bez_roli() returns text language plpgsql as $$
declare
  _w text;
begin
  begin
    delete from public.user_roles where user_id = 'a0000000-0000-4000-8000-000000000007';
    _w := pg_temp.dostep('pos_leader', $q$insert into public.inventory_moves (batch_id, to_location, quantity, type, created_by) values ('7e570000-0000-4000-8000-000000000036', 'b0000000-0000-4000-8000-000000000002', 1, 'correction', auth.uid())$q$);
    raise exception using errcode = 'PT001', message = 'koniec', detail = _w;
  exception when sqlstate 'PT001' then
    get stacked diagnostics _w = pg_exception_detail;
    return _w;
  end;
end
$$;
select is(
  pg_temp.ruch_bez_roli(),
  'nie',
  'N13: inventory_moves INSERT do punktu Rynek jako jego lider bez roli pos_leader: nie ma dostępu (W-78/K2)'
);

select * from finish();
rollback;
