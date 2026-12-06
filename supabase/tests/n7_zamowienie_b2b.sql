-- Zamiana pozycji i rezerwacji zamówienia hurtowego w jednej operacji (issue #70, T19, N7; ADR-022
-- pkt 3–4, ADR-024 pkt 1, 5; karta W-40). Błąd: B-615 (funkcja serwerowa usuwała i wstawiała pozycje
-- oraz rezerwacje bez transakcji, błędy usuwania niesprawdzane). Nazwy asercji mają numer błędu albo
-- kryterium.
--
-- Metody (wzór n7_dostawy.sql):
--   - pg_temp.wykonaj: wywołanie jako tożsamość, wynik 'ok' albo 'blad:SQLSTATE:komunikat'; skutki
--     udanego wywołania zostają do końca transakcji testu (asercje skutków niżej);
--   - pg_temp.skutek: to samo wywołanie w podtransakcji wycofanej po pomiarze; wynik to rezultat
--     wywołania, liczba nowych wierszy w obu tabelach operacji (b2b_order_items, b2b_reservations) i to,
--     czy zmieniły się istniejące wiersze (odczyt właściciela bazy, wszystkie zamówienia). Opcjonalnie:
--     rola wołającego usunięta z user_roles na czas próby i przygotowanie jako właściciel bazy (trigger
--     wymuszający błąd ostatniego kroku).
--
-- Tożsamości (seed): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05, driver
-- …06, pos_leader …07, b2b_client …08 (klient zamówień fikstur), bez_roli …09; anon bez JWT
-- użytkownika; service_role (klucz funkcji serwerowej, bez grantu do funkcji, ADR-022 pkt 4).
begin;
select plan(35);

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 7e570000-…-0000000010NN, smaki z prefiksem n7z-.
-- ---------------------------------------------------------------------------------------------
insert into public.flavors (id, slug, name) values
  ('7e570000-0000-4000-8000-000000001001', 'n7z-a', 'Smak N7 zamówienie A'),
  ('7e570000-0000-4000-8000-000000001002', 'n7z-b', 'Smak N7 zamówienie B'),
  ('7e570000-0000-4000-8000-000000001003', 'n7z-c', 'Smak N7 zamówienie C'),
  -- Smak, którego rezerwację odrzuca trigger testowy (błąd ostatniego kroku).
  ('7e570000-0000-4000-8000-000000001009', 'n7z-blad', 'Smak N7 wymuszony błąd');

-- Zamówienia: 1011 (W-40/K1, admin: 2 pozycje i 2 rezerwacje), 1012 (prezes: 1 pozycja), 1013 (W-40 Z2:
-- pusta lista).
insert into public.b2b_orders (id, client_id, status, notes) values
  ('7e570000-0000-4000-8000-000000001011', 'a0000000-0000-4000-8000-000000000008', 'submitted', 'N7Z'),
  ('7e570000-0000-4000-8000-000000001012', 'a0000000-0000-4000-8000-000000000008', 'accepted', 'N7Z'),
  ('7e570000-0000-4000-8000-000000001013', 'a0000000-0000-4000-8000-000000000008', 'submitted', 'N7Z');
insert into public.b2b_order_items (order_id, flavor_id, quantity, price) values
  ('7e570000-0000-4000-8000-000000001011', '7e570000-0000-4000-8000-000000001001', 2, 10),
  ('7e570000-0000-4000-8000-000000001011', '7e570000-0000-4000-8000-000000001002', 3, 12),
  ('7e570000-0000-4000-8000-000000001012', '7e570000-0000-4000-8000-000000001001', 5, 10),
  ('7e570000-0000-4000-8000-000000001013', '7e570000-0000-4000-8000-000000001003', 1, 9);
insert into public.b2b_reservations (order_id, flavor_id, quantity, is_active) values
  ('7e570000-0000-4000-8000-000000001011', '7e570000-0000-4000-8000-000000001001', 2, true),
  ('7e570000-0000-4000-8000-000000001011', '7e570000-0000-4000-8000-000000001002', 3, true),
  ('7e570000-0000-4000-8000-000000001012', '7e570000-0000-4000-8000-000000001001', 5, true),
  ('7e570000-0000-4000-8000-000000001013', '7e570000-0000-4000-8000-000000001003', 1, true);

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
  if _kto in ('anon', 'service_role') then
    perform set_config('request.jwt.claims', json_build_object('role', _kto)::text, true);
    perform set_config('role', _kto, true);
  elsif _kto = 'bez_sub' then
    -- Rola authenticated bez użytkownika w tokenie (auth.uid() = null).
    perform set_config('request.jwt.claims', '{"role":"authenticated"}', true);
    perform set_config('role', 'authenticated', true);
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

