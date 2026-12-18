-- Dostawy i potwierdzanie odbioru (issue #61, N6; ADR-019, ADR-020; karty W-28..W-30, W-33/K2).
--
-- CHECK stanów punktu trasy (B-405), strażnik potwierdzenia odbioru private.straz_potwierdzenia_odbioru
-- (kierowca punktu nie potwierdza za odbiorcę, odbiorca nie cofa; B-502), polityki N6 i strażnicy
-- zapotrzebowań i zamówień (odbiorca domyka tylko powiązane zapotrzebowanie albo zamówienie in_route →
-- delivered; B-503, B-505). Każda reguła ma test pozytywny i negatywny, w tym konto bez aktualnej roli
-- (rola usunięta z user_roles w podtransakcji próby). Nazwy asercji mają numer błędu albo kryterium.
--
-- Metody (wzór T-43, T-55):
--   - pg_temp.proba: wynik 'ok:N' (N wierszy) albo 'blad:SQLSTATE:komunikat'; odmowy sprawdzają
--     ^blad:42501: (strażnik) albo ^blad:23514: (CHECK), a zmiany zawsze są wycofane;
--   - pg_temp.po: ten sam zapis jako tożsamość (błąd połknięty), potem osobny odczyt wiersza jako
--     właściciel bazy albo jako inna tożsamość (kolumna kto_odczyt, np. lista odbiorcy po zapisie
--     kierowcy) w tej samej podtransakcji; wszystko wycofane. Asercja mechanizmu: 0 wierszy dla RLS,
--     błąd 42501 albo 23514 dla strażnika i CHECK, brak błędu i niezmienione potwierdzenie dla kierowcy.
--
-- Tożsamości (seed): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05 (kierowca
-- DP3 do Kawiarni, zamówienie e…07), driver …06 (DP1, DP2, DP4–DP8), pos_leader …07 (lider Rynku),
-- b2b_client …08 (lider Kawiarni, typ b2b_virtual), bez_roli …09.
--
-- Zarząd i magazyn nie mają polityki UPDATE delivery_points (macierz: komórka UPDATE delivery_points
-- {logistics, driver, pos_leader, b2b_client}). Regułę strażnika dla nich sprawdzają fikstury, w których
-- konto admin, ceo albo warehouse jest liderem punktu, a „jak dziś” dla punktu Rynku sprawdza asercja 0
-- wierszy.
--
-- N13 (issue #143, ADR-034 pkt 3 i 5; W-78/K2, K3): is_pos_leader_for_location sprawdza rolę pos_leader,
-- więc konta admin, ceo i warehouse-liderzy fikstur dostają w tej transakcji dodatkową rolę pos_leader
-- (ścieżka polityki odbiorcy bez zmian, strażnik ocenia je jak wcześniej). Dwa oczekiwania zmienione
-- celowo: kierownik z rolą usuniętą nie dochodzi do strażnika (RLS, 0 wierszy zamiast 42501; W-78/K2), a
-- magazyn nie zmienia zamówienia (stan bez zmian zamiast delivered; W-78/K3).
begin;

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 7e570000-…-0000000006NN, adresy @example.test.
-- ---------------------------------------------------------------------------------------------
-- Drugi klient hurtowy (zamówienie „cudzego klienta”).
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '7e570000-0000-4000-8000-000000000640', 'authenticated', 'authenticated',
        'rls-n6-klient-b@example.test', '{"provider":"email","providers":["email"]}', '{"name":"Fikstura N6"}', now(), now());
insert into public.user_roles (user_id, role) values ('7e570000-0000-4000-8000-000000000640', 'b2b_client');

-- Punkty, których liderem jest konto zarządu albo magazynu (reguła strażnika dla tych kont), i punkt
-- klienta starego typu b2b.
insert into public.pos_locations (id, name, address, type, leader_id) values
  ('7e570000-0000-4000-8000-000000000601', 'Fikstura N6 admin', 'ul. Testowa 61, 00-001 Testowo', 'pos', 'a0000000-0000-4000-8000-000000000001'),
  ('7e570000-0000-4000-8000-000000000602', 'Fikstura N6 ceo', 'ul. Testowa 62, 00-001 Testowo', 'pos', 'a0000000-0000-4000-8000-000000000002'),
  ('7e570000-0000-4000-8000-000000000603', 'Fikstura N6 magazyn', 'ul. Testowa 63, 00-001 Testowo', 'pos', 'a0000000-0000-4000-8000-000000000004'),
  ('7e570000-0000-4000-8000-000000000604', 'Fikstura N6 klient b2b', 'ul. Testowa 64, 00-001 Testowo', 'b2b', 'a0000000-0000-4000-8000-000000000008');
-- N13 (ADR-034 pkt 3): lider punktu jest kierownikiem tylko z rolą pos_leader; konta-liderzy fikstur
-- dostają ją obok swojej roli.
insert into public.user_roles (user_id, role) values
  ('a0000000-0000-4000-8000-000000000001', 'pos_leader'),
  ('a0000000-0000-4000-8000-000000000002', 'pos_leader'),
  ('a0000000-0000-4000-8000-000000000004', 'pos_leader');

-- Zapotrzebowania punktów (w drodze) i zamówienia klienta (w drodze).
insert into public.pos_requests (id, location_id, created_by, status, notes) values
  ('7e570000-0000-4000-8000-000000000635', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route', 'Fikstura N6 częściowa'),
  ('7e570000-0000-4000-8000-000000000637', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route', 'Fikstura N6 nieudana'),
  ('7e570000-0000-4000-8000-000000000638', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'in_route', 'Fikstura N6 cudzy punkt'),
  ('7e570000-0000-4000-8000-000000000641', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', 'in_route', 'Fikstura N6 niepowiązane');
insert into public.b2b_orders (id, client_id, status, notes) values
  ('7e570000-0000-4000-8000-000000000634', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'Fikstura N6 punkt b2b'),
  ('7e570000-0000-4000-8000-000000000636', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'Fikstura N6 częściowa'),
  ('7e570000-0000-4000-8000-000000000639', '7e570000-0000-4000-8000-000000000640', 'in_route', 'Fikstura N6 cudzy klient'),
  ('7e570000-0000-4000-8000-000000000642', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'Fikstura N6 niepowiązane'),
  ('7e570000-0000-4000-8000-000000000643', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'Fikstura N6 nieudana');

-- Zlecenia wydania z powiązaniem order_id.
insert into public.transfer_orders (id, recipient_type, recipient_id, recipient_name, created_by, order_id) values
  ('7e570000-0000-4000-8000-000000000624', 'b2b', '7e570000-0000-4000-8000-000000000604', 'Fikstura N6', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000634'),
  ('7e570000-0000-4000-8000-000000000625', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N6', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000635'),
  ('7e570000-0000-4000-8000-000000000626', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Fikstura N6', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000636'),
  ('7e570000-0000-4000-8000-000000000627', 'pos', 'b0000000-0000-4000-8000-000000000002', 'Fikstura N6', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000637'),
  ('7e570000-0000-4000-8000-000000000628', 'pos', 'b0000000-0000-4000-8000-000000000003', 'Fikstura N6', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000638'),
  ('7e570000-0000-4000-8000-000000000629', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Fikstura N6', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000639'),
  ('7e570000-0000-4000-8000-000000000630', 'b2b', 'b0000000-0000-4000-8000-000000000004', 'Fikstura N6', 'a0000000-0000-4000-8000-000000000005', '7e570000-0000-4000-8000-000000000643');

-- Punkty trasy kierowcy …06: potwierdzone do punktów zarządu i magazynu, dostarczone, częściowe i
-- nieudane powiązane z zapotrzebowaniami i zamówieniami wyżej.
insert into public.delivery_points (id, driver_id, location_id, transfer_order_id, name, address, status, delivered_at, recipient_confirmed, recipient_confirmed_at) values
  ('7e570000-0000-4000-8000-000000000611', 'a0000000-0000-4000-8000-000000000006', '7e570000-0000-4000-8000-000000000601', null, 'Fikstura N6', 'ul. Testowa 61, 00-001 Testowo', 'delivered', now() - interval '1 day', true, now() - interval '1 day'),
  ('7e570000-0000-4000-8000-000000000612', 'a0000000-0000-4000-8000-000000000006', '7e570000-0000-4000-8000-000000000602', null, 'Fikstura N6', 'ul. Testowa 62, 00-001 Testowo', 'delivered', now() - interval '1 day', true, now() - interval '1 day'),
  ('7e570000-0000-4000-8000-000000000613', 'a0000000-0000-4000-8000-000000000006', '7e570000-0000-4000-8000-000000000603', null, 'Fikstura N6', 'ul. Testowa 63, 00-001 Testowo', 'delivered', now() - interval '1 day', true, now() - interval '1 day'),
  ('7e570000-0000-4000-8000-000000000614', 'a0000000-0000-4000-8000-000000000006', '7e570000-0000-4000-8000-000000000604', '7e570000-0000-4000-8000-000000000624', 'Fikstura N6', 'ul. Testowa 64, 00-001 Testowo', 'delivered', now() - interval '1 hour', false, null),
  ('7e570000-0000-4000-8000-000000000615', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000625', 'Fikstura N6', 'ul. Testowa 2, 00-001 Testowo', 'partial', now() - interval '1 hour', false, null),
  ('7e570000-0000-4000-8000-000000000616', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000626', 'Fikstura N6', 'ul. Testowa 4, 00-001 Testowo', 'partial', now() - interval '1 hour', false, null),
  ('7e570000-0000-4000-8000-000000000617', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '7e570000-0000-4000-8000-000000000627', 'Fikstura N6', 'ul. Testowa 2, 00-001 Testowo', 'failed', null, false, null),
  ('7e570000-0000-4000-8000-000000000618', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000003', '7e570000-0000-4000-8000-000000000628', 'Fikstura N6', 'ul. Testowa 3, 00-001 Testowo', 'delivered', now() - interval '1 hour', false, null),
  ('7e570000-0000-4000-8000-000000000619', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000629', 'Fikstura N6', 'ul. Testowa 4, 00-001 Testowo', 'delivered', now() - interval '1 hour', false, null),
  ('7e570000-0000-4000-8000-000000000620', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '7e570000-0000-4000-8000-000000000630', 'Fikstura N6', 'ul. Testowa 4, 00-001 Testowo', 'failed', null, false, null);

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

-- Ustawia tożsamość jak PostgREST: service_role (rola Postgres service_role) albo zalogowany.
create function pg_temp.jako(_kto text) returns void language plpgsql as $$
begin
  if _kto = 'service_role' then
    perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
    perform set_config('role', 'service_role', true);
  else
    perform set_config('request.jwt.claims',
      json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
  end if;
end
$$;

-- Wynik: 'ok:N' (N wierszy; dla _select liczba wierszy zapytania) albo 'blad:SQLSTATE:komunikat'.
-- _bez_roli: rola konta usunięta z user_roles na czas próby (konto bez aktualnej roli).
create function pg_temp.proba(_kto text, _sql text, _select boolean default false, _bez_roli boolean default false)
returns text language plpgsql as $$
declare
  _n bigint;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    if _bez_roli then
      delete from public.user_roles where user_id = pg_temp.uid(_kto);
    end if;
    perform pg_temp.jako(_kto);
    if _select then
      execute format('select count(*) from (%s) q', _sql) into _n;
    else
      execute _sql;
      get diagnostics _n = row_count;
    end if;
    raise exception using errcode = 'PT001', message = 'proba-koniec', detail = _n::text;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return 'ok:' || _szczegoly;
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Zapis jako tożsamość (błąd połknięty), potem _odczyt jako właściciel bazy (albo jako _kto_odczyt) w
-- tej samej podtransakcji; wynik to wartość _odczyt. Wszystko wycofane.
create function pg_temp.po(_kto text, _sql text, _odczyt text, _bez_roli boolean default false, _kto_odczyt text default null)
returns text language plpgsql as $$
declare
  _rola text := current_user;
  _w text;
  _stan text;
  _szczegoly text;
begin
  begin
    if _bez_roli then
      delete from public.user_roles where user_id = pg_temp.uid(_kto);
    end if;
    begin
      perform pg_temp.jako(_kto);
      execute _sql;
      perform set_config('role', _rola, true);
      perform set_config('request.jwt.claims', '', true);
    exception when others then
      null;
    end;
    if _kto_odczyt is not null then
      perform pg_temp.jako(_kto_odczyt);
    end if;
    execute _odczyt into _w;
    raise exception using errcode = 'PT001', message = 'po-koniec', detail = coalesce(_w, '<null>');
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return _szczegoly;
    end if;
    return 'blad:' || _stan;
  end;
end
$$;

-- Skróty identyfikatorów w treści zapytań: {NAZWA}.
create temp table skroty (klucz text primary key, id uuid);
insert into skroty values
  ('RYNEK', 'b0000000-0000-4000-8000-000000000002'),
  ('PARK', 'b0000000-0000-4000-8000-000000000003'),
  ('KAWIARNIA', 'b0000000-0000-4000-8000-000000000004'),
  ('L_B2B', '7e570000-0000-4000-8000-000000000604'),
  ('DP1', '92000000-0000-4000-8000-000000000001'),
  ('DP2', '92000000-0000-4000-8000-000000000002'),
  ('DP3', '92000000-0000-4000-8000-000000000003'),
  ('DP5', '92000000-0000-4000-8000-000000000005'),
  ('DP6', '92000000-0000-4000-8000-000000000006'),
  ('DP7', '92000000-0000-4000-8000-000000000007'),
  ('DP8', '92000000-0000-4000-8000-000000000008'),
  ('DP_ADM', '7e570000-0000-4000-8000-000000000611'),
  ('DP_CEO', '7e570000-0000-4000-8000-000000000612'),
  ('DP_MAG', '7e570000-0000-4000-8000-000000000613'),
  ('DP_B2B', '7e570000-0000-4000-8000-000000000614'),
  ('R2', 'f0000000-0000-4000-8000-000000000002'),
  ('R4', 'f0000000-0000-4000-8000-000000000004'),
  ('R5', 'f0000000-0000-4000-8000-000000000005'),
  ('R_PART', '7e570000-0000-4000-8000-000000000635'),
  ('R_FAIL', '7e570000-0000-4000-8000-000000000637'),
  ('R_PARK', '7e570000-0000-4000-8000-000000000638'),
  ('R_NIEPOW', '7e570000-0000-4000-8000-000000000641'),
  ('E1', 'e0000000-0000-4000-8000-000000000001'),
  ('O4', 'e0000000-0000-4000-8000-000000000004'),
  ('O5', 'e0000000-0000-4000-8000-000000000005'),
  ('O8', 'e0000000-0000-4000-8000-000000000008'),
  ('O_B2B', '7e570000-0000-4000-8000-000000000634'),
  ('O_PART', '7e570000-0000-4000-8000-000000000636'),
  ('O_OBCY', '7e570000-0000-4000-8000-000000000639'),
  ('O_NIEPOW', '7e570000-0000-4000-8000-000000000642'),
  ('O_FAIL', '7e570000-0000-4000-8000-000000000643');

create function pg_temp.id(_klucz text) returns uuid language sql stable as $$
  select id from skroty where klucz = _klucz
$$;

create function pg_temp.z(_sql text) returns text language plpgsql stable as $$
declare
  s record;
begin
  if _sql is null then
    return null;
  end if;
  for s in select * from skroty order by length(klucz) desc loop
    _sql := replace(_sql, '{' || s.klucz || '}', s.id::text);
  end loop;
  return _sql;
end
$$;

-- Wiersze (odczyt właściciela): punkt trasy, zapotrzebowanie, zamówienie.
create function pg_temp.dost(_id uuid) returns text language sql as $$
  select concat_ws('|', status, recipient_confirmed::text, coalesce(recipient_confirmed_at::text, '-'),
                   coalesce(delivered_at::text, '-'), coalesce(signature_data, '-'))
  from public.delivery_points where id = _id
$$;
create function pg_temp.zap(_id uuid) returns text language sql as $$
  select concat_ws('|', status, coalesce(notes, '-'), location_id::text, coalesce(archived_at::text, '-'))
  from public.pos_requests where id = _id
$$;
create function pg_temp.zam(_id uuid) returns text language sql as $$
  select concat_ws('|', status, coalesce(notes, '-'), coalesce(delivery_date::text, '-'), client_id::text,
                   coalesce(archived_at::text, '-'))
  from public.b2b_orders where id = _id
$$;

-- ---------------------------------------------------------------------------------------------
-- Przypadki: rodzaj 'proba' (matches na wyniku pg_temp.proba), 'po' (is na odczycie po zapisie).
-- ---------------------------------------------------------------------------------------------
create temp table przypadki (
  lp serial, opis text, rodzaj text, kto text, zapytanie text, odczyt text,
  bez_roli boolean default false, oczekiwane text, kto_odczyt text
);

-- Filtr listy „Dostawy do potwierdzenia” (useIncomingDeliveries po N6, W-29 R2) dla punktu {L}.
create function pg_temp.na_liscie(_punkt text, _lokalizacja text) returns text language sql immutable as $$
  select format($f$select count(*)::text from public.delivery_points where id = '{%s}' and location_id = '{%s}'
    and status in ('delivered', 'partial') and recipient_confirmed = false and archived_at is null$f$, _punkt, _lokalizacja)
$$;

-- ---- W-28: stany punktu trasy (B-405) ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, bez_roli, oczekiwane) values
  -- N16, ADR-039 pkt 4 (issue #220): delivered i partial ustawia tylko potwierdzenie odbiorcy (straż
  -- statusu przystanku, 42501); failed zostaje dla kierowcy. Do N16: '^ok:1$' i 'partial' (B-405).
  ('N16 (ADR-039 pkt 4), W-28/K3: driver jako kierowca punktu nie zapisuje statusu partial (42501)', 'proba', 'driver',
   $q$update public.delivery_points set status = 'partial', delivered_at = now() where id = '{DP2}'$q$, null, false,
   '^blad:42501:Dostawę potwierdza odbiorca\.$'),
  ('N16 (ADR-039 pkt 4), W-28/K3: driver, status partial odrzucony, punkt pending', 'po', 'driver',
   $q$update public.delivery_points set status = 'partial', delivered_at = now() where id = '{DP2}'$q$,
   $q$select status from public.delivery_points where id = '{DP2}'$q$, false, 'pending'),
  ('B-405, W-28/K3: driver jako kierowca punktu zapisuje status failed (bez daty dostawy)', 'proba', 'driver',
   $q$update public.delivery_points set status = 'failed', delivered_at = null where id = '{DP2}'$q$, null, false, '^ok:1$'),
  ('B-405, W-28/K3: driver, status failed zapisany', 'po', 'driver',
   $q$update public.delivery_points set status = 'failed', delivered_at = null where id = '{DP2}'$q$,
   $q$select status from public.delivery_points where id = '{DP2}'$q$, false, 'failed'),
  ('N16 (ADR-039 pkt 4), W-28/K3: logistics jako kierowca punktu nie zapisuje statusu partial, punkt pending', 'po', 'logistics',
   $q$update public.delivery_points set status = 'partial', delivered_at = now() where id = '{DP3}'$q$,
   $q$select status from public.delivery_points where id = '{DP3}'$q$, false, 'pending'),
  ('B-405, W-28/K3: logistics jako kierowca punktu zapisuje status failed', 'po', 'logistics',
   $q$update public.delivery_points set status = 'failed', delivered_at = null where id = '{DP3}'$q$,
   $q$select status from public.delivery_points where id = '{DP3}'$q$, false, 'failed'),
  ('B-405, W-28/K3: status spoza czterech stanów to naruszenie CHECK (23514)', 'proba', 'driver',
   $q$update public.delivery_points set status = 'zgubiona' where id = '{DP2}'$q$, null, false,
   '^blad:23514:.*delivery_points_status_check'),
  ('B-405, W-28/K3: status spoza czterech stanów, wiersz bez zmian', 'po', 'driver',
   $q$update public.delivery_points set status = 'zgubiona' where id = '{DP2}'$q$,
   $q$select pg_temp.dost('{DP2}')$q$, false, pg_temp.dost('92000000-0000-4000-8000-000000000002')),
  ('B-405, W-28/K3: service_role też nie zapisze stanu spoza CHECK (23514)', 'proba', 'service_role',
   $q$update public.delivery_points set status = 'in_route' where id = '{DP2}'$q$, null, false, '^blad:23514:');

-- ---- W-29: kierowca nie potwierdza za odbiorcę (B-502), odbiorca nie cofa ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, bez_roli, oczekiwane, kto_odczyt) values
  -- K5: stara wersja ekranu kierowcy (wysyła recipient_confirmed=true i datę).
  -- N16, ADR-039 pkt 4, W-85 R5 (issue #220): kierowca i logistyk nie zapisują delivered ani partial
  -- (straż statusu przystanku, 42501), więc punkt zostaje pending i nie trafia na listę do potwierdzenia.
  -- Do N16: '^ok:1$', 'delivered|true|false|-', 'partial|true|false|-' i '1' na liście (B-502).
  ('N16 (ADR-039 pkt 4), W-29/K5: driver nie zapisuje delivered z recipient_confirmed=true (42501)', 'proba', 'driver',
   $q$update public.delivery_points set status = 'delivered', delivered_at = now(), recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP2}'$q$,
   null, false, '^blad:42501:Dostawę potwierdza odbiorca\.$', null),
  ('N16 (ADR-039 pkt 4), W-29/K5: driver, delivered odrzucone, punkt pending bez potwierdzenia', 'po', 'driver',
   $q$update public.delivery_points set status = 'delivered', delivered_at = now(), recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP2}'$q$,
   $q$select concat_ws('|', status, (delivered_at is not null)::text, recipient_confirmed::text, coalesce(recipient_confirmed_at::text, '-')) from public.delivery_points where id = '{DP2}'$q$,
   false, 'pending|false|false|-', null),
  ('N16 (ADR-039 pkt 4), W-29/K5: driver, partial z recipient_confirmed=true odrzucone, punkt pending', 'po', 'driver',
   $q$update public.delivery_points set status = 'partial', delivered_at = now(), recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP2}'$q$,
   $q$select concat_ws('|', status, (delivered_at is not null)::text, recipient_confirmed::text, coalesce(recipient_confirmed_at::text, '-')) from public.delivery_points where id = '{DP2}'$q$,
   false, 'pending|false|false|-', null),
  ('N16 (ADR-039 pkt 4), W-29/K5: po odmowie driver dostawy nie ma na liście „Dostawy do potwierdzenia” pos_leader', 'po', 'driver',
   $q$update public.delivery_points set status = 'delivered', delivered_at = now(), recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP2}'$q$,
   pg_temp.na_liscie('DP2', 'RYNEK'), false, '0', 'pos_leader'),
  ('N16 (ADR-039 pkt 4), W-29/K5: logistics jako kierowca nie zapisuje delivered z recipient_confirmed=true (42501)', 'proba', 'logistics',
   $q$update public.delivery_points set status = 'delivered', delivered_at = now(), recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP3}'$q$,
   null, false, '^blad:42501:Dostawę potwierdza odbiorca\.$', null),
  ('N16 (ADR-039 pkt 4), W-29/K5: logistics, delivered odrzucone, punkt pending bez potwierdzenia', 'po', 'logistics',
   $q$update public.delivery_points set status = 'delivered', delivered_at = now(), recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP3}'$q$,
   $q$select concat_ws('|', status, (delivered_at is not null)::text, recipient_confirmed::text, coalesce(recipient_confirmed_at::text, '-')) from public.delivery_points where id = '{DP3}'$q$,
   false, 'pending|false|false|-', null),
  ('N16 (ADR-039 pkt 4), W-29/K5: logistics, partial z recipient_confirmed=true odrzucone, punkt pending', 'po', 'logistics',
   $q$update public.delivery_points set status = 'partial', delivered_at = now(), recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP3}'$q$,
   $q$select concat_ws('|', status, (delivered_at is not null)::text, recipient_confirmed::text, coalesce(recipient_confirmed_at::text, '-')) from public.delivery_points where id = '{DP3}'$q$,
   false, 'pending|false|false|-', null),
  -- K3: dostawa z „Auto” (nowy ekran: bez potwierdzenia; stara wersja: z potwierdzeniem) na liście odbiorcy.
  -- N16: zwykły UPDATE odrzucony, więc dostawy nie ma na liście (do N16: '1').
  ('N16 (ADR-039 pkt 4), W-29/K3: logistics „Dostarczono w całości” wprost odrzucone → dostawy nie ma na liście b2b_client', 'po', 'logistics',
   $q$update public.delivery_points set status = 'delivered', delivered_at = now(), signature_data = null where id = '{DP3}'$q$,
   pg_temp.na_liscie('DP3', 'KAWIARNIA'), false, '0', 'b2b_client'),
  ('N16 (ADR-039 pkt 4), W-29/K3: logistics „Częściowa dostawa” wprost odrzucona → dostawy nie ma na liście b2b_client', 'po', 'logistics',
   $q$update public.delivery_points set status = 'partial', delivered_at = now(), signature_data = null, recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP3}'$q$,
   pg_temp.na_liscie('DP3', 'KAWIARNIA'), false, '0', 'b2b_client'),
  ('B-502, W-29/K3: logistics „Nie dostarczono” → dostawy nie ma na liście b2b_client', 'po', 'logistics',
   $q$update public.delivery_points set status = 'failed', delivered_at = null, recipient_confirmed = false, recipient_confirmed_at = null where id = '{DP3}'$q$,
   pg_temp.na_liscie('DP3', 'KAWIARNIA'), false, '0', 'b2b_client'),
  -- K5: zarząd jak dziś (bez polityki UPDATE punktu Rynku: 0 wierszy; jako lider punktu: zapis potwierdzenia przechodzi).
  ('W-29/K5: admin zapisuje potwierdzenie punktu Rynku jak dziś (brak polityki UPDATE, 0 wierszy)', 'proba', 'admin',
   $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP7}'$q$,
   null, false, '^ok:0$', null),
  ('W-29/K5: ceo zapisuje potwierdzenie punktu Rynku jak dziś (brak polityki UPDATE, 0 wierszy)', 'proba', 'ceo',
   $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP7}'$q$,
   null, false, '^ok:0$', null);

insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, bez_roli, oczekiwane) values
  -- K4: odbiorca potwierdza false → true.
  -- N16, ADR-039 pkt 4 (issue #220): recipient_confirmed zmienia tylko funkcja bazy (potwierdz_odbior,
  -- potwierdz_dostawe_odbiorcy; n7_dostawy.sql, n16_dostawa_odbiorcy.sql); zwykły UPDATE odbiorcy odrzuca
  -- straż i wiersz zostaje bez potwierdzenia. Do N16: 'true|true', 'true|true', 'true' (B-502).
  ('N16 (ADR-039 pkt 4), W-29/K4: pos_leader nie potwierdza odbioru zwykłym UPDATE (wiersz bez zmian)', 'po', 'pos_leader',
   $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP7}'$q$,
   $q$select recipient_confirmed::text || '|' || (recipient_confirmed_at is not null)::text from public.delivery_points where id = '{DP7}'$q$, false, 'false|false'),
  ('N16 (ADR-039 pkt 4), W-29/K4: b2b_client nie potwierdza odbioru punktu b2b_virtual zwykłym UPDATE', 'po', 'b2b_client',
   $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP8}'$q$,
   $q$select recipient_confirmed::text || '|' || (recipient_confirmed_at is not null)::text from public.delivery_points where id = '{DP8}'$q$, false, 'false|false'),
  ('N16 (ADR-039 pkt 4), W-29/K4: b2b_client nie potwierdza odbioru punktu starego typu b2b zwykłym UPDATE', 'po', 'b2b_client',
   $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP_B2B}'$q$,
   $q$select recipient_confirmed::text from public.delivery_points where id = '{DP_B2B}'$q$, false, 'false'),
  ('B-502, W-29/K4: pos_leader nie potwierdza dostawy do cudzej lokalizacji (0 wierszy jak dziś)', 'proba', 'pos_leader',
   $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = now() where id = '{DP8}'$q$, null, false, '^ok:0$'),
  -- K4: powtórne potwierdzenie true → true bez błędu, pierwsza data zostaje.
  ('W-29/K4: pos_leader powtórnie potwierdza (true → true) bez błędu', 'proba', 'pos_leader',
   $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = now() + interval '1 hour' where id = '{DP6}'$q$, null, false, '^ok:1$'),
  ('W-29/K4: pos_leader, powtórne potwierdzenie, pierwsza data potwierdzenia zostaje', 'po', 'pos_leader',
   $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = now() + interval '1 hour' where id = '{DP6}'$q$,
   $q$select pg_temp.dost('{DP6}')$q$, false, pg_temp.dost('92000000-0000-4000-8000-000000000006')),
  -- K4 negatywne: cofnięcie potwierdzenia (true → false) przez odbiorców, konto bez roli i magazyn.
  -- N16 (issue #220): straż statusu przystanku (trigger straz_n16_…) działa przed strażą N6, więc
  -- komunikat odmowy to „Dostawę potwierdza odbiorca.”; do N16: „Brak uprawnień do cofnięcia
  -- potwierdzenia odbioru” (cztery asercje niżej).
  ('B-502, W-29/K4: pos_leader nie cofa potwierdzenia odbioru (42501)', 'proba', 'pos_leader',
   $q$update public.delivery_points set recipient_confirmed = false, recipient_confirmed_at = null where id = '{DP6}'$q$, null, false,
   '^blad:42501:Dostawę potwierdza odbiorca\.$'),
  ('B-502, W-29/K4: pos_leader, cofnięcie potwierdzenia, wiersz bez zmian', 'po', 'pos_leader',
   $q$update public.delivery_points set recipient_confirmed = false, recipient_confirmed_at = null where id = '{DP6}'$q$,
   $q$select pg_temp.dost('{DP6}')$q$, false, pg_temp.dost('92000000-0000-4000-8000-000000000006')),
  ('B-502, W-29/K4: b2b_client nie cofa potwierdzenia odbioru (42501)', 'proba', 'b2b_client',
   $q$update public.delivery_points set recipient_confirmed = false where id = '{DP5}'$q$, null, false,
   '^blad:42501:Dostawę potwierdza odbiorca\.$'),
  ('B-502, W-29/K4: b2b_client, cofnięcie potwierdzenia, wiersz bez zmian', 'po', 'b2b_client',
   $q$update public.delivery_points set recipient_confirmed = false where id = '{DP5}'$q$,
   $q$select pg_temp.dost('{DP5}')$q$, false, pg_temp.dost('92000000-0000-4000-8000-000000000005')),
  -- N13 (W-78/K2): bez roli pos_leader polityka odbiorcy nie obejmuje wiersza (do N13: 42501 strażnika).
  ('W-29/K4, W-78/K2: pos_leader z rolą usuniętą nie cofa potwierdzenia (RLS, 0 wierszy)', 'proba', 'pos_leader',
   $q$update public.delivery_points set recipient_confirmed = false where id = '{DP6}'$q$, null, true,
   '^ok:0$'),
  ('W-29/K4: pos_leader z rolą usuniętą, cofnięcie, wiersz bez zmian', 'po', 'pos_leader',
   $q$update public.delivery_points set recipient_confirmed = false where id = '{DP6}'$q$,
   $q$select pg_temp.dost('{DP6}')$q$, true, pg_temp.dost('92000000-0000-4000-8000-000000000006')),
  ('W-29/K4: b2b_client z rolą usuniętą nie cofa potwierdzenia (42501)', 'proba', 'b2b_client',
   $q$update public.delivery_points set recipient_confirmed = false where id = '{DP5}'$q$, null, true,
   '^blad:42501:Dostawę potwierdza odbiorca\.$'),
  ('W-29/K4: warehouse (lider punktu fikstury) nie cofa potwierdzenia (42501)', 'proba', 'warehouse',
   $q$update public.delivery_points set recipient_confirmed = false where id = '{DP_MAG}'$q$, null, false,
   '^blad:42501:Dostawę potwierdza odbiorca\.$'),
  ('W-29/K4: warehouse, cofnięcie potwierdzenia, wiersz bez zmian', 'po', 'warehouse',
   $q$update public.delivery_points set recipient_confirmed = false where id = '{DP_MAG}'$q$,
   $q$select pg_temp.dost('{DP_MAG}')$q$, false, pg_temp.dost('7e570000-0000-4000-8000-000000000613')),
  -- K4: zarząd (punkt, którego jest liderem). N16, ADR-039 pkt 4 (issue #220): straż statusu przystanku
  -- nie ma wyjątku dla zarządu, więc cofnięcie potwierdzenia zwykłym UPDATE jest odrzucone i wiersz
  -- zostaje potwierdzony. Do N16: 'false|-' (zarząd cofał jak dziś).
  ('N16 (ADR-039 pkt 4), W-29/K4: admin nie cofa potwierdzenia odbioru zwykłym UPDATE (potwierdzenie zostaje)', 'po', 'admin',
   $q$update public.delivery_points set recipient_confirmed = false, recipient_confirmed_at = null where id = '{DP_ADM}'$q$,
   $q$select recipient_confirmed::text || '|' || (recipient_confirmed_at is not null)::text from public.delivery_points where id = '{DP_ADM}'$q$, false, 'true|true'),
  ('N16 (ADR-039 pkt 4), W-29/K4: ceo nie cofa potwierdzenia odbioru zwykłym UPDATE (potwierdzenie zostaje)', 'po', 'ceo',
   $q$update public.delivery_points set recipient_confirmed = false, recipient_confirmed_at = null where id = '{DP_CEO}'$q$,
   $q$select recipient_confirmed::text || '|' || (recipient_confirmed_at is not null)::text from public.delivery_points where id = '{DP_CEO}'$q$, false, 'true|true'),
  ('W-29/K5: admin zapisuje potwierdzenie z nową datą jak dziś (strażnik nie zmienia wartości)', 'po', 'admin',
   $q$update public.delivery_points set recipient_confirmed = true, recipient_confirmed_at = '2026-01-01 12:00:00+00' where id = '{DP_ADM}'$q$,
   $q$select recipient_confirmed::text || '|' || recipient_confirmed_at::text from public.delivery_points where id = '{DP_ADM}'$q$, false,
   'true|' || '2026-01-01 12:00:00+00'::timestamptz::text);

-- ---- W-30: odbiorca domyka powiązane zapotrzebowanie i zamówienie (B-503, B-505) ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, bez_roli, oczekiwane) values
  -- K1, K2 pozytywne.
  ('B-503, W-30/K1: pos_leader domyka zapotrzebowanie in_route powiązane z dostawą delivered', 'po', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R5}'$q$,
   $q$select status from public.pos_requests where id = '{R5}'$q$, false, 'delivered'),
  ('B-503, W-30/K1: pos_leader, zapis domknięcia zmienia 1 wiersz', 'proba', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R5}'$q$, null, false, '^ok:1$'),
  ('B-503, W-30/K1: pos_leader domyka zapotrzebowanie powiązane z dostawą partial', 'po', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R_PART}'$q$,
   $q$select status from public.pos_requests where id = '{R_PART}'$q$, false, 'delivered'),
  ('B-505, W-30/K2: b2b_client domyka zamówienie in_route powiązane z dostawą delivered (punkt b2b_virtual)', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O8}'$q$,
   $q$select status from public.b2b_orders where id = '{O8}'$q$, false, 'delivered'),
  ('B-505, W-30/K2: b2b_client, zapis domknięcia zmienia 1 wiersz', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O8}'$q$, null, false, '^ok:1$'),
  ('B-505, W-30/K2: b2b_client domyka zamówienie powiązane z dostawą partial', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O_PART}'$q$,
   $q$select status from public.b2b_orders where id = '{O_PART}'$q$, false, 'delivered'),
  ('B-505, W-30/K2: b2b_client domyka zamówienie powiązane z dostawą do punktu starego typu b2b', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O_B2B}'$q$,
   $q$select status from public.b2b_orders where id = '{O_B2B}'$q$, false, 'delivered'),
  -- R3: ten sam stan bez błędu.
  ('B-503, W-30 R3: pos_leader zapisuje ten sam stan delivered powiązanego zapotrzebowania bez błędu', 'proba', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R2}'$q$, null, false, '^ok:1$'),
  ('B-505, W-30 R3: b2b_client zapisuje ten sam stan delivered powiązanego zamówienia bez błędu', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O5}'$q$, null, false, '^ok:1$'),
  -- K3: wiersz powiązany (widoczny), inne przejście albo inna kolumna → 42501, wiersz bez zmian.
  ('B-503, W-30/K3: pos_leader nie zapisuje in_route → cancelled powiązanego zapotrzebowania (42501)', 'proba', 'pos_leader',
   $q$update public.pos_requests set status = 'cancelled' where id = '{R5}'$q$, null, false,
   '^blad:42501:Brak uprawnień do tej zmiany stanu zapotrzebowania$'),
  ('B-503, W-30/K3: pos_leader, in_route → cancelled, wiersz bez zmian', 'po', 'pos_leader',
   $q$update public.pos_requests set status = 'cancelled' where id = '{R5}'$q$,
   $q$select pg_temp.zap('{R5}')$q$, false, pg_temp.zap('f0000000-0000-4000-8000-000000000005')),
  ('B-503, W-30/K3: pos_leader nie cofa delivered → in_route powiązanego zapotrzebowania (42501)', 'proba', 'pos_leader',
   $q$update public.pos_requests set status = 'in_route' where id = '{R2}'$q$, null, false,
   '^blad:42501:Brak uprawnień do tej zmiany stanu zapotrzebowania$'),
  ('B-503, W-30/K3: pos_leader, delivered → in_route, wiersz bez zmian', 'po', 'pos_leader',
   $q$update public.pos_requests set status = 'in_route' where id = '{R2}'$q$,
   $q$select pg_temp.zap('{R2}')$q$, false, pg_temp.zap('f0000000-0000-4000-8000-000000000002')),
  ('B-503, W-30/K3: pos_leader nie zmienia uwag powiązanego zapotrzebowania (42501)', 'proba', 'pos_leader',
   $q$update public.pos_requests set notes = 'rls-n6' where id = '{R5}'$q$, null, false,
   '^blad:42501:Brak uprawnień do zmiany zapotrzebowania \(dozwolona tylko zmiana stanu\)$'),
  ('B-503, W-30/K3: pos_leader nie zmienia uwag razem z domknięciem (42501)', 'proba', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered', notes = 'rls-n6' where id = '{R5}'$q$, null, false,
   '^blad:42501:Brak uprawnień do zmiany zapotrzebowania \(dozwolona tylko zmiana stanu\)$'),
  ('B-503, W-30/K3: pos_leader, zmiana uwag, wiersz bez zmian', 'po', 'pos_leader',
   $q$update public.pos_requests set notes = 'rls-n6' where id = '{R5}'$q$,
   $q$select pg_temp.zap('{R5}')$q$, false, pg_temp.zap('f0000000-0000-4000-8000-000000000005')),
  ('B-505, W-30/K3: b2b_client nie zapisuje in_route → cancelled powiązanego zamówienia (42501)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'cancelled' where id = '{O8}'$q$, null, false,
   '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  ('B-505, W-30/K3: b2b_client, in_route → cancelled, wiersz bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'cancelled' where id = '{O8}'$q$,
   $q$select pg_temp.zam('{O8}')$q$, false, pg_temp.zam('e0000000-0000-4000-8000-000000000008')),
  ('B-505, W-30/K3: b2b_client nie cofa delivered → in_route powiązanego zamówienia (42501)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'in_route' where id = '{O5}'$q$, null, false,
   '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  ('B-505, W-30/K3: b2b_client, delivered → in_route, wiersz bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'in_route' where id = '{O5}'$q$,
   $q$select pg_temp.zam('{O5}')$q$, false, pg_temp.zam('e0000000-0000-4000-8000-000000000005')),
  ('B-505, W-30/K3: b2b_client nie zmienia uwag powiązanego zamówienia (42501)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set notes = 'rls-n6' where id = '{O8}'$q$, null, false,
   '^blad:42501:Brak uprawnień do zmiany zamówienia \(dozwolona tylko zmiana stanu\)$'),
  ('B-505, W-30/K3: b2b_client, zmiana uwag, wiersz bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set notes = 'rls-n6' where id = '{O8}'$q$,
   $q$select pg_temp.zam('{O8}')$q$, false, pg_temp.zam('e0000000-0000-4000-8000-000000000008')),
  -- K4: wiersz niewidoczny (RLS) → 0 wierszy bez błędu, dane bez zmian.
  ('B-503, W-30/K4: pos_leader nie domyka zapotrzebowania niepowiązanego z dostawą (0 wierszy)', 'proba', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R_NIEPOW}'$q$, null, false, '^ok:0$'),
  ('B-503, W-30/K4: pos_leader, zapotrzebowanie niepowiązane, dane bez zmian', 'po', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R_NIEPOW}'$q$,
   $q$select pg_temp.zap('{R_NIEPOW}')$q$, false, pg_temp.zap('7e570000-0000-4000-8000-000000000641')),
  ('B-503, W-30/K4: pos_leader nie domyka zapotrzebowania z dostawą pending (0 wierszy)', 'proba', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R4}'$q$, null, false, '^ok:0$'),
  ('B-503, W-30/K4: pos_leader, dostawa pending, dane bez zmian', 'po', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R4}'$q$,
   $q$select pg_temp.zap('{R4}')$q$, false, pg_temp.zap('f0000000-0000-4000-8000-000000000004')),
  ('B-503, W-30/K4: pos_leader nie domyka zapotrzebowania z dostawą failed (0 wierszy)', 'proba', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R_FAIL}'$q$, null, false, '^ok:0$'),
  ('B-503, W-30/K4: pos_leader, dostawa failed, dane bez zmian', 'po', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R_FAIL}'$q$,
   $q$select pg_temp.zap('{R_FAIL}')$q$, false, pg_temp.zap('7e570000-0000-4000-8000-000000000637')),
  ('B-503, W-30/K4: pos_leader nie domyka zapotrzebowania cudzego punktu z dostawą delivered (0 wierszy)', 'proba', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R_PARK}'$q$, null, false, '^ok:0$'),
  ('B-503, W-30/K4: pos_leader, cudzy punkt, dane bez zmian', 'po', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R_PARK}'$q$,
   $q$select pg_temp.zap('{R_PARK}')$q$, false, pg_temp.zap('7e570000-0000-4000-8000-000000000638')),
  ('B-503, W-30/K4: pos_leader z rolą usuniętą nie domyka powiązanego zapotrzebowania (0 wierszy)', 'proba', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R5}'$q$, null, true, '^ok:0$'),
  ('B-503, W-30/K4: pos_leader z rolą usuniętą, dane bez zmian', 'po', 'pos_leader',
   $q$update public.pos_requests set status = 'delivered' where id = '{R5}'$q$,
   $q$select pg_temp.zap('{R5}')$q$, true, pg_temp.zap('f0000000-0000-4000-8000-000000000005')),
  ('B-505, W-30/K4: b2b_client nie domyka zamówienia niepowiązanego z dostawą (0 wierszy)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O_NIEPOW}'$q$, null, false, '^ok:0$'),
  ('B-505, W-30/K4: b2b_client, zamówienie niepowiązane, dane bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O_NIEPOW}'$q$,
   $q$select pg_temp.zam('{O_NIEPOW}')$q$, false, pg_temp.zam('7e570000-0000-4000-8000-000000000642')),
  ('B-505, W-30/K4: b2b_client nie domyka zamówienia z dostawą pending (0 wierszy)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O4}'$q$, null, false, '^ok:0$'),
  ('B-505, W-30/K4: b2b_client, dostawa pending, dane bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O4}'$q$,
   $q$select pg_temp.zam('{O4}')$q$, false, pg_temp.zam('e0000000-0000-4000-8000-000000000004')),
  ('B-505, W-30/K4: b2b_client nie domyka zamówienia z dostawą failed (0 wierszy)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O_FAIL}'$q$, null, false, '^ok:0$'),
  ('B-505, W-30/K4, W-41/K7: b2b_client, dostawa failed, dane bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O_FAIL}'$q$,
   $q$select pg_temp.zam('{O_FAIL}')$q$, false, pg_temp.zam('7e570000-0000-4000-8000-000000000643')),
  ('B-505, W-30/K4: b2b_client nie domyka zamówienia cudzego klienta z dostawą do swojego punktu (0 wierszy)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O_OBCY}'$q$, null, false, '^ok:0$'),
  ('B-505, W-30/K4: b2b_client, zamówienie cudzego klienta, dane bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O_OBCY}'$q$,
   $q$select pg_temp.zam('{O_OBCY}')$q$, false, pg_temp.zam('7e570000-0000-4000-8000-000000000639')),
  ('B-505, W-30/K4: b2b_client z rolą usuniętą nie domyka powiązanego zamówienia (0 wierszy)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O8}'$q$, null, true, '^ok:0$'),
  ('B-505, W-30/K4: b2b_client z rolą usuniętą, dane bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O8}'$q$,
   $q$select pg_temp.zam('{O8}')$q$, true, pg_temp.zam('e0000000-0000-4000-8000-000000000008')),
  -- K4, wyjątek z rejestru 2026-12-06 (ADR-020 pkt 5): złożone zamówienie klienta widoczne przez
  -- „Clients update submitted orders” → błąd strażnika N5, nie 0 wierszy.
  ('B-505, W-30/K4 (wyjątek ADR-020 pkt 5): b2b_client, złożone zamówienie, zapis delivered → 42501 strażnika', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{E1}'$q$, null, false,
   '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  ('B-505, W-30/K4 (wyjątek): b2b_client, złożone zamówienie, zapis delivered, wiersz bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{E1}'$q$,
   $q$select pg_temp.zam('{E1}')$q$, false, pg_temp.zam('e0000000-0000-4000-8000-000000000001')),
  ('B-505, W-30/K4 (wyjątek): b2b_client, złożone zamówienie, zmiana uwag → 42501 strażnika', 'proba', 'b2b_client',
   $q$update public.b2b_orders set notes = 'rls-n6' where id = '{E1}'$q$, null, false,
   '^blad:42501:Brak uprawnień do zmiany zamówienia \(dozwolona tylko zmiana stanu\)$'),
  ('B-505, W-30/K4 (wyjątek): b2b_client z rolą usuniętą, złożone zamówienie, zapis delivered → 42501 strażnika', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'delivered' where id = '{E1}'$q$, null, true,
   '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  ('W-30/K4 (W-26 jak po N5): b2b_client nadal anuluje własne złożone zamówienie', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'cancelled' where id = '{E1}'$q$,
   $q$select status from public.b2b_orders where id = '{E1}'$q$, false, 'cancelled');

