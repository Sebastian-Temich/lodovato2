-- Triggery z analizy (issue #10, T3; analiza: „RPC i triggery”; ADR-003 pkt 2).
--
-- block_negative_stock / check_negative_stock (AFTER INSERT OR UPDATE na inventory_moves, funkcja
-- INVOKER bez search_path): stan liczy z wierszy widocznych dla zapisującego, więc rola bez SELECT
-- na inventory_moves (klient B2B, B-102) widzi sumę 0 i blokada nie działa (🟡).
-- handle_new_user (AFTER INSERT na auth.users, SECURITY DEFINER): tworzy profil i alert z imieniem i
-- e-mailem, nie nadaje roli. Funkcji triggerów nie da się wywołać wprost; dla anon i zalogowanego
-- bez roli sprawdzamy wywołanie wprost i zapis, który uruchamia trigger. Do N3 luka była oznaczona
-- jako oczekiwana porażka B-119 (docs/07-realizacja/T-10.md).
-- N3 (issue #43, ADR-011): check_negative_stock jest SECURITY DEFINER z pustym search_path i
-- pg_advisory_xact_lock per (partia, lokalizacja wydania). B-119 jako zwykłe asercje: blokada dla każdej z 7 ról
-- z zapisem ruchów, przy zerowej widoczności ruchów i asercje katalogu.
-- N13 (issue #143, ADR-034 pkt 4, W-78/K1): kierownik punktu zapisuje tylko ruchy z udziałem swojego
-- punktu, a RLS sprawdza ruch przed triggerem AFTER, więc jego sonda B-119 wydaje z Mroźni do jego
-- punktu (Rynek) zamiast na auto; cel asercji (blokada stanu dla kierownika) bez zmian.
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

-- N13 (W-78/K1): to samo wydanie do punktu kierownika …07 (Rynek), czyli ruch z udziałem jego punktu.
create function pg_temp.wydanie_ponad_stan_do_punktu() returns text language sql as $$
  select $q$insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, created_by)
    values ('d0000000-0000-4000-8000-000000000001', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000002', 9999, 'transfer', auth.uid())$q$
$$;

select plan(23);

-- check_negative_stock / block_negative_stock
-- N4 (issue #49, ADR-013 pkt 2, W-20): anon nie ma EXECUTE funkcji triggerów, więc wywołanie wprost
-- kończy się 42501 przed sprawdzeniem kontekstu triggera (do N4: 0A000).
select is(
  pg_temp.wartosc('anon', $q$select public.check_negative_stock()::text$q$),
  'blad:42501:permission denied for function check_negative_stock',
  'check_negative_stock: anon nie wywoła funkcji triggera wprost (bez EXECUTE, W-20)'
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
select is(
  pg_temp.wartosc('bez_roli', $q$select public.check_negative_stock()::text$q$),
  'blad:0A000:trigger functions can only be called as triggers',
  'B-119: check_negative_stock: zalogowany bez roli nie wywoła funkcji triggera wprost (W-10/K2)'
);

-- N3 (issue #43, ADR-011): każda z 7 ról z zapisem ruchów dostaje blokadę stanu (W-10/K1).
select ok(pg_temp.wartosc('admin', pg_temp.wydanie_ponad_stan()) like 'blad:P0001:Niewystarczający stan magazynowy%',
  'B-119: admin nie wydaje 9999 szt. LOD-2026-9001 z Mroźni (P0001)');
select ok(pg_temp.wartosc('ceo', pg_temp.wydanie_ponad_stan()) like 'blad:P0001:Niewystarczający stan magazynowy%',
  'B-119: ceo nie wydaje 9999 szt. LOD-2026-9001 z Mroźni (P0001)');
select ok(pg_temp.wartosc('production_manager', pg_temp.wydanie_ponad_stan()) like 'blad:P0001:Niewystarczający stan magazynowy%',
  'B-119: production_manager nie wydaje 9999 szt. LOD-2026-9001 z Mroźni (P0001)');
select ok(pg_temp.wartosc('warehouse', pg_temp.wydanie_ponad_stan()) like 'blad:P0001:Niewystarczający stan magazynowy%',
  'B-119: warehouse nie wydaje 9999 szt. LOD-2026-9001 z Mroźni (P0001)');
select ok(pg_temp.wartosc('logistics', pg_temp.wydanie_ponad_stan()) like 'blad:P0001:Niewystarczający stan magazynowy%',
  'B-119: logistics nie wydaje 9999 szt. LOD-2026-9001 z Mroźni (P0001)');
select ok(pg_temp.wartosc('driver', pg_temp.wydanie_ponad_stan()) like 'blad:P0001:Niewystarczający stan magazynowy%',
  'B-119: driver nie wydaje 9999 szt. LOD-2026-9001 z Mroźni (P0001)');
select ok(pg_temp.wartosc('pos_leader', pg_temp.wydanie_ponad_stan_do_punktu()) like 'blad:P0001:Niewystarczający stan magazynowy%',
  'B-119: pos_leader nie wydaje 9999 szt. LOD-2026-9001 z Mroźni do swojego punktu (P0001)');

-- Katalog (W-10/K2, ADR-011 pkt 1–2): SECURITY DEFINER, pusty search_path, blokada transakcyjna.
select is(
  (select array[p.prosecdef::text, coalesce(p.proconfig::text, '-')] from pg_proc p
   where p.oid = 'public.check_negative_stock()'::regprocedure),
  array['true', '{"search_path=\"\""}'],
  'B-119: check_negative_stock jest SECURITY DEFINER z pustym search_path'
);
select ok(
  (select p.prosrc like '%pg_advisory_xact_lock%' from pg_proc p where p.oid = 'public.check_negative_stock()'::regprocedure),
  'B-119: check_negative_stock ma pg_advisory_xact_lock w treści (serializacja wydań, B-609)'
);

-- handle_new_user
select is(
  pg_temp.wartosc('anon', $q$select public.handle_new_user()::text$q$),
  'blad:42501:permission denied for function handle_new_user',
  'handle_new_user: anon nie wywoła funkcji triggera wprost (bez EXECUTE, N4, W-20)'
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

-- B-119 (W-10/K1, ADR-011 pkt 4d): stan liczony niezależnie od widoczności. Restrykcyjna polityka
-- SELECT na czas transakcji testu odbiera authenticated odczyt wszystkich ruchów; przy SECURITY
-- INVOKER suma byłaby 0 i wydanie by przeszło. Polityka znika z wycofaniem transakcji (i drop niżej).
create policy "N3 test zerowa widocznosc" on public.inventory_moves
  as restrictive for select to authenticated using (false);
select is(
  pg_temp.wartosc('warehouse', $q$select count(*)::text from public.inventory_moves$q$),
  'ok:0',
  'B-119: przy restrykcyjnej polityce SELECT magazyn nie widzi żadnego ruchu'
);
select ok(
  pg_temp.wartosc('warehouse', pg_temp.wydanie_ponad_stan()) like 'blad:P0001:Niewystarczający stan magazynowy%',
  'B-119: block_negative_stock blokuje wydanie ponad stan przy zerowej widoczności inventory_moves'
);
drop policy "N3 test zerowa widocznosc" on public.inventory_moves;

select * from finish();
rollback;
