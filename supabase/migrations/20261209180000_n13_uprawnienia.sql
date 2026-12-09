-- N13 (issue #143, T42): uprawnienia N13. ADR-034 pkt 1, 3, 4, 5 (karty W-73, W-78).
--
--   1. public.archiwizuj_rekord: archiwizacja i przywrócenie czterech tabel z guard_archive_columns
--      wyłącznie przez zarząd (admin, ceo), tylko kolumny archiwum (ADR-034 pkt 1; W-73 R1, R3, R4).
--   2. public.is_pos_leader_for_location: warunek aktualnej roli pos_leader obok przypisania do punktu
--      (ADR-034 pkt 3; W-78 R2). Ta sama sygnatura, język SQL, STABLE, SECURITY DEFINER i granty z N4;
--      search_path pusty, nazwy pełne. Polityki i RPC, które jej używają, dostają warunek roli bez
--      osobnych zmian. Własnej kopii warunku przypisania punktu sprzedaży (type = 'pos') bez roli nie
--      ma żadna funkcja: private.zamowienia_odbiorcy('pos') jest wołana tylko razem z has_role pos_leader
--      (polityka i strażnik N6), potwierdz_odbior sprawdza rolę sam (N7), a pozostałe porównania
--      leader_id dotyczą aut i punktów klientów hurtowych.
--   3. Polityka „Operational roles can insert moves”: kierownik punktu tylko z udziałem swojego punktu
--      (ADR-034 pkt 4; W-78 R1, Z2). Pozostałe role bez zmian (treść z N3).
--   4. Magazyn bez zmian zamówień B2B (ADR-034 pkt 5; W-78 R3, Z1): drop polityki „Warehouse can update
--      order status” (jedyna rola: warehouse) i strażnik private.straz_zamowien_b2b() bez wyjątku dla
--      warehouse (reszta treści jak w N6). SELECT b2b_orders dla warehouse zostaje.
--
-- Zgodność wstecz: migracja nie zmienia tabel ani kolumn i nie edytuje wcześniejszych migracji. Stara
-- aplikacja archiwizuje zwykłym UPDATE jak dziś (dla zarządu przy trasie innego kierowcy dalej bez
-- skutku, stan sprzed N13); kierownik punktu zapisuje ruchy swojego punktu (sprzedaż i korekty w
-- usePOS.ts mają from_location albo to_location = punkt); magazyn traci tylko zapis zamówień, którego
-- żaden ekran nie wykonuje (useInventory.ts tylko czyta). Ponowne `supabase db reset` przechodzi
-- (`create or replace`, `if exists`, `alter policy`).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable.
--
-- Cofnięcie (ADR-034, „Konsekwencje”; nowa migracja, bez edycji tej):
--   treść public.is_pos_leader_for_location z 20260416131456 (create or replace, search_path public);
--   WITH CHECK „Operational roles can insert moves” z 20261205175255_n3_polityki_zapisu.sql (alter policy);
--   polityka „Warehouse can update order status” z 20260306002409 (create policy … to authenticated);
--   treść private.straz_zamowien_b2b() z 20261206095804_n6_dostawy.sql (create or replace);
--   public.archiwizuj_rekord zostaje do kolejnego wydania (expand/contract).

-- ---------------------------------------------------------------------------------------------
-- 1. Archiwizacja przez funkcję bazy (ADR-034 pkt 1). SECURITY DEFINER, bo zarząd nie ma polityki
-- UPDATE delivery_points (W-73/K4: bez ogólnego UPDATE). Kolejność kontroli: tabela (22023), rola
-- (42501), argumenty (22023), zapis wyłącznie kolumn archiwum; brak wiersza albo wiersz już w stanie
-- docelowym → P0002 (W-73 R4). Nazwa tabeli tylko z listy, w zapytaniu przez %I. Triggery tabel
-- działają: guard_archive_columns sprawdza is_admin_or_ceo(auth.uid()) jak dziś, a strażnicy N3–N6
-- przepuszczają zapis właściciela funkcji (current_user <> 'authenticated'). Komunikaty bez
-- identyfikatorów i danych osobowych.
-- ---------------------------------------------------------------------------------------------
create or replace function public.archiwizuj_rekord(
  p_tabela text,
  p_id uuid,
  p_archiwizuj boolean,
  p_powod text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _powod text := pg_catalog.btrim(p_powod);
  _id uuid;
  _kiedy timestamptz;
begin
  if p_tabela is null
     or p_tabela not in ('delivery_points', 'b2b_orders', 'pos_requests', 'transfer_orders') then
    raise exception 'Nieobsługiwana tabela archiwizacji.' using errcode = '22023';
  end if;

  if _uid is null or not public.is_admin_or_ceo(_uid) then
    raise exception 'Brak uprawnień do tej operacji.' using errcode = '42501';
  end if;

  if p_archiwizuj is null then
    raise exception 'Brak trybu archiwizacji.' using errcode = '22023';
  end if;

  if p_archiwizuj then
    -- Ta sama reguła co ekran (useArchive: min. 3 znaki) i górna granica długości po stronie bazy.
    if _powod is null or pg_catalog.char_length(_powod) < 3 then
      raise exception 'Powód archiwizacji musi mieć min. 3 znaki' using errcode = '22023';
    end if;
    if pg_catalog.char_length(_powod) > 1000 then
      raise exception 'Powód archiwizacji może mieć najwyżej 1000 znaków' using errcode = '22023';
    end if;
    execute pg_catalog.format(
      'update public.%I set archived_at = pg_catalog.now(), archived_by = $1, archive_reason = $2 '
      'where id = $3 and archived_at is null returning id, archived_at', p_tabela)
      into _id, _kiedy
      using _uid, _powod, p_id;
  else
    execute pg_catalog.format(
      'update public.%I set archived_at = null, archived_by = null, archive_reason = null '
      'where id = $1 and archived_at is not null returning id, archived_at', p_tabela)
      into _id, _kiedy
      using p_id;
  end if;

  if _id is null then
    raise exception 'Nie udało się zarchiwizować: rekord nie istnieje albo nie masz do niego uprawnień.'
      using errcode = 'P0002';
  end if;

  return pg_catalog.jsonb_build_object(
    'id', _id,
    'tabela', p_tabela,
    'zarchiwizowany', p_archiwizuj,
    'archived_at', _kiedy
  );
end;
$$;

comment on function public.archiwizuj_rekord(text, uuid, boolean, text) is
  'N13, ADR-034 pkt 1: archiwizacja (p_archiwizuj = true) albo przywrócenie rekordu delivery_points, b2b_orders, pos_requests lub transfer_orders; tylko admin i ceo, tylko kolumny archiwum.';

-- Grant tylko dla authenticated (ADR-034 pkt 1); domyślne uprawnienia schematu public dają EXECUTE
-- także anon i service_role, więc odbierane są wprost.
revoke all on function public.archiwizuj_rekord(text, uuid, boolean, text) from public, anon, service_role;
grant execute on function public.archiwizuj_rekord(text, uuid, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2. Kierownik punktu: rola w funkcji pomocniczej (ADR-034 pkt 3). Treść jak w 20260416131456 plus
-- warunek has_role; create or replace zachowuje granty N4 (authenticated, service_role; bez PUBLIC i
-- anon).
-- ---------------------------------------------------------------------------------------------
create or replace function public.is_pos_leader_for_location(_user_id uuid, _location_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role(_user_id, 'pos_leader'::public.app_role)
    and exists (
      select 1
      from public.pos_locations
      where id = _location_id
        and leader_id = _user_id
        and type = 'pos'
    )
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Ruchy magazynowe (ADR-034 pkt 4): gałąź pos_leader wymaga punktu kierownika po jednej ze stron
-- ruchu. Pozostałe role jak w N3. RPC zapisujące ruchy (SECURITY DEFINER i INVOKER logistyki, magazynu,
-- kierowcy) bez zmian.
-- ---------------------------------------------------------------------------------------------
alter policy "Operational roles can insert moves" on public.inventory_moves
  with check (
    (select public.has_role((select auth.uid()), 'production_manager'))
    or (select public.has_role((select auth.uid()), 'warehouse'))
    or (select public.has_role((select auth.uid()), 'driver'))
    or (select public.has_role((select auth.uid()), 'logistics'))
    or (select public.is_admin_or_ceo((select auth.uid())))
    or (
      (select public.has_role((select auth.uid()), 'pos_leader'))
      and (
        public.is_pos_leader_for_location((select auth.uid()), from_location)
        or public.is_pos_leader_for_location((select auth.uid()), to_location)
      )
    )
  );

-- ---------------------------------------------------------------------------------------------
-- 4. Magazyn bez zmian zamówień B2B (ADR-034 pkt 5). Polityka z 20260306002409 ma tylko warehouse,
-- więc znika w całości; pozostałe polityki UPDATE b2b_orders (zarząd, logistyka, kierowca, klient) bez
-- zmian. Strażnik: treść z N6 (20261206095804) bez „or has_role(warehouse)” w pierwszym kroku; magazyn
-- z dodatkową rolą przechodzi dalej regułami tej roli.
-- ---------------------------------------------------------------------------------------------
drop policy if exists "Warehouse can update order status" on public.b2b_orders;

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
  -- Zarząd jak dziś. N13 (ADR-034 pkt 5): bez wyjątku dla magazynu.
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
