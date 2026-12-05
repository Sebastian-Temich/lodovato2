-- Luki RLS z analizy na poziomie wierszy i kolumn (issue #10, T3; ADR-003 pkt 1 i 2).
--
-- Uzupełnia rls_macierz.sql o przypadki, których jedna próba na komórkę nie oddaje: dowolna cena i
-- status pozycji B2B, dowolne kolumny rezerwacji i dostaw, e-mail w profilu, raporty punktu dla
-- cudzej lokalizacji, dane osobowe w alerts i adresy punktów. Asercje opisują zachowanie
-- oczekiwane; luki są w blokach todo z B-1NN (opisy w docs/07-realizacja/T-10.md). Kontrole
-- własności (BOLA) i eskalacji ról, które dziś działają, są zwykłymi asercjami.
-- N2 (issue #37, ADR-007, ADR-008): B-101, B-107 i B-108 naprawione, ich asercje są zwykłymi
-- testami regresji (W-08); nowa asercja W-07/K4: admin i ceo nie zmieniają e-maila cudzego profilu.
begin;

-- Fikstury: zamówienie i rezerwacja innego klienta (konto bez roli jako client_id).
insert into public.b2b_orders (id, client_id, status) values
  ('7e570000-0000-4000-8000-000000000040', 'a0000000-0000-4000-8000-000000000009', 'submitted');
insert into public.b2b_reservations (id, order_id, flavor_id, quantity)
select '7e570000-0000-4000-8000-000000000041', '7e570000-0000-4000-8000-000000000040', id, 1
from public.flavors where slug = 'smietanka';

create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'admin' then 'a0000000-0000-4000-8000-000000000001'
    when 'ceo' then 'a0000000-0000-4000-8000-000000000002'
    when 'production_manager' then 'a0000000-0000-4000-8000-000000000003'
    when 'warehouse' then 'a0000000-0000-4000-8000-000000000004'
    when 'logistics' then 'a0000000-0000-4000-8000-000000000005'
    when 'driver' then 'a0000000-0000-4000-8000-000000000006'
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
    when 'b2b_client' then 'a0000000-0000-4000-8000-000000000008'
    when 'bez_roli' then 'a0000000-0000-4000-8000-000000000009'
  end)::uuid
$$;

create function pg_temp.proba(_kto text, _sql text, _select boolean default false) returns text
language plpgsql as $$
declare
  _n bigint;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    if _kto = 'anon' then
      perform set_config('request.jwt.claims', '{"role":"anon"}', true);
      perform set_config('role', 'anon', true);
    else
      perform set_config('request.jwt.claims',
        json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
      perform set_config('role', 'authenticated', true);
    end if;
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

create function pg_temp.dostep(_kto text, _sql text, _select boolean default false) returns text
language sql as $$
  select case
    when w like 'ok:%' then case when split_part(w, ':', 2)::bigint > 0 then 'tak' else 'nie' end
    when w like 'blad:42501:%' then 'nie'
    else w
  end
  from (select pg_temp.proba(_kto, _sql, _select) as w) x
$$;

select plan(32);

-- ---------------------------------------------------------------------------------------------
-- alerts (B-101): dane osobowe z rejestracji
-- ---------------------------------------------------------------------------------------------
select is(
  pg_temp.dostep('bez_roli', $q$select 1 from public.alerts where message like 'Nowa rejestracja:%' and message like '%@example.test%'$q$, true),
  'nie',
  'B-101: konto bez roli nie czyta alertów z e-mailem innych rejestracji'
);
select is(
  pg_temp.dostep('admin', $q$select 1 from public.alerts where message like 'Nowa rejestracja:%'$q$, true),
  'tak',
  'admin czyta alerty rejestracji (pulpit F-02)'
);

-- ---------------------------------------------------------------------------------------------
-- inventory_moves (B-102): zapis klienta B2B
-- ---------------------------------------------------------------------------------------------
select todo('B-102', 1);
select is(
  pg_temp.dostep('b2b_client', $q$insert into public.inventory_moves (batch_id, from_location, quantity, type, created_by)
    select id, '4e26573c-b007-4136-aea4-c2ba110dcda2', 1, 'correction', auth.uid() from public.production_batches where batch_number = 'LOD-2026-9001'$q$),
  'nie',
  'B-102: klient B2B nie zapisuje korekty zdejmującej towar z Mroźni'
);

-- ---------------------------------------------------------------------------------------------
-- b2b_order_items (B-103, B-104): cena i status zamówienia
-- ---------------------------------------------------------------------------------------------
select todo('B-103', 1);
select is(
  pg_temp.dostep('b2b_client', $q$insert into public.b2b_order_items (order_id, flavor_id, quantity, price)
    select 'e0000000-0000-4000-8000-000000000001', id, 1, price + 999 from public.flavors where slug = 'smietanka'$q$),
  'nie',
  'B-103: klient B2B nie dopisuje pozycji z ceną inną niż cena smaku'
);
select todo('B-104', 1);
select is(
  pg_temp.dostep('b2b_client', $q$insert into public.b2b_order_items (order_id, flavor_id, quantity, price)
    select 'e0000000-0000-4000-8000-000000000005', id, 1, price from public.flavors where slug = 'smietanka'$q$),
  'nie',
  'B-104: klient B2B nie dopisuje pozycji do własnego zamówienia dostarczonego (delivered)'
);
select is(
  pg_temp.dostep('b2b_client', $q$insert into public.b2b_order_items (order_id, flavor_id, quantity, price)
    select '7e570000-0000-4000-8000-000000000040', id, 1, price from public.flavors where slug = 'smietanka'$q$),
  'nie',
  'klient B2B nie dopisuje pozycji do zamówienia innego klienta'
);

-- ---------------------------------------------------------------------------------------------
-- b2b_reservations (B-105): dowolne kolumny rezerwacji
-- ---------------------------------------------------------------------------------------------
select todo('B-105', 2);
select is(
  pg_temp.dostep('b2b_client', $q$update public.b2b_reservations set quantity = 999 where order_id = 'e0000000-0000-4000-8000-000000000001'$q$),
  'nie',
  'B-105: klient B2B nie zmienia ilości rezerwacji własnego zamówienia'
);
select is(
  pg_temp.dostep('b2b_client', $q$update public.b2b_reservations set is_active = true where order_id = 'e0000000-0000-4000-8000-000000000006'$q$),
  'nie',
  'B-105: klient B2B nie wznawia rezerwacji anulowanego zamówienia'
);
select is(
  pg_temp.dostep('b2b_client', $q$update public.b2b_reservations set is_active = false where order_id = 'e0000000-0000-4000-8000-000000000001'$q$),
  'tak',
  'klient B2B zwalnia rezerwacje własnego zamówienia przy anulowaniu (F-26)'
);
select is(
  pg_temp.dostep('b2b_client', $q$update public.b2b_reservations set quantity = 999 where id = '7e570000-0000-4000-8000-000000000041'$q$),
  'nie',
  'klient B2B nie zmienia rezerwacji zamówienia innego klienta'
);

-- ---------------------------------------------------------------------------------------------
-- delivery_points (B-106): kolumny, które zmienia odbiorca i kierowca
-- ---------------------------------------------------------------------------------------------
select todo('B-106', 2);
select is(
  pg_temp.dostep('b2b_client', $q$update public.delivery_points set driver_id = auth.uid() where id = '92000000-0000-4000-8000-000000000001'$q$),
  'nie',
  'B-106: klient B2B nie przepina kierowcy dostawy do swojego punktu'
);
select is(
  pg_temp.dostep('pos_leader', $q$update public.delivery_points set signature_data = 'podpis-podrobiony' where id = '92000000-0000-4000-8000-000000000002'$q$),
  'nie',
  'B-106: kierownik punktu nie zmienia podpisu dostawy (podpis zbiera kierowca)'
);
-- Polityka kierowcy nie ma WITH CHECK, więc Postgres sprawdza nowy wiersz warunkiem USING
-- (driver_id = auth.uid()): przepięcie na innego kierowcę jest odrzucane już dziś.
select is(
  pg_temp.dostep('driver', $q$update public.delivery_points set driver_id = 'a0000000-0000-4000-8000-000000000005' where id = '92000000-0000-4000-8000-000000000001'$q$),
  'nie',
  'kierowca nie przepisuje swojej dostawy na innego kierowcę'
);
select is(
  pg_temp.dostep('pos_leader', $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = now() where id = '92000000-0000-4000-8000-000000000007'$q$),
  'tak',
  'kierownik punktu potwierdza odbiór dostawy do swojego punktu (F-23)'
);
select is(
  pg_temp.dostep('b2b_client', $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = now() where id = '92000000-0000-4000-8000-000000000008'$q$),
  'tak',
  'klient B2B potwierdza odbiór dostawy do swojego punktu (F-23)'
);
select is(
  pg_temp.dostep('driver', $q$update public.delivery_points set status = 'delivered', delivered_at = now() where id = '92000000-0000-4000-8000-000000000001'$q$),
  'tak',
  'kierowca oznacza swoją dostawę jako dostarczoną (F-18)'
);
select is(
  pg_temp.dostep('pos_leader', $q$update public.delivery_points set recipient_confirmed = true where id = '92000000-0000-4000-8000-000000000001'$q$),
  'nie',
  'kierownik punktu nie potwierdza dostawy do cudzego punktu'
);

-- ---------------------------------------------------------------------------------------------
-- profiles (B-107): e-mail w profilu
-- ---------------------------------------------------------------------------------------------
-- Grant kolumnowy (ADR-008): authenticated ma UPDATE tylko kolumny name, więc zmiana email kończy
-- się odmową uprawnień 42501, a nie cichym brakiem zmienionych wierszy.
select matches(
  pg_temp.proba('pos_leader', $q$update public.profiles set email = 'inny-adres@example.test' where user_id = auth.uid()$q$),
  '^blad:42501:',
  'B-107: użytkownik nie zmienia e-maila we własnym profilu (e-mail pochodzi z Auth, odmowa 42501)'
);
select is(
  pg_temp.dostep('pos_leader', $q$update public.profiles set name = 'Nowa nazwa' where user_id = auth.uid()$q$),
  'tak',
  'użytkownik zmienia nazwę we własnym profilu'
);
select is(
  pg_temp.dostep('pos_leader', $q$update public.profiles set name = 'Przejęte' where user_id = 'a0000000-0000-4000-8000-000000000001'$q$),
  'nie',
  'użytkownik nie zmienia cudzego profilu'
);
select is(
  pg_temp.dostep('admin', $q$update public.profiles set email = 'inny-adres@example.test' where user_id = 'a0000000-0000-4000-8000-000000000007'$q$),
  'nie',
  'W-07/K4: admin nie zmienia e-maila cudzego profilu'
);
select is(
  pg_temp.dostep('ceo', $q$update public.profiles set email = 'inny-adres@example.test' where user_id = 'a0000000-0000-4000-8000-000000000007'$q$),
  'nie',
  'W-07/K4: ceo nie zmienia e-maila cudzego profilu'
);
select is(
  pg_temp.dostep('bez_roli', $q$select 1 from public.profiles where user_id <> auth.uid()$q$, true),
  'nie',
  'konto bez roli widzi tylko własny profil'
);

-- ---------------------------------------------------------------------------------------------
-- pos_locations (B-108): adresy punktów
-- ---------------------------------------------------------------------------------------------
select is(
  pg_temp.dostep('bez_roli', $q$select address from public.pos_locations where address <> ''$q$, true),
  'nie',
  'B-108: konto bez roli nie czyta adresów punktów'
);

-- ---------------------------------------------------------------------------------------------
-- pos_daily_reports, pos_shortage_reports (B-109): raport dla cudzej lokalizacji
-- ---------------------------------------------------------------------------------------------
select todo('B-109', 2);
select is(
  pg_temp.dostep('pos_leader', $q$insert into public.pos_daily_reports (location_id, reported_by) values ('b0000000-0000-4000-8000-000000000003', auth.uid())$q$),
  'nie',
  'B-109: kierownik punktu nie zapisuje raportu dziennego punktu, którego nie prowadzi'
);
select is(
  pg_temp.dostep('pos_leader', $q$insert into public.pos_shortage_reports (location_id, flavor_id, system_quantity, actual_quantity, reported_by)
    select 'b0000000-0000-4000-8000-000000000003', id, 1, 0, auth.uid() from public.flavors where slug = 'smietanka'$q$),
  'nie',
  'B-109: kierownik punktu nie zapisuje raportu braków punktu, którego nie prowadzi'
);
select is(
  pg_temp.dostep('pos_leader', $q$insert into public.pos_daily_reports (location_id, reported_by) values ('b0000000-0000-4000-8000-000000000002', auth.uid())$q$),
  'tak',
  'kierownik punktu zapisuje raport dzienny swojego punktu'
);

-- ---------------------------------------------------------------------------------------------
-- Własność wierszy (BOLA) i eskalacja ról: zachowanie poprawne dziś
-- ---------------------------------------------------------------------------------------------
select is(
  pg_temp.dostep('b2b_client', $q$select 1 from public.b2b_orders where client_id <> auth.uid()$q$, true),
  'nie',
  'klient B2B nie widzi zamówień innego klienta'
);
select is(
  pg_temp.dostep('driver', $q$select 1 from public.delivery_points where driver_id <> auth.uid()$q$, true),
  'nie',
  'kierowca nie widzi dostaw innego kierowcy'
);
select is(
  pg_temp.dostep('bez_roli', $q$insert into public.user_roles (user_id, role) values (auth.uid(), 'admin')$q$),
  'nie',
  'konto bez roli nie nadaje sobie roli admin'
);
select is(
  pg_temp.dostep('pos_leader', $q$update public.user_roles set role = 'admin' where user_id = auth.uid()$q$),
  'nie',
  'kierownik punktu nie zmienia swojej roli na admin'
);
select is(
  pg_temp.dostep('pos_leader', $q$select 1 from public.user_roles where user_id <> auth.uid()$q$, true),
  'nie',
  'kierownik punktu nie widzi ról innych kont'
);

select * from finish();
rollback;
