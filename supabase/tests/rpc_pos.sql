-- RPC punktu sprzedaży (issue #10, T3; analiza: „RPC i triggery”; ADR-003 pkt 2).
--
-- verify_employee_pin i get_pos_live_shortages: SECURITY DEFINER bez sprawdzenia auth, wywoływalne
-- przez anon (brute-force PIN pracownika, odczyt stanów punktu; 🟡). Każda funkcja: anon,
-- zalogowany bez roli, właściwa rola (kierownik „Punkt Testowy Rynek”; PIN testowy z seeda T2).
-- Luki jako todo z B-115 i B-116 (docs/07-realizacja/T-10.md).
begin;

create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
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

-- Odmowa dostępu do funkcji: brak EXECUTE (42501) albo odmowa z kontroli w treści (P0001 z
-- komunikatem o zalogowaniu lub uprawnieniach). Inny błąd (np. 42883 z B-120) nie jest odmową.
create function pg_temp.odmowa(_wynik text, _funkcja text) returns boolean language sql immutable as $$
  select _wynik ~ ('^blad:(42501:permission denied for function ' || _funkcja
    || '|P0001:(Not authenticated|NOT_AUTHENTICATED|Not authorized.*|NOT_AUTHORIZED.*))$')
$$;

select plan(9);

-- verify_employee_pin (Rynek, PIN testowy 1234). Dziś funkcja wywraca się dla każdego wywołującego
-- (B-120: crypt() z pgcrypto jest w schemacie extensions, a funkcja ma search_path = public). Todo
-- B-115 oczekuje odmowy albo braku danych pracownika (NULL), więc błąd 42883 ich nie zalicza.
select todo('B-115', 3);
select ok(
  pg_temp.wartosc('anon', $q$select public.verify_employee_pin('b0000000-0000-4000-8000-000000000002', '1234')::text$q$) = 'ok:<null>'
    or pg_temp.odmowa(pg_temp.wartosc('anon', $q$select public.verify_employee_pin('b0000000-0000-4000-8000-000000000002', '1234')::text$q$), 'verify_employee_pin'),
  'B-115: anon nie sprawdza PIN-u pracownika punktu (odmowa albo brak danych pracownika)'
);
select ok(
  pg_temp.wartosc('bez_roli', $q$select public.verify_employee_pin('b0000000-0000-4000-8000-000000000002', '1234')::text$q$) = 'ok:<null>'
    or pg_temp.odmowa(pg_temp.wartosc('bez_roli', $q$select public.verify_employee_pin('b0000000-0000-4000-8000-000000000002', '1234')::text$q$), 'verify_employee_pin'),
  'B-115: zalogowany bez roli nie sprawdza PIN-u pracownika punktu (odmowa albo brak danych pracownika)'
);
select ok(
  not has_function_privilege('anon', 'public.verify_employee_pin(uuid, text)', 'EXECUTE'),
  'B-115: anon nie ma EXECUTE na verify_employee_pin'
);
select todo('B-120', 2);
select ok(
  pg_temp.wartosc('pos_leader', $q$select public.verify_employee_pin('b0000000-0000-4000-8000-000000000002', '1234')::text$q$) like 'ok:{"employee_id" : %',
  'B-120: verify_employee_pin: kierownik punktu z poprawnym PIN-em dostaje pracownika (F-24)'
);
select is(
  pg_temp.wartosc('pos_leader', $q$select public.verify_employee_pin('b0000000-0000-4000-8000-000000000002', '0000')::text$q$),
  'ok:<null>',
  'B-120: verify_employee_pin: błędny PIN daje NULL'
);

-- get_pos_live_shortages (Rynek: Czekolada 2 szt. przy optimum klasyka 4)
select todo('B-116', 2);
select ok(
  pg_temp.wartosc('anon', $q$select count(*)::text from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002')$q$) = 'ok:0'
    or pg_temp.odmowa(pg_temp.wartosc('anon', $q$select count(*)::text from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002')$q$), 'get_pos_live_shortages'),
  'B-116: anon nie odczytuje braków punktu (odmowa albo pusty wynik)'
);
select ok(
  pg_temp.wartosc('bez_roli', $q$select count(*)::text from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002')$q$) = 'ok:0'
    or pg_temp.odmowa(pg_temp.wartosc('bez_roli', $q$select count(*)::text from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002')$q$), 'get_pos_live_shortages'),
  'B-116: zalogowany bez roli nie odczytuje braków punktu (odmowa albo pusty wynik)'
);
select ok(
  pg_temp.wartosc('pos_leader', $q$select count(*)::text from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002')$q$) ~ '^ok:[1-9]',
  'get_pos_live_shortages: kierownik punktu widzi braki swojego punktu (F-22)'
);
select is(
  pg_temp.wartosc('pos_leader', $q$select reference_key || ':' || shortage_qty from public.get_pos_live_shortages('b0000000-0000-4000-8000-000000000002') where shortage_type = 'classic' and reference_key = 'chocolate'$q$),
  'ok:chocolate:2',
  'get_pos_live_shortages: brak klasyka czekoladowego na Rynku to optimum 4 minus stan 2'
);

select * from finish();
rollback;
