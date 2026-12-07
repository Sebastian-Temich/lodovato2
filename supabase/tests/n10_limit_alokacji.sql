-- Limit alokacji klienta hurtowego w bazie (issue #91, T22, N10; ADR-028 pkt 2–3, 9; karta W-50,
-- scenariusze O-1, O-2). Naprawa B-114: submit_b2b_order pomijał b2b_allocations.
--
-- Dwie części:
--   1. przez public.submit_b2b_order (chwila = now(), dane zawsze w bieżącym tygodniu i miesiącu, więc
--      wynik stabilny o każdej porze): W-50/K2, K3 (anulowane i odrzucone), K4, K5, K9 i limit
--      zmniejszony poniżej zamówionego („możesz zamówić jeszcze 0”);
--   2. przez private.sprawdz_limit_alokacji ze stałą chwilą '2025-03-13 12:00:00+01' (czwartek; tydzień od
--      poniedziałku 2025-03-10 00:00, miesiąc od 2025-03-01 00:00 czasu polskiego) i zamówieniami z
--      jawnym created_at: W-50/K10, granica tygodnia (K3 „poprzedni tydzień”), granica miesiąca; te same
--      asercje po set local timezone to 'America/New_York' (wynik niezależny od strefy sesji).
--
-- Dane (klienci testowi, alokacje, zamówienia, stan mroźni) tylko w tej transakcji; wiersze seeda
-- (klient-b2b …08 i jego alokacje) nie wpływają na wynik. Prefiks UUID 10a00000-…-0000000001NN.
-- Wyścig dwóch transakcji (W-50/K9, R6) nie da się odtworzyć w jednej sesji pgTAP: test sprawdza obecność
-- blokady w treści funkcji, a przebieg opisuje raport T-91.
begin;
select plan(19);

-- ---------------------------------------------------------------------------------------------
-- Fikstury.
-- ---------------------------------------------------------------------------------------------
-- 101 K2 (alokacja 10/tydz., zamówione 4), 102 K3 (anulowane 8 i odrzucone 8), 103 K4 (alokacja tylko
-- na Śmietankę), 104 K5 (bez alokacji), 109 limit 3/tydz. przy zamówionych 4; 105–108 stała chwila.
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', ('10a00000-0000-4000-8000-000000000' || n)::uuid, 'authenticated',
       'authenticated', 'n10-limit-' || n || '@example.test', '{"provider":"email","providers":["email"]}',
       '{"name":"Fikstura N10"}', now(), now()
from unnest(array['101', '102', '103', '104', '105', '106', '107', '108', '109']) n;
insert into public.user_roles (user_id, role)
select ('10a00000-0000-4000-8000-000000000' || n)::uuid, 'b2b_client'
from unnest(array['101', '102', '103', '104', '105', '106', '107', '108', '109']) n;

-- Stan mroźni: Śmietanka i Pistacja z zapasem (dostępność nie zależy od seeda ani innych testów, więc
-- zamówienia K2–K5 nie padają na OVERBOOK przed sprawdzeniem limitu).
update public.flavors set b2b_visible_qty = 1000 where slug in ('smietanka', 'pistacja');
insert into public.production_batches (id, batch_number, flavor_id, quantity, production_date)
select v.id, v.nr, f.id, 100, now() - interval '7 days'
from (values ('10a00000-0000-4000-8000-000000000201'::uuid, 'N10L-0201', 'smietanka'),
             ('10a00000-0000-4000-8000-000000000202'::uuid, 'N10L-0202', 'pistacja')) v(id, nr, slug)
join public.flavors f on f.slug = v.slug;
insert into public.inventory_moves (batch_id, to_location, quantity, type, batch_type, created_by)
select b.id, '4e26573c-b007-4136-aea4-c2ba110dcda2', b.quantity, 'production', 'full', 'a0000000-0000-4000-8000-000000000003'
from public.production_batches b where b.batch_number like 'N10L-02__';

