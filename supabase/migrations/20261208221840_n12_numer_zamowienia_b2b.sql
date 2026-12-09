-- N12 (issue #115, T30; ADR-030, karta W-61): czytelny numer zamówienia hurtowego RRRRMMDD_nazwa w
-- public.b2b_orders.order_number, nadawany w bazie triggerem BEFORE INSERT, numery wsteczne dla
-- zamówień sprzed migracji, numer stały (trigger BEFORE UPDATE OF order_number).
--
-- Kolejność (ADR-030 pkt 1): kolumna → funkcje pomocnicze → numery wsteczne → ograniczenia → triggery →
-- nowe treści public.submit_b2b_order i public.zaladuj_zamowienie_b2b.
--
-- Zgodność wstecz (expand, ADR-030 pkt 2, 12):
--   - kolumna nullable na czas wypełnienia, potem NOT NULL, UNIQUE i CHECK formatu w tej samej migracji:
--     kolumnę wypełnia wyłącznie baza (trigger), stara aplikacja jej nie wysyła ani nie czyta;
--   - submit_b2b_order: ta sama sygnatura, wynik jsonb, plpgsql, SECURITY DEFINER i granty; jedyna zmiana
--     to pole order_number w wyniku (także idempotentnym). Stary ekran dodatkowe pole ignoruje;
--   - zaladuj_zamowienie_b2b: ta sama sygnatura, wynik void, SECURITY INVOKER i granty; jedyna zmiana to
--     notatka ruchu „Załadunek B2B <numer>” (stare wpisy ruchów bez zmian, Z8);
--   - bez nowych tabel, polityk, indeksów poza ograniczeniem UNIQUE i bez zmian grantów tabeli.
--
-- Cofnięcie (nowa migracja, bez edycji tej; ADR-030 pkt 14), kolumna zostaje (contract w kolejnym
-- wydaniu, gdy żaden ekran jej nie czyta):
--   drop trigger if exists nadaj_numer_zamowienia_b2b on public.b2b_orders;
--   drop trigger if exists chron_numer_zamowienia_b2b on public.b2b_orders;
--   drop function if exists private.nadaj_numer_zamowienia_b2b();
--   drop function if exists private.chron_numer_zamowienia_b2b();
--   drop function if exists private.nazwa_klienta_zamowienia(uuid);
--   drop function if exists private.normalizuj_nazwe_zamowienia(text);
--   alter table public.b2b_orders drop constraint if exists b2b_orders_order_number_format;
--   alter table public.b2b_orders drop constraint if exists b2b_orders_order_number_key;
--   alter table public.b2b_orders alter column order_number drop not null;
--   oraz create or replace public.submit_b2b_order z treścią z
--   20261207092219_n10_alokacje_i_braki_suche.sql:110-230 i public.zaladuj_zamowienie_b2b z treścią z
--   20261206133239_n7_wydanie_i_trasy.sql:203-260; w supabase/tests/katalog.sql wpisy sprzed N12.
-- Migracja tylko lokalnie i w CI; nie jest stosowana w bazie w chmurze (ADR-030 pkt 15).

-- ---------------------------------------------------------------------------------------------
-- 1. Kolumna (ADR-030 pkt 2): nullable na czas wypełnienia numerów wstecznych.
-- ---------------------------------------------------------------------------------------------
alter table public.b2b_orders add column order_number text;

-- ---------------------------------------------------------------------------------------------
-- 2. Funkcje pomocnicze (ADR-030 pkt 3–4).
-- ---------------------------------------------------------------------------------------------
-- Normalizacja nazwy (R3): polskie litery wielkie i małe → łacińskie (przed lower, bez zależności od
-- kolacji bazy dla znaków spoza ASCII), lower, usunięcie [^a-z0-9], najwyżej 30 znaków; pusto → klient.
create or replace function private.normalizuj_nazwe_zamowienia(_nazwa text)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  select coalesce(
    nullif(
      left(
        pg_catalog.regexp_replace(
          pg_catalog.lower(pg_catalog.translate(_nazwa, 'ĄĆĘŁŃÓŚŹŻąćęłńóśźż', 'ACELNOSZZacelnoszz')),
          '[^a-z0-9]', '', 'g'),
        30),
      ''),
    'klient');
$$;

-- Nazwa klienta (R2, R6): punkt hurtowy klienta (najstarszy, remis: mniejsze id), a bez punktu nazwa
-- konta; klient null albo bez profilu → null (normalizacja da „klient”). Wołana tylko z triggera
-- nadawania (SECURITY DEFINER) i z numerów wstecznych w tej migracji.
create or replace function private.nazwa_klienta_zamowienia(_client_id uuid)
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(
    (select l.name
       from public.pos_locations l
      where l.leader_id = _client_id and l.type in ('b2b', 'b2b_virtual')
      order by l.created_at, l.id
      limit 1),
    (select p.name from public.profiles p where p.user_id = _client_id order by p.created_at, p.id limit 1));
$$;

revoke all on function private.normalizuj_nazwe_zamowienia(text) from public, anon, authenticated;
revoke all on function private.nazwa_klienta_zamowienia(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. Numery wsteczne (ADR-030 pkt 7, R6, K6): dzień złożenia w Europe/Warsaw i nazwa klienta w chwili
-- migracji; końcówki według created_at, przy remisie według id. Także zamówienia zarchiwizowane i z
-- client_id null (nazwa „klient”). Przed triggerami, więc strażnicy UPDATE b2b_orders nie dotyczą
-- kolumny order_number (guard_archive_columns i straz_zamowien_b2b nie zmieniają jej).
-- ---------------------------------------------------------------------------------------------
with bazy as (
  select o.id, o.created_at,
         to_char((o.created_at at time zone 'Europe/Warsaw')::date, 'YYYYMMDD') || '_'
           || private.normalizuj_nazwe_zamowienia(private.nazwa_klienta_zamowienia(o.client_id)) as baza
  from public.b2b_orders o
),
numery as (
  select b.id, b.baza, row_number() over (partition by b.baza order by b.created_at, b.id) as nr
  from bazy b
)
update public.b2b_orders o
set order_number = case when n.nr = 1 then n.baza else n.baza || '_' || n.nr::text end
from numery n
where n.id = o.id;

-- ---------------------------------------------------------------------------------------------
-- 4. Ograniczenia (ADR-030 pkt 2).
-- ---------------------------------------------------------------------------------------------
alter table public.b2b_orders alter column order_number set not null;
alter table public.b2b_orders add constraint b2b_orders_order_number_key unique (order_number);
alter table public.b2b_orders add constraint b2b_orders_order_number_format
  check (order_number ~ '^[0-9]{8}_[a-z0-9]{1,30}(_[0-9]+)?$');

-- ---------------------------------------------------------------------------------------------
-- 5. Triggery (ADR-030 pkt 5–6).
-- ---------------------------------------------------------------------------------------------
-- Nadanie numeru przy INSERT (każda droga: submit_b2b_order, seed, fikstury testów). Wartość z
-- wywołania jest zawsze nadpisana. Blokada doradcza transakcji na bazie numeru szereguje równoległe
-- zamówienia z tą samą bazą (ten sam klient albo dwóch klientów o tej samej nazwie, R4, K3); odczyt
-- max po blokadzie widzi zatwierdzone wcześniej numery (nowa migawka instrukcji w READ COMMITTED).
-- SECURITY DEFINER: czyta pos_locations, profiles i numery innych klientów niezależnie od RLS.
-- Zapytanie licznika bez indeksu prefiksowego (kolacja en_US.UTF-8, jak licznik partii ADR-023).
create or replace function private.nadaj_numer_zamowienia_b2b()
returns trigger
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  _dzien date := (coalesce(new.created_at, now()) at time zone 'Europe/Warsaw')::date;
  _baza text;
  _nr bigint;
begin
  _baza := to_char(_dzien, 'YYYYMMDD') || '_'
    || private.normalizuj_nazwe_zamowienia(private.nazwa_klienta_zamowienia(new.client_id));

  perform pg_advisory_xact_lock(hashtextextended('b2b_order_number:' || _baza, 0));

  -- Nazwa po normalizacji nie ma podkreślnika, więc końcówka jest jednoznaczna; brak końcówki = 1.
  select max(case when o.order_number = _baza then 1
                  else substr(o.order_number, length(_baza) + 2)::bigint end)
    into _nr
  from public.b2b_orders o
  where o.order_number ~ ('^' || _baza || '(_[0-9]+)?$');

  new.order_number := case when _nr is null then _baza else _baza || '_' || (_nr + 1)::text end;
  return new;
end
$$;

-- Numer stały (R5, K7): zmiana kolumny odrzucona dla każdej roli (także service_role i właściciela).
create or replace function private.chron_numer_zamowienia_b2b()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.order_number is distinct from old.order_number then
    raise exception 'ORDER_NUMBER_IMMUTABLE';
  end if;
  return new;
end
$$;

revoke all on function private.nadaj_numer_zamowienia_b2b() from public, anon, authenticated;
revoke all on function private.chron_numer_zamowienia_b2b() from public, anon, authenticated;

create trigger nadaj_numer_zamowienia_b2b
  before insert on public.b2b_orders
  for each row execute function private.nadaj_numer_zamowienia_b2b();

create trigger chron_numer_zamowienia_b2b
  before update of order_number on public.b2b_orders
  for each row execute function private.chron_numer_zamowienia_b2b();

-- ---------------------------------------------------------------------------------------------
-- 6. public.submit_b2b_order (ADR-030 pkt 8): treść z N10, jedyna zmiana to order_number w wyniku.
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
  _existing_number text;
  _order_id uuid;
  _order_number text;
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
    select id, order_number into _existing_id, _existing_number
    from public.b2b_orders where client_request_id = _client_request_id;
    if _existing_id is not null then
      -- N12, ADR-030 pkt 8 (W-61/K8): ten sam numer przy odpowiedzi idempotentnej.
      return jsonb_build_object('order_id', _existing_id, 'order_number', _existing_number, 'idempotent', true);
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

  -- N12, ADR-030 pkt 5, 8: numer nadaje trigger nadaj_numer_zamowienia_b2b w tej samej transakcji.
  insert into public.b2b_orders (client_id, status, notes, delivery_date, client_request_id)
  values (_user_id, 'submitted', _notes, _delivery_date, _client_request_id)
  returning id, order_number into _order_id, _order_number;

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

  return jsonb_build_object('order_id', _order_id, 'order_number', _order_number,
                            'items_count', _items_count, 'idempotent', false);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 7. public.zaladuj_zamowienie_b2b (ADR-030 pkt 9): treść z N7, jedyna zmiana to notatka z numerem.
-- ---------------------------------------------------------------------------------------------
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
  _numer text;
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

  -- N12, ADR-030 pkt 9 (W-61/K10, Z8): notatka z numerem zamówienia. Zamówienie niewidoczne dla
  -- wołającego (RLS) albo nieistniejące kończy się niżej odmową 42501, a wtedy notatka zostaje w
  -- dawnej postaci i i tak jest wycofana z transakcją.
  select o.order_number into _numer from public.b2b_orders o where o.id = _order_id;

  for _pozycja in select e from pg_catalog.jsonb_array_elements(_items) e loop
    _ilosc := (_pozycja->>'quantity')::integer;
    if _ilosc is null or _ilosc <= 0 or _pozycja->>'batch_id' is null then
      raise exception 'Nieprawidłowa pozycja załadunku' using errcode = '22023';
    end if;
    perform public.safe_dispatch_move(
      (_pozycja->>'batch_id')::uuid, _mroznia, _truck_id, _ilosc, 'dispatch',
      coalesce(_pozycja->>'batch_type', 'full'),
      'Załadunek B2B ' || coalesce(_numer, '#' || left(_order_id::text, 8)), null);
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
