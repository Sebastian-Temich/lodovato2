-- Partie i korekty mroźni w jednej operacji z numerem z bazy (issue #67, T16, N7; ADR-022, ADR-023,
-- ADR-024; karty W-34, W-35, W-36). Błędy: B-601 (numer partii z losowania), B-604 (inwentaryzacja z
-- kilkoma smakami bez partii), B-610 (waga korekty ilości), B-611 (partia i ruch albo ilość i korekta
-- bez transakcji). Nazwy asercji mają numer błędu albo kryterium.
--
-- Metody (wzór T-37 pg_temp.skutek_zamowienia, T-55 pg_temp.proba):
--   - pg_temp.wykonaj: wywołanie jako tożsamość, wynik 'ok:WARTOŚĆ' albo 'blad:SQLSTATE:komunikat';
--     skutki udanego wywołania zostają do końca transakcji testu (asercje skutków niżej);
--   - pg_temp.skutek: to samo wywołanie w podtransakcji wycofanej po pomiarze; wynik to rezultat
--     wywołania, liczba nowych wierszy we wszystkich tabelach operacji (production_batches,
--     inventory_moves, alerts) i to, czy zmieniły się istniejące wiersze partii i ruchów (odczyt
--     właściciela bazy, bez RLS). Opcjonalnie: rola konta usunięta z user_roles na czas próby (konto
--     bez aktualnej roli) i przygotowanie jako właściciel bazy (np. trigger wymuszający błąd ruchu).
--
-- Tożsamości (seed): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05, driver
-- …06, pos_leader …07, b2b_client …08, bez_roli …09; anon bez JWT użytkownika.
begin;
select plan(58);

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 7e570000-…-0000000007NN, smaki z prefiksem n7-.
-- ---------------------------------------------------------------------------------------------
insert into public.flavors (id, slug, name) values
  ('7e570000-0000-4000-8000-000000000701', 'n7-rejestracja', 'Smak N7 rejestracja'),
  ('7e570000-0000-4000-8000-000000000702', 'n7-ilosc', 'Smak N7 ilość'),
  ('7e570000-0000-4000-8000-000000000703', 'n7-inwentaryzacja-a', 'Smak N7 inwentaryzacja A'),
  ('7e570000-0000-4000-8000-000000000704', 'n7-inwentaryzacja-b', 'Smak N7 inwentaryzacja B'),
  ('7e570000-0000-4000-8000-000000000705', 'n7-korekty', 'Smak N7 korekty'),
  ('7e570000-0000-4000-8000-000000000706', 'n7-licznik', 'Smak N7 licznik'),
  ('7e570000-0000-4000-8000-000000000707', 'n7-odmowy', 'Smak N7 odmowy'),
  ('7e570000-0000-4000-8000-000000000708', 'n7-strefa', 'Smak N7 strefa');

-- Partie do zmiany ilości (zapis właściciela bazy, z ruchem production do Mroźni Centralnej):
-- 711: 3 szt. PEŁNA 12000 g; 712: bez wagi; 713: 3 szt., z czego 2 wydane z Mroźni; 714: bez ruchu
-- production; 715: 1 szt. 4000 g; 716: 5 szt. 20000 g (odmowy i magazyn).
insert into public.production_batches (id, batch_number, flavor_id, quantity) values
  ('7e570000-0000-4000-8000-000000000711', 'N7-TEST-0711', '7e570000-0000-4000-8000-000000000702', 3),
  ('7e570000-0000-4000-8000-000000000712', 'N7-TEST-0712', '7e570000-0000-4000-8000-000000000702', 3),
  ('7e570000-0000-4000-8000-000000000713', 'N7-TEST-0713', '7e570000-0000-4000-8000-000000000702', 3),
  ('7e570000-0000-4000-8000-000000000714', 'N7-TEST-0714', '7e570000-0000-4000-8000-000000000702', 3),
  ('7e570000-0000-4000-8000-000000000715', 'N7-TEST-0715', '7e570000-0000-4000-8000-000000000702', 1),
  ('7e570000-0000-4000-8000-000000000716', 'N7-TEST-0716', '7e570000-0000-4000-8000-000000000702', 5);
