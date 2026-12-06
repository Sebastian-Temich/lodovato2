-- N7 (issue #69, T18): potwierdzenie dostawy i potwierdzenie odbioru w jednej operacji. ADR-022
-- (operacje wieloetapowe w funkcjach bazy SECURITY INVOKER), ADR-024 pkt 1 (migracja _n7_dostawy.sql).
-- Karta W-39 (B-614, reszta po N6); reguły N6 (ADR-019, ADR-020, ADR-021) bez zmian.
--
-- Zgodność wstecz: bez nowych tabel, kolumn, indeksów i polityk; istniejące polityki, strażnicy N3–N6,
-- trigger stanu, seed i dane bez zmian. Dodaje dwie funkcje w public, obie SECURITY INVOKER: polityki,
-- strażnicy i trigger stanu działają jak przy zapisie z ekranu. Stara wersja ekranu działa jak dziś:
-- zapisuje krok po kroku do tych samych tabel (strażnik N6 pomija potwierdzenie odbioru od kierowcy).
-- Ponowne `supabase db reset` przechodzi (`create or replace`).
--
-- Migracja tylko lokalnie i w CI: agenci nie stosują jej w chmurze i nie publikują w Lovable (ADR-024
-- pkt 9).
--
-- Cofnięcie (ADR-024 pkt 7): nowa migracja z
--   drop function if exists public.potwierdz_odbior(uuid);
--   drop function if exists public.potwierdz_dostawe(uuid, text, uuid, jsonb, text);
-- Ekran po cofnięciu zapisuje zapisem zapasowym (PGRST202) jak po N6. Tej migracji nie edytuje się po
-- scaleniu.

-- ---------------------------------------------------------------------------------------------
-- (a) Potwierdzenie dostawy (ADR-022 pkt 1–2, W-39 R1, R3, R4, K1–K3, K5; B-614). Jedna funkcja dla
-- „Moja Trasa” i /driver (kierowca, tylko delivered) oraz „Auto” (logistyk jako kierowca: delivered,
-- partial, failed). W jednej transakcji: blokada punktu trasy, stan, data dostawy i podpis, ruchy
-- delivery auto → odbiorca (lokalizacja punktu z bazy), stan powiązanego zamówienia albo zapotrzebowania.
-- Reguły:
--   - wołający z aktualną rolą driver albo logistics i kierowca tego punktu, inaczej 42501;
--   - punkt w stanie innym niż pending (ponowne potwierdzenie) → P0001 bez zmian;
--   - _truck_id to auto prowadzone przez wołającego (jak ekran), inaczej 42501; bez auta albo bez
--     lokalizacji odbiorcy ruchy się nie zapisują (jak dziś);
--   - pozycje [{"batch_id": uuid, "quantity": int}], ilość 0..ilość pozycji punktu dla partii (22023);
--     ilość ponad stan auta odrzuca trigger stanu (P0001), a z nim cały zapis;
--   - failed nie przenosi towaru i nie zmienia zamówienia; delivered i partial zmieniają powiązane
--     zamówienie albo zapotrzebowanie na delivered (N6). 0 zmienionych wierszy: wiersz widoczny już w
--     stanie delivered → bez błędu, widoczny w innym stanie → P0001 „Stan nie pozwala na zmianę”,
--     niewidoczny dla wołającego → bez zmiany jak po N6 (kierowca nie ma prawa do zapotrzebowań punktu;
--     zapotrzebowanie domyka odbiorca przy odbiorze, W-30). Odmowę przejścia zgłasza strażnik (42501).
-- ---------------------------------------------------------------------------------------------
create or replace function public.potwierdz_dostawe(
  _point_id uuid,
  _status text,
  _truck_id uuid,
  _items jsonb,
  _signature_data text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _stan_punktu text;
  _lokalizacja uuid;
  _zlecenie uuid;
  _rodzaj text;
  _zamowienie uuid;
  _pozycja jsonb;
  _ilosc integer;
  _zmienione integer;
  _stan text;
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not (public.has_role(_uid, 'driver'::public.app_role) or public.has_role(_uid, 'logistics'::public.app_role)) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  if _status is null or _status not in ('delivered', 'partial', 'failed') then
    raise exception 'Nieznany stan dostawy' using errcode = '22023';
  end if;
  if _items is not null and pg_catalog.jsonb_typeof(_items) <> 'array' then
    raise exception 'Nieprawidłowe pozycje dostawy' using errcode = '22023';
  end if;

  -- Blokada punktu: druga próba (podwójne kliknięcie, dwa urządzenia) czeka i widzi stan końcowy.
  select d.status, d.location_id, d.transfer_order_id
    into _stan_punktu, _lokalizacja, _zlecenie
  from public.delivery_points d
  where d.id = _point_id and d.driver_id = _uid
  for update;
  if not found then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  if _stan_punktu is distinct from 'pending' then
    raise exception 'Dostawa już potwierdzona' using errcode = 'P0001';
  end if;
  if _truck_id is not null and not exists (
    select 1 from public.pos_locations l where l.id = _truck_id and l.type = 'truck' and l.leader_id = _uid
  ) then
    raise exception 'NOT_AUTHORIZED:Brak przypisanego pojazdu' using errcode = '42501';
  end if;

  if _status <> 'failed' and _items is not null then
    for _pozycja in select e from pg_catalog.jsonb_array_elements(_items) e loop
      _ilosc := (_pozycja->>'quantity')::integer;
      if _ilosc is null or _ilosc < 0 then
        raise exception 'Nieprawidłowa pozycja dostawy' using errcode = '22023';
      end if;
    end loop;
    if exists (
      select 1
      from (
        select (e->>'batch_id')::uuid as partia, sum((e->>'quantity')::integer) as ilosc
        from pg_catalog.jsonb_array_elements(_items) e
        where (e->>'quantity')::integer > 0 and nullif(e->>'batch_id', '') is not null
        group by 1
      ) z
      where z.ilosc > coalesce((
        select sum(i.quantity) from public.delivery_items i
        where i.delivery_point_id = _point_id and i.batch_id = z.partia
      ), 0)
    ) then
      raise exception 'Ilość ponad pozycję dostawy' using errcode = '22023';
    end if;
  end if;

  update public.delivery_points d
  set status = _status,
      delivered_at = case when _status = 'failed' then null else now() end,
      signature_data = _signature_data
  where d.id = _point_id;
  get diagnostics _zmienione = row_count;
  if _zmienione = 0 then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;

  if _status <> 'failed' and _truck_id is not null and _lokalizacja is not null and _items is not null then
    insert into public.inventory_moves (batch_id, type, quantity, from_location, to_location, created_by, notes)
    select (e.v->>'batch_id')::uuid, 'delivery', (e.v->>'quantity')::integer, _truck_id, _lokalizacja, _uid,
           'Dostawa do ' || left(_point_id::text, 8)
    from pg_catalog.jsonb_array_elements(_items) with ordinality as e(v, lp)
    where (e.v->>'quantity')::integer > 0 and nullif(e.v->>'batch_id', '') is not null
    order by e.lp;
  end if;

  if _status in ('delivered', 'partial') and _zlecenie is not null then
    select t.recipient_type, t.order_id into _rodzaj, _zamowienie
    from public.transfer_orders t where t.id = _zlecenie;
    if _zamowienie is not null and _rodzaj = 'b2b' then
      update public.b2b_orders o set status = 'delivered', updated_at = now() where o.id = _zamowienie;
      get diagnostics _zmienione = row_count;
      if _zmienione = 0 then
        select o.status into _stan from public.b2b_orders o where o.id = _zamowienie;
        if found and _stan is distinct from 'delivered' then
          raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
        end if;
      end if;
    elsif _zamowienie is not null and _rodzaj = 'pos' then
      update public.pos_requests r set status = 'delivered' where r.id = _zamowienie;
      get diagnostics _zmienione = row_count;
      if _zmienione = 0 then
        select r.status into _stan from public.pos_requests r where r.id = _zamowienie;
        if found and _stan is distinct from 'delivered' then
          raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
        end if;
      end if;
    end if;
  end if;
end;
$$;

revoke all on function public.potwierdz_dostawe(uuid, text, uuid, jsonb, text) from public, anon;
grant execute on function public.potwierdz_dostawe(uuid, text, uuid, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- (b) Potwierdzenie odbioru (ADR-022 pkt 1–2, W-39 R2, R3, R4, K4, K5; W-30). W jednej transakcji:
-- blokada punktu trasy, potwierdzenie odbioru z datą, domknięcie powiązanego zapotrzebowania albo
-- zamówienia (in_route → delivered rozstrzyga strażnik N6). Reguły:
--   - wołający to odbiorca punktu z aktualną rolą: pos_leader i lider punktu pos albo b2b_client i lider
--     punktu b2b/b2b_virtual; zarząd jako lider punktu jak dziś (strażnik N6); inaczej 42501 (kierowca
--     nie potwierdza za odbiorcę, W-29 R1);
--   - dostawa w stanie delivered albo partial (pending i failed → P0001, W-29 R2), jeszcze niepotwierdzona
--     (ponowne potwierdzenie → P0001 bez zmian);
--   - 0 zmienionych wierszy domknięcia: wiersz widoczny już w stanie delivered → bez błędu, widoczny w
--     innym stanie → P0001, niewidoczny dla odbiorcy → 42501 (W-39 R4, Z3); całość wycofana.
-- ---------------------------------------------------------------------------------------------
create or replace function public.potwierdz_odbior(_point_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _lokalizacja uuid;
  _stan_punktu text;
  _potwierdzone boolean;
  _zlecenie uuid;
  _rodzaj text;
  _zamowienie uuid;
  _zmienione integer;
  _stan text;
begin
  if _uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select d.location_id, d.status, d.recipient_confirmed, d.transfer_order_id
    into _lokalizacja, _stan_punktu, _potwierdzone, _zlecenie
  from public.delivery_points d
  where d.id = _point_id
  for update;
  if not found then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  if not (
    (public.has_role(_uid, 'pos_leader'::public.app_role) and public.is_pos_leader_for_location(_uid, _lokalizacja))
    or (public.has_role(_uid, 'b2b_client'::public.app_role) and public.is_b2b_client_for_location(_uid, _lokalizacja))
    or (public.is_admin_or_ceo(_uid)
        and (public.is_pos_leader_for_location(_uid, _lokalizacja) or public.is_b2b_client_for_location(_uid, _lokalizacja)))
  ) then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;
  if _stan_punktu is null or _stan_punktu not in ('delivered', 'partial') then
    raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
  end if;
  if _potwierdzone then
    raise exception 'Odbiór już potwierdzony' using errcode = 'P0001';
  end if;

  update public.delivery_points d
  set recipient_confirmed = true, recipient_confirmed_at = now()
  where d.id = _point_id;
  get diagnostics _zmienione = row_count;
  if _zmienione = 0 then
    raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
  end if;

  if _zlecenie is not null then
    select t.recipient_type, t.order_id into _rodzaj, _zamowienie
    from public.transfer_orders t where t.id = _zlecenie;
    if _zamowienie is not null and _rodzaj = 'pos' then
      update public.pos_requests r set status = 'delivered' where r.id = _zamowienie;
      get diagnostics _zmienione = row_count;
      if _zmienione = 0 then
        select r.status into _stan from public.pos_requests r where r.id = _zamowienie;
        if not found then
          raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
        elsif _stan is distinct from 'delivered' then
          raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
        end if;
      end if;
    elsif _zamowienie is not null and _rodzaj = 'b2b' then
      update public.b2b_orders o set status = 'delivered' where o.id = _zamowienie;
      get diagnostics _zmienione = row_count;
      if _zmienione = 0 then
        select o.status into _stan from public.b2b_orders o where o.id = _zamowienie;
        if not found then
          raise exception 'NOT_AUTHORIZED:Brak uprawnień' using errcode = '42501';
        elsif _stan is distinct from 'delivered' then
          raise exception 'Stan nie pozwala na zmianę' using errcode = 'P0001';
        end if;
      end if;
    end if;
  end if;
end;
$$;

revoke all on function public.potwierdz_odbior(uuid) from public, anon;
grant execute on function public.potwierdz_odbior(uuid) to authenticated;
