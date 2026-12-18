-- Wydanie z mroźni, załadunek, kompletacja i przypisanie trasy w jednej operacji, lista kierowców z
-- aktualną rolą (issue #68, T17, N7; ADR-022, ADR-024; karty W-37, W-38). Błędy: B-612 (wydanie z
-- mroźni bez transakcji), B-613 (załadunek i przypisanie trasy bez transakcji, wyniki niesprawdzane),
-- T-55 (lista kierowców bez filtra roli), T-49 (nieznany rodzaj ruchu w safe_dispatch_move). Nazwy
-- asercji mają numer błędu albo kryterium.
--
-- Metody (wzór T-37 pg_temp.skutek_zamowienia, n7_partie.sql):
--   - pg_temp.wykonaj: wywołanie jako tożsamość, wynik 'ok:WARTOŚĆ' albo 'blad:SQLSTATE:komunikat';
--     skutki udanego wywołania zostają do końca transakcji testu (asercje skutków niżej);
--   - pg_temp.skutek: to samo wywołanie w podtransakcji wycofanej po pomiarze; wynik to rezultat
--     wywołania, liczba nowych wierszy we wszystkich tabelach operacji (transfer_orders,
--     transfer_order_items, inventory_moves, delivery_points, delivery_items, pos_request_items) i to,
--     czy zmieniły się istniejące wiersze (stany zamówień i zapotrzebowań, ruchy, punkty trasy; odczyt
--     właściciela bazy, bez RLS). Opcjonalnie: rola wołającego usunięta z user_roles na czas próby i
--     przygotowanie jako właściciel bazy (np. trigger wymuszający błąd ostatniego kroku).
--
-- Tożsamości (seed): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05 (Auto
-- Testowe 2, b0…06), driver …06 (Auto Testowe 1, b0…05), pos_leader …07, b2b_client …08 (Kawiarnia
-- Testowa, b2b_virtual b0…04), bez_roli …09; anon bez JWT użytkownika.
begin;
select plan(81);

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 7e570000-…-0000000008NN, smaki z prefiksem n7t-.
-- ---------------------------------------------------------------------------------------------
insert into public.flavors (id, slug, name) values
  ('7e570000-0000-4000-8000-000000000801', 'n7t-wydanie', 'Smak N7 wydanie'),
  ('7e570000-0000-4000-8000-000000000802', 'n7t-zaladunek-a', 'Smak N7 załadunek A'),
  ('7e570000-0000-4000-8000-000000000803', 'n7t-zaladunek-b', 'Smak N7 załadunek B'),
  ('7e570000-0000-4000-8000-000000000804', 'n7t-przypisanie', 'Smak N7 przypisanie'),
  ('7e570000-0000-4000-8000-000000000805', 'n7t-odmowy', 'Smak N7 odmowy');

-- Partie (zapis właściciela bazy z ruchem production do Mroźni Centralnej): 811 5 szt. (W-37/K1),
-- 812 2 szt. (W-37/K2), 813 5 szt. (odmowy wydania), 821 5 szt. i 822 1 szt. (załadunek, kompletacja),
-- 831 4 szt. i 832 3 szt. przeniesione na auto logistyka (przypisanie, odmowy przypisania).
insert into public.production_batches (id, batch_number, flavor_id, quantity, production_date) values
  ('7e570000-0000-4000-8000-000000000811', 'N7T-0811', '7e570000-0000-4000-8000-000000000801', 5, now() - interval '3 days'),
  ('7e570000-0000-4000-8000-000000000812', 'N7T-0812', '7e570000-0000-4000-8000-000000000801', 2, now() - interval '3 days'),
  ('7e570000-0000-4000-8000-000000000813', 'N7T-0813', '7e570000-0000-4000-8000-000000000801', 5, now() - interval '3 days'),
  ('7e570000-0000-4000-8000-000000000821', 'N7T-0821', '7e570000-0000-4000-8000-000000000802', 5, now() - interval '3 days'),
  ('7e570000-0000-4000-8000-000000000822', 'N7T-0822', '7e570000-0000-4000-8000-000000000803', 1, now() - interval '3 days'),
  ('7e570000-0000-4000-8000-000000000831', 'N7T-0831', '7e570000-0000-4000-8000-000000000804', 4, now() - interval '3 days'),
  ('7e570000-0000-4000-8000-000000000832', 'N7T-0832', '7e570000-0000-4000-8000-000000000805', 3, now() - interval '3 days');
