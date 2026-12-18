-- N16 (issue #220, T63): dostawę potwierdza odbiorca. ADR-039 pkt 1–6 i 8, ADR-040 pkt 4 (kierowca woła
-- zaladuj_z_kierowca już w tej migracji). Karta W-85 (R1–R9, K1, K3–K6).
--
--   1. delivery_points.truck_id (expand, opcjonalna) i indeks klucza obcego;
--   2. public.zaladuj_z_kierowca: „Załaduj” zawsze z kierowcą (przystanek, pozycje, in_route);
--   3. public.potwierdz_dostawe_odbiorcy: jedna funkcja potwierdzenia przez odbiorcę (ruch auto → odbiorca);
--   4. straże: private.straz_zamowien_b2b (bez in_route → delivered dla logistyki i kierowcy),
--      private.straz_zapotrzebowan_punktu (logistyka bez delivered), nowa private.straz_statusu_przystanku;
--   5. stare funkcje z tą samą sygnaturą: potwierdz_dostawe (odmowa), potwierdz_odbior (tylko odbiorca),
--      zaladuj_zamowienie_b2b (odmowa), przypisz_trase (zapis truck_id);
--   6. jednorazowa naprawa zamówień B2B in_route bez przystanku (private.zaladunki_bez_kierowcy).
--
-- Zgodność wstecz: nowa kolumna dopuszcza NULL, nowe funkcje i tabela private są dodatkowe, stare funkcje
-- mają te same sygnatury i typy wyniku. Stara aplikacja (baza w chmurze bez tej migracji) działa jak
-- dziś; na nowym schemacie jej „Załaduj” bez kierowcy i potwierdzenie kierowcy dostają czytelną odmowę,
-- a potwierdzenie odbiorcy działa przez potwierdz_odbior (W-85 R5, R7; zamierzona zmiana reguły).
-- Ponowne `supabase db reset` przechodzi (`if not exists`, `create or replace`, `drop … if exists`).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable.
--
-- Cofnięcie (ADR-039, „Konsekwencje”; nowa migracja, bez edycji tej):
--   treść private.straz_zamowien_b2b() z 20261209180000_n13_uprawnienia.sql (create or replace);
--   treść private.straz_zapotrzebowan_punktu() z 20261206095804_n6_dostawy.sql (create or replace);
--   drop trigger if exists straz_n16_statusu_przystanku on public.delivery_points;
--   treść public.potwierdz_dostawe i public.potwierdz_odbior z 20261206141849_n7_dostawy.sql
--     (potwierdz_odbior: drop i create, bo wraca SECURITY INVOKER; granty jak tam);
--   treść public.zaladuj_zamowienie_b2b z 20261208221840_n12_numer_zamowienia_b2b.sql;
--   treść public.przypisz_trase z 20261206133239_n7_wydanie_i_trasy.sql;
--   kolumna truck_id, tabela private.zaladunki_bez_kierowcy i nowe funkcje zostają do kolejnego wydania.
--   Naprawionych zamówień nie cofamy (wróciły na tablicę, co jest stanem poprawnym).

-- ---------------------------------------------------------------------------------------------
-- 1. Auto w przystanku (ADR-039 pkt 1). Stare przystanki mają NULL; potwierdzenie bierze wtedy jedyne
-- auto kierowcy przystanku (pkt 3).
-- ---------------------------------------------------------------------------------------------
alter table public.delivery_points
  add column if not exists truck_id uuid null references public.pos_locations (id);

comment on column public.delivery_points.truck_id is
  'N16, ADR-039 pkt 1: auto, z którego odbiorca przyjmuje towar przy potwierdzeniu; NULL w przystankach sprzed N16.';

-- Klucz obcy bez indeksu (sh-kat-baza pkt 7): usunięcie albo zmiana auta przeszukiwałaby całą tabelę.
create index if not exists idx_delivery_points_truck_id on public.delivery_points (truck_id);