insert into public.inventory_moves (batch_id, to_location, quantity, type, batch_type, weight_net_total, created_by) values
  ('7e570000-0000-4000-8000-000000000711', '4e26573c-b007-4136-aea4-c2ba110dcda2', 3, 'production', 'full', 12000, 'a0000000-0000-4000-8000-000000000003'),
  ('7e570000-0000-4000-8000-000000000712', '4e26573c-b007-4136-aea4-c2ba110dcda2', 3, 'production', 'leftover', null, 'a0000000-0000-4000-8000-000000000003'),
  ('7e570000-0000-4000-8000-000000000713', '4e26573c-b007-4136-aea4-c2ba110dcda2', 3, 'production', 'full', 12000, 'a0000000-0000-4000-8000-000000000003'),
  ('7e570000-0000-4000-8000-000000000715', '4e26573c-b007-4136-aea4-c2ba110dcda2', 1, 'production', 'full', 4000, 'a0000000-0000-4000-8000-000000000003'),
  ('7e570000-0000-4000-8000-000000000716', '4e26573c-b007-4136-aea4-c2ba110dcda2', 5, 'production', 'full', 20000, 'a0000000-0000-4000-8000-000000000003');
insert into public.inventory_moves (batch_id, from_location, to_location, quantity, type, batch_type, created_by) values
  ('7e570000-0000-4000-8000-000000000713', '4e26573c-b007-4136-aea4-c2ba110dcda2', 'b0000000-0000-4000-8000-000000000005', 2, 'transfer', 'full', 'a0000000-0000-4000-8000-000000000004');

-- ---------------------------------------------------------------------------------------------
-- Pomocnicze
-- ---------------------------------------------------------------------------------------------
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

-- Tożsamość jak PostgREST: anon, service_role albo zalogowany użytkownik.
create function pg_temp.jako(_kto text) returns void language plpgsql as $$
begin
  if _kto = 'anon' then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    perform set_config('role', 'anon', true);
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

-- Wywołanie jako tożsamość; skutki udanego wywołania zostają.
create function pg_temp.wykonaj(_kto text, _sql text) returns text language plpgsql as $$
declare
  _rola text := current_user;
  _w text;
  _stan text;
  _komunikat text;
begin
  begin
    perform pg_temp.jako(_kto);
    execute _sql into _w;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    return 'ok:' || coalesce(_w, '<null>');
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Wiersze tabel operacji i odcisk istniejących wierszy partii i ruchów (właściciel bazy, bez RLS).
create function pg_temp.wiersze() returns bigint language sql as $$
  select (select count(*) from public.production_batches)
       + (select count(*) from public.inventory_moves)
       + (select count(*) from public.alerts)
$$;
create function pg_temp.odcisk() returns text language sql as $$
  select md5(coalesce((select string_agg(format('%s|%s|%s|%s', id, batch_number, quantity, status), ',' order by id)
                       from public.production_batches), '')
          || coalesce((select string_agg(format('%s|%s|%s', id, quantity, weight_net_total), ',' order by id)
                       from public.inventory_moves), ''))
$$;

-- Skutek wywołania jako tożsamość, wycofany po pomiarze: 'WYNIK | nowe wiersze: N | dane: bez zmian'.
-- WYNIK: 'ok', 'blad:SQLSTATE' (bez komunikatu) albo 'blad:SQLSTATE:komunikat' przy _komunikat.
create function pg_temp.skutek(_kto text, _sql text, _bez_roli boolean default false,
                               _przygotuj text default null, _komunikat boolean default false)
returns text language plpgsql as $$
declare
  _rola text := current_user;
  _przed bigint;
  _odcisk text;
  _w text;
  _stan text;
  _tekst text;
  _szczegoly text;
begin
  begin
    if _przygotuj is not null then
      execute _przygotuj;
    end if;
    if _bez_roli then
      delete from public.user_roles where user_id = pg_temp.uid(_kto);
    end if;
    _przed := pg_temp.wiersze();
    _odcisk := pg_temp.odcisk();
    begin
      perform pg_temp.jako(_kto);
      execute _sql;
      _w := 'ok';
    exception when others then
      get stacked diagnostics _stan = returned_sqlstate, _tekst = message_text;
      _w := 'blad:' || _stan || case when _komunikat then ':' || _tekst else '' end;
    end;
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    raise exception using errcode = 'PT001', message = 'skutek-koniec',
      detail = (pg_temp.wiersze() - _przed)::text || '|'
               || case when pg_temp.odcisk() = _odcisk then 'bez zmian' else 'zmienione' end;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _tekst = message_text, _szczegoly = pg_exception_detail;
    if _stan <> 'PT001' then
      return 'blad-proby:' || _stan || ':' || _tekst;
    end if;
  end;
  return _w || ' | nowe wiersze: ' || split_part(_szczegoly, '|', 1) || ' | dane: ' || split_part(_szczegoly, '|', 2);
