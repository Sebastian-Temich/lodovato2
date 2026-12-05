-- N3 (issue #43): polityki zapisu ruchów, pozycji, rezerwacji, dostaw i raportów punktu oraz blokada
-- stanu przy równoległych wydaniach. ADR-010 (polityki i strażnicy kolumn), ADR-011 (funkcja stanu
-- SECURITY DEFINER i serializacja wydań), ADR-012 (jedna migracja zgodna wstecz).
--
-- Zgodność wstecz: migracja nie zmienia tabel, kolumn, sygnatur funkcji public ani nazw zostających
-- polityk; zawęża tylko zapisy, których ekrany nie wykonują. Ponowne `supabase db reset` przechodzi
-- (`create or replace`, `if exists`, `alter policy`).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable.
--
-- Cofnięcie: nowa migracja z poprzednią treścią check_negative_stock (20260414220306: INVOKER, bez
-- search_path i blokady), poprzednim WITH CHECK „Operational roles can insert moves” (z b2b_client,
-- 20260415134151), odtworzonymi politykami „Clients create order items” i „Clients create
-- reservations” (20260206140828, 20260305234953), politykami raportów punktu bez WITH CHECK oraz
-- `drop trigger` / `drop function` dwóch strażników. Tej migracji nie edytuje się po scaleniu.

-- ---------------------------------------------------------------------------------------------
-- 1. check_negative_stock (ADR-011): SECURITY DEFINER z pustym search_path liczy pełną ewidencję
-- partii w lokalizacji niezależnie od RLS zapisującego (B-119), a blokada transakcyjna per (partia,
-- lokalizacja wydania) szereguje równoległe wydania (B-609). Nazwa, sygnatura, komunikat i trigger
-- block_negative_stock bez zmian; create or replace zachowuje granty EXECUTE, więc wywołanie wprost
-- dalej kończy się błędem funkcji triggera.
-- ---------------------------------------------------------------------------------------------
create or replace function public.check_negative_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_qty int;
begin
  -- Tylko wydanie (zdjęcie towaru z lokalizacji) może zejść poniżej zera; przychody nie blokują.
  if NEW.from_location is not null then
    -- B-609: drugie wydanie tej samej partii z tej samej lokalizacji czeka na koniec transakcji
    -- pierwszego; zapytanie niżej bierze nowy snapshot i widzi zatwierdzony ruch pierwszego.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
      'inventory_moves:' || NEW.batch_id::text || ':' || NEW.from_location::text, 0));

    select coalesce(sum(qty), 0) into current_qty
    from (
      select quantity as qty from public.inventory_moves
      where batch_id = NEW.batch_id and to_location = NEW.from_location
      union all
      select -quantity as qty from public.inventory_moves
      where batch_id = NEW.batch_id and from_location = NEW.from_location
    ) t;

    if current_qty < 0 then
      raise exception 'Niewystarczający stan magazynowy (Partia: %, Lokalizacja: %)', NEW.batch_id, NEW.from_location;
    end if;
  end if;
  return NEW;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 2. Ruchy magazynowe (ADR-010 pkt 1, W-09): ta sama lista ról bez b2b_client.
-- ---------------------------------------------------------------------------------------------
alter policy "Operational roles can insert moves" on public.inventory_moves
  with check (
    (select public.has_role((select auth.uid()), 'production_manager'))
    or (select public.has_role((select auth.uid()), 'warehouse'))
    or (select public.has_role((select auth.uid()), 'driver'))
    or (select public.has_role((select auth.uid()), 'pos_leader'))
    or (select public.has_role((select auth.uid()), 'logistics'))
    or (select public.is_admin_or_ceo((select auth.uid())))
  );

-- ---------------------------------------------------------------------------------------------
-- 3. Pozycje zamówienia i rezerwacje (ADR-010 pkt 2–3, W-11, W-12): klient nie zapisuje ich wprost.
-- Pozycje i rezerwacje zapisuje submit_b2b_order (SECURITY DEFINER), zmiany zarządu edge function
-- update-b2b-order (service_role); INSERT wprost zostaje w politykach zarządu („Admins manage …”).
-- ---------------------------------------------------------------------------------------------
drop policy if exists "Clients create order items" on public.b2b_order_items;
drop policy if exists "Clients create reservations" on public.b2b_reservations;

