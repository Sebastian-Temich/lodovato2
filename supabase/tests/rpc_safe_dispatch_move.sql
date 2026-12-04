-- RPC safe_dispatch_move (issue #10, T3; analiza: „RPC i triggery”, waga 🔴; ADR-003 pkt 2).
--
-- SECURITY DEFINER bez sprawdzenia auth i roli i bez REVOKE z PUBLIC: wywołuje go anon i każdy
-- zalogowany, z dowolnym _type, _to_location i podrobionym _created_by. Aplikacja wywołuje go z
-- panelu logistyki (src/hooks/useLogistics.ts, _type 'dispatch' z Mroźni na auto). Luki jako todo
-- z B-111 i B-112 (docs/07-realizacja/T-10.md).
begin;

create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'admin' then 'a0000000-0000-4000-8000-000000000001'
    when 'warehouse' then 'a0000000-0000-4000-8000-000000000004'
    when 'logistics' then 'a0000000-0000-4000-8000-000000000005'
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
    when 'bez_roli' then 'a0000000-0000-4000-8000-000000000009'
  end)::uuid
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
    if _kto = 'anon' then
      perform set_config('request.jwt.claims', '{"role":"anon"}', true);
      perform set_config('role', 'anon', true);
    else
      perform set_config('request.jwt.claims',
        json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
      perform set_config('role', 'authenticated', true);
    end if;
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

select plan(7);

-- anon, zalogowany bez roli i rola bez wydań (argumenty to literały, poprawne dla logistyki niżej)
select todo('B-111', 3);
select ok(
  pg_temp.odmowa(pg_temp.wartosc('anon', pg_temp.wydanie())),
  'B-111: anon nie wywołuje safe_dispatch_move (brak EXECUTE albo odmowa)'
);
select ok(
  pg_temp.odmowa(pg_temp.wartosc('bez_roli', pg_temp.wydanie())),
  'B-111: zalogowany bez roli nie wydaje towaru przez safe_dispatch_move'
);
select ok(
  pg_temp.odmowa(pg_temp.wartosc('pos_leader', pg_temp.wydanie())),
  'B-111: kierownik punktu (rola bez wydań z Mroźni) nie wydaje towaru przez safe_dispatch_move'
);

-- właściwa rola: logistyka
select ok(
  pg_temp.wartosc('logistics', pg_temp.wydanie()) ~ '^ok:[0-9a-f-]{36}$',
  'logistyka wydaje towar z Mroźni na auto przez safe_dispatch_move (zwraca id ruchu)'
);
select ok(
  pg_temp.wartosc('logistics', pg_temp.wydanie(9999)) like 'blad:P0001:Insufficient stock%',
  'safe_dispatch_move odmawia wydania ponad stan partii w Mroźni'
);

-- podrobiony _created_by: wywołanie jako logistyka z _created_by konta admin
select set_config('request.jwt.claims',
  json_build_object('sub', 'a0000000-0000-4000-8000-000000000005', 'role', 'authenticated')::text, true);
set local role authenticated;
select lives_ok(
  $q$select public.safe_dispatch_move('d0000000-0000-4000-8000-000000000001', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 1, 'dispatch', 'full', 'rls-b112', 'a0000000-0000-4000-8000-000000000001')$q$,
  'logistyka wywołuje safe_dispatch_move z _created_by innego konta'
);
reset role;
select set_config('request.jwt.claims', '', true);

select todo('B-112', 1);
select is(
  (select created_by from public.inventory_moves where notes = 'rls-b112'),
  'a0000000-0000-4000-8000-000000000005'::uuid,
  'B-112: ruch z safe_dispatch_move ma created_by wywołującego, a nie podany w _created_by'
);

select * from finish();
rollback;
