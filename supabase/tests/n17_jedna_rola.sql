-- N17 (issue #242, T69): jedna rola administratora. ADR-041 pkt 1–5; karta W-89 (R2, R3, R5, K1, K7).
-- Nazwy asercji mają kryterium karty albo punkt ADR.
--
--   - K1: po migracji i seedzie nikt nie ma roli ceo, konto …02 z seeda ma admin; funkcja zamiany
--     (private.n17_zamien_prezesa_na_administratora, ta sama, którą woła migracja) na fikstury: konto
--     ceo → admin, konto admin + ceo → jeden wiersz admin, inne role bez zmian; drugie wywołanie bez zmian.
--   - R5: INSERT i UPDATE roli na ceo jako authenticated (administrator, także dawny prezes) i service_role
--     → P0001 „Rola prezes nie istnieje. Wybierz Administrator.”; jako postgres przechodzi.
--   - R3: administrator nadaje rolę admin kolejnemu kontu; service_role zmienia rolę na inną niż ceo.
--   - K7: dawny prezes (…02 z seeda i fikstura po zamianie) ma ten sam podpis dostępu co administrator
--     …01 (alerty, matryca widoków, role kont, wersja matrycy); pozostałe role go nie zyskują.
--
-- Metody: pg_temp.proba wykonuje instrukcję jako tożsamość w podtransakcji wycofanej po pomiarze (wynik
-- 'ok' albo 'blad:SQLSTATE:komunikat'); pg_temp.podpis czyta próbki polityk i RPC jako tożsamość.
--
-- Tożsamości (seed T2): admin …01, dawny prezes …02 (rola admin od N17), production_manager …03,
-- warehouse …04, logistics …05, driver …06, pos_leader …07, b2b_client …08, bez_roli …09. Fikstury
-- 17170000-…-000000000001 (ceo), …002 (admin i ceo), …003 (warehouse). Wszystko wycofane.
begin;
select plan(21);

-- ---------------------------------------------------------------------------------------------
-- K1 na danych z migracji i seeda (przed fiksturami).
-- ---------------------------------------------------------------------------------------------
select is(
  (select count(*)::int from public.user_roles where role = 'ceo'),
  0,
  'W-89/K1: po migracji N17 i seedzie żadne konto nie ma roli ceo'
);
select is(
  (select array_agg(role::text order by role) from public.user_roles
    where user_id = 'a0000000-0000-4000-8000-000000000002'),
  array['admin'],
  'W-89/K1, ADR-041 pkt 5: konto …02 z seeda (dawny prezes) ma dokładnie jedną rolę admin'
);

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji; zapis jako postgres, straż go przepuszcza).
-- ---------------------------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', ('17170000-0000-4000-8000-00000000000' || n)::uuid, 'authenticated',
       'authenticated', 'n17-konto-' || n || '@example.test', '{"provider":"email","providers":["email"]}',
       json_build_object('name', 'Fikstura N17 ' || n)::jsonb, now(), now()
from unnest(array['1', '2', '3']) n;
insert into public.user_roles (user_id, role) values
  ('17170000-0000-4000-8000-000000000001', 'ceo'),
  ('17170000-0000-4000-8000-000000000002', 'admin'),
  ('17170000-0000-4000-8000-000000000002', 'ceo'),
  ('17170000-0000-4000-8000-000000000003', 'warehouse');

-- ---------------------------------------------------------------------------------------------
-- Pomocnicze
-- ---------------------------------------------------------------------------------------------
create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'admin' then 'a0000000-0000-4000-8000-000000000001'
    when 'dawny_prezes' then 'a0000000-0000-4000-8000-000000000002'
    when 'production_manager' then 'a0000000-0000-4000-8000-000000000003'
    when 'warehouse' then 'a0000000-0000-4000-8000-000000000004'
    when 'logistics' then 'a0000000-0000-4000-8000-000000000005'
    when 'driver' then 'a0000000-0000-4000-8000-000000000006'
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
    when 'b2b_client' then 'a0000000-0000-4000-8000-000000000008'
    when 'bez_roli' then 'a0000000-0000-4000-8000-000000000009'
    when 'fikstura_ceo' then '17170000-0000-4000-8000-000000000001'
    when 'fikstura_admin_ceo' then '17170000-0000-4000-8000-000000000002'
    when 'fikstura_magazyn' then '17170000-0000-4000-8000-000000000003'
  end)::uuid
