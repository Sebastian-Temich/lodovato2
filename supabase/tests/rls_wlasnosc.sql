-- Izolacja właścicieli wierszy (issue #10, T3; review iteracji 1, sh-kat-baza pkt 5; ADR-003 pkt 2).
--
-- Macierz (rls_macierz.sql) sprawdza dostęp do co najmniej jednego wiersza, więc nie dowodzi, że
-- właściciel nie sięga po cudze dane. Ten plik ma dla każdej tabeli z polityką właścicielską
-- (client_id, created_by, reported_by, driver_id, user_id = auth.uid() albo
-- is_*_for_location(auth.uid(), …)) próby na konkretnych wierszach:
--   - właściciel A: odczyt i zapis własnego wiersza („tak”),
--   - ten sam A: odczyt, zapis, zmiana i usunięcie wiersza właściciela B tej samej roli („nie”),
--   - A: INSERT z podrobionym właścicielem (created_by, reported_by, client_id) („nie”),
--   - A: UPDATE przepisujący własny wiersz na B (właściciel albo lokalizacja) tam, gdzie rola ma UPDATE („nie”),
--   - B: odczyt własnego wiersza („tak”), żeby „nie” u A nie wynikało z niewidocznej fikstury.
-- Wszystko to stan obecny polityk (dziś poprawny). Luki właścicielskie znane z analizy są w
-- rls_luki.sql jako oczekiwane porażki z numerem B-1NN (raport dla cudzej lokalizacji naprawiony w N3).
-- N3 (issue #43, ADR-010 pkt 3): INSERT rezerwacji przez klienta B2B zmienia oczekiwanie na „nie”
-- (W-12); pozostałe próby bez zmian.
-- N5 (issue #55, ADR-017 pkt 6): zmiana uwag złożonego zamówienia przez klienta B2B zmienia oczekiwanie
-- na „nie” (W-26: klient tylko anuluje; anulowanie i zapis bez zmian: rls_logistyka_b2b.sql); pozostałe
-- próby bez zmian.
--
-- Właściciele A z seeda T2: kierownik Rynku …07, klient B2B …08 (Kawiarnia Testowa), kierowca …06,
-- kierownik produkcji …03. Właściciele B to fikstury tego pliku: kierownik Parku …60, klient B2B
-- …61 (Kawiarnia Obca …62), kierownik produkcji …63; kierowca B to logistyk …05 (kierowca DP3).
begin;

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 7e570000-…, adresy @example.test.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000000060', 'authenticated', 'authenticated',
   'rls-kierownik-park@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Kierownik Park RLS"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000000061', 'authenticated', 'authenticated',
   'rls-klient-b@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Klient B RLS"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000000063', 'authenticated', 'authenticated',
   'rls-produkcja-b@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Produkcja B RLS"}', now(), now());
insert into public.user_roles (user_id, role) values
  ('7e570000-0000-4000-8000-000000000060', 'pos_leader'),
  ('7e570000-0000-4000-8000-000000000061', 'b2b_client'),
  ('7e570000-0000-4000-8000-000000000063', 'production_manager');
update public.pos_locations set leader_id = '7e570000-0000-4000-8000-000000000060'
where id = 'b0000000-0000-4000-8000-000000000003';
insert into public.pos_locations (id, name, address, type, leader_id) values
  ('7e570000-0000-4000-8000-000000000062', 'Kawiarnia Obca RLS', 'ul. Testowa 10, 00-001 Testowo', 'b2b_virtual',
   '7e570000-0000-4000-8000-000000000061');
insert into public.flavors (id, slug, name) values
  ('7e570000-0000-4000-8000-000000000090', 'rls-wlasnosc', 'Smak testu własności');
insert into public.production_batches (id, batch_number, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-00000000008b', 'LOD-RLS-W001', '7e570000-0000-4000-8000-000000000090', 10);

-- Punkt: inwentaryzacje, zapotrzebowania, raporty suche, raporty dzienne i braków (A: Rynek, B: Park).
insert into public.pos_inventories (id, location_id, created_by) values
  ('7e570000-0000-4000-8000-000000000084', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007'),
  ('7e570000-0000-4000-8000-000000000070', 'b0000000-0000-4000-8000-000000000003', '7e570000-0000-4000-8000-000000000060');
insert into public.pos_inventory_items (id, inventory_id, flavor_id) values
  ('7e570000-0000-4000-8000-000000000091', '7e570000-0000-4000-8000-000000000084', '7e570000-0000-4000-8000-000000000090'),
  ('7e570000-0000-4000-8000-000000000071', '7e570000-0000-4000-8000-000000000070', '7e570000-0000-4000-8000-000000000090');
insert into public.pos_inventory_dry_items (id, inventory_id, dry_product_id, quantity) values
  ('7e570000-0000-4000-8000-000000000092', '7e570000-0000-4000-8000-000000000084', 'c0000000-0000-4000-8000-000000000001', 1),
  ('7e570000-0000-4000-8000-000000000072', '7e570000-0000-4000-8000-000000000070', 'c0000000-0000-4000-8000-000000000001', 1);
insert into public.pos_shortage_results (id, inventory_id, shortage_type, reference_key) values
  ('7e570000-0000-4000-8000-000000000093', '7e570000-0000-4000-8000-000000000084', 'dry', 'rls'),
  ('7e570000-0000-4000-8000-000000000073', '7e570000-0000-4000-8000-000000000070', 'dry', 'rls');
insert into public.pos_requests (id, location_id, created_by, status) values
  ('7e570000-0000-4000-8000-000000000085', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'submitted'),
  ('7e570000-0000-4000-8000-000000000074', 'b0000000-0000-4000-8000-000000000003', '7e570000-0000-4000-8000-000000000060', 'submitted');
insert into public.pos_request_items (id, request_id, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-000000000094', '7e570000-0000-4000-8000-000000000085', '7e570000-0000-4000-8000-000000000090', 1),
  ('7e570000-0000-4000-8000-000000000075', '7e570000-0000-4000-8000-000000000074', '7e570000-0000-4000-8000-000000000090', 1);
insert into public.pos_request_shortage_items (id, request_id, shortage_type, reference_key, quantity) values
  ('7e570000-0000-4000-8000-000000000095', '7e570000-0000-4000-8000-000000000085', 'dry', 'rls', 1),
  ('7e570000-0000-4000-8000-000000000076', '7e570000-0000-4000-8000-000000000074', 'dry', 'rls', 1);
insert into public.dry_stock_reports (id, location_id, created_by) values
  ('7e570000-0000-4000-8000-000000000086', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007'),
  ('7e570000-0000-4000-8000-000000000077', 'b0000000-0000-4000-8000-000000000003', '7e570000-0000-4000-8000-000000000060');
insert into public.dry_stock_report_items (id, report_id, product_id, current_qty, optimal_qty) values
  ('7e570000-0000-4000-8000-000000000096', '7e570000-0000-4000-8000-000000000086', 'c0000000-0000-4000-8000-000000000001', 1, 1),
  ('7e570000-0000-4000-8000-000000000078', '7e570000-0000-4000-8000-000000000077', 'c0000000-0000-4000-8000-000000000001', 1, 1);
insert into public.pos_daily_reports (id, location_id, reported_by, report_date) values
  ('7e570000-0000-4000-8000-000000000087', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', current_date - 3),
  ('7e570000-0000-4000-8000-000000000079', 'b0000000-0000-4000-8000-000000000003', '7e570000-0000-4000-8000-000000000060', current_date - 3);
insert into public.pos_shortage_reports (id, location_id, flavor_id, system_quantity, actual_quantity, reported_by) values
  ('7e570000-0000-4000-8000-000000000088', 'b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000090', 1, 1, 'a0000000-0000-4000-8000-000000000007'),
  ('7e570000-0000-4000-8000-00000000007a', 'b0000000-0000-4000-8000-000000000003', '7e570000-0000-4000-8000-000000000090', 1, 1, '7e570000-0000-4000-8000-000000000060');
insert into public.point_employees (id, location_id, name, pin_hash) values
  ('7e570000-0000-4000-8000-00000000007b', 'b0000000-0000-4000-8000-000000000003', 'Sprzedawca Park RLS', 'x');

-- Dostawy: DP do Parku i do Kawiarni Obcej (kierowca B …05) oraz pozycje dostaw.
insert into public.delivery_points (id, driver_id, location_id, name, address) values
  ('7e570000-0000-4000-8000-00000000007c', 'a0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'Park RLS', 'ul. Testowa 3, 00-001 Testowo'),
  ('7e570000-0000-4000-8000-000000000082', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000062', 'Kawiarnia Obca RLS', 'ul. Testowa 10, 00-001 Testowo');
insert into public.delivery_items (id, delivery_point_id, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-000000000089', '92000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000090', 1),
  ('7e570000-0000-4000-8000-00000000008a', '92000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000090', 1),
  ('7e570000-0000-4000-8000-00000000007d', '7e570000-0000-4000-8000-00000000007c', '7e570000-0000-4000-8000-000000000090', 1);

-- B2B: zamówienie klienta B z pozycją, rezerwacją i alokacją; pozycja i rezerwacja zamówienia A (O1).
insert into public.b2b_orders (id, client_id, status) values
  ('7e570000-0000-4000-8000-00000000007e', '7e570000-0000-4000-8000-000000000061', 'submitted');
insert into public.b2b_order_items (id, order_id, flavor_id, quantity, price) values
  ('7e570000-0000-4000-8000-00000000008d', 'e0000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000090', 1, 0),
  ('7e570000-0000-4000-8000-00000000007f', '7e570000-0000-4000-8000-00000000007e', '7e570000-0000-4000-8000-000000000090', 1, 0);
insert into public.b2b_reservations (id, order_id, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-00000000008e', 'e0000000-0000-4000-8000-000000000001', '7e570000-0000-4000-8000-000000000090', 1),
  ('7e570000-0000-4000-8000-000000000080', '7e570000-0000-4000-8000-00000000007e', '7e570000-0000-4000-8000-000000000090', 1);
insert into public.b2b_allocations (id, client_id, flavor_id, max_quantity) values
  ('7e570000-0000-4000-8000-000000000081', '7e570000-0000-4000-8000-000000000061', '7e570000-0000-4000-8000-000000000090', 1);

-- Produkcja: ruchy produkcyjne kierownika produkcji A (…03) i B (…63).
insert into public.inventory_moves (id, batch_id, to_location, quantity, type, created_by) values
  ('7e570000-0000-4000-8000-00000000008c', '7e570000-0000-4000-8000-00000000008b', '4e26573c-b007-4136-aea4-c2ba110dcda2', 5, 'production', 'a0000000-0000-4000-8000-000000000003'),
  ('7e570000-0000-4000-8000-000000000083', '7e570000-0000-4000-8000-00000000008b', '4e26573c-b007-4136-aea4-c2ba110dcda2', 5, 'production', '7e570000-0000-4000-8000-000000000063');

-- ---------------------------------------------------------------------------------------------
-- Pomocnicze: próba jako tożsamość (rola Postgres + request.jwt.claims), wynik 'tak'/'nie'.
-- ---------------------------------------------------------------------------------------------
create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'production_manager' then 'a0000000-0000-4000-8000-000000000003'
    when 'driver' then 'a0000000-0000-4000-8000-000000000006'
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
    when 'b2b_client' then 'a0000000-0000-4000-8000-000000000008'
    when 'logistics_kierowca_b' then 'a0000000-0000-4000-8000-000000000005'
    when 'pos_leader_b' then '7e570000-0000-4000-8000-000000000060'
    when 'b2b_client_b' then '7e570000-0000-4000-8000-000000000061'
    when 'production_manager_b' then '7e570000-0000-4000-8000-000000000063'
  end)::uuid
$$;

create function pg_temp.proba(_kto text, _sql text, _select boolean) returns text
language plpgsql as $$
declare
  _n bigint;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    perform set_config('request.jwt.claims',
      json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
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

-- 'tak' = operacja objęła wiersz, 'nie' = 0 wierszy albo odmowa RLS (42501); inny błąd zostaje
-- surowy i czerwieni test (np. FK albo unikalność w fiksturze).
create function pg_temp.dostep(_kto text, _sql text, _select boolean) returns text
language sql as $$
  select case
    when w like 'ok:%' then case when split_part(w, ':', 2)::bigint > 0 then 'tak' else 'nie' end
    when w like 'blad:42501:%' then 'nie'
    else w
  end
  from (select pg_temp.proba(_kto, _sql, _select) as w) x
$$;

-- ---------------------------------------------------------------------------------------------
-- Próby: (tabela, kto, operacja, zapytanie, oczekiwane, opis)
-- ---------------------------------------------------------------------------------------------
create temp table proby (lp serial, tabela text, kto text, operacja text, zapytanie text, oczekiwane text, opis text);
insert into proby (tabela, kto, operacja, zapytanie, oczekiwane, opis) values
  -- pos_inventories
  ('pos_inventories', 'pos_leader', 'SELECT', $q$select 1 from public.pos_inventories where id = '7e570000-0000-4000-8000-000000000084'$q$, 'tak', 'kierownik widzi inwentaryzację swojego punktu'),
  ('pos_inventories', 'pos_leader', 'SELECT', $q$select 1 from public.pos_inventories where id = '7e570000-0000-4000-8000-000000000070'$q$, 'nie', 'kierownik nie widzi inwentaryzacji cudzego punktu'),
  ('pos_inventories', 'pos_leader_b', 'SELECT', $q$select 1 from public.pos_inventories where id = '7e570000-0000-4000-8000-000000000070'$q$, 'tak', 'kierownik B widzi inwentaryzację swojego punktu (fikstura widoczna)'),
  ('pos_inventories', 'pos_leader', 'INSERT', $q$insert into public.pos_inventories (location_id, created_by) values ('b0000000-0000-4000-8000-000000000002', auth.uid())$q$, 'tak', 'kierownik zapisuje inwentaryzację swojego punktu'),
  ('pos_inventories', 'pos_leader', 'INSERT', $q$insert into public.pos_inventories (location_id, created_by) values ('b0000000-0000-4000-8000-000000000003', auth.uid())$q$, 'nie', 'kierownik nie zapisuje inwentaryzacji cudzego punktu'),
  ('pos_inventories', 'pos_leader', 'INSERT', $q$insert into public.pos_inventories (location_id, created_by) values ('b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000060')$q$, 'nie', 'kierownik nie zapisuje inwentaryzacji z podrobionym created_by'),
  -- pos_inventory_items
  ('pos_inventory_items', 'pos_leader', 'SELECT', $q$select 1 from public.pos_inventory_items where id = '7e570000-0000-4000-8000-000000000091'$q$, 'tak', 'kierownik widzi pozycję swojej inwentaryzacji'),
  ('pos_inventory_items', 'pos_leader', 'SELECT', $q$select 1 from public.pos_inventory_items where id = '7e570000-0000-4000-8000-000000000071'$q$, 'nie', 'kierownik nie widzi pozycji cudzej inwentaryzacji'),
  ('pos_inventory_items', 'pos_leader_b', 'SELECT', $q$select 1 from public.pos_inventory_items where id = '7e570000-0000-4000-8000-000000000071'$q$, 'tak', 'kierownik B widzi pozycję swojej inwentaryzacji'),
  ('pos_inventory_items', 'pos_leader', 'INSERT', $q$insert into public.pos_inventory_items (inventory_id, flavor_id) select '7e570000-0000-4000-8000-000000000084', id from public.flavors where slug = 'smietanka'$q$, 'tak', 'kierownik dopisuje pozycję do swojej inwentaryzacji'),
  ('pos_inventory_items', 'pos_leader', 'INSERT', $q$insert into public.pos_inventory_items (inventory_id, flavor_id) select '7e570000-0000-4000-8000-000000000070', id from public.flavors where slug = 'smietanka'$q$, 'nie', 'kierownik nie dopisuje pozycji do cudzej inwentaryzacji'),
  -- pos_inventory_dry_items
  ('pos_inventory_dry_items', 'pos_leader', 'SELECT', $q$select 1 from public.pos_inventory_dry_items where id = '7e570000-0000-4000-8000-000000000092'$q$, 'tak', 'kierownik widzi pozycję suchą swojej inwentaryzacji'),
  ('pos_inventory_dry_items', 'pos_leader', 'SELECT', $q$select 1 from public.pos_inventory_dry_items where id = '7e570000-0000-4000-8000-000000000072'$q$, 'nie', 'kierownik nie widzi pozycji suchej cudzej inwentaryzacji'),
  ('pos_inventory_dry_items', 'pos_leader_b', 'SELECT', $q$select 1 from public.pos_inventory_dry_items where id = '7e570000-0000-4000-8000-000000000072'$q$, 'tak', 'kierownik B widzi pozycję suchą swojej inwentaryzacji'),
  ('pos_inventory_dry_items', 'pos_leader', 'INSERT', $q$insert into public.pos_inventory_dry_items (inventory_id, dry_product_id, quantity) values ('7e570000-0000-4000-8000-000000000084', 'c0000000-0000-4000-8000-000000000002', 1)$q$, 'tak', 'kierownik dopisuje pozycję suchą do swojej inwentaryzacji'),
  ('pos_inventory_dry_items', 'pos_leader', 'INSERT', $q$insert into public.pos_inventory_dry_items (inventory_id, dry_product_id, quantity) values ('7e570000-0000-4000-8000-000000000070', 'c0000000-0000-4000-8000-000000000002', 1)$q$, 'nie', 'kierownik nie dopisuje pozycji suchej do cudzej inwentaryzacji'),
  -- pos_shortage_results
  ('pos_shortage_results', 'pos_leader', 'SELECT', $q$select 1 from public.pos_shortage_results where id = '7e570000-0000-4000-8000-000000000093'$q$, 'tak', 'kierownik widzi wynik braków swojej inwentaryzacji'),
  ('pos_shortage_results', 'pos_leader', 'SELECT', $q$select 1 from public.pos_shortage_results where id = '7e570000-0000-4000-8000-000000000073'$q$, 'nie', 'kierownik nie widzi wyniku braków cudzej inwentaryzacji'),
  ('pos_shortage_results', 'pos_leader_b', 'SELECT', $q$select 1 from public.pos_shortage_results where id = '7e570000-0000-4000-8000-000000000073'$q$, 'tak', 'kierownik B widzi wynik braków swojej inwentaryzacji'),
  ('pos_shortage_results', 'pos_leader', 'INSERT', $q$insert into public.pos_shortage_results (inventory_id, shortage_type, reference_key) values ('7e570000-0000-4000-8000-000000000084', 'dry', 'rls-zapis')$q$, 'tak', 'kierownik zapisuje wynik braków swojej inwentaryzacji'),
  ('pos_shortage_results', 'pos_leader', 'INSERT', $q$insert into public.pos_shortage_results (inventory_id, shortage_type, reference_key) values ('7e570000-0000-4000-8000-000000000070', 'dry', 'rls-zapis')$q$, 'nie', 'kierownik nie zapisuje wyniku braków cudzej inwentaryzacji'),
  -- pos_requests
  ('pos_requests', 'pos_leader', 'SELECT', $q$select 1 from public.pos_requests where id = '7e570000-0000-4000-8000-000000000085'$q$, 'tak', 'kierownik widzi zapotrzebowanie swojego punktu'),
  ('pos_requests', 'pos_leader', 'SELECT', $q$select 1 from public.pos_requests where id = '7e570000-0000-4000-8000-000000000074'$q$, 'nie', 'kierownik nie widzi zapotrzebowania cudzego punktu'),
  ('pos_requests', 'pos_leader_b', 'SELECT', $q$select 1 from public.pos_requests where id = '7e570000-0000-4000-8000-000000000074'$q$, 'tak', 'kierownik B widzi zapotrzebowanie swojego punktu'),
  ('pos_requests', 'pos_leader', 'INSERT', $q$insert into public.pos_requests (location_id, created_by) values ('b0000000-0000-4000-8000-000000000002', auth.uid())$q$, 'tak', 'kierownik składa zapotrzebowanie swojego punktu'),
  ('pos_requests', 'pos_leader', 'INSERT', $q$insert into public.pos_requests (location_id, created_by) values ('b0000000-0000-4000-8000-000000000003', auth.uid())$q$, 'nie', 'kierownik nie składa zapotrzebowania cudzego punktu'),
  ('pos_requests', 'pos_leader', 'INSERT', $q$insert into public.pos_requests (location_id, created_by) values ('b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000060')$q$, 'nie', 'kierownik nie składa zapotrzebowania z podrobionym created_by'),
  -- pos_request_items
  ('pos_request_items', 'pos_leader', 'SELECT', $q$select 1 from public.pos_request_items where id = '7e570000-0000-4000-8000-000000000094'$q$, 'tak', 'kierownik widzi pozycję swojego zapotrzebowania'),
  ('pos_request_items', 'pos_leader', 'SELECT', $q$select 1 from public.pos_request_items where id = '7e570000-0000-4000-8000-000000000075'$q$, 'nie', 'kierownik nie widzi pozycji cudzego zapotrzebowania'),
  ('pos_request_items', 'pos_leader_b', 'SELECT', $q$select 1 from public.pos_request_items where id = '7e570000-0000-4000-8000-000000000075'$q$, 'tak', 'kierownik B widzi pozycję swojego zapotrzebowania'),
  ('pos_request_items', 'pos_leader', 'INSERT', $q$insert into public.pos_request_items (request_id, flavor_id, quantity) select '7e570000-0000-4000-8000-000000000085', id, 1 from public.flavors where slug = 'smietanka'$q$, 'tak', 'kierownik dopisuje pozycję do swojego zapotrzebowania'),
  ('pos_request_items', 'pos_leader', 'INSERT', $q$insert into public.pos_request_items (request_id, flavor_id, quantity) select '7e570000-0000-4000-8000-000000000074', id, 1 from public.flavors where slug = 'smietanka'$q$, 'nie', 'kierownik nie dopisuje pozycji do cudzego zapotrzebowania'),
  -- pos_request_shortage_items
  ('pos_request_shortage_items', 'pos_leader', 'SELECT', $q$select 1 from public.pos_request_shortage_items where id = '7e570000-0000-4000-8000-000000000095'$q$, 'tak', 'kierownik widzi brak w swoim zapotrzebowaniu'),
  ('pos_request_shortage_items', 'pos_leader', 'SELECT', $q$select 1 from public.pos_request_shortage_items where id = '7e570000-0000-4000-8000-000000000076'$q$, 'nie', 'kierownik nie widzi braku w cudzym zapotrzebowaniu'),
  ('pos_request_shortage_items', 'pos_leader_b', 'SELECT', $q$select 1 from public.pos_request_shortage_items where id = '7e570000-0000-4000-8000-000000000076'$q$, 'tak', 'kierownik B widzi brak w swoim zapotrzebowaniu'),
  ('pos_request_shortage_items', 'pos_leader', 'INSERT', $q$insert into public.pos_request_shortage_items (request_id, shortage_type, reference_key, quantity) values ('7e570000-0000-4000-8000-000000000085', 'dry', 'rls-zapis', 1)$q$, 'tak', 'kierownik dopisuje brak do swojego zapotrzebowania'),
  ('pos_request_shortage_items', 'pos_leader', 'INSERT', $q$insert into public.pos_request_shortage_items (request_id, shortage_type, reference_key, quantity) values ('7e570000-0000-4000-8000-000000000074', 'dry', 'rls-zapis', 1)$q$, 'nie', 'kierownik nie dopisuje braku do cudzego zapotrzebowania'),
  -- dry_stock_reports
  ('dry_stock_reports', 'pos_leader', 'SELECT', $q$select 1 from public.dry_stock_reports where id = '7e570000-0000-4000-8000-000000000086'$q$, 'tak', 'kierownik widzi raport suchy swojego punktu'),
  ('dry_stock_reports', 'pos_leader', 'SELECT', $q$select 1 from public.dry_stock_reports where id = '7e570000-0000-4000-8000-000000000077'$q$, 'nie', 'kierownik nie widzi raportu suchego cudzego punktu'),
  ('dry_stock_reports', 'pos_leader_b', 'SELECT', $q$select 1 from public.dry_stock_reports where id = '7e570000-0000-4000-8000-000000000077'$q$, 'tak', 'kierownik B widzi raport suchy swojego punktu'),
  ('dry_stock_reports', 'pos_leader', 'INSERT', $q$insert into public.dry_stock_reports (location_id, created_by) values ('b0000000-0000-4000-8000-000000000002', auth.uid())$q$, 'tak', 'kierownik zapisuje raport suchy swojego punktu'),
  ('dry_stock_reports', 'pos_leader', 'INSERT', $q$insert into public.dry_stock_reports (location_id, created_by) values ('b0000000-0000-4000-8000-000000000003', auth.uid())$q$, 'nie', 'kierownik nie zapisuje raportu suchego cudzego punktu'),
  ('dry_stock_reports', 'pos_leader', 'INSERT', $q$insert into public.dry_stock_reports (location_id, created_by) values ('b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000060')$q$, 'nie', 'kierownik nie zapisuje raportu suchego z podrobionym created_by'),
  -- dry_stock_report_items
  ('dry_stock_report_items', 'pos_leader', 'SELECT', $q$select 1 from public.dry_stock_report_items where id = '7e570000-0000-4000-8000-000000000096'$q$, 'tak', 'kierownik widzi pozycję swojego raportu suchego'),
  ('dry_stock_report_items', 'pos_leader', 'SELECT', $q$select 1 from public.dry_stock_report_items where id = '7e570000-0000-4000-8000-000000000078'$q$, 'nie', 'kierownik nie widzi pozycji cudzego raportu suchego'),
  ('dry_stock_report_items', 'pos_leader_b', 'SELECT', $q$select 1 from public.dry_stock_report_items where id = '7e570000-0000-4000-8000-000000000078'$q$, 'tak', 'kierownik B widzi pozycję swojego raportu suchego'),
  ('dry_stock_report_items', 'pos_leader', 'INSERT', $q$insert into public.dry_stock_report_items (report_id, product_id, current_qty, optimal_qty) values ('7e570000-0000-4000-8000-000000000086', 'c0000000-0000-4000-8000-000000000002', 1, 1)$q$, 'tak', 'kierownik dopisuje pozycję do swojego raportu suchego'),
  ('dry_stock_report_items', 'pos_leader', 'INSERT', $q$insert into public.dry_stock_report_items (report_id, product_id, current_qty, optimal_qty) values ('7e570000-0000-4000-8000-000000000077', 'c0000000-0000-4000-8000-000000000002', 1, 1)$q$, 'nie', 'kierownik nie dopisuje pozycji do cudzego raportu suchego'),
  -- pos_daily_reports (polityka ALL: reported_by = auth.uid(); zapis dla cudzej lokalizacji to B-109 w rls_luki.sql)
  ('pos_daily_reports', 'pos_leader', 'SELECT', $q$select 1 from public.pos_daily_reports where id = '7e570000-0000-4000-8000-000000000087'$q$, 'tak', 'kierownik widzi swój raport dzienny'),
  ('pos_daily_reports', 'pos_leader', 'SELECT', $q$select 1 from public.pos_daily_reports where id = '7e570000-0000-4000-8000-000000000079'$q$, 'nie', 'kierownik nie widzi cudzego raportu dziennego'),
  ('pos_daily_reports', 'pos_leader_b', 'SELECT', $q$select 1 from public.pos_daily_reports where id = '7e570000-0000-4000-8000-000000000079'$q$, 'tak', 'kierownik B widzi swój raport dzienny'),
  ('pos_daily_reports', 'pos_leader', 'INSERT', $q$insert into public.pos_daily_reports (location_id, reported_by, report_date) values ('b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000060', current_date - 5)$q$, 'nie', 'kierownik nie zapisuje raportu dziennego z podrobionym reported_by'),
  ('pos_daily_reports', 'pos_leader', 'UPDATE', $q$update public.pos_daily_reports set notes = 'rls' where id = '7e570000-0000-4000-8000-000000000087'$q$, 'tak', 'kierownik zmienia swój raport dzienny'),
  ('pos_daily_reports', 'pos_leader', 'UPDATE', $q$update public.pos_daily_reports set notes = 'rls' where id = '7e570000-0000-4000-8000-000000000079'$q$, 'nie', 'kierownik nie zmienia cudzego raportu dziennego'),
  ('pos_daily_reports', 'pos_leader', 'UPDATE', $q$update public.pos_daily_reports set reported_by = '7e570000-0000-4000-8000-000000000060' where id = '7e570000-0000-4000-8000-000000000087'$q$, 'nie', 'kierownik nie przepisuje swojego raportu dziennego na innego kierownika'),
  ('pos_daily_reports', 'pos_leader', 'DELETE', $q$delete from public.pos_daily_reports where id = '7e570000-0000-4000-8000-000000000087'$q$, 'tak', 'kierownik usuwa swój raport dzienny'),
  ('pos_daily_reports', 'pos_leader', 'DELETE', $q$delete from public.pos_daily_reports where id = '7e570000-0000-4000-8000-000000000079'$q$, 'nie', 'kierownik nie usuwa cudzego raportu dziennego'),
  -- pos_shortage_reports (polityka ALL: reported_by = auth.uid())
  ('pos_shortage_reports', 'pos_leader', 'SELECT', $q$select 1 from public.pos_shortage_reports where id = '7e570000-0000-4000-8000-000000000088'$q$, 'tak', 'kierownik widzi swój raport braków'),
  ('pos_shortage_reports', 'pos_leader', 'SELECT', $q$select 1 from public.pos_shortage_reports where id = '7e570000-0000-4000-8000-00000000007a'$q$, 'nie', 'kierownik nie widzi cudzego raportu braków'),
  ('pos_shortage_reports', 'pos_leader_b', 'SELECT', $q$select 1 from public.pos_shortage_reports where id = '7e570000-0000-4000-8000-00000000007a'$q$, 'tak', 'kierownik B widzi swój raport braków'),
  ('pos_shortage_reports', 'pos_leader', 'INSERT', $q$insert into public.pos_shortage_reports (location_id, flavor_id, system_quantity, actual_quantity, reported_by) values ('b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000090', 1, 0, '7e570000-0000-4000-8000-000000000060')$q$, 'nie', 'kierownik nie zapisuje raportu braków z podrobionym reported_by'),
  ('pos_shortage_reports', 'pos_leader', 'UPDATE', $q$update public.pos_shortage_reports set actual_quantity = 0 where id = '7e570000-0000-4000-8000-000000000088'$q$, 'tak', 'kierownik zmienia swój raport braków'),
  ('pos_shortage_reports', 'pos_leader', 'UPDATE', $q$update public.pos_shortage_reports set actual_quantity = 0 where id = '7e570000-0000-4000-8000-00000000007a'$q$, 'nie', 'kierownik nie zmienia cudzego raportu braków'),
  ('pos_shortage_reports', 'pos_leader', 'UPDATE', $q$update public.pos_shortage_reports set reported_by = '7e570000-0000-4000-8000-000000000060' where id = '7e570000-0000-4000-8000-000000000088'$q$, 'nie', 'kierownik nie przepisuje swojego raportu braków na innego kierownika'),
  ('pos_shortage_reports', 'pos_leader', 'DELETE', $q$delete from public.pos_shortage_reports where id = '7e570000-0000-4000-8000-000000000088'$q$, 'tak', 'kierownik usuwa swój raport braków'),
  ('pos_shortage_reports', 'pos_leader', 'DELETE', $q$delete from public.pos_shortage_reports where id = '7e570000-0000-4000-8000-00000000007a'$q$, 'nie', 'kierownik nie usuwa cudzego raportu braków'),
  -- point_employees
  ('point_employees', 'pos_leader', 'SELECT', $q$select 1 from public.point_employees where location_id = 'b0000000-0000-4000-8000-000000000002'$q$, 'tak', 'kierownik widzi pracowników swojego punktu'),
  ('point_employees', 'pos_leader', 'SELECT', $q$select 1 from public.point_employees where id = '7e570000-0000-4000-8000-00000000007b'$q$, 'nie', 'kierownik nie widzi pracowników cudzego punktu'),
  ('point_employees', 'pos_leader_b', 'SELECT', $q$select 1 from public.point_employees where id = '7e570000-0000-4000-8000-00000000007b'$q$, 'tak', 'kierownik B widzi pracowników swojego punktu'),
  -- delivery_points: kierownik punktu
  ('delivery_points', 'pos_leader', 'SELECT', $q$select 1 from public.delivery_points where id = '92000000-0000-4000-8000-000000000002'$q$, 'tak', 'kierownik widzi dostawę do swojego punktu'),
  ('delivery_points', 'pos_leader', 'SELECT', $q$select 1 from public.delivery_points where id = '7e570000-0000-4000-8000-00000000007c'$q$, 'nie', 'kierownik nie widzi dostawy do cudzego punktu'),
  ('delivery_points', 'pos_leader_b', 'SELECT', $q$select 1 from public.delivery_points where id = '7e570000-0000-4000-8000-00000000007c'$q$, 'tak', 'kierownik B widzi dostawę do swojego punktu'),
  ('delivery_points', 'pos_leader', 'UPDATE', $q$update public.delivery_points set recipient_confirmed = true where id = '7e570000-0000-4000-8000-00000000007c'$q$, 'nie', 'kierownik nie potwierdza dostawy do cudzego punktu'),
  ('delivery_points', 'pos_leader', 'UPDATE', $q$update public.delivery_points set location_id = 'b0000000-0000-4000-8000-000000000003' where id = '92000000-0000-4000-8000-000000000002'$q$, 'nie', 'kierownik nie przepisuje dostawy swojego punktu na cudzy punkt'),
  -- delivery_points: klient B2B
  ('delivery_points', 'b2b_client', 'SELECT', $q$select 1 from public.delivery_points where id = '92000000-0000-4000-8000-000000000001'$q$, 'tak', 'klient B2B widzi dostawę do swojej lokalizacji'),
  ('delivery_points', 'b2b_client', 'SELECT', $q$select 1 from public.delivery_points where id = '7e570000-0000-4000-8000-000000000082'$q$, 'nie', 'klient B2B nie widzi dostawy do lokalizacji innego klienta'),
  ('delivery_points', 'b2b_client_b', 'SELECT', $q$select 1 from public.delivery_points where id = '7e570000-0000-4000-8000-000000000082'$q$, 'tak', 'klient B widzi dostawę do swojej lokalizacji'),
  ('delivery_points', 'b2b_client', 'UPDATE', $q$update public.delivery_points set recipient_confirmed = true where id = '7e570000-0000-4000-8000-000000000082'$q$, 'nie', 'klient B2B nie potwierdza dostawy innego klienta'),
  ('delivery_points', 'b2b_client', 'UPDATE', $q$update public.delivery_points set location_id = '7e570000-0000-4000-8000-000000000062' where id = '92000000-0000-4000-8000-000000000001'$q$, 'nie', 'klient B2B nie przepisuje swojej dostawy na lokalizację innego klienta'),
  -- delivery_points: kierowca (przepisanie na innego kierowcę: rls_luki.sql)
  ('delivery_points', 'driver', 'SELECT', $q$select 1 from public.delivery_points where id = '92000000-0000-4000-8000-000000000001'$q$, 'tak', 'kierowca widzi swoją dostawę'),
  -- N16 (issue #223, ADR-040 pkt 2, W-86/K5): kierowca czyta trasy wszystkich kierowców jak logistyk (do N16: 'nie').
  ('delivery_points', 'driver', 'SELECT', $q$select 1 from public.delivery_points where id = '92000000-0000-4000-8000-000000000003'$q$, 'tak', 'kierowca widzi dostawę innego kierowcy (N16, W-86/K5)'),
  ('delivery_points', 'logistics_kierowca_b', 'SELECT', $q$select 1 from public.delivery_points where id = '92000000-0000-4000-8000-000000000003'$q$, 'tak', 'kierowca B (logistyk) widzi swoją dostawę'),
  ('delivery_points', 'driver', 'UPDATE', $q$update public.delivery_points set status = 'delivered' where id = '92000000-0000-4000-8000-000000000003'$q$, 'nie', 'kierowca nie zmienia dostawy innego kierowcy'),
  -- delivery_items
  ('delivery_items', 'pos_leader', 'SELECT', $q$select 1 from public.delivery_items where id = '7e570000-0000-4000-8000-000000000089'$q$, 'tak', 'kierownik widzi pozycję dostawy do swojego punktu'),
  ('delivery_items', 'pos_leader', 'SELECT', $q$select 1 from public.delivery_items where id = '7e570000-0000-4000-8000-00000000007d'$q$, 'nie', 'kierownik nie widzi pozycji dostawy do cudzego punktu'),
  ('delivery_items', 'pos_leader_b', 'SELECT', $q$select 1 from public.delivery_items where id = '7e570000-0000-4000-8000-00000000007d'$q$, 'tak', 'kierownik B widzi pozycję dostawy do swojego punktu'),
  ('delivery_items', 'b2b_client', 'SELECT', $q$select 1 from public.delivery_items where id = '7e570000-0000-4000-8000-00000000008a'$q$, 'tak', 'klient B2B widzi pozycję dostawy do swojej lokalizacji'),
  ('delivery_items', 'b2b_client', 'SELECT', $q$select 1 from public.delivery_items where id = '7e570000-0000-4000-8000-00000000007d'$q$, 'nie', 'klient B2B nie widzi pozycji cudzej dostawy'),
  ('delivery_items', 'driver', 'SELECT', $q$select 1 from public.delivery_items where id = '7e570000-0000-4000-8000-000000000089'$q$, 'tak', 'kierowca widzi pozycję swojej dostawy'),
  -- N16 (issue #223, ADR-040 pkt 3, W-86/K5): pozycje wszystkich tras dla panelu logistyki (do N16: 'nie').
  ('delivery_items', 'driver', 'SELECT', $q$select 1 from public.delivery_items where id = '7e570000-0000-4000-8000-00000000007d'$q$, 'tak', 'kierowca widzi pozycję dostawy innego kierowcy (N16, W-86/K5)'),
  -- b2b_orders
  ('b2b_orders', 'b2b_client', 'SELECT', $q$select 1 from public.b2b_orders where id = 'e0000000-0000-4000-8000-000000000001'$q$, 'tak', 'klient B2B widzi swoje zamówienie'),
  ('b2b_orders', 'b2b_client', 'SELECT', $q$select 1 from public.b2b_orders where id = '7e570000-0000-4000-8000-00000000007e'$q$, 'nie', 'klient B2B nie widzi zamówienia innego klienta B2B'),
  ('b2b_orders', 'b2b_client_b', 'SELECT', $q$select 1 from public.b2b_orders where id = '7e570000-0000-4000-8000-00000000007e'$q$, 'tak', 'klient B widzi swoje zamówienie'),
  ('b2b_orders', 'b2b_client', 'INSERT', $q$insert into public.b2b_orders (client_id, status) values (auth.uid(), 'submitted')$q$, 'tak', 'klient B2B zakłada zamówienie na siebie'),
  ('b2b_orders', 'b2b_client', 'INSERT', $q$insert into public.b2b_orders (client_id, status) values ('7e570000-0000-4000-8000-000000000061', 'submitted')$q$, 'nie', 'klient B2B nie zakłada zamówienia z podrobionym client_id'),
  ('b2b_orders', 'b2b_client', 'UPDATE', $q$update public.b2b_orders set notes = 'rls' where id = 'e0000000-0000-4000-8000-000000000001'$q$, 'nie', 'W-26 (N5, ADR-017): klient B2B nie zmienia swojego złożonego zamówienia (tylko anuluje; odmowa strażnika 42501)'),
  ('b2b_orders', 'b2b_client', 'UPDATE', $q$update public.b2b_orders set notes = 'rls' where id = '7e570000-0000-4000-8000-00000000007e'$q$, 'nie', 'klient B2B nie zmienia zamówienia innego klienta'),
  ('b2b_orders', 'b2b_client', 'UPDATE', $q$update public.b2b_orders set client_id = '7e570000-0000-4000-8000-000000000061' where id = 'e0000000-0000-4000-8000-000000000001'$q$, 'nie', 'klient B2B nie przepisuje swojego zamówienia na innego klienta'),
  ('b2b_orders', 'b2b_client', 'UPDATE', $q$update public.b2b_orders set notes = 'rls' where id = 'e0000000-0000-4000-8000-000000000005'$q$, 'nie', 'klient B2B nie zmienia swojego zamówienia dostarczonego'),
  -- b2b_order_items
  ('b2b_order_items', 'b2b_client', 'SELECT', $q$select 1 from public.b2b_order_items where id = '7e570000-0000-4000-8000-00000000008d'$q$, 'tak', 'klient B2B widzi pozycję swojego zamówienia'),
  ('b2b_order_items', 'b2b_client', 'SELECT', $q$select 1 from public.b2b_order_items where id = '7e570000-0000-4000-8000-00000000007f'$q$, 'nie', 'klient B2B nie widzi pozycji zamówienia innego klienta'),
  ('b2b_order_items', 'b2b_client_b', 'SELECT', $q$select 1 from public.b2b_order_items where id = '7e570000-0000-4000-8000-00000000007f'$q$, 'tak', 'klient B widzi pozycję swojego zamówienia'),
  ('b2b_order_items', 'b2b_client', 'INSERT', $q$insert into public.b2b_order_items (order_id, flavor_id, quantity, price) select '7e570000-0000-4000-8000-00000000007e', id, 1, price from public.flavors where slug = 'smietanka'$q$, 'nie', 'klient B2B nie dopisuje pozycji do zamówienia innego klienta B2B'),
  -- b2b_reservations
  ('b2b_reservations', 'b2b_client', 'SELECT', $q$select 1 from public.b2b_reservations where id = '7e570000-0000-4000-8000-00000000008e'$q$, 'tak', 'klient B2B widzi rezerwację swojego zamówienia'),
  ('b2b_reservations', 'b2b_client', 'SELECT', $q$select 1 from public.b2b_reservations where id = '7e570000-0000-4000-8000-000000000080'$q$, 'nie', 'klient B2B nie widzi rezerwacji zamówienia innego klienta'),
  ('b2b_reservations', 'b2b_client_b', 'SELECT', $q$select 1 from public.b2b_reservations where id = '7e570000-0000-4000-8000-000000000080'$q$, 'tak', 'klient B widzi rezerwację swojego zamówienia'),
  ('b2b_reservations', 'b2b_client', 'INSERT', $q$insert into public.b2b_reservations (order_id, flavor_id, quantity) select 'e0000000-0000-4000-8000-000000000001', id, 1 from public.flavors where slug = 'smietanka'$q$, 'nie', 'W-12 (N3, ADR-010 pkt 3): klient B2B nie tworzy rezerwacji wprost, także do swojego zamówienia (rezerwacje zapisuje submit_b2b_order)'),
  ('b2b_reservations', 'b2b_client', 'INSERT', $q$insert into public.b2b_reservations (order_id, flavor_id, quantity) select '7e570000-0000-4000-8000-00000000007e', id, 1 from public.flavors where slug = 'smietanka'$q$, 'nie', 'klient B2B nie rezerwuje do zamówienia innego klienta'),
  ('b2b_reservations', 'b2b_client', 'UPDATE', $q$update public.b2b_reservations set is_active = false where id = '7e570000-0000-4000-8000-000000000080'$q$, 'nie', 'klient B2B nie zmienia rezerwacji innego klienta B2B'),
  ('b2b_reservations', 'b2b_client', 'UPDATE', $q$update public.b2b_reservations set order_id = '7e570000-0000-4000-8000-00000000007e' where id = '7e570000-0000-4000-8000-00000000008e'$q$, 'nie', 'klient B2B nie przepisuje swojej rezerwacji na zamówienie innego klienta'),
  -- b2b_allocations
  ('b2b_allocations', 'b2b_client', 'SELECT', $q$select 1 from public.b2b_allocations where client_id = 'a0000000-0000-4000-8000-000000000008'$q$, 'tak', 'klient B2B widzi swoje alokacje'),
  ('b2b_allocations', 'b2b_client', 'SELECT', $q$select 1 from public.b2b_allocations where id = '7e570000-0000-4000-8000-000000000081'$q$, 'nie', 'klient B2B nie widzi alokacji innego klienta'),
  ('b2b_allocations', 'b2b_client_b', 'SELECT', $q$select 1 from public.b2b_allocations where id = '7e570000-0000-4000-8000-000000000081'$q$, 'tak', 'klient B widzi swoją alokację'),
  -- inventory_moves: zmiana własnych ruchów produkcyjnych
  ('inventory_moves', 'production_manager', 'UPDATE', $q$update public.inventory_moves set notes = 'rls' where id = '7e570000-0000-4000-8000-00000000008c'$q$, 'tak', 'kierownik produkcji zmienia swój ruch produkcyjny'),
  ('inventory_moves', 'production_manager', 'UPDATE', $q$update public.inventory_moves set notes = 'rls' where id = '7e570000-0000-4000-8000-000000000083'$q$, 'nie', 'kierownik produkcji nie zmienia ruchu produkcyjnego innego kierownika'),
  ('inventory_moves', 'production_manager_b', 'UPDATE', $q$update public.inventory_moves set notes = 'rls' where id = '7e570000-0000-4000-8000-000000000083'$q$, 'tak', 'kierownik produkcji B zmienia swój ruch produkcyjny'),
  ('inventory_moves', 'production_manager', 'UPDATE', $q$update public.inventory_moves set created_by = '7e570000-0000-4000-8000-000000000063' where id = '7e570000-0000-4000-8000-00000000008c'$q$, 'nie', 'kierownik produkcji nie przepisuje swojego ruchu na innego kierownika'),
  -- profiles (cudzy profil: rls_luki.sql)
  ('profiles', 'pos_leader', 'SELECT', $q$select 1 from public.profiles where user_id = auth.uid()$q$, 'tak', 'użytkownik widzi własny profil'),
  ('profiles', 'pos_leader', 'SELECT', $q$select 1 from public.profiles where user_id = '7e570000-0000-4000-8000-000000000060'$q$, 'nie', 'kierownik punktu nie widzi profilu innego kierownika'),
  ('profiles', 'pos_leader', 'UPDATE', $q$update public.profiles set user_id = '7e570000-0000-4000-8000-0000000000ff' where user_id = auth.uid()$q$, 'nie', 'użytkownik nie przepisuje swojego profilu na inne konto'),
  -- user_roles (eskalacja ról: rls_luki.sql)
  ('user_roles', 'pos_leader', 'SELECT', $q$select 1 from public.user_roles where user_id = auth.uid()$q$, 'tak', 'użytkownik widzi swoją rolę'),
  ('user_roles', 'pos_leader', 'SELECT', $q$select 1 from public.user_roles where user_id = '7e570000-0000-4000-8000-000000000060'$q$, 'nie', 'kierownik punktu nie widzi roli innego kierownika');

create function pg_temp.sprawdz() returns setof text language plpgsql as $$
declare
  p record;
begin
  for p in select * from proby order by lp loop
    return next is(pg_temp.dostep(p.kto, p.zapytanie, p.operacja = 'SELECT'), p.oczekiwane,
      format('%s %s jako %s: %s', p.tabela, p.operacja, p.kto, p.opis));
  end loop;
end
$$;

select plan(1 + (select count(*)::int from proby));

-- Każda tabela z polityką właścicielską ma tu próby (nowa polityka tego typu bez testu czerwieni plik).
select set_eq(
  $$select distinct tablename::text from pg_policies where schemaname = 'public'
      and regexp_replace(coalesce(qual, '') || ' ' || coalesce(with_check, ''), '\s+', ' ', 'g')
          ~ '((client_id|created_by|reported_by|driver_id|user_id) = auth\.uid\(\)|auth\.uid\(\) = user_id|_for_location\(auth\.uid\(\))'$$,
  $$select distinct tabela from proby$$,
  'próby własności obejmują dokładnie tabele z politykami właścicielskimi'
);

select * from pg_temp.sprawdz();

select * from finish();
rollback;
