-- RPC pomocnicze ról (issue #10, T3; analiza: „RPC i triggery”, waga ⚪; ADR-003 pkt 2).
--
-- has_role i is_admin_or_ceo (SECURITY DEFINER, używane w politykach RLS) były do N4 wywoływalne przez
-- anon, więc anonimowo dało się sprawdzić role dowolnego UUID (B-118, docs/07-realizacja/T-10.md).
-- Zalogowany potrzebuje EXECUTE, bo polityki wołają je w imieniu użytkownika. Każda funkcja: anon,
-- zalogowany bez roli, właściwa rola.
--
-- N4 (issue #49, ADR-013, W-20): EXECUTE czterech funkcji ról bez PUBLIC i anon (42501), z jawnym
-- grantem dla authenticated i service_role; B-118 to zwykłe asercje regresji. Wyniki dla 8 ról i
-- konta bez roli bez zmian (W-20/K3).
begin;
-- N17 (issue #242, ADR-041 pkt 2, 5): seed daje kontu …02 rolę admin; test sprawdza zachowanie bazy dla
-- wartości ceo (zostaje do kontrakcji), więc w tej transakcji konto …02 ma ceo (zapis jako postgres).
update public.user_roles set role = 'ceo' where user_id = 'a0000000-0000-4000-8000-000000000002';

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

select plan(23);

-- anon: sprawdzenie roli konta admin (W-20/K1)
select is(
  pg_temp.wartosc('anon', $q$select public.has_role('a0000000-0000-4000-8000-000000000001', 'admin')::text$q$),
  'blad:42501:permission denied for function has_role',
  'B-118: anon nie ma EXECUTE na has_role (sprawdzanie ról dowolnego UUID)'
);
select is(
  pg_temp.wartosc('anon', $q$select public.is_admin_or_ceo('a0000000-0000-4000-8000-000000000001')::text$q$),
  'blad:42501:permission denied for function is_admin_or_ceo',
  'B-118: anon nie ma EXECUTE na is_admin_or_ceo'
);
select is(
  pg_temp.wartosc('anon', $q$select public.is_pos_leader_for_location('a0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002')::text$q$),
  'blad:42501:permission denied for function is_pos_leader_for_location',
  'B-118: anon nie ma EXECUTE na is_pos_leader_for_location (W-20/K1)'
);
select is(
  pg_temp.wartosc('anon', $q$select public.is_b2b_client_for_location('a0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000004')::text$q$),
  'blad:42501:permission denied for function is_b2b_client_for_location',
  'B-118: anon nie ma EXECUTE na is_b2b_client_for_location (W-20/K1)'
);
-- Funkcje ról pozostają wykonywalne dla zalogowanych i usługi (polityki, edge function update-b2b-order).
select is(
  (select array[
     has_function_privilege('authenticated', 'public.has_role(uuid, public.app_role)', 'EXECUTE'),
     has_function_privilege('authenticated', 'public.is_admin_or_ceo(uuid)', 'EXECUTE'),
     has_function_privilege('authenticated', 'public.is_pos_leader_for_location(uuid, uuid)', 'EXECUTE'),
     has_function_privilege('authenticated', 'public.is_b2b_client_for_location(uuid, uuid)', 'EXECUTE'),
     has_function_privilege('service_role', 'public.is_admin_or_ceo(uuid)', 'EXECUTE')]),
  array[true, true, true, true, true],
  'funkcje ról: EXECUTE dla authenticated i is_admin_or_ceo dla service_role (W-20/K5)'
);

-- zalogowany bez roli
select is(
  pg_temp.wartosc('bez_roli', $q$select public.has_role(auth.uid(), 'admin')::text$q$),
  'ok:false',
  'has_role: zalogowany bez roli nie ma roli admin'
);
select is(
  pg_temp.wartosc('bez_roli', $q$select public.is_admin_or_ceo(auth.uid())::text$q$),
  'ok:false',
  'is_admin_or_ceo: zalogowany bez roli nie jest adminem ani prezesem'
);

-- właściwe role
select is(
  pg_temp.wartosc('pos_leader', $q$select public.has_role(auth.uid(), 'pos_leader')::text$q$),
  'ok:true',
  'has_role: kierownik punktu ma rolę pos_leader'
);
select is(
  pg_temp.wartosc('pos_leader', $q$select public.is_admin_or_ceo(auth.uid())::text$q$),
  'ok:false',
  'is_admin_or_ceo: kierownik punktu nie jest adminem ani prezesem'
);
select is(
  pg_temp.wartosc('admin', $q$select public.is_admin_or_ceo(auth.uid())::text$q$),
  'ok:true',
  'is_admin_or_ceo: admin jest adminem'
);
select is(
  pg_temp.wartosc('admin', $q$select public.has_role(auth.uid(), 'admin')::text$q$),
  'ok:true',
  'has_role: admin ma rolę admin'
);

-- Pozostałe role (W-20/K3): has_role dla własnej roli i is_admin_or_ceo dla siebie jak przed N4.
select is(pg_temp.wartosc('ceo', $q$select public.has_role(auth.uid(), 'ceo')::text || ':' || public.is_admin_or_ceo(auth.uid())::text$q$),
  'ok:true:true', 'has_role i is_admin_or_ceo: ceo ma rolę ceo i jest zarządem');
select is(pg_temp.wartosc('production_manager', $q$select public.has_role(auth.uid(), 'production_manager')::text || ':' || public.is_admin_or_ceo(auth.uid())::text$q$),
  'ok:true:false', 'has_role i is_admin_or_ceo: produkcja ma rolę production_manager i nie jest zarządem');
select is(pg_temp.wartosc('warehouse', $q$select public.has_role(auth.uid(), 'warehouse')::text || ':' || public.is_admin_or_ceo(auth.uid())::text$q$),
  'ok:true:false', 'has_role i is_admin_or_ceo: magazyn ma rolę warehouse i nie jest zarządem');
select is(pg_temp.wartosc('logistics', $q$select public.has_role(auth.uid(), 'logistics')::text || ':' || public.is_admin_or_ceo(auth.uid())::text$q$),
  'ok:true:false', 'has_role i is_admin_or_ceo: logistyka ma rolę logistics i nie jest zarządem');
select is(pg_temp.wartosc('driver', $q$select public.has_role(auth.uid(), 'driver')::text || ':' || public.is_admin_or_ceo(auth.uid())::text$q$),
  'ok:true:false', 'has_role i is_admin_or_ceo: kierowca ma rolę driver i nie jest zarządem');
select is(pg_temp.wartosc('b2b_client', $q$select public.has_role(auth.uid(), 'b2b_client')::text || ':' || public.is_admin_or_ceo(auth.uid())::text$q$),
  'ok:true:false', 'has_role i is_admin_or_ceo: klient B2B ma rolę b2b_client i nie jest zarządem');
select is(pg_temp.wartosc('admin', $q$select public.has_role(auth.uid(), 'ceo')::text$q$),
  'ok:false', 'has_role: admin nie ma roli ceo');
select is(pg_temp.wartosc('pos_leader', $q$select public.is_pos_leader_for_location(auth.uid(), 'b0000000-0000-4000-8000-000000000002')::text$q$),
  'ok:true', 'is_pos_leader_for_location: kierownik Rynku jest kierownikiem Rynku');
select is(pg_temp.wartosc('bez_roli', $q$select public.is_pos_leader_for_location(auth.uid(), 'b0000000-0000-4000-8000-000000000002')::text$q$),
  'ok:false', 'is_pos_leader_for_location: zalogowany bez roli nie jest kierownikiem Rynku');
select is(pg_temp.wartosc('b2b_client', $q$select public.is_b2b_client_for_location(auth.uid(), 'b0000000-0000-4000-8000-000000000004')::text$q$),
  'ok:true', 'is_b2b_client_for_location: klient B2B jest odbiorcą Kawiarni Testowej');
select is(pg_temp.wartosc('bez_roli', $q$select public.is_b2b_client_for_location(auth.uid(), 'b0000000-0000-4000-8000-000000000004')::text$q$),
  'ok:false', 'is_b2b_client_for_location: zalogowany bez roli nie jest odbiorcą Kawiarni Testowej');
select is(pg_temp.wartosc('bez_roli', $q$select public.has_role(auth.uid(), 'b2b_client')::text$q$),
  'ok:false', 'has_role: zalogowany bez roli nie ma roli b2b_client');

select * from finish();
rollback;