end
$$;

-- Dzisiejszy dzień numeru partii (Europe/Warsaw) jako RRRRMMDD.
create function pg_temp.dzien() returns text language sql stable as $$
  select to_char((now() at time zone 'Europe/Warsaw')::date, 'YYYYMMDD')
$$;

-- Wywołania funkcji operacji z literałami (anon i konto bez roli nie czytają flavors).
create function pg_temp.rejestracja(_smak text, _ilosc int default 3, _typ text default 'full',
                                    _waga text default '12000', _notatka text default 'N7 notatka')
returns text language sql as $$
  select format($q$select (public.zarejestruj_partie(%L::uuid, %s, %L, %s, %L)).batch_number$q$,
                _smak, _ilosc, _typ, _waga, _notatka)
$$;
create function pg_temp.zmiana(_partia text, _ilosc int) returns text language sql as $$
  select format($q$select (public.zmien_ilosc_partii(%L::uuid, %s)).quantity::text$q$, _partia, _ilosc)
$$;

-- Trigger testowy wymuszający błąd ostatniego kroku rejestracji (ruch production z notatką
-- „N7 wymuszony błąd”); tworzony i usuwany razem z podtransakcją próby.
create function pg_temp.wymus_blad_ruchu() returns text language sql as $$
  select $q$
    create function public.n7_test_wymus_blad() returns trigger language plpgsql as $f$
    begin
      if NEW.notes = 'N7 wymuszony błąd' then
        raise exception 'N7: wymuszony błąd ruchu' using errcode = 'P0001';
      end if;
      return NEW;
    end $f$;
    create trigger n7_test_wymus_blad before insert on public.inventory_moves
      for each row execute function public.n7_test_wymus_blad();
  $q$
$$;

