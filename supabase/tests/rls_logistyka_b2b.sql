-- Logistyka a zamówienia hurtowe (issue #55, N5; ADR-016, ADR-017; karty W-22..W-26, W-27/K2).
--
-- Polityki N5 logistyki i kierowcy (odczyt zamówień i pozycji, zmiana stanu, przypisanie trasy, alert
-- dojrzewania) i strażnik private.straz_zamowien_b2b (tylko stan, tylko do przodu; kierowca w drodze →
-- dostarczone dla zamówienia z własnego punktu trasy; klient tylko anuluje złożone zamówienie). Każda
-- reguła ma test pozytywny i negatywny, w tym konto bez aktualnej roli (rola usunięta z user_roles w
-- podtransakcji próby). Nazwy asercji mają numer błędu (B-341, B-402, B-403, B-404, B-406) albo
-- kryterium W-NN.
--
-- N13 (issue #143, ADR-034 pkt 5, W-78/K3, K4): magazyn nie zmienia zamówień. Przypadki W-23/K5 „jak
-- dziś” bez warehouse, nowe przypadki W-78/K3 (0 wierszy, wiersz bez zmian) i trzy asercje strażnika bez
-- wyjątku dla warehouse (konto magazynu z dodatkową rolą logistics podlega regułom logistyki).
--
-- Metody (wzór T-43, rls_luki.sql):
--   - pg_temp.proba: wynik 'ok:N' (N wierszy) albo 'blad:SQLSTATE:komunikat'; odmowy sprawdzają
--     ^blad:42501:, a zmiany zawsze są wycofane;
--   - pg_temp.po: ten sam zapis jako tożsamość (błąd połknięty), potem osobny odczyt wiersza jako
--     właściciel bazy w tej samej podtransakcji („wiersz bez zmian” albo „zmiana zapisana”), wycofane.
--
-- Tożsamości (seed): admin …01, ceo …02, production_manager …03, warehouse …04, logistics …05
-- (kierowca punktu 92…03 zamówienia e…07), driver …06 (punkty 92…01, 92…05, 92…08 zamówień e…04, e…05,
-- e…08), pos_leader …07, b2b_client …08 (klient wszystkich zamówień seeda), bez_roli …09.
begin;

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 7e570000-…, adresy @example.test.
-- ---------------------------------------------------------------------------------------------
-- Zamówienie spakowane (ready_for_dispatch) klienta B2B z aktywną rezerwacją.
insert into public.b2b_orders (id, client_id, status, notes) values
  ('7e570000-0000-4000-8000-0000000000a1', 'a0000000-0000-4000-8000-000000000008', 'ready_for_dispatch', 'Fikstura N5');
insert into public.b2b_reservations (order_id, flavor_id, quantity)
select '7e570000-0000-4000-8000-0000000000a1', id, 1 from public.flavors where slug = 'smietanka';
-- Zamówienie w drodze z aktywną rezerwacją (wstawione wprost, bez triggera; W-23 R8: zachowanie
-- triggera rezerwacji przy in_route → delivered jak dziś).
insert into public.b2b_orders (id, client_id, status, notes) values
  ('7e570000-0000-4000-8000-0000000000a3', 'a0000000-0000-4000-8000-000000000008', 'in_route', 'Fikstura N5');
insert into public.b2b_reservations (order_id, flavor_id, quantity)
select '7e570000-0000-4000-8000-0000000000a3', id, 1 from public.flavors where slug = 'smietanka';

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

-- Zapis jako tożsamość (błąd połknięty), potem _odczyt jako właściciel bazy w tej samej
-- podtransakcji; wynik to wartość _odczyt. Wszystko wycofane.
create function pg_temp.po(_kto text, _sql text, _odczyt text, _bez_roli boolean default false)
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

-- Wiersz zamówienia (odczyt właściciela): stan, uwagi, termin, klient, archiwum.
create function pg_temp.wiersz(_id uuid) returns text language sql as $$
  select concat_ws('|', status, coalesce(notes, '-'), coalesce(delivery_date::text, '-'), client_id::text,
                   coalesce(archived_at::text, '-'))
  from public.b2b_orders where id = _id
$$;

-- Stan zamówienia i liczba jego aktywnych rezerwacji (odczyt właściciela).
create function pg_temp.stan_rez(_id uuid) returns text language sql as $$
  select o.status || '|' || (select count(*) from public.b2b_reservations r where r.order_id = o.id and r.is_active)
  from public.b2b_orders o where o.id = _id
$$;

-- W-25/K1: logistyk wstawia alert jak ekran (warning, bez is_resolved), potem w tej samej transakcji
-- czyta alerty. Wynik 'ok:wstawione/widoczne'.
create function pg_temp.alert_i_odczyt() returns text language plpgsql as $$
declare
  _n bigint;
  _m bigint;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    perform pg_temp.jako('logistics');
    insert into public.alerts (type, location, message)
    values ('warning', 'Fikstura N5', 'Wydanie partii w fazie DOJRZEWANIA (<18h) — zamówienie 0001 (Śmietanka)');
    get diagnostics _n = row_count;
    select count(*) into _m from public.alerts;
    raise exception using errcode = 'PT001', message = 'proba-koniec', detail = _n || '/' || _m;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return 'ok:' || _szczegoly;
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- W-26/K1: anulowanie dawnego zamówienia `pending` (tylko w starej bazie: CHECK po migracjach Lovable nie
-- ma `pending`, więc fikstura zdejmuje CHECK na czas podtransakcji). Wynik 'stan|aktywne rezerwacje'.
create function pg_temp.anuluj_pending() returns text language plpgsql as $$
declare
  _rola text := current_user;
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    alter table public.b2b_orders drop constraint b2b_orders_status_check;
    insert into public.b2b_orders (id, client_id, status) values
      ('7e570000-0000-4000-8000-0000000000a2', 'a0000000-0000-4000-8000-000000000008', 'pending');
    insert into public.b2b_reservations (order_id, flavor_id, quantity)
    select '7e570000-0000-4000-8000-0000000000a2', id, 1 from public.flavors where slug = 'smietanka';
    perform pg_temp.jako('b2b_client');
    update public.b2b_orders set status = 'cancelled' where id = '7e570000-0000-4000-8000-0000000000a2';
    perform set_config('role', _rola, true);
    _w := pg_temp.stan_rez('7e570000-0000-4000-8000-0000000000a2');
    raise exception using errcode = 'PT001', message = 'proba-koniec', detail = _w;
  exception when others then
    get stacked diagnostics _stan = returned_sqlstate, _komunikat = message_text, _szczegoly = pg_exception_detail;
    if _stan = 'PT001' then
      return 'ok:' || _szczegoly;
    end if;
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- ---------------------------------------------------------------------------------------------
-- Przypadki: rodzaj 'proba' (matches na wyniku pg_temp.proba), 'odczyt' (is na liczbie wierszy
-- zapytania jako tożsamość), 'po' (is na odczycie właściciela po zapisie).
-- ---------------------------------------------------------------------------------------------
create temp table przypadki (
  lp serial, opis text, rodzaj text, kto text, zapytanie text, odczyt text,
  bez_roli boolean default false, oczekiwane text
);

-- Skróty identyfikatorów w treści zapytań: E1 złożone, E3 przyjęte, E4/E5/E8 punkty kierowcy …06,
-- E7 punkt logistyka …05, A1 spakowane (fikstura).
create function pg_temp.z(_sql text) returns text language sql immutable as $$
  select replace(replace(replace(replace(replace(replace(replace(_sql,
    'E1', 'e0000000-0000-4000-8000-000000000001'),
    'E3', 'e0000000-0000-4000-8000-000000000003'),
    'E4', 'e0000000-0000-4000-8000-000000000004'),
    'E5', 'e0000000-0000-4000-8000-000000000005'),
    'E7', 'e0000000-0000-4000-8000-000000000007'),
    'E8', 'e0000000-0000-4000-8000-000000000008'),
    'A1', '7e570000-0000-4000-8000-0000000000a1')
$$;

-- ---- W-22: odczyt zamówień i pozycji ----
insert into przypadki (opis, rodzaj, kto, zapytanie, bez_roli, oczekiwane) values
  ('B-402, W-22/K1: logistics widzi zamówienie złożone (submitted)', 'odczyt', 'logistics',
   $q$select 1 from public.b2b_orders where id = 'E1'$q$, false, 'ok:1'),
  ('B-402, W-22/K1: logistics widzi pozycje zamówienia złożonego', 'odczyt', 'logistics',
   $q$select 1 from public.b2b_order_items where order_id = 'E1'$q$, false, 'ok:1'),
  ('B-341, W-22/K1: logistics widzi wszystkie zamówienia (jak magazyn)', 'odczyt', 'logistics',
   $q$select 1 from public.b2b_orders$q$, false, 'ok:' || (select count(*) from public.b2b_orders)),
  ('B-341, W-22/K1: logistics widzi pozycje wszystkich zamówień', 'odczyt', 'logistics',
   $q$select 1 from public.b2b_order_items$q$, false, 'ok:' || (select count(*) from public.b2b_order_items)),
  ('W-22/K2: logistics z rolą usuniętą nie widzi zamówień (pusty wynik)', 'odczyt', 'logistics',
   $q$select 1 from public.b2b_orders$q$, true, 'ok:0'),
  ('W-22/K2: logistics z rolą usuniętą nie widzi pozycji zamówień (pusty wynik)', 'odczyt', 'logistics',
   $q$select 1 from public.b2b_order_items$q$, true, 'ok:0'),
  ('W-22/K3: production_manager nie widzi zamówień', 'odczyt', 'production_manager', $q$select 1 from public.b2b_orders$q$, false, 'ok:0'),
  ('W-22/K3: production_manager nie widzi pozycji zamówień', 'odczyt', 'production_manager', $q$select 1 from public.b2b_order_items$q$, false, 'ok:0'),
  ('W-22/K3: pos_leader nie widzi zamówień', 'odczyt', 'pos_leader', $q$select 1 from public.b2b_orders$q$, false, 'ok:0'),
  ('W-22/K3: pos_leader nie widzi pozycji zamówień', 'odczyt', 'pos_leader', $q$select 1 from public.b2b_order_items$q$, false, 'ok:0'),
  ('W-22/K3: konto bez roli nie widzi zamówień', 'odczyt', 'bez_roli', $q$select 1 from public.b2b_orders$q$, false, 'ok:0'),
  ('W-22/K3: konto bez roli nie widzi pozycji zamówień', 'odczyt', 'bez_roli', $q$select 1 from public.b2b_order_items$q$, false, 'ok:0'),
  ('W-22/K3: warehouse widzi wszystkie zamówienia jak przed zmianą', 'odczyt', 'warehouse',
   $q$select 1 from public.b2b_orders$q$, false, 'ok:' || (select count(*) from public.b2b_orders)),
  ('W-22/K3: admin widzi wszystkie zamówienia jak przed zmianą', 'odczyt', 'admin',
   $q$select 1 from public.b2b_orders$q$, false, 'ok:' || (select count(*) from public.b2b_orders)),
  ('W-22/K3: ceo widzi wszystkie zamówienia jak przed zmianą', 'odczyt', 'ceo',
   $q$select 1 from public.b2b_orders$q$, false, 'ok:' || (select count(*) from public.b2b_orders)),
  ('W-22/K3: b2b_client widzi tylko własne zamówienia jak przed zmianą', 'odczyt', 'b2b_client',
   $q$select 1 from public.b2b_orders$q$, false,
   'ok:' || (select count(*) from public.b2b_orders where client_id = 'a0000000-0000-4000-8000-000000000008')),
  ('W-22/K3, W-23/K4 (kierowca, ADR-016 pkt 2): driver widzi zamówienia powiązane z własnymi punktami trasy (e…04, e…05, e…08)', 'odczyt', 'driver',
   $q$select 1 from public.b2b_orders where id in ('E4', 'E5', 'E8')$q$, false, 'ok:3'),
  -- N16 (issue #223, ADR-040 pkt 2, W-86/K5): kierowca ma uprawnienia logistyka, więc widzi wszystkie
  -- zamówienia i pozycje jak logistics. Oczekiwania do N16: 'ok:0' w trzech przypadkach niżej.
  ('N16 (ADR-040 pkt 2), W-86/K5: driver widzi pozostałe zamówienia jak logistics', 'odczyt', 'driver',
   $q$select 1 from public.b2b_orders where id not in ('E4', 'E5', 'E8')$q$, false,
   'ok:' || (select count(*) from public.b2b_orders where id not in ('e0000000-0000-4000-8000-000000000004',
     'e0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000008'))),
  ('N16 (ADR-040 pkt 2), W-86/K5: driver widzi zamówienie z punktu innego kierowcy (e…07)', 'odczyt', 'driver',
   $q$select 1 from public.b2b_orders where id = 'E7'$q$, false, 'ok:1'),
  ('W-22/K3: driver z rolą usuniętą nie widzi zamówień z własnych punktów', 'odczyt', 'driver',
   $q$select 1 from public.b2b_orders$q$, true, 'ok:0'),
  ('N16 (ADR-040 pkt 2), W-86/K5: driver widzi pozycje zamówień jak logistics', 'odczyt', 'driver',
   $q$select 1 from public.b2b_order_items$q$, false, 'ok:' || (select count(*) from public.b2b_order_items));

-- ---- W-23: zmiana stanu przez logistykę i kierowcę ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, bez_roli, oczekiwane) values
  -- K1: każde przejście z R2.
  ('B-402, W-23/K1: logistics zapisuje submitted → accepted („Przyjmij zamówienie”)', 'po', 'logistics',
   $q$update public.b2b_orders set status = 'accepted', updated_at = now() where id = 'E1'$q$,
   $q$select status from public.b2b_orders where id = 'E1'$q$, false, 'accepted'),
  ('B-402, W-23/K1: logistics zapisuje accepted → ready_for_dispatch („Spakowane”)', 'po', 'logistics',
   $q$update public.b2b_orders set status = 'ready_for_dispatch', updated_at = now() where id = 'E3'$q$,
   $q$select status from public.b2b_orders where id = 'E3'$q$, false, 'ready_for_dispatch'),
  ('B-402, W-23/K1: logistics zapisuje accepted → in_route („Załaduj”), rezerwacje zwolnione', 'po', 'logistics',
   $q$update public.b2b_orders set status = 'in_route', updated_at = now() where id = 'E3'$q$,
   $q$select pg_temp.stan_rez('E3')$q$, false, 'in_route|0'),
  ('B-402, W-23/K1: logistics zapisuje ready_for_dispatch → in_route („Załaduj na auto”), rezerwacje zwolnione', 'po', 'logistics',
   $q$update public.b2b_orders set status = 'in_route', updated_at = now() where id = 'A1'$q$,
   $q$select pg_temp.stan_rez('A1')$q$, false, 'in_route|0'),
  -- N16, ADR-039 pkt 4 (issue #220): in_route → delivered tylko przez potwierdzenie odbiorcy, więc
  -- zwykły UPDATE logistyka odmawia straż i zamówienie zostaje w trasie. Oczekiwania do N16: 'delivered'
  -- i 'delivered|1' (B-406).
  ('N16 (ADR-039 pkt 4), W-23/K1: logistics nie zapisuje in_route → delivered (dostawę potwierdza odbiorca)', 'po', 'logistics',
   $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = 'E7'$q$,
   $q$select status from public.b2b_orders where id = 'E7'$q$, false, 'in_route'),
  -- R8 („jak dziś”): trigger zwalnia rezerwacje przy wejściu w in_route (przypadki wyżej), a przy
  -- in_route → delivered ich nie zmienia (przypadek admina niżej).
  ('N16 (ADR-039 pkt 4), W-23/K1 (R8): logistics nie zapisuje in_route → delivered, stan i rezerwacje bez zmian', 'po', 'logistics',
   $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = '7e570000-0000-4000-8000-0000000000a3'$q$,
   $q$select pg_temp.stan_rez('7e570000-0000-4000-8000-0000000000a3')$q$, false, 'in_route|1'),
  ('W-23/K1 (R8): admin zapisuje in_route → delivered, rezerwacje jak u logistyka', 'po', 'admin',
   $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = '7e570000-0000-4000-8000-0000000000a3'$q$,
   $q$select pg_temp.stan_rez('7e570000-0000-4000-8000-0000000000a3')$q$, false, 'delivered|1'),
  -- K3: logistyk bez aktualnej roli.
  ('W-23/K3: logistics z rolą usuniętą nie zmienia stanu (0 wierszy)', 'proba', 'logistics',
   $q$update public.b2b_orders set status = 'accepted', updated_at = now() where id = 'E1'$q$, null, true, '^ok:0$'),
  ('W-23/K3: logistics z rolą usuniętą, wiersz bez zmian', 'po', 'logistics',
   $q$update public.b2b_orders set status = 'accepted', updated_at = now() where id = 'E1'$q$,
   $q$select pg_temp.wiersz('E1')$q$, true, pg_temp.wiersz('e0000000-0000-4000-8000-000000000001')),
  -- K4: kierowca.
  -- N16, ADR-039 pkt 4, W-85 R5 (issue #220): kierowca nie zamyka zamówienia; do N16: 'delivered' (B-406).
  ('N16 (ADR-039 pkt 4), W-23/K4: driver nie zapisuje in_route → delivered zamówienia z własnego punktu trasy', 'po', 'driver',
   $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = 'E4'$q$,
   $q$select status from public.b2b_orders where id = 'E4'$q$, false, 'in_route'),
  -- N16 (issue #223, ADR-040 pkt 2–3): kierowca ma politykę UPDATE logistyki, więc jak logistyk dochodzi
  -- do straży, która odmawia in_route → delivered (do N16: '^ok:0$', 0 wierszy bez polityki).
  ('N16 (ADR-040 pkt 3), W-23/K4: driver nie zmienia zamówienia niepowiązanego z jego punktem (straż 42501)', 'proba', 'driver',
   $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = 'E7'$q$, null, false,
   '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  ('W-23/K4: driver, zamówienie niepowiązane, wiersz bez zmian', 'po', 'driver',
   $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = 'E7'$q$,
   $q$select pg_temp.wiersz('E7')$q$, false, pg_temp.wiersz('e0000000-0000-4000-8000-000000000007')),
  ('W-23/K4: driver nie cofa zamówienia z własnego punktu delivered → in_route (42501)', 'proba', 'driver',
   $q$update public.b2b_orders set status = 'in_route', updated_at = now() where id = 'E5'$q$, null, false,
   '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  ('W-23/K4: driver, cofnięcie stanu, wiersz bez zmian', 'po', 'driver',
   $q$update public.b2b_orders set status = 'in_route', updated_at = now() where id = 'E5'$q$,
   $q$select pg_temp.wiersz('E5')$q$, false, pg_temp.wiersz('e0000000-0000-4000-8000-000000000005')),
  ('W-23/K4: driver nie anuluje zamówienia z własnego punktu in_route → cancelled (42501)', 'proba', 'driver',
   $q$update public.b2b_orders set status = 'cancelled' where id = 'E4'$q$, null, false, '^blad:42501:'),
  ('W-23/K4: driver nie zmienia uwag zamówienia z własnego punktu (42501)', 'proba', 'driver',
   $q$update public.b2b_orders set notes = 'rls-n5' where id = 'E4'$q$, null, false,
   '^blad:42501:Brak uprawnień do zmiany zamówienia \(dozwolona tylko zmiana stanu\)$'),
  ('W-23/K4: driver, zmiana uwag, wiersz bez zmian', 'po', 'driver',
   $q$update public.b2b_orders set notes = 'rls-n5' where id = 'E4'$q$,
   $q$select pg_temp.wiersz('E4')$q$, false, pg_temp.wiersz('e0000000-0000-4000-8000-000000000004')),
  ('W-23/K4: driver z rolą usuniętą nie zmienia zamówienia z własnego punktu (0 wierszy)', 'proba', 'driver',
   $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = 'E4'$q$, null, true, '^ok:0$'),
  ('W-23/K4: driver z rolą usuniętą, wiersz bez zmian', 'po', 'driver',
   $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = 'E4'$q$,
   $q$select pg_temp.wiersz('E4')$q$, true, pg_temp.wiersz('e0000000-0000-4000-8000-000000000004')),
  -- K9: zapis tego samego stanu.
  ('W-23/K9: logistics zapisuje ten sam stan (in_route przy przypisaniu) bez błędu', 'proba', 'logistics',
   $q$update public.b2b_orders set status = 'in_route', updated_at = now() where id = 'E4'$q$, null, false, '^ok:1$'),
  ('W-23/K9: logistics, ten sam stan, stan bez zmian', 'po', 'logistics',
   $q$update public.b2b_orders set status = 'in_route', updated_at = now() where id = 'E4'$q$,
   $q$select status from public.b2b_orders where id = 'E4'$q$, false, 'in_route'),
  ('W-23/K9: logistics zapisuje ponownie accepted (podwójne „Przyjmij”) bez błędu', 'proba', 'logistics',
   $q$update public.b2b_orders set status = 'accepted', updated_at = now() where id = 'E3'$q$, null, false, '^ok:1$'),
  ('W-23/K9: driver zapisuje ten sam stan zamówienia z własnego punktu bez błędu', 'proba', 'driver',
   $q$update public.b2b_orders set status = 'in_route', updated_at = now() where id = 'E4'$q$, null, false, '^ok:1$');

-- K2: przejścia spoza R2 i zmiany innych kolumn przez logistykę: odmowa 42501 i wiersz bez zmian.
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select 'W-23/K2: logistics ' || p.opis || ' → odmowa 42501', 'proba', 'logistics', pg_temp.z(p.zapytanie), null, p.blad
from (values
  (1, 'accepted → submitted', $q$update public.b2b_orders set status = 'submitted', updated_at = now() where id = 'E3'$q$, '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  (2, 'submitted → cancelled', $q$update public.b2b_orders set status = 'cancelled', updated_at = now() where id = 'E1'$q$, '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  (3, 'submitted → rejected', $q$update public.b2b_orders set status = 'rejected', updated_at = now() where id = 'E1'$q$, '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  (4, 'delivered → in_route', $q$update public.b2b_orders set status = 'in_route', updated_at = now() where id = 'E5'$q$, '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  (5, 'submitted → delivered', $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = 'E1'$q$, '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  (6, 'zmiana notes', $q$update public.b2b_orders set notes = 'rls-n5' where id = 'E1'$q$, '^blad:42501:Brak uprawnień do zmiany zamówienia \(dozwolona tylko zmiana stanu\)$'),
  (7, 'zmiana delivery_date', $q$update public.b2b_orders set delivery_date = current_date + 30 where id = 'E1'$q$, '^blad:42501:Brak uprawnień do zmiany zamówienia \(dozwolona tylko zmiana stanu\)$'),
  (8, 'zmiana client_id', $q$update public.b2b_orders set client_id = 'a0000000-0000-4000-8000-000000000009' where id = 'E1'$q$, '^blad:42501:Brak uprawnień do zmiany zamówienia \(dozwolona tylko zmiana stanu\)$'),
  (9, 'przyjęcie ze zmianą uwag', $q$update public.b2b_orders set status = 'accepted', notes = 'rls-n5' where id = 'E1'$q$, '^blad:42501:')
) as p(lp, opis, zapytanie, blad)
order by p.lp;
-- Pola archiwum: pierwszy odpala się guard_archive_b2b_orders (BEFORE, alfabetycznie przed strażnikiem
-- N5) i odmawia jak dziś (ADR-017 pkt 3).
insert into przypadki (opis, rodzaj, kto, zapytanie, oczekiwane) values
  ('W-23/K2: logistics nie archiwizuje zamówienia (odmowa guard_archive_b2b_orders jak dziś)', 'proba', 'logistics',
   $q$update public.b2b_orders set archived_at = now() where id = 'E1'$q$, '^blad:P0001:Only admin/CEO can modify archive fields$');

insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select 'W-23/K2: logistics ' || p.opis || ', wiersz bez zmian', 'po', 'logistics', pg_temp.z(p.zapytanie),
       format('select pg_temp.wiersz(%L)', p.id), pg_temp.wiersz(p.id)
from (values
  (1, 'accepted → submitted', $q$update public.b2b_orders set status = 'submitted', updated_at = now() where id = 'E3'$q$, 'e0000000-0000-4000-8000-000000000003'::uuid),
  (2, 'submitted → cancelled', $q$update public.b2b_orders set status = 'cancelled', updated_at = now() where id = 'E1'$q$, 'e0000000-0000-4000-8000-000000000001'::uuid),
  (3, 'submitted → rejected', $q$update public.b2b_orders set status = 'rejected', updated_at = now() where id = 'E1'$q$, 'e0000000-0000-4000-8000-000000000001'::uuid),
  (4, 'delivered → in_route', $q$update public.b2b_orders set status = 'in_route', updated_at = now() where id = 'E5'$q$, 'e0000000-0000-4000-8000-000000000005'::uuid),
  (5, 'submitted → delivered', $q$update public.b2b_orders set status = 'delivered', updated_at = now() where id = 'E1'$q$, 'e0000000-0000-4000-8000-000000000001'::uuid),
  (6, 'zmiana notes', $q$update public.b2b_orders set notes = 'rls-n5' where id = 'E1'$q$, 'e0000000-0000-4000-8000-000000000001'::uuid),
  (7, 'zmiana delivery_date', $q$update public.b2b_orders set delivery_date = current_date + 30 where id = 'E1'$q$, 'e0000000-0000-4000-8000-000000000001'::uuid),
  (8, 'zmiana client_id', $q$update public.b2b_orders set client_id = 'a0000000-0000-4000-8000-000000000009' where id = 'E1'$q$, 'e0000000-0000-4000-8000-000000000001'::uuid)
) as p(lp, opis, zapytanie, id)
order by p.lp;

-- K5: pozostałe role. Bez polityki UPDATE: 0 wierszy; zarząd i service_role: zapis jak dziś.
-- N13, ADR-034 pkt 5 (issue #143, W-78/K3): warehouse przechodzi z „jak dziś” do „0 wierszy” (polityka
-- „Warehouse can update order status” usunięta); do N13 warehouse był w trzech listach zapisu niżej.
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select 'W-23/K5: ' || k || ' nie zmienia stanu zamówienia (0 wierszy, jak dziś)', 'proba', k,
       pg_temp.z($q$update public.b2b_orders set status = 'accepted', updated_at = now() where id = 'E1'$q$), null, '^ok:0$'
from unnest(array['production_manager', 'pos_leader', 'bez_roli']) k;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select 'W-23/K5: ' || k || ' zmienia uwagi zamówienia jak dziś', 'po', k,
       pg_temp.z($q$update public.b2b_orders set notes = 'rls-n5' where id = 'E1'$q$),
       pg_temp.z($q$select notes from public.b2b_orders where id = 'E1'$q$), 'rls-n5'
from unnest(array['admin', 'ceo', 'service_role']) k;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select 'W-23/K5: ' || k || ' anuluje zamówienie jak dziś (rezerwacje zwolnione)', 'po', k,
       pg_temp.z($q$update public.b2b_orders set status = 'cancelled' where id = 'E1'$q$),
       pg_temp.z($q$select pg_temp.stan_rez('E1')$q$), 'cancelled|0'
from unnest(array['admin', 'ceo', 'service_role']) k;
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane)
select 'W-23/K5: ' || k || ' cofa stan zamówienia jak dziś (delivered → in_route)', 'po', k,
       pg_temp.z($q$update public.b2b_orders set status = 'in_route' where id = 'E5'$q$),
       pg_temp.z($q$select status from public.b2b_orders where id = 'E5'$q$), 'in_route'
from unnest(array['admin', 'service_role']) k;
-- N13, W-78/K3: magazyn nie zmienia zamówień (0 wierszy, wiersz bez zmian).
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane) values
  ('W-78/K3: warehouse nie zmienia uwag zamówienia (0 wierszy)', 'proba', 'warehouse',
   pg_temp.z($q$update public.b2b_orders set notes = 'rls-n5' where id = 'E1'$q$), null, '^ok:0$'),
  ('W-78/K3: warehouse, zmiana uwag, wiersz bez zmian', 'po', 'warehouse',
   pg_temp.z($q$update public.b2b_orders set notes = 'rls-n5' where id = 'E1'$q$),
   pg_temp.z($q$select pg_temp.wiersz('E1')$q$), pg_temp.wiersz('e0000000-0000-4000-8000-000000000001')),
  ('W-78/K3: warehouse nie anuluje zamówienia, rezerwacje bez zmian', 'po', 'warehouse',
   pg_temp.z($q$update public.b2b_orders set status = 'cancelled' where id = 'E1'$q$),
   pg_temp.z($q$select pg_temp.stan_rez('E1')$q$), pg_temp.stan_rez('e0000000-0000-4000-8000-000000000001')),
  ('W-78/K3: warehouse nie cofa stanu zamówienia (delivered → in_route), stan bez zmian', 'po', 'warehouse',
   pg_temp.z($q$update public.b2b_orders set status = 'in_route' where id = 'E5'$q$),
   pg_temp.z($q$select status from public.b2b_orders where id = 'E5'$q$), 'delivered');

-- ---- W-24: przypisanie trasy ----
-- K1: zlecenie z created_by = auth.uid() i typem b2b albo pos.
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane) values
  ('B-404, W-24/K1: logistics zapisuje zlecenie b2b z created_by = auth.uid() i odczytuje je (insert … returning)', 'proba', 'logistics',
   $q$insert into public.transfer_orders (recipient_type, recipient_name, created_by, order_id) values ('b2b', 'rls-n5', auth.uid(), 'e0000000-0000-4000-8000-000000000003') returning id$q$, null, '^ok:1$'),
  ('B-404, W-24/K1: logistics zapisuje zlecenie pos z created_by = auth.uid()', 'proba', 'logistics',
   $q$insert into public.transfer_orders (recipient_type, recipient_name, created_by) values ('pos', 'rls-n5', auth.uid()) returning id$q$, null, '^ok:1$'),
  ('W-24/K1: logistics nie zapisuje zlecenia z cudzym created_by (42501)', 'proba', 'logistics',
   $q$insert into public.transfer_orders (recipient_type, recipient_name, created_by) values ('pos', 'rls-n5', 'a0000000-0000-4000-8000-000000000004')$q$, null, '^blad:42501:'),
  ('W-24/K1: logistics nie zapisuje zlecenia bez created_by (42501)', 'proba', 'logistics',
   $q$insert into public.transfer_orders (recipient_type, recipient_name) values ('pos', 'rls-n5')$q$, null, '^blad:42501:'),
  ('W-24/K1: logistics nie zapisuje zlecenia typu warehouse (42501)', 'proba', 'logistics',
   $q$insert into public.transfer_orders (recipient_type, recipient_name, created_by) values ('warehouse', 'rls-n5', auth.uid())$q$, null, '^blad:42501:'),
  ('W-24/K1: po odmowach zlecenie nie powstaje (cudzy created_by)', 'po', 'logistics',
   $q$insert into public.transfer_orders (recipient_type, recipient_name, created_by) values ('pos', 'rls-n5', 'a0000000-0000-4000-8000-000000000004')$q$,
   $q$select count(*)::text from public.transfer_orders where recipient_name = 'rls-n5'$q$, '0'),
  ('W-24/K1: zlecenie logistyka zapisane (odczyt właściciela)', 'po', 'logistics',
   $q$insert into public.transfer_orders (recipient_type, recipient_name, created_by) values ('pos', 'rls-n5', auth.uid())$q$,
   $q$select count(*)::text from public.transfer_orders where recipient_name = 'rls-n5' and created_by = 'a0000000-0000-4000-8000-000000000005'$q$, '1'),
  -- K2: punkt trasy we własnym zleceniu (91…01 założone przez …05) dla kierowcy z aktualną rolą.
  ('B-404, W-24/K2: logistics zapisuje punkt trasy kierowcy …06 we własnym zleceniu i odczytuje go (insert … returning *)', 'proba', 'logistics',
   $q$insert into public.delivery_points (driver_id, location_id, transfer_order_id, name, address, delivery_date) values ('a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000001', 'rls-n5', 'ul. Testowa 4, 00-001 Testowo', current_date) returning *$q$, null, '^ok:1$'),
  ('B-404, W-24/K2: logistics zapisuje punkt trasy, w którym sam jest kierowcą (rola logistics)', 'proba', 'logistics',
   $q$insert into public.delivery_points (driver_id, location_id, transfer_order_id, name, address) values (auth.uid(), 'b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000001', 'rls-n5', 'ul. Testowa 4, 00-001 Testowo') returning *$q$, null, '^ok:1$'),
  ('W-24/K2: logistics nie zapisuje punktu dla konta bez roli driver i logistics (pos_leader …07, 42501)', 'proba', 'logistics',
   $q$insert into public.delivery_points (driver_id, location_id, transfer_order_id, name, address) values ('a0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000001', 'rls-n5', 'ul. Testowa 4, 00-001 Testowo')$q$, null, '^blad:42501:'),
  ('W-24/K2: logistics nie zapisuje punktu dla konta bez roli (…09, 42501)', 'proba', 'logistics',
   $q$insert into public.delivery_points (driver_id, location_id, transfer_order_id, name, address) values ('a0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000001', 'rls-n5', 'ul. Testowa 4, 00-001 Testowo')$q$, null, '^blad:42501:'),
  ('W-24/K2: logistics nie zapisuje punktu bez kierowcy (42501)', 'proba', 'logistics',
   $q$insert into public.delivery_points (location_id, transfer_order_id, name, address) values ('b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000001', 'rls-n5', 'ul. Testowa 4, 00-001 Testowo')$q$, null, '^blad:42501:'),
  ('W-24/K2: po odmowie punkt dla konta bez roli kierowcy nie powstaje', 'po', 'logistics',
   $q$insert into public.delivery_points (driver_id, location_id, transfer_order_id, name, address) values ('a0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000001', 'rls-n5', 'ul. Testowa 4, 00-001 Testowo')$q$,
   $q$select count(*)::text from public.delivery_points where name = 'rls-n5'$q$, '0'),
  ('W-24/K2: logistics nie zapisuje punktu w cudzym zleceniu (91…06 magazynu, 42501)', 'proba', 'logistics',
   $q$insert into public.delivery_points (driver_id, location_id, transfer_order_id, name, address) values ('a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000006', 'rls-n5', 'ul. Testowa 2, 00-001 Testowo')$q$, null, '^blad:42501:'),
  ('W-24/K2: logistics nie zapisuje punktu bez zlecenia (42501)', 'proba', 'logistics',
   $q$insert into public.delivery_points (driver_id, location_id, name, address) values ('a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 'rls-n5', 'ul. Testowa 2, 00-001 Testowo')$q$, null, '^blad:42501:'),
  ('W-24/K2: logistics widzi wszystkie punkty tras (jak magazyn)', 'odczyt', 'logistics',
   $q$select 1 from public.delivery_points$q$, null, 'ok:' || (select count(*) from public.delivery_points)),
  -- K3: pozycje zlecenia i dostawy.
  ('B-404, W-24/K3: logistics dopisuje pozycję do własnego zlecenia (91…01)', 'proba', 'logistics',
   $q$insert into public.transfer_order_items (transfer_order_id, batch_id, flavor_name, quantity) select '91000000-0000-4000-8000-000000000001', id, 'rls-n5', 1 from public.production_batches where batch_number = 'LOD-2026-9002'$q$, null, '^ok:1$'),
  ('W-24/K3: logistics nie dopisuje pozycji do cudzego zlecenia (91…06 magazynu, 42501)', 'proba', 'logistics',
   $q$insert into public.transfer_order_items (transfer_order_id, batch_id, flavor_name, quantity) select '91000000-0000-4000-8000-000000000006', id, 'rls-n5', 1 from public.production_batches where batch_number = 'LOD-2026-9002'$q$, null, '^blad:42501:'),
  ('W-24/K3: po odmowie pozycja cudzego zlecenia nie powstaje', 'po', 'logistics',
   $q$insert into public.transfer_order_items (transfer_order_id, batch_id, flavor_name, quantity) select '91000000-0000-4000-8000-000000000006', id, 'rls-n5', 1 from public.production_batches where batch_number = 'LOD-2026-9002'$q$,
   $q$select count(*)::text from public.transfer_order_items where flavor_name = 'rls-n5'$q$, '0'),
  ('B-404, W-24/K3: logistics dopisuje pozycję dostawy do punktu własnego zlecenia (92…01)', 'proba', 'logistics',
   $q$insert into public.delivery_items (delivery_point_id, flavor_id, quantity) select '92000000-0000-4000-8000-000000000001', id, 1 from public.flavors where slug = 'smietanka'$q$, null, '^ok:1$'),
  ('W-24/K3: logistics nie dopisuje pozycji dostawy do punktu cudzego zlecenia (92…06, 42501)', 'proba', 'logistics',
   $q$insert into public.delivery_items (delivery_point_id, flavor_id, quantity) select '92000000-0000-4000-8000-000000000006', id, 1 from public.flavors where slug = 'smietanka'$q$, null, '^blad:42501:'),
  ('W-24/K3: logistics nie dopisuje pozycji dostawy do punktu bez zlecenia (92…04, 42501)', 'proba', 'logistics',
   $q$insert into public.delivery_items (delivery_point_id, flavor_id, quantity) select '92000000-0000-4000-8000-000000000004', id, 1 from public.flavors where slug = 'smietanka'$q$, null, '^blad:42501:'),
  ('W-24/K3: po odmowie pozycja dostawy cudzego punktu nie powstaje', 'po', 'logistics',
   $q$insert into public.delivery_items (delivery_point_id, flavor_id, quantity) select '92000000-0000-4000-8000-000000000006', id, 1 from public.flavors where slug = 'smietanka'$q$,
   $q$select count(*)::text from public.delivery_items where delivery_point_id = '92000000-0000-4000-8000-000000000006'$q$,
   (select count(*)::text from public.delivery_items where delivery_point_id = '92000000-0000-4000-8000-000000000006'));

-- K4: zapis przypisania przez inne tożsamości (4 tabele). Partia i smak jako literały wyliczone przed
-- zmianą roli: konto bez roli nie czyta production_batches ani flavors (N2), więc podzapytanie dałoby
-- 0 wierszy zamiast odmowy.
create temp table zapisy_trasy (lp int, tabela text, zapytanie text);
insert into zapisy_trasy values
  (1, 'transfer_orders', $q$insert into public.transfer_orders (recipient_type, recipient_name, created_by) values ('pos', 'rls-n5', auth.uid())$q$),
  (2, 'delivery_points', $q$insert into public.delivery_points (driver_id, location_id, transfer_order_id, name, address) values ('a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000001', 'rls-n5', 'ul. Testowa 4, 00-001 Testowo')$q$),
  (3, 'transfer_order_items', format($q$insert into public.transfer_order_items (transfer_order_id, batch_id, flavor_name, quantity) values ('91000000-0000-4000-8000-000000000001', %L, 'rls-n5', 1)$q$,
     (select id from public.production_batches where batch_number = 'LOD-2026-9002'))),
  (4, 'delivery_items', format($q$insert into public.delivery_items (delivery_point_id, flavor_id, quantity) values ('92000000-0000-4000-8000-000000000001', %L, 1)$q$,
     (select id from public.flavors where slug = 'smietanka')));
insert into przypadki (opis, rodzaj, kto, zapytanie, bez_roli, oczekiwane)
select format('W-24/K4: %s INSERT jako %s → odmowa 42501', z.tabela, k.opis), 'proba', k.kto, z.zapytanie, k.bez_roli, '^blad:42501:'
from zapisy_trasy z
cross join (values
  (1, 'logistics z rolą usuniętą', 'logistics', true),
  (2, 'driver', 'driver', false),
  (3, 'production_manager', 'production_manager', false),
  (4, 'pos_leader', 'pos_leader', false),
  (5, 'b2b_client', 'b2b_client', false),
  (6, 'konto bez roli', 'bez_roli', false)
) as k(lp, opis, kto, bez_roli)
-- N16 (issue #223, ADR-040 pkt 2): kierowca zakłada zlecenie jak logistyk (przypadek niżej); punkt, pozycje
-- zlecenia i pozycje dostawy do zlecenia 91…01 logistyka …05 zostają odmową (polityki N5: własne zlecenie).
where not (z.tabela = 'transfer_orders' and k.kto = 'driver')
order by z.lp, k.lp;
insert into przypadki (opis, rodzaj, kto, zapytanie, oczekiwane)
select 'N16 (ADR-040 pkt 2), W-86/K5: transfer_orders INSERT jako driver jak logistics (do N16: 42501)', 'proba', 'driver',
       z.zapytanie, '^ok:1$'
from zapisy_trasy z where z.tabela = 'transfer_orders';
insert into przypadki (opis, rodzaj, kto, zapytanie, oczekiwane)
select format('W-24/K4: %s INSERT jako %s jak dziś', z.tabela, k), 'proba', k, z.zapytanie, '^ok:1$'
from zapisy_trasy z cross join unnest(array['warehouse', 'admin', 'ceo']) k
order by z.lp, k;

-- K5: logistyka nie zmienia ani nie usuwa cudzych zleceń i punktów (brak polityk UPDATE i DELETE).
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane) values
  ('W-24/K5: logistics nie zmienia cudzego zlecenia (91…06, 0 wierszy)', 'po', 'logistics',
   $q$update public.transfer_orders set recipient_name = 'rls-n5' where id = '91000000-0000-4000-8000-000000000006'$q$,
   $q$select recipient_name from public.transfer_orders where id = '91000000-0000-4000-8000-000000000006'$q$, 'Punkt Testowy Rynek'),
  ('W-24/K5: logistics nie zmienia własnego zlecenia (91…01, brak UPDATE)', 'proba', 'logistics',
   $q$update public.transfer_orders set recipient_name = 'rls-n5' where id = '91000000-0000-4000-8000-000000000001'$q$, null, '^ok:0$'),
  ('W-24/K5: logistics nie usuwa cudzego zlecenia (91…06)', 'po', 'logistics',
   $q$delete from public.transfer_orders where id = '91000000-0000-4000-8000-000000000006'$q$,
   $q$select count(*)::text from public.transfer_orders where id = '91000000-0000-4000-8000-000000000006'$q$, '1'),
  ('W-24/K5: logistics nie zmienia cudzego punktu trasy (92…01 kierowcy …06, 0 wierszy)', 'po', 'logistics',
   $q$update public.delivery_points set name = 'rls-n5', driver_id = auth.uid() where id = '92000000-0000-4000-8000-000000000001'$q$,
   $q$select name || '|' || driver_id from public.delivery_points where id = '92000000-0000-4000-8000-000000000001'$q$,
   'Kawiarnia Testowa|a0000000-0000-4000-8000-000000000006'),
  ('W-24/K5: logistics nie usuwa cudzego punktu trasy (92…01)', 'po', 'logistics',
   $q$delete from public.delivery_points where id = '92000000-0000-4000-8000-000000000001'$q$,
   $q$select count(*)::text from public.delivery_points where id = '92000000-0000-4000-8000-000000000001'$q$, '1'),
  ('W-24/K5: logistics nie zmienia pozycji dostawy (brak UPDATE)', 'proba', 'logistics',
   $q$update public.delivery_items set quantity = 99 where delivery_point_id = '92000000-0000-4000-8000-000000000001'$q$, null, '^ok:0$'),
  ('W-24/K5: logistics nie usuwa pozycji zlecenia (brak DELETE)', 'proba', 'logistics',
   $q$delete from public.transfer_order_items where transfer_order_id = '91000000-0000-4000-8000-000000000001'$q$, null, '^ok:0$');

-- ---- W-25: alert dojrzewania ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, bez_roli, oczekiwane) values
  ('B-403, W-25/K1: logistics wstawia alert warning nierozwiązany (jak ekran)', 'proba', 'logistics',
   $q$insert into public.alerts (type, location, message) values ('warning', 'Fikstura N5', 'Wydanie partii w fazie DOJRZEWANIA (<18h) — zamówienie 0001 (Śmietanka)')$q$, null, false, '^ok:1$'),
  ('B-403, W-25/K1: alert logistyka zapisany (odczyt właściciela)', 'po', 'logistics',
   $q$insert into public.alerts (type, location, message) values ('warning', 'Fikstura N5', 'rls-n5 DOJRZEWANIA')$q$,
   $q$select type || '|' || is_resolved from public.alerts where message = 'rls-n5 DOJRZEWANIA'$q$, false, 'warning|false'),
  ('W-25/K2: logistics nie wstawia alertu error (42501)', 'proba', 'logistics',
   $q$insert into public.alerts (type, location, message) values ('error', 'Fikstura N5', 'rls-n5')$q$, null, false, '^blad:42501:'),
  ('W-25/K2: logistics nie wstawia alertu info (42501)', 'proba', 'logistics',
   $q$insert into public.alerts (type, location, message) values ('info', 'Fikstura N5', 'rls-n5')$q$, null, false, '^blad:42501:'),
  ('W-25/K2: logistics nie wstawia alertu warning rozwiązanego (42501)', 'proba', 'logistics',
   $q$insert into public.alerts (type, location, message, is_resolved) values ('warning', 'Fikstura N5', 'rls-n5', true)$q$, null, false, '^blad:42501:'),
  ('W-25/K2: po odmowie alert error nie powstaje', 'po', 'logistics',
   $q$insert into public.alerts (type, location, message) values ('error', 'Fikstura N5', 'rls-n5')$q$,
   $q$select count(*)::text from public.alerts where message = 'rls-n5'$q$, false, '0'),
  ('W-25/K3: logistics z rolą usuniętą nie wstawia alertu warning (42501)', 'proba', 'logistics',
   $q$insert into public.alerts (type, location, message) values ('warning', 'Fikstura N5', 'rls-n5')$q$, null, true, '^blad:42501:'),
  ('W-25/K4: logistics nie zmienia alertu (0 wierszy)', 'po', 'logistics',
   $q$update public.alerts set is_resolved = not is_resolved$q$,
   $q$select count(*)::text from public.alerts where is_resolved$q$, false, (select count(*)::text from public.alerts where is_resolved)),
  ('W-25/K4: logistics nie usuwa alertu (0 wierszy)', 'po', 'logistics',
   $q$delete from public.alerts$q$,
   $q$select count(*)::text from public.alerts$q$, false, (select count(*)::text from public.alerts)),
  ('W-25/K4: logistics nie czyta alertów (bez SELECT)', 'odczyt', 'logistics',
   $q$select 1 from public.alerts$q$, null, false, 'ok:0');
insert into przypadki (opis, rodzaj, kto, zapytanie, oczekiwane)
select 'W-25/K3: ' || k || ' nie wstawia alertu warning (42501)', 'proba', k,
       $q$insert into public.alerts (type, location, message) values ('warning', 'Fikstura N5', 'rls-n5')$q$, '^blad:42501:'
from unnest(array['warehouse', 'production_manager', 'pos_leader', 'b2b_client', 'bez_roli']) k;
-- N16 (issue #223, ADR-040 pkt 2): kierowca wstawia alert dojrzewania jak logistyk (do N16: 42501).
insert into przypadki (opis, rodzaj, kto, zapytanie, oczekiwane) values
  ('N16 (ADR-040 pkt 2), W-25/K3: driver wstawia alert warning jak logistics', 'proba', 'driver',
   $q$insert into public.alerts (type, location, message) values ('warning', 'Fikstura N5', 'rls-n5')$q$, '^ok:1$');
insert into przypadki (opis, rodzaj, kto, zapytanie, oczekiwane)
select 'W-25/K3: ' || k || ' wstawia alert jak dziś', 'proba', k,
       $q$insert into public.alerts (type, location, message) values ('info', 'Fikstura N5', 'rls-n5')$q$, '^ok:1$'
from unnest(array['admin', 'ceo', 'service_role']) k;

-- ---- W-26: klient hurtowy tylko anuluje złożone zamówienie ----
insert into przypadki (opis, rodzaj, kto, zapytanie, odczyt, oczekiwane) values
  ('W-26/K1: b2b_client anuluje własne zamówienie submitted, rezerwacje zwolnione jak dziś', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'cancelled' where id = 'E1'$q$,
   $q$select pg_temp.stan_rez('E1')$q$, 'cancelled|0'),
  ('W-26/K2: b2b_client nie zmienia uwag złożonego zamówienia (42501)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set notes = 'rls-n5' where id = 'E1'$q$, null,
   '^blad:42501:Brak uprawnień do zmiany zamówienia \(dozwolona tylko zmiana stanu\)$'),
  ('W-26/K2: b2b_client nie zmienia terminu złożonego zamówienia (42501)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set delivery_date = current_date + 30 where id = 'E1'$q$, null, '^blad:42501:'),
  ('W-26/K2: b2b_client nie zmienia stanu na pending (42501)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'pending' where id = 'E1'$q$, null,
   '^blad:42501:Brak uprawnień do tej zmiany stanu zamówienia$'),
  ('W-26/K2: b2b_client nie anuluje ze zmianą uwag (42501)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'cancelled', notes = 'rls-n5' where id = 'E1'$q$, null, '^blad:42501:'),
  ('W-26/K2: b2b_client, zmiana uwag, wiersz bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set notes = 'rls-n5' where id = 'E1'$q$,
   $q$select pg_temp.wiersz('E1')$q$, pg_temp.wiersz('e0000000-0000-4000-8000-000000000001')),
  ('W-26/K2: b2b_client, zmiana terminu, wiersz bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set delivery_date = current_date + 30 where id = 'E1'$q$,
   $q$select pg_temp.wiersz('E1')$q$, pg_temp.wiersz('e0000000-0000-4000-8000-000000000001')),
  ('W-26/K2: b2b_client, stan pending, wiersz bez zmian', 'po', 'b2b_client',
   $q$update public.b2b_orders set status = 'pending' where id = 'E1'$q$,
   $q$select pg_temp.wiersz('E1')$q$, pg_temp.wiersz('e0000000-0000-4000-8000-000000000001')),
  ('W-26/K2: b2b_client nie anuluje zamówienia przyjętego (accepted, 0 wierszy jak dziś)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'cancelled' where id = 'E3'$q$, null, '^ok:0$'),
  ('W-26/K3: b2b_client zapisuje wiersz bez zmian bez błędu (set notes = notes)', 'proba', 'b2b_client',
   $q$update public.b2b_orders set notes = notes where id = 'E1'$q$, null, '^ok:1$'),
  ('W-26/K3: b2b_client zapisuje ten sam stan bez błędu', 'proba', 'b2b_client',
   $q$update public.b2b_orders set status = 'submitted' where id = 'E1'$q$, null, '^ok:1$'),
  ('W-26/K4: submit_b2b_order zakłada zamówienie klienta jak dziś', 'proba', 'b2b_client',
   format($q$select public.submit_b2b_order(jsonb_build_array(jsonb_build_object('flavor_id', %L::uuid, 'quantity', 1)), 'rls-n5', current_date + 1, null)$q$,
          (select id from public.flavors where slug = 'smietanka')), null, '^ok:1$'),
  ('W-26/K4: zamówienie z submit_b2b_order ma stan submitted, pozycję i aktywną rezerwację', 'po', 'b2b_client',
   format($q$select public.submit_b2b_order(jsonb_build_array(jsonb_build_object('flavor_id', %L::uuid, 'quantity', 1)), 'rls-n5', current_date + 1, null)$q$,
          (select id from public.flavors where slug = 'smietanka')),
   $q$select o.status || '|' || (select count(*) from public.b2b_order_items i where i.order_id = o.id) || '|' || (select count(*) from public.b2b_reservations r where r.order_id = o.id and r.is_active) from public.b2b_orders o where o.notes = 'rls-n5'$q$,
   'submitted|1|1');

-- Podstawienie skrótów identyfikatorów w treści zapytań i odczytów.
update przypadki set zapytanie = pg_temp.z(zapytanie), odczyt = pg_temp.z(odczyt);

create function pg_temp.sprawdz() returns setof text language plpgsql as $$
declare
  p record;
begin
  for p in select * from przypadki order by lp loop
    if p.rodzaj = 'proba' then
      return next matches(pg_temp.proba(p.kto, p.zapytanie, false, p.bez_roli), p.oczekiwane, p.opis);
    elsif p.rodzaj = 'odczyt' then
      return next is(pg_temp.proba(p.kto, p.zapytanie, true, p.bez_roli), p.oczekiwane, p.opis);
    else
      return next is(pg_temp.po(p.kto, p.zapytanie, p.odczyt, p.bez_roli), p.oczekiwane, p.opis);
    end if;
  end loop;
end
$$;

-- N13, ADR-034 pkt 5: strażnik bez wyjątku dla warehouse. Konto magazynu z dodatkową rolą logistics
-- (dopisaną przez właściciela bazy w podtransakcji) przechodzi politykę logistyki, a strażnik stosuje do
-- niego reguły logistyki; przed N13 przepuszczał je jak zarząd. Wynik jak pg_temp.proba, wycofany.
create function pg_temp.magazyn_z_logistyka(_sql text) returns text language plpgsql as $$
declare
  _n bigint;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    insert into public.user_roles (user_id, role) values ('a0000000-0000-4000-8000-000000000004', 'logistics');
    perform pg_temp.jako('warehouse');
    execute pg_temp.z(_sql);
    get diagnostics _n = row_count;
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

select plan(8 + (select count(*)::int from przypadki));

select is(
  pg_temp.magazyn_z_logistyka($q$update public.b2b_orders set notes = 'rls-n5' where id = 'E1'$q$),
  'blad:42501:Brak uprawnień do zmiany zamówienia (dozwolona tylko zmiana stanu)',
  'ADR-034 pkt 5: warehouse z rolą logistics nie zmienia uwag zamówienia (strażnik bez wyjątku warehouse, 42501)'
);
select is(
  pg_temp.magazyn_z_logistyka($q$update public.b2b_orders set status = 'in_route' where id = 'E5'$q$),
  'blad:42501:Brak uprawnień do tej zmiany stanu zamówienia',
  'ADR-034 pkt 5: warehouse z rolą logistics nie cofa stanu zamówienia delivered → in_route (strażnik, 42501)'
);
select is(
  pg_temp.magazyn_z_logistyka($q$update public.b2b_orders set status = 'accepted', updated_at = now() where id = 'E1'$q$),
  'ok:1',
  'ADR-034 pkt 5: warehouse z rolą logistics przyjmuje zamówienie jak logistyka (submitted → accepted)'
);

select is(
  (select count(*)::int from przypadki where rodzaj not in ('proba', 'odczyt', 'po')),
  0,
  'każdy przypadek ma znany rodzaj'
);

select * from pg_temp.sprawdz();

select is(
  pg_temp.alert_i_odczyt(),
  'ok:1/0',
  'B-403, W-25/K1: logistics wstawia alert warning, a SELECT alerts w tej samej transakcji nadal pusty'
);
select is(
  pg_temp.anuluj_pending(),
  'ok:cancelled|0',
  'W-26/K1: b2b_client anuluje własne dawne zamówienie pending (stara baza), rezerwacje zwolnione'
);
-- Komunikaty odmów strażnika bez identyfikatorów i danych osobowych (ADR-017 pkt 1).
select is(
  (select count(*)::int from przypadki
   where rodzaj = 'proba' and oczekiwane like '^blad:42501:Brak%'
     and pg_temp.proba(kto, zapytanie, false, bez_roli) ~ '[0-9a-f]{8}-|@'),
  0,
  'ADR-017: komunikaty odmów strażnika bez identyfikatorów i adresów e-mail'
);
select is(
  (select array_agg(distinct pg_temp.proba(kto, zapytanie, false, bez_roli) order by pg_temp.proba(kto, zapytanie, false, bez_roli))
   from przypadki where rodzaj = 'proba' and oczekiwane like '^blad:42501:Brak%'),
  array['blad:42501:Brak uprawnień do tej zmiany stanu zamówienia',
        'blad:42501:Brak uprawnień do zmiany zamówienia (dozwolona tylko zmiana stanu)'],
  'ADR-017: strażnik ma dokładnie dwa komunikaty odmowy'
);

select * from finish();
rollback;
