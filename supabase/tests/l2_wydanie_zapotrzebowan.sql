-- Ł2 (issue #168): wydanie zapotrzebowania punktu z Kompletacji, od kompletacji do odbioru w punkcie.
-- Sprawdza skutki w bazie dla zapotrzebowania na 2 kuwety jednego smaku tymi operacjami, które woła
-- ekran (LogisticsPickingQueue → POSOrderResolver → AssignDriverModal, potem trasa kierowcy i odbiór
-- w punkcie): skompletuj_zapotrzebowanie, przypisz_trase('pos'), potwierdz_dostawe, potwierdz_odbior.
-- Zapotrzebowanie nie przechodzi przez zaladuj_zamowienie_b2b (ta odrzuca identyfikator zapotrzebowania
-- bez zapisu) i nie dostaje cech zamówienia hurtowego (numer, klient, notatka „Załadunek B2B”, zmiana
-- w b2b_orders).
--
-- Tożsamości (seed): logistics …05 (Auto Testowe 2, b0…06), driver …06 (Auto Testowe 1, b0…05),
-- pos_leader …07 (lider Punktu Testowego Rynek, b0…02).
begin;
select plan(23);

-- ---------------------------------------------------------------------------------------------
-- Fikstury (tylko w tej transakcji). Prefiks UUID 7e570000-…-000000001680NN, smak z prefiksem l2t-.
-- ---------------------------------------------------------------------------------------------
insert into public.flavors (id, slug, name, category) values
  ('7e570000-0000-4000-8000-000000168001', 'l2t-smak-x', 'Smak Ł2 X', 'Owocowe');

-- Partia 5 szt. smaku X w Mroźni Centralnej (dojrzała, ruch production jak w seedzie).
insert into public.production_batches (id, batch_number, flavor_id, quantity, production_date) values
  ('7e570000-0000-4000-8000-000000168011', 'L2T-0011', '7e570000-0000-4000-8000-000000168001', 5, now() - interval '3 days');
insert into public.inventory_moves (batch_id, to_location, quantity, type, batch_type, created_by) values
  ('7e570000-0000-4000-8000-000000168011', '4e26573c-b007-4136-aea4-c2ba110dcda2', 5, 'production', 'full',
   'a0000000-0000-4000-8000-000000000003');

-- Zapotrzebowanie Punktu Testowego Rynek przyjęte przez logistykę: brak 2 kuwet kategorii smaku X.
insert into public.pos_requests (id, location_id, created_by, status, notes) values
  ('7e570000-0000-4000-8000-000000168021', 'b0000000-0000-4000-8000-000000000002',
   'a0000000-0000-4000-8000-000000000007', 'accepted', 'L2T');
insert into public.pos_request_shortage_items (request_id, shortage_type, reference_key, quantity) values
  ('7e570000-0000-4000-8000-000000168021', 'category', 'Owocowe', 2);

-- ---------------------------------------------------------------------------------------------
-- Pomocnicze (wzór n7_wydanie_trasy.sql)
-- ---------------------------------------------------------------------------------------------
create function pg_temp.uid(_kto text) returns uuid language sql immutable as $$
  select (case _kto
    when 'logistics' then 'a0000000-0000-4000-8000-000000000005'
    when 'driver' then 'a0000000-0000-4000-8000-000000000006'
    when 'pos_leader' then 'a0000000-0000-4000-8000-000000000007'
  end)::uuid
$$;

create function pg_temp.jako(_kto text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.uid(_kto), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end
$$;

-- Wywołanie jako tożsamość; skutki udanego wywołania zostają. Wynik 'ok:WARTOŚĆ' albo 'blad:SQLSTATE:komunikat'.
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
    perform set_config('role', _rola, true);
    perform set_config('request.jwt.claims', '', true);
    return 'blad:' || _stan || ':' || _komunikat;
  end;
end
$$;

-- Odcisk tabel zamówień hurtowych (właściciel bazy, bez RLS): każda zmiana b2b_orders i pozycji.
create function pg_temp.odcisk_b2b() returns text language sql as $$
  select md5(coalesce((select string_agg(format('%s|%s|%s|%s', id, status, updated_at, order_number), ',' order by id)
                         from public.b2b_orders), '')
          || coalesce((select string_agg(format('%s|%s|%s', id, order_id, quantity), ',' order by id)
                         from public.b2b_order_items), ''))
$$;

-- Ruchy partii smaku X poza produkcją, według rodzaju (w jednej transakcji testu created_at jest równe).
create function pg_temp.ruchy() returns text[] language sql as $$
  select array_agg(format('%s|%s|%s|%s|%s', m.type, m.from_location, m.to_location, m.quantity, m.notes)
                   order by m.type::text, m.id)
  from public.inventory_moves m
  where m.batch_id = '7e570000-0000-4000-8000-000000168011' and m.type <> 'production'
$$;

-- Stan smaku X w lokalizacji z widoku current_stock (ten sam, który czyta Stan punktu i Stan globalny).
create function pg_temp.stan(_lokalizacja text) returns int language sql as $$
  select coalesce(sum(s.current_qty), 0)::int from public.current_stock s
  where s.location_id = _lokalizacja::uuid and s.flavor_id = '7e570000-0000-4000-8000-000000168001'
$$;

create function pg_temp.zap() returns text language sql as $$
  select status from public.pos_requests where id = '7e570000-0000-4000-8000-000000168021'
$$;

create temp table wynik (klucz text primary key, wartosc text);
insert into wynik values ('odcisk_b2b', pg_temp.odcisk_b2b());

-- ---------------------------------------------------------------------------------------------
-- Kryterium 3 (dowód drogi): zaladuj_zamowienie_b2b z identyfikatorem zapotrzebowania odmawia bez zapisu
-- ---------------------------------------------------------------------------------------------
select is(
  pg_temp.wykonaj('logistics', $q$select public.zaladuj_zamowienie_b2b('7e570000-0000-4000-8000-000000168021'::uuid,
    'b0000000-0000-4000-8000-000000000006'::uuid,
    '[{"batch_id": "7e570000-0000-4000-8000-000000168011", "quantity": 2, "batch_type": "full"}]'::jsonb)::text$q$),
  -- N16, ADR-039 pkt 2 (issue #220): stare zaladuj_zamowienie_b2b odmawia każdemu wywołaniu po kontroli
  -- wołającego. Oczekiwanie do N16: 'blad:42501:NOT_AUTHORIZED:Brak uprawnień'.
  'blad:P0001:Wybierz kierowcę przy załadunku.',
  'Ł2, N16 (ADR-039 pkt 2): zaladuj_zamowienie_b2b z identyfikatorem zapotrzebowania punktu odmawia bez zapisu'
);
select is(pg_temp.ruchy(), null::text[], 'Ł2: po odmowie zaladuj_zamowienie_b2b brak ruchu partii (cała operacja wycofana)');
select is(pg_temp.zap(), 'accepted', 'Ł2: po odmowie zaladuj_zamowienie_b2b zapotrzebowanie nadal przyjęte');

-- ---------------------------------------------------------------------------------------------
-- Kryterium 1: kompletacja i załadunek (skompletuj_zapotrzebowanie, potem przypisz_trase('pos'))
-- ---------------------------------------------------------------------------------------------
select is(
  pg_temp.wykonaj('logistics', $q$select public.skompletuj_zapotrzebowanie('7e570000-0000-4000-8000-000000168021'::uuid,
    'b0000000-0000-4000-8000-000000000006'::uuid,
    '[{"flavor_id": "7e570000-0000-4000-8000-000000168001", "quantity": 2}]'::jsonb,
    '[{"batch_id": "7e570000-0000-4000-8000-000000168011", "quantity": 2, "batch_type": "full"}]'::jsonb)::text$q$),
  'ok:',
  'Ł2/K1: logistyka kompletuje zapotrzebowanie 2 kuwet smaku X („Załaduj na pojazd” w oknie Kompletacji)'
);
select is(pg_temp.ruchy(),
  array['dispatch|4e26573c-b007-4136-aea4-c2ba110dcda2|b0000000-0000-4000-8000-000000000006|2|Załadunek POS #7e570000'],
  'Ł2/K1: jeden ruch dispatch z mroźni na auto logistyka, 2 kuwety, notatka „Załadunek POS #” z numerem zapotrzebowania');
select is(
  (select array_agg(format('%s|%s', i.flavor_id, i.quantity)) from public.pos_request_items i
     where i.request_id = '7e570000-0000-4000-8000-000000168021'),
  array['7e570000-0000-4000-8000-000000168001|2'],
  'Ł2/K1: pozycja zapotrzebowania: smak X, 2 kuwety');
select is(pg_temp.stan('4e26573c-b007-4136-aea4-c2ba110dcda2'), 3, 'Ł2/K1: mroźnia 5 − 2 = 3 kuwety smaku X');
select is(pg_temp.stan('b0000000-0000-4000-8000-000000000006'), 2, 'Ł2/K1: auto logistyka ma 2 kuwety smaku X');
select is(pg_temp.zap(), 'ready_for_dispatch', 'Ł2/K1: zapotrzebowanie po kompletacji w stanie ready_for_dispatch');

insert into wynik values ('trasa', pg_temp.wykonaj('logistics', $q$select public.przypisz_trase('pos',
  '7e570000-0000-4000-8000-000000168021'::uuid, 'a0000000-0000-4000-8000-000000000006'::uuid,
  'b0000000-0000-4000-8000-000000000006'::uuid, '[{"flavor_id": "7e570000-0000-4000-8000-000000168001", "quantity": 2}]'::jsonb,
  'Punkt Testowy Rynek', 52.25, 21.0, current_date)::text$q$));
insert into wynik select 'punkt', d.id::text from public.delivery_points d
  where d.transfer_order_id = (select substr(wartosc, 4)::uuid from wynik where klucz = 'trasa');

select ok((select wartosc ~ '^ok:[0-9a-f-]{36}$' from wynik where klucz = 'trasa'),
  'Ł2/K1: logistyka przypisuje zapotrzebowanie kierowcy (przypisz_trase ze źródłem pos)');
select is(pg_temp.zap(), 'in_route', 'Ł2/K1: zapotrzebowanie w stanie in_route (kolumna „W trasie”)');
select is(
  (select format('%s|%s|%s', d.status, d.location_id, d.driver_id) from public.delivery_points d
     where d.id = (select wartosc::uuid from wynik where klucz = 'punkt')),
  'pending|b0000000-0000-4000-8000-000000000002|a0000000-0000-4000-8000-000000000006',
  'Ł2/K1: punkt trasy w drodze (pending) do Punktu Testowego Rynek u kierowcy: warunek kolumny „W trasie” (useZamowieniaWTrasie)');
select is(
  pg_temp.wykonaj('logistics', $q$select string_agg(r.id::text, ',') from public.pos_requests r
    where r.status = 'in_route' and r.archived_at is null and r.id = '7e570000-0000-4000-8000-000000168021'$q$),
  'ok:7e570000-0000-4000-8000-000000168021',
  'Ł2/K1: logistyka widzi zapotrzebowanie zapytaniem kolumny „W trasie” (status in_route, bez archiwum)');
select is(pg_temp.ruchy(),
  array['dispatch|4e26573c-b007-4136-aea4-c2ba110dcda2|b0000000-0000-4000-8000-000000000006|2|Załadunek POS #7e570000',
        'transfer|b0000000-0000-4000-8000-000000000006|b0000000-0000-4000-8000-000000000005|2|Transfer logistyk → kierowca (Punkt Testowy Rynek)'],
  'Ł2/K1: przy trasie innego kierowcy 2 kuwety przechodzą z auta logistyka na auto kierowcy');

-- ---------------------------------------------------------------------------------------------
-- Kryterium 3: brak cech zamówienia hurtowego
-- ---------------------------------------------------------------------------------------------
select is(
  (select format('%s|%s|%s|%s', t.recipient_type, t.recipient_id, t.recipient_name, t.order_id) from public.transfer_orders t
     where t.id = (select substr(wartosc, 4)::uuid from wynik where klucz = 'trasa')),
  'pos|b0000000-0000-4000-8000-000000000002|Punkt Testowy Rynek|7e570000-0000-4000-8000-000000168021',
  'Ł2/K3: zlecenie wydania typu pos do lokalizacji punktu (nie klient hurtowy), order_id = zapotrzebowanie');
select is(
  (select count(*)::int from public.inventory_moves m where m.batch_id = '7e570000-0000-4000-8000-000000168011'
     and m.notes like 'Załadunek B2B%'),
  0,
  'Ł2/K3: brak ruchu z notatką „Załadunek B2B” (numer zamówienia hurtowego)');

-- ---------------------------------------------------------------------------------------------
-- Kryterium 2: punkt potwierdza dostawę (N16, ADR-039: kierowca nie potwierdza)
-- ---------------------------------------------------------------------------------------------
-- N16, ADR-039 pkt 5 (issue #220): potwierdz_dostawe odmawia kierowcy, towar zostaje na aucie, a dostawę
-- kończy odbiorca. Oczekiwania do N16: kierowca 'ok:', punkt 2, auto 0, zapotrzebowanie in_route.
select is(
  pg_temp.wykonaj('driver', format($q$select public.potwierdz_dostawe(%L::uuid, 'delivered',
    'b0000000-0000-4000-8000-000000000005'::uuid,
    '[{"batch_id": "7e570000-0000-4000-8000-000000168011", "quantity": 2}]'::jsonb, 'podpis-l2t')::text$q$,
    (select wartosc from wynik where klucz = 'punkt'))),
  'blad:42501:Dostawę potwierdza odbiorca.',
  'Ł2/K2, N16 (W-85 R5): kierowca nie potwierdza dostawy do punktu');
select is(pg_temp.stan('b0000000-0000-4000-8000-000000000002'), 0,
  'Ł2/K2, N16: po odmowie kierowcy stan punktu bez zmian');
select is(pg_temp.stan('b0000000-0000-4000-8000-000000000005'), 2, 'Ł2/K2, N16: po odmowie kierowcy 2 kuwety nadal na aucie');
select is(pg_temp.zap(), 'in_route',
  'Ł2/K2: zapotrzebowanie w drodze do potwierdzenia przez punkt');

-- Stara aplikacja punktu woła potwierdz_odbior; na przystanku pending to potwierdzenie dostawy (ADR-039 pkt 5).
select is(
  pg_temp.wykonaj('pos_leader', format($q$select public.potwierdz_odbior(%L::uuid)::text$q$,
    (select wartosc from wynik where klucz = 'punkt'))),
  'ok:',
  'Ł2/K2: kierownik punktu potwierdza dostawę');
select is(array[pg_temp.zap(), pg_temp.stan('b0000000-0000-4000-8000-000000000002')::text,
                pg_temp.stan('b0000000-0000-4000-8000-000000000005')::text],
  array['delivered', '2', '0'],
  'Ł2/K2, N16 (W-85/K4): zapotrzebowanie dostarczone, punkt +2 kuwety, auto kierowcy bez kuwet smaku X');

select is(pg_temp.odcisk_b2b(), (select wartosc from wynik where klucz = 'odcisk_b2b'),
  'Ł2/K3: cały przebieg zapotrzebowania nie zmienia b2b_orders ani b2b_order_items');

select * from finish();
rollback;