-- Wiersze obu tabel operacji i odcisk istniejących wierszy (właściciel bazy, bez RLS, wszystkie zamówienia).
create function pg_temp.wiersze() returns bigint language sql as $$
  select (select count(*) from public.b2b_order_items) + (select count(*) from public.b2b_reservations)
$$;
create function pg_temp.odcisk() returns text language sql as $$
  select md5(coalesce((select string_agg(format('%s|%s|%s|%s|%s', id, order_id, flavor_id, quantity, price), ',' order by id)
                       from public.b2b_order_items), '')
          || coalesce((select string_agg(format('%s|%s|%s|%s|%s', id, order_id, flavor_id, quantity, is_active), ',' order by id)
                       from public.b2b_reservations), '')
          || coalesce((select string_agg(format('%s|%s|%s', id, status, updated_at), ',' order by id)
                       from public.b2b_orders), ''))
$$;

-- Skutek wywołania jako tożsamość, wycofany po pomiarze: 'WYNIK | nowe wiersze: N | dane: bez zmian'.
create function pg_temp.skutek(_kto text, _sql text, _bez_roli boolean default false,
                               _przygotuj text default null)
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
      get stacked diagnostics _stan = returned_sqlstate;
      _w := 'blad:' || _stan;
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

-- Wywołanie funkcji: zamówienie jako końcówka NNNN identyfikatora fikstury, pozycje jak w żądaniu
-- funkcji serwerowej ([{"flavorId", "quantity", "price"}]), przekazane jako parametr jsonb.
create function pg_temp.zamien(_zam text, _pozycje text) returns text language sql as $$
  select format($q$select public.zamien_pozycje_zamowienia_b2b(%L::uuid, %L::jsonb)$q$,
    '7e570000-0000-4000-8000-00000000' || _zam, _pozycje)
$$;
-- Trzy nowe pozycje (W-40/K1): A×4 po 10, B×1 po 12,5, C×6 po 0.
create function pg_temp.trzy_pozycje() returns text language sql as $$
  select '[{"flavorId":"7e570000-0000-4000-8000-000000001001","quantity":4,"price":10},'
      || '{"flavorId":"7e570000-0000-4000-8000-000000001002","quantity":1,"price":12.5},'
      || '{"flavorId":"7e570000-0000-4000-8000-000000001003","quantity":6,"price":0}]'
$$;

-- Odczyty właściciela bazy.
create function pg_temp.pozycje(_zam text) returns text[] language sql as $$
  select coalesce(array_agg(format('%s|%s|%s', f.slug, i.quantity, i.price) order by f.slug, i.quantity), '{}')
  from public.b2b_order_items i join public.flavors f on f.id = i.flavor_id
  where i.order_id = ('7e570000-0000-4000-8000-00000000' || _zam)::uuid
$$;
create function pg_temp.rezerwacje(_zam text) returns text[] language sql as $$
  select coalesce(array_agg(format('%s|%s|%s', f.slug, r.quantity, r.is_active) order by f.slug, r.quantity), '{}')
  from public.b2b_reservations r join public.flavors f on f.id = r.flavor_id
  where r.order_id = ('7e570000-0000-4000-8000-00000000' || _zam)::uuid
$$;

-- Trigger testowy wymuszający błąd ostatniego kroku (W-41/K2 „wszystko albo nic”): rezerwacja smaku
-- n7z-blad. Pozycje są już wstawione, gdy trigger przerywa wstawianie rezerwacji.
create function pg_temp.wymus_blad() returns text language sql as $$
  select $q$
    create function public.n7z_wymus_blad() returns trigger language plpgsql as $f$
    begin
      if NEW.flavor_id = '7e570000-0000-4000-8000-000000001009' then
        raise exception 'N7: wymuszony błąd ostatniego kroku' using errcode = 'P0001';
      end if;
      return NEW;
    end $f$;
    create trigger n7z_wymus_blad before insert on public.b2b_reservations
      for each row execute function public.n7z_wymus_blad();
  $q$
$$;

