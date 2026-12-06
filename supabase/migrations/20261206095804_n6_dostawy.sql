-- N6 (issue #61): dostawy i potwierdzanie odbioru. ADR-019 (stany punktu trasy, strażnik potwierdzenia
-- odbioru), ADR-020 (odbiorca domyka powiązane zapotrzebowanie i zamówienie), ADR-021 (jedna migracja
-- zgodna wstecz, kolejność (a)–(f)).
--
-- Zgodność wstecz: migracja nie dodaje tabel ani kolumn i nie zmienia istniejących polityk ani funkcji
-- public. Poszerza CHECK stanów punktu trasy (istniejące wiersze go spełniają), dodaje dwie polityki
-- UPDATE dla odbiorców, trzy funkcje w private, dwa triggery BEFORE UPDATE i jedno przejście w
-- strażniku N5. Stara wersja ekranu działa: potwierdzenie odbioru wysłane przez kierowcę punktu jest
-- pomijane bez błędu (ADR-019 pkt 2.3). Ponowne `supabase db reset` przechodzi (`if exists`,
-- `create or replace`).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable (ADR-021
-- pkt 6).
--
-- Cofnięcie (ADR-021, „Konsekwencje”): nowa migracja z
--   drop trigger if exists straz_zapotrzebowan_punktu on public.pos_requests;
--   drop trigger if exists straz_potwierdzenia_odbioru on public.delivery_points;
--   drop policy if exists "POS leaders close delivered requests (N6)" on public.pos_requests;
--   drop policy if exists "B2B clients close delivered orders (N6)" on public.b2b_orders;
--   treść private.straz_zamowien_b2b() z migracji 20261205232732_n5_logistyka_b2b.sql (create or replace);
--   drop function if exists private.straz_zapotrzebowan_punktu();
--   drop function if exists private.straz_potwierdzenia_odbioru();
--   drop function if exists private.zamowienia_odbiorcy(text);
-- a CHECK ('pending','delivered') dopiero po decyzji właściciela o wierszach partial i failed. Tej
-- migracji nie edytuje się po scaleniu.

-- ---------------------------------------------------------------------------------------------
-- (a) Stany punktu trasy (ADR-019 pkt 1, W-28). Nazwa ograniczenia z CHECK kolumny w migracji
-- 20260206140828 (potwierdzona w pg_constraint): delivery_points_status_check.
-- ---------------------------------------------------------------------------------------------
alter table public.delivery_points drop constraint if exists delivery_points_status_check;
alter table public.delivery_points add constraint delivery_points_status_check
  check (status in ('pending', 'delivered', 'partial', 'failed'));

-- ---------------------------------------------------------------------------------------------
-- (b) Strażnik potwierdzenia odbioru (ADR-019 pkt 2, W-29). Osobny trigger po strażniku N3
-- straz_odbiorcy_dostawy (kolejność alfabetyczna; wynik od niej nie zależy). SECURITY INVOKER, żeby
-- current_user był rolą wołającego. Komunikat bez identyfikatorów i danych osobowych.
-- ---------------------------------------------------------------------------------------------
create or replace function private.straz_potwierdzenia_odbioru()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- 1. Wywołania spoza API (service_role, funkcje SECURITY DEFINER, migracje, seed).
  if current_user <> 'authenticated' then
    return NEW;
  end if;
  -- 2. Zarząd jak dziś: potwierdza i cofa.
  if (select public.is_admin_or_ceo((select auth.uid()))) then
    return NEW;
  end if;
  -- 3. Kierowca punktu (także logistyk jako kierowca): potwierdzenie odbioru pominięte bez błędu
  --    (W-29 R1, Z5); stan, data dostawy i podpis zapisują się.
  if OLD.driver_id is not distinct from (select auth.uid()) then
    NEW.recipient_confirmed := OLD.recipient_confirmed;
    NEW.recipient_confirmed_at := OLD.recipient_confirmed_at;
    return NEW;
  end if;
  -- 4. Pozostali (odbiorca, magazyn, konto bez aktualnej roli): bez cofania (W-29 R5).
  if OLD.recipient_confirmed and NEW.recipient_confirmed is false then
    raise exception 'Brak uprawnień do cofnięcia potwierdzenia odbioru'
      using errcode = '42501';
  end if;
  -- Powtórne potwierdzenie albo zapis bez potwierdzenia: pierwsza data potwierdzenia zostaje.
  if NEW.recipient_confirmed is not distinct from OLD.recipient_confirmed then
    NEW.recipient_confirmed_at := OLD.recipient_confirmed_at;
  end if;
  return NEW;
end;
$$;

revoke all on function private.straz_potwierdzenia_odbioru() from public, anon;
grant execute on function private.straz_potwierdzenia_odbioru() to authenticated;

drop trigger if exists straz_potwierdzenia_odbioru on public.delivery_points;
create trigger straz_potwierdzenia_odbioru
  before update on public.delivery_points
  for each row execute function private.straz_potwierdzenia_odbioru();

