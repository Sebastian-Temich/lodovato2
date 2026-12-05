-- RPC safe_dispatch_move (issue #10, T3; analiza: „RPC i triggery”, waga 🔴; ADR-003 pkt 2).
--
-- Do N4 SECURITY DEFINER bez sprawdzenia auth i roli i bez REVOKE z PUBLIC: wywoływał go anon i każdy
-- zalogowany, z dowolnym _type, _to_location i podrobionym _created_by (B-111, B-112,
-- docs/07-realizacja/T-10.md). Aplikacja wywołuje go z panelu logistyki (src/hooks/useLogistics.ts,
-- _type 'dispatch' z Mroźni na auto).
--
-- N4 (issue #49, ADR-013, ADR-014, W-16): anon bez EXECUTE (42501); w treści pusty auth.uid() (także
-- service_role) → „Not authenticated”, rola spoza {logistics, driver, admin, ceo} według user_roles w
-- chwili wywołania → NOT_AUTHORIZED, zanim funkcja zablokuje partię; created_by = wywołujący.
-- B-111 i B-112 są zwykłymi asercjami regresji; każda odmowa sprawdza też brak nowego ruchu.
begin;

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

-- Tożsamość jak w PostgREST: anon, service_role (klucz serwisowy, bez sub) albo zalogowane konto.
create function pg_temp.ustaw(_kto text) returns void language plpgsql as $$
begin
  if _kto in ('anon', 'service_role') then
    perform set_config('request.jwt.claims', json_build_object('role', _kto)::text, true);
    perform set_config('role', _kto, true);
  else
    perform set_config('request.jwt.claims',
      json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
  end if;
end
$$;

-- Wynik pierwszej kolumny zapytania jako 'ok:WARTOŚĆ' albo 'blad:SQLSTATE:komunikat'; zmiany wycofane.
create function pg_temp.wartosc(_kto text, _sql text) returns text language plpgsql as $$
declare
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    perform pg_temp.ustaw(_kto);
    execute _sql into _w;
    raise exception using errcode = 'PT001', message = 'proba-koniec', detail = coalesce(_w, '<null>');
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return 'ok:' || _szczegoly;
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Wydanie 1 szt. partii LOD-2026-9001 (Śmietanka) z Mroźni na Auto Testowe 1, jak w panelu logistyki.
create function pg_temp.wydanie(_ilosc int default 1) returns text language sql as $$
  select format(
    $q$select public.safe_dispatch_move('d0000000-0000-4000-8000-000000000001', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', %s, 'dispatch', 'full', 'rls-wydanie', null)::text$q$,
    _ilosc)
$$;

-- Odmowa dostępu do funkcji: brak EXECUTE (42501) albo odmowa z kontroli w treści (P0001 z
-- komunikatem o zalogowaniu lub uprawnieniach). Inny błąd (np. Insufficient stock) nie jest odmową.
create function pg_temp.odmowa(_wynik text) returns boolean language sql immutable as $$
  select _wynik ~ ('^blad:(42501:permission denied for function safe_dispatch_move'
    || '|P0001:(Not authenticated|NOT_AUTHENTICATED|Not authorized.*|NOT_AUTHORIZED.*))$')
$$;

-- Skutek wydania 1 szt. jako tożsamość: 'odmowa' (pg_temp.odmowa) albo surowy wynik, oraz liczba
-- nowych ruchów 'rls-wydanie' policzona przez właściciela bazy przed wycofaniem próby.
create function pg_temp.skutek(_kto text) returns text language plpgsql as $$
declare
  _rola text := current_user;
  _przed bigint := (select count(*) from public.inventory_moves where notes = 'rls-wydanie');
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    perform pg_temp.ustaw(_kto);
    begin
      execute pg_temp.wydanie() into _w;
      _w := 'ok:' || coalesce(_w, '<null>');
    exception when others then
      get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text;
      _w := 'blad:' || _stan || ':' || _komunikat;
    end;
    perform set_config('role', _rola, true);
    raise exception using errcode = 'PT001', message = 'proba-koniec',
      detail = ((select count(*) from public.inventory_moves where notes = 'rls-wydanie') - _przed)::text;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan <> 'PT001' then
      return 'blad-proby:' || _stan || ':' || _komunikat;
    end if;
  end;
  return case
      when pg_temp.odmowa(_w) then 'odmowa'
      when _w ~ '^ok:[0-9a-f-]{36}$' then 'ok id ruchu'
      else _w
    end || ', nowe ruchy: ' || _szczegoly;
end
$$;

select plan(19);

-- W-16/K1, K2: anon, zalogowany bez roli i role bez załadunku dostają odmowę, ruch nie powstaje.
select is(pg_temp.wartosc('anon', pg_temp.wydanie()),
  'blad:42501:permission denied for function safe_dispatch_move',
  'B-111: anon nie ma EXECUTE na safe_dispatch_move (42501, W-16/K1)');
select is(pg_temp.skutek('anon'), 'odmowa, nowe ruchy: 0',
  'B-111: anon nie wywołuje safe_dispatch_move (brak EXECUTE albo odmowa), ruch nie powstaje');
select is(pg_temp.skutek('bez_roli'), 'odmowa, nowe ruchy: 0',
  'B-111: zalogowany bez roli nie wydaje towaru przez safe_dispatch_move');
select is(pg_temp.skutek('pos_leader'), 'odmowa, nowe ruchy: 0',
  'B-111: kierownik punktu (rola bez wydań z Mroźni) nie wydaje towaru przez safe_dispatch_move');
select is(pg_temp.skutek('warehouse'), 'odmowa, nowe ruchy: 0',
  'B-111: magazyn nie wydaje towaru przez safe_dispatch_move (W-16/K2)');
select is(pg_temp.skutek('production_manager'), 'odmowa, nowe ruchy: 0',
  'B-111: produkcja nie wydaje towaru przez safe_dispatch_move (W-16/K2)');
select is(pg_temp.skutek('b2b_client'), 'odmowa, nowe ruchy: 0',
  'B-111: klient B2B nie wydaje towaru przez safe_dispatch_move (W-16/K2)');
select is(pg_temp.wartosc('b2b_client', pg_temp.wydanie()),
  'blad:P0001:NOT_AUTHORIZED:Brak uprawnień',
  'B-111: odmowa z kontroli roli to NOT_AUTHORIZED bez parametrów wywołania w komunikacie');

-- W-16/K3: logistics, driver, admin, ceo wydają 1 szt. z Mroźni na auto i dostają id ruchu.
select is(pg_temp.skutek('logistics'), 'ok id ruchu, nowe ruchy: 1',
  'logistyka wydaje towar z Mroźni na auto przez safe_dispatch_move (zwraca id ruchu)');
select is(pg_temp.skutek('driver'), 'ok id ruchu, nowe ruchy: 1',
  'kierowca wydaje towar z Mroźni na auto przez safe_dispatch_move (W-16/K3)');
select is(pg_temp.skutek('admin'), 'ok id ruchu, nowe ruchy: 1',
  'admin wydaje towar z Mroźni na auto przez safe_dispatch_move (W-16/K3)');
select is(pg_temp.skutek('ceo'), 'ok id ruchu, nowe ruchy: 1',
  'ceo wydaje towar z Mroźni na auto przez safe_dispatch_move (W-16/K3)');
select ok(
  pg_temp.wartosc('logistics', pg_temp.wydanie(9999)) like 'blad:P0001:Insufficient stock%',
  'safe_dispatch_move odmawia wydania ponad stan partii w Mroźni'
);

-- W-16/K8: sesja service_role bez sub (pusty auth.uid()) → Not authenticated, ruch nie powstaje.
select is(pg_temp.wartosc('service_role', pg_temp.wydanie()), 'blad:P0001:Not authenticated',
  'B-112: service_role bez sub dostaje „Not authenticated” z safe_dispatch_move (W-16/K8)');
select is(pg_temp.skutek('service_role'), 'odmowa, nowe ruchy: 0',
  'B-112: service_role bez sub nie zapisuje ruchu bez autora (W-16/K8)');

-- W-16/K4: podrobiony _created_by: wywołanie jako logistyka z _created_by konta admin.
select set_config('request.jwt.claims',
  json_build_object('sub', 'a0000000-0000-4000-8000-000000000005', 'role', 'authenticated')::text, true);
set local role authenticated;
select lives_ok(
  $q$select public.safe_dispatch_move('d0000000-0000-4000-8000-000000000001', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 1, 'dispatch', 'full', 'rls-b112', 'a0000000-0000-4000-8000-000000000001')$q$,
  'logistyka wywołuje safe_dispatch_move z _created_by innego konta'
);
reset role;
select set_config('request.jwt.claims', '', true);

select is(
  (select created_by from public.inventory_moves where notes = 'rls-b112'),
  'a0000000-0000-4000-8000-000000000005'::uuid,
  'B-112: ruch z safe_dispatch_move ma created_by wywołującego, a nie podany w _created_by'
);

-- W-16/K5: kierowca z rolą usuniętą w transakcji testu (nadal lider „Auto Testowe 1”) dostaje odmowę.
delete from public.user_roles where user_id = 'a0000000-0000-4000-8000-000000000006' and role = 'driver';
select is(pg_temp.skutek('driver'), 'odmowa, nowe ruchy: 0',
  'B-111: kierowca z rolą driver usuniętą w trakcie nie wydaje towaru (aktualna rola, W-16/K5)');
select is(pg_temp.wartosc('driver', pg_temp.wydanie()), 'blad:P0001:NOT_AUTHORIZED:Brak uprawnień',
  'B-111: kierowca bez aktualnej roli dostaje NOT_AUTHORIZED z safe_dispatch_move (W-16/K5)');

select * from finish();
rollback;