insert into public.inventory_moves (batch_id, to_location, quantity, type, batch_type, created_by)
select b.id, '4e26573c-b007-4136-aea4-c2ba110dcda2', b.quantity, 'production', 'full', 'a0000000-0000-4000-8000-000000000003'
from public.production_batches b where b.batch_number like 'N7T-08__';
insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, batch_type, created_by) values
  ('7e570000-0000-4000-8000-000000000831', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000006', 4, 'dispatch', 'full', 'a0000000-0000-4000-8000-000000000005'),
  ('7e570000-0000-4000-8000-000000000832', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000006', 3, 'dispatch', 'full', 'a0000000-0000-4000-8000-000000000005');

-- Auto konta bez roli (kierowca bez roli, W-37/K3, W-38/K3, K5) i nowszy punkt klienta typu b2b
-- (W-38/K6: wybór najstarszego punktu klienta spośród b2b i b2b_virtual).
insert into public.pos_locations (id, name, address, type, leader_id, created_at) values
  ('7e570000-0000-4000-8000-000000000851', 'Auto N7 bez roli', 'Baza aut N7', 'truck', 'a0000000-0000-4000-8000-000000000009', now()),
  ('7e570000-0000-4000-8000-000000000852', 'Punkt N7 klienta nowszy', 'ul. Nowsza 1', 'b2b', 'a0000000-0000-4000-8000-000000000008', now() + interval '1 day');

-- Zamówienia hurtowe klienta …08: 861 przyjęte (załadunek z brakiem drugiej pozycji), 862 przyjęte
-- (załadunek), 863 spakowane (przypisanie), 864 dostarczone i 865 anulowane (zły stan), 866 spakowane
-- (odmowy przypisania), 867 w drodze (stan docelowy już osiągnięty), 868 spakowane z notatką
-- wymuszającą błąd ostatniego kroku.
insert into public.b2b_orders (id, client_id, status, notes) values
  ('7e570000-0000-4000-8000-000000000861', 'a0000000-0000-4000-8000-000000000008', 'accepted', 'N7T'),
  ('7e570000-0000-4000-8000-000000000862', 'a0000000-0000-4000-8000-000000000008', 'accepted', 'N7T'),
  ('7e570000-0000-4000-8000-000000000863', 'a0000000-0000-4000-8000-000000000008', 'ready_for_dispatch', 'N7T'),
  ('7e570000-0000-4000-8000-000000000864', 'a0000000-0000-4000-8000-000000000008', 'delivered', 'N7T'),
  ('7e570000-0000-4000-8000-000000000865', 'a0000000-0000-4000-8000-000000000008', 'cancelled', 'N7T'),
  ('7e570000-0000-4000-8000-000000000866', 'a0000000-0000-4000-8000-000000000008', 'ready_for_dispatch', 'N7T'),
  ('7e570000-0000-4000-8000-000000000867', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'N7T'),
  ('7e570000-0000-4000-8000-000000000868', 'a0000000-0000-4000-8000-000000000008', 'accepted', 'N7 wymuszony błąd');

-- Zapotrzebowania Punktu Testowego Rynek: 871 przyjęte (kompletacja), 872 przyjęte (kompletacja z
-- brakiem smaku), 873 spakowane (przypisanie do siebie), 874 dostarczone (zły stan), 875 przyjęte z
-- notatką wymuszającą błąd ostatniego kroku.
insert into public.pos_requests (id, location_id, created_by, status, notes) values
  ('7e570000-0000-4000-8000-000000000871', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'accepted', 'N7T'),
  ('7e570000-0000-4000-8000-000000000872', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'accepted', 'N7T'),
  ('7e570000-0000-4000-8000-000000000873', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'ready_for_dispatch', 'N7T'),
  ('7e570000-0000-4000-8000-000000000874', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'delivered', 'N7T'),
  ('7e570000-0000-4000-8000-000000000875', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'accepted', 'N7 wymuszony błąd');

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

-- Tożsamość jak PostgREST: anon, service_role albo zalogowany użytkownik.
create function pg_temp.jako(_kto text) returns void language plpgsql as $$
begin
  if _kto = 'anon' then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    perform set_config('role', 'anon', true);
  elsif _kto = 'service_role' then
    perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
    perform set_config('role', 'service_role', true);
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
  _w text;
  _stan text;
  _komunikat text;
begin
  begin
    perform pg_temp.jako(_kto);
    execute _sql into _w;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    return 'ok:' || coalesce(_w, '<null>');
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Wiersze tabel operacji i odcisk istniejących wierszy (właściciel bazy, bez RLS).
create function pg_temp.wiersze() returns bigint language sql as $$
  select (select count(*) from public.transfer_orders)
       + (select count(*) from public.transfer_order_items)
       + (select count(*) from public.inventory_moves)
       + (select count(*) from public.delivery_points)
       + (select count(*) from public.delivery_items)
       + (select count(*) from public.pos_request_items)
$$;
create function pg_temp.odcisk() returns text language sql as $$
  select md5(coalesce((select string_agg(format('%s|%s|%s', id, status, updated_at), ',' order by id) from public.b2b_orders), '')
          || coalesce((select string_agg(format('%s|%s', id, status), ',' order by id) from public.pos_requests), '')
          || coalesce((select string_agg(format('%s|%s|%s|%s', id, quantity, from_location, to_location), ',' order by id)
                       from public.inventory_moves), '')
          || coalesce((select string_agg(format('%s|%s', id, status), ',' order by id) from public.delivery_points), ''))
$$;

-- Skutek wywołania jako tożsamość, wycofany po pomiarze: 'WYNIK | nowe wiersze: N | dane: bez zmian'.
-- WYNIK: 'ok', 'blad:SQLSTATE' (bez komunikatu) albo 'blad:SQLSTATE:komunikat' przy _komunikat.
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

-- Wywołania funkcji operacji z literałami. Auto logistyka …05 to Auto Testowe 2 (b0…06).
create function pg_temp.wydanie(_partia text, _ilosc int, _kierowca text default 'a0000000-0000-4000-8000-000000000006',
                                _auto text default 'b0000000-0000-4000-8000-000000000005')
returns text language sql as $$
  select format($q$select public.wydaj_z_mrozni(%L::uuid, %s, 'b0000000-0000-4000-8000-000000000002'::uuid,
    'Punkt Testowy Rynek', 'pos', 'ul. Testowa 2, 00-001 Testowo', %L::uuid, %L::uuid, current_date)::text$q$,
    _partia, _ilosc, _kierowca, _auto)
$$;
create function pg_temp.zaladunek(_zamowienie text, _pozycje text) returns text language sql as $$
  select format($q$select public.zaladuj_zamowienie_b2b(%L::uuid, 'b0000000-0000-4000-8000-000000000006'::uuid, %L::jsonb)::text$q$,
    _zamowienie, _pozycje)
$$;
create function pg_temp.kompletacja(_zapotrzebowanie text, _pozycje text, _ruchy text) returns text language sql as $$
  select format($q$select public.skompletuj_zapotrzebowanie(%L::uuid, 'b0000000-0000-4000-8000-000000000006'::uuid, %L::jsonb, %L::jsonb)::text$q$,
    _zapotrzebowanie, _pozycje, _ruchy)
$$;
create function pg_temp.przypisanie(_zrodlo text, _zamowienie text, _kierowca text, _pozycje text) returns text language sql as $$
  select format($q$select public.przypisz_trase(%L, %L::uuid, %L::uuid, 'b0000000-0000-4000-8000-000000000006'::uuid, %L::jsonb,
    'Odbiorca N7', 52.25, 21.0, current_date)::text$q$, _zrodlo, _zamowienie, _kierowca, _pozycje)
$$;
create function pg_temp.lista(_kto text) returns text language sql as $$
  select pg_temp.wykonaj(_kto, $q$select string_agg(user_id || '/' || truck_id, ',' order by truck_name, truck_id)
    from public.lista_kierowcow()$q$)
$$;

-- Lista kierowców dla logistyki po usunięciu ról konta _kierowca (podtransakcja wycofana po odczycie).
create function pg_temp.lista_bez_roli(_kierowca text) returns text language plpgsql as $$
declare
  _stan text;
  _szczegoly text;
begin
  begin
    delete from public.user_roles where user_id = _kierowca::uuid;
    raise exception using errcode = 'PT001', message = 'lista-koniec', detail = pg_temp.lista('logistics');
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _szczegoly = pg_exception_detail;
    if _stan <> 'PT001' then
      return 'blad-proby:' || _stan;
    end if;
  end;
  return _szczegoly;
end
$$;

-- Stan partii 832 (smak „odmowy”) na aucie logistyka (Auto Testowe 2).
create function pg_temp.stan_auta_logistyka() returns int language sql as $$
  select coalesce(sum(case when m.to_location = 'b0000000-0000-4000-8000-000000000006' then m.quantity else -m.quantity end), 0)::int
  from public.inventory_moves m
  where m.batch_id = '7e570000-0000-4000-8000-000000000832'
    and 'b0000000-0000-4000-8000-000000000006' in (m.to_location, m.from_location)
$$;

-- Trigger testowy wymuszający błąd ostatniego kroku (W-41/K2 „wszystko albo nic”): pozycja punktu
-- trasy partii 813, zmiana stanu zamówienia albo zapotrzebowania z notatką „N7 wymuszony błąd”.
create function pg_temp.wymus_blad() returns text language sql as $$
  select $q$
    create function public.n7t_wymus_blad() returns trigger language plpgsql as $f$
    begin
      if TG_TABLE_NAME = 'delivery_items' and (to_jsonb(NEW)->>'batch_id') = '7e570000-0000-4000-8000-000000000813' then
        raise exception 'N7: wymuszony błąd ostatniego kroku' using errcode = 'P0001';
      end if;
      if TG_TABLE_NAME in ('b2b_orders', 'pos_requests') and (to_jsonb(NEW)->>'notes') = 'N7 wymuszony błąd' then
        raise exception 'N7: wymuszony błąd ostatniego kroku' using errcode = 'P0001';
      end if;
      return NEW;
    end $f$;
    create trigger n7t_wymus_blad before insert on public.delivery_items
      for each row execute function public.n7t_wymus_blad();
    create trigger n7t_wymus_blad before update on public.b2b_orders
      for each row execute function public.n7t_wymus_blad();
    create trigger n7t_wymus_blad before update on public.pos_requests
      for each row execute function public.n7t_wymus_blad();
  $q$
$$;

-- ---------------------------------------------------------------------------------------------
-- W-37: wydanie z mroźni (wydaj_z_mrozni)
-- ---------------------------------------------------------------------------------------------
create temp table wynik (klucz text primary key, wartosc text);
insert into wynik values ('wydanie', pg_temp.wykonaj('warehouse', pg_temp.wydanie('7e570000-0000-4000-8000-000000000811', 3)));

select ok((select wartosc ~ '^ok:[0-9a-f-]{36}$' from wynik where klucz = 'wydanie'),
  'W-37/K1 B-612: magazyn wydaje 3 z 5 szt. przez wydaj_z_mrozni i dostaje id zlecenia');
select is(
  (select format('%s|%s|%s|%s', t.recipient_id, t.recipient_name, t.recipient_type, t.created_by)
     from public.transfer_orders t where t.id = (select substr(wartosc, 4)::uuid from wynik where klucz = 'wydanie')),
  'b0000000-0000-4000-8000-000000000002|Punkt Testowy Rynek|pos|a0000000-0000-4000-8000-000000000004',
  'W-37/K1 B-612: zlecenie wydania do odbiorcy z created_by = wołający'
);
select is(
  (select array_agg(format('%s|%s|%s', i.batch_id, i.flavor_name, i.quantity))
     from public.transfer_order_items i where i.transfer_order_id = (select substr(wartosc, 4)::uuid from wynik where klucz = 'wydanie')),
  array['7e570000-0000-4000-8000-000000000811|Smak N7 wydanie|3'],
  'W-37/K1 B-612: zlecenie ma jedną pozycję (partia, nazwa smaku z bazy, 3 szt.)'
);
select is(
  (select array_agg(format('%s|%s|%s|%s|%s', m.type, m.from_location, m.to_location, m.quantity, m.created_by))
     from public.inventory_moves m where m.batch_id = '7e570000-0000-4000-8000-000000000811' and m.type <> 'production'),
  array['transfer|4e26573c-b007-4136-aea4-c2ba110dcda2|b0000000-0000-4000-8000-000000000005|3|a0000000-0000-4000-8000-000000000004'],
  'W-37/K1 B-612: jeden ruch transfer mroźnia → auto kierowcy 3 szt.'
);
select is(
  (select format('%s|%s|%s|%s|%s|%s', d.driver_id, d.location_id, d.delivery_date = current_date, d.status, d.name, d.address)
     from public.delivery_points d where d.transfer_order_id = (select substr(wartosc, 4)::uuid from wynik where klucz = 'wydanie')),
  'a0000000-0000-4000-8000-000000000006|b0000000-0000-4000-8000-000000000002|t|pending|Punkt Testowy Rynek|ul. Testowa 2, 00-001 Testowo',
  'W-37/K1 B-612: punkt trasy kierowcy na dziś do odbiorcy'
);
select is(
  (select array_agg(format('%s|%s|%s', i.flavor_id, i.batch_id, i.quantity))
     from public.delivery_items i join public.delivery_points d on d.id = i.delivery_point_id
     where d.transfer_order_id = (select substr(wartosc, 4)::uuid from wynik where klucz = 'wydanie')),
  array['7e570000-0000-4000-8000-000000000801|7e570000-0000-4000-8000-000000000811|3'],
  'W-37/K1 B-612: punkt trasy ma jedną pozycję (smak z partii, 3 szt.)'
);
select is(pg_temp.skutek('admin', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1)),
  'ok | nowe wiersze: 5 | dane: zmienione',
  'W-37 R4: zarząd wydaje towar jak dziś (pięć nowych wierszy w jednej operacji)');

-- W-37/K2: ilość ponad stan → błąd triggera stanu i żadnych nowych wierszy.
select is(pg_temp.skutek('warehouse', pg_temp.wydanie('7e570000-0000-4000-8000-000000000812', 3)),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'W-37/K2 B-612: wydanie 3 z 2 szt. → błąd stanu, brak wierszy w transfer_orders, transfer_order_items, inventory_moves, delivery_points, delivery_items');
select is(pg_temp.skutek('warehouse', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1),
    _przygotuj => pg_temp.wymus_blad(), _komunikat => true),
  'blad:P0001:N7: wymuszony błąd ostatniego kroku | nowe wiersze: 0 | dane: bez zmian',
  'W-37 R1 B-612: błąd ostatniego kroku (pozycja punktu trasy) wycofuje zlecenie, pozycję, ruch i punkt');