-- ---------------------------------------------------------------------------------------------
-- 6a. Tabela naprawy (ADR-039 pkt 6). Jeden wiersz na zamówienie, auto, partię i rodzaj partii z
-- ruchów 'dispatch' starego załadunku (notatka „Załadunek B2B NUMER” albo „Załadunek B2B #ID8”).
-- Schemat private (bez Data API); RLS włączone bez polityk i bez grantów: czytają i zapisują wyłącznie
-- migracja i zaladuj_z_kierowca (SECURITY DEFINER, właściciel tabeli).
-- ---------------------------------------------------------------------------------------------
create table if not exists private.zaladunki_bez_kierowcy (
  order_id uuid not null references public.b2b_orders (id) on delete cascade,
  truck_id uuid not null references public.pos_locations (id),
  batch_id uuid not null references public.production_batches (id),
  batch_type text not null default 'full',
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  primary key (order_id, truck_id, batch_id, batch_type)
);

comment on table private.zaladunki_bez_kierowcy is
  'N16, ADR-039 pkt 6: towar zamówień B2B załadowanych przed N16 bez kierowcy (auto i partie); zaladuj_z_kierowca przenosi go do auta kierowcy i usuwa wpis.';

alter table private.zaladunki_bez_kierowcy enable row level security;
revoke all on table private.zaladunki_bez_kierowcy from public, anon, authenticated;
create index if not exists idx_zaladunki_bez_kierowcy_truck_id on private.zaladunki_bez_kierowcy (truck_id);
create index if not exists idx_zaladunki_bez_kierowcy_batch_id on private.zaladunki_bez_kierowcy (batch_id);

-- ---------------------------------------------------------------------------------------------
-- 4a. Straż zamówień B2B (ADR-039 pkt 4). Treść z N13 (20261209180000) bez przejścia
-- in_route → delivered dla logistyki i bez gałęzi kierowcy (miała tylko to przejście). Zmianę stanu
-- przez zarząd traktujemy jako korektę danych (W-85 Z3): nie przenosi towaru i nie potwierdza
-- przystanku. Gałąź klienta bez zmian.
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
  -- Logistyka: tylko do przodu (W-23 R2), bez potwierdzenia dostawy (N16, W-85 R5).
  if (select public.has_role((select auth.uid()), 'logistics'::public.app_role))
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
-- 4b. Straż zapotrzebowań punktu (ADR-039 pkt 4). Treść z N6 (20261206095804); logistyka (i kierowca,
-- gdy dostanie dostęp w ADR-040) zmienia zapotrzebowanie jak dziś, ale nie ustawia delivered.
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
  if (select public.has_role((select auth.uid()), 'logistics'::public.app_role))
     or (select public.has_role((select auth.uid()), 'driver'::public.app_role)) then
    if NEW.status = 'delivered' and OLD.status is distinct from 'delivered' then
      raise exception 'Dostawę potwierdza odbiorca.' using errcode = '42501';
    end if;
    if (select public.has_role((select auth.uid()), 'logistics'::public.app_role)) then
      return NEW;
    end if;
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
-- 4c. Straż statusu przystanku (ADR-039 pkt 4, W-85 R5, K5). Zwykły UPDATE z API (current_user =
-- authenticated, każda rola) nie potwierdza dostawy: bez zmiany stanu na delivered/partial, daty
-- dostawy ani potwierdzenia odbiorcy (datę potwierdzenia przy niezmienionym potwierdzeniu dalej
-- przywraca straż N6 straz_potwierdzenia_odbioru). Funkcje SECURITY DEFINER działają jako właściciel i
-- przechodzą. Trigger ma nazwę sortowaną przed straz_odbiorcy_dostawy i straz_potwierdzenia_odbioru
-- (triggery BEFORE odpalają się alfabetycznie): straż N6 po cichu cofa potwierdzenie odbioru od kierowcy
-- punktu, a tu ta próba ma skończyć się odmową, nie cichym pominięciem.
-- ---------------------------------------------------------------------------------------------
create or replace function private.straz_statusu_przystanku()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user <> 'authenticated' then
    return NEW;
  end if;
  if (NEW.status is distinct from OLD.status and NEW.status in ('delivered', 'partial'))
     or NEW.delivered_at is distinct from OLD.delivered_at
     or NEW.recipient_confirmed is distinct from OLD.recipient_confirmed then
    raise exception 'Dostawę potwierdza odbiorca.' using errcode = '42501';
  end if;
  return NEW;
end;
$$;

revoke all on function private.straz_statusu_przystanku() from public, anon;
grant execute on function private.straz_statusu_przystanku() to authenticated;

drop trigger if exists straz_n16_statusu_przystanku on public.delivery_points;
create trigger straz_n16_statusu_przystanku
  before update on public.delivery_points
  for each row execute function private.straz_statusu_przystanku();

-- ---------------------------------------------------------------------------------------------
-- 6b. Jednorazowa naprawa (ADR-039 pkt 6, W-85 R9, Z2): zamówienia B2B in_route bez przystanku (przez
-- transfer_orders.order_id) wracają do ready_for_dispatch, a ich towar na aucie trafia do tabeli
-- naprawy. Straż zamówień wyłączona tylko na czas tego UPDATE. Treść w funkcji private bez grantów
-- (tylko właściciel bazy), żeby test pgTAP sprawdził naprawę na swoich danych; migracja woła ją raz.
-- Zwraca liczbę naprawionych zamówień.
-- ---------------------------------------------------------------------------------------------
create or replace function private.napraw_zaladunki_bez_kierowcy()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _naprawione integer;
begin
  insert into private.zaladunki_bez_kierowcy (order_id, truck_id, batch_id, batch_type, quantity)
  select o.id, m.to_location, m.batch_id, m.batch_type, sum(m.quantity)::integer
  from public.b2b_orders o
  join public.inventory_moves m
    on m.type = 'dispatch'
   and m.from_location = '4e26573c-b007-4136-aea4-c2ba110dcda2'
   and m.to_location is not null
   and m.notes in ('Załadunek B2B ' || o.order_number, 'Załadunek B2B #' || left(o.id::text, 8))
  where o.status = 'in_route'
    and not exists (
      select 1
      from public.transfer_orders t
      join public.delivery_points d on d.transfer_order_id = t.id
      where t.order_id = o.id
    )
  group by o.id, m.to_location, m.batch_id, m.batch_type
  on conflict do nothing;

  alter table public.b2b_orders disable trigger straz_zamowien_b2b;

  update public.b2b_orders o
  set status = 'ready_for_dispatch', updated_at = pg_catalog.now()
  where o.status = 'in_route'
    and not exists (
      select 1
      from public.transfer_orders t
      join public.delivery_points d on d.transfer_order_id = t.id
      where t.order_id = o.id
    );
  get diagnostics _naprawione = row_count;

  alter table public.b2b_orders enable trigger straz_zamowien_b2b;

  return _naprawione;
end;
$$;

revoke all on function private.napraw_zaladunki_bez_kierowcy() from public, anon, authenticated, service_role;

select private.napraw_zaladunki_bez_kierowcy();

-- ---------------------------------------------------------------------------------------------
-- 2. „Załaduj” z kierowcą (ADR-039 pkt 2, ADR-040 pkt 4; W-85 R7, K1). SECURITY DEFINER z kontrolą
-- wołającego (wzór ADR-014): pusty search_path, auth.uid() w treści, granty tylko authenticated.
--   - wołający: logistics, driver albo admin, inaczej 42501;
--   - _driver_id: konto z rolą driver albo logistics, inaczej P0001 „Wybierz kierowcę.” (karta, pole
--     „Kierowca przy Załaduj”); bez auta P0001 „Kierowca nie ma przypisanego auta.”; kilka aut →
--     najstarsze (zapytanie z przypisz_trase), przy 'pos' najpierw auto wołającego, jeśli kierowca je
--     prowadzi;
--   - 'b2b': zamówienie accepted albo ready_for_dispatch (blokada wiersza); towar z tabeli naprawy
--     (transfer auto → auto kierowcy, bez drugiego wydania z mroźni) albo pozycje zamówienia z mroźni
--     przez safe_dispatch_move (partie od najstarszej produkcji) wprost do auta kierowcy;
--   - 'pos': pozycje kompletacji zapotrzebowania (pos_request_items) z auta wołającego, przeniesione
--     do auta kierowcy jak w przypisz_trase('pos', …);
--   - zlecenie, przystanek pending (driver_id, truck_id, delivery_date dnia w Europe/Warsaw), pozycje
--     dostawy i zlecenia z partiami, zamówienie albo zapotrzebowanie in_route; wszystko w jednej
--     transakcji; brak towaru → P0001 i nic nie zapisane.
-- Zwraca id zlecenia, przystanku, auta i kierowcy.
-- ---------------------------------------------------------------------------------------------
create or replace function public.zaladuj_z_kierowca(_typ text, _id uuid, _driver_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _mroznia constant uuid := '4e26573c-b007-4136-aea4-c2ba110dcda2';
  _auto_wolajacego uuid;
  _auto_kierowcy uuid;
  _stan text;
  _klient uuid;
  _numer text;
  _cel uuid;
  _adres text;
  _nazwa text;
  _lat double precision;
  _lng double precision;
  _zlecenie uuid;
  _punkt uuid;
  _pozycja record;
  _partia record;
  _reszta integer;
  _ile integer;
  _naprawa boolean := false;
  _notatka text;
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not (public.has_role(_uid, 'logistics'::public.app_role)
          or public.has_role(_uid, 'driver'::public.app_role)
          or public.has_role(_uid, 'admin'::public.app_role)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  if _typ is null or _typ not in ('b2b', 'pos') then
    raise exception 'Nieznane źródło zamówienia' using errcode = '22023';
  end if;
  if _driver_id is null
     or not (public.has_role(_driver_id, 'driver'::public.app_role)
             or public.has_role(_driver_id, 'logistics'::public.app_role)) then
    raise exception 'Wybierz kierowcę.' using errcode = 'P0001';
  end if;

  if _typ = 'pos' then
    select l.id into _auto_wolajacego
    from public.pos_locations l
    where l.type = 'truck' and l.leader_id = _uid
    order by l.created_at, l.id
    limit 1;
    if _auto_wolajacego is null then
      raise exception 'NOT_AUTHORIZED:Brak przypisanego pojazdu' using errcode = '42501';
    end if;
  end if;

  select l.id into _auto_kierowcy
  from public.pos_locations l
  where l.type = 'truck' and l.leader_id = _driver_id
  order by (l.id is not distinct from _auto_wolajacego) desc, l.created_at, l.id
  limit 1;
  if _auto_kierowcy is null then
    raise exception 'Kierowca nie ma przypisanego auta.' using errcode = 'P0001';
  end if;

  -- Zamówienie albo zapotrzebowanie: blokada wiersza (drugi „Załaduj” czeka i widzi in_route), odbiorca.
  if _typ = 'b2b' then
    select o.status, o.client_id, o.order_number into _stan, _klient, _numer
    from public.b2b_orders o where o.id = _id
    for update;
    if not found then
      raise exception 'Nie znaleziono zamówienia.' using errcode = 'P0002';
    end if;
    if _stan not in ('accepted', 'ready_for_dispatch') then
      raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
    end if;
    select l.id, l.address, l.lat, l.lng into _cel, _adres, _lat, _lng
    from public.pos_locations l
    where l.leader_id = _klient and l.type in ('b2b', 'b2b_virtual')
    order by l.created_at, l.id
    limit 1;
    -- Bez lokalizacji klienta przystanek nie miałby odbiorcy i nikt by go nie potwierdził (W-85 R9):
    -- odmowa przed zapisem.
    if _cel is null then
      raise exception 'Klient nie ma lokalizacji dostawy.' using errcode = 'P0001';
    end if;
    select coalesce(p.name, (select l.name from public.pos_locations l where l.id = _cel), 'Klient B2B')
      into _nazwa
    from (select 1) x
    left join public.profiles p on p.user_id = _klient;
    _notatka := 'Załadunek B2B ' || coalesce(_numer, '#' || left(_id::text, 8));
  else
    select r.status, l.id, l.address, l.lat, l.lng, l.name
      into _stan, _cel, _adres, _lat, _lng, _nazwa
    from public.pos_requests r
    left join public.pos_locations l on l.id = r.location_id
    where r.id = _id
    for update of r;
    if not found then
      raise exception 'Nie znaleziono zapotrzebowania.' using errcode = 'P0002';
    end if;
    if _stan not in ('accepted', 'ready_for_dispatch') then
      raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
    end if;
    _nazwa := coalesce(_nazwa, 'Punkt POS');
  end if;
  _adres := coalesce(_adres, 'Brak adresu');

  insert into public.transfer_orders (recipient_id, recipient_name, recipient_type, created_by, order_id)
  values (_cel, _nazwa, _typ, _uid, _id)
  returning id into _zlecenie;

  insert into public.delivery_points
    (driver_id, truck_id, name, address, location_id, delivery_date, transfer_order_id, lat, lng, status)
  values (_driver_id, _auto_kierowcy, _nazwa, _adres, _cel,
          (pg_catalog.now() at time zone 'Europe/Warsaw')::date, _zlecenie, _lat, _lng, 'pending')
  returning id into _punkt;

  if _typ = 'b2b' then
    _naprawa := exists (select 1 from private.zaladunki_bez_kierowcy z where z.order_id = _id);
  end if;

  if _naprawa then
    -- Towar już na aucie ze starego załadunku: przeniesienie do auta kierowcy, bez wydania z mroźni.
    for _partia in
      select z.truck_id, z.batch_id, z.batch_type, z.quantity, b.flavor_id, f.name as flavor_name
      from private.zaladunki_bez_kierowcy z
      join public.production_batches b on b.id = z.batch_id
      left join public.flavors f on f.id = b.flavor_id
      where z.order_id = _id
      order by z.batch_id, z.truck_id
    loop
      if _partia.truck_id <> _auto_kierowcy then
        insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, batch_type, created_by, notes)
        values (_partia.batch_id, _partia.truck_id, _auto_kierowcy, _partia.quantity, 'transfer', _partia.batch_type, _uid,
                _notatka || ' (przeniesienie do auta kierowcy)');
      end if;
      insert into public.delivery_items (delivery_point_id, flavor_id, batch_id, quantity)
      values (_punkt, _partia.flavor_id, _partia.batch_id, _partia.quantity);
      insert into public.transfer_order_items (transfer_order_id, batch_id, flavor_name, quantity)
      values (_zlecenie, _partia.batch_id, coalesce(_partia.flavor_name, '?'), _partia.quantity);
    end loop;
    delete from private.zaladunki_bez_kierowcy z where z.order_id = _id;
  else
    for _pozycja in
      select i.flavor_id, sum(i.quantity)::integer as ilosc
      from (
        select bi.flavor_id, bi.quantity from public.b2b_order_items bi where _typ = 'b2b' and bi.order_id = _id
        union all
        select ri.flavor_id, ri.quantity from public.pos_request_items ri where _typ = 'pos' and ri.request_id = _id
      ) i
      where i.quantity > 0
      group by i.flavor_id
      order by i.flavor_id
    loop
      _reszta := _pozycja.ilosc;
      for _partia in
        select s.batch_id, s.current_qty::integer as ilosc, s.flavor_name
        from public.current_stock s
        where s.location_id = case when _typ = 'b2b' then _mroznia else _auto_wolajacego end
          and s.flavor_id = _pozycja.flavor_id
          and s.batch_status = 'active' and s.current_qty > 0
        order by s.production_date, s.batch_id
      loop
        exit when _reszta <= 0;
        _ile := least(_reszta, _partia.ilosc);
        if _typ = 'b2b' then
          perform public.safe_dispatch_move(_partia.batch_id, _mroznia, _auto_kierowcy, _ile, 'dispatch', 'full',
                                            _notatka, null);
        elsif _auto_wolajacego <> _auto_kierowcy then
          insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, created_by, notes)
          values (_partia.batch_id, _auto_wolajacego, _auto_kierowcy, _ile, 'transfer', _uid,
                  'Transfer logistyk → kierowca (' || _nazwa || ')');
        end if;
        insert into public.delivery_items (delivery_point_id, flavor_id, batch_id, quantity)
        values (_punkt, _pozycja.flavor_id, _partia.batch_id, _ile);
        insert into public.transfer_order_items (transfer_order_id, batch_id, flavor_name, quantity)
        values (_zlecenie, _partia.batch_id, coalesce(_partia.flavor_name, '?'), _ile);
        _reszta := _reszta - _ile;
      end loop;
      if _reszta > 0 then
        if _typ = 'b2b' then
          raise exception 'Brak wystarczającego stanu w mroźni' using errcode = 'P0001';
        end if;
        raise exception 'Brak wystarczającego stanu na aucie' using errcode = 'P0001';
      end if;
    end loop;
    if not exists (select 1 from public.delivery_items di where di.delivery_point_id = _punkt) then
      raise exception 'Brak pozycji do załadunku' using errcode = '22023';
    end if;
  end if;

  if _typ = 'b2b' then
    update public.b2b_orders o set status = 'in_route', updated_at = pg_catalog.now() where o.id = _id;
  else
    update public.pos_requests r set status = 'in_route' where r.id = _id;
  end if;

  return pg_catalog.jsonb_build_object(
    'transfer_order_id', _zlecenie,
    'delivery_point_id', _punkt,
    'truck_id', _auto_kierowcy,
    'driver_id', _driver_id,
    'status', 'in_route'
  );
end;
$$;

comment on function public.zaladuj_z_kierowca(text, uuid, uuid) is
  'N16, ADR-039 pkt 2: załadunek zamówienia B2B (_typ b2b) albo zapotrzebowania punktu (pos) z wyborem kierowcy; przystanek pending z autem kierowcy.';

-- Grant tylko authenticated (ADR-039, wzór archiwizuj_rekord): domyślne uprawnienia schematu public dają
-- EXECUTE także anon i service_role, więc odbierane są wprost.
revoke all on function public.zaladuj_z_kierowca(text, uuid, uuid) from public, anon, service_role;
grant execute on function public.zaladuj_z_kierowca(text, uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. Potwierdzenie dostawy przez odbiorcę (ADR-039 pkt 3; W-85 R1, R3–R5, K3–K6). SECURITY DEFINER z
-- kontrolą wołającego (ADR-014): klient B2B nie ma polityki INSERT ruchów, a ruch ma powstać tylko tutaj.
--   - blokada wiersza przystanku (podwójne kliknięcie czeka na pierwsze i dostaje „już potwierdzona”);
--   - odbiorca: b2b_client lokalizacji przystanku albo kierownik punktu (pos_leader, ADR-034); każdy
--     inny, także kierowca, logistyk, administrator i prezes → 42501 „Dostawę potwierdza odbiorca.”;
--   - zamówienie powiązane z przystankiem musi należeć do odbiorcy (zamówienie B2B tego klienta,
--     zapotrzebowanie tego punktu), inaczej 42501;
--   - recipient_confirmed → P0001 „Ta dostawa jest już potwierdzona.”; przystanek dostarczony przed N16
--     (delivered/partial) → ten sam komunikat (dostawa już potwierdzona przez kierowcę; odbiór domyka
--     potwierdz_odbior); failed → P0001 „Stan nie pozwala na zmianę”;
--   - auto: truck_id, a przy NULL jedyne auto kierowcy; brak albo kilka → P0001 „Nie można ustalić
--     auta dostawy.”;
--   - cała dostawa: ruch 'delivery' auto → lokalizacja odbiorcy dla każdej pozycji (straż stanu bez zmian);
--   - przystanek delivered z potwierdzeniem i czasem, potem zamówienie albo zapotrzebowanie delivered.
-- ---------------------------------------------------------------------------------------------
create or replace function public.potwierdz_dostawe_odbiorcy(_point_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _punkt record;
  _auto uuid;
  _ile_aut integer;
  _rodzaj text;
  _zamowienie uuid;
  _wlasciciel boolean;
  _stan text;
  _kiedy timestamptz := pg_catalog.now();
begin
  if _uid is null then
    raise exception 'Dostawę potwierdza odbiorca.' using errcode = '42501';
  end if;

  select d.id, d.status, d.location_id, d.driver_id, d.truck_id, d.transfer_order_id, d.recipient_confirmed
    into _punkt
  from public.delivery_points d
  where d.id = _point_id
  for update;
  if not found
     or _punkt.location_id is null
     or not (
       (public.has_role(_uid, 'b2b_client'::public.app_role)
        and public.is_b2b_client_for_location(_uid, _punkt.location_id))
       or public.is_pos_leader_for_location(_uid, _punkt.location_id)
     ) then
    raise exception 'Dostawę potwierdza odbiorca.' using errcode = '42501';
  end if;

  if _punkt.transfer_order_id is not null then
    select t.recipient_type, t.order_id into _rodzaj, _zamowienie
    from public.transfer_orders t where t.id = _punkt.transfer_order_id;
  end if;
  if _zamowienie is not null and _rodzaj = 'b2b' then
    select o.client_id = _uid into _wlasciciel from public.b2b_orders o where o.id = _zamowienie;
  elsif _zamowienie is not null and _rodzaj = 'pos' then
    select r.location_id = _punkt.location_id into _wlasciciel from public.pos_requests r where r.id = _zamowienie;
  else
    _wlasciciel := true;
  end if;
  if _wlasciciel is not true then
    raise exception 'Dostawę potwierdza odbiorca.' using errcode = '42501';
  end if;

  if _punkt.recipient_confirmed or _punkt.status in ('delivered', 'partial') then
    raise exception 'Ta dostawa jest już potwierdzona.' using errcode = 'P0001';
  end if;
  if _punkt.status is distinct from 'pending' then
    raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.delivery_items i where i.delivery_point_id = _point_id and i.quantity > 0) then
    _auto := _punkt.truck_id;
    if _auto is null then
      select count(*)::integer, min(l.id::text)::uuid into _ile_aut, _auto
      from public.pos_locations l
      where l.type = 'truck' and l.leader_id = _punkt.driver_id;
      if _ile_aut <> 1 then
        raise exception 'Nie można ustalić auta dostawy.' using errcode = 'P0001';
      end if;
    end if;

    insert into public.inventory_moves (batch_id, type, quantity, from_location, to_location, created_by, notes)
    select i.batch_id, 'delivery', i.quantity, _auto, _punkt.location_id, _uid,
           'Dostawa do ' || left(_point_id::text, 8)
    from public.delivery_items i
    where i.delivery_point_id = _point_id and i.quantity > 0 and i.batch_id is not null
    order by i.id;
  end if;

  update public.delivery_points d
  set status = 'delivered', delivered_at = _kiedy, recipient_confirmed = true, recipient_confirmed_at = _kiedy
  where d.id = _point_id;

  if _zamowienie is not null and _rodzaj = 'b2b' then
    update public.b2b_orders o set status = 'delivered', updated_at = _kiedy
    where o.id = _zamowienie and o.status = 'in_route';
    if not found then
      select o.status into _stan from public.b2b_orders o where o.id = _zamowienie;
      if _stan is distinct from 'delivered' then
        raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
      end if;
    end if;
  elsif _zamowienie is not null and _rodzaj = 'pos' then
    update public.pos_requests r set status = 'delivered'
    where r.id = _zamowienie and r.status = 'in_route';
    if not found then
      select r.status into _stan from public.pos_requests r where r.id = _zamowienie;
      if _stan is distinct from 'delivered' then
        raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
      end if;
    end if;
  end if;

  return pg_catalog.jsonb_build_object(
    'id', _point_id,
    'status', 'delivered',
    'recipient_confirmed_at', _kiedy
  );
end;
$$;

comment on function public.potwierdz_dostawe_odbiorcy(uuid) is
  'N16, ADR-039 pkt 3: odbiorca (klient B2B lokalizacji, kierownik punktu) potwierdza całą dostawę; towar z auta do odbiorcy, przystanek i zamówienie delivered.';

revoke all on function public.potwierdz_dostawe_odbiorcy(uuid) from public, anon, service_role;
grant execute on function public.potwierdz_dostawe_odbiorcy(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 5a. potwierdz_dostawe (ADR-039 pkt 5, W-85/K5): ta sama sygnatura i typ wyniku; odmowa dla każdej roli.
-- Zostaje do kolejnego wydania (expand/contract). Granty z N7 bez zmian.
-- ---------------------------------------------------------------------------------------------
create or replace function public.potwierdz_dostawe(
  _point_id uuid,
  _status text,
  _truck_id uuid,
  _items jsonb,
  _signature_data text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  raise exception 'Dostawę potwierdza odbiorca.' using errcode = '42501';
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5b. potwierdz_odbior (ADR-039 pkt 5, W-85/K5): ta sama sygnatura i typ wyniku, tylko odbiorca (bez
-- gałęzi zarządu). Przystanek pending → potwierdz_dostawe_odbiorcy (stara aplikacja odbiorcy działa na
-- nowym przebiegu); przystanek dostarczony przed N16 bez potwierdzenia → jak dziś tylko potwierdzenie
-- odbioru i domknięcie zamówienia. SECURITY DEFINER, bo nowa straż przystanku odrzuca zapis
-- potwierdzenia z API; dawną granicę widoczności (RLS wołającego) zastępuje jawne sprawdzenie, że
-- zamówienie należy do odbiorcy. Granty niżej: EXECUTE tylko authenticated.
-- ---------------------------------------------------------------------------------------------
create or replace function public.potwierdz_odbior(_point_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _lokalizacja uuid;
  _stan_punktu text;
  _potwierdzone boolean;
  _zlecenie uuid;
  _rodzaj text;
  _zamowienie uuid;
  _stan text;
  _wlasciciel boolean;
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select d.location_id, d.status, d.recipient_confirmed, d.transfer_order_id
    into _lokalizacja, _stan_punktu, _potwierdzone, _zlecenie
  from public.delivery_points d
  where d.id = _point_id
  for update;
  if not found or _lokalizacja is null or not (
    (public.has_role(_uid, 'b2b_client'::public.app_role) and public.is_b2b_client_for_location(_uid, _lokalizacja))
    or public.is_pos_leader_for_location(_uid, _lokalizacja)
  ) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;

  if _stan_punktu = 'pending' and not _potwierdzone then
    perform public.potwierdz_dostawe_odbiorcy(_point_id);
    return;
  end if;
  if _stan_punktu is null or _stan_punktu not in ('delivered', 'partial') then
    raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
  end if;
  if _potwierdzone then
    raise exception 'Odbiór już potwierdzony' using errcode = 'P0001';
  end if;

  if _zlecenie is not null then
    select t.recipient_type, t.order_id into _rodzaj, _zamowienie
    from public.transfer_orders t where t.id = _zlecenie;
  end if;
  if _zamowienie is not null and _rodzaj = 'b2b' then
    select o.client_id = _uid, o.status into _wlasciciel, _stan from public.b2b_orders o where o.id = _zamowienie;
  elsif _zamowienie is not null and _rodzaj = 'pos' then
    select r.location_id = _lokalizacja, r.status into _wlasciciel, _stan from public.pos_requests r where r.id = _zamowienie;
  else
    _wlasciciel := true;
  end if;
  if _wlasciciel is not true then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;

  update public.delivery_points d
  set recipient_confirmed = true, recipient_confirmed_at = pg_catalog.now()
  where d.id = _point_id;

  if _zamowienie is not null and _rodzaj = 'pos' then
    if _stan = 'in_route' then
      update public.pos_requests r set status = 'delivered' where r.id = _zamowienie;
    elsif _stan is distinct from 'delivered' then
      raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
    end if;
  elsif _zamowienie is not null and _rodzaj = 'b2b' then
    if _stan = 'in_route' then
      update public.b2b_orders o set status = 'delivered' where o.id = _zamowienie;
    elsif _stan is distinct from 'delivered' then
      raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
    end if;
  end if;
end;
$$;

-- Teraz SECURITY DEFINER: EXECUTE tylko authenticated (jak nowe funkcje), bez service_role.
revoke all on function public.potwierdz_odbior(uuid) from public, anon, service_role;
grant execute on function public.potwierdz_odbior(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 5c. zaladuj_zamowienie_b2b (ADR-039 pkt 2): ta sama sygnatura; kontrola wołającego jak w N7, potem
-- odmowa. Nie tworzy już zamówień w trasie bez przystanku. Granty z N7 bez zmian.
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
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not (public.has_role(_uid, 'logistics'::public.app_role) or public.is_admin_or_ceo(_uid)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  raise exception 'Wybierz kierowcę przy załadunku.' using errcode = 'P0001';
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5d. przypisz_trase (ADR-039 pkt 1): treść z N7 (20261206133239), jedyna zmiana to zapis truck_id =
-- _auto_kierowcy w przystanku. Ta sama sygnatura, SECURITY INVOKER i granty.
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