-- Alokacje: admin (konto zarządu) dostaje alokację 1/tydz., żeby K5 dowodził pominięcia limitu (Z7).
insert into public.b2b_allocations (client_id, flavor_id, max_quantity, period)
select v.klient::uuid, f.id, v.limit_, v.okres
from (values ('10a00000-0000-4000-8000-000000000101', 'smietanka', 10, 'weekly'),
             ('10a00000-0000-4000-8000-000000000102', 'smietanka', 10, 'weekly'),
             ('10a00000-0000-4000-8000-000000000103', 'smietanka', 10, 'weekly'),
             ('10a00000-0000-4000-8000-000000000109', 'smietanka', 3, 'weekly'),
             ('a0000000-0000-4000-8000-000000000001', 'smietanka', 1, 'weekly'),
             ('10a00000-0000-4000-8000-000000000105', 'smietanka', 10, 'weekly'),
             ('10a00000-0000-4000-8000-000000000105', 'smietanka', 15, 'monthly'),
             ('10a00000-0000-4000-8000-000000000106', 'smietanka', 10, 'weekly'),
             ('10a00000-0000-4000-8000-000000000107', 'smietanka', 10, 'weekly'),
             ('10a00000-0000-4000-8000-000000000108', 'smietanka', 15, 'monthly')) v(klient, slug, limit_, okres)
join public.flavors f on f.slug = v.slug;

-- Zamówienia (bez rezerwacji, nie zmieniają dostępności): bieżące z created_at = now(), z 2025 z jawną chwilą.
insert into public.b2b_orders (id, client_id, status, notes, created_at, updated_at)
values
  ('10a00000-0000-4000-8000-000000000301', '10a00000-0000-4000-8000-000000000101', 'submitted', 'N10 K2', now(), now()),
  ('10a00000-0000-4000-8000-000000000302', '10a00000-0000-4000-8000-000000000102', 'cancelled', 'N10 K3 anulowane', now(), now()),
  ('10a00000-0000-4000-8000-000000000303', '10a00000-0000-4000-8000-000000000102', 'rejected', 'N10 K3 odrzucone', now(), now()),
  ('10a00000-0000-4000-8000-000000000309', '10a00000-0000-4000-8000-000000000109', 'submitted', 'N10 limit zmniejszony', now(), now()),
  ('10a00000-0000-4000-8000-000000000305', '10a00000-0000-4000-8000-000000000105', 'delivered', 'N10 K10', '2025-03-05 12:00:00+01', '2025-03-05 12:00:00+01'),
  ('10a00000-0000-4000-8000-000000000306', '10a00000-0000-4000-8000-000000000106', 'delivered', 'N10 niedziela 23:30', '2025-03-09 23:30:00+01', '2025-03-09 23:30:00+01'),
  ('10a00000-0000-4000-8000-000000000307', '10a00000-0000-4000-8000-000000000107', 'delivered', 'N10 poniedziałek 0:30', '2025-03-10 00:30:00+01', '2025-03-10 00:30:00+01'),
  ('10a00000-0000-4000-8000-000000000308', '10a00000-0000-4000-8000-000000000108', 'delivered', 'N10 28 lutego 23:30', '2025-02-28 23:30:00+01', '2025-02-28 23:30:00+01');
insert into public.b2b_order_items (order_id, flavor_id, quantity, price)
select v.zamowienie::uuid, f.id, v.ilosc, 0
from (values ('10a00000-0000-4000-8000-000000000301', 4),
             ('10a00000-0000-4000-8000-000000000302', 8),
             ('10a00000-0000-4000-8000-000000000303', 8),
             ('10a00000-0000-4000-8000-000000000309', 4),
             ('10a00000-0000-4000-8000-000000000305', 8),
             ('10a00000-0000-4000-8000-000000000306', 8),
             ('10a00000-0000-4000-8000-000000000307', 8),
             ('10a00000-0000-4000-8000-000000000308', 8)) v(zamowienie, ilosc)
cross join public.flavors f where f.slug = 'smietanka';

