-- Potwierdzenie dostawy i potwierdzenie odbioru w jednej operacji (issue #69, T18, N7; ADR-022,
-- ADR-024; karta W-39, reguły N6 z ADR-019–ADR-021). Błąd: B-614 (potwierdzenie krok po kroku, błąd w
-- połowie zostawiał punkt „dostarczony” bez ruchów albo potwierdzenie bez domknięcia zamówienia). Nazwy
-- asercji mają numer błędu albo kryterium.
--
-- Metody (wzór n7_wydanie_trasy.sql):
--   - pg_temp.wykonaj: wywołanie jako tożsamość, wynik 'ok:…' albo 'blad:SQLSTATE:komunikat'; skutki
--     udanego wywołania zostają do końca transakcji testu (asercje skutków niżej);
--   - pg_temp.skutek: to samo wywołanie w podtransakcji wycofanej po pomiarze; wynik to rezultat
--     wywołania, liczba nowych wierszy we wszystkich tabelach operacji i to, czy zmieniły się istniejące
--     wiersze (punkty trasy z potwierdzeniem i podpisem, ruchy, zamówienia, zapotrzebowania; odczyt
--     właściciela bazy). Opcjonalnie: rola wołającego usunięta z user_roles na czas próby i
--     przygotowanie jako właściciel bazy (trigger wymuszający błąd ostatniego kroku).
--
-- Tożsamości (seed): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05 (Auto
-- Testowe 2, b0…06), driver …06 (Auto Testowe 1, b0…05), pos_leader …07 (lider Rynku b0…02),
-- b2b_client …08 (lider Kawiarni b0…04, b2b_virtual), bez_roli …09; anon bez JWT użytkownika.
begin;
select plan(68);

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 7e570000-…-0000000009NN, smak z prefiksem n7d-.
-- ---------------------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000000990', 'authenticated', 'authenticated',
        'n7-dostawy-klient-b@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fikstura N7"}', now(), now());
insert into public.user_roles (user_id, role) values ('7e570000-0000-4000-8000-000000000990', 'b2b_client');

insert into public.flavors (id, slug, name) values
  ('7e570000-0000-4000-8000-000000000900', 'n7d-dostawy', 'Smak N7 dostawy');

-- Partie: 911 (K1, 4 szt. na aucie kierowcy), 912 (K2, 2 szt. na aucie kierowcy przy pozycji 4 szt.),
-- 913 i 914 (K3, po 4 szt. na aucie logistyka), 915 (kierowca do punktu z zapotrzebowaniem, 2 szt.),
-- 916 (wymuszony błąd ostatniego kroku, 1 szt. na aucie kierowcy).
insert into public.production_batches (id, batch_number, flavor_id, quantity, production_date)
select ('7e570000-0000-4000-8000-000000000' || n)::uuid, 'N7D-0' || n, '7e570000-0000-4000-8000-000000000900', 4,
       now() - interval '3 days'