$$;

create function pg_temp.jako(_kto text) returns void language plpgsql as $$
begin
  if _kto = 'postgres' then
    return;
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

-- Instrukcja jako tożsamość w podtransakcji wycofanej po pomiarze: 'ok' albo 'blad:SQLSTATE:komunikat'.
create function pg_temp.proba(_kto text, _sql text) returns text language plpgsql as $$
declare
  _rola text := current_user;
  _stan text;
  _komunikat text;
begin
  begin
    perform pg_temp.jako(_kto);
    execute _sql;
    raise exception using errcode = 'PT001', message = 'proba-koniec';
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    if _stan = 'PT001' then
      return 'ok';
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Podpis dostępu tożsamości (K7): alerty widoczne | wiersze matrycy widoków | widoczne role kont |
-- wersja matrycy (wynik albo kod błędu).
create function pg_temp.podpis(_kto text) returns text language plpgsql as $$
declare
  _rola text := current_user;
  _alerty boolean;
  _matryca int;
  _role int;
  _wersja text;
begin
  perform pg_temp.jako(_kto);
  select count(*) > 0 into _alerty from public.alerts;
  select count(*)::int into _matryca from public.uprawnienia_widokow;
  select count(*)::int into _role from public.user_roles;
  begin
    perform public.wersja_uprawnien_widokow();
    _wersja := 'ok';
  exception when others then
    _wersja := 'blad:' || sqlstate || ':' || sqlerrm;
  end;
  perform set_config('role', _rola, true);
  perform set_config('request.jwt.claims', '', true);
  return format('%s|%s|%s|%s', _alerty, _matryca, _role, _wersja);
end
$$;

create function pg_temp.role_konta(_kto text) returns text[] language sql as $$
  select coalesce(array_agg(role::text order by role), '{}') from public.user_roles where user_id = pg_temp.uid(_kto)
$$;

-- ---------------------------------------------------------------------------------------------
-- K1: zamiana kont (funkcja z migracji) na fiksturach.
-- ---------------------------------------------------------------------------------------------
select is(
  private.n17_zamien_prezesa_na_administratora(),
  2,
  'W-89/K1, ADR-041 pkt 1: zamiana zmienia 2 wiersze ceo (jeden zamieniony, jeden usunięty)'
);
select is(pg_temp.role_konta('fikstura_ceo'), array['admin'],
  'W-89/K1: konto z rolą ceo ma po zamianie dokładnie jedną rolę admin');
select is(pg_temp.role_konta('fikstura_admin_ceo'), array['admin'],
  'W-89/K1 (przypadek brzegowy): konto z rolami admin i ceo ma jedną rolę admin, bez duplikatu');
select is(pg_temp.role_konta('fikstura_magazyn'), array['warehouse'],
  'W-89 R7: konto z inną rolą bez zmian po zamianie');
select is(
  private.n17_zamien_prezesa_na_administratora(),
  0,
  'ADR-041 pkt 1: ponowna zamiana bez zmian (nikt nie ma ceo)'
);