-- ---------------------------------------------------------------------------------------------
-- Pomocnicze.
-- ---------------------------------------------------------------------------------------------
-- Wywołanie jako zalogowany użytkownik _uid w podtransakcji wycofanej po pomiarze: 'ok:wynik' albo
-- 'blad:SQLSTATE:komunikat' (wzór pg_temp.wartosc z rpc_b2b.sql). Próby nie zostawiają zamówień.
create function pg_temp.jako(_uid uuid, _sql text) returns text language plpgsql as $$
declare
  _w text;
  _stan text;
  _komunikat text;
  _szczegoly text;
begin
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', _uid, 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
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

-- Zamówienie _ilosc szt. smaku _slug przez submit_b2b_order (flavor_id jako literał wyliczony przed
-- zmianą roli).
create function pg_temp.zamowienie(_slug text, _ilosc int) returns text language sql as $$
  select format(
    $q$select public.submit_b2b_order(jsonb_build_array(jsonb_build_object('flavor_id', %L::uuid, 'quantity', %s)), 'n10-limit', current_date + 1, null)::text$q$,
    (select id from public.flavors where slug = _slug), _ilosc)
$$;

-- Reguła limitu ze stałą chwilą, jako właściciel testu: 'ok' albo 'blad:SQLSTATE:komunikat'.
create function pg_temp.limit_w_chwili(_klient uuid, _ilosc int, _chwila timestamptz) returns text language plpgsql as $$
begin
  perform private.sprawdz_limit_alokacji(_klient,
    jsonb_build_array(jsonb_build_object('flavor_id', (select id from public.flavors where slug = 'smietanka'), 'quantity', _ilosc)),
    _chwila);
  return 'ok';
exception when others then
  return 'blad:' || sqlstate || ':' || sqlerrm;
end
$$;

-- ---------------------------------------------------------------------------------------------
-- 1. Przez submit_b2b_order (chwila now()).
-- ---------------------------------------------------------------------------------------------
select ok(
  pg_temp.jako('10a00000-0000-4000-8000-000000000101', pg_temp.zamowienie('smietanka', 6)) like 'ok:{"order_id": %',
  'W-50/K2: alokacja 10/tydz., zamówione 4 (submitted): zamówienie 6 się zapisuje'
);
select is(
  pg_temp.jako('10a00000-0000-4000-8000-000000000101', pg_temp.zamowienie('smietanka', 7)),
  'blad:P0001:ALLOCATION_EXCEEDED:Śmietanka:weekly:6:7',
  'W-50/K2: alokacja 10/tydz., zamówione 4: zamówienie 7 odrzucone z pozostałą ilością 6'
);
select ok(
  pg_temp.jako('10a00000-0000-4000-8000-000000000102', pg_temp.zamowienie('smietanka', 10)) like 'ok:{"order_id": %',
  'W-50/K3: anulowane 8 i odrzucone 8 w tym tygodniu nie liczą się do limitu: zamówienie 10 się zapisuje'
);
select is(
  pg_temp.jako('10a00000-0000-4000-8000-000000000103', pg_temp.zamowienie('pistacja', 1)),
  'blad:P0001:ALLOCATION_MISSING:Pistacja',
  'W-50/K4: klient z alokacją tylko na Śmietankę nie zamawia Pistacji (ALLOCATION_MISSING)'
);
select ok(
  pg_temp.jako('10a00000-0000-4000-8000-000000000104', pg_temp.zamowienie('smietanka', 20)) like 'ok:{"order_id": %',
  'W-50/K5: klient bez alokacji zamawia ilość dostępną w mroźni jak dziś (20)'
);
select ok(
  pg_temp.jako('a0000000-0000-4000-8000-000000000001', pg_temp.zamowienie('smietanka', 5)) like 'ok:{"order_id": %',
  'W-50/K5 (Z7): konto zarządu z alokacją 1/tydz. składa zamówienie 5 bez sprawdzenia alokacji'
);
select is(
  pg_temp.jako('10a00000-0000-4000-8000-000000000109', pg_temp.zamowienie('smietanka', 1)),
  'blad:P0001:ALLOCATION_EXCEEDED:Śmietanka:weekly:0:1',
  'W-50: limit 3/tydz. zmniejszony poniżej zamówionych 4: odmowa z „możesz zamówić jeszcze 0”'
);
select ok(
  pg_get_functiondef('public.submit_b2b_order(jsonb, text, date, uuid)'::regprocedure) ~ 'pg_advisory_xact_lock',
  'W-50/K9: submit_b2b_order bierze blokadę klienta (pg_advisory_xact_lock)'
);