-- ---------------------------------------------------------------------------------------------
-- (c) Zapotrzebowania ('pos') albo zamówienia ('b2b') wołającego powiązane wprost
-- (transfer_orders.order_id) z dostawą delivered albo partial do jego lokalizacji (ADR-020 pkt 1,
-- W-30 R1, R2). SECURITY DEFINER, bo czyta transfer_orders, delivery_points i pos_locations z RLS
-- (bez rekursji polityk). Zwraca tylko identyfikatory wołającego; inna wartość _rodzaj: pusty zbiór.
-- ---------------------------------------------------------------------------------------------
create or replace function private.zamowienia_odbiorcy(_rodzaj text)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select t.order_id
  from public.transfer_orders t
  join public.delivery_points d on d.transfer_order_id = t.id
  join public.pos_locations l on l.id = d.location_id
  where t.recipient_type = _rodzaj
    and t.order_id is not null
    and d.status in ('delivered', 'partial')
    and l.leader_id = (select auth.uid())
    and (
      (_rodzaj = 'pos' and l.type = 'pos')
      or (_rodzaj = 'b2b' and l.type in ('b2b', 'b2b_virtual'))
    )
$$;

revoke all on function private.zamowienia_odbiorcy(text) from public, anon;
grant execute on function private.zamowienia_odbiorcy(text) to authenticated;

-- Indeks pod funkcję (c) (review iteracji 1, sh-kat-baza pkt 7–8, reguła ADR-016 pkt 6): bez niego treść
-- funkcji robi Seq Scan po całym delivery_points przy każdym zapisie odbiorcy (plan EXPLAIN w raporcie
-- T-61). Z indeksem: lokalizacje odbiorcy (mała tabela) → jego punkty trasy → zlecenie po kluczu.
-- Ten sam warunek location_id ma lista „Dostawy do potwierdzenia” (useIncomingDeliveries).
create index if not exists idx_delivery_points_location_id on public.delivery_points (location_id);

-- ---------------------------------------------------------------------------------------------
-- (d) Dwie polityki UPDATE `to authenticated` (ADR-020 pkt 2). Bez warunku stanu: wiersz powiązany jest
-- widoczny do zapisu, a przejście rozstrzyga strażnik (inne przejście to błąd, nie cicha odmowa).
-- Warunek aktualnej roli w postaci (select …): initplan raz na zapytanie; funkcja zbioru jako
-- podzapytanie nieskorelowane (hashed subplan).
-- ---------------------------------------------------------------------------------------------
drop policy if exists "POS leaders close delivered requests (N6)" on public.pos_requests;
create policy "POS leaders close delivered requests (N6)" on public.pos_requests
  for update to authenticated
  using (
    (select public.has_role((select auth.uid()), 'pos_leader'::public.app_role))
    and public.is_pos_leader_for_location((select auth.uid()), location_id)
    and id in (select private.zamowienia_odbiorcy('pos'))
  )
  with check (
    (select public.has_role((select auth.uid()), 'pos_leader'::public.app_role))
    and public.is_pos_leader_for_location((select auth.uid()), location_id)
    and id in (select private.zamowienia_odbiorcy('pos'))
  );

drop policy if exists "B2B clients close delivered orders (N6)" on public.b2b_orders;
create policy "B2B clients close delivered orders (N6)" on public.b2b_orders
  for update to authenticated
  using (
    (select public.has_role((select auth.uid()), 'b2b_client'::public.app_role))
    and client_id = (select auth.uid())
    and id in (select private.zamowienia_odbiorcy('b2b'))
  )
  with check (
    (select public.has_role((select auth.uid()), 'b2b_client'::public.app_role))
    and client_id = (select auth.uid())
    and id in (select private.zamowienia_odbiorcy('b2b'))
  );

-- ---------------------------------------------------------------------------------------------
-- (e) Strażnik zapotrzebowań punktu (ADR-020 pkt 3, W-30 R1, R3, R4). Zarząd i logistyka jak dziś;
-- pozostali zmieniają tylko stan i tylko in_route → delivered powiązanego zapotrzebowania (albo ten sam
-- stan). guard_archive_pos_requests działa jak dziś (odpala się wcześniej).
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
  if (select public.is_admin_or_ceo((select auth.uid())))
     or (select public.has_role((select auth.uid()), 'logistics'::public.app_role)) then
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

revoke all on function private.straz_zapotrzebowan_punktu() from public, anon;
grant execute on function private.straz_zapotrzebowan_punktu() to authenticated;

drop trigger if exists straz_zapotrzebowan_punktu on public.pos_requests;
create trigger straz_zapotrzebowan_punktu
  before update on public.pos_requests
  for each row execute function private.straz_zapotrzebowan_punktu();

-- ---------------------------------------------------------------------------------------------
-- (f) Strażnik zamówień B2B z N5 (ADR-017) z jednym dodatkowym przejściem klienta (ADR-020 pkt 4,
-- W-30 R2): in_route → delivered własnego zamówienia powiązanego z dostawą delivered/partial do jego
-- punktu. Ta sama sygnatura, trigger straz_zamowien_b2b bez zmian; pozostałe kroki jak w N5. Przy
-- cofnięciu N6 przywraca się treść z migracji 20261205232732_n5_logistyka_b2b.sql (bez bloku „Klient
-- (N6)”).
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