-- Stan pozycji i rezerwacji zamówień spoza fikstur przed operacjami (porównanie na końcu).
create temp table inne_przed as
  select md5(coalesce((select string_agg(format('%s|%s|%s|%s|%s', id, order_id, flavor_id, quantity, price), ',' order by id)
                       from public.b2b_order_items where order_id::text not like '7e570000-%'), '')
          || coalesce((select string_agg(format('%s|%s|%s|%s|%s', id, order_id, flavor_id, quantity, is_active), ',' order by id)
                       from public.b2b_reservations where order_id::text not like '7e570000-%'), '')) as odcisk;

-- ---------------------------------------------------------------------------------------------
-- Granty i bezpieczeństwo funkcji (ADR-022 pkt 3–4; W-41/K2, K3)
-- ---------------------------------------------------------------------------------------------
select is(
  (select format('%s|%s|%s|%s|%s|%s|%s', p.prosecdef, coalesce(p.proconfig::text, '-'),
            has_function_privilege('anon', p.oid, 'EXECUTE'),
            exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
                    where x.grantee = 0 and x.privilege_type = 'EXECUTE'),
            has_function_privilege('service_role', p.oid, 'EXECUTE'),
            has_function_privilege('authenticated', p.oid, 'EXECUTE'),
            pg_catalog.format_type(p.prorettype, null))
   from pg_proc p where p.oid = 'public.zamien_pozycje_zamowienia_b2b(uuid, jsonb)'::regprocedure),
  't|{"search_path=\"\""}|f|f|f|t|void',
  'ADR-022 pkt 3–4: zamien_pozycje_zamowienia_b2b SECURITY DEFINER, pusty search_path, EXECUTE tylko dla authenticated (bez PUBLIC, anon i service_role), zwraca void'
);