from unnest(array['911', '912', '913', '914', '915', '916']) n;
insert into public.inventory_moves (batch_id, to_location, quantity, type, batch_type, created_by)
select b.id, '4e26573c-b007-4136-aea4-c2ba110dcda2', b.quantity, 'production', 'full', 'a0000000-0000-4000-8000-000000000003'
from public.production_batches b where b.batch_number like 'N7D-09__';
insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, batch_type, created_by) values
  ('7e570000-0000-4000-8000-000000000911', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 4, 'transfer', 'full', 'a0000000-0000-4000-8000-000000000004'),
  ('7e570000-0000-4000-8000-000000000912', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 2, 'transfer', 'full', 'a0000000-0000-4000-8000-000000000004'),
  ('7e570000-0000-4000-8000-000000000913', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000006', 4, 'dispatch', 'full', 'a0000000-0000-4000-8000-000000000005'),
  ('7e570000-0000-4000-8000-000000000914', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000006', 4, 'dispatch', 'full', 'a0000000-0000-4000-8000-000000000005'),
  ('7e570000-0000-4000-8000-000000000915', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 2, 'transfer', 'full', 'a0000000-0000-4000-8000-000000000004'),
  ('7e570000-0000-4000-8000-000000000916', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 1, 'transfer', 'full', 'a0000000-0000-4000-8000-000000000004');

-- Zamówienia hurtowe i zapotrzebowania (w drodze). Notatka „N7 wymuszony błąd” uruchamia trigger testowy.
insert into public.b2b_orders (id, client_id, status, notes) values
  ('7e570000-0000-4000-8000-000000000931', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'N7D'),
  ('7e570000-0000-4000-8000-000000000936', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'N7 wymuszony błąd'),
  ('7e570000-0000-4000-8000-000000000972', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'N7D'),
  ('7e570000-0000-4000-8000-000000000976', '7e570000-0000-4000-8000-000000000990', 'in_route', 'N7D cudzy klient');
insert into public.pos_requests (id, location_id, created_by, status, notes) values
  ('7e570000-0000-4000-8000-000000000943', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route', 'N7D'),
  ('7e570000-0000-4000-8000-000000000944', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route', 'N7D'),
  ('7e570000-0000-4000-8000-000000000945', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route', 'N7D'),
  ('7e570000-0000-4000-8000-000000000971', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route', 'N7D'),
  ('7e570000-0000-4000-8000-000000000973', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route', 'N7 wymuszony błąd');

-- Zlecenia wydania z powiązaniem order_id (9NN zlecenia = 92N/96N).
insert into public.transfer_orders (id, recipient_type, recipient_id, recipient_name, created_by, order_id) values
  ('7e570000-0000-4000-8000-000000000921', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Fikstura N7', 'a0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000931'),
  ('7e570000-0000-4000-8000-000000000923', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N7', 'a0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000943'),
  ('7e570000-0000-4000-8000-000000000924', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N7', 'a0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000944'),
  ('7e570000-0000-4000-8000-000000000925', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N7', 'a0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000945'),
  ('7e570000-0000-4000-8000-000000000926', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Fikstura N7', 'a0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000936'),
  ('7e570000-0000-4000-8000-000000000961', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N7', 'a0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000971'),
  ('7e570000-0000-4000-8000-000000000962', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Fikstura N7', 'a0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000972'),
  ('7e570000-0000-4000-8000-000000000963', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N7', 'a0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000973'),
  ('7e570000-0000-4000-8000-000000000966', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Fikstura N7', 'a0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000976');

-- Punkty trasy do potwierdzenia dostawy (pending): 901 kierowca → Kawiarnia (zamówienie 931), 902
-- kierowca → Rynek bez zlecenia (K2), 903 i 904 logistyk → Rynek (zapotrzebowania 943, 944), 905
-- kierowca → Rynek (zapotrzebowanie 945), 906 kierowca → Kawiarnia (zamówienie 936 z wymuszonym błędem).
-- Punkty do potwierdzenia odbioru: 951 Rynek delivered (971), 952 Kawiarnia delivered (972), 953 Rynek
-- delivered (973 z wymuszonym błędem), 954 Rynek failed, 955 Rynek już potwierdzony, 956 Kawiarnia
-- delivered z zamówieniem cudzego klienta (976).
insert into public.delivery_points (id, driver_id, location_id, transfer_order_id, name, address, status, delivered_at, recipient_confirmed, recipient_confirmed_at, delivery_date) values
  ('7e570000-0000-4000-8000-000000000901', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000921', 'Fikstura N7', 'ul. Testowa 4', 'pending', null, false, null, current_date),
  ('7e570000-0000-4000-8000-000000000902', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', null, 'Fikstura N7', 'ul. Testowa 2', 'pending', null, false, null, current_date),
  ('7e570000-0000-4000-8000-000000000903', 'a0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000923', 'Fikstura N7', 'ul. Testowa 2', 'pending', null, false, null, current_date),
  ('7e570000-0000-4000-8000-000000000904', 'a0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000924', 'Fikstura N7', 'ul. Testowa 2', 'pending', null, false, null, current_date),
  ('7e570000-0000-4000-8000-000000000905', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000925', 'Fikstura N7', 'ul. Testowa 2', 'pending', null, false, null, current_date),
  ('7e570000-0000-4000-8000-000000000906', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000926', 'Fikstura N7', 'ul. Testowa 4', 'pending', null, false, null, current_date),
  ('7e570000-0000-4000-8000-000000000951', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000961', 'Fikstura N7', 'ul. Testowa 2', 'delivered', now() - interval '1 hour', false, null, current_date),
  ('7e570000-0000-4000-8000-000000000952', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000962', 'Fikstura N7', 'ul. Testowa 4', 'delivered', now() - interval '1 hour', false, null, current_date),
  ('7e570000-0000-4000-8000-000000000953', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000963', 'Fikstura N7', 'ul. Testowa 2', 'delivered', now() - interval '1 hour', false, null, current_date),
  ('7e570000-0000-4000-8000-000000000954', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', null, 'Fikstura N7', 'ul. Testowa 2', 'failed', null, false, null, current_date),
  ('7e570000-0000-4000-8000-000000000955', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', null, 'Fikstura N7', 'ul. Testowa 2', 'delivered', now() - interval '1 day', true, now() - interval '1 day', current_date),
  ('7e570000-0000-4000-8000-000000000956', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000966', 'Fikstura N7', 'ul. Testowa 4', 'delivered', now() - interval '1 hour', false, null, current_date);
insert into public.delivery_items (delivery_point_id, flavor_id, batch_id, quantity) values
  ('7e570000-0000-4000-8000-000000000901', '7e570000-0000-4000-8000-000000000900', '7e570000-0000-4000-8000-000000000911', 4),
  ('7e570000-0000-4000-8000-000000000902', '7e570000-0000-4000-8000-000000000900', '7e570000-0000-4000-8000-000000000912', 4),
  ('7e570000-0000-4000-8000-000000000903', '7e570000-0000-4000-8000-000000000900', '7e570000-0000-4000-8000-000000000913', 4),
  ('7e570000-0000-4000-8000-000000000904', '7e570000-0000-4000-8000-000000000900', '7e570000-0000-4000-8000-000000000914', 4),
  ('7e570000-0000-4000-8000-000000000905', '7e570000-0000-4000-8000-000000000900', '7e570000-0000-4000-8000-000000000915', 2),
  ('7e570000-0000-4000-8000-000000000906', '7e570000-0000-4000-8000-000000000900', '7e570000-0000-4000-8000-000000000916', 1);

-- ---------------------------------------------------------------------------------------------
-- Pomocnicze
-- ---------------------------------------------------------------------------------------------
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

-- Tożsamość jak PostgREST: anon albo zalogowany użytkownik.
create function pg_temp.jako(_kto text) returns void language plpgsql as $$
begin
  if _kto = 'anon' then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    perform set_config('role', 'anon', true);
  else
    perform set_config('request.jwt.claims',
      json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
  end if;
end
$$;

-- Wywołanie jako tożsamość; skutki udanego wywołania zostają.
create function pg_temp.wykonaj(_kto text, _sql text) returns text language plpgsql as $$
declare
  _rola text := current_user;
  _stan text;
  _komunikat text;
begin
  begin
    perform pg_temp.jako(_kto);
    execute _sql;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    return 'ok';
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Liczba wierszy zapytania jako tożsamość (RLS wołającego); tożsamość przywrócona po odczycie.
create function pg_temp.liczba_jako(_kto text, _sql text) returns int language plpgsql as $$
declare
  _rola text := current_user;
  _n int;
begin
  perform pg_temp.jako(_kto);
  execute _sql into _n;
  perform set_config('role', _rola, true);
  perform set_config('request.jwt.claims', '', true);
  return _n;
end
$$;

-- Wiersze tabel operacji i odcisk istniejących wierszy (właściciel bazy, bez RLS).
create function pg_temp.wiersze() returns bigint language sql as $$
  select (select count(*) from public.transfer_orders)
       + (select count(*) from public.transfer_order_items)
       + (select count(*) from public.inventory_moves)
       + (select count(*) from public.delivery_points)
       + (select count(*) from public.delivery_items)
$$;
create function pg_temp.odcisk() returns text language sql as $$
  select md5(coalesce((select string_agg(format('%s|%s|%s', id, status, updated_at), ',' order by id) from public.b2b_orders), '')
          || coalesce((select string_agg(format('%s|%s', id, status), ',' order by id) from public.pos_requests), '')
          || coalesce((select string_agg(format('%s|%s|%s|%s', id, quantity, from_location, to_location), ',' order by id)
                       from public.inventory_moves), '')
          || coalesce((select string_agg(format('%s|%s|%s|%s|%s|%s', id, status, delivered_at, signature_data,
                                                recipient_confirmed, recipient_confirmed_at), ',' order by id)
                       from public.delivery_points), ''))
$$;

-- Skutek wywołania jako tożsamość, wycofany po pomiarze: 'WYNIK | nowe wiersze: N | dane: bez zmian'.
create function pg_temp.skutek(_kto text, _sql text, _bez_roli boolean default false,
                               _przygotuj text default null, _komunikat boolean default false)
returns text language plpgsql as $$
declare
  _rola text := current_user;
  _przed bigint;
  _odcisk text;
  _w text;
  _stan text;
  _tekst text;
  _szczegoly text;
begin
  begin
    if _przygotuj is not null then
      execute _przygotuj;
    end if;
    if _bez_roli then
      delete from public.user_roles where user_id = pg_temp.uid(_kto);
    end if;
    _przed := pg_temp.wiersze();
    _odcisk := pg_temp.odcisk();
    begin
      perform pg_temp.jako(_kto);
      execute _sql;
      _w := 'ok';
    exception when others then
      get stacked diagnostics _stan = returned_sqlstate, _tekst = message_text;
      _w := 'blad:' || _stan || case when _komunikat then ':' || _tekst else '' end;
    end;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    raise exception using errcode = 'PT001', message = 'skutek-koniec',
      detail = (pg_temp.wiersze() - _przed)::text || '|'
               || case when pg_temp.odcisk() = _odcisk then 'bez zmian' else 'zmienione' end;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _tekst = message_text, _szczegoly = pg_exception_detail;
    if _stan <> 'PT001' then
      return 'blad-proby:' || _stan || ':' || _tekst;
    end if;
  end;
  return _w || ' | nowe wiersze: ' || split_part(_szczegoly, '|', 1) || ' | dane: ' || split_part(_szczegoly, '|', 2);
end
$$;

-- Wywołania funkcji z literałami: punkt i partia jako końcówka NNN identyfikatora fikstury.
create function pg_temp.dostawa(_punkt text, _stan text, _auto text, _partia text, _ilosc int, _podpis text default null)
returns text language sql as $$
  select format($q$select public.potwierdz_dostawe(%L::uuid, %L, %L::uuid, %L::jsonb, %L)$q$,
    '7e570000-0000-4000-8000-000000000' || _punkt, _stan, _auto,
    case when _partia is null then '[]'
         else json_build_array(json_build_object('batch_id', '7e570000-0000-4000-8000-000000000' || _partia, 'quantity', _ilosc))::text end,
    _podpis)
$$;
create function pg_temp.odbior(_punkt text) returns text language sql as $$
  select format($q$select public.potwierdz_odbior(%L::uuid)$q$, '7e570000-0000-4000-8000-000000000' || _punkt)
$$;

-- Odczyty właściciela bazy.
create function pg_temp.punkt(_punkt text) returns text language sql as $$
  select concat_ws('|', status, (delivered_at is not null)::text, coalesce(signature_data, '-'), recipient_confirmed::text,
                   (recipient_confirmed_at is not null)::text)
  from public.delivery_points where id = ('7e570000-0000-4000-8000-000000000' || _punkt)::uuid
$$;
create function pg_temp.dostawy_partii(_partia text) returns text[] language sql as $$
  select array_agg(format('%s|%s|%s|%s|%s|%s', m.type, m.from_location, m.to_location, m.quantity, m.created_by, m.notes) order by m.created_at, m.id)
  from public.inventory_moves m
  where m.batch_id = ('7e570000-0000-4000-8000-000000000' || _partia)::uuid and m.type = 'delivery'
$$;
create function pg_temp.stan(_partia text, _lokalizacja text) returns int language sql as $$
  select coalesce(sum(case when m.to_location = _lokalizacja::uuid then m.quantity else -m.quantity end), 0)::int
  from public.inventory_moves m
  where m.batch_id = ('7e570000-0000-4000-8000-000000000' || _partia)::uuid
    and _lokalizacja::uuid in (m.to_location, m.from_location)
$$;
create function pg_temp.zap(_id text) returns text language sql as $$
  select status from public.pos_requests where id = ('7e570000-0000-4000-8000-000000000' || _id)::uuid
$$;
create function pg_temp.zam(_id text) returns text language sql as $$
  select status from public.b2b_orders where id = ('7e570000-0000-4000-8000-000000000' || _id)::uuid
$$;

-- Trigger testowy wymuszający błąd ostatniego kroku (W-41/K2 „wszystko albo nic”, W-39/K4 „błąd
-- domknięcia”): zmiana stanu zamówienia albo zapotrzebowania z notatką „N7 wymuszony błąd”.
create function pg_temp.wymus_blad() returns text language sql as $$
  select $q$
    create function public.n7d_wymus_blad() returns trigger language plpgsql as $f$
    begin
      if (to_jsonb(NEW)->>'notes') = 'N7 wymuszony błąd' then
        raise exception 'N7: wymuszony błąd ostatniego kroku' using errcode = 'P0001';
      end if;
      return NEW;
    end $f$;
    create trigger n7d_wymus_blad before update on public.b2b_orders
      for each row execute function public.n7d_wymus_blad();
    create trigger n7d_wymus_blad before update on public.pos_requests
      for each row execute function public.n7d_wymus_blad();
  $q$
$$;

-- Auta: kierowca …06 → Auto Testowe 1 (b0…05), logistyk …05 → Auto Testowe 2 (b0…06).
create temp table a (klucz text primary key, id text);
insert into a values ('KIER', 'b0000000-0000-4000-8000-000000000005'), ('LOG', 'b0000000-0000-4000-8000-000000000006'),
                     ('RYNEK', 'b0000000-0000-4000-8000-000000000002'), ('KAW', 'b0000000-0000-4000-8000-000000000004');
create function pg_temp.a(_k text) returns text language sql stable as $$ select id from a where klucz = _k $$;

-- ---------------------------------------------------------------------------------------------
-- Granty i bezpieczeństwo funkcji (ADR-022 pkt 2, 4; W-41/K2, K3)
-- ---------------------------------------------------------------------------------------------
select is(
  (select array_agg(format('%s|%s|%s|%s|%s|%s', p.proname, p.prosecdef, coalesce(p.proconfig::text, '-'),
            has_function_privilege('anon', p.oid, 'EXECUTE'),
            exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
                    where x.grantee = 0 and x.privilege_type = 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE')) order by p.proname)
   from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('potwierdz_dostawe', 'potwierdz_odbior')),
  -- N16, ADR-039 pkt 5 (issue #220): potwierdz_odbior SECURITY DEFINER (zapis przez straż statusu
  -- przystanku). Do N16: 'potwierdz_odbior|f|…'.
  array['potwierdz_dostawe|f|{"search_path=\"\""}|f|f|t', 'potwierdz_odbior|t|{"search_path=\"\""}|f|f|t'],
  'ADR-022 pkt 2, 4, N16 ADR-039 pkt 5: potwierdz_dostawe SECURITY INVOKER, potwierdz_odbior SECURITY DEFINER, pusty search_path, bez EXECUTE dla PUBLIC i anon, z EXECUTE dla authenticated'
);

-- N16, ADR-039 pkt 5, W-85/K5 (issue #220): potwierdz_dostawe odmawia każdemu wołającemu
-- („Dostawę potwierdza odbiorca.”, 42501) przed jakąkolwiek walidacją i zapisem. Asercje W-39 niżej
-- zostają, ale oczekują odmowy i danych bez zmian; oczekiwania do N16 (P0001, 22023, 'ok' i skutki
-- dostawy kierowcy i logistyka) w komentarzach i w historii git. Dostawę kończy odbiorca:
-- potwierdz_dostawe_odbiorcy (n16_dostawa_odbiorcy.sql) albo potwierdz_odbior na przystanku pending (niżej).

-- ---------------------------------------------------------------------------------------------
-- W-39/K2, K5: odmowy i błędy potwierdzenia dostawy (przed pozytywnymi; skutki wycofane)
-- ---------------------------------------------------------------------------------------------
-- N16: do N16 'blad:P0001' w obu asercjach niżej.
select is(pg_temp.skutek('driver', pg_temp.dostawa('902', 'delivered', pg_temp.a('KIER'), '912', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K2, N16: ruch 4 szt. ponad stan auta → odmowa 42501, punkt, ruchy i zamówienie bez zmian');
select is(pg_temp.skutek('driver', pg_temp.dostawa('906', 'delivered', pg_temp.a('KIER'), '916', 1), false, pg_temp.wymus_blad()),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-41/K2, N16: odmowa 42501 przed zapisem, punkt i ruch dostawy bez zmian');
select is(pg_temp.skutek('driver', pg_temp.dostawa('903', 'delivered', pg_temp.a('KIER'), '913', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: kierowca innej dostawy (punkt logistyka) → 42501 i dane bez zmian');
select is(pg_temp.skutek('logistics', pg_temp.dostawa('901', 'delivered', pg_temp.a('LOG'), '911', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: logistyk nie potwierdza dostawy kierowcy → 42501 i dane bez zmian');
select is(pg_temp.skutek('pos_leader', pg_temp.dostawa('902', 'delivered', null, '912', 1)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: odbiorca punktu nie potwierdza dostawy za kierowcę → 42501 i dane bez zmian');
select is(pg_temp.skutek('b2b_client', pg_temp.dostawa('901', 'delivered', null, '911', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: klient hurtowy nie potwierdza dostawy → 42501 i dane bez zmian');
select is(pg_temp.skutek('admin', pg_temp.dostawa('901', 'delivered', null, '911', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: zarząd nie potwierdza dostawy kierowcy (jak dziś: brak polityki UPDATE punktu) → 42501');
select is(pg_temp.skutek('bez_roli', pg_temp.dostawa('901', 'delivered', null, '911', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: konto bez roli → 42501 i dane bez zmian');
select is(pg_temp.skutek('driver', pg_temp.dostawa('901', 'delivered', pg_temp.a('KIER'), '911', 4), true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5, W-41/K2: kierowca punktu z rolą usuniętą w transakcji → 42501 i dane bez zmian');
select is(pg_temp.skutek('logistics', pg_temp.dostawa('903', 'partial', pg_temp.a('LOG'), '913', 2), true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5, W-41/K2: logistyk z rolą usuniętą w transakcji → 42501 i dane bez zmian');
select is(pg_temp.skutek('anon', pg_temp.dostawa('901', 'delivered', pg_temp.a('KIER'), '911', 4), false, null, true),
  'blad:42501:permission denied for function potwierdz_dostawe | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: anon bez EXECUTE potwierdz_dostawe (42501) i dane bez zmian');
select is(pg_temp.skutek('driver', pg_temp.dostawa('901', 'delivered', pg_temp.a('LOG'), '911', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-39 „Pola”: auto, którego wołający nie prowadzi → 42501 i dane bez zmian');
-- N16: do N16 'blad:22023' w trzech asercjach niżej (walidacja pól przed zapisem).
select is(pg_temp.skutek('driver', pg_temp.dostawa('901', 'delivered', pg_temp.a('KIER'), '911', 5)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-39 „Pola”, N16: ilość ponad pozycję punktu (5 z 4) → odmowa 42501 i dane bez zmian');
select is(pg_temp.skutek('driver', pg_temp.dostawa('901', 'delivered', pg_temp.a('KIER'), '911', -1)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-39 „Pola”, N16: ilość ujemna → odmowa 42501 i dane bez zmian');
select is(pg_temp.skutek('driver', pg_temp.dostawa('901', 'zgubiona', pg_temp.a('KIER'), '911', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-39 „Pola”, N16: stan spoza delivered, partial, failed → odmowa 42501 i dane bez zmian');

-- ---------------------------------------------------------------------------------------------
-- W-39/K1: pełna dostawa kierowcy 4 szt. (zamówienie hurtowe)
-- N16 (W-85 R5): kierowca nie potwierdza dostawy; do N16: 'ok', punkt 'delivered|true|podpis-K1|false|false',
-- ruch delivery 4 szt. auto kierowcy → Kawiarnia, auto 0 szt., zamówienie delivered, ponowienie P0001
-- „Dostawa już potwierdzona”.
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.wykonaj('driver', pg_temp.dostawa('901', 'delivered', pg_temp.a('KIER'), '911', 4, 'podpis-K1')),
  'blad:42501:Dostawę potwierdza odbiorca.',
  'W-39/K1, N16 (W-85/K5): kierowca nie potwierdza dostawy przez potwierdz_dostawe');
select is(pg_temp.punkt('901'), 'pending|false|-|false|false',
  'W-39/K1, N16: punkt pending bez daty, podpisu i potwierdzenia');
select is(pg_temp.dostawy_partii('911'), null::text[], 'W-39/K1, N16: brak ruchu delivery');
select is(pg_temp.stan('911', pg_temp.a('KIER')), 4, 'W-39/K1, N16: na aucie kierowcy nadal 4 szt. partii');
select is(pg_temp.zam('931'), 'in_route', 'W-39/K1, N16: powiązane zamówienie hurtowe nadal w trasie');
select is(pg_temp.skutek('driver', pg_temp.dostawa('901', 'delivered', pg_temp.a('KIER'), '911', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-39 (przypadek brzegowy), N16: ponowna próba kierowcy → 42501 bez nowych ruchów');
select is(pg_temp.skutek('driver', pg_temp.dostawa('901', 'delivered', pg_temp.a('KIER'), '911', 4), false, null, true),
  'blad:42501:Dostawę potwierdza odbiorca. | nowe wiersze: 0 | dane: bez zmian',
  'W-39, N16: komunikat odmowy bez identyfikatorów');

-- Kierowca do punktu z zapotrzebowaniem. N16: odmowa; do N16: 'ok' i punkt delivered, 2 szt. w punkcie.
select is(pg_temp.wykonaj('driver', pg_temp.dostawa('905', 'delivered', pg_temp.a('KIER'), '915', 2)),
  'blad:42501:Dostawę potwierdza odbiorca.',
  'W-39 R3, N16: kierowca nie potwierdza dostawy do punktu z zapotrzebowaniem');
select is(array[pg_temp.punkt('905'), pg_temp.stan('915', pg_temp.a('RYNEK'))::text, pg_temp.zap('945')],
  array['pending|false|-|false|false', '0', 'in_route'],
  'W-39 R3, N16: punkt pending, towar na aucie, zapotrzebowanie in_route do potwierdzenia przez kierownika');

-- ---------------------------------------------------------------------------------------------
-- W-39/K3: częściowa dostawa 2 z 4 i „Nie dostarczono” (logistyk w „Auto”; wyniki jak W-28/K1, K2)
-- N16: logistyk nie zapisuje stanu dostawy przez potwierdz_dostawe (odmowa, dane bez zmian); do N16:
-- 'ok', punkt partial, ruch 2 szt., auto 2 szt., zapotrzebowanie delivered; „Nie dostarczono” 'ok' i
-- punkt failed; ponowne delivered P0001.
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.wykonaj('logistics', pg_temp.dostawa('903', 'partial', pg_temp.a('LOG'), '913', 2)),
  'blad:42501:Dostawę potwierdza odbiorca.',
  'W-39/K3, N16: logistyk nie potwierdza częściowej dostawy');
select is(pg_temp.punkt('903'), 'pending|false|-|false|false', 'W-39/K3, N16: punkt pending');
select is(pg_temp.dostawy_partii('913'), null::text[], 'W-39/K3, N16: brak ruchu delivery');
select is(pg_temp.stan('913', pg_temp.a('LOG')), 4, 'W-39/K3, N16: na aucie logistyka nadal 4 szt.');
select is(pg_temp.zap('943'), 'in_route', 'W-39/K3, N16: zapotrzebowanie nadal w trasie');

select is(pg_temp.wykonaj('logistics', pg_temp.dostawa('904', 'failed', pg_temp.a('LOG'), '914', 0)),
  'blad:42501:Dostawę potwierdza odbiorca.',
  'W-39/K3, N16: logistyk nie zapisuje „Nie dostarczono” przez potwierdz_dostawe');
select is(pg_temp.punkt('904'), 'pending|false|-|false|false', 'W-39/K3, N16: punkt pending');
select is(pg_temp.dostawy_partii('914'), null::text[], 'W-39/K3, W-28/K2: brak ruchów delivery');
select is(pg_temp.stan('914', pg_temp.a('LOG')), 4, 'W-39/K3, W-28/K2: stan auta bez zmian (4 szt.)');
select is(pg_temp.zap('944'), 'in_route', 'W-39/K3, W-28/K2: zapotrzebowanie in_route');
select is(pg_temp.skutek('logistics', pg_temp.dostawa('904', 'delivered', pg_temp.a('LOG'), '914', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-39, N16: logistyk nie zapisuje delivered (42501, bez ruchów)');

-- ---------------------------------------------------------------------------------------------
-- W-39/K4, K5: potwierdzenie odbioru (odmowy i błędy przed pozytywnymi; skutki wycofane)
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.skutek('pos_leader', pg_temp.odbior('953'), false, pg_temp.wymus_blad()),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K4: błąd domknięcia zapotrzebowania → potwierdzenie odbioru bez zmian');
select is(pg_temp.skutek('pos_leader', pg_temp.odbior('952')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: kierownik punktu nie potwierdza odbioru dostawy do innego punktu → 42501');
select is(pg_temp.skutek('b2b_client', pg_temp.odbior('951')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: klient nie potwierdza odbioru dostawy do punktu kierownika → 42501');
select is(pg_temp.skutek('driver', pg_temp.odbior('951')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5, W-29 R1: kierowca punktu nie potwierdza odbioru za odbiorcę → 42501');
select is(pg_temp.skutek('logistics', pg_temp.odbior('951')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: logistyka nie potwierdza odbioru → 42501');
select is(pg_temp.skutek('bez_roli', pg_temp.odbior('951')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: konto bez roli → 42501 i dane bez zmian');
select is(pg_temp.skutek('pos_leader', pg_temp.odbior('951'), true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5, W-41/K2: kierownik z rolą usuniętą w transakcji → 42501 i dane bez zmian');
select is(pg_temp.skutek('b2b_client', pg_temp.odbior('952'), true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5, W-41/K2: klient z rolą usuniętą w transakcji → 42501 i dane bez zmian');
select is(pg_temp.skutek('anon', pg_temp.odbior('951'), false, null, true),
  'blad:42501:permission denied for function potwierdz_odbior | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: anon bez EXECUTE potwierdz_odbior (42501) i dane bez zmian');
select is(pg_temp.skutek('pos_leader', pg_temp.odbior('954')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'W-39 (przypadek brzegowy), W-29 R2: odbiór dostawy „Nie dostarczono” → P0001 jak po N6');
-- N16, ADR-039 pkt 5: na przystanku pending potwierdz_odbior potwierdza dostawę, więc P0001 wynika tu
-- z braku stanu na aucie (pozycja 4 szt., na aucie 2 szt.), a nie ze stanu pending jak do N16.
select is(pg_temp.skutek('pos_leader', pg_temp.odbior('902')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'W-29 R2, N16: odbiór dostawy pending ponad stan auta → P0001 i dane bez zmian');
select is(pg_temp.skutek('pos_leader', pg_temp.odbior('955'), false, null, true),
  'blad:P0001:Odbiór już potwierdzony | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39/K5: ponowne potwierdzenie odbioru odrzucone (P0001), pierwsza data zostaje');
select is(pg_temp.skutek('b2b_client', pg_temp.odbior('956')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-39 R4, Z3: zamówienie cudzego klienta niewidoczne dla odbiorcy → 42501 i potwierdzenie bez zmian');

-- W-39/K4: odbiór kierownika punktu: potwierdzenie i zapotrzebowanie razem.
select is(pg_temp.wykonaj('pos_leader', pg_temp.odbior('951')), 'ok',
  'B-614, W-39/K4: kierownik punktu potwierdza odbiór przez potwierdz_odbior');
select is(pg_temp.punkt('951'), 'delivered|true|-|true|true',
  'B-614, W-39/K4: punkt delivered z potwierdzeniem odbioru i jego datą');
select is(pg_temp.zap('971'), 'delivered', 'B-614, W-39/K4: powiązane zapotrzebowanie delivered w tej samej operacji');
select is(pg_temp.skutek('pos_leader', pg_temp.odbior('951')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'B-614, W-39: ponowne potwierdzenie odbioru tej samej dostawy → P0001 bez zmian');

-- Odbiór klienta hurtowego (punkt b2b_virtual): potwierdzenie i zamówienie razem.
select is(pg_temp.wykonaj('b2b_client', pg_temp.odbior('952')), 'ok',
  'B-614, W-39/K4: klient hurtowy potwierdza odbiór przez potwierdz_odbior');
select is(array[pg_temp.punkt('952'), pg_temp.zam('972')], array['delivered|true|-|true|true', 'delivered'],
  'B-614, W-39/K4: potwierdzenie odbioru i zamówienie delivered razem');

-- Komunikaty odmów bez identyfikatorów i danych osobowych (ADR-014).
-- N16: do N16 komunikat 'NOT_AUTHORIZED:Brak uprawnień'.
select is(pg_temp.skutek('driver', pg_temp.dostawa('903', 'delivered', pg_temp.a('KIER'), '913', 4), false, null, true),
  'blad:42501:Dostawę potwierdza odbiorca. | nowe wiersze: 0 | dane: bez zmian',
  'ADR-014, N16: odmowa potwierdzenia dostawy z komunikatem bez parametrów');
select is(pg_temp.skutek('driver', pg_temp.odbior('953'), false, null, true),
  'blad:42501:NOT_AUTHORIZED:Brak uprawnień | nowe wiersze: 0 | dane: bez zmian',
  'ADR-014: odmowa potwierdzenia odbioru z komunikatem bez parametrów');

-- ---------------------------------------------------------------------------------------------
-- Stary ekran na nowej bazie (W-41/K10): zapis krok po kroku jak po N6 (strażnik pomija potwierdzenie
-- odbioru od kierowcy). N16, ADR-039 pkt 4 (issue #220): straż statusu przystanku odrzuca zwykły UPDATE
-- statusu i potwierdzenia (42501); do N16: 'ok | nowe wiersze: 0 | dane: zmienione' w obu asercjach.
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.skutek('driver', $q$update public.delivery_points set status = 'delivered', delivered_at = now(),
    recipient_confirmed = true, recipient_confirmed_at = now() where id = '7e570000-0000-4000-8000-000000000906'$q$),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-41/K10, N16: stary ekran kierowcy nie zapisuje stanu punktu wprost (42501)');
select is(pg_temp.skutek('pos_leader', $q$update public.delivery_points set recipient_confirmed = true,
    recipient_confirmed_at = now() where id = '7e570000-0000-4000-8000-000000000953'$q$),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-41/K10, N16: stary ekran odbiorcy nie zapisuje potwierdzenia wprost (42501)');
select is(pg_temp.punkt('906'), 'pending|false|-|false|false',
  'W-41/K10: po wycofanej próbie starego ekranu punkt nadal pending');

-- Brak nowych obiektów poza funkcjami (ADR-024 pkt 1): bez nowych tabel, polityk i triggerów N7 T18.
select is(
  (select count(*)::int from pg_trigger t join pg_class c on c.oid = t.tgrelid
   where c.relnamespace = 'public'::regnamespace and not t.tgisinternal and t.tgname like 'n7d_%'),
  0,
  'ADR-024 pkt 1: migracja T18 nie dodaje triggerów (trigger testowy wycofany)'
);
-- N16, ADR-039 pkt 3 (issue #220): trzecia funkcja potwierdz_dostawe_odbiorcy; do N16: 2.
select is(
  (select count(*)::int from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'potwierdz_%'),
  3,
  'ADR-024 pkt 1, N16: funkcje potwierdz_dostawe i potwierdz_odbior z T18 oraz potwierdz_dostawe_odbiorcy z N16'
);
select is(
  (select pg_get_function_result('public.potwierdz_dostawe(uuid, text, uuid, jsonb, text)'::regprocedure)
       || '|' || pg_get_function_result('public.potwierdz_odbior(uuid)'::regprocedure)),
  'void|void',
  'ADR-022 pkt 1: obie funkcje nie zwracają danych (void)'
);

-- Lista „Dostawy do potwierdzenia” (W-29 R2). N16: kierowca nie potwierdza, więc przystanek 905 zostaje
-- pending i nie ma go na liście (do N16: 1). Kierownik kończy dostawę przez potwierdz_odbior na
-- przystanku pending (ADR-039 pkt 5): ruch z auta kierowcy i zapotrzebowanie delivered w jednej operacji.
select is(
  pg_temp.liczba_jako('pos_leader', $q$select count(*) from public.delivery_points
     where id = '7e570000-0000-4000-8000-000000000905' and location_id = 'b0000000-0000-4000-8000-000000000002'
     and status in ('delivered', 'partial') and recipient_confirmed = false and archived_at is null$q$),
  0,
  'W-39 R3, W-29 R2, N16: przystanek bez potwierdzenia kierowcy nie trafia na listę „delivered bez potwierdzenia”'
);
select is(pg_temp.wykonaj('pos_leader', pg_temp.odbior('905')), 'ok',
  'W-39 R3, N16 (ADR-039 pkt 5): kierownik potwierdza dostawę przez potwierdz_odbior na przystanku pending');
select is(pg_temp.zap('945'), 'delivered', 'W-39 R3: zapotrzebowanie delivered dopiero po potwierdzeniu odbiorcy');
-- N16 (W-85 R3): odbiorca potwierdza całą dostawę (4 szt. z auta logistyka); do N16: punkt partial
-- po częściowej dostawie logistyka, 'partial|true|-|true|true'.
select is(pg_temp.wykonaj('pos_leader', pg_temp.odbior('903')), 'ok',
  'W-39/K4: odbiór dostawy przez kierownika punktu przechodzi');
select is(pg_temp.punkt('903'), 'delivered|true|-|true|true',
  'W-29 R2, N16 (W-85 R3): dostawa potwierdzona przez odbiorcę w całości');

select * from finish();
rollback;
