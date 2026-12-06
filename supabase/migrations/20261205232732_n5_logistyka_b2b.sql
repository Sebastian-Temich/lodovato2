-- N5 (issue #55): logistyka a zamówienia hurtowe. ADR-016 (11 polityk logistyki i kierowcy), ADR-017
-- (strażnik przejść stanu i kolumn zamówień B2B), ADR-018 (jedna migracja zgodna wstecz).
--
-- Zgodność wstecz: migracja nie zmienia tabel, kolumn, CHECK, istniejących polityk ani funkcji public.
-- Dodaje uprawnienia, których ekrany logistyki i kierowcy już używają, i zawęża tylko zapisy wprost,
-- których ekrany nie wykonują (logistyka i kierowca: inne zmiany niż stan do przodu; klient: inne niż
-- anulowanie). Ponowne `supabase db reset` przechodzi (`create or replace`, `if exists`).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable.
--
-- Cofnięcie: nowa migracja z `drop trigger if exists straz_zamowien_b2b on public.b2b_orders`,
-- `drop policy if exists` 11 polityk „(N5)”, `drop function if exists private.straz_zamowien_b2b()` i
-- `drop function if exists private.zamowienia_kierowcy()` (w tej kolejności). Tej migracji nie
-- edytuje się po scaleniu.

-- ---------------------------------------------------------------------------------------------
-- (a) Zamówienia z punktów trasy kierowcy (ADR-016 pkt 2, W-22 R3, W-23 R4 i R6). SECURITY DEFINER,
-- bo czyta transfer_orders i delivery_points z RLS (bez rekursji polityk i bez sumowania polityk
-- delivery_points dla każdego wiersza zamówienia). Zwraca tylko identyfikatory zamówień wołającego.
-- ---------------------------------------------------------------------------------------------
create or replace function private.zamowienia_kierowcy()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select t.order_id
  from public.transfer_orders t
  join public.delivery_points d on d.transfer_order_id = t.id
  where t.recipient_type = 'b2b'
    and t.order_id is not null
    and d.driver_id = (select auth.uid())
$$;

revoke all on function private.zamowienia_kierowcy() from public, anon;
grant execute on function private.zamowienia_kierowcy() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- (b) 11 polityk `to authenticated` (ADR-016 pkt 1–4). Warunek aktualnej roli w postaci
-- (select public.has_role((select auth.uid()), …)): initplan raz na zapytanie.
-- ---------------------------------------------------------------------------------------------

-- 1. Zamówienia hurtowe dla logistyki (W-22, W-23). Przejścia i kolumny rozstrzyga strażnik (c).
drop policy if exists "Logistics view orders (N5)" on public.b2b_orders;
create policy "Logistics view orders (N5)" on public.b2b_orders
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'logistics'::public.app_role)));

drop policy if exists "Logistics view order items (N5)" on public.b2b_order_items;
create policy "Logistics view order items (N5)" on public.b2b_order_items
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'logistics'::public.app_role)));

drop policy if exists "Logistics update order status (N5)" on public.b2b_orders;
create policy "Logistics update order status (N5)" on public.b2b_orders
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'logistics'::public.app_role)))
  with check ((select public.has_role((select auth.uid()), 'logistics'::public.app_role)));

-- 2. Zamówienie z punktu trasy kierowcy (W-23 R4, R6). Podzapytanie nieskorelowane (hashed subplan).
drop policy if exists "Drivers view route orders (N5)" on public.b2b_orders;
create policy "Drivers view route orders (N5)" on public.b2b_orders
  for select to authenticated
  using (
    (select public.has_role((select auth.uid()), 'driver'::public.app_role))
    and id in (select private.zamowienia_kierowcy())
  );

drop policy if exists "Drivers update route orders (N5)" on public.b2b_orders;
create policy "Drivers update route orders (N5)" on public.b2b_orders
  for update to authenticated
  using (
    (select public.has_role((select auth.uid()), 'driver'::public.app_role))
    and id in (select private.zamowienia_kierowcy())
  )
  with check (
    (select public.has_role((select auth.uid()), 'driver'::public.app_role))
    and id in (select private.zamowienia_kierowcy())
  );

