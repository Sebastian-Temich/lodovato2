-- N10 (issue #91, T22; ADR-028): limit alokacji klienta hurtowego w bazie (W-50, naprawa B-114) i
-- zestawienie najnowszych raportów magazynu suchego punktów (W-53/K3, K5 w części bazy).
--
-- Zgodność wstecz (expand): trzy obiekty, bez nowych tabel, kolumn, indeksów, polityk i triggerów.
--   1. public.submit_b2b_order: create or replace z tą samą sygnaturą, wynikiem jsonb, plpgsql i
--      SECURITY DEFINER (właściciel i granty z N4 zostają, bez grant/revoke). Zmiany względem N2:
--      search_path = '' i pełne nazwy, blokada klienta pg_advisory_xact_lock po EMPTY_CART i przed
--      idempotencją (W-50/K9, R6), po pętli smaków (NOT_FOUND, INACTIVE, NOT_B2B, OVERBOOK jak dziś) i
--      przed zapisem wywołanie private.sprawdz_limit_alokacji, gdy wołający nie jest zarządem (Z7).
--   2. private.sprawdz_limit_alokacji(uuid, jsonb, timestamptz): reguła limitu z parametrem chwili
--      (ADR-028 pkt 3), SECURITY INVOKER, bez EXECUTE dla PUBLIC, anon i authenticated (pkt 4).
--   3. public.braki_suche_najnowsze: widok security_invoker (RLS tabel wołającego), SELECT tylko
--      authenticated i service_role (ADR-028 pkt 5–6).
--
-- Stara aplikacja na nowej bazie: ta sama sygnatura i wynik RPC; nowe kody błędów ALLOCATION_* stary
-- ekran pokazuje jako ogólny błąd. Nowa aplikacja na starej bazie: widok nie istnieje (zapas na ekranie,
-- T23), limitu pilnuje tylko katalog.
--
-- Cofnięcie (nowa migracja, bez edycji tej):
--   drop view if exists public.braki_suche_najnowsze;
--   drop function if exists private.sprawdz_limit_alokacji(uuid, jsonb, timestamptz);
--   oraz create or replace public.submit_b2b_order z treścią z
--   20261205122310_n2_dane_dla_kont_bez_roli.sql:91-202 (search_path = public, bez limitu i blokady);
--   w supabase/tests/katalog.sql przywrócenie wpisów sprzed N10.
-- Migracja tylko lokalnie i w CI; nie jest stosowana w bazie w chmurze (ADR-028 pkt 13).

-- ---------------------------------------------------------------------------------------------
-- 2. private.sprawdz_limit_alokacji (ADR-028 pkt 3–4). Najpierw, bo woła ją submit_b2b_order.
-- ---------------------------------------------------------------------------------------------
create or replace function private.sprawdz_limit_alokacji(_client_id uuid, _items jsonb, _chwila timestamptz)
returns void
language plpgsql
security invoker
volatile
set search_path = ''
as $$
declare
  -- Chwila w czasie polskim (zegar ścienny); granice okresów wracają do timestamptz przez
  -- „at time zone 'Europe/Warsaw'”, więc wynik nie zależy od strefy sesji.
  _lok timestamp := _chwila at time zone 'Europe/Warsaw';
  _pozycja record;
  _alokacja record;
begin
  -- R5: klient bez żadnej alokacji zamawia bez limitu.
  if not exists (select 1 from public.b2b_allocations a where a.client_id = _client_id) then
    return;
  end if;

  for _pozycja in
    select k.flavor_id, k.ilosc, f.name as nazwa
    from (
      select (i->>'flavor_id')::uuid as flavor_id,
             sum(coalesce((i->>'quantity')::integer, 0))::integer as ilosc
      from jsonb_array_elements(_items) i
      group by (i->>'flavor_id')::uuid
    ) k
    left join public.flavors f on f.id = k.flavor_id
    where k.ilosc > 0
    order by f.name, k.flavor_id
  loop
    -- R4: klient z alokacjami zamawia tylko smaki z alokacją.
    if not exists (
      select 1 from public.b2b_allocations a
      where a.client_id = _client_id and a.flavor_id = _pozycja.flavor_id
    ) then
      raise exception 'ALLOCATION_MISSING:%', _pozycja.nazwa;
    end if;

    -- R1–R3, R10: każda alokacja smaku musi się zmieścić; od najmniejszego „pozostało” (remis: weekly
    -- przed monthly), pierwsza niespełniona daje błąd.
    for _alokacja in
      select o.okres, o.max_quantity - coalesce(w.wykorzystanie, 0) as pozostalo
      from (
        select coalesce(a.period, 'weekly') as okres,
               a.max_quantity,
               (date_trunc(case when a.period = 'monthly' then 'month' else 'week' end, _lok)
                 at time zone 'Europe/Warsaw') as poczatek,
               ((date_trunc(case when a.period = 'monthly' then 'month' else 'week' end, _lok)
                 + case when a.period = 'monthly' then interval '1 month' else interval '1 week' end)
                 at time zone 'Europe/Warsaw') as koniec
        from public.b2b_allocations a
        where a.client_id = _client_id and a.flavor_id = _pozycja.flavor_id
      ) o
      cross join lateral (
        select sum(it.quantity)::integer as wykorzystanie
        from public.b2b_order_items it
        join public.b2b_orders z on z.id = it.order_id
        where z.client_id = _client_id
          and it.flavor_id = _pozycja.flavor_id
          and z.status not in ('cancelled', 'rejected')
          and z.created_at >= o.poczatek
          and z.created_at < o.koniec
      ) w
      order by 2, case when o.okres = 'weekly' then 0 else 1 end
    loop
      if _pozycja.ilosc > _alokacja.pozostalo then
        raise exception 'ALLOCATION_EXCEEDED:%:%:%:%',
          _pozycja.nazwa, _alokacja.okres, greatest(_alokacja.pozostalo, 0), _pozycja.ilosc;
      end if;
    end loop;
  end loop;
end
$$;

revoke all on function private.sprawdz_limit_alokacji(uuid, jsonb, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 1. public.submit_b2b_order (ADR-028 pkt 2): ta sama sygnatura, wynik i SECURITY DEFINER.
-- ---------------------------------------------------------------------------------------------
create or replace function public.submit_b2b_order(_items jsonb, _notes text default null, _delivery_date date default null, _client_request_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  _user_id uuid := auth.uid();
  _existing_id uuid;
  _order_id uuid;
  _item record;
  _flavor record;
  _reserved integer;
  _available integer;
  _full_qty integer;
  _items_count integer := 0;
begin
  if _user_id is null then
    raise exception 'Not authenticated';
  end if;

  -- N2, ADR-007 pkt 5: zamówienie hurtowe tylko klient hurtowy albo zarząd.
  if not (public.has_role(_user_id, 'b2b_client') or public.is_admin_or_ceo(_user_id)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień do składania zamówień hurtowych';
  end if;

  if _items is null or jsonb_array_length(_items) = 0 then
    raise exception 'EMPTY_CART:Koszyk jest pusty';
  end if;

  -- N10, ADR-028 pkt 2 (W-50/K9, R6): zamówienia tego samego klienta po kolei; blokada do końca
  -- transakcji, brana przed blokadami smaków (stała kolejność).
  perform pg_advisory_xact_lock(hashtextextended('submit_b2b_order:' || _user_id::text, 0));

  if _client_request_id is not null then
    select id into _existing_id from public.b2b_orders where client_request_id = _client_request_id;
    if _existing_id is not null then
      return jsonb_build_object('order_id', _existing_id, 'idempotent', true);
    end if;
  end if;

  for _item in
    select (i->>'flavor_id')::uuid as flavor_id,
           sum(coalesce((i->>'quantity')::integer, 0))::integer as qty
    from jsonb_array_elements(_items) i
    group by (i->>'flavor_id')::uuid
  loop
    if _item.qty <= 0 then
      continue;
    end if;

    select id, name, is_active, is_b2b_available, b2b_visible_qty
      into _flavor
    from public.flavors
    where id = _item.flavor_id
    for update;

    if _flavor.id is null then
      raise exception 'NOT_FOUND:Smak nie istnieje';
    end if;
    if not _flavor.is_active then
      raise exception 'INACTIVE:%:Smak nieaktywny', _flavor.name;
    end if;
    if not _flavor.is_b2b_available then
      raise exception 'NOT_B2B:%:Smak niedostępny w B2B', _flavor.name;
    end if;

    with locked_reservations as (
      select id, quantity
      from public.b2b_reservations
      where flavor_id = _item.flavor_id and is_active = true
      for update
    )
    select coalesce(sum(quantity), 0)::integer
    into _reserved
    from locked_reservations;

    select coalesce(total_full_qty, 0)::integer into _full_qty
    from public.freezer_summary
    where flavor_id = _item.flavor_id;
    if _full_qty is null then _full_qty := 0; end if;

    -- Ripening (<18h) is INFORMATIONAL ONLY — never blocks B2B orders.
    -- Availability = min(visible cap, freezer FULL stock) - active reservations.
    _available := least(coalesce(_flavor.b2b_visible_qty, 0), _full_qty) - _reserved;

    if _item.qty > _available then
      raise exception 'OVERBOOK:%:dostępne %, zamówiono %', _flavor.name, greatest(_available, 0), _item.qty;
    end if;
  end loop;

  -- N10, ADR-028 pkt 2–3 (W-50, B-114): limit alokacji klienta; zarząd bez limitu (Z7).
  if not public.is_admin_or_ceo(_user_id) then
    perform private.sprawdz_limit_alokacji(_user_id, _items, now());
  end if;

  insert into public.b2b_orders (client_id, status, notes, delivery_date, client_request_id)
  values (_user_id, 'submitted', _notes, _delivery_date, _client_request_id)
  returning id into _order_id;

  for _item in
    select (i->>'flavor_id')::uuid as flavor_id,
           sum(coalesce((i->>'quantity')::integer, 0))::integer as qty
    from jsonb_array_elements(_items) i
    group by (i->>'flavor_id')::uuid
  loop
    if _item.qty <= 0 then continue; end if;

    insert into public.b2b_order_items (order_id, flavor_id, quantity, price)
    select _order_id, _item.flavor_id, _item.qty, coalesce(price, 0)
    from public.flavors where id = _item.flavor_id;

    insert into public.b2b_reservations (order_id, flavor_id, quantity, is_active)
    values (_order_id, _item.flavor_id, _item.qty, true);

    _items_count := _items_count + 1;
  end loop;

  return jsonb_build_object('order_id', _order_id, 'items_count', _items_count, 'idempotent', false);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. public.braki_suche_najnowsze (ADR-028 pkt 5–6): braki z najnowszego raportu każdego punktu.
-- ---------------------------------------------------------------------------------------------
create view public.braki_suche_najnowsze with (security_invoker = true) as
with najnowsze as (
  select distinct on (r.location_id) r.id, r.location_id, r.created_at
  from public.dry_stock_reports r
  order by r.location_id, r.created_at desc, r.id desc
)
select n.location_id, l.name as location_name, n.id as report_id, n.created_at as report_created_at,
       i.product_id, p.name as product_name, i.current_qty, i.optimal_qty, i.shortage_qty
from najnowsze n
join public.dry_stock_report_items i on i.report_id = n.id and i.shortage_qty > 0
left join public.pos_locations l on l.id = n.location_id
left join public.dry_products p on p.id = i.product_id;

-- service_role też w revoke: domyślne uprawnienia schematu public dają mu ALL, a widok ma mieć tylko
-- SELECT (ADR-028 pkt 6: „grant select … to authenticated, service_role”, bez zapisu).
revoke all on public.braki_suche_najnowsze from public, anon, authenticated, service_role;
grant select on public.braki_suche_najnowsze to authenticated, service_role;