-- ---------------------------------------------------------------------------------------------
-- W-40/K5, W-41/K2: odmowy (konto spoza zarządu, rola usunięta w transakcji, anon, service_role);
-- skutki wycofane, licznik wierszy obu tabel i odcisk wszystkich zamówień
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.skutek('warehouse', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K5: magazyn → 42501, pozycje i rezerwacje bez zmian');
select is(pg_temp.skutek('logistics', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K5: logistyka → 42501, pozycje i rezerwacje bez zmian');
select is(pg_temp.skutek('production_manager', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K5: produkcja → 42501, pozycje i rezerwacje bez zmian');
select is(pg_temp.skutek('driver', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K5: kierowca → 42501, pozycje i rezerwacje bez zmian');
select is(pg_temp.skutek('pos_leader', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K5: kierownik punktu → 42501, pozycje i rezerwacje bez zmian');
select is(pg_temp.skutek('b2b_client', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K5: klient hurtowy (właściciel zamówienia) → 42501, pozycje i rezerwacje bez zmian');
select is(pg_temp.skutek('bez_roli', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K5: konto bez roli → 42501, pozycje i rezerwacje bez zmian');
select is(pg_temp.skutek('admin', pg_temp.zamien('1011', pg_temp.trzy_pozycje()), true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K5, W-41/K2: administrator z rolą usuniętą w transakcji → 42501, dane bez zmian');
select is(pg_temp.skutek('ceo', pg_temp.zamien('1011', pg_temp.trzy_pozycje()), true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K5, W-41/K2: prezes z rolą usuniętą w transakcji → 42501, dane bez zmian');
select is(pg_temp.skutek('anon', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K5: anon → 42501 (brak EXECUTE), pozycje i rezerwacje bez zmian');
select is(pg_temp.skutek('service_role', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, ADR-022 pkt 4: service_role → 42501 (brak EXECUTE), pozycje i rezerwacje bez zmian');

-- Komunikaty odmów bez identyfikatorów i parametrów (ADR-014).
select is(pg_temp.wykonaj('warehouse', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501:NOT_AUTHORIZED:Brak uprawnień',
  'ADR-014: odmowa dla konta spoza zarządu bez identyfikatorów w komunikacie');
select is(pg_temp.wykonaj('bez_sub', pg_temp.zamien('1011', pg_temp.trzy_pozycje())),
  'blad:42501:Not authenticated',
  'ADR-014: wywołanie bez użytkownika w tokenie → 42501 „Not authenticated”');

-- ---------------------------------------------------------------------------------------------
-- W-40/K2, W-41/K2: błędy danych i błąd ostatniego kroku → pozycje i rezerwacje jak przed edycją
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.skutek('admin', pg_temp.zamien('1011',
    '[{"flavorId":"7e570000-0000-4000-8000-000000001001","quantity":4,"price":10},'
    || '{"flavorId":"7e570000-0000-4000-8000-0000000019ff","quantity":1,"price":12}]')),
  'blad:23503 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40/K2: nieistniejący smak → 23503, pozycje i rezerwacje jak przed edycją');
select is(pg_temp.skutek('admin', pg_temp.zamien('1011',
    '[{"flavorId":"7e570000-0000-4000-8000-000000001001","quantity":4,"price":10},'
    || '{"flavorId":"7e570000-0000-4000-8000-000000001009","quantity":1,"price":12}]'), false, pg_temp.wymus_blad()),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-41/K2: błąd ostatniego kroku (wstawienie rezerwacji) wycofuje usunięcie i nowe pozycje');
select is(pg_temp.skutek('admin', pg_temp.zamien('1011',
    '[{"flavorId":"7e570000-0000-4000-8000-000000001001","quantity":0,"price":10}]')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, ADR-022 pkt 3: ilość 0 → P0001, dane bez zmian');
select is(pg_temp.skutek('admin', pg_temp.zamien('1011',
    '[{"flavorId":"7e570000-0000-4000-8000-000000001001","quantity":-2,"price":10}]')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, ADR-022 pkt 3: ilość ujemna → P0001, dane bez zmian');
select is(pg_temp.skutek('admin', pg_temp.zamien('1011',
    '[{"flavorId":"7e570000-0000-4000-8000-000000001001","quantity":2,"price":-1}]')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, ADR-022 pkt 3: cena ujemna → P0001, dane bez zmian');
select is(pg_temp.skutek('admin', pg_temp.zamien('1011',
    '[{"flavorId":"7e570000-0000-4000-8000-000000001001","price":10}]')),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, ADR-022 pkt 3: brak ilości → P0001, dane bez zmian');
select is(pg_temp.skutek('admin', pg_temp.zamien('1011', '{"flavorId":"7e570000-0000-4000-8000-000000001001"}')),
  'blad:22023 | nowe wiersze: 0 | dane: bez zmian',
  'B-615: pozycje inne niż tablica JSON → 22023, dane bez zmian');
select is(pg_temp.skutek('admin', pg_temp.zamien('1011',
    $j$[{"flavorId":"x'); delete from public.b2b_order_items; --","quantity":1,"price":1}]$j$)),
  'blad:22P02 | nowe wiersze: 0 | dane: bez zmian',
  'B-615, W-40 R3: identyfikator smaku z cudzysłowem i średnikiem to dana (błąd typu), bez skutku dla zapytania');
select is(pg_temp.skutek('admin', format($q$select public.zamien_pozycje_zamowienia_b2b('7e570000-0000-4000-8000-0000000019ff'::uuid, %L::jsonb)$q$,
    pg_temp.trzy_pozycje())),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'B-615: nieistniejące zamówienie → P0001, bez nowych wierszy');

-- ---------------------------------------------------------------------------------------------
-- W-41/K10: stary przebieg na nowej bazie (funkcja serwerowa sprzed N7 zapisuje wprost kluczem
-- service_role; zapis zapasowy nowej funkcji serwerowej na starej bazie robi to samo); próba wycofana
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.skutek('service_role', $q$
    delete from public.b2b_order_items where order_id = '7e570000-0000-4000-8000-000000001011';
    delete from public.b2b_reservations where order_id = '7e570000-0000-4000-8000-000000001011';
    insert into public.b2b_order_items (order_id, flavor_id, quantity, price) values
      ('7e570000-0000-4000-8000-000000001011', '7e570000-0000-4000-8000-000000001001', 4, 10),
      ('7e570000-0000-4000-8000-000000001011', '7e570000-0000-4000-8000-000000001002', 1, 12.5),
      ('7e570000-0000-4000-8000-000000001011', '7e570000-0000-4000-8000-000000001003', 6, 0);
    insert into public.b2b_reservations (order_id, flavor_id, quantity, is_active) values
      ('7e570000-0000-4000-8000-000000001011', '7e570000-0000-4000-8000-000000001001', 4, true),
      ('7e570000-0000-4000-8000-000000001011', '7e570000-0000-4000-8000-000000001002', 1, true),
      ('7e570000-0000-4000-8000-000000001011', '7e570000-0000-4000-8000-000000001003', 6, true);
  $q$),
  'ok | nowe wiersze: 2 | dane: zmienione',
  'W-41/K10: zapis wprost kluczem service_role (stara funkcja serwerowa, zapis zapasowy) działa na nowej bazie jak dziś');

-- Po wszystkich próbach odmowy i błędów: zamówienie 1011 jak w fiksturze.
select is(pg_temp.pozycje('1011'), array['n7z-a|2|10.00', 'n7z-b|3|12.00'],
  'B-615, W-40/K2: po odmowach i błędach pozycje zamówienia jak przed edycją');
select is(pg_temp.rezerwacje('1011'), array['n7z-a|2|t', 'n7z-b|3|t'],
  'B-615, W-40/K2: po odmowach i błędach rezerwacje zamówienia jak przed edycją');

-- ---------------------------------------------------------------------------------------------
-- W-40/K1: administrator zastępuje 2 pozycje i 2 rezerwacje trzema (jedna operacja)
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.wykonaj('admin', pg_temp.zamien('1011', pg_temp.trzy_pozycje())), 'ok',
  'B-615, W-40/K1: administrator zapisuje 3 nowe pozycje zamówienia z 2 pozycjami');
select is(pg_temp.pozycje('1011'), array['n7z-a|4|10.00', 'n7z-b|1|12.50', 'n7z-c|6|0.00'],
  'B-615, W-40/K1: zamówienie ma dokładnie 3 nowe pozycje (smak, ilość, cena)');
select is(pg_temp.rezerwacje('1011'), array['n7z-a|4|t', 'n7z-b|1|t', 'n7z-c|6|t'],
  'B-615, W-40/K1: zamówienie ma dokładnie 3 aktywne rezerwacje z ilościami pozycji');

-- Prezes (zarząd) też edytuje (W-40 R2).
select is(pg_temp.wykonaj('ceo', pg_temp.zamien('1012',
    '[{"flavorId":"7e570000-0000-4000-8000-000000001001","quantity":3,"price":10},'
    || '{"flavorId":"7e570000-0000-4000-8000-000000001003","quantity":2,"price":9}]')), 'ok',
  'B-615, W-40 R2: prezes zapisuje edycję zamówienia przyjętego');
select is(array[pg_temp.pozycje('1012'), pg_temp.rezerwacje('1012')],
  array[array['n7z-a|3|10.00', 'n7z-c|2|9.00'], array['n7z-a|3|t', 'n7z-c|2|t']],
  'B-615, W-40 R2: zamówienie prezesa ma nowe pozycje i aktywne rezerwacje');

-- W-40 Z2: pusta lista → zamówienie bez pozycji i rezerwacji (jak dziś).
select is(pg_temp.wykonaj('admin', pg_temp.zamien('1013', '[]')), 'ok',
  'W-40 Z2: pusta lista pozycji zapisuje się bez błędu');
select is(array[cardinality(pg_temp.pozycje('1013')), cardinality(pg_temp.rezerwacje('1013'))], array[0, 0],
  'W-40 Z2: po pustej liście zamówienie nie ma pozycji ani rezerwacji');

-- Zamówienia spoza edycji bez zmian.
select is(
  (select md5(coalesce((select string_agg(format('%s|%s|%s|%s|%s', id, order_id, flavor_id, quantity, price), ',' order by id)
                        from public.b2b_order_items where order_id::text not like '7e570000-%'), '')
           || coalesce((select string_agg(format('%s|%s|%s|%s|%s', id, order_id, flavor_id, quantity, is_active), ',' order by id)
                        from public.b2b_reservations where order_id::text not like '7e570000-%'), ''))),
  (select odcisk from inne_przed),
  'B-615: pozycje i rezerwacje innych zamówień bez zmian');

-- Bez nowych triggerów na tabelach operacji (strażnik rezerwacji N3 jedyny).
select set_eq(
  $$select c.relname::text || '.' || t.tgname::text from pg_trigger t join pg_class c on c.oid = t.tgrelid
    where c.relname in ('b2b_order_items', 'b2b_reservations') and c.relnamespace = 'public'::regnamespace
      and not t.tgisinternal$$,
  array['b2b_reservations.straz_rezerwacji_klienta'],
  'ADR-024 pkt 1: bez nowych triggerów na b2b_order_items i b2b_reservations'
);

select * from finish();
rollback;
