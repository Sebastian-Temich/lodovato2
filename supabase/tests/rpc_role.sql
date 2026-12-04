-- RPC pomocnicze ról (issue #10, T3; analiza: „RPC i triggery”, waga ⚪; ADR-003 pkt 2).
--
-- has_role i is_admin_or_ceo (SECURITY DEFINER, używane w politykach RLS) są wywoływalne przez anon,
-- więc anonimowo da się sprawdzić role dowolnego UUID. Zalogowany potrzebuje EXECUTE, bo polityki
-- wołają je w imieniu użytkownika. Każda funkcja: anon, zalogowany bez roli, właściwa rola.
-- Luka jako todo z B-118 (docs/07-realizacja/T-10.md).
begin;

create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'admin' then 'a0000000-0000-4000-8000-000000000001'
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

select plan(8);

-- anon: sprawdzenie roli konta admin
select todo('B-118', 2);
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

select * from finish();
rollback;