-- ---------------------------------------------------------------------------------------------
-- W-34: rejestracja partii (zarejestruj_partie, trigger nadaj_numer_partii)
-- ---------------------------------------------------------------------------------------------
-- W-34/K1, K3 (B-611, B-601): dwie rejestracje tego samego smaku przez produkcję.
select is(
  pg_temp.wykonaj('production_manager', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000701')),
  'ok:' || pg_temp.dzien() || '-n7-rejestracja-01',
  'W-34/K1 B-601: partia z numerem RRRRMMDD-slug-01 (dzień w Europe/Warsaw) z wyniku funkcji'
);
select is(
  pg_temp.wykonaj('production_manager', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000701', 2, 'leftover', '3500', '')),
  'ok:' || pg_temp.dzien() || '-n7-rejestracja-02',
  'W-34/K3 B-601: druga rejestracja tego samego smaku w tym samym dniu dostaje kolejny numer -02'
);
select is(
  (select array_agg(format('%s|%s|%s', b.batch_number, b.quantity, b.produced_by) order by b.batch_number)
     from public.production_batches b where b.flavor_id = '7e570000-0000-4000-8000-000000000701'),
  array[pg_temp.dzien() || '-n7-rejestracja-01|3|a0000000-0000-4000-8000-000000000003',
        pg_temp.dzien() || '-n7-rejestracja-02|2|a0000000-0000-4000-8000-000000000003'],
  'W-34/K1 B-611: dwie partie smaku z ilością i produced_by = wołający'
);
select is(
  (select array_agg(format('%s|%s|%s|%s|%s|%s|%s|%s', b.batch_number, m.type, m.quantity, coalesce(m.from_location::text, '-'),
            m.to_location, m.batch_type, coalesce(m.weight_net_total::text, '-'), coalesce(m.notes, '-'))
          order by b.batch_number)
     from public.production_batches b join public.inventory_moves m on m.batch_id = b.id
     where b.flavor_id = '7e570000-0000-4000-8000-000000000701'),
  array[pg_temp.dzien() || '-n7-rejestracja-01|production|3|-|4e26573c-b007-4136-aea4-c2ba110dcda2|full|12000|N7 notatka',
        pg_temp.dzien() || '-n7-rejestracja-02|production|2|-|4e26573c-b007-4136-aea4-c2ba110dcda2|leftover|3500|-'],
  'W-34/K1 B-611: każda partia ma dokładnie jeden ruch production do Mroźni Centralnej z typem, wagą i notatką'
);
select is(
  (select count(*)::int from public.inventory_moves m join public.production_batches b on b.id = m.batch_id
     where b.flavor_id = '7e570000-0000-4000-8000-000000000701' and m.created_by = 'a0000000-0000-4000-8000-000000000003'),
  2,
  'W-34/K1: ruchy production z created_by = wołający'
);
select is(
  pg_temp.wykonaj('admin', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000701', 1)),
  'ok:' || pg_temp.dzien() || '-n7-rejestracja-03',
  'W-34 R5: zarząd rejestruje partię jak dziś (numer -03)'
);

-- W-34/K2 (B-611): wymuszony błąd ruchu w podtransakcji: ani partii, ani ruchu.
select is(
  pg_temp.skutek('production_manager',
    pg_temp.rejestracja('7e570000-0000-4000-8000-000000000701', 3, 'full', '12000', 'N7 wymuszony błąd'),
    _przygotuj => pg_temp.wymus_blad_ruchu(), _komunikat => true),
  'blad:P0001:N7: wymuszony błąd ruchu | nowe wiersze: 0 | dane: bez zmian',
  'W-34/K2 B-611: błąd ruchu production wycofuje też partię (brak partii i ruchu)'
);
select is(
  pg_temp.skutek('production_manager', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000701', 0)),
  'blad:22023 | nowe wiersze: 0 | dane: bez zmian',
  'W-34: ilość 0 odrzucona przed zapisem'
);
select is(
  pg_temp.skutek('production_manager', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000701', 3, 'leftover', '0')),
  'blad:22023 | nowe wiersze: 0 | dane: bez zmian',
  'W-34: waga netto 0 odrzucona przed zapisem'
);

-- W-34/K6 (B-611): konto bez roli produkcji i zarządu, konto z rolą usuniętą w transakcji i anon.
select is(pg_temp.skutek('warehouse', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000707')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-34/K6 B-611: magazyn nie rejestruje partii (42501, bez wierszy)');
select is(pg_temp.skutek('logistics', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000707')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-34/K6 B-611: logistyka nie rejestruje partii (42501, bez wierszy)');
select is(pg_temp.skutek('driver', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000707')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-34/K6 B-611: kierowca nie rejestruje partii (42501, bez wierszy)');
select is(pg_temp.skutek('pos_leader', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000707')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-34/K6 B-611: lider punktu nie rejestruje partii (42501, bez wierszy)');
select is(pg_temp.skutek('b2b_client', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000707')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-34/K6 B-611: klient hurtowy nie rejestruje partii (42501, bez wierszy)');
select is(pg_temp.skutek('bez_roli', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000707')),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-34/K6 B-611: konto bez roli nie rejestruje partii (42501, bez wierszy)');
select is(pg_temp.skutek('production_manager', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000707'), _bez_roli => true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-34/K6 B-611: produkcja z rolą usuniętą w transakcji nie rejestruje partii (42501, bez wierszy)');
select is(pg_temp.skutek('anon', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000707'), _komunikat => true),
  'blad:42501:permission denied for function zarejestruj_partie | nowe wiersze: 0 | dane: bez zmian',
  'W-34/K6 B-611: anon bez EXECUTE zarejestruj_partie (42501, bez wierszy)');

-- ADR-023 pkt 2 (Z3): trigger nadaje numer każdemu zapisowi z API, także staremu ekranowi z LOD-…
-- i próbie podrobienia ADJ-…; zapis jako właściciel bazy i service_role zostaje bez zmian.
select is(
  pg_temp.wykonaj('production_manager', $q$insert into public.production_batches (flavor_id, quantity, batch_number, produced_by)
     values ('7e570000-0000-4000-8000-000000000706', 1, 'LOD-2026-1234', 'a0000000-0000-4000-8000-000000000003') returning batch_number$q$),
  'ok:' || pg_temp.dzien() || '-n7-licznik-01',
  'W-34 Z3 B-601: zapis starego ekranu z numerem LOD-… dostaje numer z licznika'
);
select is(
  pg_temp.wykonaj('production_manager', $q$insert into public.production_batches (flavor_id, quantity, batch_number, produced_by)
     values ('7e570000-0000-4000-8000-000000000706', 1, 'ADJ-20260101-n7-licznik-99', 'a0000000-0000-4000-8000-000000000003') returning batch_number$q$),
  'ok:' || pg_temp.dzien() || '-n7-licznik-02',
  'ADR-023 pkt 2: zapis z API z numerem ADJ-… dostaje numer z licznika bez przedrostka'
);
select is(
  pg_temp.wykonaj('service_role', $q$insert into public.production_batches (flavor_id, quantity, batch_number)
     values ('7e570000-0000-4000-8000-000000000706', 1, 'N7-SERWIS-0001') returning batch_number$q$),
  'ok:N7-SERWIS-0001',
  'ADR-023 pkt 2: zapis jako service_role zachowuje własny numer'
);
insert into public.production_batches (flavor_id, quantity, batch_number)
  values ('7e570000-0000-4000-8000-000000000706', 1, 'N7-POSTGRES-0001');
select is(
  (select count(*)::int from public.production_batches where batch_number = 'N7-POSTGRES-0001'),
  1,
  'ADR-023 pkt 2: zapis jako właściciel bazy (seed, migracje) zachowuje własny numer'
);
insert into public.production_batches (flavor_id, quantity, batch_number)
  values ('7e570000-0000-4000-8000-000000000706', 1, null);
select is(
  (select count(*)::int from public.production_batches
    where flavor_id = '7e570000-0000-4000-8000-000000000706' and batch_number = pg_temp.dzien() || '-n7-licznik-03'),
  1,
  'ADR-023 pkt 2: zapis właściciela bazy bez numeru dostaje kolejny numer z licznika (-03)'
);
select is(
  (select array_agg(batch_number order by batch_number) from public.production_batches
    where batch_number in ('LOD-2026-9001', 'LOD-2026-9002', 'LOD-2026-9007')),
  array['LOD-2026-9001', 'LOD-2026-9002', 'LOD-2026-9007'],
  'W-34 R4: istniejące numery partii z seeda bez zmian'
);

-- Dzień numeru według Europe/Warsaw niezależnie od strefy sesji (strefa UTC+14 i UTC-11).
set local timezone = 'Pacific/Kiritimati';
select is(
  pg_temp.wykonaj('production_manager', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000708', 1)),
  'ok:' || to_char((now() at time zone 'Europe/Warsaw')::date, 'YYYYMMDD') || '-n7-strefa-01',
  'W-34 R3: data numeru w czasie polskim przy strefie sesji UTC+14'
);
set local timezone = 'Pacific/Pago_Pago';
select is(
  pg_temp.wykonaj('production_manager', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000708', 1)),
  'ok:' || to_char((now() at time zone 'Europe/Warsaw')::date, 'YYYYMMDD') || '-n7-strefa-02',
  'W-34 R3: data numeru w czasie polskim przy strefie sesji UTC-11'
);
reset timezone;

-- Licznik: setna partia dnia ma trzy cyfry; numer po przerwie w ciągu bierze największy + 1.
insert into public.production_batches (flavor_id, quantity, batch_number) values
  ('7e570000-0000-4000-8000-000000000708', 1, pg_temp.dzien() || '-n7-strefa-99');
select is(
  pg_temp.wykonaj('production_manager', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000708', 1)),
  'ok:' || pg_temp.dzien() || '-n7-strefa-100',
  'W-34 R3: setna partia smaku w dniu ma numer trzycyfrowy (-100)'
);

-- ---------------------------------------------------------------------------------------------
-- W-35: zmiana ilości partii (zmien_ilosc_partii)
-- ---------------------------------------------------------------------------------------------
select is(
  pg_temp.wykonaj('production_manager', pg_temp.zmiana('7e570000-0000-4000-8000-000000000711', 2)),
  'ok:2',
  'W-35/K1 B-611: zmiana ilości 3 → 2 zwraca nową ilość'
);
select is(
  (select format('%s|%s|%s|%s|%s|%s|%s', b.quantity, m.quantity, m.from_location, coalesce(m.to_location::text, '-'),
            m.batch_type, m.weight_net_total::numeric(12, 2), m.notes)
     from public.production_batches b join public.inventory_moves m on m.batch_id = b.id and m.type = 'correction'
     where b.id = '7e570000-0000-4000-8000-000000000711' and m.notes = 'Korekta ilości partii: 3 → 2'),
  '2|1|4e26573c-b007-4136-aea4-c2ba110dcda2|-|full|-4000.00|Korekta ilości partii: 3 → 2',
  'W-35/K1 B-610: partia 3 szt./12000 g zmieniona na 2 daje korektę 1 szt. z Mroźni z wagą -4000 g'
);
select is(
  pg_temp.wykonaj('production_manager', pg_temp.zmiana('7e570000-0000-4000-8000-000000000715', 3)),
  'ok:3',
  'W-35 R3: zmiana ilości 1 → 3'
);
select is(
  (select format('%s|%s|%s|%s', m.quantity, coalesce(m.from_location::text, '-'), m.to_location, m.weight_net_total::numeric(12, 2))
     from public.inventory_moves m where m.batch_id = '7e570000-0000-4000-8000-000000000715' and m.type = 'correction'
       and m.notes = 'Korekta ilości partii: 1 → 3'),
  '2|-|4e26573c-b007-4136-aea4-c2ba110dcda2|8000.00',
  'W-35 R3 B-610: partia 1 szt./4000 g zmieniona na 3 daje korektę +2 szt. do Mroźni z wagą 8000 g'
);
select is(
  pg_temp.wykonaj('production_manager', pg_temp.zmiana('7e570000-0000-4000-8000-000000000712', 2)),
  'ok:2',
  'W-35/K2: zmiana ilości partii bez wagi'
);
select is(
  (select format('%s|%s|%s', m.quantity, m.batch_type, coalesce(m.weight_net_total::text, 'NULL'))
     from public.inventory_moves m where m.batch_id = '7e570000-0000-4000-8000-000000000712' and m.type = 'correction'),
  '1|leftover|NULL',
  'W-35/K2 B-610: partia bez wagi daje korektę z pustą wagą (nie -0), typ partii jak w ruchu production'
);
select is(
  pg_temp.skutek('production_manager', pg_temp.zmiana('7e570000-0000-4000-8000-000000000711', 2)),
  'ok | nowe wiersze: 0 | dane: bez zmian',
  'W-35 R2: ta sama ilość co dotąd: bez zapisu'
);

-- W-35 R3 (B-610, review iteracji 1): druga zmiana ilości tej samej partii liczy wagę ze sztuki ruchu
-- production (waga / ilość production), nie z bieżącej ilości partii po wcześniejszej korekcie.
select is(
  pg_temp.wykonaj('production_manager', pg_temp.zmiana('7e570000-0000-4000-8000-000000000711', 1)),
  'ok:1',
  'W-35 R3: druga zmiana ilości tej samej partii 2 → 1'
);
select is(
  (select format('%s|%s|%s', m.quantity, m.from_location, m.weight_net_total::numeric(12, 2))
     from public.inventory_moves m
     where m.batch_id = '7e570000-0000-4000-8000-000000000711' and m.type = 'correction'
       and m.notes = 'Korekta ilości partii: 2 → 1'),
  '1|4e26573c-b007-4136-aea4-c2ba110dcda2|-4000.00',
  'W-35 R3 B-610: partia 3 szt./12000 g po zmianach 3 → 2 → 1 daje drugą korektę 1 szt. z wagą -4000 g (nie -6000 g)'
);
select is(
  pg_temp.wykonaj('production_manager', pg_temp.zmiana('7e570000-0000-4000-8000-000000000715', 2)),
  'ok:2',
  'W-35 R3: druga zmiana ilości tej samej partii 3 → 2'
);
select is(
  (select format('%s|%s|%s', m.quantity, m.from_location, m.weight_net_total::numeric(12, 2))
     from public.inventory_moves m
     where m.batch_id = '7e570000-0000-4000-8000-000000000715' and m.type = 'correction'
       and m.notes = 'Korekta ilości partii: 3 → 2'),
  '1|4e26573c-b007-4136-aea4-c2ba110dcda2|-4000.00',
  'W-35 R3 B-610: partia 1 szt./4000 g po zmianach 1 → 3 → 2 daje drugą korektę 1 szt. z wagą -4000 g (nie -1333 g)'
);

-- W-35/K3 (B-611): partia 713 ma w Mroźni 1 szt. (2 z 3 wydane); zmiana 3 → 1 schodzi poniżej zera.
select is(
  pg_temp.skutek('production_manager', pg_temp.zmiana('7e570000-0000-4000-8000-000000000713', 1)),
  'blad:P0001 | nowe wiersze: 0 | dane: bez zmian',
  'W-35/K3 B-611: korekta odrzucona przez trigger stanu: ilość partii bez zmian i brak korekty'
);
select is(
  pg_temp.skutek('production_manager', pg_temp.zmiana('7e570000-0000-4000-8000-000000000714', 2), _komunikat => true),
  'blad:P0001:Brak ruchu produkcji dla partii | nowe wiersze: 0 | dane: bez zmian',
  'W-35 (przypadek brzegowy): partia bez ruchu production: błąd z komunikatem, ilość bez zmian'
);
select is(
  pg_temp.skutek('production_manager', pg_temp.zmiana('7e570000-0000-4000-8000-000000000716', 0)),
  'blad:22023 | nowe wiersze: 0 | dane: bez zmian',
  'W-35: ilość 0 odrzucona, dane bez zmian'
);

-- W-35/K6 (B-611): konto bez roli produkcji i zarządu (polityka UPDATE partii), konto z rolą usuniętą
-- w transakcji i anon. Magazyn ma dziś politykę UPDATE partii i INSERT ruchów, więc zmienia ilość jak
-- dziś (ADR-022 pkt 2, INVOKER: uprawnienia bez zmian).
select is(pg_temp.skutek('logistics', pg_temp.zmiana('7e570000-0000-4000-8000-000000000716', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-35/K6 B-611: logistyka nie zmienia ilości (42501, dane bez zmian)');
select is(pg_temp.skutek('driver', pg_temp.zmiana('7e570000-0000-4000-8000-000000000716', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-35/K6 B-611: kierowca nie zmienia ilości (42501, dane bez zmian)');
select is(pg_temp.skutek('pos_leader', pg_temp.zmiana('7e570000-0000-4000-8000-000000000716', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-35/K6 B-611: lider punktu nie zmienia ilości (42501, dane bez zmian)');
select is(pg_temp.skutek('b2b_client', pg_temp.zmiana('7e570000-0000-4000-8000-000000000716', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-35/K6 B-611: klient hurtowy nie zmienia ilości (42501, dane bez zmian)');
select is(pg_temp.skutek('bez_roli', pg_temp.zmiana('7e570000-0000-4000-8000-000000000716', 4)),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-35/K6 B-611: konto bez roli nie zmienia ilości (42501, dane bez zmian)');
select is(pg_temp.skutek('production_manager', pg_temp.zmiana('7e570000-0000-4000-8000-000000000716', 4), _bez_roli => true),
  'blad:42501 | nowe wiersze: 0 | dane: bez zmian', 'W-35/K6 B-611: produkcja z rolą usuniętą w transakcji nie zmienia ilości (42501, dane bez zmian)');
select is(pg_temp.skutek('anon', pg_temp.zmiana('7e570000-0000-4000-8000-000000000716', 4), _komunikat => true),
  'blad:42501:permission denied for function zmien_ilosc_partii | nowe wiersze: 0 | dane: bez zmian',
  'W-35/K6 B-611: anon bez EXECUTE zmien_ilosc_partii (42501, dane bez zmian)');
select is(pg_temp.skutek('warehouse', pg_temp.zmiana('7e570000-0000-4000-8000-000000000716', 4)),
  'ok | nowe wiersze: 1 | dane: zmienione', 'ADR-022 pkt 2: magazyn zmienia ilość jak dziś (polityka UPDATE partii)');

-- ---------------------------------------------------------------------------------------------
-- W-36: korekty i inwentaryzacja mroźni (adjust_freezer_stock, adjust_freezer_inventory_bulk)
-- ---------------------------------------------------------------------------------------------
-- W-36/K1 (B-604): inwentaryzacja zbiorcza z dwoma smakami bez partii.
select is(
  pg_temp.wykonaj('admin', $q$select (public.adjust_freezer_inventory_bulk(jsonb_build_array(
      jsonb_build_object('flavor_id', '7e570000-0000-4000-8000-000000000703', 'batch_type', 'full', 'new_qty', 5),
      jsonb_build_object('flavor_id', '7e570000-0000-4000-8000-000000000704', 'batch_type', 'full', 'new_qty', 3)),
      'N7 inwentaryzacja B-604', false) ->> 'applied')$q$),
  'ok:2',
  'W-36/K1 B-604: inwentaryzacja z dwoma smakami bez partii zapisuje obie korekty'
);
select is(
  (select array_agg(format('%s|%s|%s', b.batch_number, m.quantity, m.type) order by b.batch_number)
     from public.production_batches b join public.inventory_moves m on m.batch_id = b.id
     where b.flavor_id in ('7e570000-0000-4000-8000-000000000703', '7e570000-0000-4000-8000-000000000704')),
  array['ADJ-' || pg_temp.dzien() || '-n7-inwentaryzacja-a-01|5|correction',
        'ADJ-' || pg_temp.dzien() || '-n7-inwentaryzacja-b-01|3|correction'],
  'W-36/K1 B-604: partie techniczne obu smaków mają różne numery ADJ- z licznika (trigger ich nie nadpisuje)'
);

-- W-36/K2 (B-604): dwie pojedyncze korekty tego samego smaku bez aktywnej partii w jednej transakcji
-- (pierwsza partia techniczna zablokowana przed drugą korektą, więc druga zakłada nową).
select is(
  pg_temp.wykonaj('admin', $q$select (public.adjust_freezer_stock('7e570000-0000-4000-8000-000000000705', 'full', 'set', 4, 'N7 korekta 1') ->> 'diff')$q$),
  'ok:4',
  'W-36/K2: pierwsza korekta smaku bez partii'
);
update public.production_batches set status = 'blocked'
  where flavor_id = '7e570000-0000-4000-8000-000000000705';
select is(
  pg_temp.wykonaj('admin', $q$select (public.adjust_freezer_stock('7e570000-0000-4000-8000-000000000705', 'leftover', 'set', 2, 'N7 korekta 2') ->> 'diff')$q$),
  'ok:2',
  'W-36/K2 B-604: druga korekta tego samego smaku w tej samej transakcji zapisuje się'
);
select is(
  (select array_agg(b.batch_number order by b.batch_number) from public.production_batches b
    where b.flavor_id = '7e570000-0000-4000-8000-000000000705'),
  array['ADJ-' || pg_temp.dzien() || '-n7-korekty-01', 'ADJ-' || pg_temp.dzien() || '-n7-korekty-02'],
  'W-36/K2 B-604: dwie partie techniczne tego samego smaku w jednej transakcji mają różne numery -01, -02'
);

-- ADR-023 pkt 1: jeden licznik dla partii i partii technicznych (rejestracja po korekcie dostaje -03).
select is(
  pg_temp.wykonaj('production_manager', pg_temp.rejestracja('7e570000-0000-4000-8000-000000000705', 1)),
  'ok:' || pg_temp.dzien() || '-n7-korekty-03',
  'ADR-023 pkt 1 B-601: licznik wspólny dla partii i partii technicznych ADJ-'
);

-- W-36/K3: konto spoza zarządu i anon: odmowa jak po N4, bez nowych wierszy.
select is(
  pg_temp.skutek('production_manager', $q$select public.adjust_freezer_inventory_bulk(jsonb_build_array(
      jsonb_build_object('flavor_id', '7e570000-0000-4000-8000-000000000707', 'batch_type', 'full', 'new_qty', 5)), 'N7 odmowa', false)$q$,
    _komunikat => true),
  'blad:P0001:NOT_AUTHORIZED | nowe wiersze: 0 | dane: bez zmian',
  'W-36/K3: produkcja: inwentaryzacja odrzucona jak po N4 (NOT_AUTHORIZED, bez wierszy)'
);
select is(
  pg_temp.skutek('warehouse', $q$select public.adjust_freezer_stock('7e570000-0000-4000-8000-000000000707', 'full', 'set', 5, 'N7 odmowa')$q$,
    _komunikat => true),
  'blad:P0001:NOT_AUTHORIZED | nowe wiersze: 0 | dane: bez zmian',
  'W-36/K3: magazyn: korekta odrzucona jak po N4 (NOT_AUTHORIZED, bez wierszy)'
);
select is(
  pg_temp.skutek('admin', $q$select public.adjust_freezer_stock('7e570000-0000-4000-8000-000000000707', 'full', 'set', 5, 'N7 odmowa')$q$,
    _bez_roli => true, _komunikat => true),
  'blad:P0001:NOT_AUTHORIZED | nowe wiersze: 0 | dane: bez zmian',
  'W-36/K3: administrator z rolą usuniętą w transakcji: korekta odrzucona (NOT_AUTHORIZED, bez wierszy)'
);
select is(
  pg_temp.skutek('anon', $q$select public.adjust_freezer_stock('7e570000-0000-4000-8000-000000000707', 'full', 'set', 5, 'N7 odmowa')$q$,
    _komunikat => true),
  'blad:42501:permission denied for function adjust_freezer_stock | nowe wiersze: 0 | dane: bez zmian',
  'W-36/K3: anon bez EXECUTE adjust_freezer_stock (42501, bez wierszy)'
);

select * from finish();
rollback;