-- 3. Przypisanie trasy (W-24). Bez UPDATE i DELETE dla logistyki (R6).
drop policy if exists "Logistics create transfers (N5)" on public.transfer_orders;
create policy "Logistics create transfers (N5)" on public.transfer_orders
  for insert to authenticated
  with check (
    (select public.has_role((select auth.uid()), 'logistics'::public.app_role))
    and created_by = (select auth.uid())
    and recipient_type in ('b2b', 'pos')
  );

drop policy if exists "Logistics create transfer items (N5)" on public.transfer_order_items;
create policy "Logistics create transfer items (N5)" on public.transfer_order_items
  for insert to authenticated
  with check (
    (select public.has_role((select auth.uid()), 'logistics'::public.app_role))
    and exists (
      select 1 from public.transfer_orders t
      where t.id = transfer_order_id and t.created_by = (select auth.uid())
    )
  );

drop policy if exists "Logistics create deliveries (N5)" on public.delivery_points;
create policy "Logistics create deliveries (N5)" on public.delivery_points
  for insert to authenticated
  with check (
    (select public.has_role((select auth.uid()), 'logistics'::public.app_role))
    and exists (
      select 1 from public.transfer_orders t
      where t.id = transfer_order_id and t.created_by = (select auth.uid())
    )
    and (
      public.has_role(driver_id, 'driver'::public.app_role)
      or public.has_role(driver_id, 'logistics'::public.app_role)
    )
  );

drop policy if exists "Logistics create delivery items (N5)" on public.delivery_items;
create policy "Logistics create delivery items (N5)" on public.delivery_items
  for insert to authenticated
  with check (
    (select public.has_role((select auth.uid()), 'logistics'::public.app_role))
    and exists (
      select 1 from public.delivery_points d
      join public.transfer_orders t on t.id = d.transfer_order_id
      where d.id = delivery_point_id and t.created_by = (select auth.uid())
    )
  );

drop policy if exists "Logistics view deliveries (N5)" on public.delivery_points;
create policy "Logistics view deliveries (N5)" on public.delivery_points
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'logistics'::public.app_role)));

-- 4. Alert dojrzewania (W-25). Bez SELECT, UPDATE i DELETE dla logistyki.
drop policy if exists "Logistics create warning alerts (N5)" on public.alerts;
create policy "Logistics create warning alerts (N5)" on public.alerts
  for insert to authenticated
  with check (
    (select public.has_role((select auth.uid()), 'logistics'::public.app_role))
    and type = 'warning'
    and is_resolved = false
  );

-- ---------------------------------------------------------------------------------------------
-- (c) Strażnik zamówień B2B (ADR-017). Działa tylko dla zapisu wprost z API (current_user =
-- authenticated): submit_b2b_order i trigger rezerwacji działają jako właściciel funkcji, edge
-- function update-b2b-order jako service_role. Zarząd i magazyn jak dziś. Logistyka, kierowca i klient
-- zmieniają tylko stan (updated_at ustawia ekran i trigger update_b2b_orders_updated_at) i tylko
-- przejściami z kart W-23 R2, R4 i W-26; zapis tego samego stanu przechodzi. Komunikaty bez danych
-- osobowych i identyfikatorów. SECURITY INVOKER, żeby current_user był rolą wołającego.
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
  if (select public.is_admin_or_ceo((select auth.uid())))
     or (select public.has_role((select auth.uid()), 'warehouse'::public.app_role)) then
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
  -- Logistyka: tylko do przodu (W-23 R2).
  if (select public.has_role((select auth.uid()), 'logistics'::public.app_role))
     and (OLD.status, NEW.status) in (
       ('submitted', 'accepted'),
       ('accepted', 'ready_for_dispatch'),
       ('accepted', 'in_route'),
       ('ready_for_dispatch', 'in_route'),
       ('in_route', 'delivered')
     ) then
    return NEW;
  end if;
  -- Kierowca: zamówienie z własnego punktu trasy, tylko w drodze → dostarczone (W-23 R4).
  if (select public.has_role((select auth.uid()), 'driver'::public.app_role))
     and OLD.status = 'in_route' and NEW.status = 'delivered'
     and OLD.id in (select private.zamowienia_kierowcy()) then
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

revoke all on function private.straz_zamowien_b2b() from public, anon;
grant execute on function private.straz_zamowien_b2b() to authenticated;

drop trigger if exists straz_zamowien_b2b on public.b2b_orders;
create trigger straz_zamowien_b2b
  before update on public.b2b_orders
  for each row execute function private.straz_zamowien_b2b();