-- ---------------------------------------------------------------------------------------------
-- 4. Strażnik rezerwacji klienta (ADR-010 pkt 3, W-12). Działa tylko dla zapisu wprost z API
-- (current_user = authenticated): trigger zwalniający rezerwacje i RPC SECURITY DEFINER działają jako
-- właściciel funkcji, edge functions jako service_role. Zarząd i logistyka bez ograniczeń (polityka
-- „Admins manage reservations”). Klient może tylko zwolnić rezerwację (is_active true → false) albo
-- zapisać wiersz bez zmian (krok 2 anulowania na wierszach zwolnionych już przez trigger).
-- SECURITY INVOKER, żeby current_user był rolą wołającego; tabel nie czyta.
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
     or (select public.has_role((select auth.uid()), 'logistics')) then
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

revoke all on function private.straz_rezerwacji_klienta() from public, anon;
grant execute on function private.straz_rezerwacji_klienta() to authenticated;

drop trigger if exists straz_rezerwacji_klienta on public.b2b_reservations;
create trigger straz_rezerwacji_klienta
  before update on public.b2b_reservations
  for each row execute function private.straz_rezerwacji_klienta();

-- ---------------------------------------------------------------------------------------------
-- 5. Strażnik odbiorcy dostawy (ADR-010 pkt 4, W-13). Odbiorca (kierownik punktu, klient hurtowy)
-- zmienia wyłącznie potwierdzenie odbioru. Kierowca tej dostawy (także logistyk jako kierowca),
-- zarząd, przebiegi SECURITY DEFINER i service_role działają jak dziś. Polityki odbiorców i
-- guard_archive_delivery_points bez zmian.
-- ---------------------------------------------------------------------------------------------
create or replace function private.straz_odbiorcy_dostawy()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user <> 'authenticated' then
    return NEW;
  end if;
  if OLD.driver_id is not distinct from (select auth.uid()) then
    return NEW;
  end if;
  if (select public.is_admin_or_ceo((select auth.uid()))) then
    return NEW;
  end if;
  if (pg_catalog.to_jsonb(NEW) - 'recipient_confirmed' - 'recipient_confirmed_at')
     is distinct from (pg_catalog.to_jsonb(OLD) - 'recipient_confirmed' - 'recipient_confirmed_at') then
    raise exception 'Brak uprawnień do zmiany dostawy (odbiorca potwierdza tylko odbiór)'
      using errcode = '42501';
  end if;
  return NEW;
end;
$$;

revoke all on function private.straz_odbiorcy_dostawy() from public, anon;
grant execute on function private.straz_odbiorcy_dostawy() to authenticated;

drop trigger if exists straz_odbiorcy_dostawy on public.delivery_points;
create trigger straz_odbiorcy_dostawy
  before update on public.delivery_points
  for each row execute function private.straz_odbiorcy_dostawy();

-- ---------------------------------------------------------------------------------------------
-- 6. Raporty punktu (ADR-010 pkt 5, W-14): zapis (INSERT i UPDATE) tylko kierownik tego punktu z
-- aktualną rolą pos_leader albo zarząd. USING bez zmian (odczyt i DELETE autora jak dziś).
-- is_pos_leader_for_location bez zmian; funkcje z public, bo polityki są `to public`.
-- ---------------------------------------------------------------------------------------------
alter policy "POS leader manages own reports" on public.pos_daily_reports
  with check (
    reported_by = (select auth.uid())
    and (
      (
        (select public.has_role((select auth.uid()), 'pos_leader'))
        and public.is_pos_leader_for_location((select auth.uid()), location_id)
      )
      or (select public.is_admin_or_ceo((select auth.uid())))
    )
  );

alter policy "POS leader manages shortage reports" on public.pos_shortage_reports
  with check (
    reported_by = (select auth.uid())
    and (
      (
        (select public.has_role((select auth.uid()), 'pos_leader'))
        and public.is_pos_leader_for_location((select auth.uid()), location_id)
      )
      or (select public.is_admin_or_ceo((select auth.uid())))
    )
  );
