-- N16 (issue #223, T66): kierowca z uprawnieniami logistyka. ADR-040 pkt 1–5 i 7; karta W-86 (R1–R5,
-- K2 część bazy, K3 część matrycy, K4, K5).
--
--   1. private.ma_uprawnienia_logistyki(uuid): jedna funkcja roli panelu logistyki (logistics albo driver);
--   2. polityki RLS, które dawały czynność panelu logistyki tylko roli logistics, dostają tę funkcję
--      (alter policy: nazwa, polecenie i rola `authenticated` bez zmian, reszta warunku bez zmian);
--      straże private.straz_zamowien_b2b, private.straz_zapotrzebowan_punktu i
--      private.straz_rezerwacji_klienta: gałąź logistyka obejmuje kierowcę, bez przejść do delivered
--      (ADR-039 pkt 4);
--   3. nowa polityka SELECT delivery_items dla logistyka i kierowcy (pozycje wszystkich tras);
--   4. public.skompletuj_zapotrzebowanie, public.przypisz_trase, public.lista_kierowcow: create or replace z
--      tą samą sygnaturą, typem wyniku, trybem bezpieczeństwa i treścią poza kontrolą roli wołającego;
--   5. matryca widoków: jednorazowo dozwolony = true dla każdej pary (widok panelu logistyka, driver) z
--      wpisem w historii (kto = NULL: autor to migracja).
--
-- Polityki „własnej trasy” kierowcy (N5, Lovable) zostają: są podzbiorem nowych. Role zostają osobne
-- (W-86 R5): user_roles bez zmian.
--
-- Zgodność wstecz: tylko rozszerzenie uprawnień i nowa funkcja w private; tabele, kolumny, sygnatury i
-- typy wyniku bez zmian. Stara aplikacja działa jak dziś, kierowca dostaje w niej więcej danych w tych
-- samych ekranach. Ponowne `supabase db reset` przechodzi (`create or replace`, `alter policy`,
-- `drop … if exists`, `on conflict`).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable.
--
-- Cofnięcie (ADR-040, „Konsekwencje”; nowa migracja, bez edycji tej):
--   warunki polityk z migracji źródłowych (alter policy … using/with check z has_role(…, 'logistics')):
--     20261205232732_n5_logistyka_b2b.sql (9 polityk „(N5)” logistyki),
--     20260305234953_31eb3c4a-….sql („Admins manage reservations”),
--     20260305230827_44be473e-….sql (pos_requests, pos_request_items, dry_stock_reports, dry_stock_report_items),
--     20260312234055_adb436c5-….sql („Logistics can create request items”),
--     20260311220749_6dc0323d-….sql (pos_inventories, pos_inventory_items, pos_inventory_dry_items,
--       pos_shortage_results, pos_request_shortage_items);
--   drop policy if exists "Logistics view all delivery items (N16)" on public.delivery_items;
--   treść private.straz_zamowien_b2b, private.straz_zapotrzebowan_punktu i public.przypisz_trase z
--     20261218120000_n16_dostawa_odbiorcy.sql; private.straz_rezerwacji_klienta z
--     20261205175255_n3_polityki_zapisu.sql; public.skompletuj_zapotrzebowanie i public.lista_kierowcow z
--     20261206133239_n7_wydanie_i_trasy.sql (create or replace);
--   na końcu drop function if exists private.ma_uprawnienia_logistyki(uuid) i
--     private.n16_wlacz_widoki_kierowcy(); matrycy nie cofamy (administrator ustawia ją na ekranie).