select is(pg_temp.skutek('warehouse', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 0)),
  'blad:22023 | nowe wiersze: 0 | dane: bez zmian',
  'W-37: ilość 0 odrzucona przed zapisem');

-- W-37/K3: kierowca bez roli driver i logistics (albo auto innego kierowcy) → 42501 bez wierszy.
select is(pg_temp.skutek('warehouse', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1,
    'a0000000-0000-4000-8000-000000000009', '7e570000-0000-4000-8000-000000000851')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-37/K3 B-612: kierowca bez roli driver i logistics → 42501, brak nowych wierszy');
select is(pg_temp.skutek('warehouse', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1),
    _przygotuj => $q$delete from public.user_roles where user_id = 'a0000000-0000-4000-8000-000000000006'$q$),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-37/K3 B-612: kierowca z rolą usuniętą w transakcji → 42501, brak nowych wierszy');
select is(pg_temp.skutek('warehouse', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1,
    'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000006')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-37 R4: auto, którego kierowca nie prowadzi → 42501, brak nowych wierszy');

-- W-37/K4 (W-41/K2): konto bez roli magazynu ani zarządu, konto z rolą usuniętą w transakcji i anon.
select is(pg_temp.skutek('logistics', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-37/K4 B-612: logistyka nie wydaje z mroźni przez wydaj_z_mrozni (42501, bez wierszy)');
select is(pg_temp.skutek('production_manager', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-37/K4 B-612: produkcja nie wydaje z mroźni (42501, bez wierszy)');
select is(pg_temp.skutek('driver', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-37/K4 B-612: kierowca nie wydaje z mroźni (42501, bez wierszy)');
select is(pg_temp.skutek('pos_leader', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-37/K4 B-612: lider punktu nie wydaje z mroźni (42501, bez wierszy)');
select is(pg_temp.skutek('b2b_client', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-37/K4 B-612: klient hurtowy nie wydaje z mroźni (42501, bez wierszy)');
select is(pg_temp.skutek('bez_roli', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-37/K4 B-612: konto bez roli nie wydaje z mroźni (42501, bez wierszy)');
select is(pg_temp.skutek('warehouse', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1), _bez_roli => true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-37/K4 B-612: magazyn z rolą usuniętą w transakcji nie wydaje (42501, bez wierszy)');
select is(pg_temp.skutek('anon', pg_temp.wydanie('7e570000-0000-4000-8000-000000000813', 1), _komunikat => true),
  'blad:42501:permission denied for function wydaj_z_mrozni | nowe wiersze: 0 | dane: bez zmian',
  'W-37/K4 B-612: anon bez EXECUTE wydaj_z_mrozni (42501, bez wierszy)');

-- ---------------------------------------------------------------------------------------------
-- W-38/K1: załadunek zamówienia hurtowego (zaladuj_zamowienie_b2b)
-- N16, ADR-039 pkt 2 (issue #220): stare zaladuj_zamowienie_b2b po kontroli wołającego (rola logistyki
-- albo zarządu, jak w N7) odmawia każdemu wywołaniu „Wybierz kierowcę przy załadunku.” (P0001) i nic nie
-- zapisuje; „Załaduj” z kierowcą sprawdza n16_dostawa_odbiorcy.sql. Oczekiwania do N16 (ładunek 862 ok z
-- ruchem dispatch i in_route, stan docelowy in_route bez błędu, brak zamówienia i obce auto 42501,
-- komunikaty „N7: wymuszony błąd ostatniego kroku” i „Stan nie pozwala na zmianę”) w historii git.
-- ---------------------------------------------------------------------------------------------
select is(
  pg_temp.wykonaj('logistics', pg_temp.zaladunek('7e570000-0000-4000-8000-000000000862',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 2, "batch_type": "full"}]')),
  'blad:P0001:Wybierz kierowcę przy załadunku.',
  'W-38/K1, N16 (ADR-039 pkt 2): zaladuj_zamowienie_b2b odmawia logistyce (załadunek tylko z kierowcą)'
);
select is(
  (select array_agg(format('%s|%s|%s|%s|%s|%s', m.type, m.from_location, m.to_location, m.quantity, m.created_by, m.notes))
     from public.inventory_moves m where m.batch_id = '7e570000-0000-4000-8000-000000000821' and m.type <> 'production'),
  null::text[],
  'W-38/K1, N16: po odmowie brak ruchu dispatch'
);
select is((select status from public.b2b_orders where id = '7e570000-0000-4000-8000-000000000862'), 'accepted',
  'W-38/K1, N16: po odmowie zamówienie nadal przyjęte (bez zamówienia w trasie bez przystanku)');
select is(pg_temp.skutek('logistics', pg_temp.zaladunek('7e570000-0000-4000-8000-000000000861',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 2}, {"batch_id": "7e570000-0000-4000-8000-000000000822", "quantity": 3}]')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'W-38/K1, N16: odmowa przed pozycjami → brak ruchów, stan zamówienia bez zmian');
select is(pg_temp.skutek('logistics', pg_temp.zaladunek('7e570000-0000-4000-8000-000000000868',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]'),
    _przygotuj => pg_temp.wymus_blad(), _komunikat => true),
  'blad:P0001:Wybierz kierowcę przy załadunku. | nowe wiersze: 0 | dane: bez zmian',
  'W-38 R1, N16: odmowa przed zmianą stanu, bez ruchów załadunku');
select is(pg_temp.skutek('logistics', pg_temp.zaladunek('7e570000-0000-4000-8000-000000000867',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'W-38 R3, N16: zamówienie w trasie → odmowa, bez ruchu');
select is(pg_temp.skutek('logistics', pg_temp.zaladunek('7e570000-0000-4000-8000-000000000864',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]'), _komunikat => true),
  'blad:P0001:Wybierz kierowcę przy załadunku. | nowe wiersze: 0 | dane: bez zmian',
  'W-38 R3, N16: zamówienie dostarczone → odmowa, bez ruchów');
select is(pg_temp.skutek('logistics', pg_temp.zaladunek('7e570000-0000-4000-8000-0000000008ff',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'W-38 R3, N16: brak zamówienia → odmowa, bez ruchów');
select is(pg_temp.skutek('logistics', $q$select public.zaladuj_zamowienie_b2b('7e570000-0000-4000-8000-000000000861'::uuid,
    'b0000000-0000-4000-8000-000000000005'::uuid, '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]'::jsonb)$q$),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'W-38, N16: załadunek na auto, którego wołający nie prowadzi → odmowa, bez wierszy');
select is(pg_temp.skutek('warehouse', pg_temp.zaladunek('7e570000-0000-4000-8000-000000000861',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-38 B-613: magazyn nie ładuje zamówienia (42501, bez wierszy)');
select is(pg_temp.skutek('bez_roli', pg_temp.zaladunek('7e570000-0000-4000-8000-000000000861',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-38 B-613: konto bez roli nie ładuje zamówienia (42501, bez wierszy)');
select is(pg_temp.skutek('logistics', pg_temp.zaladunek('7e570000-0000-4000-8000-000000000861',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]'), _bez_roli => true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-38 B-613: logistyka z rolą usuniętą w transakcji nie ładuje (42501, bez wierszy)');
select is(pg_temp.skutek('anon', pg_temp.zaladunek('7e570000-0000-4000-8000-000000000861',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]'), _komunikat => true),
  'blad:42501:permission denied for function zaladuj_zamowienie_b2b | nowe wiersze: 0 | dane: bez zmian',
  'W-38 B-613: anon bez EXECUTE zaladuj_zamowienie_b2b (42501, bez wierszy)');

-- ---------------------------------------------------------------------------------------------
-- W-38/K2: kompletacja zapotrzebowania punktu (skompletuj_zapotrzebowanie)
-- ---------------------------------------------------------------------------------------------
select is(
  pg_temp.wykonaj('logistics', pg_temp.kompletacja('7e570000-0000-4000-8000-000000000871',
    '[{"flavor_id": "7e570000-0000-4000-8000-000000000802", "quantity": 2}]',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 2}]')),
  'ok:',
  'W-38/K2 B-613: logistyka kompletuje zapotrzebowanie punktu przez skompletuj_zapotrzebowanie'
);
select is(
  (select array_agg(format('%s|%s', i.flavor_id, i.quantity)) from public.pos_request_items i
     where i.request_id = '7e570000-0000-4000-8000-000000000871'),
  array['7e570000-0000-4000-8000-000000000802|2'],
  'W-38/K2 B-613: pozycje zapotrzebowania zapisane'
);
select is(
  (select count(*)::int from public.inventory_moves m
     where m.batch_id = '7e570000-0000-4000-8000-000000000821' and m.type = 'dispatch'
       and m.notes = 'Załadunek POS #7e570000' and m.quantity = 2
       and m.to_location = 'b0000000-0000-4000-8000-000000000006' and m.batch_type = 'full'),
  1,
  'W-38/K2 B-613: ruch dispatch mroźnia → auto logistyka z notatką jak na ekranie'
);
select is((select status from public.pos_requests where id = '7e570000-0000-4000-8000-000000000871'), 'ready_for_dispatch',
  'W-38/K2 B-613: zapotrzebowanie w stanie ready_for_dispatch');
select is(pg_temp.skutek('logistics', pg_temp.kompletacja('7e570000-0000-4000-8000-000000000872',
    '[{"flavor_id": "7e570000-0000-4000-8000-000000000802", "quantity": 1}, {"flavor_id": "7e570000-0000-4000-8000-000000000803", "quantity": 5}]',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}, {"batch_id": "7e570000-0000-4000-8000-000000000822", "quantity": 5}]')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'W-38/K2 B-613: brak stanu jednego smaku → nic nie zapisane (pozycje, ruchy, stan)');
select is(pg_temp.skutek('logistics', pg_temp.kompletacja('7e570000-0000-4000-8000-000000000875',
    '[{"flavor_id": "7e570000-0000-4000-8000-000000000802", "quantity": 1}]',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]'),
    _przygotuj => pg_temp.wymus_blad(), _komunikat => true),
  'blad:P0001:N7: wymuszony błąd ostatniego kroku | nowe wiersze: 0 | dane: bez zmian',
  'W-38 R1 B-613: błąd zmiany stanu zapotrzebowania (ostatni krok) wycofuje pozycje i ruchy');
select is(pg_temp.skutek('logistics', pg_temp.kompletacja('7e570000-0000-4000-8000-000000000874',
    '[{"flavor_id": "7e570000-0000-4000-8000-000000000802", "quantity": 1}]',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]'), _komunikat => true),
  'blad:P0001:Stan nie pozwala na zmianę | nowe wiersze: 0 | dane: bez zmian',
  'W-38 R3 B-613: zapotrzebowanie dostarczone (0 zmienionych wierszy) → błąd i wycofanie');
select is(pg_temp.skutek('pos_leader', pg_temp.kompletacja('7e570000-0000-4000-8000-000000000872',
    '[{"flavor_id": "7e570000-0000-4000-8000-000000000802", "quantity": 1}]',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-38 B-613: lider punktu nie kompletuje (42501, bez wierszy)');
select is(pg_temp.skutek('bez_roli', pg_temp.kompletacja('7e570000-0000-4000-8000-000000000872',
    '[{"flavor_id": "7e570000-0000-4000-8000-000000000802", "quantity": 1}]',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-38 B-613: konto bez roli nie kompletuje (42501, bez wierszy)');
select is(pg_temp.skutek('logistics', pg_temp.kompletacja('7e570000-0000-4000-8000-000000000872',
    '[{"flavor_id": "7e570000-0000-4000-8000-000000000802", "quantity": 1}]',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]'), _bez_roli => true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-38 B-613: logistyka z rolą usuniętą w transakcji nie kompletuje (42501, bez wierszy)');
select is(pg_temp.skutek('anon', pg_temp.kompletacja('7e570000-0000-4000-8000-000000000872',
    '[{"flavor_id": "7e570000-0000-4000-8000-000000000802", "quantity": 1}]',
    '[{"batch_id": "7e570000-0000-4000-8000-000000000821", "quantity": 1}]'), _komunikat => true),
  'blad:42501:permission denied for function skompletuj_zapotrzebowanie | nowe wiersze: 0 | dane: bez zmian',
  'W-38 B-613: anon bez EXECUTE skompletuj_zapotrzebowanie (42501, bez wierszy)');

-- ---------------------------------------------------------------------------------------------
-- W-38/K3, K4, K6: przypisanie trasy (przypisz_trase)
-- ---------------------------------------------------------------------------------------------
insert into wynik values ('przypisanie', pg_temp.wykonaj('logistics', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000863',
  'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000804", "quantity": 3}]')));

select ok((select wartosc ~ '^ok:[0-9a-f-]{36}$' from wynik where klucz = 'przypisanie'),
  'W-38/K3 B-613: logistyka przypisuje trasę kierowcy z rolą driver i dostaje id zlecenia');
select is(
  (select array_agg(format('%s|%s|%s|%s|%s', m.type, m.from_location, m.to_location, m.quantity, m.created_by))
     from public.inventory_moves m where m.batch_id = '7e570000-0000-4000-8000-000000000831' and m.type = 'transfer'),
  array['transfer|b0000000-0000-4000-8000-000000000006|b0000000-0000-4000-8000-000000000005|3|a0000000-0000-4000-8000-000000000005'],
  'W-38/K3 B-613: ruch transfer auto logistyka → auto kierowcy 3 szt.'
);
select is(
  (select format('%s|%s|%s|%s|%s', t.order_id, t.recipient_type, t.recipient_id, t.recipient_name, t.created_by)
     from public.transfer_orders t where t.id = (select substr(wartosc, 4)::uuid from wynik where klucz = 'przypisanie')),
  '7e570000-0000-4000-8000-000000000863|b2b|b0000000-0000-4000-8000-000000000004|Odbiorca N7|a0000000-0000-4000-8000-000000000005',
  'W-38/K3, K6 B-613: zlecenie z order_id do najstarszego punktu klienta (b2b_virtual przed nowszym b2b)'
);
select is(
  (select format('%s|%s|%s|%s|%s|%s|%s', d.driver_id, d.location_id, d.address, d.delivery_date = current_date, d.status, d.lat, d.lng)
     from public.delivery_points d where d.transfer_order_id = (select substr(wartosc, 4)::uuid from wynik where klucz = 'przypisanie')),
  'a0000000-0000-4000-8000-000000000006|b0000000-0000-4000-8000-000000000004|ul. Testowa 4, 00-001 Testowo|t|pending|52.25|21',
  'W-38/K3, K6 B-613: punkt trasy kierowcy na dziś z location_id i adresem punktu klienta, współrzędne z ekranu'
);
select is(
  (select array[
     (select string_agg(format('%s|%s|%s', i.flavor_id, i.batch_id, i.quantity), ',')
        from public.delivery_items i join public.delivery_points d on d.id = i.delivery_point_id
        where d.transfer_order_id = (select substr(wartosc, 4)::uuid from wynik where klucz = 'przypisanie')),
     (select string_agg(format('%s|%s|%s', i.batch_id, i.flavor_name, i.quantity), ',')
        from public.transfer_order_items i
        where i.transfer_order_id = (select substr(wartosc, 4)::uuid from wynik where klucz = 'przypisanie'))]),
  array['7e570000-0000-4000-8000-000000000804|7e570000-0000-4000-8000-000000000831|3',
        '7e570000-0000-4000-8000-000000000831|Smak N7 przypisanie|3'],
  'W-38/K3 B-613: pozycje punktu trasy i zlecenia z najstarszej partii na aucie'
);
select is((select status from public.b2b_orders where id = '7e570000-0000-4000-8000-000000000863'), 'in_route',
  'W-38/K3 B-613: zamówienie w stanie in_route w tej samej operacji');

-- Przypisanie zapotrzebowania punktu do siebie (logistyk dostarcza sam): bez ruchu auto → auto.
select is(pg_temp.skutek('logistics', pg_temp.przypisanie('pos', '7e570000-0000-4000-8000-000000000873',
    'a0000000-0000-4000-8000-000000000005', '[{"flavor_id": "7e570000-0000-4000-8000-000000000804", "quantity": 1}]')),
  'ok | nowe wiersze: 4 | dane: zmienione',
  'W-38 przypadek brzegowy: logistyk dostarcza sam (to samo auto) → zlecenie, punkt i pozycje bez ruchu auto → auto, stan in_route');
select is(pg_temp.skutek('logistics', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000867',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 1}]')),
  'ok | nowe wiersze: 5 | dane: zmienione',
  'W-38 R3: zamówienie już w stanie docelowym in_route → przypisanie bez błędu');

-- W-38/K3: kierowca bez roli → 42501, brak nowych wierszy, towar zostaje na aucie logistyka.
select is(pg_temp.skutek('logistics', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000866',
    'a0000000-0000-4000-8000-000000000009', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 2}]')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-38/K3 B-613: kierowca bez roli → 42501, brak nowych wierszy, towar na aucie logistyka');
select is(pg_temp.skutek('logistics', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000866',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 2}]'),
    _przygotuj => $q$delete from public.user_roles where user_id = 'a0000000-0000-4000-8000-000000000006'$q$),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'W-38/K3 B-613: kierowca, który stracił rolę → 42501, towar na aucie logistyka');
select is(pg_temp.stan_auta_logistyka(), 3, 'W-38/K3: po odmowach partia 832 nadal 3 szt. na aucie logistyka');

-- W-38/K4: zamówienie w stanie, który nie pozwala na in_route → błąd i brak nowych wierszy.
select is(pg_temp.skutek('logistics', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000864',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 1}]'), _komunikat => true),
  'blad:P0001:Stan nie pozwala na zmianę | nowe wiersze: 0 | dane: bez zmian',
  'W-38/K4 B-613: zamówienie dostarczone → błąd stanu, brak nowych wierszy');
select is(pg_temp.skutek('logistics', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000865',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 1}]'), _komunikat => true),
  'blad:P0001:Stan nie pozwala na zmianę | nowe wiersze: 0 | dane: bez zmian',
  'W-38/K4 B-613: zamówienie anulowane → błąd stanu, brak nowych wierszy');
select is(pg_temp.skutek('logistics', pg_temp.przypisanie('pos', '7e570000-0000-4000-8000-000000000874',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 1}]'), _komunikat => true),
  'blad:P0001:Stan nie pozwala na zmianę | nowe wiersze: 0 | dane: bez zmian',
  'W-38/K4 B-613: zapotrzebowanie dostarczone → błąd stanu, brak nowych wierszy');
select is(pg_temp.skutek('logistics', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000866',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 4}]'), _komunikat => true),
  'blad:P0001:Brak wystarczającego stanu na aucie | nowe wiersze: 0 | dane: bez zmian',
  'W-38 B-613: za mało towaru na aucie logistyka → błąd, nic nie zapisane');
select is(pg_temp.skutek('logistics', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000868',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 1}]'),
    _przygotuj => pg_temp.wymus_blad(), _komunikat => true),
  'blad:P0001:N7: wymuszony błąd ostatniego kroku | nowe wiersze: 0 | dane: bez zmian',
  'W-38 R2 B-613: błąd zmiany stanu (ostatni krok) wycofuje ruch auto → auto, zlecenie, punkt i pozycje');

-- W-41/K2: role spoza logistyki i zarządu, konto z rolą usuniętą w transakcji, anon.
select is(pg_temp.skutek('warehouse', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000866',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 1}]')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-38 B-613: magazyn nie przypisuje trasy (42501, bez wierszy)');
select is(pg_temp.skutek('driver', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000866',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 1}]')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-38 B-613: kierowca nie przypisuje trasy (42501, bez wierszy)');
select is(pg_temp.skutek('bez_roli', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000866',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 1}]')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-38 B-613: konto bez roli nie przypisuje trasy (42501, bez wierszy)');
select is(pg_temp.skutek('logistics', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000866',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 1}]'), _bez_roli => true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-38 B-613: logistyka z rolą usuniętą w transakcji nie przypisuje trasy (42501, bez wierszy)');
select is(pg_temp.skutek('anon', pg_temp.przypisanie('b2b', '7e570000-0000-4000-8000-000000000866',
    'a0000000-0000-4000-8000-000000000006', '[{"flavor_id": "7e570000-0000-4000-8000-000000000805", "quantity": 1}]'), _komunikat => true),
  'blad:42501:permission denied for function przypisz_trase | nowe wiersze: 0 | dane: bez zmian',
  'W-38 B-613: anon bez EXECUTE przypisz_trase (42501, bez wierszy)');

-- ---------------------------------------------------------------------------------------------
-- W-38/K5: lista kierowców (lista_kierowcow, T-55)
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.lista('logistics'),
  'ok:a0000000-0000-4000-8000-000000000006/b0000000-0000-4000-8000-000000000005,a0000000-0000-4000-8000-000000000005/b0000000-0000-4000-8000-000000000006',
  'W-38/K5 T-55: lista dla logistyki: kierowca i logistyk z autem, bez auta konta bez roli');
select is(pg_temp.lista('warehouse'), pg_temp.lista('logistics'), 'W-38/K5: magazyn dostaje tę samą listę');
select is(pg_temp.lista('admin'), pg_temp.lista('logistics'), 'W-38/K5: zarząd dostaje tę samą listę');
select is(
  pg_temp.wykonaj('logistics', $q$select string_agg(format('%s|%s', name, truck_name), ',' order by truck_name)
    from public.lista_kierowcow()$q$),
  'ok:' || (select string_agg(format('%s|%s', p.name, l.name), ',' order by l.name)
              from public.pos_locations l join public.profiles p on p.user_id = l.leader_id
              where l.id in ('b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000006')),
  'W-38/K5: imię z profilu i nazwa auta jak dziś na ekranie'
);
select is(pg_get_function_result('public.lista_kierowcow()'::regprocedure),
  'TABLE(user_id uuid, name text, truck_id uuid, truck_name text)',
  'W-38/K5: wynik tylko konto, imię, auto i nazwa auta (bez ról i e-maili)');
select is(
  pg_temp.lista_bez_roli('a0000000-0000-4000-8000-000000000006'),
  'ok:a0000000-0000-4000-8000-000000000005/b0000000-0000-4000-8000-000000000006',
  'W-38/K5 T-55: kierowca z rolą usuniętą w transakcji znika z listy (aktualna rola)'
);
select is(pg_temp.lista('production_manager'), 'blad:42501:NOT_AUTHORIZED:Brak uprawnień',
  'W-38/K5: produkcja nie czyta listy kierowców (42501)');
-- N16 (issue #223, ADR-040 pkt 4, W-86/K5): kierowca przypisuje trasę jak logistyk, więc czyta listę
-- kierowców (do N16: 42501).
select is(pg_temp.lista('driver'),
  'ok:a0000000-0000-4000-8000-000000000006/b0000000-0000-4000-8000-000000000005,a0000000-0000-4000-8000-000000000005/b0000000-0000-4000-8000-000000000006',
  'W-86/K5 (N16): kierowca czyta listę kierowców jak logistyk');
select is(pg_temp.lista('bez_roli'), 'blad:42501:NOT_AUTHORIZED:Brak uprawnień',
  'W-38/K5: konto bez roli nie czyta listy kierowców (42501)');
select is(pg_temp.lista('anon'), 'blad:42501:permission denied for function lista_kierowcow',
  'W-38/K5: anon bez EXECUTE lista_kierowcow (42501)');

-- ---------------------------------------------------------------------------------------------
-- W-38/K7: safe_dispatch_move z nieznanym rodzajem ruchu (T-49, Z5)
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.skutek('logistics', $q$select public.safe_dispatch_move('7e570000-0000-4000-8000-000000000821'::uuid,
    '4e26573c-b007-4136-aea4-c2ba110dcda2'::uuid, 'b0000000-0000-4000-8000-000000000006'::uuid, 1, 'teleport', 'full', 'N7T', null)$q$,
    _komunikat => true),
  'blad:22023:Nieznany rodzaj ruchu | nowe wiersze: 0 | dane: bez zmian',
  'W-38/K7 T-49: safe_dispatch_move z nieznanym _type → 22023 przed zapisem');
select is(pg_temp.skutek('logistics', $q$select public.safe_dispatch_move('7e570000-0000-4000-8000-000000000821'::uuid,
    '4e26573c-b007-4136-aea4-c2ba110dcda2'::uuid, 'b0000000-0000-4000-8000-000000000006'::uuid, 1, null, 'full', 'N7T', null)$q$),
  'blad:22023 | nowe wiersze: 0 | dane: bez zmian',
  'W-38/K7 T-49: safe_dispatch_move z pustym _type → 22023 przed zapisem');
select is(pg_temp.skutek('logistics', $q$select public.safe_dispatch_move('7e570000-0000-4000-8000-000000000821'::uuid,
    '4e26573c-b007-4136-aea4-c2ba110dcda2'::uuid, 'b0000000-0000-4000-8000-000000000006'::uuid, 1, 'dispatch', 'full', 'N7T', null)$q$),
  'ok | nowe wiersze: 1 | dane: zmienione',
  'W-38/K7: safe_dispatch_move z rodzajem dispatch działa jak w N4');
select is(pg_temp.skutek('bez_roli', $q$select public.safe_dispatch_move('7e570000-0000-4000-8000-000000000821'::uuid,
    '4e26573c-b007-4136-aea4-c2ba110dcda2'::uuid, 'b0000000-0000-4000-8000-000000000006'::uuid, 1, 'teleport', 'full', 'N7T', null)$q$,
    _komunikat => true),
  'blad:P0001:NOT_AUTHORIZED:Brak uprawnień | nowe wiersze: 0 | dane: bez zmian',
  'W-38/K7: kontrola roli safe_dispatch_move przed kontrolą rodzaju ruchu (jak w N4)');

-- ---------------------------------------------------------------------------------------------
-- Granty (ADR-022 pkt 4): bez EXECUTE dla PUBLIC i anon, z EXECUTE dla authenticated.
-- ---------------------------------------------------------------------------------------------
select is(
  (select array_agg(format('%s|%s|%s|%s', p.proname, p.prosecdef,
            has_function_privilege('anon', p.oid, 'EXECUTE'), has_function_privilege('authenticated', p.oid, 'EXECUTE'))
          order by p.proname)
     from pg_proc p where p.pronamespace = 'public'::regnamespace
       and p.proname in ('wydaj_z_mrozni', 'zaladuj_zamowienie_b2b', 'skompletuj_zapotrzebowanie', 'przypisz_trase', 'lista_kierowcow')),
  array['lista_kierowcow|t|f|t', 'przypisz_trase|f|f|t', 'skompletuj_zapotrzebowanie|f|f|t',
        'wydaj_z_mrozni|f|f|t', 'zaladuj_zamowienie_b2b|f|f|t'],
  'ADR-022 pkt 3–4: cztery operacje INVOKER i lista_kierowcow DEFINER; bez EXECUTE dla anon, z EXECUTE dla authenticated'
);

select * from finish();
rollback;