-- ---------------------------------------------------------------------------------------------
-- 2. Stała chwila '2025-03-13 12:00:00+01' (private.sprawdz_limit_alokacji).
-- ---------------------------------------------------------------------------------------------
select is(pg_temp.limit_w_chwili('10a00000-0000-4000-8000-000000000105', 8, '2025-03-13 12:00:00+01'),
  'blad:P0001:ALLOCATION_EXCEEDED:Śmietanka:monthly:7:8',
  'W-50/K10: 10/tydz. i 15/mies., zamówione 8 w miesiącu przed tygodniem: koszyk 8 odrzucony (miesięczny, pozostało 7)');
select is(pg_temp.limit_w_chwili('10a00000-0000-4000-8000-000000000105', 7, '2025-03-13 12:00:00+01'), 'ok',
  'W-50/K10: te same alokacje: koszyk 7 mieści się w obu');
select is(pg_temp.limit_w_chwili('10a00000-0000-4000-8000-000000000106', 10, '2025-03-13 12:00:00+01'), 'ok',
  'W-50/K3, R2: zamówienie z niedzieli 2025-03-09 23:30 czasu polskiego (poprzedni tydzień) nie liczy się do tygodnia');
select is(pg_temp.limit_w_chwili('10a00000-0000-4000-8000-000000000107', 10, '2025-03-13 12:00:00+01'),
  'blad:P0001:ALLOCATION_EXCEEDED:Śmietanka:weekly:2:10',
  'W-50 R2: zamówienie z poniedziałku 2025-03-10 00:30 czasu polskiego liczy się do bieżącego tygodnia');
select is(pg_temp.limit_w_chwili('10a00000-0000-4000-8000-000000000108', 15, '2025-03-13 12:00:00+01'), 'ok',
  'W-50 R2: zamówienie z 2025-02-28 23:30 czasu polskiego nie liczy się do marca');

-- Te same asercje w innej strefie sesji.
set local timezone to 'America/New_York';
select is(current_setting('TimeZone'), 'America/New_York', 'strefa sesji zmieniona na America/New_York');
select is(pg_temp.limit_w_chwili('10a00000-0000-4000-8000-000000000105', 8, '2025-03-13 12:00:00+01'),
  'blad:P0001:ALLOCATION_EXCEEDED:Śmietanka:monthly:7:8',
  'W-50/K10 (America/New_York): koszyk 8 odrzucony (miesięczny, pozostało 7)');
select is(pg_temp.limit_w_chwili('10a00000-0000-4000-8000-000000000105', 7, '2025-03-13 12:00:00+01'), 'ok',
  'W-50/K10 (America/New_York): koszyk 7 mieści się w obu');
select is(pg_temp.limit_w_chwili('10a00000-0000-4000-8000-000000000106', 10, '2025-03-13 12:00:00+01'), 'ok',
  'W-50/K3, R2 (America/New_York): niedziela 23:30 czasu polskiego poza bieżącym tygodniem');
select is(pg_temp.limit_w_chwili('10a00000-0000-4000-8000-000000000107', 10, '2025-03-13 12:00:00+01'),
  'blad:P0001:ALLOCATION_EXCEEDED:Śmietanka:weekly:2:10',
  'W-50 R2 (America/New_York): poniedziałek 00:30 czasu polskiego w bieżącym tygodniu');
select is(pg_temp.limit_w_chwili('10a00000-0000-4000-8000-000000000108', 15, '2025-03-13 12:00:00+01'), 'ok',
  'W-50 R2 (America/New_York): 28 lutego 23:30 czasu polskiego poza marcem');

select * from finish();
rollback;
