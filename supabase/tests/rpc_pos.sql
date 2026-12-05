-- RPC punktu sprzedaży (issue #10, T3; analiza: „RPC i triggery”; ADR-003 pkt 2).
--
-- verify_employee_pin i get_pos_live_shortages: do N4 SECURITY DEFINER bez sprawdzenia auth,
-- wywoływalne przez anon (brute-force PIN pracownika, odczyt stanów punktu; 🟡, B-115, B-116), a
-- verify_employee_pin wywracał się dla każdego (B-120: crypt bez schematu extensions).
--
-- N4 (issue #49, ADR-013, ADR-014, W-17, W-18): anon bez EXECUTE (42501); w treści pusty auth.uid() →
-- „Not authenticated”, a prawo ma tylko kierownik tego punktu z aktualną rolą pos_leader albo zarząd
-- (admin, ceo); reszta → NOT_AUTHORIZED przed odczytem danych. B-115, B-116 i B-120 są zwykłymi
-- asercjami regresji. Kierownik Rynku: konto …07 (PIN testowy pracownika z seeda T2); kierownik
-- innego punktu: fikstura w transakcji testu (lider „Punkt Testowy Park”).
begin;

-- Fikstura: kierownik innego punktu (rola pos_leader, lider Parku), tylko w tej transakcji.
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000000060', 'authenticated', 'authenticated',
        'rls-kierownik-parku@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Kierownik Parku"}', now(), now());
insert into public.user_roles (user_id, role) values ('7e570000-0000-4000-8000-000000000060', 'pos_leader');
update public.pos_locations set leader_id = '7e570000-0000-4000-8000-000000000060'
  where id = 'b0000000-0000-4000-8000-000000000003';

create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'admin' then 'a0000000-0000-4000-8000-000000000001'
    when 'ceo' then 'a0000000-0000-4000-8000-000000000002'
    when 'logistics' then 'a0000000-0000-4000-8000-000000000005'
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
    when 'b2b_client' then 'a0000000-0000-4000-8000-000000000008'
    when 'bez_roli' then 'a0000000-0000-4000-8000-000000000009'
    when 'kierownik_parku' then '7e570000-0000-4000-8000-000000000060'
  end)::uuid
$$;

create function pg_temp.ustaw(_kto text) returns void language plpgsql as $$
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

-- Odmowa dostępu do funkcji: brak EXECUTE (42501) albo odmowa z kontroli w treści (P0001 z
-- komunikatem o zalogowaniu lub uprawnieniach). Inny błąd (np. 42883 z B-120) nie jest odmową.
create function pg_temp.odmowa(_wynik text, _funkcja text) returns boolean language sql immutable as $$
  select _wynik ~ ('^blad:(42501:permission denied for function ' || _funkcja
    || '|P0001:(Not authenticated|NOT_AUTHENTICATED|Not authorized.*|NOT_AUTHORIZED.*))$')
$$;

-- Wywołania z kryteriów: PIN dla Rynku (poprawny z seeda i błędny) i braki Rynku.
create function pg_temp.pin(_pin text) returns text language sql immutable as $$
  select format($q$select public.verify_employee_pin('b0000000-0000-4000-8000-000000000002', %L)::text$q$, _pin)
$$;
create function pg_temp.braki() returns text language sql immutable as $$
  select $q$select count(*)::text from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002')$q$
$$;

-- Wiersze braków Rynku jako tożsamość (bez inventory_date, zależnej od chwili seeda), do results_eq.
create function pg_temp.wiersze_brakow(_kto text)
returns table (shortage_type text, reference_key text, optimal_qty integer, current_qty integer, shortage_qty integer, basis text)
language plpgsql as $$
declare
  _rola text := current_user;
begin
  perform pg_temp.ustaw(_kto);
  return query select b.shortage_type, b.reference_key, b.optimal_qty, b.current_qty, b.shortage_qty, b.basis
    from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002') b;
  perform set_config('role', _rola, true);
  perform set_config('request.jwt.claims', '', true);
end
$$;

-- Wartości odczytane na origin/main (przed N4, funkcja language sql) dla seeda T2.
create function pg_temp.braki_rynku_main() returns text language sql immutable as $$
  select $v$values
    ('category'::text, 'Owocowe'::text, 4, 0, 4, 'current_operational_stock'::text),
    ('category', 'Premium', 2, 0, 2, 'current_operational_stock'),
    ('classic', 'chocolate', 4, 2, 2, 'current_operational_stock'),
    ('classic', 'strawberry', 2, 0, 2, 'current_operational_stock'),
    ('dry', 'c0000000-0000-4000-8000-000000000001', 10, 4, 6, 'current_operational_stock_with_dry_report_fallback')$v$
