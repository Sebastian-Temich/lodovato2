-- RPC zamówień B2B (issue #10, T3; analiza: „RPC i triggery”; ADR-003 pkt 2).
--
-- submit_b2b_order (SECURITY DEFINER): sprawdza tylko zalogowanie, nie rolę b2b_client, i pomija
-- b2b_allocations (🟡). get_b2b_availability (SECURITY DEFINER): GRANT dla authenticated bez REVOKE
-- z PUBLIC, więc wywołuje go anon (🟡). Każda funkcja: anon, zalogowany bez roli, właściwa rola.
-- Luki jako todo z B-1NN (docs/07-realizacja/T-10.md).
--
-- N2 (issue #37, ADR-007 pkt 5, 6 i 8): submit_b2b_order odmawia każdej tożsamości poza b2b_client,
-- admin i ceo (NOT_AUTHORIZED, bez nowych wierszy zamówienia), a get_b2b_availability daje pusty
-- wynik zalogowanemu bez roli. B-110 i B-113 są zwykłymi testami regresji (W-08).
--
-- N4 (issue #49, ADR-013, W-19): get_b2b_availability bez EXECUTE dla PUBLIC i anon (42501), treść bez
-- zmian; B-117 to zwykła asercja regresji. b2b_client, admin, ceo i service_role dostają ten sam
-- zbiór wierszy co właściciel funkcji (wynik jak przed zmianą, W-19/K3).
--
-- N10 (issue #91, ADR-028, W-50/K1): submit_b2b_order pilnuje alokacji klienta; B-114 jest zwykłą
-- asercją regresji z dodatkowym sprawdzeniem braku nowych wierszy. Pozostałe przypadki limitu:
-- n10_limit_alokacji.sql.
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

create function pg_temp.wartosc(_kto text, _sql text) returns text language plpgsql as $$
declare
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    if _kto in ('anon', 'service_role') then
      perform set_config('request.jwt.claims', json_build_object('role', _kto)::text, true);
      perform set_config('role', _kto, true);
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

-- Zamówienie N szt. Śmietanki (smak B2B, widoczność 15, alokacja klienta 10 na tydzień).
-- flavor_id jest wstawiany jako literał, wyliczony przed zmianą roli (anon nie widzi flavors, więc
-- podzapytanie w treści wywołania dałoby NULL i błąd NOT_FOUND zamiast odmowy dostępu).
create function pg_temp.zamowienie(_ilosc int) returns text language sql as $$
  select format(
    $q$select public.submit_b2b_order(jsonb_build_array(jsonb_build_object('flavor_id', %L::uuid, 'quantity', %s)), 'rls-test', current_date + 1, null)::text$q$,
    (select id from public.flavors where slug = 'smietanka'), _ilosc)
$$;

-- Odmowa dostępu do funkcji: brak EXECUTE (42501) albo odmowa z kontroli w treści (P0001 z
-- komunikatem o zalogowaniu lub uprawnieniach). Inny błąd (np. NOT_FOUND, OVERBOOK) nie jest odmową.
create function pg_temp.odmowa(_wynik text, _funkcja text) returns boolean language sql immutable as $$
  select _wynik ~ ('^blad:(42501:permission denied for function ' || _funkcja
    || '|P0001:(Not authenticated|NOT_AUTHENTICATED|Not authorized.*|NOT_AUTHORIZED.*))$')
$$;

-- Wiersze zamówień B2B (odczyt właściciela bazy, bez RLS).
create function pg_temp.wiersze_b2b() returns bigint language sql as $$
  select (select count(*) from public.b2b_orders)
       + (select count(*) from public.b2b_order_items)
       + (select count(*) from public.b2b_reservations)
$$;

-- Skutek zamówienia _ilosc (domyślnie 1) szt. Śmietanki jako tożsamość: wynik wywołania (jak
-- pg_temp.wartosc, przy odmowie z kontroli roli: 'odmowa NOT_AUTHORIZED') i liczba nowych wierszy w
-- b2b_orders, b2b_order_items i b2b_reservations policzona przed wycofaniem próby.
create function pg_temp.skutek_zamowienia(_kto text, _ilosc int default 1) returns text language plpgsql as $$
declare
  _sql text := pg_temp.zamowienie(_ilosc);
  _rola text := current_user;
  _przed bigint := pg_temp.wiersze_b2b();
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    perform set_config('request.jwt.claims',
      json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
    begin
      execute _sql into _w;
      _w := 'ok:' || coalesce(_w, '<null>');
    exception when others then
      get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text;
      _w := 'blad:' || _stan || ':' || _komunikat;
    end;
    perform set_config('role', _rola, true);
    raise exception using errcode = 'PT001', message = 'proba-koniec',
      detail = (pg_temp.wiersze_b2b() - _przed)::text;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan <> 'PT001' then
      return 'blad-proby:' || _stan || ':' || _komunikat;
    end if;
  end;
  return case
      when _w like 'blad:P0001:NOT_AUTHORIZED:%' and pg_temp.odmowa(_w, 'submit_b2b_order') then 'odmowa NOT_AUTHORIZED'
      when _w like 'ok:{"order_id": %' then 'ok order_id'
      else _w
    end || ', nowe wiersze: ' || _szczegoly;
end
$$;

-- Pełny wynik get_b2b_availability w jednym tekście (kolejność po smaku), do porównania tożsamości.
create function pg_temp.dostepnosc() returns text language sql immutable as $$
  select $q$select string_agg(format('%s|%s|%s|%s|%s', flavor_id, freezer_qty, visible_qty, reserved_qty, available_qty), ';' order by flavor_id) from public.get_b2b_availability()$q$
$$;
create function pg_temp.dostepnosc_wlasciciela() returns text language plpgsql as $$
declare _w text;
begin
  execute pg_temp.dostepnosc() into _w;
  return 'ok:' || coalesce(_w, '<null>');
end
$$;

select plan(22);

-- Argumenty wywołania są poprawne: właściciel bazy (bez RLS) widzi smak B2B.
select isnt(
  (select id from public.flavors where slug = 'smietanka' and is_b2b_available),
  null,
  'fikstura: Śmietanka istnieje i jest dostępna w B2B (zamówienia nie padają na NOT_FOUND)'
);

-- submit_b2b_order
-- N4 (ADR-013 pkt 1, W-20/K2): anon nie ma EXECUTE na submit_b2b_order, więc odmowa przychodzi przed
-- treścią funkcji (do N4: P0001 „Not authenticated” z kontroli w treści).
select is(
  pg_temp.wartosc('anon', pg_temp.zamowienie(1)),
  'blad:42501:permission denied for function submit_b2b_order',
  'submit_b2b_order: anon nie składa zamówienia (brak EXECUTE, N4)'
);
-- B-113, W-06/K1, W-06/K2: każda tożsamość spoza {b2b_client, admin, ceo} dostaje odmowę z kontroli
-- roli i nie zostawia wierszy zamówienia, pozycji ani rezerwacji.
select is(pg_temp.skutek_zamowienia('production_manager'), 'odmowa NOT_AUTHORIZED, nowe wiersze: 0',
  'B-113: submit_b2b_order odmawia production_manager (NOT_AUTHORIZED, bez nowych wierszy)');
select is(pg_temp.skutek_zamowienia('warehouse'), 'odmowa NOT_AUTHORIZED, nowe wiersze: 0',
  'B-113: submit_b2b_order odmawia warehouse (NOT_AUTHORIZED, bez nowych wierszy)');
select is(pg_temp.skutek_zamowienia('logistics'), 'odmowa NOT_AUTHORIZED, nowe wiersze: 0',
  'B-113: submit_b2b_order odmawia logistics (NOT_AUTHORIZED, bez nowych wierszy)');
select is(pg_temp.skutek_zamowienia('driver'), 'odmowa NOT_AUTHORIZED, nowe wiersze: 0',
  'B-113: submit_b2b_order odmawia driver (NOT_AUTHORIZED, bez nowych wierszy)');
select is(pg_temp.skutek_zamowienia('pos_leader'), 'odmowa NOT_AUTHORIZED, nowe wiersze: 0',
  'B-113: submit_b2b_order odmawia pos_leader (NOT_AUTHORIZED, bez nowych wierszy)');
select is(pg_temp.skutek_zamowienia('bez_roli'), 'odmowa NOT_AUTHORIZED, nowe wiersze: 0',
  'B-113: submit_b2b_order odmawia zalogowanemu bez roli (NOT_AUTHORIZED, bez nowych wierszy)');
-- W-06/K4: zarząd składa zamówienie jak dziś (zamówienie, pozycja i rezerwacja).
select is(pg_temp.skutek_zamowienia('admin'), 'ok order_id, nowe wiersze: 3',
  'submit_b2b_order: admin składa zamówienie (W-06/K4)');
select is(pg_temp.skutek_zamowienia('ceo'), 'ok order_id, nowe wiersze: 3',
  'submit_b2b_order: ceo składa zamówienie (W-06/K4)');
select ok(
  pg_temp.wartosc('b2b_client', pg_temp.zamowienie(1)) like 'ok:{"order_id": %',
  'submit_b2b_order: klient B2B składa zamówienie (F-25)'
);
select ok(
  pg_temp.wartosc('b2b_client', pg_temp.zamowienie(100)) like 'blad:P0001:OVERBOOK:%',
  'submit_b2b_order: zamówienie ponad dostępność daje OVERBOOK'
);
-- N10 (issue #91, ADR-028 pkt 9, W-50/K1): B-114 naprawione, todo zdjęte. Oczekiwany błąd biznesowy o
-- alokacji (P0001 z „alloc”/„alokac” w komunikacie), a nie dowolny błąd.
select ok(
  pg_temp.wartosc('b2b_client', pg_temp.zamowienie(11)) ~* '^blad:P0001:.*(alloc|alokac)',
  'B-114: submit_b2b_order odmawia zamówienia ponad alokację klienta (Śmietanka 10 na tydzień)'
);
-- W-50/K1: odmowa nie zostawia wierszy w b2b_orders, b2b_order_items ani b2b_reservations.
select ok(
  pg_temp.skutek_zamowienia('b2b_client', 11) ~* '^blad:P0001:.*(alloc|alokac).*, nowe wiersze: 0$',
  'B-114: odmowa ponad alokację bez nowych wierszy zamówienia, pozycji i rezerwacji (W-50/K1)'
);

-- get_b2b_availability (W-19/K1: anon bez EXECUTE)
select is(
  pg_temp.wartosc('anon', $q$select count(*)::text from public.get_b2b_availability()$q$),
  'blad:42501:permission denied for function get_b2b_availability',
  'B-117: anon nie ma EXECUTE na get_b2b_availability'
);
select is(
  pg_temp.wartosc('bez_roli', $q$select count(*)::text from public.get_b2b_availability()$q$),
  'ok:0',
  'B-110: zalogowany bez roli nie widzi dostępności B2B (pusty wynik, W-04/K2)'
);
select ok(
  pg_temp.wartosc('b2b_client', $q$select count(*)::text from public.get_b2b_availability()$q$) ~ '^ok:[1-9]',
  'get_b2b_availability: klient B2B widzi dostępność smaków B2B (F-25)'
);
-- W-19/K3: wynik dla b2b_client, admin, ceo i service_role taki sam jak u właściciela funkcji.
select ok(pg_temp.dostepnosc_wlasciciela() ~ '^ok:[0-9a-f-]{36}\|',
  'get_b2b_availability: właściciel funkcji widzi niepusty wynik (punkt odniesienia W-19/K3)');
select is(pg_temp.wartosc('b2b_client', pg_temp.dostepnosc()), pg_temp.dostepnosc_wlasciciela(),
  'get_b2b_availability: klient B2B dostaje pełny wynik jak przed N4 (W-19/K3)');
select is(pg_temp.wartosc('admin', pg_temp.dostepnosc()), pg_temp.dostepnosc_wlasciciela(),
  'get_b2b_availability: admin dostaje pełny wynik jak przed N4 (W-19/K3)');
select is(pg_temp.wartosc('ceo', pg_temp.dostepnosc()), pg_temp.dostepnosc_wlasciciela(),
  'get_b2b_availability: ceo dostaje pełny wynik jak przed N4 (W-19/K3)');
select is(pg_temp.wartosc('service_role', pg_temp.dostepnosc()), pg_temp.dostepnosc_wlasciciela(),
  'get_b2b_availability: service_role (fikstury e2e F-07, F-10) dostaje pełny wynik jak przed N4 (W-19/K3)');

select * from finish();
rollback;