-- ---------------------------------------------------------------------------------------------
-- 1. Funkcja roli (ADR-040 pkt 1). SQL, STABLE, SECURITY DEFINER (has_role czyta user_roles), pusty
-- search_path; EXECUTE tylko authenticated (polityki i straże działają jako authenticated).
-- ---------------------------------------------------------------------------------------------
create or replace function private.ma_uprawnienia_logistyki(_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role(_uid, 'logistics'::public.app_role)
      or public.has_role(_uid, 'driver'::public.app_role)
$$;

comment on function private.ma_uprawnienia_logistyki(uuid) is
  'N16, ADR-040 pkt 1: konto z uprawnieniami panelu logistyki (rola logistics albo driver).';

revoke all on function private.ma_uprawnienia_logistyki(uuid) from public, anon, service_role;
grant execute on function private.ma_uprawnienia_logistyki(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2a. Polityki N5 (ADR-016): zamówienia B2B, zlecenia, przystanki, pozycje i alert dojrzewania. Treść z
-- 20261205232732_n5_logistyka_b2b.sql; zmieniony tylko warunek roli wołającego. Warunek roli kierowcy
-- przystanku (driver_id: driver albo logistics) bez zmian.
-- ---------------------------------------------------------------------------------------------
alter policy "Logistics view orders (N5)" on public.b2b_orders
  using ((select private.ma_uprawnienia_logistyki((select auth.uid()))));

alter policy "Logistics view order items (N5)" on public.b2b_order_items
  using ((select private.ma_uprawnienia_logistyki((select auth.uid()))));

alter policy "Logistics update order status (N5)" on public.b2b_orders
  using ((select private.ma_uprawnienia_logistyki((select auth.uid()))))
  with check ((select private.ma_uprawnienia_logistyki((select auth.uid()))));

alter policy "Logistics create transfers (N5)" on public.transfer_orders
  with check (
    (select private.ma_uprawnienia_logistyki((select auth.uid())))
    and created_by = (select auth.uid())
    and recipient_type in ('b2b', 'pos')
  );

alter policy "Logistics create transfer items (N5)" on public.transfer_order_items
  with check (
    (select private.ma_uprawnienia_logistyki((select auth.uid())))
    and exists (
      select 1 from public.transfer_orders t
      where t.id = transfer_order_id and t.created_by = (select auth.uid())
    )
  );

alter policy "Logistics create deliveries (N5)" on public.delivery_points
  with check (
    (select private.ma_uprawnienia_logistyki((select auth.uid())))
    and exists (
      select 1 from public.transfer_orders t
      where t.id = transfer_order_id and t.created_by = (select auth.uid())
    )
    and (
      public.has_role(driver_id, 'driver'::public.app_role)
      or public.has_role(driver_id, 'logistics'::public.app_role)
    )
  );

alter policy "Logistics create delivery items (N5)" on public.delivery_items
  with check (
    (select private.ma_uprawnienia_logistyki((select auth.uid())))
    and exists (
      select 1 from public.delivery_points d
      join public.transfer_orders t on t.id = d.transfer_order_id
      where d.id = delivery_point_id and t.created_by = (select auth.uid())
    )
  );

alter policy "Logistics view deliveries (N5)" on public.delivery_points
  using ((select private.ma_uprawnienia_logistyki((select auth.uid()))));

alter policy "Logistics create warning alerts (N5)" on public.alerts
  with check (
    (select private.ma_uprawnienia_logistyki((select auth.uid())))
    and type = 'warning'
    and is_resolved = false
  );

-- ---------------------------------------------------------------------------------------------
-- 2b. Rezerwacje B2B (20260305234953): zarząd albo panel logistyki; polityka ALL bez osobnego WITH CHECK
-- (USING działa też jako warunek zapisu), jak dotąd.
-- ---------------------------------------------------------------------------------------------
alter policy "Admins manage reservations" on public.b2b_reservations
  using (
    (select public.is_admin_or_ceo((select auth.uid())))
    or (select private.ma_uprawnienia_logistyki((select auth.uid())))
  );

-- ---------------------------------------------------------------------------------------------
-- 2c. Zapotrzebowania punktów i ich pozycje (20260305230827, 20260312234055, 20260311220749).
-- ---------------------------------------------------------------------------------------------
alter policy "Admin/CEO/Logistics can view all requests" on public.pos_requests
  using (
    (select public.is_admin_or_ceo((select auth.uid())))
    or (select private.ma_uprawnienia_logistyki((select auth.uid())))
  );

alter policy "Admin/CEO/Logistics can update requests" on public.pos_requests
  using (
    (select public.is_admin_or_ceo((select auth.uid())))
    or (select private.ma_uprawnienia_logistyki((select auth.uid())))
  );

alter policy "Admin/CEO/Logistics can view all request items" on public.pos_request_items
  using (
    (select public.is_admin_or_ceo((select auth.uid())))
    or (select private.ma_uprawnienia_logistyki((select auth.uid())))
  );

alter policy "Logistics can create request items" on public.pos_request_items
  with check ((select private.ma_uprawnienia_logistyki((select auth.uid()))));

alter policy "Admin/Logistics can view all request shortage items" on public.pos_request_shortage_items
  using (
    (select public.is_admin_or_ceo((select auth.uid())))
    or (select private.ma_uprawnienia_logistyki((select auth.uid())))
  );

-- ---------------------------------------------------------------------------------------------
-- 2d. Raporty braków suchych i inwentaryzacje punktów (20260305230827, 20260311220749): odczyt.
-- ---------------------------------------------------------------------------------------------
alter policy "Admin/CEO/Logistics can view all dry reports" on public.dry_stock_reports
  using (
    (select public.is_admin_or_ceo((select auth.uid())))
    or (select private.ma_uprawnienia_logistyki((select auth.uid())))
  );

alter policy "Admin/CEO/Logistics can view all dry report items" on public.dry_stock_report_items
  using (
    (select public.is_admin_or_ceo((select auth.uid())))
    or (select private.ma_uprawnienia_logistyki((select auth.uid())))
  );

alter policy "Admin/Logistics can view all inventories" on public.pos_inventories
  using (
    (select public.is_admin_or_ceo((select auth.uid())))
    or (select private.ma_uprawnienia_logistyki((select auth.uid())))
  );

alter policy "Admin/Logistics can view all inventory items" on public.pos_inventory_items
  using (
    exists (
      select 1 from public.pos_inventories i
      where i.id = pos_inventory_items.inventory_id
        and ((select public.is_admin_or_ceo((select auth.uid())))
             or (select private.ma_uprawnienia_logistyki((select auth.uid()))))
    )
  );

alter policy "Admin/Logistics can view all dry inventory items" on public.pos_inventory_dry_items
  using (
    exists (
      select 1 from public.pos_inventories i
      where i.id = pos_inventory_dry_items.inventory_id
        and ((select public.is_admin_or_ceo((select auth.uid())))
             or (select private.ma_uprawnienia_logistyki((select auth.uid()))))
    )
  );

alter policy "Admin/Logistics can view all shortage results" on public.pos_shortage_results
  using (
    exists (
      select 1 from public.pos_inventories i
      where i.id = pos_shortage_results.inventory_id
        and ((select public.is_admin_or_ceo((select auth.uid())))
             or (select private.ma_uprawnienia_logistyki((select auth.uid()))))
    )
  );

-- ---------------------------------------------------------------------------------------------
-- 3. Pozycje dostaw wszystkich tras (ADR-040 pkt 3): logistyk i kierowca czytają pozycje każdego
-- przystanku (polityka „Read delivery items” daje tylko własne przystanki kierowcy). Indeks
-- delivery_items(delivery_point_id) jest od N13.
-- ---------------------------------------------------------------------------------------------
drop policy if exists "Logistics view all delivery items (N16)" on public.delivery_items;
create policy "Logistics view all delivery items (N16)" on public.delivery_items
  for select to authenticated
  using ((select private.ma_uprawnienia_logistyki((select auth.uid()))));

-- ---------------------------------------------------------------------------------------------
-- 2e. Straż zamówień B2B (ADR-040 pkt 2). Treść z 20261218120000_n16_dostawa_odbiorcy.sql; gałąź
-- logistyki obejmuje kierowcę, przejścia bez zmian (bez in_route → delivered, ADR-039 pkt 4).
-- ---------------------------------------------------------------------------------------------
create or replace function private.straz_zamowien_b2b()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user <> 'authenticated' then
    return NEW;
  end if;
  -- Zarząd jak dziś (korekta danych, W-85 Z3).
  if (select public.is_admin_or_ceo((select auth.uid()))) then
    return NEW;
  end if;
  if (pg_catalog.to_jsonb(NEW) - 'status' - 'updated_at')
     is distinct from (pg_catalog.to_jsonb(OLD) - 'status' - 'updated_at') then
    raise exception 'Brak uprawnień do zmiany zamówienia (dozwolona tylko zmiana stanu)'
      using errcode = '42501';
  end if;
  if NEW.status is not distinct from OLD.status then
    return NEW;
  end if;
  -- Panel logistyki (logistyk i kierowca, N16 ADR-040): tylko do przodu (W-23 R2), bez potwierdzenia
  -- dostawy (W-85 R5).
  if (select private.ma_uprawnienia_logistyki((select auth.uid())))
     and (OLD.status, NEW.status) in (
       ('submitted', 'accepted'),
       ('accepted', 'ready_for_dispatch'),
       ('accepted', 'in_route'),
       ('ready_for_dispatch', 'in_route')
     ) then
    return NEW;
  end if;
  -- Klient (N6, ADR-020 pkt 4): własne zamówienie w drodze → dostarczone, powiązane z dostawą
  -- delivered/partial do jego punktu (W-30 R2).
  if (select public.has_role((select auth.uid()), 'b2b_client'::public.app_role))
     and OLD.client_id = (select auth.uid())
     and OLD.status = 'in_route' and NEW.status = 'delivered'
     and OLD.id in (select private.zamowienia_odbiorcy('b2b')) then
    return NEW;
  end if;
  -- Klient: tylko anulowanie własnego złożonego zamówienia (W-26).
  if OLD.client_id = (select auth.uid())
     and OLD.status in ('pending', 'submitted')
     and NEW.status = 'cancelled' then
    return NEW;
  end if;
  raise exception 'Brak uprawnień do tej zmiany stanu zamówienia'
    using errcode = '42501';
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 2f. Straż zapotrzebowań punktu (ADR-040 pkt 2). Treść z 20261218120000_n16_dostawa_odbiorcy.sql;
-- kierowca zmienia zapotrzebowanie jak logistyk, obaj bez ustawienia delivered.
-- ---------------------------------------------------------------------------------------------
create or replace function private.straz_zapotrzebowan_punktu()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user <> 'authenticated' then
    return NEW;
  end if;
  if (select public.is_admin_or_ceo((select auth.uid()))) then
    return NEW;
  end if;
  if (select private.ma_uprawnienia_logistyki((select auth.uid()))) then
    if NEW.status = 'delivered' and OLD.status is distinct from 'delivered' then
      raise exception 'Dostawę potwierdza odbiorca.' using errcode = '42501';
    end if;
    return NEW;
  end if;
  if (pg_catalog.to_jsonb(NEW) - 'status') is distinct from (pg_catalog.to_jsonb(OLD) - 'status') then
    raise exception 'Brak uprawnień do zmiany zapotrzebowania (dozwolona tylko zmiana stanu)'
      using errcode = '42501';
  end if;
  if NEW.status is not distinct from OLD.status then
    return NEW;
  end if;
  if (select public.has_role((select auth.uid()), 'pos_leader'::public.app_role))
     and OLD.status = 'in_route' and NEW.status = 'delivered'
     and OLD.id in (select private.zamowienia_odbiorcy('pos')) then
    return NEW;
  end if;
  raise exception 'Brak uprawnień do tej zmiany stanu zapotrzebowania'
    using errcode = '42501';
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 2g. Straż rezerwacji klienta (N3, ADR-010 pkt 3). Treść z 20261205175255_n3_polityki_zapisu.sql;
-- panel logistyki (logistyk i kierowca) bez ograniczeń, jak polityka „Admins manage reservations” (2b).
-- ---------------------------------------------------------------------------------------------
create or replace function private.straz_rezerwacji_klienta()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user <> 'authenticated' then
    return NEW;
  end if;
  if (select public.is_admin_or_ceo((select auth.uid())))
     or (select private.ma_uprawnienia_logistyki((select auth.uid()))) then
    return NEW;
  end if;
  if (pg_catalog.to_jsonb(NEW) - 'is_active') is distinct from (pg_catalog.to_jsonb(OLD) - 'is_active') then
    raise exception 'Brak uprawnień do zmiany rezerwacji (dozwolone tylko zwolnienie)'
      using errcode = '42501';
  end if;
  if NEW.is_active and not OLD.is_active then
    raise exception 'Brak uprawnień do wznowienia rezerwacji'
      using errcode = '42501';
  end if;
  return NEW;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4a. Kompletacja zapotrzebowania (ADR-040 pkt 4). Treść z 20261206133239_n7_wydanie_i_trasy.sql; zmieniona
-- tylko kontrola roli. Auto wołającego zostaje (kierowca kompletuje na swoje auto, jak logistyk).
-- ---------------------------------------------------------------------------------------------
create or replace function public.skompletuj_zapotrzebowanie(
  _request_id uuid,
  _truck_id uuid,
  _items jsonb,
  _moves jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _mroznia constant uuid := '4e26573c-b007-4136-aea4-c2ba110dcda2';
  _pozycja jsonb;
  _ilosc integer;
  _zmienione integer;
  _stan text;
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not (private.ma_uprawnienia_logistyki(_uid) or public.is_admin_or_ceo(_uid)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.pos_locations l where l.id = _truck_id and l.type = 'truck' and l.leader_id = _uid
  ) then
    raise exception 'NOT_AUTHORIZED:Brak przypisanego pojazdu' using errcode = '42501';
  end if;
  if _items is null or pg_catalog.jsonb_typeof(_items) <> 'array' or pg_catalog.jsonb_array_length(_items) = 0
     or _moves is null or pg_catalog.jsonb_typeof(_moves) <> 'array' or pg_catalog.jsonb_array_length(_moves) = 0 then
    raise exception 'Brak pozycji do kompletacji' using errcode = '22023';
  end if;

  for _pozycja in select e from pg_catalog.jsonb_array_elements(_items) e loop
    _ilosc := (_pozycja->>'quantity')::integer;
    if _ilosc is null or _ilosc <= 0 or _pozycja->>'flavor_id' is null then
      raise exception 'Nieprawidłowa pozycja kompletacji' using errcode = '22023';
    end if;
    insert into public.pos_request_items (request_id, flavor_id, quantity)
    values (_request_id, (_pozycja->>'flavor_id')::uuid, _ilosc);
  end loop;

  for _pozycja in select e from pg_catalog.jsonb_array_elements(_moves) e loop
    _ilosc := (_pozycja->>'quantity')::integer;
    if _ilosc is null or _ilosc <= 0 or _pozycja->>'batch_id' is null then
      raise exception 'Nieprawidłowa pozycja kompletacji' using errcode = '22023';
    end if;
    perform public.safe_dispatch_move(
      (_pozycja->>'batch_id')::uuid, _mroznia, _truck_id, _ilosc, 'dispatch',
      coalesce(_pozycja->>'batch_type', 'full'),
      'Załadunek POS #' || left(_request_id::text, 8), null);
  end loop;

  update public.pos_requests r
  set status = 'ready_for_dispatch'
  where r.id = _request_id and r.status in ('submitted', 'accepted', 'ready_for_dispatch');
  get diagnostics _zmienione = row_count;
  if _zmienione = 0 then
    select r.status into _stan from public.pos_requests r where r.id = _request_id;
    if not found then
      raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
    else
      raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
    end if;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4b. Przypisanie trasy (ADR-040 pkt 4). Treść z 20261218120000_n16_dostawa_odbiorcy.sql (z zapisem
-- truck_id); zmieniona tylko kontrola roli. Towar wychodzi z auta wołającego (kontrola auta zostaje).
-- ---------------------------------------------------------------------------------------------
create or replace function public.przypisz_trase(
  _source text,
  _order_id uuid,
  _driver_id uuid,
  _truck_id uuid,
  _items jsonb,
  _recipient_name text,
  _lat double precision,
  _lng double precision,
  _delivery_date date
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _auto_kierowcy uuid;
  _auto_zrodlowe uuid;
  _cel uuid;
  _adres text := 'Brak adresu';
  _klient uuid;
  _pozycja jsonb;
  _smak uuid;
  _ilosc integer;
  _reszta integer;
  _ile integer;
  _partia record;
  _zlecenie uuid;
  _punkt uuid;
  _zmienione integer;
  _stan text;
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not (private.ma_uprawnienia_logistyki(_uid) or public.is_admin_or_ceo(_uid)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  if _source is null or _source not in ('b2b', 'pos') then
    raise exception 'Nieznane źródło zamówienia' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.pos_locations l where l.id = _truck_id and l.type = 'truck' and l.leader_id = _uid
  ) then
    raise exception 'NOT_AUTHORIZED:Brak przypisanego pojazdu' using errcode = '42501';
  end if;
  if _driver_id is null
     or not (public.has_role(_driver_id, 'driver'::public.app_role)
             or public.has_role(_driver_id, 'logistics'::public.app_role)) then
    raise exception 'NOT_AUTHORIZED:Kierowca bez uprawnień' using errcode = '42501';
  end if;
  select l.id into _auto_kierowcy
  from public.pos_locations l
  where l.type = 'truck' and l.leader_id = _driver_id
  order by (l.id = _truck_id) desc, l.created_at, l.id
  limit 1;
  if _auto_kierowcy is null then
    raise exception 'NOT_AUTHORIZED:Kierowca bez uprawnień' using errcode = '42501';
  end if;
  if _items is null or pg_catalog.jsonb_typeof(_items) <> 'array' or pg_catalog.jsonb_array_length(_items) = 0 then
    raise exception 'Brak pozycji do przypisania' using errcode = '22023';
  end if;

  if _source = 'b2b' then
    select o.client_id into _klient from public.b2b_orders o where o.id = _order_id;
    if not found then
      raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
    end if;
    select l.id, coalesce(l.address, 'Brak adresu') into _cel, _adres
    from public.pos_locations l
    where l.leader_id = _klient and l.type in ('b2b', 'b2b_virtual')
    order by l.created_at, l.id
    limit 1;
  else
    select l.id, coalesce(l.address, 'Brak adresu') into _cel, _adres
    from public.pos_requests r
    join public.pos_locations l on l.id = r.location_id
    where r.id = _order_id;
    if not exists (select 1 from public.pos_requests r where r.id = _order_id) then
      raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
    end if;
  end if;
  _adres := coalesce(_adres, 'Brak adresu');

  insert into public.transfer_orders (recipient_id, recipient_name, recipient_type, created_by, order_id)
  values (_cel, _recipient_name, _source, _uid, _order_id)
  returning id into _zlecenie;

  -- N16 (ADR-039 pkt 1): auto kierowcy zapisane w przystanku.
  insert into public.delivery_points
    (driver_id, truck_id, name, address, location_id, delivery_date, transfer_order_id, lat, lng)
  values (_driver_id, _auto_kierowcy, _recipient_name, _adres, _cel, _delivery_date, _zlecenie, _lat, _lng)
  returning id into _punkt;

  _auto_zrodlowe := _truck_id;
  for _pozycja in select e from pg_catalog.jsonb_array_elements(_items) e loop
    _ilosc := (_pozycja->>'quantity')::integer;
    _smak := (_pozycja->>'flavor_id')::uuid;
    if _ilosc is null or _ilosc <= 0 or _smak is null then
      raise exception 'Nieprawidłowa pozycja przypisania' using errcode = '22023';
    end if;
    _reszta := _ilosc;
    for _partia in
      select s.batch_id, s.current_qty::integer as ilosc, s.flavor_name
      from public.current_stock s
      where s.location_id = _auto_zrodlowe and s.flavor_id = _smak
        and s.batch_status = 'active' and s.current_qty > 0
      order by s.production_date, s.batch_id
    loop
      exit when _reszta <= 0;
      _ile := least(_reszta, _partia.ilosc);
      if _auto_kierowcy <> _truck_id then
        insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, created_by, notes)
        values (_partia.batch_id, _truck_id, _auto_kierowcy, _ile, 'transfer', _uid,
                'Transfer logistyk → kierowca (' || coalesce(_recipient_name, '') || ')');
      end if;
      insert into public.delivery_items (delivery_point_id, flavor_id, batch_id, quantity)
      values (_punkt, _smak, _partia.batch_id, _ile);
      insert into public.transfer_order_items (transfer_order_id, batch_id, flavor_name, quantity)
      values (_zlecenie, _partia.batch_id, coalesce(_partia.flavor_name, '?'), _ile);
      _reszta := _reszta - _ile;
    end loop;
    if _reszta > 0 then
      raise exception 'Brak wystarczającego stanu na aucie' using errcode = 'P0001';
    end if;
  end loop;

  if _source = 'b2b' then
    update public.b2b_orders o
    set status = 'in_route', updated_at = now()
    where o.id = _order_id and o.status in ('accepted', 'ready_for_dispatch', 'in_route');
    get diagnostics _zmienione = row_count;
    if _zmienione = 0 then
      select o.status into _stan from public.b2b_orders o where o.id = _order_id;
    end if;
  else
    update public.pos_requests r
    set status = 'in_route'
    where r.id = _order_id and r.status in ('accepted', 'ready_for_dispatch', 'in_route');
    get diagnostics _zmienione = row_count;
    if _zmienione = 0 then
      select r.status into _stan from public.pos_requests r where r.id = _order_id;
    end if;
  end if;
  if _zmienione = 0 then
    if _stan is null then
      raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
    end if;
    raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
  end if;

  return _zlecenie;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4c. Lista kierowców (ADR-040 pkt 4): logistyk, kierowca, magazyn i zarząd. Treść z
-- 20261206133239_n7_wydanie_i_trasy.sql; zmieniona tylko kontrola roli.
-- ---------------------------------------------------------------------------------------------
create or replace function public.lista_kierowcow()
returns table (user_id uuid, name text, truck_id uuid, truck_name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not (private.ma_uprawnienia_logistyki(_uid)
          or public.has_role(_uid, 'warehouse'::public.app_role)
          or public.is_admin_or_ceo(_uid)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;

  return query
  select l.leader_id, p.name, l.id, l.name
  from public.pos_locations l
  left join public.profiles p on p.user_id = l.leader_id
  where l.type = 'truck'
    and l.leader_id is not null
    and exists (
      select 1 from public.user_roles r
      where r.user_id = l.leader_id and r.role in ('driver'::public.app_role, 'logistics'::public.app_role)
    )
  order by l.name, l.id;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. Matryca widoków (ADR-040 pkt 5, W-86 Z5, K4). Każda para (widok panelu logistyka z rolą logistics,
-- driver) dozwolona; brakująca para dopisana, wyłączona włączona. Jeden wpis historii na każdą zmianę
-- (kto = NULL: zmiana migracji, nie konta). Pary innych ról bez zmian. Treść w funkcji private bez
-- grantów (tylko właściciel bazy), żeby test pgTAP sprawdził ją na swoich danych; migracja woła ją raz.
-- Zwraca liczbę zmienionych par.
-- ---------------------------------------------------------------------------------------------
create or replace function private.n16_wlacz_widoki_kierowcy()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _zmienione integer;
begin
  with pary as (
    select u.widok
    from public.uprawnienia_widokow u
    where u.rola = 'logistics'::public.app_role and u.widok like 'logistyka.%'
  ),
  stare as (
    select p.widok, coalesce(k.dozwolony, false) as stara
    from pary p
    left join public.uprawnienia_widokow k on k.widok = p.widok and k.rola = 'driver'::public.app_role
    where k.dozwolony is distinct from true
  ),
  zapisane as (
    insert into public.uprawnienia_widokow (widok, rola, dozwolony, zmieniono)
    select s.widok, 'driver'::public.app_role, true, pg_catalog.now() from stare s
    on conflict (widok, rola) do update set dozwolony = true, zmieniono = excluded.zmieniono
    returning widok
  )
  insert into public.uprawnienia_widokow_historia (kto, widok, rola, stara, nowa)
  select null, s.widok, 'driver'::public.app_role, s.stara, true
  from stare s
  join zapisane z on z.widok = s.widok
  order by s.widok;
  get diagnostics _zmienione = row_count;
  return _zmienione;
end;
$$;

revoke all on function private.n16_wlacz_widoki_kierowcy() from public, anon, authenticated, service_role;

select private.n16_wlacz_widoki_kierowcy();