$$;

select plan(30);

-- ---------------------------------------------------------------------------------------------
-- verify_employee_pin (W-17)
-- ---------------------------------------------------------------------------------------------
-- K1: anon bez EXECUTE, konto bez roli z odmową.
select is(pg_temp.wartosc('anon', pg_temp.pin('1234')),
  'blad:42501:permission denied for function verify_employee_pin',
  'B-115: anon nie sprawdza PIN-u pracownika punktu (42501, W-17/K1)');
select ok(not has_function_privilege('anon', 'public.verify_employee_pin(uuid, text)', 'EXECUTE'),
  'B-115: anon nie ma EXECUTE na verify_employee_pin');
select ok(pg_temp.odmowa(pg_temp.wartosc('bez_roli', pg_temp.pin('1234')), 'verify_employee_pin'),
  'B-115: zalogowany bez roli nie sprawdza PIN-u pracownika punktu (odmowa, W-17/K1)');
-- K2: kierownik Rynku: poprawny PIN → pracownik, błędny → NULL.
select ok(pg_temp.wartosc('pos_leader', pg_temp.pin('1234')) like 'ok:{"employee_id" : %',
  'B-120: verify_employee_pin: kierownik punktu z poprawnym PIN-em dostaje pracownika (F-24)');
select is(pg_temp.wartosc('pos_leader', pg_temp.pin('0000')), 'ok:<null>',
  'B-120: verify_employee_pin: błędny PIN daje NULL');
-- K3: logistics, b2b_client i kierownik innego punktu → odmowa bez danych pracownika.
select ok(pg_temp.odmowa(pg_temp.wartosc('logistics', pg_temp.pin('1234')), 'verify_employee_pin'),
  'B-115: logistyka nie sprawdza PIN-u pracownika punktu (odmowa, W-17/K3)');
select ok(pg_temp.odmowa(pg_temp.wartosc('b2b_client', pg_temp.pin('1234')), 'verify_employee_pin'),
  'B-115: klient B2B nie sprawdza PIN-u pracownika punktu (odmowa, W-17/K3)');
select ok(pg_temp.odmowa(pg_temp.wartosc('kierownik_parku', pg_temp.pin('1234')), 'verify_employee_pin'),
  'B-115: kierownik innego punktu nie sprawdza PIN-u pracownika Rynku (odmowa, W-17/K3)');
-- PIN nie trafia do komunikatu odmowy.
select is(pg_temp.wartosc('logistics', pg_temp.pin('1234')), 'blad:P0001:NOT_AUTHORIZED:Brak uprawnień',
  'B-115: odmowa verify_employee_pin bez PIN-u i parametrów w komunikacie');
-- K4: zarząd z poprawnym PIN-em dostaje pracownika.
select ok(pg_temp.wartosc('admin', pg_temp.pin('1234')) like 'ok:{"employee_id" : %',
  'verify_employee_pin: admin z poprawnym PIN-em dostaje pracownika (W-17/K4)');
select ok(pg_temp.wartosc('ceo', pg_temp.pin('1234')) like 'ok:{"employee_id" : %',
  'verify_employee_pin: ceo z poprawnym PIN-em dostaje pracownika (W-17/K4)');

-- ---------------------------------------------------------------------------------------------
-- get_pos_live_shortages (W-18)
-- ---------------------------------------------------------------------------------------------
-- K1: anon 42501, konto bez roli odmowa (bez alternatywy „pusty wynik”).
select is(pg_temp.wartosc('anon', pg_temp.braki()),
  'blad:42501:permission denied for function get_pos_live_shortages',
  'B-116: anon nie odczytuje braków punktu (42501, W-18/K1)');
select ok(pg_temp.odmowa(pg_temp.wartosc('bez_roli', pg_temp.braki()), 'get_pos_live_shortages'),
  'B-116: zalogowany bez roli nie odczytuje braków punktu (odmowa, W-18/K1)');
select is(pg_temp.wartosc('bez_roli', pg_temp.braki()), 'blad:P0001:NOT_AUTHORIZED:Brak uprawnień',
  'B-116: zalogowany bez roli dostaje NOT_AUTHORIZED, a nie pusty wynik (W-18/K1)');
-- K2: logistics, b2b_client i kierownik innego punktu → odmowa bez danych.
select ok(pg_temp.odmowa(pg_temp.wartosc('logistics', pg_temp.braki()), 'get_pos_live_shortages'),
  'B-116: logistyka nie odczytuje braków punktu (odmowa, W-18/K2)');