-- ---------------------------------------------------------------------------------------------
-- R5: rola ceo nie do nadania z API; postgres przechodzi.
-- ---------------------------------------------------------------------------------------------
select is(
  pg_temp.proba('admin', $q$insert into public.user_roles (user_id, role) values ('17170000-0000-4000-8000-000000000003', 'ceo')$q$),
  'blad:P0001:Rola prezes nie istnieje. Wybierz Administrator.',
  'W-89 R5, K1: INSERT roli ceo jako authenticated (administrator) → P0001'
);
select is(
  pg_temp.proba('dawny_prezes', $q$update public.user_roles set role = 'ceo' where user_id = '17170000-0000-4000-8000-000000000003'$q$),
  'blad:P0001:Rola prezes nie istnieje. Wybierz Administrator.',
  'W-89 R5, K1: UPDATE roli na ceo jako authenticated (dawny prezes, teraz administrator) → P0001'
);
select is(
  pg_temp.proba('admin', $q$update public.user_roles set role = 'ceo' where user_id = 'a0000000-0000-4000-8000-000000000001'$q$),
  'blad:P0001:Rola prezes nie istnieje. Wybierz Administrator.',
  'W-89 R5, K1: UPDATE własnej roli na ceo jako authenticated → P0001'
);
select is(
  pg_temp.proba('service_role', $q$insert into public.user_roles (user_id, role) values ('17170000-0000-4000-8000-000000000003', 'ceo')$q$),
  'blad:P0001:Rola prezes nie istnieje. Wybierz Administrator.',
  'W-89 R5, K1: INSERT roli ceo jako service_role (edge function) → P0001'
);
select is(
  pg_temp.proba('service_role', $q$update public.user_roles set role = 'ceo' where user_id = '17170000-0000-4000-8000-000000000003'$q$),
  'blad:P0001:Rola prezes nie istnieje. Wybierz Administrator.',
  'W-89 R5, K1: UPDATE roli na ceo jako service_role (edge function) → P0001'
);
select is(
  pg_temp.proba('postgres', $q$insert into public.user_roles (user_id, role) values ('17170000-0000-4000-8000-000000000003', 'ceo')$q$),
  'ok',
  'ADR-041 pkt 2: INSERT roli ceo jako postgres (migracje, seed, testy) przechodzi'
);
-- Wiersz ceo wstawiony jako postgres (jak w testach sprzed N17): UPDATE bez zmiany roli nie jest nadaniem.
select is(
  pg_temp.proba('admin', $q$
    set local role postgres;
    insert into public.user_roles (user_id, role) values ('17170000-0000-4000-8000-000000000003', 'ceo');
    set local role authenticated;
    update public.user_roles set role = role, assigned_by = auth.uid()
      where user_id = '17170000-0000-4000-8000-000000000003' and role = 'ceo'$q$),
  'ok',
  'ADR-041 pkt 2: UPDATE istniejącego wiersza ceo bez zmiany roli (authenticated) nie jest nadaniem i przechodzi'
);

-- ---------------------------------------------------------------------------------------------
-- R3: wiele kont administratora; inne role zapisują się jak dotąd.
-- ---------------------------------------------------------------------------------------------
select is(
  pg_temp.proba('admin', $q$insert into public.user_roles (user_id, role) values ('17170000-0000-4000-8000-000000000003', 'admin')$q$),
  'ok',
  'W-89 R3: administrator nadaje rolę admin kolejnemu kontu (authenticated)'
);
select is(
  pg_temp.proba('service_role', $q$update public.user_roles set role = 'logistics' where user_id = '17170000-0000-4000-8000-000000000003'$q$),
  'ok',
  'W-89 R7: zmiana roli na inną niż ceo jako service_role przechodzi'
);
select is(
  pg_temp.proba('warehouse', $q$insert into public.user_roles (user_id, role) values ('a0000000-0000-4000-8000-000000000004', 'admin')$q$),
  'blad:42501:new row violates row-level security policy for table "user_roles"',
  'W-89/K7 (negatywny): rola inna niż admin nie nada sobie roli admin (RLS)'
);

-- ---------------------------------------------------------------------------------------------
-- K7: dawny prezes jak administrator; pozostałe role bez nowego dostępu.
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.podpis('dawny_prezes'), pg_temp.podpis('admin'),
  'W-89/K7: dawny prezes z seeda (…02) ma ten sam dostęp co administrator (alerty, matryca, role kont, wersja matrycy)');
select is(pg_temp.podpis('fikstura_ceo'), pg_temp.podpis('admin'),
  'W-89/K7: konto ceo po zamianie ma ten sam dostęp co administrator');
select is(
  pg_temp.podpis('admin') ~ '^t\|74\|\d+\|ok$',
  true,
  'W-89/K7: administrator widzi alerty, całą matrycę (74 pary) i odczytuje wersję matrycy'
);
select is(
  (select array_agg(format('%s:%s', k, pg_temp.podpis(k) ~ '^f\|\d+\|[01]\|blad:42501:NOT_AUTHORIZED$') order by k)
     from unnest(array['production_manager', 'warehouse', 'logistics', 'driver', 'pos_leader', 'b2b_client', 'bez_roli']) k),
  array['b2b_client:t', 'bez_roli:t', 'driver:t', 'logistics:t', 'pos_leader:t',
        'production_manager:t', 'warehouse:t'],
  'W-89/K7 (negatywny): role inne niż admin bez alertów, bez wersji matrycy (NOT_AUTHORIZED) i tylko z własną rolą'
);

select * from finish();
rollback;