-- ---- W-30/K5: pozostałe role jak po N5 ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, bez_roli, oczekiwane) values
  ('W-30/K5: admin zmienia zapotrzebowanie in_route → delivered jak dziś', 'po', 'admin',
   $q$update public.pos_requests set status = 'delivered' where id = '{R5}'$q$,
   $q$select status from public.pos_requests where id = '{R5}'$q$, false, 'delivered'),
  ('W-30/K5: ceo zmienia uwagi zapotrzebowania jak dziś', 'po', 'ceo',
   $q$update public.pos_requests set notes = 'rls-n6' where id = '{R5}'$q$,
   $q$select notes from public.pos_requests where id = '{R5}'$q$, false, 'rls-n6'),
  -- N16, ADR-039 pkt 4 (issue #220): logistyk nie ustawia delivered (dostawę potwierdza odbiorca);
  -- do N16: 'delivered'. Pozostałe zmiany stanu logistyka bez zmian (przypadek niżej).
  ('N16 (ADR-039 pkt 4), W-30/K5: logistics nie zmienia zapotrzebowania in_route → delivered (stan bez zmian)', 'po', 'logistics',
   $q$update public.pos_requests set status = 'delivered' where id = '{R4}'$q$,
   $q$select status from public.pos_requests where id = '{R4}'$q$, false, 'in_route'),
  ('W-30/K5: logistics zmienia stan zapotrzebowania dowolnie jak dziś (in_route → submitted)', 'po', 'logistics',
   $q$update public.pos_requests set status = 'submitted' where id = '{R5}'$q$,
   $q$select status from public.pos_requests where id = '{R5}'$q$, false, 'submitted'),
  -- N16 (issue #223, ADR-040 pkt 2–3): kierowca ma politykę UPDATE zapotrzebowań logistyki, więc jak
  -- logistyk dochodzi do straży, która odmawia delivered (do N16: 0 wierszy bez polityki).
  ('N16 (ADR-040 pkt 3), W-30/K5: driver nie ustawia delivered zapotrzebowania (straż 42501)', 'proba', 'driver',
   $q$update public.pos_requests set status = 'delivered' where id = '{R5}'$q$, null, false, '^blad:42501:Dostawę potwierdza odbiorca\.$'),
  ('W-30/K5: warehouse nie zmienia zapotrzebowań jak dziś (0 wierszy)', 'proba', 'warehouse',
   $q$update public.pos_requests set status = 'delivered' where id = '{R5}'$q$, null, false, '^ok:0$'),
  ('W-30/K5: konto bez roli nie zmienia zapotrzebowań (0 wierszy)', 'proba', 'bez_roli',
   $q$update public.pos_requests set status = 'delivered' where id = '{R5}'$q$, null, false, '^ok:0$'),
  ('W-30/K5: service_role zmienia zapotrzebowanie bez strażnika jak dziś', 'po', 'service_role',
   $q$update public.pos_requests set status = 'cancelled', notes = 'rls-n6' where id = '{R5}'$q$,
   $q$select status || '|' || notes from public.pos_requests where id = '{R5}'$q$, false, 'cancelled|rls-n6'),
  ('W-30/K5: admin zmienia zamówienie in_route → delivered jak po N5', 'po', 'admin',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O8}'$q$,
   $q$select status from public.b2b_orders where id = '{O8}'$q$, false, 'delivered'),
  -- N16, ADR-039 pkt 4 (issue #220): logistyk i kierowca nie zamykają zamówienia; do N16: 'delivered'.
  ('N16 (ADR-039 pkt 4), W-30/K5: logistics nie zmienia zamówienia in_route → delivered (stan bez zmian)', 'po', 'logistics',
   $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = '{O8}'$q$,
   $q$select status from public.b2b_orders where id = '{O8}'$q$, false, 'in_route'),
  ('N16 (ADR-039 pkt 4), W-30/K5: driver nie zmienia zamówienia z własnego punktu trasy in_route → delivered', 'po', 'driver',
   $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = '{O8}'$q$,
   $q$select status from public.b2b_orders where id = '{O8}'$q$, false, 'in_route'),
  -- N13 (ADR-034 pkt 5, W-78/K3): magazyn nie zmienia zamówień (do N13: delivered jak po N5).
  ('W-30/K5, W-78/K3: warehouse nie zmienia zamówienia (stan bez zmian)', 'po', 'warehouse',
   $q$update public.b2b_orders set status = 'delivered' where id = '{O8}'$q$,
   $q$select status from public.b2b_orders where id = '{O8}'$q$, false, 'in_route'),
  ('W-30/K5: service_role zmienia zamówienie bez strażnika jak po N5', 'po', 'service_role',
   $q$update public.b2b_orders set status = 'cancelled', notes = 'rls-n6' where id = '{O8}'$q$,
   $q$select status || '|' || notes from public.b2b_orders where id = '{O8}'$q$, false, 'cancelled|rls-n6');

-- Podstawienie skrótów identyfikatorów w treści zapytań i odczytów.
update przypadki set zapytanie = pg_temp.z(zapytanie), odczyt = pg_temp.z(odczyt);

create function pg_temp.sprawdz() returns setof text language plpgsql as $$
declare
  p record;
begin
  for p in select * from przypadki order by lp loop
    if p.rodzaj = 'proba' then
      return next matches(pg_temp.proba(p.kto, p.zapytanie, false, p.bez_roli), p.oczekiwane, p.opis);
    else
      return next is(pg_temp.po(p.kto, p.zapytanie, p.odczyt, p.bez_roli, p.kto_odczyt), p.oczekiwane, p.opis);
    end if;
  end loop;
end
$$;

select plan(7 + (select count(*)::int from przypadki));

select is(
  (select count(*)::int from przypadki where rodzaj not in ('proba', 'po') or zapytanie like '%{%}%' or odczyt like '%{%}%'),
  0,
  'każdy przypadek ma znany rodzaj i podstawione identyfikatory'
);

-- W-28/K3 (ADR-021 pkt 4): definicja CHECK stanów punktu trasy (katalog.sql nie utrwala ograniczeń).
select is(
  (select pg_get_constraintdef(c.oid) from pg_constraint c
   where c.conrelid = 'public.delivery_points'::regclass and c.conname = 'delivery_points_status_check'),
  $$CHECK ((status = ANY (ARRAY['pending'::text, 'delivered'::text, 'partial'::text, 'failed'::text])))$$,
  'B-405, W-28/K3: CHECK delivery_points_status_check dopuszcza dokładnie pending, delivered, partial, failed'
);
select is(
  (select count(*)::int from pg_constraint c
   where c.conrelid = 'public.delivery_points'::regclass and c.contype = 'c' and pg_get_constraintdef(c.oid) like '%status%'),
  1,
  'B-405, W-28/K3: jedno ograniczenie CHECK na kolumnie status punktu trasy'
);

select * from pg_temp.sprawdz();

-- W-28/K3: istniejące wiersze seeda spełniają CHECK (pending i delivered bez zmian).
select is(
  (select array_agg(distinct status order by status) from public.delivery_points where id::text like '92000000-%'),
  array['delivered', 'pending'],
  'W-28 R1: dotychczasowe punkty trasy seeda zachowują stany pending i delivered'
);

-- Komunikaty odmów strażników bez identyfikatorów i danych osobowych (ADR-019 pkt 2, ADR-020).
-- N16, ADR-039 pkt 4 (issue #220): zmianę potwierdzenia odbioru odrzuca wcześniej straż statusu
-- przystanku („Dostawę potwierdza odbiorca.”), więc komunikat N6 „Brak uprawnień do cofnięcia
-- potwierdzenia odbioru” nie pojawia się w przypadkach; filtr obejmuje też komunikat N16. Do N16: filtr
-- '^blad:42501:Brak%' i komunikat cofnięcia zamiast komunikatu N16.
select is(
  (select count(*)::int from przypadki
   where rodzaj = 'proba' and (oczekiwane like '^blad:42501:Brak%' or oczekiwane like '^blad:42501:Dostawę%')
     and pg_temp.proba(kto, zapytanie, false, bez_roli) ~ '[0-9a-f]{8}-|@'),
  0,
  'ADR-019, ADR-020, ADR-039: komunikaty odmów strażników bez identyfikatorów i adresów e-mail'
);
select is(
  (select array_agg(distinct pg_temp.proba(kto, zapytanie, false, bez_roli) order by pg_temp.proba(kto, zapytanie, false, bez_roli))
   from przypadki where rodzaj = 'proba' and (oczekiwane like '^blad:42501:Brak%' or oczekiwane like '^blad:42501:Dostawę%')),
  array['blad:42501:Brak uprawnień do tej zmiany stanu zamówienia',
        'blad:42501:Brak uprawnień do tej zmiany stanu zapotrzebowania',
        'blad:42501:Brak uprawnień do zmiany zamówienia (dozwolona tylko zmiana stanu)',
        'blad:42501:Brak uprawnień do zmiany zapotrzebowania (dozwolona tylko zmiana stanu)',
        'blad:42501:Dostawę potwierdza odbiorca.'],
  'ADR-019, ADR-020, ADR-039: odmowy N6 i N16 mają dokładnie pięć komunikatów strażników'
);

-- Indeks pod private.zamowienia_odbiorcy (review iteracji 1, sh-kat-baza pkt 7–8; plany w raporcie T-61).
select has_index(
  'public', 'delivery_points', 'idx_delivery_points_location_id', array['location_id'],
  'W-30 R1: delivery_points ma indeks po location_id (punkty trasy lokalizacji odbiorcy bez pełnego skanu)'
);

select * from finish();
rollback;