select ok(pg_temp.odmowa(pg_temp.wartosc('b2b_client', pg_temp.braki()), 'get_pos_live_shortages'),
  'B-116: klient B2B nie odczytuje braków punktu (odmowa, W-18/K2)');
select ok(pg_temp.odmowa(pg_temp.wartosc('kierownik_parku', pg_temp.braki()), 'get_pos_live_shortages'),
  'B-116: kierownik innego punktu nie odczytuje braków Rynku (odmowa, W-18/K2)');
select ok(pg_temp.wartosc('kierownik_parku', $q$select count(*)::text from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000003')$q$) like 'ok:%',
  'get_pos_live_shortages: kierownik Parku odczytuje braki swojego punktu (fikstura poprawna)');
-- K3: kierownik Rynku, admin, ceo → wynik jak przed N4.
select ok(pg_temp.wartosc('pos_leader', pg_temp.braki()) ~ '^ok:[1-9]',
  'get_pos_live_shortages: kierownik punktu widzi braki swojego punktu (F-22)');
select is(
  pg_temp.wartosc('pos_leader', $q$select reference_key || ':' || shortage_qty from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002') where shortage_type = 'classic' and reference_key = 'chocolate'$q$),
  'ok:chocolate:2',
  'get_pos_live_shortages: brak klasyka czekoladowego na Rynku to optimum 4 minus stan 2'
);
select results_eq($$select * from pg_temp.wiersze_brakow('pos_leader')$$, pg_temp.braki_rynku_main(),
  'get_pos_live_shortages: kierownik Rynku dostaje pełny zbiór braków jak na origin/main (W-18/K3)');
select results_eq($$select * from pg_temp.wiersze_brakow('admin')$$, pg_temp.braki_rynku_main(),
  'get_pos_live_shortages: admin dostaje pełny zbiór braków Rynku jak na origin/main (W-18/K3)');
select results_eq($$select * from pg_temp.wiersze_brakow('ceo')$$, pg_temp.braki_rynku_main(),
  'get_pos_live_shortages: ceo dostaje pełny zbiór braków Rynku jak na origin/main (W-18/K3)');
select is(pg_temp.wartosc('ceo', $q$select reference_key || ':' || shortage_qty from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002') where shortage_type = 'classic' and reference_key = 'chocolate'$q$),
  'ok:chocolate:2', 'get_pos_live_shortages: ceo widzi brak czekolady na Rynku 2 (W-18/K3)');
select is(
  (select array[p.prosecdef::text, coalesce(p.proconfig::text, '-'), l.lanname::text] from pg_proc p join pg_language l on l.oid = p.prolang
   where p.oid = 'public.get_pos_live_shortages(uuid)'::regprocedure),
  array['true', '{"search_path=\"\""}', 'plpgsql'],
  'B-116: get_pos_live_shortages to plpgsql SECURITY DEFINER z pustym search_path (ADR-014 pkt 4)');
select is(
  (select array[p.prosecdef::text, coalesce(p.proconfig::text, '-')] from pg_proc p
   where p.oid = 'public.verify_employee_pin(uuid, text)'::regprocedure),
  array['true', '{"search_path=\"\""}'],
  'B-120: verify_employee_pin jest SECURITY DEFINER z pustym search_path (ADR-014 pkt 1)');

-- K5 (PIN) i K4 (braki): kierownik Rynku z rolą pos_leader usuniętą w transakcji testu (nadal
-- leader_id Rynku) dostaje odmowę.
delete from public.user_roles where user_id = 'a0000000-0000-4000-8000-000000000007' and role = 'pos_leader';
select ok(pg_temp.odmowa(pg_temp.wartosc('pos_leader', pg_temp.pin('1234')), 'verify_employee_pin'),
  'B-115: kierownik Rynku bez aktualnej roli pos_leader nie sprawdza PIN-u (odmowa, W-17/K5)');
select is(pg_temp.wartosc('pos_leader', pg_temp.pin('1234')), 'blad:P0001:NOT_AUTHORIZED:Brak uprawnień',
  'B-115: kierownik Rynku bez roli dostaje NOT_AUTHORIZED, a nie dane pracownika (W-17/K5)');
select ok(pg_temp.odmowa(pg_temp.wartosc('pos_leader', pg_temp.braki()), 'get_pos_live_shortages'),
  'B-116: kierownik Rynku bez aktualnej roli pos_leader nie odczytuje braków (odmowa, W-18/K4)');
select is(pg_temp.wartosc('pos_leader', pg_temp.braki()), 'blad:P0001:NOT_AUTHORIZED:Brak uprawnień',
  'B-116: kierownik Rynku bez roli dostaje NOT_AUTHORIZED z get_pos_live_shortages (W-18/K4)');

select * from finish();
rollback;
