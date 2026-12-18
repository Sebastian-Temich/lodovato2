-- Dane zrzutów dokumentacji (issue #206, T59; ADR-038 pkt 5, 6). Uruchamia workflow
-- .github/workflows/zrzuty.yml po `supabase start`, WYŁĄCZNIE na lokalnej bazie runnera.
--
-- Seed (supabase/seed.sql) liczy daty od now(), a zrzuty mają stałą datę przeglądarki (page.clock,
-- CHWILA w e2e/zrzuty/widoki.ts). Bez przesunięcia listy „na dziś” byłyby puste, a daty na zrzutach
-- zmieniałyby się z każdym przebiegiem. Skrypt:
--   1. przesuwa wszystkie daty w schemacie public tak, żeby chwila seeda wypadła w CHWILA;
--   2. nadaje numery zamówień B2B od nowa z przesuniętej daty złożenia (wzór z migracji N12);
--   3. nadaje punktom seeda miejsca na mapie (seed ich nie ma, więc mapy byłyby puste);
--   4. cofa załadunek przystanku DP1 (zamówienie O4) o 3 dni, żeby kolumna „W trasie” pokazała znacznik
--      „Czeka na potwierdzenie odbiorcy od 3 dni” (N16, W-87; issue #225). Data dostawy zostaje dzisiejsza.
-- Można go uruchomić ponownie: drugi raz przesunięcie wynosi zero (krok 4 ustawia stałą chwilę).

begin;

-- Bez triggerów: strażnicy numeru zamówienia, archiwizacji i stanów dotyczą aplikacji, nie tych danych.
set local session_replication_role = replica;

do $$
declare
  -- Ta sama chwila co CHWILA w e2e/zrzuty/widoki.ts; zgodność sprawdza spec przed zrzutami.
  _chwila constant timestamptz := '2026-12-15 12:00:00+01';
  -- Chwila seeda: partia B4 ma created_at = now() z seeda.
  _seed timestamptz;
  _przesuniecie interval;
  _dni int;
  _k record;
begin
  select created_at into strict _seed
  from public.production_batches where id = 'd0000000-0000-4000-8000-000000000004';

  _przesuniecie := make_interval(secs => extract(epoch from _chwila - _seed));
  _dni := (_chwila at time zone 'Europe/Warsaw')::date - (_seed at time zone 'Europe/Warsaw')::date;

  for _k in
    select c.table_name, c.column_name, c.data_type
    from information_schema.columns c
    join information_schema.tables t using (table_schema, table_name)
    where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
      and c.data_type in ('timestamp with time zone', 'date')
  loop
    -- Dwa kroki (najpierw o 100 lat dalej): indeks „smak + dzień produkcji” jest sprawdzany wiersz po
    -- wierszu, więc jedno przesunięcie mogłoby trafić w jeszcze nieprzesunięty wiersz.
    if _k.data_type = 'date' then
      execute format('update public.%I set %I = %I + 36500 where %I is not null',
        _k.table_name, _k.column_name, _k.column_name, _k.column_name);
      execute format('update public.%I set %I = %I - 36500 + $1 where %I is not null',
        _k.table_name, _k.column_name, _k.column_name, _k.column_name) using _dni;
    else
      -- Zaokrąglenie do minuty: ułamki sekund między instrukcjami seeda nie zmieniają godzin na zrzutach.
      execute format('update public.%I set %I = %I + interval ''36500 days'' where %I is not null',
        _k.table_name, _k.column_name, _k.column_name, _k.column_name);
      execute format(
        'update public.%I set %I = date_trunc(''minute'', %I - interval ''36500 days'' + $1 + interval ''30 seconds'') where %I is not null',
        _k.table_name, _k.column_name, _k.column_name, _k.column_name) using _przesuniecie;
    end if;
  end loop;
end
$$;

-- Numery zamówień: najpierw tymczasowe (unikalność sprawdzana wiersz po wierszu), potem docelowe.
update public.b2b_orders o
set order_number = '00000000_zrzuty_' || n.nr
from (select id, row_number() over (order by id) as nr from public.b2b_orders) n
where n.id = o.id;

with bazy as (
  select o.id, o.created_at,
         to_char((o.created_at at time zone 'Europe/Warsaw')::date, 'YYYYMMDD') || '_'
           || private.normalizuj_nazwe_zamowienia(private.nazwa_klienta_zamowienia(o.client_id)) as baza
  from public.b2b_orders o
),
numery as (
  select id, baza, row_number() over (partition by baza order by created_at, id) as nr from bazy
)
update public.b2b_orders o
set order_number = case when n.nr = 1 then n.baza else n.baza || '_' || n.nr end
from numery n
where n.id = o.id;

-- Miejsca na mapie: ogólne punkty miasta, bez związku z prawdziwymi adresami klientów.
update public.pos_locations l
set lat = m.lat, lng = m.lng
from (values
  ('b0000000-0000-4000-8000-000000000002'::uuid, 50.0617, 19.9371),  -- Punkt Testowy Rynek
  ('b0000000-0000-4000-8000-000000000003'::uuid, 50.0597, 19.9100),  -- Punkt Testowy Park
  ('b0000000-0000-4000-8000-000000000004'::uuid, 50.0510, 19.9450),  -- Kawiarnia Testowa
  ('b0000000-0000-4000-8000-000000000007'::uuid, 50.0680, 19.9480)   -- Punkt Testowy Dworzec
) as m(id, lat, lng)
where m.id = l.id;

-- Znacznik czekania (W-87): od 2 pełnych dób od załadunku, czyli od created_at otwartego przystanku.
-- Stała chwila (CHWILA − 3 dni − 3 godziny), więc ponowne uruchomienie daje ten sam wynik.
update public.delivery_points
set created_at = timestamptz '2026-12-15 12:00:00+01' - interval '3 days 3 hours'
where id = '92000000-0000-4000-8000-000000000001';

commit;
