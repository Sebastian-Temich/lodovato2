-- Triggery z analizy (issue #10, T3; analiza: „RPC i triggery”; ADR-003 pkt 2).
--
-- block_negative_stock / check_negative_stock (AFTER INSERT OR UPDATE na inventory_moves, funkcja
-- INVOKER bez search_path): stan liczy z wierszy widocznych dla zapisującego, więc rola bez SELECT
-- na inventory_moves (klient B2B, B-102) widzi sumę 0 i blokada nie działa (🟡).
-- handle_new_user (AFTER INSERT na auth.users, SECURITY DEFINER): tworzy profil i alert z imieniem i
-- e-mailem, nie nadaje roli. Funkcji triggerów nie da się wywołać wprost; dla anon i zalogowanego
-- bez roli sprawdzamy wywołanie wprost i zapis, który uruchamia trigger. Luka jako todo z B-119
-- (docs/07-realizacja/T-10.md).
begin;

create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'warehouse' then 'a0000000-0000-4000-8000-000000000004'
    when 'b2b_client' then 'a0000000-0000-4000-8000-000000000008'
    when 'bez_roli' then 'a0000000-0000-4000-8000-000000000009'
  end)::uuid
$$;

create function pg_temp.wartosc(_kto text, _sql text) returns text language plpgsql as $$
declare
  _w text;
  _n bigint;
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
    -- Zapis bez RETURNING (RETURNING wymaga też polityki SELECT): wynikiem jest liczba wierszy.
    if _sql ~* '^\s*insert' then
      execute _sql;
      get diagnostics _n = row_count;
      _w := _n::text;
    else
      execute _sql into _w;
    end if;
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

-- Wydanie 9999 szt. partii LOD-2026-9001 z Mroźni (stan partii w Mroźni: 21 szt.).
create function pg_temp.wydanie_ponad_stan() returns text language sql as $$
  select $q$insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, created_by)
    values ('d0000000-0000-4000-8000-000000000001', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 9999, 'transfer', auth.uid())$q$
$$;

select plan(12);

-- check_negative_stock / block_negative_stock
select is(
  pg_temp.wartosc('anon', $q$select public.check_negative_stock()::text$q$),
  'blad:0A000:trigger functions can only be called as triggers',
  'check_negative_stock: anon nie wywoła funkcji triggera wprost'
);
select ok(
  pg_temp.wartosc('anon', pg_temp.wydanie_ponad_stan())
    in ('blad:42501:new row violates row-level security policy for table "inventory_moves"',
        'blad:42501:permission denied for table inventory_moves'),
  'block_negative_stock: anon nie zapisuje ruchu (RLS albo brak uprawnienia przed triggerem)'
);
select is(
  pg_temp.wartosc('bez_roli', pg_temp.wydanie_ponad_stan()),
  'blad:42501:new row violates row-level security policy for table "inventory_moves"',
  'block_negative_stock: zalogowany bez roli nie zapisuje ruchu (RLS przed triggerem)'
);
select ok(
  pg_temp.wartosc('warehouse', pg_temp.wydanie_ponad_stan()) like 'blad:P0001:Niewystarczający stan magazynowy%',
  'block_negative_stock: magazyn nie wydaje ponad stan partii (trigger blokuje)'
);
select ok(
  pg_temp.wartosc('warehouse', replace(pg_temp.wydanie_ponad_stan(), '9999', '1')) = 'ok:1',
  'block_negative_stock: magazyn wydaje 1 szt. w granicach stanu'
);
select todo('B-119', 1);
select ok(
  pg_temp.wartosc('b2b_client', pg_temp.wydanie_ponad_stan()) like 'blad:P0001:Niewystarczający stan magazynowy%',
  'B-119: block_negative_stock blokuje wydanie ponad stan także dla roli bez odczytu inventory_moves (klient B2B)'
);

-- handle_new_user
select is(
  pg_temp.wartosc('anon', $q$select public.handle_new_user()::text$q$),
  'blad:0A000:trigger functions can only be called as triggers',
  'handle_new_user: anon nie wywoła funkcji triggera wprost'
);
select is(
  pg_temp.wartosc('bez_roli', $q$select public.handle_new_user()::text$q$),
  'blad:0A000:trigger functions can only be called as triggers',
  'handle_new_user: zalogowany bez roli nie wywoła funkcji triggera wprost'
);

-- Rejestracja: wiersz w auth.users, jak po signUp w Auth (zapis jako właściciel bazy).
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000000050', 'authenticated', 'authenticated',
        'rls-rejestracja@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Rejestracja Testowa"}', now(), now());

select is(
  (select name || ' <' || email || '>' from public.profiles where user_id = '7e570000-0000-4000-8000-000000000050'),
  'Rejestracja Testowa <rls-rejestracja@example.test>',
  'handle_new_user: rejestracja tworzy profil z nazwą z metadanych i e-mailem'
);
select is(
  (select count(*)::int from public.alerts
   where message = 'Nowa rejestracja: Rejestracja Testowa (rls-rejestracja@example.test) — wymaga przypisania roli'
     and type = 'warning' and not is_resolved),
  1,
  'handle_new_user: rejestracja tworzy nierozwiązany alert dla administratora'
);
select is(
  (select count(*)::int from public.user_roles where user_id = '7e570000-0000-4000-8000-000000000050'),
  0,
  'handle_new_user: rejestracja nie nadaje roli (rolę nadaje administrator)'
);
select is(
  (select count(*)::int from public.profiles where user_id = '7e570000-0000-4000-8000-000000000050'),
  1,
  'handle_new_user: jeden profil na konto'
);

select * from finish();
rollback;
