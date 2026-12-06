-- N7 (issue #68, T17): wydanie z mroźni, załadunek, kompletacja i przypisanie trasy w jednej operacji,
-- lista kierowców z aktualną rolą. ADR-022 (operacje wieloetapowe w funkcjach bazy SECURITY INVOKER,
-- lista_kierowcow jako wyjątek SECURITY DEFINER, kontrola rodzaju ruchu w safe_dispatch_move), ADR-024
-- pkt 1 (migracja _n7_wydanie_i_trasy.sql). Karty: W-37 (B-612), W-38 (B-613).
--
-- Zgodność wstecz: bez nowych tabel, kolumn, indeksów i polityk; istniejące polityki, strażnicy, seed i
-- dane bez zmian. Dodaje pięć funkcji w public: cztery operacje SECURITY INVOKER (polityki N3–N6,
-- strażnicy i trigger stanu działają jak przy zapisie z ekranu) i lista_kierowcow (SECURITY DEFINER,
-- stable, z kontrolą wołającego). safe_dispatch_move: create or replace z tą samą sygnaturą, typem
-- wyniku, SECURITY DEFINER, search_path i treścią N4 plus kontrola rodzaju ruchu (22023) przed
-- blokadą i zapisem; granty z N4 zostają (create or replace ich nie zmienia). Stara wersja ekranu
-- działa jak dziś: zapisuje krok po kroku do tych samych tabel, a safe_dispatch_move z rodzajem
-- 'dispatch' zachowuje się jak w N4. Ponowne `supabase db reset` przechodzi (`create or replace`).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable (ADR-024
-- pkt 9).
--
-- Cofnięcie (ADR-024 pkt 7): nowa migracja z
--   drop function if exists public.lista_kierowcow();
--   drop function if exists public.przypisz_trase(text, uuid, uuid, uuid, jsonb, text, double precision, double precision, date);
--   drop function if exists public.skompletuj_zapotrzebowanie(uuid, uuid, jsonb, jsonb);
--   drop function if exists public.zaladuj_zamowienie_b2b(uuid, uuid, jsonb);
--   drop function if exists public.wydaj_z_mrozni(uuid, integer, uuid, text, text, text, uuid, uuid, date);
--   treść public.safe_dispatch_move z migracji 20261205200013_n4_rpc_i_granty.sql (create or replace).
-- Ekran po cofnięciu zapisuje zapisem zapasowym (PGRST202), a lista kierowców wraca do odczytu jak
-- dziś. Tej migracji nie edytuje się po scaleniu.

-- ---------------------------------------------------------------------------------------------
-- (a) safe_dispatch_move (ADR-022 pkt 5, W-38 Z5, T-49): treść z N4 (migracja
-- 20261205200013_n4_rpc_i_granty.sql) i jedna nowa kontrola zaraz po kontroli roli: _type spoza
-- wartości public.inventory_move_type → 22023 przed blokadą partii i zapisem (wcześniej błąd typu
-- dopiero przy INSERT). Komunikat bez parametrów wywołania.
-- ---------------------------------------------------------------------------------------------
create or replace function public.safe_dispatch_move(
  _batch_id uuid,
  _from_location uuid,
  _to_location uuid,
  _quantity integer,
  _type text,
  _batch_type text default 'full'::text,
  _notes text default null::text,
  _created_by uuid default null::uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  _uid uuid := (select auth.uid());
  _available integer;
  _move_id uuid;
begin
  if _uid is null then
    raise exception 'Not authenticated';
  end if;
  if not (public.has_role(_uid, 'logistics'::public.app_role)
          or public.has_role(_uid, 'driver'::public.app_role)
          or public.is_admin_or_ceo(_uid)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień';
  end if;
  -- N7, ADR-022 pkt 5: nieznany rodzaj ruchu odrzucony przed blokadą i zapisem.
  if _type is null
     or not (_type = any (pg_catalog.enum_range(null::public.inventory_move_type)::text[])) then
    raise exception 'Nieznany rodzaj ruchu' using errcode = '22023';
  end if;

  -- Serialize concurrent dispatches of the same batch
  perform 1 from public.production_batches where id = _batch_id for update;

  -- Step 1: lock relevant ledger rows (no aggregate allowed with FOR UPDATE)
  -- Step 2: aggregate available qty separately
  with locked as (
    select id, quantity, from_location, to_location
    from public.inventory_moves
    where batch_id = _batch_id
      and (to_location = _from_location or from_location = _from_location)
    for update
  )
  select coalesce(sum(
    case
      when to_location = _from_location then quantity
      when from_location = _from_location then -quantity
      else 0
    end
  ), 0)
  into _available
  from locked;

  if _available < _quantity then
    raise exception 'Insufficient stock: available=%, requested=%', _available, _quantity;
  end if;

  insert into public.inventory_moves (
    batch_id, from_location, to_location, quantity, type, batch_type, notes, created_by
  ) values (
    _batch_id, _from_location, _to_location, _quantity, _type::public.inventory_move_type, _batch_type, _notes, _uid
  )
  returning id into _move_id;

  return _move_id;
end;
$function$;

-- ---------------------------------------------------------------------------------------------
-- (b) Wydanie z mroźni w jednej operacji (ADR-022 pkt 1–2, W-37, B-612). SECURITY INVOKER: polityki
-- INSERT transfer_orders, transfer_order_items, inventory_moves, delivery_points, delivery_items i
-- trigger stanu działają jak przy zapisie z ekranu „Wydanie towaru”. Nowe reguły z karty: wołający z
-- rolą magazynu albo zarządu (W-37 R4, K4), kierowca z aktualną rolą driver albo logistics, który
-- prowadzi wskazane auto (W-37 R4, K3; ADR-022 pkt 2). Smak i nazwa smaku z partii. Data punktu trasy
-- przychodzi z ekranu jak dziś (N8). Zwraca id zlecenia.
-- ---------------------------------------------------------------------------------------------
create or replace function public.wydaj_z_mrozni(
  _batch_id uuid,
  _quantity integer,
  _recipient_id uuid,
  _recipient_name text,
  _recipient_type text,
  _recipient_address text,
  _driver_id uuid,
  _truck_id uuid,
  _delivery_date date
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _mroznia constant uuid := '4e26573c-b007-4136-aea4-c2ba110dcda2';
  _flavor_id uuid;
  _flavor_name text;
  _zlecenie uuid;
  _punkt uuid;
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not (public.has_role(_uid, 'warehouse'::public.app_role) or public.is_admin_or_ceo(_uid)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  if _quantity is null or _quantity <= 0 then
    raise exception 'Ilość musi być większa od 0' using errcode = '22023';
  end if;
  if _driver_id is null
     or not (public.has_role(_driver_id, 'driver'::public.app_role)
             or public.has_role(_driver_id, 'logistics'::public.app_role)) then
    raise exception 'NOT_AUTHORIZED:Kierowca bez uprawnień' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.pos_locations l
    where l.id = _truck_id and l.type = 'truck' and l.leader_id = _driver_id
  ) then
    raise exception 'NOT_AUTHORIZED:Kierowca bez uprawnień' using errcode = '42501';
  end if;

  select b.flavor_id, f.name into _flavor_id, _flavor_name
  from public.production_batches b
  left join public.flavors f on f.id = b.flavor_id
  where b.id = _batch_id;
  if not found then
    raise exception 'Nieznana partia' using errcode = 'P0001';
  end if;

  insert into public.transfer_orders (recipient_id, recipient_name, recipient_type, created_by)
  values (_recipient_id, _recipient_name, _recipient_type, _uid)
  returning id into _zlecenie;

  insert into public.transfer_order_items (transfer_order_id, batch_id, flavor_name, quantity)
  values (_zlecenie, _batch_id, coalesce(_flavor_name, 'Unknown'), _quantity);

  insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, created_by)
  values (_batch_id, _mroznia, _truck_id, _quantity, 'transfer', _uid);

  insert into public.delivery_points (driver_id, name, address, location_id, delivery_date, transfer_order_id)
  values (_driver_id, _recipient_name, _recipient_address, _recipient_id, _delivery_date, _zlecenie)
  returning id into _punkt;

  insert into public.delivery_items (delivery_point_id, flavor_id, batch_id, quantity)
  values (_punkt, _flavor_id, _batch_id, _quantity);

  return _zlecenie;
end;
$$;

revoke all on function public.wydaj_z_mrozni(uuid, integer, uuid, text, text, text, uuid, uuid, date) from public, anon;
grant execute on function public.wydaj_z_mrozni(uuid, integer, uuid, text, text, text, uuid, uuid, date) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Wspólne reguły trzech operacji logistyki (W-38):
--   - wołający z aktualną rolą logistyki albo zarządu (W-38 „Brak dostępu”), inaczej 42501;
--   - _truck_id to auto prowadzone przez wołającego (W-38 „Pola i walidacja”), inaczej 42501;
--   - zmiana stanu tylko ze stanów, z których ekran oferuje etap; 0 zmienionych wierszy: bez błędu,
--     gdy wiersz jest widoczny i ma już stan docelowy, P0001 „Stan nie pozwala na zmianę”, gdy jest
--     widoczny w innym stanie, 42501 w pozostałych przypadkach (W-38 R3, Z4; ADR-022 pkt 2). Strażnik
--     zamówień B2B (N5, N6) dalej rozstrzyga przejścia dla logistyki.
-- ---------------------------------------------------------------------------------------------

-- (c) Załadunek zamówienia hurtowego (ADR-022 pkt 1, W-38 R1, K1, B-613): safe_dispatch_move dla każdej
-- pozycji (mroźnia → auto logistyka, rodzaj 'dispatch', notatka jak na ekranie), potem stan in_route.
-- _items: [{"batch_id": uuid, "quantity": int, "batch_type": "full"|"leftover"}].
create or replace function public.zaladuj_zamowienie_b2b(
  _order_id uuid,
  _truck_id uuid,
  _items jsonb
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
  if not (public.has_role(_uid, 'logistics'::public.app_role) or public.is_admin_or_ceo(_uid)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.pos_locations l where l.id = _truck_id and l.type = 'truck' and l.leader_id = _uid
  ) then
    raise exception 'NOT_AUTHORIZED:Brak przypisanego pojazdu' using errcode = '42501';
  end if;
  if _items is null or pg_catalog.jsonb_typeof(_items) <> 'array' or pg_catalog.jsonb_array_length(_items) = 0 then
    raise exception 'Brak pozycji do załadunku' using errcode = '22023';
  end if;

  for _pozycja in select e from pg_catalog.jsonb_array_elements(_items) e loop
    _ilosc := (_pozycja->>'quantity')::integer;
    if _ilosc is null or _ilosc <= 0 or _pozycja->>'batch_id' is null then
      raise exception 'Nieprawidłowa pozycja załadunku' using errcode = '22023';
    end if;
    perform public.safe_dispatch_move(
      (_pozycja->>'batch_id')::uuid, _mroznia, _truck_id, _ilosc, 'dispatch',
      coalesce(_pozycja->>'batch_type', 'full'),
      'Załadunek B2B #' || left(_order_id::text, 8), null);
  end loop;

  update public.b2b_orders o
  set status = 'in_route', updated_at = now()
  where o.id = _order_id and o.status in ('submitted', 'accepted', 'ready_for_dispatch', 'in_route');
  get diagnostics _zmienione = row_count;
  if _zmienione = 0 then
    select o.status into _stan from public.b2b_orders o where o.id = _order_id;
    if not found then
      raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
    elsif _stan is distinct from 'in_route' then
      raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
    end if;
  end if;
end;
$$;

revoke all on function public.zaladuj_zamowienie_b2b(uuid, uuid, jsonb) from public, anon;
grant execute on function public.zaladuj_zamowienie_b2b(uuid, uuid, jsonb) to authenticated;

-- (d) Kompletacja zapotrzebowania punktu (ADR-022 pkt 1, W-38 R1, K2, B-613): pozycje zapotrzebowania,
-- safe_dispatch_move dla każdej partii (rodzaj 'dispatch', notatka jak na ekranie), stan
-- ready_for_dispatch. _items: [{"flavor_id": uuid, "quantity": int}] (pozycje zapotrzebowania);
-- _moves: [{"batch_id": uuid, "quantity": int, "batch_type"?: text}] (partie z mroźni, jak na ekranie).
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
  if not (public.has_role(_uid, 'logistics'::public.app_role) or public.is_admin_or_ceo(_uid)) then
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

revoke all on function public.skompletuj_zapotrzebowanie(uuid, uuid, jsonb, jsonb) from public, anon;
grant execute on function public.skompletuj_zapotrzebowanie(uuid, uuid, jsonb, jsonb) to authenticated;

-- (e) Przypisanie trasy (ADR-022 pkt 1–2, W-38 R2, R4–R6, K3, K4, K6, B-613, T-13): kierowca z aktualną
-- rolą driver albo logistics, który prowadzi auto (inaczej 42501, towar zostaje na aucie logistyka);
-- gdy auto kierowcy jest inne niż auto logistyka: ruchy 'transfer' auto → auto z najstarszych partii
-- (R6, jak dziś); zlecenie z order_id, punkt trasy z pozycjami zlecenia i punktu, stan in_route.
-- Punkt klienta hurtowego: lokalizacja klienta typu b2b albo b2b_virtual, najstarsza (R5, K6); brak
-- punktu: punkt trasy bez lokalizacji i „Brak adresu” jak dziś. Za mało towaru na aucie: P0001 i nic
-- nie zapisane (W-38 „Stany ekranu”). _items: [{"flavor_id": uuid, "quantity": int}] (pozycje jak na
-- ekranie). Nazwa odbiorcy, współrzędne (geokodowanie na ekranie) i data „dziś” przychodzą z ekranu
-- jak dziś. Zwraca id zlecenia.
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
  if not (public.has_role(_uid, 'logistics'::public.app_role) or public.is_admin_or_ceo(_uid)) then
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

  -- Odbiorca: punkt klienta hurtowego (b2b albo b2b_virtual, najstarszy) albo punkt zapotrzebowania.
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

  insert into public.delivery_points
    (driver_id, name, address, location_id, delivery_date, transfer_order_id, lat, lng)
  values (_driver_id, _recipient_name, _adres, _cel, _delivery_date, _zlecenie, _lat, _lng)
  returning id into _punkt;

  -- Towar jest na aucie logistyka; przy innym aucie kierowcy przechodzi na nie ruchem 'transfer'.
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

revoke all on function public.przypisz_trase(text, uuid, uuid, uuid, jsonb, text, double precision, double precision, date) from public, anon;
grant execute on function public.przypisz_trase(text, uuid, uuid, uuid, jsonb, text, double precision, double precision, date) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- (f) Lista kierowców (ADR-022 pkt 3, W-38 R4, K5, T-55): SECURITY DEFINER, bo role innych kont
-- (user_roles) czyta tylko właściciel wiersza i zarząd. Wzorzec ADR-014: pusty search_path, wołający z
-- auth.uid(), kontrola aktualnej roli (logistics, warehouse, zarząd) przed odczytem, komunikat bez
-- parametrów. Wynik jak dziś na ekranie: konto, imię z profilu, auto i jego nazwa; tylko auta, których
-- kierowca ma aktualną rolę driver albo logistics. Bez ról i e-maili.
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
  if not (public.has_role(_uid, 'logistics'::public.app_role)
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

revoke all on function public.lista_kierowcow() from public, anon;
grant execute on function public.lista_kierowcow() to authenticated;
